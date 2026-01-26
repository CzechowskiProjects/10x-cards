# Specyfikacja architektury modułu autentykacji - GardenPlanner AI

## 1. Przegląd

Niniejsza specyfikacja opisuje szczegółową architekturę modułu rejestracji, logowania i odzyskiwania hasła dla aplikacji GardenPlanner AI. Moduł wykorzystuje Supabase Auth z autentykacją email/hasło oraz potwierdzeniem adresu email. Implementacja oparta jest na stacku: Astro 5 + React islands + TypeScript + Supabase.

### 1.1 Zakres funkcjonalności

- **Rejestracja użytkownika** - formularz z email, hasło, potwierdzenie hasła
- **Potwierdzenie emaila** - weryfikacja adresu email przez link w wiadomości
- **Logowanie** - formularz z email i hasło
- **Wylogowanie** - zakończenie sesji użytkownika
- **Odzyskiwanie hasła** (opcjonalnie w MVP) - reset hasła przez email
- **Automatyczne tworzenie profilu** - trigger w bazie danych przy rejestracji (po INSERT na auth.users)

### 1.2 Wymagania z PRD

Zgodnie z PRD (sekcja 3.1 i US-001):
- Rejestracja przez email i hasło (Supabase Auth)
- Potwierdzenie adresu email (email verification)
- Logowanie przez email i hasło (Supabase Auth)
- Automatyczne tworzenie profilu przy rejestracji (trigger `on_auth_user_created` wykonuje się po INSERT na auth.users)
- Wylogowanie użytkownika
- Reset hasła (opcjonalnie w MVP)

---

## 2. ARCHITEKTURA INTERFEJSU UŻYTKOWNIKA

### 2.1 Struktura stron i komponentów

#### 2.1.1 Strony Astro (Server-side)

**`src/pages/register.astro`** (NOWA)
- **Typ:** Publiczna (SSR)
- **Cel:** Strona rejestracji nowego użytkownika
- **Middleware:** Sprawdza `Astro.locals.session` - jeśli użytkownik zalogowany, przekierowuje do `/dashboard`
- **Komponenty:**
  - `Layout.astro` - wspólny layout
  - `RegisterForm.tsx` (React island, `client:load`) - formularz rejestracji
- **Query params:**
  - `returnUrl` - opcjonalny URL powrotu po rejestracji (walidowany)
  - `error` - opcjonalny komunikat błędu do wyświetlenia
- **Przekierowania:**
  - Jeśli zalogowany → `/dashboard` (lub `returnUrl`)
  - Po rejestracji → komunikat o konieczności potwierdzenia emaila

**`src/pages/login.astro`** (MODYFIKACJA)
- **Typ:** Publiczna (SSR)
- **Cel:** Strona logowania istniejącego użytkownika
- **Middleware:** Sprawdza `Astro.locals.session` - jeśli użytkownik zalogowany, przekierowuje do `/dashboard`
- **Komponenty:**
  - `Layout.astro` - wspólny layout
  - `LoginForm.tsx` (React island, `client:load`) - formularz logowania (ZMIENIONY z OAuth na email/hasło)
- **Query params:**
  - `returnUrl` - opcjonalny URL powrotu po logowaniu (walidowany)
  - `error` - opcjonalny komunikat błędu do wyświetlenia
  - `message` - opcjonalny komunikat sukcesu (np. "Email potwierdzony")
- **Przekierowania:**
  - Jeśli zalogowany → `/dashboard` (lub `returnUrl`)
  - Po zalogowaniu → `/dashboard` (lub `returnUrl`)

**`src/pages/api/auth/callback.ts`** (API Route)
- **Typ:** Publiczna (API endpoint)
- **Cel:** Przetworzenie kodu autoryzacji z Supabase (email confirmation, OAuth)
- **Middleware:** Nie wymaga autentykacji
- **Query params:**
  - `code` - kod autoryzacji z Supabase (wymagany)
  - `returnUrl` / `next` - opcjonalny URL powrotu
  - `error` - opcjonalny błąd z OAuth
- **Logika:**
  1. Pobranie kodu z query params (`code`)
  2. Wymiana kodu na sesję przez `supabase.auth.exchangeCodeForSession(code)` (automatycznie zapisuje cookies przez `@supabase/ssr`)
  3. Pobranie użytkownika przez `supabase.auth.getUser()`
  4. Pobranie profilu użytkownika z tabeli `profiles`
  5. Sprawdzenie kompletności profilu
  6. Przekierowanie:
     - Profil niekompletny lub brak profilu → `/profile?returnUrl=/dashboard`
     - Profil kompletny → `/dashboard` (lub `returnUrl`)
- **Obsługa błędów:**
  - Brak kodu → `/login?error=missing_code`
  - Błąd wymiany kodu → `/login?error=callback_failed`
  - Błąd OAuth → `/login?error=oauth_error`
  - Brak sesji po wymianie → `/login?error=session_failed`

