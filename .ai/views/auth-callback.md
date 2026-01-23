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
- `AuthCallback.astro` - komponent Astro przetwarzający callback
- Logika sprawdzania tokenu potwierdzającego email (z query params)
- Weryfikacja emaila przez Supabase Auth
- Logika sprawdzania sesji i profilu
- Przekierowanie:
  - Profil niekompletny → `/profile?returnUrl=/dashboard`
  - Profil kompletny → `/dashboard` (lub `returnUrl` z localStorage)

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
- Po kliknięciu w link potwierdzający email użytkownik jest automatycznie zalogowany
- Email jest oznaczony jako potwierdzony w systemie
- Po potwierdzeniu użytkownik trafia na stronę profilu (jeśli nowy) lub dashboard (jeśli powracający)
- Automatyczne utworzenie rekordu w tabeli profiles przy pierwszym logowaniu
- Obsługa błędów: nieprawidłowy/wygasły token → przekierowanie do `/login` z komunikatem

---

## 3. Endpoint Description

### 3.1 Verify Email Token

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** `verifyOtp()`  
**Description:** Verifies email confirmation token from query parameters

**Query Parameters:**
- `token` - Email confirmation token (required)
- `type` - Should be `"email"` for email verification (required)

**Implementation:**
```typescript
const { data, error } = await supabase.auth.verifyOtp({
  token_hash: tokenFromQuery,
  type: 'email'
})
```

**Success Response:**
- User email is marked as confirmed
- User is automatically logged in
- Session is created

**Error Responses:**
- `400 Bad Request` - Invalid or expired token
- `401 Unauthorized` - Token verification failed

### 3.2 Get Current Session

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** Supabase client method  
**Description:** Retrieves current user session after email verification

**Implementation:**
```typescript
const { data: { session }, error } = await supabase.auth.getSession()
```

**Success Response:**
```json
{
  "access_token": "eyJ...",
  "refresh_token": "...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "email_confirmed_at": "2024-01-15T10:30:00Z",
    "user_metadata": {}
  }
}
```

**Error Responses:**
- `401 Unauthorized` - No active session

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

Endpoints są obsługiwane przez Supabase SDK - nie wymagają custom API routes. Implementacja znajduje się w komponencie `AuthCallback.astro`, który:

1. **Pobiera token z query parameters** (`token` i `type`)
2. **Weryfikuje token email** przez `supabase.auth.verifyOtp()`
3. **Sprawdza sesję** po weryfikacji przez `supabase.auth.getSession()`
4. **Pobiera profil użytkownika** z tabeli `profiles`
5. **Sprawdza kompletność profilu** i przekierowuje odpowiednio

**Flow implementacji:**
```typescript
// 1. Get token from URL
const urlParams = new URLSearchParams(Astro.url.search)
const token = urlParams.get('token')
const type = urlParams.get('type')

// 2. Verify email token
if (token && type === 'email') {
  const { data, error } = await supabase.auth.verifyOtp({
    token_hash: token,
    type: 'email'
  })
  
  if (error) {
    // Redirect to login with error message
    return Astro.redirect('/login?error=invalid_token')
  }
}

// 3. Get session (user is now logged in)
const { data: { session } } = await supabase.auth.getSession()

// 4. Get profile and check completeness
// 5. Redirect based on profile status
```

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `SessionDTO` - informacje o sesji użytkownika
- `ProfileDTO` - pełny profil użytkownika
- `ProfileCompletenessDTO` - status kompletności profilu
- `isProfileComplete()` - type guard do sprawdzenia kompletności profilu
