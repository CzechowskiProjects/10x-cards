import { createClient } from "@supabase/supabase-js";
import { useMemo } from "react";

import type { Database } from "@/db/database.types";

/**
 * Custom hook for creating a Supabase client on the client side.
 *
 * This hook creates a Supabase client instance using PUBLIC environment variables
 * that are available in the browser. The client is memoized to prevent unnecessary
 * re-creation on re-renders.
 *
 * @returns Supabase client instance configured for client-side use, or null if environment variables are missing
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const supabase = useSupabaseClient();
 *   if (!supabase) {
 *     return <div>Configuration error</div>;
 *   }
 *   // Use supabase client...
 * }
 * ```
 */
export function useSupabaseClient(): ReturnType<typeof createClient<Database>> | null {
  return useMemo(() => {
    const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
      if (import.meta.env.DEV) {
        console.error(
          "Missing Supabase environment variables. Please set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY in your .env file."
        );
      }
      return null;
    }

    return createClient<Database>(supabaseUrl, supabaseAnonKey);
  }, []);
}
