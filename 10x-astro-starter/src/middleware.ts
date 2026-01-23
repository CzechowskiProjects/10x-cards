import type { MiddlewareHandler } from "astro";
import type { Session } from "@supabase/supabase-js";

import { getSupabaseClient } from "./db/supabase.client.ts";

/**
 * Middleware handler that initializes Supabase client and user session.
 *
 * This middleware:
 * - Creates a Supabase client with cookie-based authentication
 * - Retrieves the current user session from Supabase Auth
 * - In dev mode, creates a mock session if no real session exists
 * - Makes both available via context.locals for use in API routes and pages
 */
export const onRequest: MiddlewareHandler = async (context, next) => {
  // Check if dev mode is enabled
  const isDevMode =
    import.meta.env.DEV_MODE === "true" ||
    ((import.meta.env.DEV || import.meta.env.MODE === "development") && import.meta.env.DEV_MODE !== "false");

  try {
    const supabase = getSupabaseClient(context.cookies);
    const {
      data: { session },
    } = await supabase.auth.getSession();

    context.locals.supabase = supabase;

    // In dev mode, create a mock session if no real session exists
    if (isDevMode && !session) {
      // Check if dev-login cookie is set (indicates user wants to use dev mode)
      const devLoginCookie = context.cookies.get("dev-login");
      if (devLoginCookie?.value === "true") {
        // Create a mock session object
        const mockSession: Session = {
          access_token: "dev-mock-token",
          refresh_token: "dev-mock-refresh-token",
          expires_in: 3600,
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          token_type: "bearer",
          user: {
            id: "dev-test-user-id",
            aud: "authenticated",
            role: "authenticated",
            email: "dev@example.com",
            email_confirmed_at: new Date().toISOString(),
            phone: "",
            confirmed_at: new Date().toISOString(),
            last_sign_in_at: new Date().toISOString(),
            app_metadata: {},
            user_metadata: {
              full_name: "Dev Test User",
            },
            identities: [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            is_anonymous: false,
          },
        };
        context.locals.session = mockSession;
      } else {
        context.locals.session = null;
      }
    } else {
      context.locals.session = session;
    }
  } catch (error) {
    console.error("Failed to initialize Supabase client:", error);
    // Continue without Supabase if env vars are missing
    // You may want to throw here or handle this case differently
    context.locals.supabase = getSupabaseClient();
    context.locals.session = null;
  }
  return next();
};