**`src/pages/auth/callback.astro`** (Redirect wrapper)
- **Typ:** Publiczna (SSR)
- **Cel:** Przekierowanie do `/api/auth/callback` (kompatybilność wsteczna)
- **Logika:** Przekierowuje wszystkie query params do `/api/auth/callback`

**`src/pages/auth/reset-password.astro`** (NOWA, opcjonalnie w MVP)
- **Typ:** Publiczna (SSR)
- **Cel:** Strona resetu hasła (wyświetlana po kliknięciu w link z emaila)
- **Query params:**
  - `token` - token resetu hasła (wymagany)
  - `type` - typ tokenu, powinien być `"recovery"` (wymagany)
- **Komponenty:**
  - `ResetPasswordForm.tsx` (React island, `client:load`) - formularz nowego hasła

**`src/pages/forgot-password.astro`** (NOWA, opcjonalnie w MVP)
- **Typ:** Publiczna (SSR)
- **Cel:** Strona żądania resetu hasła
- **Komponenty:**
  - `ForgotPasswordForm.tsx` (React island, `client:load`) - formularz z emailem

**`src/pages/index.astro`** (MODYFIKACJA)
- **Typ:** Publiczna (SSG/SSR)
- **Cel:** Landing page
- **Zmiany:**
  - Dodanie linku "Zarejestruj się" obok "Zaloguj się"
  - Opcjonalnie: wyświetlenie linku do dashboardu dla zalogowanych użytkowników

#### 2.1.2 Komponenty React (Client-side islands)

**`src/components/RegisterForm.tsx`** (NOWY)
- **Typ:** React island (`client:load`)
- **Cel:** Formularz rejestracji z walidacją client-side
- **Pola formularza:**
  - `email` (Input) - adres email
  - `password` (Input, type="password") - hasło (min. 8 znaków)
  - `confirmPassword` (Input, type="password") - potwierdzenie hasła
- **Walidacja client-side:**
  - Email: format email (regex)
  - Hasło: min. 8 znaków
  - Potwierdzenie hasła: musi być identyczne z hasłem
- **Akcje:**
  - `handleSubmit()` - wywołanie `POST /api/auth/register` (server-side endpoint)
  - Endpoint używa `supabase.auth.signUp()` z `emailRedirectTo: /api/auth/callback`
  - Po rejestracji:
    - Jeśli `data.session` istnieje (konfirmacja wyłączona) → przekierowanie do `/dashboard`
    - Jeśli brak sesji (konfirmacja włączona) → wyświetlenie komunikatu o konieczności potwierdzenia emaila
- **Stany:**
  - `isLoading` - stan ładowania podczas rejestracji
  - `error` - komunikat błędu (AuthError z Supabase)
  - `success` - flaga sukcesu rejestracji
- **Komponenty UI:**
  - `Input` (shadcn/ui) - pola formularza
  - `Button` (shadcn/ui) - przycisk "Zarejestruj się"
  - `Alert` (shadcn/ui) - komunikaty błędów/sukcesu
  - `Label` (shadcn/ui) - etykiety pól
  - `Form` (shadcn/ui) - kontener formularza z walidacją

**`src/components/LoginForm.tsx`** (MODYFIKACJA)
- **Typ:** React island (`client:load`)
- **Cel:** Formularz logowania email/hasło
- **Pola formularza:**
  - `email` (Input) - adres email
  - `password` (Input, type="password") - hasło
- **Walidacja client-side:**
  - Email: format email (regex)
  - Hasło: nie może być puste
- **Akcje:**
  - `handleSubmit()` - wywołanie `POST /api/auth/login` (server-side endpoint)
  - Endpoint używa `supabase.auth.signInWithPassword()` - sesja automatycznie zapisywana w cookies przez `@supabase/ssr`
  - Po zalogowaniu: przekierowanie do `/dashboard` (lub `returnUrl`)
  - `handleResendConfirmationEmail()` - ponowne wysłanie emaila potwierdzającego (jeśli email niepotwierdzony) - używa `supabase.auth.resend()`
- **Obsługa błędów:**
  - `Invalid login credentials` → "Nieprawidłowy email lub hasło"
  - `Email not confirmed` → "Potwierdź swój adres email. Sprawdź skrzynkę pocztową." + przycisk "Wyślij ponownie email potwierdzający"
  - `Too many requests` → "Zbyt wiele prób logowania. Spróbuj ponownie za chwilę."
- **Stany:**
  - `isLoading` - stan ładowania podczas logowania
  - `error` - komunikat błędu
  - `resendingEmail` - stan ładowania podczas ponownego wysyłania emaila
- **Komponenty UI:**
  - `Input` (shadcn/ui) - pola formularza
  - `Button` (shadcn/ui) - przycisk "Zaloguj się"
  - `Alert` (shadcn/ui) - komunikaty błędów
  - Link do `/register` - "Nie masz konta? Zarejestruj się"
  - Link do `/forgot-password` (opcjonalnie) - "Zapomniałeś hasła?"
  - Przycisk "Wyślij ponownie email potwierdzający" (wyświetlany gdy email niepotwierdzony)

