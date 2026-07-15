import java.io.IOException;
import java.io.PrintWriter;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * TaskServlet
 * -----------
 * Demonstrates backend integration for the Smart Task Manager internship
 * project. The frontend (script.js) sends a fire-and-forget POST request
 * to this servlet whenever a new task is added. The servlet:
 *   1. Receives the task data as form parameters.
 *   2. Prints the received task details to the server console.
 *   3. Returns a JSON success message to the client.
 *
 * Note: This project intentionally uses browser LocalStorage as the
 * source of truth for task data. This servlet exists purely to satisfy
 * the "Java backend" requirement of the internship scope and does not
 * persist data server-side.
 *
 * Deployment: package inside a WAR and deploy to any Servlet 3.1+
 * container (e.g. Apache Tomcat). Mapped at /TaskServlet via annotation
 * below; adjust context path in script.js's BACKEND_URL if needed.
 */
@WebServlet("/TaskServlet")
public class TaskServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;
    private static final DateTimeFormatter TIMESTAMP_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    /**
     * Handles POST requests containing new task data from the frontend.
     */
    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        // Allow the static frontend (possibly served from a different
        // origin/port during development) to call this endpoint.
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");

        request.setCharacterEncoding("UTF-8");

        String title = safe(request.getParameter("title"));
        String description = safe(request.getParameter("description"));
        String priority = safe(request.getParameter("priority"));
        String dueDate = safe(request.getParameter("dueDate"));

        String timestamp = LocalDateTime.now().format(TIMESTAMP_FORMAT);

        // 1 & 2: Receive and print the task data to the console.
        System.out.println("========================================");
        System.out.println("[TaskServlet] New task received at " + timestamp);
        System.out.println("  Title       : " + title);
        System.out.println("  Description : " + (description.isEmpty() ? "(none)" : description));
        System.out.println("  Priority    : " + priority);
        System.out.println("  Due Date    : " + dueDate);
        System.out.println("========================================");

        // 3: Return a success message as JSON.
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setStatus(HttpServletResponse.SC_OK);

        try (PrintWriter out = response.getWriter()) {
            out.print("{");
            out.print("\"status\":\"success\",");
            out.print("\"message\":\"Task received by server\",");
            out.print("\"receivedAt\":\"" + timestamp + "\",");
            out.print("\"title\":\"" + escapeJson(title) + "\"");
            out.print("}");
        }
    }

    /**
     * Handles CORS preflight requests sent by browsers before the POST.
     */
    @Override
    protected void doOptions(HttpServletRequest request, HttpServletResponse response) {
        response.setHeader("Access-Control-Allow-Origin", "*");
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");
        response.setStatus(HttpServletResponse.SC_OK);
    }

    /**
     * Simple GET handler so the servlet URL can be visited directly in a
     * browser to confirm it is deployed and running.
     */
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        try (PrintWriter out = response.getWriter()) {
            out.print("{\"status\":\"ok\",\"message\":\"TaskServlet is running. Use POST to submit a task.\"}");
        }
    }

    private String safe(String value) {
        return value == null ? "" : value.trim();
    }

    private String escapeJson(String value) {
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
