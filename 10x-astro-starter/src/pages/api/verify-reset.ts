import type { APIRoute } from "astro";
import { getSupabaseClient } from "../../db/supabase.client";

/**
 * GET /api/verify-reset
 *
 * Handles password reset token verification from email link.
 * Supabase Auth API redirects here with token and type in query params or hash fragment.
 * Extracts token and type and redirects to reset password page.
 *
 * Query Params (from Supabase redirect):
 * - token: Password reset token from email
 * - type: Should be "recovery"
 * - redirect_to: Optional redirect URL (defaults to /auth/reset-password)
 *
 * Hash Fragment (alternative format from Supabase):
 * - access_token, refresh_token, etc. (if Supabase redirects with hash)
 */
export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  try {
    const hash = url.hash.substring(1); // Remove #
    const hashParams = hash ? new URLSearchParams(hash) : null;

    // Check for errors in hash fragment first (Supabase redirects with errors in hash)
    if (hashParams) {
      const error = hashParams.get("error");
      const errorCode = hashParams.get("error_code");
      const errorDescription = hashParams.get("error_description");

      if (error) {
        // Supabase redirected with an error - pass it to forgot-password page
        const errorParams = new URLSearchParams();
        errorParams.set("error", error);
        if (errorCode) errorParams.set("error_code", errorCode);
        if (errorDescription) errorParams.set("error_description", errorDescription);
        return redirect(`/forgot-password?${errorParams.toString()}`, 302);
      }

      // Check if Supabase already verified the token and provided access_token in hash
      // This means the token was valid and Supabase set up a session
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      const type = hashParams.get("type");

      if (accessToken && refreshToken && type === "recovery") {
        // Token was already verified by Supabase - set the session and redirect to reset password page
        const supabase = getSupabaseClient(cookies);
        
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (sessionError) {
          if (import.meta.env.DEV) {
            console.error("Failed to set session:", sessionError);
          }
          return redirect("/forgot-password?error=session_failed", 302);
        }

        // Session is set - redirect to reset password page (no token needed, session is enough)
        return redirect("/auth/reset-password", 302);
      }
    }

    // Try to get token and type from query params (fallback for direct links)
    const token = url.searchParams.get("token");
    const type = url.searchParams.get("type");
    const redirectTo = url.searchParams.get("redirect_to") || "/auth/reset-password";

    // If we have token and type in query params, verify them
    if (token && type) {
      if (type !== "recovery") {
        return redirect("/forgot-password?error=invalid_type", 302);
      }

      // Verify the token with Supabase
      const supabase = getSupabaseClient(cookies);
      const { error: verifyError } = await supabase.auth.verifyOtp({
        token_hash: token,
        type: "recovery",
      });

      if (verifyError) {
        if (import.meta.env.DEV) {
          console.error("Token verification error:", verifyError);
        }

        // Map Supabase errors to user-friendly messages
        let errorMessage = "invalid_token";
        if (verifyError.message?.includes("expired") || verifyError.message?.includes("otp_expired")) {
          errorMessage = "otp_expired";
        } else if (verifyError.message?.includes("already been used")) {
          errorMessage = "token_used";
        }

        return redirect(`/forgot-password?error=${errorMessage}`, 302);
      }

      // Token verified - redirect to reset password page with token and type
      const resetUrl = new URL(redirectTo, url.origin);
      resetUrl.searchParams.set("token", token);
      resetUrl.searchParams.set("type", type);

      return redirect(resetUrl.pathname + resetUrl.search, 302);
    }

    // No token found in query params or hash fragment
    return redirect("/forgot-password?error=missing_token", 302);
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error("Verify reset error:", error);
    }
    return redirect("/forgot-password?error=verification_failed", 302);
  }
};
