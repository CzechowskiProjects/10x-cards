# GardenPlanner AI - Stack Technologiczny

## Podsumowanie

| Warstwa | Technologia | Wersja |
|---------|-------------|--------|
| Frontend | Astro + React | 5.x + 19.x |
| Styling | Tailwind CSS + shadcn/ui | 4.x |
| Język | TypeScript | 5.x |
| Backend | Supabase | latest |
| Baza danych | PostgreSQL (via Supabase) | 15.x |
| Auth | Supabase Auth (Google OAuth) | - |
| AI | Gemini 2.5 Flash (Google AI) | gemini-2.5-flash |
| Hosting | Cloudflare Pages | - |
| CI/CD | GitHub Actions | - |
| Testy | Playwright + Vitest | latest |

---

## Frontend

### Astro 5
**Dlaczego:** Framework optimized for content-focused websites z minimalnym JS. Idealny do szybkiego prototypowania z możliwością dodawania interaktywności przez React islands.

**Zalety dla projektu:**
- Zero JS by default = szybki loading
- Partial hydration (React tylko gdzie potrzebny)
- Built-in SSR dla bezpiecznych API calls
- Świetna dokumentacja i community

**Użycie:**
- Strony statyczne: landing, about
- SSR: dashboard, generator (potrzebuje auth)
- API routes: `/api/generate` (Gemini API)

### React 19 (islands)
**Dlaczego:** Interaktywne komponenty (formularze, listy, modalne) jako React islands w Astro.

**Komponenty React:**
- `ProfileForm.tsx` - formularz preferencji
- `GeneratorForm.tsx` - input + przycisk generowania
- `PlanCard.tsx` - wyświetlanie planu
- `PlansList.tsx` - lista z akcjami CRUD
- `DeleteConfirmModal.tsx` - potwierdzenie usunięcia
- `EditTitleModal.tsx` - edycja tytułu

### Tailwind CSS 4 + shadcn/ui
**Dlaczego:** Utility-first CSS + gotowe, dostępne komponenty React.

**shadcn/ui komponenty:**
- Button, Input, Select, Textarea
- Card, Dialog, Toast
- Skeleton (loading states)
- AlertDialog (potwierdzenie usunięcia)

---

## Backend

### Supabase
**Dlaczego:** Backend-as-a-Service z PostgreSQL, Auth i SDK. Eliminuje potrzebę pisania własnego backendu.

**Wykorzystane funkcje:**
- **Auth**: Google OAuth, session management
- **Database**: PostgreSQL z RLS
- **SDK**: `@supabase/supabase-js` dla JS/TS

### Struktura bazy danych

```sql
-- Rozszerzenie UUID
create extension if not exists "uuid-ossp";

-- Tabela profili (1:1 z auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  climate_zone text check (climate_zone in ('5a', '5b', '6a', '6b', '7a', '7b')),
  sunlight text check (sunlight in ('full_sun', 'partial_shade', 'full_shade')),
  soil_type text check (soil_type in ('clay', 'sandy', 'loam', 'universal')),
  garden_size text check (garden_size in ('small', 'medium', 'large')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Tabela planów nasadzeń
create table public.plans (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  user_input text not null,
  ai_response text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Indeksy
create index plans_user_id_idx on public.plans(user_id);
create index plans_created_at_idx on public.plans(created_at desc);

-- RLS Policies
alter table public.profiles enable row level security;
alter table public.plans enable row level security;

-- Profiles: użytkownik widzi/edytuje tylko swój profil
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Plans: pełny CRUD dla własnych planów
create policy "Users can view own plans"
  on public.plans for select
  using (auth.uid() = user_id);

create policy "Users can insert own plans"
  on public.plans for insert
  with check (auth.uid() = user_id);

create policy "Users can update own plans"
  on public.plans for update
  using (auth.uid() = user_id);

create policy "Users can delete own plans"
  on public.plans for delete
  using (auth.uid() = user_id);

-- Trigger do auto-tworzenia profilu przy rejestracji
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger do updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

create trigger plans_updated_at
  before update on public.plans
  for each row execute procedure public.handle_updated_at();
```

---

## AI Integration

### Gemini 2.5 Flash (Google AI)
**Dlaczego:** 1000 requestów dziennie za darmo, szybki, dobra jakość dla polskiego języka.

**Model:** `gemini-2.5-flash`

**Free tier limits:**
- 1000 requests/dzień
- 15 RPM (requests per minute)
- 250,000 TPM (tokens per minute)

**Implementacja:**