**`src/components/ResetPasswordForm.tsx`** (NOWY, opcjonalnie w MVP)
- **Typ:** React island (`client:load`)
- **Cel:** Formularz resetu hasła (po kliknięciu w link z emaila)
- **Pola formularza:**
  - `password` (Input, type="password") - nowe hasło (min. 8 znaków)
  - `confirmPassword` (Input, type="password") - potwierdzenie nowego hasła
- **Akcje:**
  - `handleSubmit()` - wywołanie `supabase.auth.verifyOtp({ token_hash, type: 'recovery' })` + `supabase.auth.updateUser({ password })`
- **Walidacja:** Identyczna jak w RegisterForm

**`src/components/ForgotPasswordForm.tsx`** (NOWY, opcjonalnie w MVP)
- **Typ:** React island (`client:load`)
- **Cel:** Formularz żądania resetu hasła
- **Pola formularza:**
  - `email` (Input) - adres email
- **Akcje:**
  - `handleSubmit()` - wywołanie `supabase.auth.resetPasswordForEmail(email, { redirectTo: '/auth/reset-password' })`
- **Po wysłaniu:** Komunikat "Sprawdź skrzynkę pocztową"

#### 2.1.3 Layout i nawigacja

**`src/layouts/Layout.astro`** (BEZ ZMIAN)
- Layout pozostaje bez zmian
- Toaster już dodany dla powiadomień toast

**Komponenty nawigacyjne** (NOWE lub MODYFIKACJA)
- **Header/Navbar** (jeśli istnieje):
  - Dla niezalogowanych: linki "Zaloguj się", "Zarejestruj się"
  - Dla zalogowanych: link "Wyloguj się" + link do dashboardu
- **Logout button** (jeśli istnieje):
  - Wywołanie `supabase.auth.signOut()`
  - Przekierowanie do `/login` po wylogowaniu

### 2.2 Walidacja i komunikaty błędów

#### 2.2.1 Walidacja client-side (React)

**RegisterForm:**
- Email:
  - Format: regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
  - Komunikat: "Podaj prawidłowy adres email"
- Hasło:
  - Min. 8 znaków
  - Komunikat: "Hasło musi mieć minimum 8 znaków"
- Potwierdzenie hasła:
  - Musi być identyczne z hasłem
  - Komunikat: "Hasła nie są identyczne"

**LoginForm:**
- Email:
  - Format: regex (jak wyżej)
  - Komunikat: "Podaj prawidłowy adres email"
- Hasło:
  - Nie może być puste
  - Komunikat: "Podaj hasło"

#### 2.2.2 Komunikaty błędów z Supabase Auth

**Rejestracja (`signUp`):**
- `User already registered` → "Użytkownik o tym adresie email już istnieje. Zaloguj się."
- `Invalid email` → "Podaj prawidłowy adres email"
- `Password should be at least 6 characters` → "Hasło musi mieć minimum 8 znaków" (walidacja client-side powinna to wyłapać wcześniej)
- `Email rate limit exceeded` → "Zbyt wiele prób. Spróbuj ponownie za chwilę."

**Logowanie (`signInWithPassword`):**
- `Invalid login credentials` → "Nieprawidłowy email lub hasło"
- `Email not confirmed` → "Potwierdź swój adres email. Sprawdź skrzynkę pocztową i kliknij w link potwierdzający." + opcja ponownego wysłania emaila
- `Too many requests` → "Zbyt wiele prób logowania. Spróbuj ponownie za chwilę."
- `User not found` → "Użytkownik o tym adresie email nie istnieje. Zarejestruj się."

**Ponowne wysłanie emaila potwierdzającego (`resend`):**
- `User already confirmed` → "Email został już potwierdzony. Zaloguj się."
- `Email rate limit exceeded` → "Zbyt wiele prób. Spróbuj ponownie za chwilę."
- `User not found` → "Użytkownik o tym adresie email nie istnieje."

**Weryfikacja emaila (`exchangeCodeForSession`):**
- `Invalid code` → "Link wygasł lub jest nieprawidłowy. Poproś o nowy link."
- `Code has expired` → "Link wygasł. Zarejestruj się ponownie lub poproś o nowy link."
- `Code has already been used` → "Link został już użyty. Zaloguj się."

**Reset hasła (opcjonalnie):**
- `Invalid token` → "Link wygasł lub jest nieprawidłowy. Poproś o nowy link resetu hasła."
- `Token has expired` → "Link wygasł. Poproś o nowy link resetu hasła."

### 2.3 Scenariusze użytkownika

#### 2.3.1 Rejestracja nowego użytkownika

1. Użytkownik wchodzi na `/register`
2. Wypełnia formularz: email, hasło, potwierdzenie hasła
3. Kliknie "Zarejestruj się"
4. Client-side walidacja sprawdza pola
5. Jeśli walidacja OK → wywołanie `supabase.auth.signUp()`
6. Supabase wysyła email z linkiem potwierdzającym
7. Wyświetlenie komunikatu: "Sprawdź skrzynkę pocztową i kliknij w link potwierdzający email"
8. Opcjonalnie: przekierowanie do `/login?message=check_email`

