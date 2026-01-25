/**
 * Sesje serwerowe w Supabase (public.user_sessions).
 * W ciasteczku tylko session_id; tokeny i dane użytkownika w DB.
 * Wymaga: SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET.
 */

import { jwtVerify } from "jose";
import { getSupabaseServiceRoleClient } from "../db/supabase.client";

export const SESSION_COOKIE_NAME = "sb-session-id";

const MAX_AGE = 60 * 60 * 24 * 7; // 7 dni

export function getSessionCookieOptions(): {
  httpOnly: boolean;
  secure: boolean;
  sameSite: "lax";
  path: string;
  maxAge: number;
} {
  const isDev = import.meta.env.DEV || import.meta.env.MODE === "development";
  return {
    httpOnly: true,
    secure: !isDev,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  };
}

export function buildSetCookieHeader(sessionId: string): string {
  const opts = getSessionCookieOptions();
  const parts = [`${SESSION_COOKIE_NAME}=${sessionId}`, "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${opts.maxAge}`];
  if (opts.secure) parts.push("Secure");
  return parts.join("; ");
}

/** Opis wiersza sesji z DB (bez access_token/refresh_token w typie zwrotnym – używamy wewnętrznie). */
export interface SessionRow {
  id: string;
  user_id: string;
  email: string | null;
  access_token: string;
  refresh_token: string;
  expires_at: string;
  created_at: string;
}

/**
 * Weryfikuje JWT (Supabase), wstawia sesję do user_sessions, zwraca id.
 * Wymaga SUPABASE_JWT_SECRET.
 */
export async function createServerSession(accessToken: string, refreshToken: string): Promise<string> {
  const secret = import.meta.env.SUPABASE_JWT_SECRET;
  if (!secret || typeof secret !== "string") {
    throw new Error("SUPABASE_JWT_SECRET jest wymagane do zapisu sesji w DB");
  }

  const { payload } = await jwtVerify(accessToken, new TextEncoder().encode(secret));
  const sub = payload.sub;
  const email = (payload.email as string) ?? null;
  const exp = typeof payload.exp === "number" ? payload.exp : Math.floor(Date.now() / 1000) + 3600;
  if (!sub) {
    throw new Error("JWT bez sub (user_id)");
  }

  const expiresAt = new Date(exp * 1000).toISOString();
  const supabase = getSupabaseServiceRoleClient();
  const { data, error } = await supabase
    .from("user_sessions")
    .insert({
      user_id: sub,
      email,
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_at: expiresAt,
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(`createServerSession: ${error.message}`);
  }
  if (!data?.id) {
    throw new Error("createServerSession: brak id po insert");
  }
  return data.id;
}

/**
 * Pobiera wiersz sesji po id. Zwraca null gdy brak.
 * Nie filtruje po expires_at – middleware sam decyduje o odświeżaniu tokena.
 */
export async function getSessionFromDb(sessionId: string): Promise<SessionRow | null> {
  const supabase = getSupabaseServiceRoleClient();
  const { data, error } = await supabase
    .from("user_sessions")
    .select("id, user_id, email, access_token, refresh_token, expires_at, created_at")
    .eq("id", sessionId)
    .single();

  if (error || !data) return null;
  return data as SessionRow;
}

/**
 * Aktualizuje tokeny po odświeżeniu.
 */
export async function updateSessionTokens(
  sessionId: string,
  accessToken: string,
  refreshToken: string,
  expiresAt: string
): Promise<void> {
  const supabase = getSupabaseServiceRoleClient();
  const { error } = await supabase
    .from("user_sessions")
    .update({ access_token: accessToken, refresh_token: refreshToken, expires_at: expiresAt })
    .eq("id", sessionId);

  if (error) {
    throw new Error(`updateSessionTokens: ${error.message}`);
  }
}

/**
 * Usuwa sesję z DB (logout).
 */
export async function deleteSession(sessionId: string): Promise<void> {
  const supabase = getSupabaseServiceRoleClient();
  await supabase.from("user_sessions").delete().eq("id", sessionId);
}