```typescript
// src/lib/gemini.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(import.meta.env.GEMINI_API_KEY);

export async function generateGardenPlan(
  profile: Profile,
  userInput: string
): Promise<{ title: string; plan: string }> {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const prompt = buildPrompt(profile, userInput);
  
  const result = await model.generateContent(prompt);
  const response = await result.response;
  const text = response.text();

  return parseResponse(text);
}

function buildPrompt(profile: Profile, userInput: string): string {
  return `Jesteś ekspertem ogrodnikiem specjalizującym się w polskich ogrodach.

WARUNKI OGRODU:
- Strefa klimatyczna: ${profile.climate_zone}
- Nasłonecznienie: ${profile.sunlight}
- Typ gleby: ${profile.soil_type}
- Wielkość: ${profile.garden_size}

OCZEKIWANIA UŻYTKOWNIKA:
${userInput}

Stwórz plan nasadzeń zawierający:
1. Krótki tytuł (max 50 znaków)
2. Listę 5-10 roślin z nazwami polskimi i łacińskimi
3. Dla każdej rośliny: krótki opis, wymagania, okres kwitnienia
4. Porady dotyczące rozmieszczenia
5. Wskazówki pielęgnacyjne

Odpowiedz w formacie:
TYTUŁ: [tytuł planu]

PLAN:
[treść planu w markdown]`;
}
```

**Instalacja:**
```bash
npm install @google/generative-ai
```

---

## Testy

### Playwright (E2E)
**Dlaczego:** Stabilne testy E2E, dobra dokumentacja, łatwa integracja z CI.

```typescript
// tests/e2e/full-flow.spec.ts
import { test, expect } from '@playwright/test';

test('pełny flow użytkownika', async ({ page }) => {
  // 1. Landing page
  await page.goto('/');
  await expect(page.getByText('GardenPlanner AI')).toBeVisible();

  // 2. Login (mock)
  await page.getByRole('button', { name: 'Zaloguj' }).click();
  
  // 3. Profil
  await page.selectOption('[name="climate_zone"]', '6b');
  await page.selectOption('[name="sunlight"]', 'partial_shade');
  await page.selectOption('[name="soil_type"]', 'loam');
  await page.selectOption('[name="garden_size"]', 'medium');
  await page.getByRole('button', { name: 'Zapisz' }).click();

  // 4. Generator
  await page.goto('/generate');
  await page.fill('textarea', 'Chcę kolorowy ogród z bylinami');
  await page.getByRole('button', { name: 'Wygeneruj' }).click();
  
  // 5. Czekaj na plan
  await expect(page.getByText('PLAN:')).toBeVisible({ timeout: 30000 });

  // 6. Zapisz
  await page.getByRole('button', { name: 'Zapisz plan' }).click();
  await expect(page.getByText('Plan zapisany')).toBeVisible();

  // 7. Lista planów
  await page.goto('/plans');
  await expect(page.getByRole('listitem')).toHaveCount(1);

  // 8. Edytuj tytuł
  await page.getByRole('button', { name: 'Edytuj' }).click();
  await page.fill('input[name="title"]', 'Mój ogród marzeń');
  await page.getByRole('button', { name: 'Zapisz' }).click();

  // 9. Usuń
  await page.getByRole('button', { name: 'Usuń' }).click();
  await page.getByRole('button', { name: 'Potwierdź' }).click();
  
  // 10. Sprawdź pustą listę
  await expect(page.getByText('Brak planów')).toBeVisible();
});
```

### Vitest (Unit)
**Dlaczego:** Szybkie testy jednostkowe, kompatybilne z Vite/Astro.

```typescript
// tests/unit/validation.test.ts
import { describe, it, expect } from 'vitest';
import { validateProfile, parseAIResponse } from '@/lib/utils';

describe('validateProfile', () => {
  it('zwraca błędy dla pustego profilu', () => {
    const errors = validateProfile({});
    expect(errors).toHaveLength(4);
  });

  it('akceptuje poprawny profil', () => {
    const errors = validateProfile({
      climate_zone: '6b',
      sunlight: 'full_sun',
      soil_type: 'loam',
      garden_size: 'medium',
    });
    expect(errors).toHaveLength(0);
  });
});

describe('parseAIResponse', () => {
  it('wyciąga tytuł i plan z odpowiedzi', () => {
    const response = `TYTUŁ: Ogród bylinowy

PLAN:
## Rośliny
- Lawenda`;

    const { title, plan } = parseAIResponse(response);
    expect(title).toBe('Ogród bylinowy');
    expect(plan).toContain('Lawenda');
  });
});
```

---

## CI/CD

### GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

