# Plan implementacji widoku Landing Page

## 1. Przegląd

Landing Page to statyczna strona publiczna będąca punktem wejścia do aplikacji GardenPlanner AI. Jej głównym celem jest prezentacja produktu i zachęcenie użytkowników do rozpoczęcia korzystania z aplikacji poprzez przekierowanie do strony logowania.

Widok wyświetla:
- Nazwę produktu: "GardenPlanner AI"
- Krótki opis produktu podkreślający główne korzyści
- Główne korzyści aplikacji (szybkość, personalizacja, łatwość użycia)
- Przycisk Call-to-Action "Rozpocznij" prowadzący do strony logowania
- Opcjonalnie: link do dashboardu dla zalogowanych użytkowników

Widok jest w pełni statyczny (SSG - Static Site Generation), nie wymaga autentykacji i nie korzysta z żadnych endpointów API. Może jednak sprawdzać stan sesji użytkownika (dostępny przez middleware) w celu warunkowego wyświetlenia dodatkowych opcji nawigacyjnych.

## 2. Routing widoku

- **Ścieżka:** `/`
- **Plik:** `src/pages/index.astro`
- **Typ:** Publiczna (SSG - Static Site Generation)
- **Middleware:** Wykorzystuje `context.locals.session` do sprawdzenia stanu autentykacji (opcjonalnie, dla warunkowego renderowania)

## 3. Struktura komponentów

```
index.astro
└── Layout.astro
    └── LandingPage.astro (lub rozszerzenie Welcome.astro)
        ├── Hero (sekcja z tytułem, opisem i CTA)
        └── Features (opcjonalna sekcja z kluczowymi funkcjami)
```

## 4. Szczegóły komponentów

### index.astro

**Opis komponentu:**
Główna strona Astro odpowiedzialna za routing i integrację komponentów Landing Page. Sprawdza stan sesji użytkownika i przekazuje odpowiednie dane do komponentów potomnych.

**Główne elementy:**
- Import komponentu `LandingPage.astro` (lub `Welcome.astro`)
- Import layoutu `Layout.astro`
- Sprawdzenie `Astro.locals.session` w sekcji frontmatter
- Renderowanie komponentu `LandingPage` z opcjonalnym prop `isAuthenticated`

**Obsługiwane interakcje:**
- Brak bezpośrednich interakcji - komponent Astro (server-side)

**Obsługiwana walidacja:**
- Sprawdzenie dostępności `Astro.locals.session` (może być `null`)

**Typy:**
- Używa `Astro.locals.session` (typ: `Session | null` z `@supabase/supabase-js`)

**Propsy:**
- Brak propsów - komponent Astro strony

### LandingPage.astro

**Opis komponentu:**
Główny komponent prezentujący zawartość Landing Page. Zawiera sekcję Hero z głównym komunikatem i przyciskiem CTA oraz opcjonalną sekcję Features z kluczowymi funkcjami aplikacji. Komponent jest statyczny (Astro), ale może przyjmować prop informujący o stanie autentykacji użytkownika.

**Główne elementy:**
- `<main>` - Główny kontener strony (semantyczny HTML)
- `<section class="hero">` - Sekcja Hero z głównym komunikatem
  - `<h1>` - Tytuł: "GardenPlanner AI"
  - `<p>` - Krótki opis: "AI-powered garden planting plans in minutes — tailored to your conditions and preferences"
  - `<a>` lub `<Link>` - Przycisk CTA "Rozpocznij" prowadzący do `/login`
  - Opcjonalnie: `<a>` - Link do dashboardu (tylko jeśli `isAuthenticated === true`)
- `<section class="features">` - Opcjonalna sekcja z kluczowymi funkcjami
  - Lista korzyści (szybkość, personalizacja, łatwość użycia)
  - Może zawierać ikony lub ilustracje

**Obsługiwane interakcje:**
- Kliknięcie przycisku "Rozpocznij" → przekierowanie do `/login`
- Kliknięcie linku do dashboardu (jeśli widoczny) → przekierowanie do `/dashboard`

