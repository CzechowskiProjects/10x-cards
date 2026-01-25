import type { APIRoute } from "astro";
import { getSupabaseClient } from "../../db/supabase.client";
import { getSupabaseAuthCookieKey, getSupabaseCodeVerifierCookieKey } from "../../lib/utils/supabase-cookies";

/**
 * Logout API endpoint
 *
 * Handles user logout by clearing the session on the server side.
 * This ensures cookies are properly cleared before redirecting.
 *
 * @returns Redirect to login page
 */
export const GET: APIRoute = async ({ cookies, redirect }) => {
  try {
    // First, get Supabase client to access storage adapter
    const supabase = getSupabaseClient(cookies);

    // Get current session (side effect: ensures auth state is loaded before signOut)
    await supabase.auth.getSession();

    const supabaseUrl = import.meta.env.SUPABASE_URL;
    const cookieKey = getSupabaseAuthCookieKey(supabaseUrl);

    // Try to sign out - this will also clear the session in storage
    try {
      await supabase.auth.signOut({ scope: "global" });
    } catch {
      // Continue anyway - we'll clear cookies manually
    }

    // Manually clear session from storage using storage adapter
    // This ensures the cookie is deleted even if signOut failed

    // Use storage adapter's removeItem to properly delete the cookie
    // This ensures it's deleted with the same parameters it was set with
    try {
      const storage = (supabase.auth as { storage?: { removeItem?: (key: string) => void } }).storage;
      if (storage && typeof storage.removeItem === "function") {
        storage.removeItem(cookieKey);
      }
    } catch {
      // Ignore storage adapter errors
    }

    // Also manually delete with all possible parameter combinations
    const cookieBefore = cookies.get(cookieKey);
    if (cookieBefore) {
      cookies.delete(cookieKey, { path: "/" });
      cookies.delete(cookieKey);
      cookies.delete(cookieKey, { path: "/", httpOnly: true, secure: false, sameSite: "lax" });
    }

    // Clear all auth-related cookies
    // Note: Astro cookies doesn't have getAll(), so we delete known patterns directly

    // Common Supabase cookie patterns
    const commonPatterns = ["sb-access-token", "sb-refresh-token", "sb-auth-token"];

    // Delete common cookie patterns
    commonPatterns.forEach((name) => {
      cookies.delete(name, { path: "/" });
    });

    // Delete other Supabase cookies (code-verifier)
    const codeVerifierCookie = getSupabaseCodeVerifierCookieKey(supabaseUrl);
    cookies.delete(codeVerifierCookie, { path: "/" });
    cookies.delete(codeVerifierCookie);

    // Redirect to login page with force_logout param to bypass session check
    // Also redirect register with force_register to allow registration after logout
    return redirect("/login?message=logged_out&force_logout=true&force_register=true", 302);
  } catch {
    // Even if there's an error, try to clear known cookies and redirect
    try {
      const commonPatterns = ["sb-access-token", "sb-refresh-token", "sb-auth-token"];
      commonPatterns.forEach((name) => {
        cookies.delete(name, { path: "/" });
      });
    } catch {
      // Ignore
    }
    return redirect("/login?error=logout_failed", 302);
  }
};
