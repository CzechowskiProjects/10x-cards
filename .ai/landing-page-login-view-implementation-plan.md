# Plan implementacji widoków Landing Page i Login

## 1. Przegląd

Ten plan obejmuje implementację dwóch powiązanych widoków publicznych aplikacji GardenPlanner AI:

1. **Landing Page (`/`)** - Statyczna strona główna prezentująca produkt i zachęcająca użytkowników do rozpoczęcia korzystania z aplikacji. Zawiera główny komunikat, opis korzyści oraz przycisk CTA prowadzący do strony logowania.

2. **Login (`/login`)** - Widok umożliwiający użytkownikom zalogowanie się przez Google OAuth. Zawiera formularz z przyciskiem OAuth oraz informacje o procesie autoryzacji.

Oba widoki są publiczne (nie wymagają autentykacji) i stanowią punkt wejścia dla wszystkich użytkowników aplikacji. Implementacja wykorzystuje Astro 5 dla statycznych części oraz React islands dla interaktywnych elementów (przycisk OAuth).

## 2. Routing widoków

### Landing Page
- **Ścieżka:** `/`
- **Plik:** `src/pages/index.astro`
- **Typ:** Publiczna (SSG - Static Site Generation)
- **Middleware:** Nie wymaga specjalnej obsługi, ale może korzystać z `context.locals.session` do wyświetlenia linku do dashboardu dla zalogowanych użytkowników

### Login
- **Ścieżka:** `/login`
- **Plik:** `src/pages/login.astro`
- **Typ:** Publiczna (SSG z React island)
- **Middleware:** Nie wymaga autentykacji, ale może sprawdzać `context.locals.session` i przekierowywać zalogowanych użytkowników do dashboardu

## 3. Struktura komponentów

### Landing Page (`/`)
```
index.astro
└── Layout.astro
    └── LandingPage.astro (lub rozszerzenie Welcome.astro)
        ├── Hero (sekcja z tytułem i CTA)
        └── Features (opcjonalna sekcja z funkcjami)
```

### Login (`/login`)
```
login.astro
└── Layout.astro
    └── LoginPage.astro
        └── LoginForm.tsx (React island - client:load)
            ├── Button (shadcn/ui)
            └── Alert (shadcn/ui) - dla błędów
```

## 4. Szczegóły komponentów

### LandingPage.astro (lub rozszerzenie Welcome.astro)

**Opis komponentu:**
Statyczny komponent Astro prezentujący produkt GardenPlanner AI. Wyświetla główny komunikat, krótki opis produktu, kluczowe korzyści oraz przycisk CTA prowadzący do strony logowania.

**Główne elementy:**
- `<header>` - Sekcja hero z tytułem produktu
- `<h1>` - Nazwa produktu: "GardenPlanner AI"
- `<p>` - Krótki opis: "AI-powered garden planting plans in minutes — tailored to your conditions and preferences"
- `<section>` - Sekcja z kluczowymi korzyściami (opcjonalnie)
- `<a>` lub `<Link>` - Przycisk CTA "Rozpocznij" prowadzący do `/login`
- Opcjonalnie: `<nav>` - Link do dashboardu dla zalogowanych użytkowników

**Obsługiwane interakcje:**
- Kliknięcie przycisku "Rozpocznij" → przekierowanie do `/login`
- Kliknięcie linku do dashboardu (jeśli użytkownik zalogowany) → przekierowanie do `/dashboard`

**Obsługiwana walidacja:**
- Brak walidacji - widok statyczny

**Typy:**
- Brak typów DTO - widok statyczny
- Może używać `context.locals.session` do sprawdzenia stanu autentykacji (opcjonalnie)

**Propsy:**
- Brak propsów - komponent Astro bez parametrów

### LoginForm.tsx (React Island)

**Opis komponentu:**
Interaktywny komponent React obsługujący logowanie przez Google OAuth. Używa Supabase Auth SDK do inicjacji przepływu OAuth. Komponent jest renderowany jako React island w Astro z dyrektywą `client:load` dla natychmiastowej interaktywności.

