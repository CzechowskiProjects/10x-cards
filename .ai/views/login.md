# Login (`/login`)

## 1. Opis widoku

**Ścieżka:** `/login`  
**Typ:** Publiczna (nie wymaga autentykacji)  
**Główny cel:** Umożliwienie użytkownikom zalogowania się przez Google OAuth

**Kluczowe informacje do wyświetlenia:**
- Tytuł: "Zaloguj się"
- Opis: "Zaloguj się przez Google, aby rozpocząć planowanie ogrodu"
- Przycisk OAuth: "Zaloguj przez Google" (Supabase Auth)
- Informacja o przekierowaniu do Google

**Kluczowe komponenty widoku:**
- `LoginForm` - React island z przyciskiem OAuth
- Integracja z Supabase Auth: `signInWithOAuth({ provider: 'google' })`
- Obsługa `returnUrl` z query params (dla powrotu po zalogowaniu)

**UX, dostępność i względy bezpieczeństwa:**
- Jeden główny przycisk - prosty wybór
- Informacja o tym, że użytkownik zostanie przekierowany do Google
- Obsługa błędów OAuth z komunikatem dla użytkownika
- `returnUrl` zapisywany w localStorage przed przekierowaniem
- OAuth flow obsługiwany przez Supabase (bezpieczne)

---

## 2. User Stories

### US-001: Rejestracja i logowanie
**Jako** nowy użytkownik  
**Chcę** zalogować się przez Google  
**Aby** szybko rozpocząć korzystanie z aplikacji bez tworzenia hasła

**Kryteria akceptacji:**
- Kliknięcie "Zaloguj przez Google" otwiera popup OAuth
- Po autoryzacji użytkownik trafia na stronę profilu (jeśli nowy) lub dashboard (jeśli powracający)
- Automatyczne utworzenie rekordu w tabeli profiles

---

## 3. Endpoint Description

### 2.1 Login with Google OAuth

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** Supabase client method  
**Description:** Initiates Google OAuth flow

**Implementation:**
```typescript
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/auth/callback`
  }
})
```

**Success Response:**
- Status: Redirect to Google OAuth consent screen
- On success: Creates user in `auth.users` and profile in `public.profiles` (via trigger)

**Error Responses:**
- `400 Bad Request` - Invalid OAuth configuration
- `500 Internal Server Error` - Database or auth service error

---

## 4. Endpoint Implementation

Endpoint jest obsługiwany przez Supabase Auth SDK - nie wymaga custom API route. Implementacja znajduje się w komponencie `LoginForm` (React island), który używa `@supabase/supabase-js` client.

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `SessionDTO` - informacje o sesji użytkownika
- `UserDTO` - dane użytkownika z auth providera
