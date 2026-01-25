import type { APIRoute } from "astro";

/**
 * GET /api/auth/logout – wylogowanie (signOut) i przekierowanie na /login.
 * Używane przez LogoutButton (window.location.href) oraz np. <a href="/api/auth/logout">.
 *
 * POST zwraca JSON (zgodnie z przewodnikiem), dla skryptów/API.
 */
export const GET: APIRoute = async ({ locals, redirect }) => {
  try {
    await locals.supabase.auth.signOut();
  } catch {
    // kontynuuj – i tak przekierowujemy
  }
  return redirect(`/login?success=${encodeURIComponent("Wylogowano pomyślnie")}`, 302);
};

export const POST: APIRoute = async ({ locals }) => {
  try {
    const { error } = await locals.supabase.auth.signOut();
    if (error) {
      return new Response(JSON.stringify({ success: false, error: error.message }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ success: true, message: "Wylogowano pomyślnie" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    // eslint-disable-next-line no-console -- log w catch API
    console.error("[api/auth/logout]", err);
    return new Response(JSON.stringify({ success: false, error: "Wystąpił błąd podczas wylogowywania" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
