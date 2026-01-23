# GardenPlanner AI - Product Requirements Document

## 1. Przegląd produktu

GardenPlanner AI to aplikacja webowa pomagająca ogrodnikom amatorom w doborze roślin i planowaniu nasadzeń. Wykorzystuje AI (Gemini 2.5 Flash) do generowania spersonalizowanych planów ogrodowych na podstawie warunków działki i preferencji użytkownika.

### Cel produktu
Skrócenie czasu planowania ogrodu z godzin do minut poprzez automatyczny dobór roślin pasujących do konkretnych warunków.

### Grupa docelowa
- Ogrodnicy amatorzy rozpoczynający przygodę z ogrodnictwem
- Właściciele domów z ogródkami szukający inspiracji
- Osoby bez doświadczenia ogrodniczego, które nie wiedzą co posadzić

## 2. Problem użytkownika

Ogrodnicy amatorzy tracą godziny na:
- Przeglądanie setek odmian roślin
- Sprawdzanie wymagań każdej rośliny (nasłonecznienie, gleba, strefa klimatyczna)
- Dopasowywanie kolorów, wysokości i terminów kwitnienia
- Weryfikację czy wybrane rośliny będą współgrać

Skutek: Frustracja, błędne wybory, marnowanie pieniędzy na rośliny, które nie przeżywają.

## 3. Wymagania funkcjonalne

### 3.1 System autentykacji
- Rejestracja przez email i hasło (Supabase Auth)
- Potwierdzenie adresu email (email verification)
- Logowanie przez email i hasło (Supabase Auth)
- Automatyczne tworzenie profilu przy pierwszym logowaniu
- Wylogowanie użytkownika
- Reset hasła (opcjonalnie w MVP)

### 3.2 Profil użytkownika (preferencje ogrodnicze)
Użytkownik wypełnia raz, może edytować:
- **Strefa klimatyczna** (select): 5a, 5b, 6a, 6b, 7a, 7b (Polska)
- **Nasłonecznienie** (select): pełne słońce, półcień, cień
- **Typ gleby** (select): gliniasta, piaszczysta, próchniczna, uniwersalna
- **Wielkość ogrodu** (select): mały (<50m²), średni (50-200m²), duży (>200m²)

### 3.3 Generator planów nasadzeń
- Formularz z polem tekstowym "Opisz swój ogród i oczekiwania"
- Przykładowe prompty/placeholdery pomagające użytkownikowi
- Przycisk "Wygeneruj plan"
- Wyświetlenie wygenerowanego planu (markdown/tekst)
- Automatyczne nadanie tytułu przez AI

### 3.4 Zarządzanie planami (pełny CRUD)
- **Create**: Zapisywanie wygenerowanego planu
- **Read**: Lista planów + podgląd szczegółów
- **Update**: Edycja tytułu planu
- **Delete**: Usuwanie planu z potwierdzeniem

## 4. Granice produktu (co NIE wchodzi w MVP)

- ❌ Integracja z WooCommerce / sklep z roślinami
- ❌ Wizualizacja 2D/3D ogrodu
- ❌ Rozpoznawanie zdjęć roślin
- ❌ Udostępnianie planów między użytkownikami
- ❌ Aplikacja mobilna (tylko web responsive)
- ❌ Powiadomienia i przypomnienia
- ❌ Kalendarz prac ogrodniczych
- ❌ Wiele ogrodów na jednym koncie
- ❌ Edycja treści planu (tylko tytuł)

## 5. User Stories

### US-001: Rejestracja i logowanie
**Jako** nowy użytkownik  
**Chcę** zarejestrować się przez email i hasło  
**Aby** utworzyć konto i rozpocząć korzystanie z aplikacji

**Kryteria akceptacji:**
- Formularz rejestracji z polami: email, hasło, potwierdzenie hasła
- Walidacja emaila (format) i hasła (min. 8 znaków)
- Po rejestracji użytkownik otrzymuje email z linkiem potwierdzającym
- Po kliknięciu w link potwierdzający użytkownik jest automatycznie zalogowany
- Automatyczne utworzenie rekordu w tabeli profiles po pierwszym logowaniu
- Użytkownik trafia na stronę profilu (jeśli nowy) lub dashboard (jeśli powracający)

