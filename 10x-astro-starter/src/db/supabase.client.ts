import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AstroCookies } from "astro";

import type { Database } from "../db/database.types.ts";
import { fromBase64, toBase64 } from "../lib/utils/supabase-cookies.ts";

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
    const isDev = import.meta.env.DEV || import.meta.env.MODE === "development";

    return createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: {
          getItem: (key: string) => {
            const raw = cookies.get(key)?.value ?? null;
            if (!raw) return null;
            return fromBase64(raw);
          },
          setItem: (key: string, value: string) => {
            cookies.set(key, toBase64(value), {
              httpOnly: true,
              secure: !isDev,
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

  return createClient<Database>(supabaseUrl, supabaseAnonKey);
}

/** Klient bez persistencji – do walidacji tokenów (np. sync-session w CF Workers, gdzie nie ma localStorage). */
export function getSupabaseClientNoStorage(): SupabaseClient<Database> {
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.SUPABASE_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_KEY");
  }
  const noop = {
    getItem: () => null,
    setItem: () => void 0,
    removeItem: () => void 0,
  };
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: { storage: noop, persistSession: false },
  });
}
