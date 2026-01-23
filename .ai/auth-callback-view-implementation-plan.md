# Plan implementacji widoku Auth Callback

## 1. Przegląd

Widok Auth Callback (`/auth/callback`) to kluczowy element flow autentykacji OAuth w aplikacji GardenPlanner AI. Widok przetwarza kod autoryzacji OAuth z Google, weryfikuje sesję użytkownika, sprawdza kompletność profilu i przekierowuje użytkownika do odpowiedniego widoku (profilu, jeśli niekompletny, lub dashboardu, jeśli kompletny).

**Główne funkcjonalności:**
- Przetwarzanie kodu OAuth z query parameters
- Weryfikacja sesji użytkownika po autoryzacji
- Sprawdzenie kompletności profilu użytkownika
- Automatyczne przekierowanie do odpowiedniego widoku
- Wyświetlanie loading state podczas przetwarzania
- Obsługa błędów OAuth z przekierowaniem do strony logowania

## 2. Routing widoku

**Ścieżka:** `/auth/callback`  
**Plik:** `src/pages/auth/callback.astro`  
**Typ:** Publiczna (przetwarzanie OAuth, nie wymaga autentykacji przed wejściem)  
**Middleware:** Middleware inicjalizuje Supabase client, ale nie blokuje dostępu do tego widoku

**Query Parameters:**
- `code` (opcjonalny) - kod autoryzacji OAuth z Google
- `error` (opcjonalny) - błąd OAuth (np. `access_denied`)
- `state` (opcjonalny) - state parameter dla CSRF protection

**Ochrona:**
- Widok jest publiczny, ale przetwarza wrażliwe dane OAuth
- Wszystkie operacje wykonywane są server-side (SSR)
- Brak ekspozycji tokenów w kodzie klienta

## 3. Struktura komponentów

```
auth/callback.astro (Astro page - SSR)
├── Layout.astro (wrapper - opcjonalnie)
└── AuthCallbackLoader (React island - opcjonalnie, tylko dla loading state)
    └── Skeleton (z shadcn/ui)
```

**Hierarchia komponentów:**
1. **`auth/callback.astro`** - Główna strona Astro z logiką server-side
2. **`AuthCallbackLoader`** - React island wyświetlający loading state (opcjonalnie, jeśli potrzebny bardziej zaawansowany loader)

**Uwaga:** Większość logiki jest server-side w Astro, więc React island może nie być konieczny - prosty spinner w Astro może wystarczyć.

## 4. Szczegóły komponentów

### 4.1 auth/callback.astro

**Opis komponentu:** Główna strona Astro przetwarzająca OAuth callback. Wykonuje wszystkie operacje server-side: wymianę kodu na token, weryfikację sesji, sprawdzenie profilu i przekierowanie.

**Główne elementy:**
- Logika przetwarzania OAuth callback (server-side)
- Sprawdzenie query parameters (`code`, `error`)
- Wymiana kodu OAuth na token (Supabase Auth)
- Pobranie sesji użytkownika
- Pobranie profilu użytkownika
- Sprawdzenie kompletności profilu
- Przekierowanie do odpowiedniego widoku
- Loading state (skeleton/spinner) podczas przetwarzania

**Obsługiwane zdarzenia:**
- `onRequest` (Astro) - przetwarzanie requestu server-side
- Brak interakcji użytkownika (automatyczne przekierowanie)

**Obsługiwana walidacja:**
- Sprawdzenie obecności kodu OAuth w query params
- Weryfikacja sesji po wymianie kodu
- Sprawdzenie istnienia profilu użytkownika
- Walidacja kompletności profilu (wszystkie 4 pola)

**Typy:**
- `SessionDTO` - sesja użytkownika z Supabase Auth
- `ProfileDTO` - profil użytkownika
- `CompleteProfile` - type guard dla kompletnego profilu
- Query parameters: `{ code?: string; error?: string; state?: string }`

**Propsy:** Brak (komponent strony Astro)

### 4.2 AuthCallbackLoader (React island - opcjonalnie)

**Opis komponentu:** Komponent React wyświetlający loading state podczas przetwarzania OAuth callback. Używany tylko jeśli potrzebny bardziej zaawansowany loader niż prosty spinner w Astro.

