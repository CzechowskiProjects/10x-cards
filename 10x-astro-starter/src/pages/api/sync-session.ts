import type { APIRoute } from "astro";
import { getSupabaseClient } from "../../db/supabase.client";
import { getSupabaseAuthCookieKey } from "../../lib/utils/supabase-cookies";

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
    const body = await request.json();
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
      if (import.meta.env.DEV) {
        console.error("Failed to sync session:", error);
      }
      return new Response(JSON.stringify({ error: "Failed to sync session" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Manually save session to cookies to ensure it's persisted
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

    const isDev = import.meta.env.DEV || import.meta.env.MODE === "development";

    cookies.set(cookieKey, sessionJson, {
      httpOnly: true,
      secure: !isDev,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error("Sync session error:", error);
    }
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
