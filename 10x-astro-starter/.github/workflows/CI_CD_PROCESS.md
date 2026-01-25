# 🔄 Proces CI/CD - GitHub Actions Workflow

## 📊 Wizualizacja procesu

```
┌─────────────────────────────────────────────────────────────────┐
│                    PULL REQUEST CREATED                         │
│              (trigger: pull_request → main)                      │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
        ┌────────────────────────────────────┐
        │   🔍 JOB 1: LINT                   │
        │   Status: ⏳ Running...            │
        │   ──────────────────────────────   │
        │   ✓ Checkout code                  │
        │   ✓ Setup Node.js 22               │
        │   ✓ Install dependencies (npm ci)  │
        │   ⏳ Run linter (npm run lint)     │
        └────────────┬───────────────────────┘
                     │
        ┌────────────▼───────────────────────┐
        │   ✅ LINT PASSED                   │
        │   Duration: ~30s                   │
        └────────────┬───────────────────────┘
                     │
        ┌────────────┴───────────────────────┐
        │                                     │
        ▼                                     ▼
┌───────────────────────┐         ┌───────────────────────┐
│   🧪 JOB 2: UNIT TEST  │         │   🎭 JOB 3: E2E TEST   │
│   Status: ⏳ Running...│         │   Status: ⏳ Running...│
│   ─────────────────────│         │   ─────────────────────│
│   ✓ Checkout code      │         │   ✓ Checkout code      │
│   ✓ Setup Node.js 22   │         │   ✓ Setup Node.js 22   │
│   ✓ Install deps       │         │   ✓ Install deps       │
│   ⏳ Run tests         │         │   ✓ Install Playwright │
│   ⏳ Generate coverage │         │     (Chromium only)    │
│   ⏳ Upload artifacts  │         │   ✓ Build application  │
│                        │         │   ⏳ Run E2E tests      │
│                        │         │   ⏳ Upload reports      │
└────────────────────────┘         └────────────────────────┘
        │                                     │
        │                                     │
        ▼                                     ▼
┌───────────────────────┐         ┌───────────────────────┐
│   ✅ UNIT TEST PASSED  │         │   ✅ E2E TEST PASSED   │
│   Duration: ~2min      │         │   Duration: ~5min     │
│   Coverage: 85%        │         │   Tests: 12/12 ✅     │
│   Artifacts: uploaded  │         │   Artifacts: uploaded │
└────────────────────────┘         └───────────────────────┘
        │                                     │
        └────────────┬────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────┐
        │   💬 JOB 4: STATUS COMMENT          │
        │   Status: ⏳ Running...             │
        │   ──────────────────────────────    │
        │   ✓ Checkout code                   │
        │   ⏳ Create/Update PR comment       │
        └────────────┬────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────┐
        │   ✅ STATUS COMMENT CREATED        │
        │   Duration: ~5s                    │
        │   ──────────────────────────────   │
        │   Comment posted to PR:            │
        │   ┌─────────────────────────────┐ │
        │   │ 🔍 Pull Request Checks      │ │
        │   │                             │ │
        │   │ | Check | Status |          │ │
        │   │ |-------|--------|          │ │
        │   │ | Lint  | ✅    |          │ │
        │   │ | Unit  | ✅    |          │ │
        │   │ | E2E   | ✅    |          │ │
        │   │                             │ │
        │   │ ✅ All checks passed        │ │
        │   └─────────────────────────────┘ │
        └────────────────────────────────────┘
                     │
                     ▼
        ┌────────────────────────────────────┐
        │   🎉 WORKFLOW COMPLETED            │
        │   Total Duration: ~7-8 minutes     │
        │   All checks: ✅ PASSED             │
        └────────────────────────────────────┘
```

---

## 📋 Szczegółowy przepływ wykonania

### Krok 1: Trigger (Uruchomienie)

**Event:** Pull Request do gałęzi `main`

```yaml
on:
  pull_request:
    branches: [main]
```

**Co się dzieje:**

- GitHub wykrywa nowy PR
- Automatycznie uruchamia workflow `pull-request.yml`
- Status checki pojawiają się w PR

---

### Krok 2: Job 1 - Lint (Lintowanie)

**Czas wykonania:** ~30 sekund

**Kroki:**

1. ✅ **Checkout code** - pobranie kodu z PR
2. ✅ **Setup Node.js** - instalacja Node.js 22 z cache npm
3. ✅ **Install dependencies** - `npm ci` (czysta instalacja)
4. ⏳ **Run linter** - `npm run lint` (ESLint)

**Przykładowy output:**

```
Run npm run lint
> eslint .

✓ No linting errors found
```

**Jeśli fail:**

- Workflow kończy się błędem
- `unit-test` i `e2e-test` **nie uruchomią się**
- PR pokazuje ❌ przy checku "Lint Code"

**Jeśli pass:**

- ✅ Status: Success
- Przejście do następnych jobów

---

### Krok 3: Job 2 & 3 - Równoległe testy

