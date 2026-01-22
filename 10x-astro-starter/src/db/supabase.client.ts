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
    return createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: {
          getItem: (key: string) => {
            return cookies.get(key)?.value ?? null;
          },
          setItem: (key: string, value: string) => {
            cookies.set(key, value, {
              httpOnly: true,
              secure: true,
              sameSite: "lax",
              path: "/",
            });
          },
          removeItem: (key: string) => {
            cookies.delete(key);
          },
        },
      },
    });
  }

  // Fallback: create client without cookie support (for backward compatibility)
  return createClient<Database>(supabaseUrl, supabaseAnonKey);
}