**Główne elementy:**
- `Skeleton` z shadcn/ui lub spinner
- Komunikat "Przetwarzanie autoryzacji..."
- Opcjonalnie: progress indicator

**Obsługiwane zdarzenia:** Brak (tylko wyświetlanie)

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:**
```typescript
interface AuthCallbackLoaderProps {
  message?: string; // opcjonalny komunikat
}
```

**Uwaga:** Ten komponent może nie być konieczny - prosty HTML/CSS spinner w Astro może wystarczyć.

## 5. Typy

### 5.1 Typy DTO (z `src/types.ts`)

**SessionDTO:**
```typescript
interface SessionDTO {
  access_token: string;
  refresh_token: string;
  user: UserDTO;
}
```

**UserDTO:**
```typescript
interface UserDTO {
  id: string;
  email: string;
  user_metadata: UserMetadataDTO;
}
```

**UserMetadataDTO:**
```typescript
interface UserMetadataDTO {
  full_name?: string;
  avatar_url?: string;
  [key: string]: unknown;
}
```

**ProfileDTO:**
```typescript
type ProfileDTO = {
  id: string;
  climate_zone: ClimateZone | null;
  sunlight: SunlightOption | null;
  soil_type: SoilType | null;
  garden_size: GardenSize | null;
  created_at: string;
  updated_at: string;
};
```

**CompleteProfile:**
```typescript
type CompleteProfile = ProfileDTO & {
  climate_zone: NonNullable<ProfileDTO["climate_zone"]>;
  sunlight: NonNullable<ProfileDTO["sunlight"]>;
  soil_type: NonNullable<ProfileDTO["soil_type"]>;
  garden_size: NonNullable<ProfileDTO["garden_size"]>;
};
```

**ErrorResponseDTO:**
```typescript
interface ErrorResponseDTO {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}
```

### 5.2 Typy ViewModel (lokalne dla komponentu)

**AuthCallbackState:**
```typescript
interface AuthCallbackState {
  isLoading: boolean;
  error: string | null;
  redirectUrl: string | null;
}
```

**QueryParams:**
```typescript
interface AuthCallbackQueryParams {
  code?: string;
  error?: string;
  state?: string;
}
```

### 5.3 Funkcje pomocnicze

**isProfileComplete:**
```typescript
function isProfileComplete(profile: ProfileDTO): profile is CompleteProfile {
  return !!(
    profile.climate_zone &&
    profile.sunlight &&
    profile.soil_type &&
    profile.garden_size
  );
}
```

## 6. Zarządzanie stanem

### 6.1 Stan server-side (Astro)

Widok Auth Callback wykorzystuje głównie logikę server-side w Astro, więc nie wymaga zarządzania stanem po stronie klienta. Wszystkie operacje są wykonywane podczas renderowania strony (SSR):

**Operacje server-side:**
1. Pobranie query parameters z URL
2. Wymiana kodu OAuth na token (Supabase Auth)
3. Pobranie sesji użytkownika
4. Pobranie profilu użytkownika
5. Sprawdzenie kompletności profilu
6. Decyzja o przekierowaniu
7. Wykonanie przekierowania

**Brak potrzeby custom hooków:** Wszystkie operacje są synchroniczne/asynchroniczne w kontekście server-side Astro.

### 6.2 Stan client-side (opcjonalnie)

Jeśli potrzebny jest React island z loading state, można użyć prostego `useState`:

```typescript
const [isLoading, setIsLoading] = useState(true);
```

Ale w większości przypadków nie jest to konieczne, ponieważ przekierowanie następuje bardzo szybko (kilka milisekund).

## 7. Integracja API

### 7.1 Supabase Auth - Wymiana kodu OAuth

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** `supabase.auth.exchangeCodeForSession(code)`

**Implementation:**
```typescript
const { data, error } = await supabase.auth.exchangeCodeForSession(code);
```

**Request:**
- `code` (string) - kod autoryzacji OAuth z query params

**Success Response:**
```typescript
{
  session: SessionDTO | null;
  user: UserDTO | null;
}
```

**Error Responses:**
- Błąd wymiany kodu (nieprawidłowy kod, wygasły kod, etc.)

