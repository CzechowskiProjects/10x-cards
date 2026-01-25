import type { APIRoute } from "astro";

/**
 * GET /api/logout – przekierowanie do /api/auth/logout (kompatybilność wsteczna).
 * Nowe linki/LogoutButton używają /api/auth/logout.
 */
export const GET: APIRoute = ({ redirect }) => {
  return redirect("/api/auth/logout", 302);
};
