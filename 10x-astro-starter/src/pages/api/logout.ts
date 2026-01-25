import type { APIRoute } from "astro";
import { SESSION_COOKIE_NAME, deleteSession } from "../../lib/session-db";

/**
 * Wylogowanie: usuwa sesję z public.user_sessions i ciasteczko sb-session-id.
 */
export const GET: APIRoute = async ({ cookies, redirect }) => {
  try {
    const sessionId = cookies.get(SESSION_COOKIE_NAME)?.value;
    if (sessionId) {
      await deleteSession(sessionId);
      cookies.delete(SESSION_COOKIE_NAME, { path: "/" });
    }
    return redirect("/login?message=logged_out&force_logout=true&force_register=true", 302);
  } catch {
    try {
      cookies.delete(SESSION_COOKIE_NAME, { path: "/" });
    } catch {
      // ignore
    }
    return redirect("/login?error=logout_failed", 302);
  }
};
