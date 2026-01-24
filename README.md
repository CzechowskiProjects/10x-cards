# GardenPlanner AI

*AI-powered garden planting plans in minutes — tailored to your conditions and preferences.*

[![Node.js](https://img.shields.io/badge/node-22.14.0-339933?logo=node.js&logoColor=white)](#uruchomienie-lokalne)
[![Astro](https://img.shields.io/badge/astro-5.x-ff5d01?logo=astro&logoColor=white)](#tech-stack)
[![React](https://img.shields.io/badge/react-19.x-149eca?logo=react&logoColor=white)](#tech-stack)
[![License](https://img.shields.io/badge/license-MIT-blue)](#license)

Aplikacja webowa pomagająca w doborze roślin i planowaniu nasadzeń. Generuje spersonalizowane plany ogrodowe (OpenRouter / Gemini) na podstawie profilu użytkownika i opisu oczekiwań.

**Cel:** skrócenie czasu planowania ogrodu z godzin do minut.

## Spis treści

- [Opis projektu](#opis-projektu)
- [Tech stack](#tech-stack)
- [Uruchomienie lokalne](#uruchomienie-lokalne)
- [Skrypty](#skrypty)
- [Zakres MVP](#zakres-mvp)
- [Status projektu](#status-projektu)
- [Licencja](#licencja)

## Opis projektu

GardenPlanner AI to aplikacja dla ogrodników amatorów. Użytkownik:

- zakłada konto (email + hasło lub Google OAuth),
- uzupełnia profil ogrodniczy (strefa, nasłonecznienie, gleba, wielkość ogrodu),
- opisuje oczekiwania w formularzu,
- otrzymuje wygenerowany plan nasadzeń z listą roślin, rozmieszczeniem i pielęgnacją,
- zapisuje, przegląda, edytuje tytuły i usuwa plany.

## Tech stack

- **Frontend:** Astro 5 + React (islands) + TypeScript
- **Styling:** Tailwind CSS 4 + shadcn/ui
- **Backend:** Supabase (PostgreSQL, Auth, SDK)
- **Auth:** Supabase Auth — email + hasło (rejestracja, logowanie, reset hasła) oraz Google OAuth
- **AI:** OpenRouter (`google/gemini-2.0-flash-exp:free`), opcjonalnie Gemini (`GEMINI_API_KEY`)
- **Hosting (planowane):** Vercel lub Netlify
- **CI/CD:** GitHub Actions
- **Testy:** Playwright (E2E), Vitest (jednostkowe)

## Uruchomienie lokalne

Aplikacja znajduje się w katalogu `10x-astro-starter/`.

### Wymagania

- **Node.js:** `22.14.0` (zob. `10x-astro-starter/.nvmrc`)
- **npm:** dołączony do Node.js

### Instalacja

```bash
cd 10x-astro-starter
npm install
```

### Zmienne środowiskowe

Utwórz plik `.env` w `10x-astro-starter/` (wzór: `.env.example`):

```bash
# Supabase
PUBLIC_SUPABASE_URL=https://xxx.supabase.co
PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJ...   # service role / anon – w zależności od konfiguracji

# AI (OpenRouter – używane do generowania planów)
OPENROUTER_API_KEY=sk-or-...

# Opcjonalnie: bezpośredni Gemini (jeśli używany)
# GEMINI_API_KEY=AIza...
```

### Uruchomienie

```bash
npm run dev
```

### Build i podgląd produkcyjny

```bash
npm run build
npm run preview
```

## Skrypty

Z katalogu `10x-astro-starter/`:

| Skrypt | Opis |
|--------|------|
| `npm run dev` | Serwer deweloperski |
| `npm run build` | Build produkcyjny |
| `npm run preview` | Podgląd builda |
| `npm run astro` | Astro CLI |
| `npm run lint` | ESLint |
| `npm run lint:fix` | ESLint z auto‑poprawkami |
| `npm run format` | Prettier |
| `npm run test` | Vitest (watch) |
| `npm run test:run` | Vitest (jednorazowo) |
| `npm run test:coverage` | Vitest z pokryciem |
| `npm run test:e2e` | Playwright (E2E) |
| `npm run test:e2e:ui` | Playwright z UI |
| `npm run test:e2e:debug` | Playwright w trybie debug |
| `npm run test:workflow` | Pełny workflow testów (skrypt) |

## Zakres MVP

### Zaimplementowane

- **Autentykacja:** rejestracja (email + hasło), logowanie, wylogowanie, reset hasła, Google OAuth (callback)
- **Profil ogrodniczy:** strefa (5a–7b), nasłonecznienie, typ gleby, wielkość ogrodu; edycja
- **Generator planów:** pole na opis, przycisk generowania, stan ładowania, wyświetlanie planu (tytuł + treść), limit 10 planów/dzień na użytkownika
- **Plany (CRUD):** zapisywanie, lista, szczegóły, edycja tytułu, usuwanie z potwierdzeniem
- **Kopiowanie:** kopiowanie planu do schowka (markdown/tekst)

### Poza MVP

- Integracje e‑commerce, wizualizacje 2D/3D, rozpoznawanie roślin ze zdjęć
- Udostępnianie planów, aplikacja mobilna, powiadomienia, kalendarz prac
- Wiele ogrodów na konto, edycja treści planu (poza tytułem)

## Status projektu

- **Stan:** aplikacja w `10x-astro-starter/` jest **funkcjonalna** — auth, profil, generator, plany, dashboard.
- **Dokumentacja:** `.ai/prd.md`, `.ai/tech-stack.md`, plany widoków w `.ai/`.
- **CI:** lint, testy jednostkowe i E2E w GitHub Actions (m.in. `pull-request.yml`, `test-workflow.yml`).

## Licencja

**MIT** (zob. `10x-astro-starter/README.md`).
