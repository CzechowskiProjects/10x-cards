import { defineMiddleware } from "astro:middleware";
import { createSupabaseServerClient } from "./lib/supabase";

const PROTECTED_PREFIXES = ["/dashboard", "/profile", "/generate", "/plans"];
const AUTH_ROUTES = ["/login", "/register"];

export const onRequest = defineMiddleware(async (context, next) => {
  const supabase = createSupabaseServerClient(context.cookies);

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    // eslint-disable-next-line no-console -- diagnoza sesji
    console.error("[middleware] getSession:", sessionError.message);
  }

  // getUser() weryfikuje tożsamość z serwerem Auth – nie używaj session.user z getSession().
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError && session) {
    // eslint-disable-next-line no-console -- diagnoza użytkownika
    console.error("[middleware] getUser:", userError.message);
  }

  context.locals.supabase = supabase;
  // session tylko gdy mamy zweryfikowanego user; session.user nadpisane przez getUser()
  context.locals.session = session && user ? { ...session, user } : null;
  context.locals.user = user;

  const pathname = new URL(context.request.url).pathname;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isAuthRoute = AUTH_ROUTES.includes(pathname);

  if (isProtected && !user) {
    return context.redirect("/login");
  }

  if (isAuthRoute && user) {
    return context.redirect("/dashboard");
  }

  return next();
});
