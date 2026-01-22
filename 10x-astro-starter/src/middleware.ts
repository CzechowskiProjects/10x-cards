import type { MiddlewareHandler } from "astro";

import { getSupabaseClient } from "./db/supabase.client.ts";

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
    const {
      data: { session },
    } = await supabase.auth.getSession();

    context.locals.supabase = supabase;
    context.locals.session = session;
  } catch (error) {
    console.error("Failed to initialize Supabase client:", error);
    // Continue without Supabase if env vars are missing
    // You may want to throw here or handle this case differently
    context.locals.supabase = getSupabaseClient();
    context.locals.session = null;
  }
  return next();
};
