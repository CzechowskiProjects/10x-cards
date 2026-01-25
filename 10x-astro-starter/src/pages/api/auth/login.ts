import type { APIRoute } from "astro";

interface LoginBody {
  email?: string;
  password?: string;
}

interface AuthResponse {
  success: boolean;
  message?: string;
  error?: string;
  user?: unknown;
  session?: unknown;
}

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body = (await request.json()) as LoginBody;
    const { email, password } = body;

    if (!email || !password) {
      return new Response(JSON.stringify({ success: false, error: "Email i hasło są wymagane" } as AuthResponse), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { data, error } = await locals.supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return new Response(JSON.stringify({ success: false, error: error.message } as AuthResponse), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Zalogowano pomyślnie",
        user: data.user,
        session: data.session,
      } as AuthResponse),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    // eslint-disable-next-line no-console -- log w catch API
    console.error("[api/auth/login]", err);
    return new Response(JSON.stringify({ success: false, error: "Wystąpił błąd podczas logowania" } as AuthResponse), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