**Główne elementy:**
- `<form>` - Kontener formularza (opcjonalnie, dla semantyki)
- `<h1>` - Tytuł: "Zaloguj się"
- `<p>` - Opis: "Zaloguj się przez Google, aby rozpocząć planowanie ogrodu"
- `<Button>` (shadcn/ui) - Przycisk "Zaloguj przez Google" z ikoną Google
- `<Alert>` (shadcn/ui) - Komunikat błędu (warunkowo wyświetlany)
- `<p>` - Informacja o przekierowaniu do Google

**Obsługiwane zdarzenia:**
- `onClick` na przycisku "Zaloguj przez Google" → wywołanie `signInWithOAuth()`
- Obsługa błędów OAuth → wyświetlenie komunikatu błędu
- Zapisywanie `returnUrl` do localStorage przed przekierowaniem

**Obsługiwana walidacja:**
- Sprawdzenie dostępności Supabase client
- Walidacja konfiguracji OAuth (obsługiwana przez Supabase SDK)
- Sprawdzenie czy użytkownik nie jest już zalogowany (opcjonalnie - przekierowanie)

**Typy:**
- `UserDTO` - informacje o użytkowniku (z `src/types.ts`)
- `SessionDTO` - informacje o sesji (z `src/types.ts`)
- `ErrorResponseDTO` - struktura błędu (z `src/types.ts`)

**Propsy:**
```typescript
interface LoginFormProps {
  returnUrl?: string; // Opcjonalny URL do powrotu po zalogowaniu
}
```

**Stan komponentu:**
- `isLoading: boolean` - stan ładowania podczas inicjacji OAuth
- `error: string | null` - komunikat błędu (jeśli wystąpi)

### LoginPage.astro

**Opis komponentu:**
Strona Astro zawierająca komponent `LoginForm` jako React island. Odpowiedzialna za layout strony logowania oraz przekazanie parametrów query string do komponentu React.

**Główne elementy:**
- `<main>` - Główny kontener strony
- `<LoginForm>` - React island z dyrektywą `client:load`
- Opcjonalnie: `<Link>` - Link powrotny do landing page

**Obsługiwane interakcje:**
- Przekazanie `returnUrl` z query params do `LoginForm`
- Sprawdzenie sesji użytkownika i przekierowanie do dashboardu (jeśli zalogowany)

**Obsługiwana walidacja:**
- Sprawdzenie `context.locals.session` - jeśli użytkownik zalogowany, przekierowanie do dashboardu lub `returnUrl`

**Typy:**
- Używa `context.locals.session` (typ: `Session | null`)

**Propsy:**
- Brak propsów - komponent Astro

## 5. Typy

### Typy używane w widokach

#### UserDTO
```typescript
interface UserDTO {
  id: string;
  email: string;
  user_metadata: UserMetadataDTO;
}
```
- `id: string` - Unikalny identyfikator użytkownika z Supabase Auth
- `email: string` - Adres email użytkownika z providera OAuth
- `user_metadata: UserMetadataDTO` - Metadane użytkownika (nazwa, avatar, etc.)

#### UserMetadataDTO
```typescript
interface UserMetadataDTO {
  full_name?: string;
  avatar_url?: string;
  [key: string]: unknown;
}
```
- `full_name?: string` - Pełna nazwa użytkownika (opcjonalna)
- `avatar_url?: string` - URL do avatara użytkownika (opcjonalna)
- `[key: string]: unknown` - Dodatkowe metadane

#### SessionDTO
```typescript
interface SessionDTO {
  access_token: string;
  refresh_token: string;
  user: UserDTO;
}
```
- `access_token: string` - Token dostępu do API Supabase
- `refresh_token: string` - Token odświeżania sesji
- `user: UserDTO` - Dane użytkownika

#### ErrorResponseDTO
```typescript
interface ErrorResponseDTO {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}
```
- `error: string` - Komunikat błędu
- `code?: string` - Kod błędu (opcjonalny)
- `details?: Record<string, unknown>` - Dodatkowe szczegóły błędu (opcjonalne)