#### 2.3.2 Potwierdzenie emaila

1. Użytkownik klika w link z emaila: `/api/auth/callback?code=xxx` (lub `/auth/callback?code=xxx` - przekierowanie)
2. `callback.ts` (API route) pobiera kod z query params
3. Wywołanie `supabase.auth.exchangeCodeForSession(code)` - wymiana kodu na sesję
4. Supabase weryfikuje kod i automatycznie:
   - Loguje użytkownika
   - Tworzy sesję
   - Zapisuje cookies przez `@supabase/ssr`
5. Pobranie użytkownika: `supabase.auth.getUser()`
6. Pobranie profilu użytkownika z tabeli `profiles`
7. Sprawdzenie kompletności profilu
8. Przekierowanie:
   - Profil niekompletny lub brak → `/profile?returnUrl=/dashboard`
   - Profil kompletny → `/dashboard` (lub `returnUrl`)

#### 2.3.3 Logowanie istniejącego użytkownika

1. Użytkownik wchodzi na `/login`
2. Wypełnia formularz: email, hasło
3. Kliknie "Zaloguj się"
4. Client-side walidacja sprawdza pola
5. Jeśli walidacja OK → wywołanie `POST /api/auth/login` (server-side endpoint)
6. Endpoint wywołuje `supabase.auth.signInWithPassword()` przez `locals.supabase`
7. Supabase weryfikuje dane i tworzy sesję - automatycznie zapisywana w cookies przez `@supabase/ssr`
8. Endpoint zwraca `{ success: true, session, user }`
9. Client sprawdza czy email potwierdzony (błąd z endpointu jeśli niepotwierdzony)
10. Jeśli niepotwierdzony → komunikat błędu z przyciskiem "Wyślij ponownie email potwierdzający"
11. Użytkownik może kliknąć przycisk → wywołanie `supabase.auth.resend({ type: 'signup', email })` (client-side)
12. Supabase wysyła nowy email z linkiem potwierdzającym (zawiera `code`)
13. Wyświetlenie komunikatu: "Email został wysłany. Sprawdź skrzynkę pocztową."
14. Jeśli potwierdzony → przekierowanie do `/dashboard` (lub `returnUrl`)

#### 2.3.4 Wylogowanie

1. Użytkownik klika "Wyloguj się" (w headerze lub menu)
2. Wywołanie `supabase.auth.signOut({ scope: "global" })` (client-side)
3. Usunięcie sesji z cookies (automatycznie przez `@supabase/ssr`)
4. Opcjonalnie: wywołanie `GET /api/logout` dla dodatkowego czyszczenia cookies
5. Przekierowanie do `/login?message=logged_out`

#### 2.3.5 Odzyskiwanie hasła (opcjonalnie w MVP)

1. Użytkownik wchodzi na `/forgot-password`
2. Wypełnia formularz: email
3. Kliknie "Wyślij link resetu hasła"
4. Wywołanie `supabase.auth.resetPasswordForEmail(email, { redirectTo: '/auth/reset-password' })`
5. Supabase wysyła email z linkiem resetu
6. Wyświetlenie komunikatu: "Sprawdź skrzynkę pocztową"
7. Użytkownik klika w link: `/auth/reset-password?token=xxx&type=recovery`
8. `ResetPasswordForm` pobiera token z query params
9. Użytkownik wprowadza nowe hasło
10. Wywołanie `supabase.auth.verifyOtp({ token_hash, type: 'recovery' })` + `supabase.auth.updateUser({ password })`
11. Przekierowanie do `/login?message=password_reset`

---

## 3. LOGIKA BACKENDOWA

### 3.1 Struktura endpointów API

#### 3.1.1 Server-side endpoints (Astro API routes)

**API routes dla autentykacji:**

1. **`POST /api/auth/register`** - Rejestracja użytkownika
   - Przyjmuje: `{ email, password, fullName? }`
   - Wywołuje: `locals.supabase.auth.signUp()` z `emailRedirectTo: /api/auth/callback`
   - Zwraca: `{ success, message, user, session? }`
   - Sesja automatycznie zapisywana w cookies przez `@supabase/ssr`

2. **`POST /api/auth/login`** - Logowanie użytkownika
   - Przyjmuje: `{ email, password }`
   - Wywołuje: `locals.supabase.auth.signInWithPassword()`
   - Zwraca: `{ success, message, user, session }`
   - Sesja automatycznie zapisywana w cookies przez `@supabase/ssr`

3. **`GET /api/auth/callback`** - Callback dla potwierdzenia emaila / OAuth
   - Query params: `code` (wymagany), `returnUrl?`, `error?`
   - Wywołuje: `locals.supabase.auth.exchangeCodeForSession(code)`
   - Sprawdza profil i kompletność
   - Przekierowuje do `/dashboard` lub `/profile`

4. **`GET /api/logout`** (opcjonalnie) - Dodatkowe czyszczenie cookies przy wylogowaniu

#### 3.1.2 Client-side operacje (Supabase Auth SDK)

**Operacje wykonywane po stronie klienta:**

