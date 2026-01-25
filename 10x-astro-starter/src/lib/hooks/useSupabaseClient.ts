import { createClient } from "@supabase/supabase-js";
import { useMemo } from "react";

import type { Database } from "@/db/database.types";

type Client = ReturnType<typeof createClient<Database>>;

let clientInstance: Client | null = null;

function getSupabaseClient(): Client | null {
  if (clientInstance) return clientInstance;
  const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return null;
  clientInstance = createClient<Database>(supabaseUrl, supabaseAnonKey);
  return clientInstance;
}

/**
 * Hook zwracający wspólny (singleton) klient Supabase w przeglądarce.
 * Unika wielu instancji GoTrueClient w tej samej karcie.
 *
 * @returns Supabase client lub null, gdy brak PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY
 */
export function useSupabaseClient(): Client | null {
  return useMemo(() => getSupabaseClient(), []);
}
