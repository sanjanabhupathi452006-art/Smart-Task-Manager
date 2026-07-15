/* =========================================================
   Smart Task Manager — script.js
   Handles: task CRUD, localStorage persistence, search/filter,
   dashboard stats, dark mode, and optional backend logging.
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "smartTaskManager.tasks";
  const THEME_KEY = "smartTaskManager.theme";
  // Point this at your deployed servlet if you want backend logging.
  // Left as a relative path so it fails silently when no backend is running.
  const BACKEND_URL = "/smart-task-manager/TaskServlet";

  let tasks = [];
  let currentFilter = "all";
  let searchTerm = "";

  // ---------- DOM references ----------
  const taskForm = document.getElementById("taskForm");
  const titleInput = document.getElementById("taskTitle");
  const descriptionInput = document.getElementById("taskDescription");
  const priorityInput = document.getElementById("taskPriority");
  const dueDateInput = document.getElementById("taskDueDate");
  const clearFormBtn = document.getElementById("clearFormBtn");

  const titleError = document.getElementById("titleError");
  const priorityError = document.getElementById("priorityError");
  const dueDateError = document.getElementById("dueDateError");

  const searchInput = document.getElementById("searchInput");
  const filterButtons = document.querySelectorAll(".filter-btn");

  const taskListEl = document.getElementById("taskList");
  const emptyStateEl = document.getElementById("emptyState");

  const statTotal = document.getElementById("statTotal");
  const statPending = document.getElementById("statPending");
  const statCompleted = document.getElementById("statCompleted");
  const statProgress = document.getElementById("statProgress");

  const darkModeToggle = document.getElementById("darkModeToggle");
  const darkModeIcon = document.getElementById("darkModeIcon");

  const editModal = document.getElementById("editModal");
  const editForm = document.getElementById("editForm");
  const editTaskId = document.getElementById("editTaskId");
  const editTitle = document.getElementById("editTitle");
  const editPriority = document.getElementById("editPriority");
  const editDueDate = document.getElementById("editDueDate");
  const editDescription = document.getElementById("editDescription");
  const cancelEditBtn = document.getElementById("cancelEditBtn");

  // ---------- Init ----------
  document.addEventListener("DOMContentLoaded", init);

  function init() {
    loadTheme();
    loadTasks();
    render();

    taskForm.addEventListener("submit", handleAddTask);
    clearFormBtn.addEventListener("click", clearForm);
    searchInput.addEventListener("input", handleSearch);
    filterButtons.forEach((btn) =>
      btn.addEventListener("click", () => handleFilterChange(btn))
    );
    darkModeToggle.addEventListener("click", toggleDarkMode);
    editForm.addEventListener("submit", handleEditSave);
    cancelEditBtn.addEventListener("click", closeEditModal);
    taskListEl.addEventListener("click", handleTaskListClick);
  }

  // ---------- Storage ----------
  function loadTasks() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      tasks = raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error("Failed to load tasks from localStorage:", e);
      tasks = [];
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.error("Failed to save tasks to localStorage:", e);
    }
  }

  // ---------- Theme ----------
  function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark") {
      document.body.classList.add("dark");
      darkModeIcon.textContent = "☀️";
    }
  }

  function toggleDarkMode() {
    const isDark = document.body.classList.toggle("dark");
    darkModeIcon.textContent = isDark ? "☀️" : "🌙";
    localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  }

  // ---------- Add Task ----------
  function handleAddTask(e) {
    e.preventDefault();
    clearErrors();

    const title = titleInput.value.trim();
    const description = descriptionInput.value.trim();
    const priority = priorityInput.value;
    const dueDate = dueDateInput.value;

    let valid = true;
    if (!title) {
      titleError.textContent = "Task title is required.";
      valid = false;
    }
    if (!priority) {
      priorityError.textContent = "Please select a priority.";
      valid = false;
    }
    if (!dueDate) {
      dueDateError.textContent = "Due date is required.";
      valid = false;
    }
    if (!valid) return;

    const newTask = {
      id: generateId(),
      title,
      description,
      priority,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    tasks.unshift(newTask);
    saveTasks();
    render();
    clearForm();
    sendToBackend(newTask);
  }

  function clearForm() {
    taskForm.reset();
    clearErrors();
  }

  function clearErrors() {
    titleError.textContent = "";
    priorityError.textContent = "";
    dueDateError.textContent = "";
  }

  function generateId() {
    return "t_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  }

  // ---------- Search & Filter ----------
  function handleSearch() {
    searchTerm = searchInput.value.trim().toLowerCase();
    render();
  }

  function handleFilterChange(btn) {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    render();
  }

  function getFilteredTasks() {
    return tasks.filter((t) => {
      const matchesSearch = t.title.toLowerCase().includes(searchTerm);
      const matchesFilter =
        currentFilter === "all" ||
        (currentFilter === "pending" && !t.completed) ||
        (currentFilter === "completed" && t.completed);
      return matchesSearch && matchesFilter;
    });
  }

  // ---------- Task list actions (event delegation) ----------
  function handleTaskListClick(e) {
    const target = e.target.closest("[data-action]");
    if (!target) return;
    const id = target.closest(".task-card").dataset.id;
    const action = target.dataset.action;

    if (action === "toggle-complete") toggleComplete(id);
    if (action === "delete") deleteTask(id);
    if (action === "edit") openEditModal(id);
  }

  function toggleComplete(id) {
    const task = tasks.find((t) => t.id === id);
    if (task) {
      task.completed = !task.completed;
      saveTasks();
      render();
    }
  }

  function deleteTask(id) {
    if (!confirm("Delete this task? This cannot be undone.")) return;
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
    render();
  }

  // ---------- Edit ----------
  function openEditModal(id) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    editTaskId.value = task.id;
    editTitle.value = task.title;
    editPriority.value = task.priority;
    editDueDate.value = task.dueDate;
    editDescription.value = task.description || "";
    editModal.style.display = "flex";
  }

  function closeEditModal() {
    editModal.style.display = "none";
  }

  function handleEditSave(e) {
    e.preventDefault();
    const id = editTaskId.value;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;

    const title = editTitle.value.trim();
    if (!title) {
      alert("Task title is required.");
      return;
    }

    task.title = title;
    task.priority = editPriority.value;
    task.dueDate = editDueDate.value;
    task.description = editDescription.value.trim();

    saveTasks();
    render();
    closeEditModal();
  }

  // ---------- Rendering ----------
  function render() {
    renderStats();
    renderTaskList();
  }

  function renderStats() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const progress = total === 0 ? 0 : Math.round((completed / total) * 100);

    statTotal.textContent = total;
    statPending.textContent = pending;
    statCompleted.textContent = completed;
    statProgress.textContent = progress + "%";
  }

  function renderTaskList() {
    const filtered = getFilteredTasks();
    taskListEl.innerHTML = "";

    if (filtered.length === 0) {
      emptyStateEl.style.display = "block";
      return;
    }
    emptyStateEl.style.display = "none";

    filtered.forEach((task) => {
      taskListEl.appendChild(buildTaskCard(task));
    });
  }

  function buildTaskCard(task) {
    const card = document.createElement("div");
    card.className =
      "task-card priority-" + task.priority + (task.completed ? " completed" : "");
    card.dataset.id = task.id;

    card.innerHTML = `
      <div class="task-top">
        <div>
          <div class="task-title">${escapeHtml(task.title)}</div>
          <div class="task-badges">
            <span class="badge badge-${task.priority}">${task.priority}</span>
            <span class="badge badge-due">Due: ${formatDate(task.dueDate)}</span>
          </div>
        </div>
      </div>
      ${
        task.description
          ? `<div class="task-description">${escapeHtml(task.description)}</div>`
          : ""
      }
      <div class="task-actions">
        <button class="btn btn-small btn-primary" data-action="toggle-complete">
          ${task.completed ? "Mark Pending" : "Mark Complete"}
        </button>
        <button class="btn btn-small btn-secondary" data-action="edit">Edit</button>
        <button class="btn btn-small btn-danger" data-action="delete">Delete</button>
      </div>
    `;
    return card;
  }

  function formatDate(isoDate) {
    if (!isoDate) return "";
    const d = new Date(isoDate + "T00:00:00");
    if (isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ---------- Optional backend demo call ----------
  function sendToBackend(task) {
    // Fire-and-forget: demonstrates Java servlet integration.
    // Fails silently if no backend server is running, since the app
    // is fully functional on localStorage alone.
    fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        title: task.title,
        description: task.description,
        priority: task.priority,
        dueDate: task.dueDate,
      }),
    }).catch(() => {
      /* Backend not running — safe to ignore for local-only usage. */
    });
  }
})();