1. **Ponowne wysłanie emaila potwierdzającego:**
   ```typescript
   supabase.auth.resend({
     type: 'signup',
     email: string
   })
   ```

2. **Reset hasła (żądanie):**
   ```typescript
   supabase.auth.resetPasswordForEmail(email, {
     redirectTo: string
   })
   ```

3. **Reset hasła (weryfikacja + zmiana):**
   - Token w hash fragment (`#access_token=...&type=recovery`)
   - `supabase.auth.setSession({ access_token, refresh_token })`
   - `supabase.auth.updateUser({ password })`
   - Opcjonalnie: `POST /api/sync-session` dla synchronizacji z cookies

4. **Wylogowanie:**
   ```typescript
   supabase.auth.signOut({ scope: "global" })
   ```

**Middleware (`src/middleware.ts`):**
- Inicjalizuje Supabase client z cookies przez `createSupabaseServerClient(context.cookies)`
- Pobiera sesję użytkownika: `supabase.auth.getSession()`
- Weryfikuje użytkownika: `supabase.auth.getUser()`
- Udostępnia: `context.locals.supabase`, `context.locals.session`, `context.locals.user`
- Chroni trasy: przekierowuje niezalogowanych z `/dashboard`, `/profile`, `/generate`, `/plans` do `/login`
- Przekierowuje zalogowanych z `/login`, `/register` do `/dashboard`

### 3.2 Modele danych

#### 3.2.1 Supabase Auth (auth.users)

Tabela zarządzana przez Supabase Auth - nie modyfikujemy bezpośrednio.

**Kluczowe pola:**
- `id` (UUID) - identyfikator użytkownika
- `email` (string) - adres email
- `email_confirmed_at` (timestamp) - data potwierdzenia emaila
- `encrypted_password` (string) - zahashowane hasło
- `created_at` (timestamp) - data utworzenia konta
- `updated_at` (timestamp) - data ostatniej aktualizacji

#### 3.2.2 Profil użytkownika (public.profiles)

Tabela w publicznym schemacie, powiązana 1:1 z `auth.users`.

**Struktura (już istnieje):**
```sql
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  climate_zone text check (climate_zone in ('5a', '5b', '6a', '6b', '7a', '7b')),
  sunlight text check (sunlight in ('full_sun', 'partial_shade', 'full_shade')),
  soil_type text check (soil_type in ('clay', 'sandy', 'loam', 'universal')),
  garden_size text check (garden_size in ('small', 'medium', 'large')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

**Trigger auto-tworzenia profilu:**
```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

**Uwaga:** Trigger wykonuje się **zaraz po rejestracji** (po INSERT na auth.users), nie przy pierwszym logowaniu. Profil jest tworzony z pustymi polami preferencji (wszystkie NULL), które użytkownik wypełnia później na stronie `/profile`.

**RLS Policies (już istnieją):**
- Użytkownik może wyświetlać/edytować tylko swój profil
- Użytkownik może tworzyć tylko swój profil (z `auth.uid() = id`)

### 3.3 Walidacja danych wejściowych

#### 3.3.1 Client-side (React)

**RegisterForm:**
- Email: regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
- Hasło: min. 8 znaków (walidacja przed wysłaniem)
- Potwierdzenie hasła: musi być identyczne z hasłem

**LoginForm:**
- Email: regex (jak wyżej)
- Hasło: nie może być puste

#### 3.3.2 Server-side (Supabase Auth)

Supabase Auth automatycznie waliduje:
- Format emaila
- Długość hasła (min. 6 znaków - ale wymagamy 8 w client-side)
- Unikalność emaila
- Siłę hasła (opcjonalnie, jeśli włączone w konfiguracji)

### 3.4 Obsługa wyjątków

#### 3.4.1 Client-side (React components)

Wszystkie komponenty React powinny obsługiwać błędy z Supabase Auth:

```typescript
try {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    // Mapowanie błędów Supabase na komunikaty użytkownika
    setError(mapAuthError(error));
  }
} catch (err) {
  // Obsługa nieoczekiwanych błędów
  setError("Wystąpił nieoczekiwany błąd. Spróbuj ponownie.");
}
```

**Funkcja mapowania błędów:**
```typescript
function mapAuthError(error: AuthError): string {
  switch (error.message) {
    case 'User already registered':
      return 'Użytkownik o tym adresie email już istnieje. Zaloguj się.';
    case 'Invalid login credentials':
      return 'Nieprawidłowy email lub hasło.';
    case 'Email not confirmed':
      return 'Potwierdź swój adres email. Sprawdź skrzynkę pocztową.';
    // ... inne przypadki
    default:
      return error.message || 'Wystąpił błąd. Spróbuj ponownie.';
  }
}
```

#### 3.4.2 Server-side (Astro pages)

**callback.ts (API route):**
- Obsługa błędów wymiany kodu (`exchangeCodeForSession`)
- Przekierowanie do `/login?error=callback_failed` w przypadku błędu
- Obsługa błędów OAuth (`error` query param)
- Logowanie błędów do konsoli (w trybie dev)

