import type { APIRoute } from "astro";
import { buildSetCookieHeader, createServerSession } from "../../lib/session-db";

/**
 * POST /api/sync-session
 *
 * Zapisuje sesję w Supabase (public.user_sessions) i ustawia ciasteczko sb-session-id.
 * Tokeny z Supabase Auth trafiają do DB; w ciasteczku tylko UUID sesji.
 *
 * Request Body:
 * { "access_token": "...", "refresh_token": "..." }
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

    const sessionId = await createServerSession(access_token, refresh_token);
    const setCookie = buildSetCookieHeader(sessionId);

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": setCookie,
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console -- log w catch API
    console.error("[sync-session]", msg);
    const body: { error: string; details?: { message: string } } = {
      error: "Failed to sync session",
    };
    if (import.meta.env.DEV) {
      body.details = { message: msg };
    }
    return new Response(JSON.stringify(body), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