**Jako** zalogowany użytkownik  
**Chcę** zalogować się przez email i hasło  
**Aby** uzyskać dostęp do mojego konta

**Kryteria akceptacji:**
- Formularz logowania z polami: email, hasło
- Obsługa błędów (nieprawidłowy email/hasło, konto niepotwierdzone)
- Po zalogowaniu użytkownik trafia na dashboard
- Możliwość wylogowania się

### US-002: Uzupełnienie profilu ogrodniczego
**Jako** zalogowany użytkownik  
**Chcę** podać informacje o moim ogrodzie  
**Aby** otrzymywać spersonalizowane rekomendacje roślin

**Kryteria akceptacji:**
- Formularz z 4 polami select (strefa, słońce, gleba, wielkość)
- Walidacja - wszystkie pola wymagane
- Zapis do bazy po kliknięciu "Zapisz"
- Możliwość późniejszej edycji

### US-003: Generowanie planu nasadzeń
**Jako** użytkownik z uzupełnionym profilem  
**Chcę** opisać moje oczekiwania i otrzymać plan nasadzeń  
**Aby** wiedzieć jakie rośliny posadzić

**Kryteria akceptacji:**
- Pole tekstowe na opis (min. 20 znaków)
- Placeholder z przykładowym opisem
- Przycisk "Wygeneruj" aktywny gdy profil uzupełniony
- Loading state podczas generowania (5-15 sek)
- Wyświetlenie planu z listą roślin, opisami, poradami
- Automatyczne nadanie tytułu przez AI

### US-004: Zapisywanie planu
**Jako** użytkownik  
**Chcę** zapisać wygenerowany plan  
**Aby** móc do niego wrócić później

**Kryteria akceptacji:**
- Przycisk "Zapisz plan" widoczny po wygenerowaniu
- Zapis do bazy (user_id, title, input, response)
- Potwierdzenie zapisu (toast notification)
- Przekierowanie do listy planów

### US-005: Przeglądanie zapisanych planów
**Jako** użytkownik  
**Chcę** zobaczyć listę moich planów  
**Aby** wrócić do wcześniejszych rekomendacji

**Kryteria akceptacji:**
- Lista planów posortowana od najnowszych
- Każdy element: tytuł, data utworzenia
- Kliknięcie otwiera szczegóły planu
- Pusty state gdy brak planów

### US-006: Edycja tytułu planu
**Jako** użytkownik  
**Chcę** zmienić tytuł zapisanego planu  
**Aby** lepiej go opisać i łatwiej znaleźć

**Kryteria akceptacji:**
- Przycisk "Edytuj" przy tytule planu
- Inline editing lub modal z inputem
- Walidacja - tytuł min. 3 znaki
- Zapis zmian do bazy
- Toast "Zapisano zmiany"

### US-007: Usuwanie planu
**Jako** użytkownik  
**Chcę** usunąć niepotrzebny plan  
**Aby** utrzymać porządek na liście

**Kryteria akceptacji:**
- Przycisk "Usuń" przy każdym planie
- Modal potwierdzenia "Czy na pewno chcesz usunąć?"
- Usunięcie z bazy po potwierdzeniu
- Toast "Plan usunięty"
- Przekierowanie do listy planów

### US-008: Kopiowanie planu
**Jako** użytkownik  
**Chcę** skopiować plan do schowka  
**Aby** zapisać go w notatkach lub wysłać komuś

**Kryteria akceptacji:**
- Przycisk "Kopiuj" przy każdym planie
- Kopiowanie pełnej treści jako markdown/tekst
- Toast "Skopiowano do schowka"

## 6. Metryki sukcesu

### Główne kryterium (MVP)
**Działający flow end-to-end**: Użytkownik rejestruje się → potwierdza email → loguje się → wypełnia profil → generuje plan → zapisuje → edytuje tytuł → usuwa.