### 7.2 Supabase Auth - Pobranie sesji

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** `supabase.auth.getSession()`

**Implementation:**
```typescript
const { data: { session }, error } = await supabase.auth.getSession();
```

**Success Response:**
```typescript
{
  session: SessionDTO | null;
}
```

**Error Responses:**
- Brak aktywnej sesji

### 7.3 Supabase - Pobranie profilu

**Endpoint:** Supabase Database (via SDK)  
**Method:** `supabase.from('profiles').select('*').eq('id', userId).single()`

**Implementation:**
```typescript
const { data: profile, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single();
```

**Success Response (200 OK):**
```typescript
ProfileDTO | null
```

**Error Responses:**
- `404 Not Found` - Profil nie istnieje (nie powinno się zdarzyć dzięki triggerowi)
- `401 Unauthorized` - Użytkownik nie autoryzowany
- `500 Internal Server Error` - Błąd bazy danych

## 8. Interakcje użytkownika

### 8.1 Przekierowanie z Google OAuth

**Akcja:** Użytkownik autoryzuje aplikację w Google i zostaje przekierowany do `/auth/callback?code=...`

**Reakcja:**
1. Strona `auth/callback.astro` renderuje się z loading state
2. Server-side przetwarzanie:
   - Pobranie kodu z query params
   - Wymiana kodu na token (Supabase)
   - Pobranie sesji
   - Pobranie profilu
   - Sprawdzenie kompletności profilu
3. Automatyczne przekierowanie:
   - Jeśli profil niekompletny → `/profile?returnUrl=/dashboard`
   - Jeśli profil kompletny → `/dashboard` (lub `returnUrl` z localStorage)

### 8.2 Obsługa błędu OAuth

**Akcja:** Google zwraca błąd OAuth (np. użytkownik anulował autoryzację)

**Reakcja:**
1. Wykrycie parametru `error` w query params
2. Przekierowanie do `/login?error=oauth_error`
3. Wyświetlenie komunikatu błędu na stronie logowania

### 8.3 Brak kodu OAuth

**Akcja:** Użytkownik wchodzi na `/auth/callback` bez kodu OAuth

**Reakcja:**
1. Wykrycie braku kodu w query params
2. Przekierowanie do `/login` z komunikatem błędu

### 8.4 Sprawdzenie returnUrl

**Akcja:** Przed przekierowaniem sprawdzenie `returnUrl` z localStorage

**Reakcja:**
1. Odczytanie `returnUrl` z localStorage (zapisany przed przekierowaniem do Google)
2. Jeśli istnieje i jest bezpieczny (wewnętrzny URL) → użycie go zamiast domyślnego `/dashboard`
3. Usunięcie `returnUrl` z localStorage po użyciu

## 9. Warunki i walidacja

### 9.1 Walidacja query parameters

**Kod OAuth:**
- Musi być obecny w query params (`code`)
- Musi być niepustym stringiem
- Jeśli brak → przekierowanie do `/login`

**Błąd OAuth:**
- Jeśli obecny parametr `error` → przekierowanie do `/login?error=oauth_error`
- Typowe wartości: `access_denied`, `invalid_request`, etc.

### 9.2 Walidacja sesji

**Po wymianie kodu:**
- Sesja musi istnieć (`session !== null`)
- Sesja musi zawierać `user.id`
- Jeśli brak sesji → przekierowanie do `/login?error=session_failed`

### 9.3 Walidacja profilu

**Istnienie profilu:**
- Profil musi istnieć w bazie danych
- Jeśli brak profilu (nie powinno się zdarzyć dzięki triggerowi) → utworzenie profilu lub przekierowanie do `/profile`

**Kompletność profilu:**
- Wszystkie 4 pola muszą być wypełnione:
  - `climate_zone !== null`
  - `sunlight !== null`
  - `soil_type !== null`
  - `garden_size !== null`
- Jeśli niekompletny → przekierowanie do `/profile?returnUrl=/dashboard`
- Jeśli kompletny → przekierowanie do `/dashboard` (lub `returnUrl`)

### 9.4 Walidacja returnUrl