**Middleware:**
- Obsługa błędów inicjalizacji Supabase client
- Fallback do `null` session w przypadku błędu
- Logowanie błędów do konsoli

### 3.5 Renderowanie stron server-side

Zgodnie z `astro.config.mjs`:
- `output: "server"` - wszystkie strony renderowane są server-side (SSR)
- `adapter: node({ mode: "standalone" })` - adapter Node.js

**Strony autentykacji:**
- `/register` - SSR (sprawdza sesję, przekierowuje jeśli zalogowany)
- `/login` - SSR (sprawdza sesję, przekierowuje jeśli zalogowany)
- `/auth/callback` - SSR (przetwarza token, przekierowuje)
- `/auth/reset-password` - SSR (przetwarza token resetu)
- `/forgot-password` - SSR (publiczna)

**Middleware:**
- Wykonywany przed renderowaniem każdej strony
- Inicjalizuje Supabase client i pobiera sesję
- Udostępnia sesję przez `context.locals.session`

---

## 4. SYSTEM AUTENTYKACJI

### 4.1 Konfiguracja Supabase Auth

#### 4.1.1 Włączanie email/password provider

W Supabase Dashboard:
1. Authentication → Providers
2. Włącz "Email" provider
3. Konfiguracja:
   - **Enable email confirmations:** Włączone (wymagane)
   - **Secure email change:** Włączone (opcjonalnie)
   - **Double confirm email changes:** Włączone (opcjonalnie)

#### 4.1.2 Konfiguracja email templates

W Supabase Dashboard → Authentication → Email Templates:

**Confirmation Email:**
- Link potwierdzający: `{{ .ConfirmationURL }}`
- Redirect URL: `https://yourdomain.com/auth/callback`

**Password Reset Email:**
- Link resetu: `{{ .ConfirmationURL }}`
- Redirect URL: `https://yourdomain.com/auth/reset-password`

#### 4.1.3 Konfiguracja Site URL

W Supabase Dashboard → Settings → API:
- **Site URL:** `https://yourdomain.com`
- **Redirect URLs:** 
  - `https://yourdomain.com/auth/callback`
  - `https://yourdomain.com/auth/reset-password`

### 4.2 Flow autentykacji

#### 4.2.1 Flow rejestracji

```
1. Użytkownik wypełnia formularz rejestracji
2. Client: POST /api/auth/register { email, password }
3. Server: locals.supabase.auth.signUp({ email, password, emailRedirectTo: /api/auth/callback })
4. Supabase:
   - Tworzy użytkownika w auth.users
   - Hashuje hasło
   - Wysyła email z linkiem zawierającym kod autoryzacji (code)
   - **Trigger: handle_new_user() automatycznie tworzy rekord w profiles** (wszystkie pola NULL)
5. Server: Zwraca { success: true, message, user, session? }
6. Client: Wyświetla komunikat "Sprawdź skrzynkę pocztową" (jeśli brak session)
7. Użytkownik klika w link z emaila: /api/auth/callback?code=xxx
8. Server: callback.ts przetwarza kod
9. Server: locals.supabase.auth.exchangeCodeForSession(code)
10. Supabase:
    - Weryfikuje kod
    - Ustawia email_confirmed_at
    - Automatycznie loguje użytkownika (tworzy sesję)
    - Zapisuje cookies przez @supabase/ssr
11. Server: Pobiera użytkownika (getUser()) i profil
12. Server: Sprawdza kompletność profilu
13. Server: Przekierowuje do /profile (niekompletny) lub /dashboard (kompletny)
```

#### 4.2.2 Flow logowania

```
1. Użytkownik wypełnia formularz logowania
2. Client: POST /api/auth/login { email, password }
3. Server: locals.supabase.auth.signInWithPassword({ email, password })
4. Supabase:
   - Weryfikuje email i hasło
   - Sprawdza czy email potwierdzony
   - Tworzy sesję (access_token, refresh_token)
   - Zapisuje cookies automatycznie przez @supabase/ssr
5. Server: Zwraca { success: true, user, session }
6. Client: Sprawdza odpowiedź
7. Jeśli błąd "Email not confirmed" → wyświetla komunikat + opcja ponownego wysłania emaila
8. Jeśli sukces → przekierowanie do /dashboard (lub returnUrl)
```

#### 4.2.3 Flow wylogowania

```
1. Użytkownik klika "Wyloguj się"
2. Client: supabase.auth.signOut()
3. Supabase:
   - Usuwa sesję z bazy danych
   - Inwaliduje access_token i refresh_token
4. Client: Usuwa cookies
5. Client: Przekierowanie do /login
```

#### 4.2.4 Flow resetu hasła (opcjonalnie)