**Uwaga:** Oba joby uruchamiają się **równolegle** po sukcesie `lint`

#### Job 2: Unit Tests

**Czas wykonania:** ~2 minuty

**Kroki:**

1. ✅ Checkout code
2. ✅ Setup Node.js 22
3. ✅ Install dependencies
4. ⏳ **Run unit tests with coverage** - `npm run test:coverage`
5. ⏳ **Upload coverage reports** - zapisanie do artifacts

**Przykładowy output:**

```
Run npm run test:coverage
> vitest run --coverage

✓ src/lib/utils.test.ts (3) 120ms
✓ src/components/Button.test.tsx (5) 250ms
...

Test Files  12 passed (12)
     Tests  45 passed (45)
  Duration  1.8s

Coverage:
  Statements : 85.23%
  Branches   : 78.45%
  Functions  : 82.10%
  Lines      : 84.67%
```

**Artifacts:**

- `coverage/` - HTML raport coverage
- `coverage.json` - JSON z metrykami

---

#### Job 3: E2E Tests

**Czas wykonania:** ~5 minut

**Środowisko:** `integration` (z sekretami)

**Zmienne środowiskowe:**

```yaml
env:
  SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
  SUPABASE_KEY: ${{ secrets.SUPABASE_KEY }}
  OPENROUTER_API_KEY: ${{ secrets.OPENROUTER_API_KEY }}
```

**Kroki:**

1. ✅ Checkout code
2. ✅ Setup Node.js 22
3. ✅ Install dependencies
4. ✅ **Install Playwright browsers** - `npx playwright install --with-deps chromium`
5. ✅ **Build application** - `npm run build`
6. ⏳ **Run E2E tests** - `npm run test:e2e`
7. ⏳ **Upload Playwright report** - HTML raport
8. ⏳ **Upload test results** - szczegóły testów

**Przykładowy output:**

```
Run npx playwright install --with-deps chromium
Downloading chromium 120.0.6099.109 - 180.5 Mb [====================] 100%
✓ Chromium installed

Run npm run build
> astro build
✓ Building...
✓ Build completed in 2.3s

Run npm run test:e2e
> playwright test

Running 12 tests using 1 worker

✓ tests/e2e/landing.spec.ts (3) 2.1s
✓ tests/e2e/auth.spec.ts (5) 4.2s
✓ tests/e2e/generator.spec.ts (4) 3.8s

12 passed (12)
```

**Artifacts:**

- `playwright-report/` - interaktywny HTML raport
- `test-results/` - szczegóły wykonania testów

---

### Krok 4: Job 4 - Status Comment

**Warunek:** Uruchamia się **tylko** gdy wszystkie 3 poprzednie joby zakończyły się sukcesem

```yaml
if: |
  always() && 
  github.event_name == 'pull_request' &&
  needs.lint.result == 'success' &&
  needs.unit-test.result == 'success' &&
  needs.e2e-test.result == 'success'
```

**Czas wykonania:** ~5 sekund

**Kroki:**

1. ✅ Checkout code
2. ⏳ **Create or update PR comment** - używa GitHub API

**Działanie:**

- Sprawdza czy istnieje już komentarz od bota
- Jeśli tak → aktualizuje go
- Jeśli nie → tworzy nowy

**Przykładowy komentarz w PR:**

```markdown
## 🔍 Pull Request Checks Status

| Check          | Status |
| -------------- | ------ |
| **Lint**       | ✅     |
| **Unit Tests** | ✅     |
| **E2E Tests**  | ✅     |

**Overall Status:** ✅ All checks passed

---

_Last updated: 2026-01-24T14:32:15.123Z_
```

---

## 📊 Timeline wykonania

```
Timeline (przykładowy PR):

00:00 ────────────────────────────────────────────────
      │
      │ 🔍 LINT (30s)
      │
00:30 ────────────────────────────────────────────────
      │
      ├─ 🧪 UNIT TEST (2min) ────────────────┐
      │                                       │
      └─ 🎭 E2E TEST (5min) ──────────────────┤
                                              │
02:30 ────────────────────────────────────────┤
      │                                        │
      │ ✅ UNIT TEST COMPLETED                 │
      │                                        │
05:30 ────────────────────────────────────────┤
      │                                        │
      │ ✅ E2E TEST COMPLETED                  │
      │                                        │
      └───────────────────────────────────────┘
      │
      │ 💬 STATUS COMMENT (5s)
      │
05:35 ────────────────────────────────────────────────
      │
      │ ✅ WORKFLOW COMPLETED
      │
```

**Całkowity czas:** ~5-8 minut (w zależności od czasu testów)

---

## 🎯 Scenariusze

### ✅ Scenariusz 1: Wszystko przechodzi

```
1. PR utworzony
2. Lint ✅ (30s)
3. Unit Tests ✅ (2min) ─┐
4. E2E Tests ✅ (5min) ──┤ równolegle
5. Status Comment ✅ (5s)
6. PR gotowy do merge ✅
```

