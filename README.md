# GardenPlanner AI
*AI-powered garden planting plans in minutes — tailored to your conditions and preferences.*

[![Node.js](https://img.shields.io/badge/node-22.14.0-339933?logo=node.js&logoColor=white)](#getting-started-locally)
[![Astro](https://img.shields.io/badge/astro-5.x-ff5d01?logo=astro&logoColor=white)](#tech-stack)
[![React](https://img.shields.io/badge/react-19.x-149eca?logo=react&logoColor=white)](#tech-stack)
[![License](https://img.shields.io/badge/license-MIT-blue)](#license)

## Table of contents

- [Project name](#project-name)
- [Project description](#project-description)
- [Tech stack](#tech-stack)
- [Getting started locally](#getting-started-locally)
- [Available scripts](#available-scripts)
- [Project scope](#project-scope)
- [Project status](#project-status)
- [License](#license)

## Project name

**GardenPlanner AI**

## Project description

GardenPlanner AI is a web application that helps amateur gardeners choose plants and plan garden plantings. It uses **Gemini 2.5 Flash** to generate personalized planting plans based on the user’s garden conditions (climate zone, sunlight, soil type, garden size) and a free-form description of expectations.

**Goal:** reduce garden planning time from hours to minutes by automating plant selection for specific conditions.

## Tech stack

- **Frontend**: Astro 5 + React islands + TypeScript
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **Backend**: Supabase (PostgreSQL + Auth + SDK)
- **Auth**: Google OAuth via Supabase Auth
- **AI**: Gemini 2.5 Flash (`gemini-2.5-flash`)
- **Hosting (planned)**: Vercel (or Netlify)
- **CI/CD (planned)**: GitHub Actions
- **Testing (planned)**: Playwright (E2E) + Vitest (unit)

## Getting started locally

This repository currently contains the application scaffold in the `10x-astro-starter/` directory.

### Prerequisites

- **Node.js**: `22.14.0` (see `10x-astro-starter/.nvmrc`)
- **npm**: bundled with Node.js

### Setup

```bash
cd 10x-astro-starter
npm install
```

### Run the app

```bash
npm run dev
```

### Build & preview

```bash
npm run build
npm run preview
```

### Environment variables (planned)

The product spec expects these variables (names may change when implemented):

```bash
PUBLIC_SUPABASE_URL=https://xxx.supabase.co
PUBLIC_SUPABASE_ANON_KEY=eyJ...
GEMINI_API_KEY=AIza...
```

## Available scripts

Run from `10x-astro-starter/`:

- **`npm run dev`**: start the development server
- **`npm run build`**: build for production
- **`npm run preview`**: preview the production build
- **`npm run astro`**: run Astro CLI
- **`npm run lint`**: run ESLint
- **`npm run lint:fix`**: fix ESLint issues automatically
- **`npm run format`**: format files with Prettier

## Project scope

### MVP features

- **Authentication**
  - Google OAuth via Supabase Auth
  - automatic profile creation on first login
  - logout
- **Gardening profile (editable)**
  - climate zone: 5a / 5b / 6a / 6b / 7a / 7b (Poland)
  - sunlight: full sun / partial shade / shade
  - soil type: clay / sandy / loam / universal
  - garden size: small / medium / large
- **Planting plan generator**
  - free-text “Describe your garden and expectations”
  - example prompts / helpful placeholders
  - generate button + loading state (5–15 seconds)
  - show generated plan as markdown/text
  - AI-generated title (automatically)
- **Plans management (CRUD)**
  - create: save generated plan
  - read: list + details view
  - update: edit plan title only
  - delete: delete with confirmation
- **Copy to clipboard**
  - copy full plan as markdown/text

### Out of scope (MVP)

- e-commerce integrations (e.g. WooCommerce)
- 2D/3D garden visualization
- plant recognition from photos
- sharing plans between users
- mobile app (web responsive only)
- notifications / reminders / gardening calendar
- multiple gardens per user account
- editing the plan content (title-only edits)

## Project status

- **Current state**: codebase is currently a working **Astro starter scaffold** located in `10x-astro-starter/`.
- **MVP implementation**: described in `.ai/prd.md` and `.ai/tech-stack.md` and **not fully implemented yet**.
- **Local quality checks**: the scaffold builds successfully; linting is configured and can be auto-fixed.

## License

**MIT** (declared in `10x-astro-starter/README.md`).  
Note: there is currently **no root-level `LICENSE` file** in this repository.

