# Auth Callback (`/auth/callback`)

## 1. Opis widoku

**Ścieżka:** `/auth/callback`  
**Typ:** Publiczna (przetwarzanie potwierdzenia emaila)  
**Główny cel:** Przetworzenie linku potwierdzającego email i przekierowanie użytkownika do odpowiedniego widoku

**Kluczowe informacje do wyświetlenia:**
- Loading state podczas przetwarzania potwierdzenia emaila
- Sprawdzenie kompletności profilu użytkownika
- Automatyczne przekierowanie (użytkownik nie widzi szczegółów)

**Kluczowe komponenty widoku:**
- `GET /api/auth/callback` - API route przetwarzający callback
- `src/pages/auth/callback.astro` - redirect wrapper (kompatybilność wsteczna)
- Logika sprawdzania kodu autoryzacji (z query params: `code`)
- Wymiana kodu na sesję przez `exchangeCodeForSession(code)`
- Logika sprawdzania użytkownika i profilu
- Przekierowanie:
  - Profil niekompletny lub brak → `/profile?returnUrl=/dashboard`
  - Profil kompletny → `/dashboard` (lub `returnUrl` z query params)

**UX, dostępność i względy bezpieczeństwa:**
- Szybkie przekierowanie (minimalny czas widoczności)
- Skeleton loader lub spinner podczas przetwarzania
- Obsługa błędów weryfikacji emaila (nieprawidłowy/wygasły token) z przekierowaniem do `/login` z komunikatem
- Walidacja tokenu przed weryfikacją
- Automatyczne logowanie użytkownika po potwierdzeniu emaila

---

## 2. User Stories

### US-001: Potwierdzenie emaila po rejestracji
**Jako** nowy użytkownik  
**Chcę** potwierdzić mój adres email klikając w link z wiadomości  
**Aby** aktywować moje konto i móc się zalogować

**Kryteria akceptacji:**
- Po kliknięciu w link potwierdzający email (zawiera `code`) użytkownik jest automatycznie zalogowany
- Email jest oznaczony jako potwierdzony w systemie (`email_confirmed_at`)
- Sesja jest automatycznie zapisywana w cookies przez `@supabase/ssr`
- Po potwierdzeniu użytkownik trafia na stronę profilu (jeśli niekompletny) lub dashboard (jeśli kompletny)
- Automatyczne utworzenie rekordu w tabeli profiles przy rejestracji (trigger `handle_new_user`)
- Obsługa błędów: nieprawidłowy/wygasły kod → przekierowanie do `/login` z komunikatem

---

## 3. Endpoint Description

### 3.1 Exchange Code for Session

**Endpoint:** `GET /api/auth/callback`  
**Method:** `exchangeCodeForSession()` (via `@supabase/ssr`)  
**Description:** Exchanges authorization code from email confirmation or OAuth for a session

**Query Parameters:**
- `code` - Authorization code from Supabase (required)
- `returnUrl` / `next` - Optional return URL after successful authentication
- `error` - Optional error from OAuth provider

**Implementation:**
```typescript
// In API route: /api/auth/callback.ts
const code = url.searchParams.get("code");
const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
```

**Success Response:**
- User email is marked as confirmed (if email confirmation)
- User is automatically logged in
- Session is created and saved to cookies via `@supabase/ssr`
- Redirects to `/dashboard` or `/profile` based on profile completeness

**Error Responses:**
- `302 Redirect` to `/login?error=missing_code` - No code provided
- `302 Redirect` to `/login?error=callback_failed` - Code exchange failed
- `302 Redirect` to `/login?error=session_failed` - No session after exchange
- `302 Redirect` to `/login?error=oauth_error` - OAuth error

### 3.2 Get Current User

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** `getUser()`  
**Description:** Retrieves and verifies current user after code exchange

**Implementation:**
```typescript
// In API route: /api/auth/callback.ts
const { data: { user }, error } = await locals.supabase.auth.getUser();
```

**Success Response:**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "email_confirmed_at": "2024-01-15T10:30:00Z",
  "user_metadata": {}
}
```

**Error Responses:**
- `401 Unauthorized` - No active session or invalid user
- Redirects to `/login?error=session_failed` if no user

### 3.3 Get User Profile

**Method:** `GET`  
**Path:** Via Supabase client  
**Description:** Retrieves the authenticated user's profile

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single()
```

**Authorization:** RLS policy enforces `auth.uid() = id`

**Success Response (200 OK):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "climate_zone": "6b",
  "sunlight": "partial_shade",
  "soil_type": "loam",
  "garden_size": "medium",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `404 Not Found` - Profile not found (should not happen due to trigger)
- `500 Internal Server Error` - Database error

### 3.4 Check Profile Completeness

**Method:** `GET`  
**Path:** Via custom query or client-side check  
**Description:** Checks if all required profile fields are filled

**Implementation (Client-side):**
```typescript
const isProfileComplete = (profile: Profile): boolean => {
  return !!(
    profile.climate_zone &&
    profile.sunlight &&
    profile.soil_type &&
    profile.garden_size
  )
}
```

---

## 4. Endpoint Implementation

Implementacja znajduje się w API route `GET /api/auth/callback`, który:

1. **Pobiera kod z query parameters** (`code`)
2. **Wymienia kod na sesję** przez `locals.supabase.auth.exchangeCodeForSession(code)` - automatycznie zapisuje cookies przez `@supabase/ssr`
3. **Weryfikuje użytkownika** przez `locals.supabase.auth.getUser()`
4. **Pobiera profil użytkownika** z tabeli `profiles`
5. **Sprawdza kompletność profilu** i przekierowuje odpowiednio

**Flow implementacji:**
```typescript
// In /api/auth/callback.ts
export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const code = url.searchParams.get("code");
  const errorParam = url.searchParams.get("error");

  if (errorParam) {
    return redirect(`/login?error=oauth_error&details=${encodeURIComponent(errorParam)}`, 302);
  }

  if (!code) {
    return redirect("/login?error=missing_code", 302);
  }

  // 1. Exchange code for session (saves to cookies automatically)
  const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return redirect("/login?error=callback_failed", 302);
  }

  // 2. Get user (verifies with Auth server)
  const { data: { user } } = await locals.supabase.auth.getUser();
  if (!user) {
    return redirect("/login?error=session_failed", 302);
  }

  // 3. Get profile
  const { data: profile } = await locals.supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // 4. Check completeness and redirect
  if (!profile || !isProfileComplete(profile)) {
    return redirect("/profile?returnUrl=/dashboard", 302);
  }

  // 5. Redirect to dashboard or returnUrl
  const returnUrlParam = url.searchParams.get("returnUrl") || url.searchParams.get("next");
  return redirect(returnUrlParam || "/dashboard", 302);
};
```

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `SessionDTO` - informacje o sesji użytkownika
- `ProfileDTO` - pełny profil użytkownika
- `ProfileCompletenessDTO` - status kompletności profilu
- `isProfileComplete()` - type guard do sprawdzenia kompletności profilu