**Obsługiwana walidacja:**
- Brak walidacji - widok statyczny bez formularzy

**Typy:**
- Brak typów DTO - widok statyczny
- Może używać prop `isAuthenticated: boolean` do warunkowego renderowania

**Propsy:**
```typescript
interface LandingPageProps {
  isAuthenticated?: boolean; // Opcjonalny prop informujący o stanie autentykacji
}
```

### Hero.astro (opcjonalnie - może być częścią LandingPage.astro)

**Opis komponentu:**
Sekcja Hero zawierająca główny komunikat produktu, krótki opis i przycisk Call-to-Action. Może być wydzielona jako osobny komponent dla lepszej organizacji kodu lub pozostawiona jako część `LandingPage.astro`.

**Główne elementy:**
- `<section>` - Kontener sekcji Hero
- `<h1>` - Tytuł produktu z gradientem tekstowym (styling Tailwind)
- `<p>` - Opis produktu
- `<a>` lub `<Link>` - Przycisk CTA z wyraźnym kontrastem
- Opcjonalnie: `<a>` - Link do dashboardu dla zalogowanych użytkowników

**Obsługiwane interakcje:**
- Kliknięcie przycisku CTA → przekierowanie do `/login`
- Kliknięcie linku do dashboardu → przekierowanie do `/dashboard`

**Obsługiwana walidacja:**
- Brak walidacji

**Typy:**
- Brak typów DTO

**Propsy:**
```typescript
interface HeroProps {
  isAuthenticated?: boolean; // Opcjonalny prop dla warunkowego renderowania linku do dashboardu
}
```

### Features.astro (opcjonalnie)

**Opis komponentu:**
Opcjonalna sekcja prezentująca kluczowe funkcje i korzyści aplikacji. Może zawierać listę głównych zalet: szybkość generowania planów, personalizacja, łatwość użycia.

**Główne elementy:**
- `<section>` - Kontener sekcji Features
- Lista korzyści (może być `<ul>` z `<li>` lub grid z kartami)
- Każda korzyść może zawierać:
  - Tytuł/ikonę
  - Krótki opis

**Obsługiwane interakcje:**
- Brak interakcji - sekcja informacyjna

**Obsługiwana walidacja:**
- Brak walidacji

**Typy:**
- Brak typów DTO

**Propsy:**
- Brak propsów lub opcjonalne propsy dla konfiguracji wyświetlanych funkcji

## 5. Typy

### Brak typów DTO

Widok Landing Page nie korzysta z żadnych typów DTO ani ViewModel, ponieważ jest w pełni statyczny i nie wykonuje żadnych wywołań API.

### Typy używane w komponentach Astro

#### Session (z @supabase/supabase-js)
```typescript
import type { Session } from '@supabase/supabase-js';
```
- Używany w `index.astro` do sprawdzenia stanu autentykacji
- Dostępny przez `Astro.locals.session` (typ: `Session | null`)

#### Props dla komponentów Astro

```typescript
interface LandingPageProps {
  isAuthenticated?: boolean;
}

interface HeroProps {
  isAuthenticated?: boolean;
}
```

## 6. Zarządzanie stanem

### Brak zarządzania stanem

Widok Landing Page nie wymaga zarządzania stanem, ponieważ:
- Jest w pełni statyczny (SSG)
- Nie zawiera formularzy ani interaktywnych elementów wymagających stanu
- Nie wykonuje wywołań API
- Wszystkie dane są renderowane po stronie serwera

### Sprawdzenie sesji (server-side)

Stan autentykacji jest sprawdzany po stronie serwera w `index.astro` poprzez:
```typescript
const session = Astro.locals.session;
const isAuthenticated = session !== null;
```

Wartość `isAuthenticated` może być przekazana jako prop do komponentu `LandingPage` w celu warunkowego renderowania linku do dashboardu.

### Brak custom hooks

Nie są wymagane żadne custom hooks, ponieważ widok nie zawiera komponentów React (jest w pełni zbudowany z komponentów Astro).

## 7. Integracja API

### Brak integracji API