**Bezpieczeństwo:**
- `returnUrl` musi być wewnętrznym URL (zaczyna się od `/`)
- Nie może być zewnętrznym URL (zabezpieczenie przed open redirect)
- Jeśli nieprawidłowy → użycie domyślnego `/dashboard`

## 10. Obsługa błędów

### 10.1 Błąd wymiany kodu OAuth

**Scenariusz:** Kod OAuth jest nieprawidłowy, wygasły lub został już użyty

**Obsługa:**
- Wykrycie błędu z `exchangeCodeForSession`
- Przekierowanie do `/login?error=invalid_code`
- Logowanie błędu (bez wrażliwych danych)

**Kod:**
```typescript
const { data, error } = await supabase.auth.exchangeCodeForSession(code);
if (error || !data.session) {
  return Astro.redirect('/login?error=invalid_code');
}
```

### 10.2 Błąd pobrania sesji

**Scenariusz:** Sesja nie może zostać pobrana po wymianie kodu

**Obsługa:**
- Wykrycie braku sesji
- Przekierowanie do `/login?error=session_failed`
- Logowanie błędu

### 10.3 Błąd pobrania profilu

**Scenariusz:** Profil nie istnieje w bazie danych (nie powinno się zdarzyć dzięki triggerowi)

**Obsługa:**
- Wykrycie błędu 404 z Supabase
- Opcja 1: Utworzenie profilu automatycznie (jeśli trigger nie zadziałał)
- Opcja 2: Przekierowanie do `/profile?returnUrl=/dashboard`
- Logowanie błędu

**Kod:**
```typescript
const { data: profile, error: profileError } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single();

if (profileError || !profile) {
  // Trigger powinien utworzyć profil, ale jeśli nie - przekieruj do profilu
  return Astro.redirect('/profile?returnUrl=/dashboard');
}
```

### 10.4 Błąd bazy danych

**Scenariusz:** Błąd 500 podczas pobierania profilu

**Obsługa:**
- Wykrycie błędu 500
- Przekierowanie do `/login?error=database_error`
- Logowanie błędu z kontekstem (userId, timestamp)

### 10.5 Brak kodu OAuth w query params

**Scenariusz:** Użytkownik wchodzi na `/auth/callback` bez kodu

**Obsługa:**
- Wykrycie braku parametru `code`
- Przekierowanie do `/login?error=missing_code`

### 10.6 Błąd OAuth z Google

**Scenariusz:** Google zwraca błąd w query params (`error=access_denied`)

**Obsługa:**
- Wykrycie parametru `error` w query params
- Przekierowanie do `/login?error=oauth_error&details=access_denied`
- Komunikat dla użytkownika na stronie logowania

### 10.7 Timeout przetwarzania

**Scenariusz:** Przetwarzanie trwa zbyt długo (>5 sekund)

**Obsługa:**
- Ustawienie timeout dla operacji
- Jeśli timeout → przekierowanie do `/login?error=timeout`
- Logowanie timeout

## 11. Kroki implementacji

### Krok 1: Utworzenie strony Astro

**Zadania:**
1. Utwórz `src/pages/auth/callback.astro`
2. Zaimportuj potrzebne typy z `src/types.ts`
3. Zaimportuj `getSupabaseClient` z `src/db/supabase.client.ts`
4. Zaimportuj `isProfileComplete` z `src/types.ts`
5. Utwórz podstawową strukturę strony z loading state

**Pliki do utworzenia:**
- `src/pages/auth/callback.astro`

### Krok 2: Implementacja logiki przetwarzania OAuth

**Zadania:**
1. Pobierz query parameters z `Astro.url.searchParams`
2. Sprawdź obecność kodu OAuth (`code`)
3. Sprawdź obecność błędu OAuth (`error`)
4. Jeśli błąd → przekierowanie do `/login?error=oauth_error`
5. Jeśli brak kodu → przekierowanie do `/login?error=missing_code`

**Pliki do modyfikacji:**
- `src/pages/auth/callback.astro`

### Krok 3: Implementacja wymiany kodu na token

**Zadania:**
1. Utwórz Supabase client z cookies
2. Wywołaj `supabase.auth.exchangeCodeForSession(code)`
3. Obsłuż błędy wymiany kodu
4. Zweryfikuj obecność sesji po wymianie