### ViewModel dla LoginForm

#### LoginFormState
```typescript
interface LoginFormState {
  isLoading: boolean;
  error: string | null;
}
```
- `isLoading: boolean` - Czy trwa proces logowania
- `error: string | null` - Komunikat błędu lub null

## 6. Zarządzanie stanem

### Landing Page
- **Stan:** Brak stanu - widok statyczny
- **Custom hooks:** Brak

### Login Page

#### Stan w LoginForm.tsx
Komponent używa lokalnego stanu React (`useState`) do zarządzania:
- `isLoading` - stan ładowania podczas inicjacji OAuth
- `error` - komunikat błędu

#### Custom hook: `useSupabaseClient` (opcjonalnie)
Można utworzyć custom hook do tworzenia Supabase client po stronie klienta:

```typescript
// src/components/hooks/useSupabaseClient.ts
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/db/database.types';

export function useSupabaseClient() {
  const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
  }
  
  return createClient<Database>(supabaseUrl, supabaseAnonKey);
}
```

**Uwaga:** Wymaga to dodania prefiksu `PUBLIC_` do zmiennych środowiskowych w `.env`, ponieważ są one używane po stronie klienta.

#### localStorage dla returnUrl
Przed przekierowaniem do OAuth, `returnUrl` (jeśli istnieje) jest zapisywany w `localStorage` pod kluczem `'auth_return_url'`, aby móc go odczytać po powrocie z OAuth callback.

## 7. Integracja API

### Supabase Auth - Google OAuth

**Endpoint:** Supabase Auth SDK (client-side)  
**Method:** `supabase.auth.signInWithOAuth()`  
**Description:** Inicjuje przepływ Google OAuth