Widok Landing Page nie korzysta z żadnych endpointów API. Jest w pełni statyczny i renderowany podczas build time (SSG).

### Dostęp do danych sesji

Jedynym dostępem do danych jest sprawdzenie sesji użytkownika poprzez middleware, które jest już skonfigurowane w aplikacji. Sesja jest dostępna przez `Astro.locals.session` i nie wymaga dodatkowych wywołań API.

## 8. Interakcje użytkownika

### 1. Kliknięcie przycisku "Rozpocznij"
- **Lokalizacja:** Sekcja Hero
- **Element:** `<a href="/login">` lub `<Link href="/login">`
- **Akcja:** Przekierowanie do strony logowania (`/login`)
- **Rezultat:** Użytkownik trafia na stronę logowania, gdzie może zalogować się przez Google OAuth
- **Implementacja:** Standardowy link HTML lub komponent Link z Astro

### 2. Kliknięcie linku do dashboardu (warunkowo)
- **Lokalizacja:** Sekcja Hero (tylko dla zalogowanych użytkowników)
- **Warunek:** `isAuthenticated === true`
- **Element:** `<a href="/dashboard">` lub `<Link href="/dashboard">`
- **Akcja:** Przekierowanie do dashboardu (`/dashboard`)
- **Rezultat:** Zalogowani użytkownicy mogą szybko przejść do dashboardu
- **Implementacja:** Warunkowe renderowanie w komponencie Astro:
  ```astro
  {isAuthenticated && (
    <a href="/dashboard">Przejdź do dashboardu</a>
  )}
  ```

### 3. Scrollowanie strony
- **Lokalizacja:** Cała strona
- **Akcja:** Użytkownik przewija stronę, aby zobaczyć sekcję Features (jeśli istnieje)
- **Rezultat:** Wyświetlenie dodatkowych informacji o produkcie
- **Implementacja:** Standardowe zachowanie przeglądarki, możliwe dodanie smooth scroll

## 9. Warunki i walidacja

### Warunki weryfikowane przez interfejs

#### 1. Stan autentykacji użytkownika
- **Komponent:** `index.astro` (server-side)
- **Warunek:** Sprawdzenie czy `Astro.locals.session !== null`
- **Wpływ na stan interfejsu:** 
  - Jeśli `session !== null`: wyświetlenie dodatkowego linku do dashboardu
  - Jeśli `session === null`: wyświetlenie tylko przycisku "Rozpocznij"
- **Implementacja:** 
  ```typescript
  const isAuthenticated = Astro.locals.session !== null;
  ```
  Przekazanie wartości jako prop do komponentu `LandingPage`.

#### 2. Dostępność zmiennych środowiskowych (opcjonalnie)
- **Komponent:** Middleware (poza zakresem widoku)
- **Warunek:** Sprawdzenie czy zmienne Supabase są skonfigurowane
- **Wpływ na stan interfejsu:** Jeśli brak konfiguracji, middleware ustawia `session = null`, co nie wpływa na działanie Landing Page (strona jest publiczna)

### Brak walidacji formularzy

Widok nie zawiera formularzy, więc nie są wymagane żadne walidacje danych wejściowych.

### Walidacja dostępności (a11y)

- **Semantyczne HTML:** Użycie `<main>`, `<section>`, `<h1>`, `<p>` dla lepszej dostępności
- **Kontrast kolorów:** Przycisk CTA musi mieć odpowiedni kontrast (WCAG AA minimum)
- **Rozmiar przycisku:** Przycisk CTA musi mieć odpowiedni rozmiar dla łatwego kliknięcia (min. 44x44px)
- **Focus states:** Wszystkie elementy interaktywne muszą mieć widoczne stany focus

## 10. Obsługa błędów

### Brak obsługi błędów API

Ponieważ widok nie wykonuje żadnych wywołań API, nie jest wymagana obsługa błędów związanych z komunikacją z serwerem.

### Scenariusze błędów i ich obsługa

#### 1. Brak sesji (normalny przypadek)
- **Scenariusz:** Użytkownik nie jest zalogowany
- **Obsługa:** To jest normalny przypadek - strona wyświetla się bez linku do dashboardu
- **Implementacja:** Warunkowe renderowanie oparte na `isAuthenticated`

