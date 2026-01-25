import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "../db/database.types.ts";

/**
 * Klient anon (bez auth). Używany w middleware gdy brak sesji.
 * Sesje są w public.user_sessions; klient z tokenem: getSupabaseClientWithToken.
 */
export function getSupabaseClient(): SupabaseClient<Database> {
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Missing Supabase environment variables. Please set SUPABASE_URL and SUPABASE_KEY in your .env file."
    );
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

/**
 * Klient z service role – omija RLS. Używany tylko na serwerze do:
 * - odczytu/zapisu public.user_sessions (middleware, sync-session, logout)
 * Wymaga SUPABASE_SERVICE_ROLE_KEY.
 */
export function getSupabaseServiceRoleClient(): SupabaseClient<Database> {
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const serviceKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (wymagane przy sesjach w DB)");
  }
  return createClient<Database>(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/**
 * Klient z tokenem użytkownika – do wywołań z RLS (np. w middleware po odczycie sesji z DB).
 * Używa anon key + nagłówek Authorization: Bearer &lt;access_token&gt;.
 */
export function getSupabaseClientWithToken(accessToken: string): SupabaseClient<Database> {
  const supabaseUrl = import.meta.env.SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.SUPABASE_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_KEY");
  }
  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