```
1. Użytkownik wypełnia formularz "Zapomniałem hasła"
2. Client: supabase.auth.resetPasswordForEmail(email, { redirectTo })
3. Supabase:
   - Generuje token resetu
   - Wysyła email z linkiem resetu
4. Użytkownik klika w link z emaila
5. Server: ResetPasswordForm przetwarza token
6. Użytkownik wprowadza nowe hasło
7. Client: supabase.auth.verifyOtp({ token_hash, type: 'recovery' })
8. Client: supabase.auth.updateUser({ password })
9. Supabase:
   - Weryfikuje token
   - Aktualizuje hasło (hashuje)
   - Inwaliduje wszystkie sesje użytkownika
10. Client: Przekierowanie do /login
```

### 4.3 Zarządzanie sesją

#### 4.3.1 Server-side session management (główne)

**Użycie `@supabase/ssr` z cookies:**
- Wszystkie operacje autentykacji (login, register, callback) używają `createSupabaseServerClient(cookies)`
- Sesja jest automatycznie zapisywana w cookies przez `@supabase/ssr`:
  - `sb-<project-ref>-auth-token` (httpOnly, secure, sameSite: lax)
- Cookies są zarządzane przez adapter w `createSupabaseServerClient`

**Middleware (`src/middleware.ts`):**
- Inicjalizuje Supabase client: `createSupabaseServerClient(context.cookies)`
- Pobiera sesję: `supabase.auth.getSession()`
- Weryfikuje użytkownika: `supabase.auth.getUser()` (weryfikacja z serwerem Auth)
- Udostępnia: `context.locals.supabase`, `context.locals.session`, `context.locals.user`
- Wszystkie strony Astro mają dostęp do `Astro.locals.session` i `Astro.locals.user`

#### 4.3.2 Client-side session management (ograniczone)

**Hook: `useSupabaseClient()`**
- Tworzy Supabase client z PUBLIC env variables (tylko do operacji client-side)
- Dla operacji wymagających sesji (resend email, reset password) - używa client-side SDK
- **Uwaga:** Normalne logowanie/rejestracja używają API routes (server-side), nie client-side SDK

**Sprawdzanie autentykacji w stronach:**
```typescript
// src/pages/dashboard.astro
const session = Astro.locals.session;

if (session === null) {
  return Astro.redirect('/login?returnUrl=/dashboard', 302);
}
```

### 4.4 Integracja z Astro

#### 4.4.1 Middleware integration

Middleware jest wykonywany przed każdym requestem:
1. Inicjalizuje Supabase client z cookies
2. Pobiera sesję użytkownika
3. Udostępnia sesję przez `context.locals`
4. Kontynuuje do następnego middleware/strony

#### 4.4.2 Server-side rendering

Strony Astro mogą używać sesji do:
- Sprawdzania autentykacji przed renderowaniem
- Przekazywania danych użytkownika do komponentów React
- Przekierowywania niezalogowanych użytkowników

**Przykład:**
```typescript
// src/pages/dashboard.astro
const session = Astro.locals.session;

if (!session) {
  return Astro.redirect('/login?returnUrl=/dashboard', 302);
}

// Przekazanie sesji do komponentu React
<DashboardContent client:load session={session} />
```

#### 4.4.3 Client-side hydration

Komponenty React islands:
- Otrzymują sesję jako prop z Astro
- Mogą również pobrać sesję bezpośrednio przez `useSupabaseClient()`
- Używają Supabase client do operacji autentykacji

**Przykład:**
```typescript
// src/components/LoginForm.tsx
const supabase = useSupabaseClient();

const handleLogin = async () => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  // ...
};
```

### 4.5 Bezpieczeństwo

#### 4.5.1 Row Level Security (RLS)

RLS w Supabase zapewnia, że:
- Użytkownik widzi tylko swoje dane (profiles, plans)
- Operacje na danych są ograniczone do własnych rekordów
- Polityki RLS są automatycznie egzekwowane przez Supabase

#### 4.5.2 Walidacja tokenów

- Tokeny potwierdzające email mają czas wygaśnięcia (domyślnie 24h)
- Tokeny resetu hasła mają czas wygaśnięcia (domyślnie 1h)
- Tokeny są jednorazowe (po użyciu są inwalidowane)
- Wszystkie tokeny są weryfikowane przez Supabase Auth

#### 4.5.3 Rate limiting

Supabase Auth automatycznie ogranicza:
- Liczbę prób logowania (zapobieganie brute force)
- Liczbę żądań resetu hasła
- Liczbę emaili wysyłanych na adres

#### 4.5.4 HTTPS i secure cookies

- Wszystkie operacje autentykacji wymagają HTTPS (production)
- Cookies są ustawiane jako `secure` (tylko HTTPS)
- Cookies są ustawiane jako `httpOnly` (ochrona przed XSS)

---

## 5. Podsumowanie i kluczowe wnioski

### 5.1 Architektura interfejsu użytkownika

- **Strony Astro (SSR):** `/register`, `/login`, `/auth/callback`, `/auth/reset-password`, `/forgot-password`
- **Komponenty React (islands):** `RegisterForm`, `LoginForm`, `ResetPasswordForm`, `ForgotPasswordForm`
- **Walidacja:** Client-side w React + server-side w Supabase Auth
- **Komunikaty błędów:** Mapowanie błędów Supabase na komunikaty użytkownika

### 5.2 Logika backendowa

