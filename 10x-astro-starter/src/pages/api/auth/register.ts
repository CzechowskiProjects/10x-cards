import type { APIRoute } from "astro";

interface RegisterBody {
  email?: string;
  password?: string;
  fullName?: string;
}

interface AuthResponse {
  success: boolean;
  message?: string;
  error?: string;
  user?: unknown;
  /** Gdy konfirmacja email wyłączona – sesja w ciasteczkach, klient może od razu przekierować. */
  session?: unknown;
}

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = (await request.json()) as RegisterBody;
    const { email, password, fullName } = body;

    if (!email || !password) {
      return new Response(JSON.stringify({ success: false, error: "Email i hasło są wymagane" } as AuthResponse), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (password.length < 8) {
      return new Response(
        JSON.stringify({ success: false, error: "Hasło musi mieć minimum 8 znaków" } as AuthResponse),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const origin = new URL(request.url).origin;
    const { data, error } = await locals.supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName || "" },
        emailRedirectTo: `${origin}/api/auth/callback`,
      },
    });

    if (error) {
      return new Response(JSON.stringify({ success: false, error: error.message } as AuthResponse), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: data.session
          ? "Konto utworzone. Przekierowujemy..."
          : "Konto utworzone. Sprawdź email aby potwierdzić rejestrację.",
        user: data.user,
        session: data.session ?? undefined,
      } as AuthResponse),
      { status: 201, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    // eslint-disable-next-line no-console -- log w catch API
    console.error("[api/auth/register]", err);
    return new Response(
      JSON.stringify({ success: false, error: "Wystąpił błąd podczas rejestracji" } as AuthResponse),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};
