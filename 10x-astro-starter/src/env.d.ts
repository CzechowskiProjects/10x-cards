/// <reference types="astro/client" />

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/database.types.ts";

import type { Session } from "@supabase/supabase-js";

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient<Database> | null;
      session: Session | null;
    }
  }
}

interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_KEY: string;
  readonly PUBLIC_SUPABASE_URL: string;
  readonly PUBLIC_SUPABASE_ANON_KEY: string;
  /**
   * Bazowy URL aplikacji (np. https://gardner-ai.pages.dev).
   * Używany w linkach weryfikacyjnych (rejestracja, reset hasła, zmiana emaila).
   * Jeśli nie ustawione, używane jest window.location.origin.
   */
  readonly PUBLIC_SITE_URL?: string;
  readonly OPENROUTER_API_KEY: string;
  /** Model OpenRouter, np. google/gemini-2.0-flash-exp (paid) lub google/gemini-2.0-flash-exp:free. Domyślnie :free. */
  readonly OPENROUTER_MODEL?: string;
  readonly GEMINI_API_KEY: string;
  // more env variables...
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
