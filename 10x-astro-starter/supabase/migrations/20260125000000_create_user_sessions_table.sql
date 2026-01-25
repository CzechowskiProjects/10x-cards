-- Tabela sesji serwerowych (tokeny z Supabase Auth).
-- Middleware czyta sesję po session_id z ciasteczka; tokeny służą do wywołań z RLS.
-- Tylko service_role ma dostęp (RLS, brak polityk dla anon/authenticated).

CREATE TABLE IF NOT EXISTS public.user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON public.user_sessions(expires_at);

ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

-- Brak polityk: anon i authenticated nie mają dostępu. service_role omija RLS.

COMMENT ON TABLE public.user_sessions IS 'Sesje serwerowe: id w ciasteczku, tokeny w DB. Dostęp tylko przez service_role.';
