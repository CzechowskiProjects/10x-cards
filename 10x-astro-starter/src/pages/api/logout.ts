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
    
    // Get current session to know what to clear
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    
    const supabaseUrl = import.meta.env.SUPABASE_URL;
    const cookieKey = getSupabaseAuthCookieKey(supabaseUrl);
    
    if (import.meta.env.DEV) {
      console.log(`🚪 Logout: Current session exists=${!!currentSession}`);
      console.log(`🚪 Logout: SUPABASE_URL exists=${!!supabaseUrl}, value=${supabaseUrl?.substring(0, 30)}...`);
      console.log(`🚪 Logout: Cookie key=${cookieKey}`);
      const cookieBefore = cookies.get(cookieKey);
      console.log(`🚪 Logout: Cookie ${cookieKey} exists=${!!cookieBefore}, value length=${cookieBefore?.value?.length || 0}`);
    }
    
    // Try to sign out - this will also clear the session in storage
    try {
      const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
      if (import.meta.env.DEV) {
        if (signOutError) {
          console.warn("SignOut error (continuing anyway):", signOutError.message);
        } else {
          console.log("✅ SignOut successful");
        }
      }
    } catch (signOutError) {
      if (import.meta.env.DEV) {
        console.warn("SignOut exception (continuing anyway):", signOutError);
      }
      // Continue anyway - we'll clear cookies manually
    }
    
    // Manually clear session from storage using storage adapter
    // This ensures the cookie is deleted even if signOut failed
    if (import.meta.env.DEV) {
      console.log(`🚪 Logout: About to delete cookies, cookieKey=${cookieKey}`);
    }
    
    // Use storage adapter's removeItem to properly delete the cookie
    // This ensures it's deleted with the same parameters it was set with
    try {
      const storage = (supabase.auth as any).storage;
      if (storage && typeof storage.removeItem === 'function') {
        storage.removeItem(cookieKey);
        if (import.meta.env.DEV) {
          console.log(`🚪 Logout: Removed ${cookieKey} via storage adapter`);
        }
      } else {
        if (import.meta.env.DEV) {
          console.log(`🚪 Logout: Storage adapter not available, using manual delete`);
        }
      }
    } catch (e) {
      if (import.meta.env.DEV) {
        console.warn("Failed to remove via storage adapter:", e);
      }
    }
    
    // Also manually delete with all possible parameter combinations
    const cookieBefore = cookies.get(cookieKey);
    if (import.meta.env.DEV) {
      console.log(`🚪 Logout: Cookie ${cookieKey} before delete exists=${!!cookieBefore}`);
    }
    if (cookieBefore) {
      if (import.meta.env.DEV) {
        console.log(`🚪 Logout: Manually deleting cookie ${cookieKey}`);
      }
      // Try all combinations
      cookies.delete(cookieKey, { path: "/" });
      cookies.delete(cookieKey);
      cookies.delete(cookieKey, { path: "/", httpOnly: true, secure: false, sameSite: "lax" });
      
      // Verify deletion
      const cookieAfter = cookies.get(cookieKey);
      if (import.meta.env.DEV) {
        console.log(`🚪 Logout: After manual delete, ${cookieKey} exists=${!!cookieAfter}`);
        if (cookieAfter) {
          console.log(`🚪 Logout: WARNING - Cookie still exists after delete!`);
        }
      }
    } else {
      if (import.meta.env.DEV) {
        console.log(`🚪 Logout: Cookie ${cookieKey} does not exist, nothing to delete`);
      }
    }

    // Clear all auth-related cookies
    // Note: Astro cookies doesn't have getAll(), so we delete known patterns directly
    
    // Common Supabase cookie patterns
    const commonPatterns = [
      "sb-access-token",
      "sb-refresh-token",
      "sb-auth-token",
    ];

    // Delete common cookie patterns
    commonPatterns.forEach((name) => {
      cookies.delete(name, { path: "/" });
    });


    // Delete other Supabase cookies (code-verifier)
    const codeVerifierCookie = getSupabaseCodeVerifierCookieKey(supabaseUrl);
    cookies.delete(codeVerifierCookie, { path: "/" });
    cookies.delete(codeVerifierCookie);

    // Verify all cookies are deleted
    if (import.meta.env.DEV) {
      const authCookie = cookies.get(cookieKey);
      console.log(`🚪 Logout: Final check - ${cookieKey} exists=${!!authCookie}`);
    }

    // Redirect to login page with force_logout param to bypass session check
    // Also redirect register with force_register to allow registration after logout
    return redirect("/login?message=logged_out&force_logout=true&force_register=true", 302);
  } catch (error) {
    console.error("Logout error:", error);
    // Even if there's an error, try to clear known cookies and redirect
    try {
      // Delete common cookie patterns
      const commonPatterns = [
        "sb-access-token",
        "sb-refresh-token",
        "sb-auth-token",
      ];
      commonPatterns.forEach((name) => {
        cookies.delete(name, { path: "/" });
      });
      
    } catch (clearError) {
      console.error("Failed to clear cookies:", clearError);
    }
    return redirect("/login?error=logout_failed", 302);
  }
};