**Implementacja:**
```typescript
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/auth/callback`,
    queryParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
  },
});
```

**Request:**
- `provider: 'google'` - Provider OAuth
- `options.redirectTo: string` - URL powrotu po autoryzacji (musi być zarejestrowany w Supabase)
- `options.queryParams` - Opcjonalne parametry OAuth

**Success Response:**
- Przekierowanie do Google OAuth consent screen
- Po autoryzacji: przekierowanie do `/auth/callback`
- Automatyczne utworzenie użytkownika w `auth.users`
- Automatyczne utworzenie profilu w `public.profiles` (via database trigger)

**Error Responses:**
- `400 Bad Request` - Nieprawidłowa konfiguracja OAuth
- `500 Internal Server Error` - Błąd bazy danych lub serwisu auth
- Błędy są zwracane jako obiekt `{ error: AuthError }` z Supabase SDK

**Typy żądania:**
- Brak bezpośredniego typu żądania - używa konfiguracji Supabase

**Typy odpowiedzi:**
- Success: Przekierowanie (nie zwraca danych)
- Error: `AuthError` z Supabase SDK

## 8. Interakcje użytkownika

### Landing Page (`/`)

1. **Kliknięcie przycisku "Rozpocznij"**
   - **Akcja:** Przekierowanie do `/login`
   - **Rezultat:** Użytkownik trafia na stronę logowania
   - **Implementacja:** Link `<a href="/login">` lub `<Link href="/login">`

2. **Kliknięcie linku do dashboardu (jeśli zalogowany)**
   - **Warunek:** `context.locals.session !== null`
   - **Akcja:** Przekierowanie do `/dashboard`
   - **Rezultat:** Użytkownik trafia na dashboard
   - **Implementacja:** Warunkowe wyświetlenie linku w komponencie

### Login Page (`/login`)

1. **Kliknięcie przycisku "Zaloguj przez Google"**
   - **Akcja:** 
     - Ustawienie `isLoading = true`
     - Zapisanie `returnUrl` do localStorage (jeśli istnieje w query params)
     - Wywołanie `supabase.auth.signInWithOAuth({ provider: 'google' })`
   - **Rezultat:** 
     - Przekierowanie do Google OAuth consent screen
     - Po autoryzacji: przekierowanie do `/auth/callback`
   - **Obsługa błędów:** 
     - Ustawienie `error` z komunikatem błędu
     - Ustawienie `isLoading = false`
     - Wyświetlenie komunikatu błędu w komponencie `<Alert>`

2. **Wyświetlenie komunikatu błędu**
   - **Warunek:** `error !== null`
   - **Akcja:** Wyświetlenie komponentu `<Alert>` z komunikatem błędu
   - **Rezultat:** Użytkownik widzi informację o błędzie

3. **Automatyczne przekierowanie zalogowanych użytkowników**
   - **Warunek:** `context.locals.session !== null` w `login.astro`
   - **Akcja:** Przekierowanie do `/dashboard` lub `returnUrl`
   - **Rezultat:** Zalogowani użytkownicy nie widzą strony logowania

## 9. Warunki i walidacja

### Landing Page
- **Brak walidacji** - widok statyczny bez formularzy

### Login Page

#### Warunki weryfikowane przez interfejs

1. **Dostępność Supabase client**
   - **Komponent:** `LoginForm.tsx`
   - **Warunek:** Sprawdzenie czy zmienne środowiskowe `PUBLIC_SUPABASE_URL` i `PUBLIC_SUPABASE_ANON_KEY` są zdefiniowane
   - **Wpływ na stan:** Jeśli brak - wyświetlenie błędu "Konfiguracja nieprawidłowa"
   - **Implementacja:** Sprawdzenie w `useEffect` lub podczas inicjacji komponentu

2. **Stan sesji użytkownika**
   - **Komponent:** `login.astro` (server-side)
   - **Warunek:** `context.locals.session !== null`
   - **Wpływ na stan:** Przekierowanie do `/dashboard` lub `returnUrl` (jeśli zalogowany)
   - **Implementacja:** Sprawdzenie w sekcji frontmatter Astro przed renderowaniem

3. **Konfiguracja OAuth**
   - **Komponent:** `LoginForm.tsx`
   - **Warunek:** Sprawdzenie przez Supabase SDK czy Google OAuth jest skonfigurowany
   - **Wpływ na stan:** Jeśli brak konfiguracji - błąd 400 z komunikatem
   - **Implementacja:** Obsługa w `catch` bloku podczas wywołania `signInWithOAuth()`

4. **Parametr returnUrl**
   - **Komponent:** `login.astro` i `LoginForm.tsx`
   - **Warunek:** Sprawdzenie czy `returnUrl` w query params jest prawidłowym URL
   - **Wpływ na stan:** Zapisanie do localStorage przed przekierowaniem OAuth
   - **Implementacja:** Walidacja URL w `login.astro` przed przekazaniem do `LoginForm`

#### Walidacja po stronie API (Supabase)

1. **Autoryzacja Google**
   - Sprawdzana przez Google OAuth service
   - Błędy: nieprawidłowe credentials, odrzucona autoryzacja przez użytkownika

2. **Tworzenie użytkownika**
   - Automatycznie obsługiwane przez Supabase Auth
   - Błędy: problemy z bazą danych, konflikt użytkownika

3. **Tworzenie profilu**
   - Automatycznie obsługiwane przez database trigger
   - Błędy: problemy z bazą danych, naruszenie constraintów

## 10. Obsługa błędów

### Landing Page
- **Brak obsługi błędów** - widok statyczny

### Login Page

#### Scenariusze błędów i ich obsługa

1. **Brak konfiguracji Supabase (zmienne środowiskowe)**
   - **Błąd:** `Error: Missing Supabase environment variables`
   - **Obsługa:** 
     - Wyświetlenie komunikatu: "Błąd konfiguracji. Skontaktuj się z administratorem."
     - Logowanie błędu do konsoli (tylko w development)
   - **Komponent:** `LoginForm.tsx`
   - **Implementacja:** Sprawdzenie w `useEffect` lub podczas tworzenia clienta

2. **Błąd OAuth (400 Bad Request)**
   - **Błąd:** Nieprawidłowa konfiguracja OAuth w Supabase
   - **Obsługa:**
     - Wyświetlenie komunikatu: "Błąd logowania. Spróbuj ponownie później."
     - Ustawienie `error` state
     - Ustawienie `isLoading = false`
   - **Komponent:** `LoginForm.tsx`
   - **Implementacja:** Obsługa w `catch` bloku `signInWithOAuth()`

3. **Błąd sieci (timeout, brak połączenia)**
   - **Błąd:** `NetworkError` lub timeout
   - **Obsługa:**
     - Wyświetlenie komunikatu: "Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie."
     - Ustawienie `error` state
     - Ustawienie `isLoading = false`
   - **Komponent:** `LoginForm.tsx`
   - **Implementacja:** Obsługa w `catch` bloku z sprawdzeniem typu błędu

4. **Odrzucenie autoryzacji przez użytkownika**
   - **Błąd:** Użytkownik anulował autoryzację w Google
   - **Obsługa:**
     - Użytkownik wraca do strony logowania (bez błędu)
     - Opcjonalnie: wyświetlenie komunikatu: "Autoryzacja anulowana"
   - **Komponent:** `LoginForm.tsx` (opcjonalnie)
   - **Implementacja:** Sprawdzenie w `/auth/callback` czy autoryzacja się powiodła

5. **Błąd bazy danych (500 Internal Server Error)**
   - **Błąd:** Problem z utworzeniem użytkownika lub profilu
   - **Obsługa:**
     - Wyświetlenie komunikatu: "Wystąpił błąd podczas tworzenia konta. Spróbuj ponownie."
     - Logowanie szczegółów błędu (tylko w development)
   - **Komponent:** Obsługiwany w `/auth/callback` (poza zakresem tego widoku)

6. **Nieprawidłowy returnUrl**
   - **Błąd:** `returnUrl` w query params nie jest prawidłowym URL
   - **Obsługa:**
     - Ignorowanie `returnUrl` (nie zapisywanie do localStorage)
     - Kontynuacja normalnego przepływu logowania
   - **Komponent:** `login.astro`
   - **Implementacja:** Walidacja URL przed przekazaniem do `LoginForm`

#### Ogólna strategia obsługi błędów

1. **Komunikaty błędów użytkownika:**
   - Użycie komponentu `<Alert>` z shadcn/ui
   - Komunikaty w języku polskim
   - Unikanie technicznych szczegółów w komunikatach

2. **Logowanie błędów:**
   - `console.error()` w development
   - Opcjonalnie: integracja z serwisem logowania (Sentry, etc.) w production

3. **Stan ładowania:**
   - Wyłączenie przycisku podczas `isLoading`
   - Wyświetlenie spinnera lub zmiana tekstu przycisku

4. **Retry mechanism:**
   - Umożliwienie ponownej próby po błędzie (przycisk pozostaje aktywny)

## 11. Kroki implementacji

### Krok 1: Przygotowanie zmiennych środowiskowych
1. Sprawdź czy w `.env` są zdefiniowane:
   - `PUBLIC_SUPABASE_URL` - URL projektu Supabase
   - `PUBLIC_SUPABASE_ANON_KEY` - Anon key z Supabase
2. Jeśli brak - dodaj je do `.env` i `.env.example`
3. Upewnij się, że w Supabase Dashboard jest skonfigurowany Google OAuth provider

### Krok 2: Utworzenie komponentu Hero dla Landing Page
1. Utwórz plik `src/components/Hero.astro`
2. Zaimplementuj sekcję hero z:
   - Tytułem: "GardenPlanner AI"
   - Opisem produktu
   - Przyciskiem CTA "Rozpocznij" prowadzącym do `/login`
3. Użyj stylów Tailwind CSS zgodnie z designem (można rozszerzyć istniejący `Welcome.astro`)

### Krok 3: Utworzenie strony Landing Page
1. Zmodyfikuj `src/pages/index.astro`:
   - Zastąp lub rozszerz `Welcome.astro` komponentem `Hero`
   - Dodaj opcjonalną sekcję `Features` z kluczowymi funkcjami
   - Dodaj warunkowe wyświetlenie linku do dashboardu (jeśli `context.locals.session !== null`)
2. Upewnij się, że używa `Layout.astro`

### Krok 4: Utworzenie custom hook useSupabaseClient (opcjonalnie)
1. Utwórz plik `src/components/hooks/useSupabaseClient.ts`
2. Zaimplementuj hook tworzący Supabase client po stronie klienta
3. Dodaj obsługę błędów dla brakujących zmiennych środowiskowych

### Krok 5: Utworzenie komponentu LoginForm
1. Utwórz plik `src/components/LoginForm.tsx`
2. Zaimplementuj komponent React z:
   - Stanem `isLoading` i `error`
   - Przyciskiem "Zaloguj przez Google" (użyj `Button` z shadcn/ui)
   - Obsługą `onClick` wywołującą `signInWithOAuth()`
   - Wyświetlaniem błędów w komponencie `<Alert>` (shadcn/ui)
   - Zapisywaniem `returnUrl` do localStorage
3. Dodaj ikonę Google do przycisku (opcjonalnie)
4. Dodaj informację o przekierowaniu do Google

### Krok 6: Utworzenie strony Login
1. Utwórz plik `src/pages/login.astro`
2. Zaimplementuj stronę z:
   - Sprawdzeniem `context.locals.session` w frontmatter
   - Przekierowaniem do `/dashboard` lub `returnUrl` (jeśli zalogowany)
   - Wyciągnięciem `returnUrl` z query params
   - Walidacją `returnUrl` (sprawdzenie czy jest prawidłowym URL)
   - Komponentem `LoginForm` jako React island z `client:load`
   - Przekazaniem `returnUrl` jako prop do `LoginForm`
3. Upewnij się, że używa `Layout.astro`

### Krok 7: Dodanie komponentów UI (jeśli brakuje)
1. Sprawdź czy są zainstalowane komponenty shadcn/ui:
   - `Button` - dla przycisku OAuth
   - `Alert` - dla komunikatów błędów
2. Jeśli brak - zainstaluj je używając `npx shadcn@latest add button alert`

### Krok 8: Testowanie
1. **Test Landing Page:**
   - Sprawdź czy strona się renderuje poprawnie
   - Sprawdź czy przycisk "Rozpocznij" prowadzi do `/login`
   - Sprawdź czy link do dashboardu jest widoczny tylko dla zalogowanych użytkowników

2. **Test Login Page:**
   - Sprawdź czy strona się renderuje poprawnie
   - Sprawdź czy zalogowani użytkownicy są przekierowywani
   - Sprawdź czy przycisk OAuth działa i przekierowuje do Google
   - Sprawdź obsługę błędów (np. wyłączając OAuth w Supabase Dashboard)
   - Sprawdź czy `returnUrl` jest zapisywany w localStorage

3. **Test przepływu OAuth:**
   - Kliknij "Zaloguj przez Google"
   - Zaloguj się przez Google
   - Sprawdź czy użytkownik trafia do `/auth/callback` (musi być zaimplementowany)
   - Sprawdź czy użytkownik jest przekierowywany do dashboardu lub `returnUrl`

### Krok 9: Optymalizacja i dostępność
1. Dodaj semantyczne tagi HTML (`<main>`, `<section>`, etc.)
2. Dodaj `aria-label` do przycisków
3. Dodaj `loading="lazy"` do obrazów (jeśli są)
4. Sprawdź kontrast kolorów (WCAG AA)
5. Dodaj focus states dla elementów interaktywnych

### Krok 10: Dokumentacja i cleanup
1. Dodaj komentarze JSDoc do komponentów
2. Sprawdź czy wszystkie importy są używane
3. Uruchom linter i popraw błędy
4. Uruchom type-check (`npm run type-check`)
5. Zaktualizuj dokumentację projektu (jeśli istnieje)
