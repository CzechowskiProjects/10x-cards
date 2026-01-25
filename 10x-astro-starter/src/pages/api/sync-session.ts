import type { APIRoute } from "astro";
import { getSupabaseClientNoStorage } from "../../db/supabase.client";
import { getSupabaseAuthCookieKey, toBase64 } from "../../lib/utils/supabase-cookies";

/**
 * POST /api/sync-session
 *
 * Syncs session from client-side localStorage to server-side cookies.
 * This is needed because client-side Supabase client stores session in localStorage,
 * but middleware needs it in cookies.
 *
 * Request Body:
 * {
 *   "access_token": "...",
 *   "refresh_token": "..."
 * }
 */
export const POST: APIRoute = async ({ request }) => {
  try {
    const body = (await request.json()) as { access_token?: string; refresh_token?: string };
    const { access_token, refresh_token } = body;

    if (!access_token || !refresh_token) {
      return new Response(JSON.stringify({ error: "Missing tokens" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // No-op storage + persistSession: false – w Workers nie ma localStorage, setSession by rzucał
    const supabase = getSupabaseClientNoStorage();

    const { data, error } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });

    if (error || !data.session) {
      console.error("[sync-session] setSession error:", error?.message ?? "no session");
      return new Response(JSON.stringify({ error: "Failed to sync session" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = import.meta.env.SUPABASE_URL;
    const cookieKey = getSupabaseAuthCookieKey(supabaseUrl);
    const u = data.session.user;

    // Minimalny user – pełny obiekt często >4KB w ciasteczku, przeglądarka odrzuca
    const sessionJson = JSON.stringify({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
      expires_in: data.session.expires_in,
      token_type: data.session.token_type,
      user: u ? { id: u.id, email: u.email ?? null } : null,
    });
    if (sessionJson.length < 20) {
      console.error("[sync-session] sessionJson too short:", sessionJson.length);
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const cookieValue = toBase64(sessionJson);
    if (!cookieValue || cookieValue.length < 10) {
      console.error("[sync-session] cookie value too short:", cookieValue?.length ?? 0);
      return new Response(JSON.stringify({ error: "Failed to encode session" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (cookieValue.length > 4000) {
      console.error("[sync-session] cookie too large:", cookieValue.length);
    }
    const isDev = import.meta.env.DEV || import.meta.env.MODE === "development";
    const maxAge = 60 * 60 * 24 * 7; // 7 days

    // Wartość w cudzysłowach – base64 ma "="; bez cudzysłowów część parserów może uciąć
    const setCookie =
      `${cookieKey}="${cookieValue}"; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}` + (isDev ? "" : "; Secure");

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "Set-Cookie": setCookie,
      "X-Debug-Cookie-Len": String(cookieValue.length),
    };

    return new Response(JSON.stringify({ success: true }), { status: 200, headers });
  } catch (err) {
    console.error("[sync-session] error:", err instanceof Error ? err.message : String(err));
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
