import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AstroCookies } from "astro";

import type { Database } from "../db/database.types.ts";

/**
 * Creates a Supabase client with cookie-based authentication support.
 * This is used in middleware to maintain user sessions across requests.
 *
 * @param cookies - Astro cookies object for reading auth tokens
 * @returns Supabase client instance configured for server-side use
 */
export function getSupabaseClient(cookies?: AstroCookies): SupabaseClient<Database> {
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables. Please set SUPABASE_URL and SUPABASE_KEY in your .env file."
    );
  }

  // Create client with cookie-based auth if cookies are provided
  if (cookies) {
    // Determine if we're in development mode
    const isDev = import.meta.env.DEV || import.meta.env.MODE === "development";
    
    return createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: {
          getItem: (key: string) => {
            return cookies.get(key)?.value ?? null;
          },
          setItem: (key: string, value: string) => {
            cookies.set(key, value, {
              httpOnly: true,
              secure: !isDev, // Only use secure cookies in production
              sameSite: "lax",
              path: "/",
              maxAge: 60 * 60 * 24 * 7, // 7 days
            });
          },
          removeItem: (key: string) => {
            cookies.delete(key, { path: "/" });
          },
        },
      },
    });
  }

  // Fallback: create client without cookie support (for backward compatibility)
  return createClient<Database>(supabaseUrl, supabaseAnonKey);
}