### Metryki do śledzenia (post-MVP)
- % użytkowników z uzupełnionym profilem (cel: >80%)
- Średnia liczba planów na użytkownika tygodniowo (cel: >1)
- Czas od logowania do pierwszego planu (cel: <5 min)

## 7. Wymagania techniczne

### Stack
- **Frontend**: Astro 5 + React islands + TypeScript
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **Backend**: Supabase (PostgreSQL + Auth + SDK)
- **AI**: Gemini 2.5 Flash (Google AI) — 1000 req/dzień free tier
- **Hosting**: Vercel lub Netlify (free tier)
- **CI/CD**: GitHub Actions

### Bezpieczeństwo
- Row Level Security (RLS) w Supabase
- Użytkownik widzi tylko swoje plany i profil
- API key Gemini po stronie serwera (SSR/API route)

### Wydajność
- Generowanie planu: timeout 30s
- Lazy loading listy planów
- Responsive design (mobile-first)

## 8. Testy

### Test E2E (Playwright)
Jeden test weryfikujący główny flow użytkownika:

```
1. Otwórz stronę główną
2. Kliknij "Zarejestruj się" i wypełnij formularz rejestracji (email, hasło)
3. Symuluj kliknięcie w link potwierdzający email (mock email verification)
4. Zaloguj się przez email i hasło
5. Wypełnij profil ogrodniczy
6. Przejdź do generatora
7. Wpisz opis ogrodu
8. Kliknij "Wygeneruj plan"
9. Sprawdź czy plan się wyświetlił
10. Kliknij "Zapisz plan"
11. Sprawdź czy plan jest na liście
12. Edytuj tytuł planu
13. Usuń plan
14. Sprawdź czy lista jest pusta
```

### Testy jednostkowe (Vitest)
- Walidacja formularza profilu
- Parsowanie odpowiedzi AI
- Funkcje pomocnicze (formatowanie dat, etc.)

## 9. CI/CD Pipeline

### GitHub Actions Workflow

```yaml
name: CI/CD

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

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
      - run: npm run test:e2e
      
  build:
    runs-on: ubuntu-latest
    needs: [lint-and-test, e2e]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
      - run: npm ci
      - run: npm run build
```

## 10. Harmonogram (2 tygodnie)

### Tydzień 1: Fundament
- Dzień 1-2: Setup projektu (Astro + Supabase + Auth + CI/CD)
- Dzień 3-4: Profil użytkownika (CRUD preferencji)
- Dzień 5: UI landing page + nawigacja

### Tydzień 2: AI + Plany + Testy
- Dzień 6-7: Integracja Gemini API + generator
- Dzień 8: CRUD planów (lista, edycja, usuwanie)
- Dzień 9: Testy E2E + unit testy
- Dzień 10: Poprawki, deploy, dokumentacja

## 11. Ryzyka i mitigacje

| Ryzyko | Prawdopodobieństwo | Wpływ | Mitigacja |
|--------|-------------------|-------|-----------|
| Słaba jakość odpowiedzi AI | Średnie | Wysoki | Iteracja promptu, przykłady few-shot |
| Przekroczenie limitu API Gemini (1000/dzień) | Niskie | Średni | Rate limiting per user, cache |
| Problemy z potwierdzeniem emaila | Niskie | Średni | Testowanie na różnych dostawcach email, fallback na manual verification |
| Użytkownicy nie potwierdzają emaila | Średnie | Średni | Wyraźne komunikaty, przypomnienia email, możliwość ponownego wysłania |
| Brak czasu na wszystko | Wysokie | Wysoki | Priorytetyzacja US-001 do US-005 |
| Flaky testy E2E | Średnie | Niski | Retry logic, stabilne selektory |

## 12. Przyszły rozwój (poza MVP)

1. Eksport do PDF
2. Integracja ze sklepem (WooCommerce API)
3. Kalendarz prac ogrodniczych
4. Galeria inspiracji z AI-generowanymi wizualizacjami
5. Wiele ogrodów na koncie
6. Udostępnianie planów
7. Edycja treści planu (nie tylko tytułu)