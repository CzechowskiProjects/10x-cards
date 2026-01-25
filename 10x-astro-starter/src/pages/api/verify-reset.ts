import type { APIRoute } from "astro";

/**
 * GET /api/verify-reset
 *
 * Weryfikacja linku resetu hasła (token/type w query).
 * Tylko przekierowuje na /auth/reset-password z tokenem – verifyOtp wykonuje ResetPasswordForm
 * (jednorazowy token zużywa się przy pierwszym verifyOtp; nie wolno go wywołać tu i w Form).
 *
 * Uwaga: Fragment URL (#access_token=...) nie jest wysyłany w HTTP – serwer go nie widzi.
 * Flow z hashem obsługuje wyłącznie ResetPasswordForm po stronie klienta (/auth/reset-password).
 */
export const GET: APIRoute = async ({ url, redirect }) => {
  try {
    const token = url.searchParams.get("token");
    const type = url.searchParams.get("type");
    const redirectTo = url.searchParams.get("redirect_to") || "/auth/reset-password";

    if (token && type) {
      if (type !== "recovery") {
        return redirect("/forgot-password?error=invalid_type", 302);
      }

      const resetUrl = new URL(redirectTo, url.origin);
      resetUrl.searchParams.set("token", token);
      resetUrl.searchParams.set("type", type);
      return redirect(resetUrl.pathname + resetUrl.search, 302);
    }

    return redirect("/forgot-password?error=missing_token", 302);
  } catch {
    return redirect("/forgot-password?error=verification_failed", 302);
  }
};
