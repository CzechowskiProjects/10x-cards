import type { APIRoute } from "astro";
import { getSupabaseClient } from "../../db/supabase.client";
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
export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const body = (await request.json()) as { access_token?: string; refresh_token?: string };
    const { access_token, refresh_token } = body;

    if (!access_token || !refresh_token) {
      return new Response(JSON.stringify({ error: "Missing tokens" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Create Supabase client with cookies
    const supabase = getSupabaseClient(cookies);

    // Set the session using the tokens from client
    const { data, error } = await supabase.auth.setSession({
      access_token,
      refresh_token,
    });

    if (error || !data.session) {
      return new Response(JSON.stringify({ error: "Failed to sync session" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = import.meta.env.SUPABASE_URL;
    const cookieKey = getSupabaseAuthCookieKey(supabaseUrl);

    const sessionJson = JSON.stringify({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
      expires_at: data.session.expires_at,
      expires_in: data.session.expires_in,
      token_type: data.session.token_type,
      user: data.session.user,
    });

    // Base64 – wartości JSON (cudzysłowy, przecinki) mogły psuć Set-Cookie i dawać pustą wartość
    const cookieValue = toBase64(sessionJson);

    const isDev = import.meta.env.DEV || import.meta.env.MODE === "development";

    cookies.set(cookieKey, cookieValue, {
      httpOnly: true,
      secure: !isDev,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    const res = new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
    // Jawnie dołączamy Set-Cookie – przy new Response() w APIRoute cookies.set() może nie być mergowane
    for (const h of cookies.headers()) {
      res.headers.append("Set-Cookie", h);
    }
    return res;
  } catch {
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
