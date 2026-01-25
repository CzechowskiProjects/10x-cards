# 10x Astro Starter

A modern, opinionated starter template for building fast, accessible, and AI-friendly web applications.

## Tech Stack

- [Astro](https://astro.build/) v5.5.5 - Modern web framework for building fast, content-focused websites
- [React](https://react.dev/) v19.0.0 - UI library for building interactive components
- [TypeScript](https://www.typescriptlang.org/) v5 - Type-safe JavaScript
- [Tailwind CSS](https://tailwindcss.com/) v4.0.17 - Utility-first CSS framework

## Prerequisites

- Node.js v22.14.0 (as specified in `.nvmrc`)
- npm (comes with Node.js)

## Getting Started

1. Clone the repository:

```bash
git clone https://github.com/przeprogramowani/10x-astro-starter.git
cd 10x-astro-starter
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

Create a `.env` file in the root directory (copy from `.env.example` if it exists) and add the following variables:

```bash
# OpenRouter API Key (required for AI features)
OPENROUTER_API_KEY=your-openrouter-api-key-here
# OpenRouter model (optional). Domyślnie: google/gemini-2.0-flash-exp:free.
# Przy wykupionych kredytach ustaw: OPENROUTER_MODEL=google/gemini-2.0-flash-exp (unikasz limitów darmowego tieru).
# OPENROUTER_MODEL=google/gemini-2.0-flash-exp

# Supabase Configuration
PUBLIC_SUPABASE_URL=your-supabase-url
PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_URL=your-supabase-url
SUPABASE_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
# SUPABASE_JWT_SECRET – tylko przy legacy HS256 (Supabase → Project Settings → API → JWT Secret).
# Przy ES256/RS256 (nowe projekty) nie jest wymagane – weryfikacja przez JWKS (SUPABASE_URL).
# SUPABASE_JWT_SECRET=your-jwt-secret-from-supabase-api-settings

# Bazowy URL aplikacji (opcjonalne). Używane w linkach weryfikacyjnych (rejestracja, reset hasła, zmiana emaila).
# W produkcji ustaw np. PUBLIC_SITE_URL=https://gardner-ai.pages.dev
# Gdy nie ustawione, używane jest window.location.origin.
# PUBLIC_SITE_URL=https://gardner-ai.pages.dev
```

**Getting OpenRouter API Key:**

1. Sign up at [OpenRouter.ai](https://openrouter.ai/)
2. Go to your [API Keys page](https://openrouter.ai/keys)
3. Create a new API key
4. Copy the key and add it to your `.env` file

**Przy wykupionych kredytach OpenRouter:** Ustaw `OPENROUTER_MODEL=google/gemini-2.0-flash-exp` w `.env`. Model z `:free` ma ostre limity (częste 429); wersja bez `:free` korzysta z twoich kredytów.

4. Run the development server:

```bash
npm run dev
```

4. Build for production:

```bash
npm run build
```

### Deploy na Cloudflare Pages (CI/CD)

Workflow `master.yml` wdraża na Cloudflare Pages przy pushu na `main`. W repozytorium GitHub ustaw:

- **Secrets:** `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`

W workflow nazwa projektu Pages to `garder-ai` (w `.github/workflows/master.yml`).

W projekcie Pages w panelu Cloudflare dodaj zmienne środowiskowe (np. `SUPABASE_URL`, `SUPABASE_KEY`, `OPENROUTER_API_KEY`).

**Auth (Supabase @supabase/ssr):** Sesje w ciasteczkach (supabase-\*-auth-token). W Supabase Dashboard → **Authentication → URL Configuration** ustaw **Redirect URLs**: `https://twoja-domena.pages.dev/api/auth/callback`, `http://localhost:4321/api/auth/callback`. Stary `/auth/callback` przekierowuje na `/api/auth/callback`.

**Krok 2 – zmienne środowiskowe**

- Ten sam projekt **garder-ai** → **Settings** → **Variables and Secrets** (lub **Environment variables**)
- Dla **Production** (i ewentualnie **Preview**) ustaw:
  - `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` (albo `SUPABASE_URL`, `SUPABASE_KEY`) – **wymagane** do logowania (createSupabaseServerClient)
  - `SUPABASE_SERVICE_ROLE_KEY` – **nie jest wymagane** do auth (używane tylko przy starej warstwie `user_sessions`, jeśli zostanie)
  - `SUPABASE_JWT_SECRET` – nieużywane w nowym auth
  - `PUBLIC_SITE_URL=https://gardner-ai.pages.dev` ← **Build** – linki weryfikacyjne (rejestracja, reset hasła)
  - `OPENROUTER_API_KEY`

**Supabase – Redirect URLs:** W [Supabase Dashboard](https://supabase.com/dashboard) → **Authentication** → **URL Configuration** dodaj:

- **Site URL:** `https://gardner-ai.pages.dev`
- **Redirect URLs:** `https://gardner-ai.pages.dev/**`, `https://gardner-ai.pages.dev/auth/callback`, `https://gardner-ai.pages.dev/auth/reset-password`

Jeśli w CF jest rozdzielenie **Build** / **Runtime**: `PUBLIC_SUPABASE_URL` i `PUBLIC_SUPABASE_ANON_KEY` włącz dla **Build** (albo dla obu). Bez tego klient nie dostanie ich w JS i formularz logowania pokaże „Błąd konfiguracji”.

**Krok 3 – redeploy**

- **Deployments** → trzy kropki przy ostatnim deployu → **Retry deployment**  
  albo nowy push na `main`.

---

### 500 – zobacz dokładny błąd

Odpowiedź 500 zwraca puste body. Żeby zobaczyć przyczynę:

1. **Workers & Pages** → **garder-ai** → **Logs** (albo **Real-time logs**, **Functions**)
2. Otwórz `https://garder-ai.pages.dev/` w nowej karcie i odśwież
3. W logach szukaj np.:
   - `Missing Supabase environment variables` → brak `SUPABASE_URL` / `SUPABASE_KEY`
   - `Missing SUPABASE_SERVICE_ROLE_KEY` → brak zmiennej do sesji w DB. Przy ES256/RS256 nie trzeba `SUPABASE_JWT_SECRET` (weryfikacja przez JWKS). Przy legacy HS256 ustaw `SUPABASE_JWT_SECRET`.
   - `relation "user_sessions" does not exist` → zastosuj migrację: `supabase db push` albo SQL z `supabase/migrations/20260125000000_create_user_sessions_table.sql` w Supabase → SQL Editor.
   - inny stack/komunikat – wklej go, żeby dobrać poprawkę

---

### „Błąd logowania” / „Błąd konfiguracji. Skontaktuj się z administratorem.”

To się pojawia, gdy w przeglądarce brakuje `PUBLIC_SUPABASE_URL` lub `PUBLIC_SUPABASE_ANON_KEY` (hook `useSupabaseClient` zwraca `null`). Te zmienne są wstrzykiwane do JS **w czasie buildu**.

**Co zrobić:**

1. Projekt **garder-ai** → **Settings** → **Variables and Secrets**
2. Upewnij się, że są ustawione: `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY` (ta sama URL co `SUPABASE_URL`; do `PUBLIC_SUPABASE_ANON_KEY` – **klucz anon/public** z Supabase, nie service role).
3. **Ważne:** jeśli Cloudflare daje wybór **Build** / **Runtime** (lub **Production** / **Preview**): dla `PUBLIC_SUPABASE_*` włącz **Build** (albo oba). Same „Runtime”/„Production” bez Build nie wystarczą dla formularza logowania.
4. Zrób **Redeploy** (nowy build), żeby te wartości trafiły do klienta. Sam „Retry” bez zmiany zmiennych może nie przebudować z nowymi env.

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues

## Project Structure

```md
.
├── src/
│ ├── layouts/ # Astro layouts
│ ├── pages/ # Astro pages
│ │ └── api/ # API endpoints
│ ├── components/ # UI components (Astro & React)
│ └── assets/ # Static assets
├── public/ # Public assets
```

## AI Development Support

This project is configured with AI development tools to enhance the development experience, providing guidelines for:

- Project structure
- Coding practices
- Frontend development
- Styling with Tailwind
- Accessibility best practices
- Astro and React guidelines

### Cursor IDE

The project includes AI rules in `.cursor/rules/` directory that help Cursor IDE understand the project structure and provide better code suggestions.

### GitHub Copilot

AI instructions for GitHub Copilot are available in `.github/copilot-instructions.md`

### Windsurf

The `.windsurfrules` file contains AI configuration for Windsurf.

## Contributing

Please follow the AI guidelines and coding practices defined in the AI configuration files when contributing to this project.

## License

MIT
