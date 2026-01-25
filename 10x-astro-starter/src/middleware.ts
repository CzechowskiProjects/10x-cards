import type { MiddlewareHandler } from "astro";

import { getSupabaseClient } from "./db/supabase.client.ts";
import { getSupabaseAuthCookieKey } from "./lib/utils/supabase-cookies.ts";

/**
 * Middleware handler that initializes Supabase client and user session.
 *
 * This middleware:
 * - Creates a Supabase client with cookie-based authentication
 * - Retrieves the current user session from Supabase Auth
 * - Makes both available via context.locals for use in API routes and pages
 */
export const onRequest: MiddlewareHandler = async (context, next) => {
  try {
    const supabase = getSupabaseClient(context.cookies);
    let session = null;
    try {
      const {
        data: { session: fetchedSession },
        error: sessionError,
      } = await supabase.auth.getSession();

      // Handle invalid refresh token error gracefully
      if (sessionError) {
        // If refresh token is invalid, clear the session
        if (
          sessionError.message?.includes("refresh_token_not_found") ||
          sessionError.message?.includes("Invalid Refresh Token") ||
          sessionError.message?.includes("Auth session missing")
        ) {
          // Clear invalid session from cookies
          const supabaseUrl = import.meta.env.SUPABASE_URL;
          const cookieKey = getSupabaseAuthCookieKey(supabaseUrl);
          context.cookies.delete(cookieKey, { path: "/" });
        }
        session = null;
      } else {
        // Verify that the session is actually valid by checking if user exists
        if (fetchedSession) {
          try {
            const {
              data: { user },
              error: userError,
            } = await supabase.auth.getUser();
            if (userError || !user || user.id !== fetchedSession.user.id) {
              // Session is invalid - clear it
              const supabaseUrl = import.meta.env.SUPABASE_URL;
              const cookieKey = getSupabaseAuthCookieKey(supabaseUrl);
              context.cookies.delete(cookieKey, { path: "/" });
              session = null;
            } else {
              session = fetchedSession;
            }
          } catch {
            // Error validating user - clear session
            const supabaseUrl = import.meta.env.SUPABASE_URL;
            const cookieKey = getSupabaseAuthCookieKey(supabaseUrl);
            context.cookies.delete(cookieKey, { path: "/" });
            session = null;
          }
        } else {
          session = null;
        }
      }
    } catch {
      session = null;
    }

    context.locals.supabase = supabase;
    context.locals.session = session;
  } catch {
    // Continue without Supabase (e.g. missing SUPABASE_URL/SUPABASE_KEY).
    // Do not call getSupabaseClient() here—it throws when env is missing.
    context.locals.supabase = null;
    context.locals.session = null;
  }
  return next();
};
