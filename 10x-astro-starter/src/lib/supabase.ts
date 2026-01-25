import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { AstroCookies } from "astro";

import type { Database } from "../db/database.types";

const SUPABASE_URL = import.meta.env.PUBLIC_SUPABASE_URL || import.meta.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || import.meta.env.SUPABASE_KEY;

/**
 * Serwerowy klient Supabase z @supabase/ssr.
 * Zarządza sesją przez ciasteczka (get/set/remove) – zgodnie z przewodnikiem
 * Astro + Supabase + Cloudflare.
 *
 * Wymaga: PUBLIC_SUPABASE_URL i PUBLIC_SUPABASE_ANON_KEY (albo SUPABASE_URL / SUPABASE_KEY).
 */
export function createSupabaseServerClient(cookies: AstroCookies) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY (or SUPABASE_URL/SUPABASE_KEY) are required");
  }

  return createServerClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      get(key: string) {
        return cookies.get(key)?.value;
      },
      set(key: string, value: string, options: CookieOptions) {
        cookies.set(key, value, {
          ...options,
          path: "/",
          sameSite: "lax",
          secure: import.meta.env.PROD,
          httpOnly: true,
        });
      },
      remove(key: string, options: CookieOptions) {
        cookies.delete(key, {
          ...options,
          path: "/",
        });
      },
    },
  });
}
