import type { APIRoute } from "astro";
import { isProfileComplete } from "../../../types";

/**
 * GET /api/auth/callback
 *
 * Odbiera ?code= z OAuth / magic link / potwierdzenia email.
 * exchangeCodeForSession ustawia ciasteczka Supabase (przez @supabase/ssr).
 * Zachowana logika: isProfileComplete, returnUrl, przekierowanie do /profile gdy profil niekompletny.
 */
export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const code = url.searchParams.get("code");
  const errorParam = url.searchParams.get("error");

  if (errorParam) {
    return redirect(`/login?error=oauth_error&details=${encodeURIComponent(errorParam)}`, 302);
  }

  if (!code) {
    return redirect("/login?error=missing_code", 302);
  }

  const { error } = await locals.supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // eslint-disable-next-line no-console -- diagnoza callback
    console.error("[api/auth/callback] exchangeCodeForSession:", error.message);
    return redirect("/login?error=callback_failed", 302);
  }

  const {
    data: { user },
  } = await locals.supabase.auth.getUser();
  if (!user) {
    return redirect("/login?error=session_failed", 302);
  }

  const { data: profile, error: profileError } = await locals.supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return redirect("/profile?returnUrl=/dashboard", 302);
  }

  if (!isProfileComplete(profile)) {
    return redirect("/profile?returnUrl=/dashboard", 302);
  }

  const returnUrlParam = url.searchParams.get("returnUrl") || url.searchParams.get("next");
  let redirectUrl = "/dashboard";

  if (returnUrlParam) {
    try {
      const base = url.origin;
      const u = new URL(returnUrlParam.startsWith("/") ? returnUrlParam : `/${returnUrlParam}`, base);
      if (u.origin === base) {
        redirectUrl = u.pathname + u.search + u.hash;
      }
    } catch {
      redirectUrl = "/dashboard";
    }
  }

  return redirect(redirectUrl, 302);
};
