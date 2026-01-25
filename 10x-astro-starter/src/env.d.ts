/// <reference types="astro/client" />

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./db/database.types.ts";
import type { Session, User } from "@supabase/supabase-js";

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient<Database>;
      session: Session | null;
      user: User | null;
    }
  }
}

interface ImportMetaEnv {
  readonly SUPABASE_URL: string;
  readonly SUPABASE_KEY: string;
  /** Klucz service role – do odczytu/zapisu public.user_sessions (middleware, sync-session). Wymagany przy sesjach w DB. */
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
  /** JWT Secret z Supabase (Project Settings → API) – do weryfikacji access_token przy zapisie sesji. Wymagany przy sesjach w DB. */
  readonly SUPABASE_JWT_SECRET?: string;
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