env:
  GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
  PUBLIC_SUPABASE_URL: ${{ secrets.PUBLIC_SUPABASE_URL }}
  PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.PUBLIC_SUPABASE_ANON_KEY }}

jobs:
  lint-and-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run test:unit

  e2e:
    runs-on: ubuntu-latest
    needs: lint-and-test
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm run build
      - run: npm run test:e2e

  deploy:
    runs-on: ubuntu-latest
    needs: [lint-and-test, e2e]
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
      # Deploy do Cloudflare Pages (Wrangler / GitHub integracja)
```

---

## Hosting

### Cloudflare Pages
**Dlaczego:** Hosting na Cloudflare Pages z `@astrojs/cloudflare`. SSR, API routes i middleware działają przez Pages Functions (Cloudflare Workers).

**Zalety:**
- Darmowy tier: 100k requestów/dzień na Functions; assety statyczne bez limitu
- Use commercial na free
- Edge, niskie opóźnienia
- Oficjalny adapter Astro: `@astrojs/cloudflare`

**Uwaga:** Zastępuje `@astrojs/node` — runtime to Workers (V8), nie Node. Trzeba upewnić się, że API routes i middleware nie używają `node:*` ani innych API specyficznych dla Node.

**Instalacja:**
```bash
npx astro add cloudflare
```

---

## Zmienne środowiskowe

```bash
# .env.example
PUBLIC_SUPABASE_URL=https://xxx.supabase.co
PUBLIC_SUPABASE_ANON_KEY=eyJ...
GEMINI_API_KEY=AIza...
```

**Uwaga:** `GEMINI_API_KEY` tylko po stronie serwera (bez `PUBLIC_` prefix).

---

## Struktura projektu

```
garden-planner-ai/
├── .ai/
│   ├── prd.md
│   └── tech-stack.md
├── .github/
│   └── workflows/
│       └── ci.yml
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn/ui
│   │   ├── ProfileForm.tsx
│   │   ├── GeneratorForm.tsx
│   │   ├── PlanCard.tsx
│   │   ├── PlansList.tsx
│   │   ├── EditTitleModal.tsx
│   │   └── DeleteConfirmModal.tsx
│   ├── layouts/
│   │   └── Layout.astro
│   ├── lib/
│   │   ├── supabase.ts
│   │   ├── gemini.ts
│   │   ├── utils.ts
│   │   └── prompts/
│   │       └── garden-planner.ts
│   ├── pages/
│   │   ├── index.astro       # landing
│   │   ├── login.astro
│   │   ├── dashboard.astro
│   │   ├── profile.astro
│   │   ├── generate.astro
│   │   ├── plans/
│   │   │   ├── index.astro   # lista
│   │   │   └── [id].astro    # szczegóły
│   │   └── api/
│   │       └── generate.ts   # Gemini API
│   └── styles/
│       └── globals.css
├── tests/
│   ├── e2e/
│   │   └── full-flow.spec.ts
│   └── unit/
│       └── validation.test.ts
├── astro.config.mjs
├── tailwind.config.mjs
├── playwright.config.ts
├── vitest.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## Skrypty package.json

```json
{
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "lint": "eslint src --ext .ts,.tsx,.astro",
    "type-check": "astro check && tsc --noEmit",
    "test:unit": "vitest run",
    "test:e2e": "playwright test",
    "test": "npm run test:unit && npm run test:e2e"
  }
}
```

---

## Alternatywy rozważane

| Decyzja | Wybór | Alternatywa | Powód |
|---------|-------|-------------|-------|
| Framework | Astro | Next.js | Prostszy, mniej boilerplate |
| Backend | Supabase | Firebase | Open source, PostgreSQL |
| AI | Gemini 2.5 Flash | Claude API | 1000 req/dzień free |
| Hosting | Cloudflare Pages | Vercel, Netlify | Darmowy tier z użyciem komercyjnym, edge, 100k req/dzień (Pages Functions) |
| Testy E2E | Playwright | Cypress | Szybszy, mniej flaky |

---

## Uzasadnienie stacku dla AI-assisted development

1. **Popularność** - Astro, React, Tailwind mają ogromną bazę kodu w danych treningowych LLM
2. **Stabilne API** - żadna z technologii nie przeszła breaking changes w ostatnim roku
3. **TypeScript** - statyczne typowanie = mniej halucynacji AI
4. **Supabase SDK** - dobrze udokumentowane, AI zna wzorce
5. **shadcn/ui** - copy-paste components, łatwe do modyfikacji przez AI
6. **Gemini** - darmowy tier wystarczy na MVP i testy