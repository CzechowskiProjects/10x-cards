# Testowanie GitHub Actions Workflow

Ten dokument opisuje różne sposoby testowania workflow `pull-request.yml`.

## 📋 Spis treści

1. [Walidacja składni YAML](#1-walidacja-składni-yaml)
2. [Testowanie lokalne (kroki ręcznie)](#2-testowanie-lokalne-kroki-ręcznie)
3. [Testowanie z workflow_dispatch](#3-testowanie-z-workflow_dispatch)
4. [Testowanie przez Pull Request](#4-testowanie-przez-pull-request)
5. [Testowanie z act (lokalnie)](#5-testowanie-z-act-lokalnie)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Walidacja składni YAML

### Metoda 1: Online validator

Użyj [GitHub Actions Workflow Validator](https://github.com/schema-tools/github-actions-validator) lub sprawdź bezpośrednio w GitHubie:

1. Przejdź do zakładki **Actions** w repozytorium
2. GitHub automatycznie waliduje workflow przy każdym pushu

### Metoda 2: Lokalna walidacja

```bash
# Sprawdź czy plik jest poprawnym YAML
python3 -c "import yaml; yaml.safe_load(open('.github/workflows/pull-request.yml'))" && echo "✅ Valid YAML"
```

Lub użyj `yamllint`:

```bash
# Instalacja (jeśli nie masz)
pip install yamllint

# Walidacja
yamllint .github/workflows/pull-request.yml
```

---

## 2. Testowanie lokalne (kroki ręcznie)

Najprostszy sposób - uruchom każdy krok workflow lokalnie:

### Testowanie Lint

```bash
cd 10x-astro-starter
npm ci
npm run lint
```

### Testowanie Unit Tests

```bash
cd 10x-astro-starter
npm ci
npm run test:coverage
```

### Testowanie E2E Tests

```bash
cd 10x-astro-starter
npm ci
npx playwright install --with-deps chromium
npm run build
npm run test:e2e
```

### Użycie skryptu pomocniczego

Użyj przygotowanego skryptu:

```bash
# Testuj wszystko
./scripts/test-workflow.sh all

# Testuj tylko lint
./scripts/test-workflow.sh lint

# Testuj tylko unit tests
./scripts/test-workflow.sh unit-test

# Testuj tylko e2e tests
./scripts/test-workflow.sh e2e-test
```

---

## 3. Testowanie z workflow_dispatch

Utworzyłem pomocniczy workflow `test-workflow.yml`, który można uruchomić ręcznie:

### Jak użyć:

1. Przejdź do **Actions** w GitHubie
2. Wybierz workflow **"Test Workflow (Manual Trigger)"**
3. Kliknij **"Run workflow"**
4. Wybierz job do testowania:
   - `all` - wszystkie joby
   - `lint` - tylko lint
   - `unit-test` - tylko unit tests
   - `e2e-test` - tylko e2e tests
5. Kliknij **"Run workflow"**

### Zalety:

- ✅ Testujesz w prawdziwym środowisku GitHub Actions
- ✅ Masz dostęp do sekretów i environment variables
- ✅ Możesz testować pojedyncze joby
- ✅ Nie musisz tworzyć PR

---

## 4. Testowanie przez Pull Request

To jest **główny sposób** testowania workflow `pull-request.yml`:

### Krok 1: Utwórz branch testowy

```bash
git checkout -b test/workflow-test
```

### Krok 2: Wprowadź małą zmianę (opcjonalnie)

```bash
# Dodaj komentarz do pliku lub zrób małą zmianę
echo "# Test workflow" >> README.md
```

### Krok 3: Commit i push

```bash
git add .
git commit -m "test: verify workflow"
git push origin test/workflow-test
```

### Krok 4: Utwórz Pull Request

1. Przejdź do GitHub → **Pull requests**
2. Kliknij **"New pull request"**
3. Wybierz branch `test/workflow-test` → `main`
4. Utwórz PR

### Krok 5: Obserwuj workflow

1. W PR zobaczysz status checków
2. Kliknij **"Details"** przy każdym checku, aby zobaczyć logi
3. Jeśli wszystko przejdzie, zobaczysz komentarz od bota z podsumowaniem

### Co sprawdzić:

- ✅ Czy `lint` job się uruchomił?
- ✅ Czy `unit-test` i `e2e-test` uruchomiły się równolegle?
- ✅ Czy coverage reports zostały zapisane jako artifacts?
- ✅ Czy komentarz do PR został utworzony (tylko gdy wszystko przejdzie)?

---

## 5. Testowanie z act (lokalnie)

[act](https://github.com/nektos/act) to narzędzie do uruchamiania GitHub Actions lokalnie w Dockerze.

### Instalacja

```bash
# macOS
brew install act

# Linux (z AUR)
yay -S act

# Lub z GitHub Releases
curl https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash
```

### Użycie

```bash
cd 10x-astro-starter

# Lista dostępnych workflow
act -l

# Uruchom workflow pull-request (symulacja PR event)
act pull_request

# Uruchom konkretny job
act -j lint
act -j unit-test
act -j e2e-test

# Z sekretami (utwórz plik .secrets)
echo "SUPABASE_URL=test" > .secrets
echo "SUPABASE_KEY=test" >> .secrets
echo "OPENROUTER_API_KEY=test" >> .secrets

act pull_request --secret-file .secrets
```

### Uwagi:

- ⚠️ act nie obsługuje wszystkich akcji GitHub Actions
- ⚠️ E2E tests mogą nie działać poprawnie (wymagają Docker)
- ⚠️ `status-comment` job nie zadziała (wymaga prawdziwego PR)

---

## 6. Troubleshooting

### Problem: Workflow się nie uruchamia

**Rozwiązanie:**

- Sprawdź czy plik jest w `.github/workflows/`
- Sprawdź czy nazwa pliku kończy się na `.yml` lub `.yaml`
- Sprawdź czy workflow ma poprawną składnię YAML

### Problem: Job się nie uruchamia

**Rozwiązanie:**

- Sprawdź warunki `if:` w jobie
- Sprawdź zależności `needs:` - czy poprzedni job zakończył się sukcesem?
- Sprawdź czy masz odpowiednie uprawnienia (dla `status-comment`)

### Problem: E2E tests failują

**Rozwiązanie:**

- Sprawdź czy environment "integration" istnieje w Settings → Environments
- Sprawdź czy sekrety są ustawione w environment
- Sprawdź logi - może brakować zmiennych środowiskowych

### Problem: Status comment się nie pojawia

**Rozwiązanie:**

- Sprawdź czy wszystkie 3 joby (`lint`, `unit-test`, `e2e-test`) zakończyły się sukcesem
- Sprawdź uprawnienia workflow - musi mieć `pull-requests: write`
- Sprawdź logi joba `status-comment` - może być błąd w skrypcie

### Problem: Coverage reports nie są dostępne

**Rozwiązanie:**

- Sprawdź czy `vitest.config.ts` ma poprawną konfigurację coverage
- Sprawdź czy folder `coverage/` jest w `.gitignore` (powinien być)
- Sprawdź artifacts w Actions → workflow run → Artifacts

---

## 📝 Checklist przed commitem workflow

- [ ] Składnia YAML jest poprawna
- [ ] Wszystkie akcje używają najnowszych wersji
- [ ] Sekrety są poprawnie zmapowane
- [ ] Environment "integration" istnieje
- [ ] Testowałem lokalnie każdy krok
- [ ] Workflow działa przez workflow_dispatch
- [ ] Workflow działa przez Pull Request

---

## 🔗 Przydatne linki

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [act - Local GitHub Actions](https://github.com/nektos/act)
- [GitHub Actions Workflow Syntax](https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions)
- [GitHub Actions Best Practices](https://docs.github.com/en/actions/learn-github-actions/best-practices)