**Wynik:** Komentarz w PR z ✅ All checks passed

---

### ❌ Scenariusz 2: Lint failuje

```
1. PR utworzony
2. Lint ❌ (30s) - błędy ESLint
3. Unit Tests ⏸️ - nie uruchomione (needs: lint)
4. E2E Tests ⏸️ - nie uruchomione (needs: lint)
5. Status Comment ⏸️ - nie uruchomione
```

**Wynik:** PR pokazuje ❌ przy "Lint Code", workflow kończy się błędem

---

### ⚠️ Scenariusz 3: Unit Tests failują

```
1. PR utworzony
2. Lint ✅ (30s)
3. Unit Tests ❌ (2min) - testy nie przechodzą
4. E2E Tests ✅ (5min) - nadal się wykonują (równolegle)
5. Status Comment ⏸️ - nie uruchomione (warunek nie spełniony)
```

**Wynik:** PR pokazuje ❌ przy "Unit Tests", ale E2E nadal się wykonują

---

### ⚠️ Scenariusz 4: E2E Tests failują

```
1. PR utworzony
2. Lint ✅ (30s)
3. Unit Tests ✅ (2min)
4. E2E Tests ❌ (5min) - testy E2E nie przechodzą
5. Status Comment ⏸️ - nie uruchomione (warunek nie spełniony)
```

**Wynik:** PR pokazuje ❌ przy "E2E Tests", artifacts są dostępne do analizy

---

## 📦 Artifacts (Artefakty)

Po zakończeniu workflow, dostępne są następujące artifacts:

### Unit Test Coverage

- **Nazwa:** `unit-test-coverage`
- **Zawartość:**
  - `coverage/` - HTML raport (otwórz `index.html`)
  - `coverage.json` - metryki w formacie JSON
- **Retention:** 7 dni
- **Dostęp:** Actions → Workflow run → Artifacts

### Playwright Report

- **Nazwa:** `playwright-report`
- **Zawartość:**
  - Interaktywny HTML raport z testami
  - Screenshots błędów
  - Trace files
- **Retention:** 7 dni
- **Dostęp:** Actions → Workflow run → Artifacts

### Playwright Test Results

- **Nazwa:** `playwright-test-results`
- **Zawartość:**
  - Szczegóły wykonania każdego testu
  - Logi
  - Screenshots
- **Retention:** 7 dni
- **Dostęp:** Actions → Workflow run → Artifacts

---

## 🔍 Gdzie zobaczyć wyniki?

### 1. W Pull Request

```
┌─────────────────────────────────────────┐
│ Pull Request #123                       │
│                                         │
│ ✅ All checks have passed               │
│                                         │
│ Checks:                                 │
│   ✅ Lint Code                          │
│   ✅ Unit Tests                         │
│   ✅ E2E Tests                          │
│                                         │
│ [View details] [Re-run jobs]            │
└─────────────────────────────────────────┘
```

### 2. W Actions Tab

```
GitHub → Repository → Actions → Workflow runs

┌─────────────────────────────────────────┐
│ Pull Request Checks                     │
│ #123 - test: verify workflow            │
│                                         │
│ ✅ Lint Code (30s)                      │
│ ✅ Unit Tests (2m 15s)                  │
│ ✅ E2E Tests (5m 32s)                   │
│ ✅ PR Status Comment (5s)               │
│                                         │
│ [View workflow run] [Download artifacts]│
└─────────────────────────────────────────┘
```

### 3. W komentarzu PR (tylko gdy wszystko przejdzie)

Bot automatycznie dodaje/aktualizuje komentarz z podsumowaniem.

---

## 🛠️ Troubleshooting

### Problem: Workflow się nie uruchamia

**Sprawdź:**

- ✅ Czy plik jest w `.github/workflows/`
- ✅ Czy nazwa pliku kończy się na `.yml` lub `.yaml`
- ✅ Czy PR jest do gałęzi `main`

### Problem: E2E tests failują

**Sprawdź:**

- ✅ Czy environment "integration" istnieje
- ✅ Czy sekrety są ustawione w environment
- ✅ Logi w Actions → E2E Tests job

### Problem: Status comment się nie pojawia

**Sprawdź:**

- ✅ Czy wszystkie 3 joby zakończyły się sukcesem
- ✅ Czy workflow ma uprawnienia `pull-requests: write`
- ✅ Logi w Actions → PR Status Comment job

---

## 📈 Metryki sukcesu

**Cel:**

- ✅ Lint: < 30s
- ✅ Unit Tests: < 3min
- ✅ E2E Tests: < 6min
- ✅ Całkowity czas: < 10min

**Coverage:**

- Unit Tests: > 80%
- E2E Tests: Wszystkie testy przechodzą

---

## 🔗 Linki

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Workflow Syntax](https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions)
- [Best Practices](https://docs.github.com/en/actions/learn-github-actions/best-practices)
