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
SUPABASE_KEY=your-supabase-service-key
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

#### KV namespace SESSION (wymagane – bez tego 500)

Adapter `@astrojs/cloudflare` wymaga binda **SESSION** do KV. Binding ustaw w **Cloudflare Dashboard** (nie w `wrangler.jsonc`), żeby deploy z CI przechodził.

1. **Utwórz KV namespace:** Workers & Pages → KV → Create a namespace → nazwa np. `garder-ai-SESSION` → Add.

2. **Podłącz do Pages:** Wejdź w projekt Pages **garder-ai** → **Settings** → **Functions** → **KV namespace bindings** → **Add binding**:
   - Variable name: `SESSION`
   - KV namespace: wybierz `garder-ai-SESSION`
   - Save.

3. Zrób redeploy (push na `main` albo „Retry” w GitHub Actions).

### 500 Internal Server Error po deployu

Jeśli strona się buduje i wgrywa, ale pod adresem widzisz **500 Internal Server Error**, sprawdź:

1. **Binding KV `SESSION`**  
   - Workers & Pages → KV → Create a namespace (np. `garder-ai-SESSION`)  
   - Projekt Pages **garder-ai** → Settings → Functions → **KV namespace bindings** → Add:  
     - Variable name: `SESSION`, KV namespace: `garder-ai-SESSION`

2. **Zmienne środowiskowe w projekcie Pages**  
   Projekt **garder-ai** → Settings → Environment variables (Production / Preview). Ustaw m.in.:  
   - `SUPABASE_URL`  
   - `SUPABASE_KEY`  
   - `PUBLIC_SUPABASE_URL`  
   - `PUBLIC_SUPABASE_ANON_KEY`  
   - `OPENROUTER_API_KEY`  

   Bez `SUPABASE_URL` i `SUPABASE_KEY` middleware rzuca błąd przy każdym żądaniu → 500.

3. **Logi w Cloudflare**  
   Projekt Pages → **Functions** (lub **Real-time logs**) – tam widać faktyczny błąd (np. `Invalid binding 'SESSION'` albo `Missing Supabase environment variables`).

Po zmianach: **Redeploy** (Deployments → … → Retry deployment lub nowy push na `main`).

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