#### 2. Błąd middleware (bardzo rzadki)
- **Scenariusz:** Middleware nie może zainicjalizować Supabase client
- **Obsługa:** Middleware ustawia `session = null` i kontynuuje działanie
- **Wpływ na Landing Page:** Brak wpływu - strona jest publiczna i działa normalnie
- **Implementacja:** Obsługiwane w middleware, nie wymaga dodatkowej obsługi w widoku

#### 3. Błąd renderowania (development)
- **Scenariusz:** Błąd składni w komponencie Astro
- **Obsługa:** Astro wyświetli błąd podczas build time lub w development mode
- **Implementacja:** Standardowa obsługa błędów Astro, sprawdzenie przez linter i type-check

### Ogólna strategia obsługi błędów

1. **Graceful degradation:** Strona powinna działać nawet jeśli niektóre opcjonalne elementy nie mogą być wyświetlone
2. **Semantyczne HTML:** Użycie odpowiednich tagów HTML zapewnia podstawową funkcjonalność nawet przy wyłączonym JavaScript
3. **Responsive design:** Strona musi działać poprawnie na wszystkich rozmiarach ekranów

## 11. Kroki implementacji

### Krok 1: Przygotowanie struktury plików
1. Sprawdź czy plik `src/pages/index.astro` już istnieje
2. Jeśli istnieje i zawiera komponent `Welcome.astro`, zdecyduj czy:
   - Rozszerzyć istniejący `Welcome.astro` o zawartość Landing Page
   - Utworzyć nowy komponent `LandingPage.astro` i zastąpić `Welcome` w `index.astro`
3. Utwórz katalog `src/components/landing/` (opcjonalnie, dla lepszej organizacji)

### Krok 2: Utworzenie komponentu Hero
1. Utwórz plik `src/components/landing/Hero.astro` (lub dodaj sekcję Hero bezpośrednio do `LandingPage.astro`)
2. Zaimplementuj sekcję Hero z:
   - Tytułem "GardenPlanner AI" z gradientem tekstowym (użyj Tailwind: `bg-gradient-to-r from-green-400 to-emerald-600 text-transparent bg-clip-text`)
   - Opisem produktu: "AI-powered garden planting plans in minutes — tailored to your conditions and preferences"
   - Przyciskiem CTA "Rozpocznij" prowadzącym do `/login`
   - Warunkowym linkiem do dashboardu (jeśli `isAuthenticated === true`)
3. Użyj semantycznych tagów HTML (`<section>`, `<h1>`, `<p>`, `<a>`)
4. Zastosuj style Tailwind CSS zgodnie z designem aplikacji

### Krok 3: Utworzenie opcjonalnej sekcji Features
1. Utwórz plik `src/components/landing/Features.astro` (opcjonalnie)
2. Zaimplementuj sekcję z kluczowymi korzyściami:
   - Szybkość generowania planów
   - Personalizacja na podstawie warunków ogrodu
   - Łatwość użycia
3. Użyj grid layout (Tailwind: `grid grid-cols-1 md:grid-cols-3 gap-6`)
4. Każda korzyść może być w karcie z ikoną i krótkim opisem

### Krok 4: Utworzenie komponentu LandingPage
1. Utwórz plik `src/components/landing/LandingPage.astro` (lub rozszerz `Welcome.astro`)
2. Zaimplementuj komponent z:
   - Importem komponentu `Hero` (lub sekcją Hero bezpośrednio w komponencie)
   - Opcjonalnym importem komponentu `Features`
   - Głównym kontenerem `<main>` z odpowiednimi stylami
3. Dodaj prop `isAuthenticated?: boolean` do interfejsu Props
4. Przekaż prop do komponentu `Hero` (jeśli jest wydzielony)

### Krok 5: Modyfikacja strony index.astro
1. Otwórz plik `src/pages/index.astro`
2. W sekcji frontmatter dodaj:
   ```typescript
   const session = Astro.locals.session;
   const isAuthenticated = session !== null;
   ```