- **Brak custom API routes:** Wszystkie operacje przez Supabase Auth SDK
- **Middleware:** Inicjalizuje Supabase client i pobiera sesję
- **Modele danych:** `auth.users` (Supabase) + `public.profiles` (trigger auto-tworzenia)
- **Walidacja:** Client-side (React) + server-side (Supabase Auth)

### 5.3 System autentykacji

- **Provider:** Supabase Auth z email/password
- **Flow:** Rejestracja → Potwierdzenie emaila → Logowanie → Sesja
- **Zarządzanie sesją:** Automatyczne przez Supabase SDK (cookies)
- **Bezpieczeństwo:** RLS, walidacja tokenów, rate limiting, HTTPS

### 5.4 Zgodność z istniejącą aplikacją

- **Middleware:** Bez zmian (już obsługuje sesję)
- **Layout:** Bez zmian (Toaster już dodany)
- **Dashboard:** Bez zmian (już sprawdza autentykację)
- **Profile:** Bez zmian (już używa sesji)
- **Trigger profilu:** Już istnieje (handle_new_user) - wykonuje się przy rejestracji, nie przy pierwszym logowaniu

### 5.6 Uwagi dotyczące zgodności z PRD

**Korekta terminologii:**
- PRD mówi "Automatyczne tworzenie profilu przy pierwszym logowaniu", ale technicznie trigger `on_auth_user_created` wykonuje się **zaraz po rejestracji** (po INSERT na auth.users), nie przy pierwszym logowaniu.
- Profil jest tworzony z pustymi polami (wszystkie NULL) i użytkownik wypełnia je później na stronie `/profile`.
- To nie wpływa na funkcjonalność - użytkownik i tak musi potwierdzić email przed pierwszym logowaniem, więc efekt jest taki sam.

**Dodatkowa funkcjonalność:**
- PRD wspomina o "możliwości ponownego wysłania emaila" jako mitigacji ryzyka (sekcja 11).
- Dodano funkcjonalność ponownego wysłania emaila potwierdzającego w `LoginForm` (przycisk wyświetlany gdy email niepotwierdzony).

### 5.5 Następne kroki implementacji

1. ✅ Utworzenie strony `/register.astro` i komponentu `RegisterForm.tsx`
2. ✅ Utworzenie endpointu `POST /api/auth/register`
3. ✅ Modyfikacja strony `/login.astro` i komponentu `LoginForm.tsx` (email/hasło + funkcjonalność ponownego wysłania emaila)
4. ✅ Utworzenie endpointu `POST /api/auth/login`
5. ✅ Utworzenie endpointu `GET /api/auth/callback` (obsługa weryfikacji emaila przez `exchangeCodeForSession`)
6. ✅ Utworzenie strony `/auth/callback.astro` (redirect wrapper)
7. ✅ Konfiguracja `@supabase/ssr` w middleware i API routes
8. ✅ Utworzenie stron i komponentów resetu hasła
9. ✅ Aktualizacja konfiguracji Supabase Auth (włączenie email provider, Site URL, Redirect URLs)
10. Testy E2E dla wszystkich flow autentykacji

### 5.6 Weryfikacja zgodności z User Stories

**US-001: Rejestracja i logowanie** ✓

**Rejestracja:**
- ✓ Formularz rejestracji z polami: email, hasło, potwierdzenie hasła (`RegisterForm.tsx`)
- ✓ Walidacja emaila (format regex) i hasła (min. 8 znaków) - client-side w React
- ✓ Po rejestracji użytkownik otrzymuje email z linkiem potwierdzającym (Supabase Auth)
- ✓ Po kliknięciu w link potwierdzający użytkownik jest automatycznie zalogowany (`AuthCallback.astro` + `verifyOtp`)
- ✓ Automatyczne utworzenie rekordu w tabeli profiles - **UWAGA:** Trigger wykonuje się przy rejestracji (INSERT na auth.users), nie przy pierwszym logowaniu. Profil jest tworzony z pustymi polami (NULL), które użytkownik wypełnia później.
- ✓ Użytkownik trafia na stronę profilu (jeśli niekompletny) lub dashboard (jeśli kompletny) - logika w `AuthCallback.astro`

**Logowanie:**
- ✓ Formularz logowania z polami: email, hasło (`LoginForm.tsx`)
- ✓ Obsługa błędów:
  - Nieprawidłowy email/hasło → "Nieprawidłowy email lub hasło"
  - Konto niepotwierdzone → "Potwierdź swój adres email" + opcja ponownego wysłania emaila
- ✓ Po zalogowaniu użytkownik trafia na dashboard (lub `returnUrl`)
- ✓ Możliwość wylogowania się (`supabase.auth.signOut()`)

**Dodatkowe funkcjonalności (zgodnie z PRD):**
- ✓ Możliwość ponownego wysłania emaila potwierdzającego (mitigacja ryzyka z PRD sekcja 11) - `supabase.auth.resend()`

---

**Dokument utworzony:** 2025-01-19  
**Wersja:** 1.0  
**Status:** Gotowy do implementacji