**Pliki do modyfikacji:**
- `src/pages/auth/callback.astro`

**Kod:**
```typescript
const supabase = getSupabaseClient(Astro.cookies);
const { data, error } = await supabase.auth.exchangeCodeForSession(code);

if (error || !data.session) {
  return Astro.redirect('/login?error=invalid_code');
}

const session = data.session;
```

### Krok 4: Implementacja pobrania profilu

**Zadania:**
1. Pobierz `userId` z sesji
2. Wywołaj query do Supabase: `from('profiles').select('*').eq('id', userId).single()`
3. Obsłuż błędy (404, 500)
4. Jeśli brak profilu → przekierowanie do `/profile?returnUrl=/dashboard`

**Pliki do modyfikacji:**
- `src/pages/auth/callback.astro`

**Kod:**
```typescript
const userId = session.user.id;
const { data: profile, error: profileError } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single();

if (profileError || !profile) {
  return Astro.redirect('/profile?returnUrl=/dashboard');
}
```

### Krok 5: Implementacja sprawdzania kompletności profilu

**Zadania:**
1. Użyj funkcji `isProfileComplete(profile)` z `src/types.ts`
2. Jeśli profil niekompletny → przekierowanie do `/profile?returnUrl=/dashboard`
3. Jeśli profil kompletny → kontynuuj do następnego kroku

**Pliki do modyfikacji:**
- `src/pages/auth/callback.astro`

**Kod:**
```typescript
import { isProfileComplete } from '@/types';

if (!isProfileComplete(profile)) {
  return Astro.redirect('/profile?returnUrl=/dashboard');
}
```

### Krok 6: Implementacja logiki przekierowania

**Zadania:**
1. Sprawdź `returnUrl` z localStorage (client-side) lub query params
2. Waliduj `returnUrl` (musi być wewnętrznym URL)
3. Jeśli prawidłowy → użyj go, w przeciwnym razie użyj `/dashboard`
4. Wykonaj przekierowanie używając `Astro.redirect()`

**Pliki do modyfikacji:**
- `src/pages/auth/callback.astro`

**Uwaga:** `returnUrl` z localStorage wymaga client-side JavaScript. Można użyć prostszego podejścia z domyślnym `/dashboard`.

**Kod:**
```typescript
// Proste podejście - zawsze przekieruj do dashboard
// returnUrl będzie obsłużony przez widok profilu
return Astro.redirect('/dashboard');
```

### Krok 7: Implementacja loading state

**Zadania:**
1. Dodaj prosty spinner/skeleton loader w HTML
2. Użyj komponentu `Skeleton` z shadcn/ui (opcjonalnie)
3. Dodaj komunikat "Przetwarzanie autoryzacji..."
4. Stylowanie z Tailwind CSS

**Pliki do modyfikacji:**
- `src/pages/auth/callback.astro`

**Zależności (opcjonalnie):**
```bash
npx shadcn@latest add skeleton
```

### Krok 8: Implementacja obsługi błędów

**Zadania:**
1. Dodaj try-catch dla wszystkich operacji async
2. Obsłuż wszystkie scenariusze błędów z sekcji 10
3. Przekieruj do `/login` z odpowiednim parametrem błędu
4. Dodaj logowanie błędów (console.error w development)

**Pliki do modyfikacji:**
- `src/pages/auth/callback.astro`

### Krok 9: Testowanie i weryfikacja

**Zadania:**
1. Przetestuj flow z prawidłowym kodem OAuth
2. Przetestuj flow z nieprawidłowym kodem
3. Przetestuj flow z błędem OAuth (`error=access_denied`)
4. Przetestuj flow z niekompletnym profilem
5. Przetestuj flow z kompletnym profilem
6. Zweryfikuj przekierowania
7. Zweryfikuj loading state

### Krok 10: Optymalizacja i poprawki

**Zadania:**
1. Zoptymalizuj czas przetwarzania (minimalizuj zapytania do bazy)
2. Dodaj timeout dla operacji (opcjonalnie)
3. Popraw komunikaty błędów
4. Zweryfikuj bezpieczeństwo (walidacja returnUrl)
5. Finalna weryfikacja przed merge