3. Zastąp lub zmodyfikuj import komponentu (z `Welcome` na `LandingPage` lub rozszerz `Welcome`)
4. Przekaż prop `isAuthenticated` do komponentu:
   ```astro
   <LandingPage isAuthenticated={isAuthenticated} />
   ```

### Krok 6: Stylowanie i design
1. Zastosuj spójne style Tailwind CSS zgodne z resztą aplikacji
2. Użyj gradientów i kolorów zgodnych z brandem (zielone/emerald dla tematyki ogrodniczej)
3. Zapewnij responsywność (mobile-first approach):
   - Tytuł: `text-4xl sm:text-5xl lg:text-6xl`
   - Padding: `p-4 sm:p-8 lg:p-12`
   - Max-width kontenera: `max-w-4xl mx-auto`
4. Dodaj odpowiednie odstępy między sekcjami (`space-y-8` lub podobne)

### Krok 7: Optymalizacja dostępności (a11y)
1. Dodaj semantyczne tagi HTML:
   - `<main>` dla głównej zawartości
   - `<section>` dla sekcji Hero i Features
   - `<h1>` dla tytułu (tylko jeden na stronę)
   - `<p>` dla opisu
2. Dodaj `aria-label` do przycisków i linków (jeśli tekst nie jest wystarczająco opisowy)
3. Sprawdź kontrast kolorów (WCAG AA minimum):
   - Tekst na tle: kontrast minimum 4.5:1
   - Przycisk CTA: kontrast minimum 3:1
4. Dodaj focus states dla wszystkich elementów interaktywnych:
   ```css
   a:focus-visible {
     outline: 2px solid currentColor;
     outline-offset: 2px;
   }
   ```

### Krok 8: Testowanie
1. **Test renderowania:**
   - Uruchom `npm run dev` i sprawdź czy strona się renderuje poprawnie
   - Sprawdź czy wszystkie sekcje są widoczne
   - Sprawdź czy przycisk CTA jest klikalny i prowadzi do `/login`

2. **Test warunkowego renderowania:**
   - Sprawdź czy link do dashboardu jest widoczny tylko dla zalogowanych użytkowników
   - Zaloguj się i sprawdź czy link się pojawia
   - Wyloguj się i sprawdź czy link znika

3. **Test responsywności:**
   - Sprawdź wygląd na różnych rozmiarach ekranów (mobile, tablet, desktop)
   - Użyj narzędzi deweloperskich przeglądarki do testowania różnych viewportów

4. **Test dostępności:**
   - Użyj narzędzi do testowania dostępności (np. axe DevTools)
   - Sprawdź kontrast kolorów
   - Przetestuj nawigację klawiaturą (Tab, Enter)

### Krok 9: Optymalizacja wydajności
1. Sprawdź czy obrazy (jeśli są) mają odpowiednie atrybuty:
   - `loading="lazy"` dla obrazów poniżej folda
   - `width` i `height` dla uniknięcia layout shift
2. Upewnij się, że strona jest w pełni statyczna (SSG):
   - Brak `client:load`, `client:visible` na komponentach (chyba że są potrzebne)
   - Wszystkie komponenty są Astro (nie React islands)

### Krok 10: Dokumentacja i cleanup
1. Dodaj komentarze JSDoc do komponentów (jeśli potrzebne)
2. Sprawdź czy wszystkie importy są używane
3. Uruchom linter: `npm run lint`
4. Uruchom type-check: `npm run type-check`
5. Sprawdź czy nie ma nieużywanych plików lub komponentów

### Krok 11: Build i weryfikacja
1. Uruchom build: `npm run build`
2. Sprawdź czy build się powiódł bez błędów
3. Uruchom preview: `npm run preview`
4. Sprawdź czy strona działa poprawnie w trybie production

### Krok 12: Aktualizacja dokumentacji (opcjonalnie)
1. Zaktualizuj README.md jeśli zawiera informacje o strukturze projektu
2. Dodaj notatki o zmianach w komponencie (jeśli rozszerzasz `Welcome.astro`)
