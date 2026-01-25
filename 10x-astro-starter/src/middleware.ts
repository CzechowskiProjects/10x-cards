import type { MiddlewareHandler } from "astro";
import type { Session } from "@supabase/supabase-js";
import { getSupabaseClient, getSupabaseClientWithToken, getSupabaseClientNoStorage } from "./db/supabase.client";
import { SESSION_COOKIE_NAME, getSessionFromDb, updateSessionTokens, deleteSession } from "./lib/session-db";

/**
 * Middleware: sesje z Supabase (public.user_sessions).
 * - Czyta sb-session-id z ciasteczka, ładuje wiersz z DB.
 * - Gdy access_token wygasł, odświeża przez refresh_token i aktualizuje wiersz.
 * - Ustawia context.locals.supabase (z Bearer) i context.locals.session.
 */
export const onRequest: MiddlewareHandler = async (context, next) => {
  const getAnon = () => getSupabaseClient();
  const hasServiceKey = !!import.meta.env.SUPABASE_SERVICE_ROLE_KEY;
  const clearAndAnon = (sessionId?: string) => {
    if (sessionId) {
      if (hasServiceKey) deleteSession(sessionId).catch(() => undefined);
      context.cookies.delete(SESSION_COOKIE_NAME, { path: "/" });
    }
    context.locals.supabase = getAnon();
    context.locals.session = null;
  };

  try {
    const sessionId = context.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionId) {
      context.locals.supabase = getAnon();
      context.locals.session = null;
      return next();
    }
    if (!hasServiceKey) {
      clearAndAnon(sessionId);
      return next();
    }

    const row = await getSessionFromDb(sessionId);
    if (!row) {
      clearAndAnon(sessionId);
      return next();
    }

    const expiresAtMs = new Date(row.expires_at).getTime();
    const needRefresh = expiresAtMs - Date.now() < 60_000;

    let accessToken = row.access_token;
    let session: Session;

    if (needRefresh) {
      const { data, error } = await getSupabaseClientNoStorage().auth.refreshSession({
        refresh_token: row.refresh_token,
      });
      if (error || !data.session) {
        clearAndAnon(sessionId);
        return next();
      }
      const exp = (data.session.expires_at ?? 0) * 1000;
      await updateSessionTokens(
        sessionId,
        data.session.access_token,
        data.session.refresh_token,
        new Date(exp).toISOString()
      );
      accessToken = data.session.access_token;
      session = data.session;
    } else {
      session = {
        user: {
          id: row.user_id,
          email: row.email ?? undefined,
          user_metadata: {},
          app_metadata: {},
          aud: "authenticated",
          created_at: "",
        },
        access_token: row.access_token,
        refresh_token: row.refresh_token,
        expires_at: Math.floor(expiresAtMs / 1000),
        expires_in: 3600,
        token_type: "bearer",
      } as Session;
    }

    context.locals.supabase = getSupabaseClientWithToken(accessToken);
    context.locals.session = session;
  } catch {
    try {
      const sid = context.cookies.get(SESSION_COOKIE_NAME)?.value;
      clearAndAnon(sid);
    } catch {
      context.locals.supabase = getAnon();
      context.locals.session = null;
    }
  }
  return next();
};
