# Diagram przepływu autentykacji - GardenPlanner AI

## Przepływ autentykacji użytkownika

Diagram przedstawia kompletny przepływ autentykacji w aplikacji GardenPlanner AI, obejmujący rejestrację, potwierdzenie emaila, logowanie i wylogowanie.

```mermaid
sequenceDiagram
    actor User as Użytkownik
    participant Browser as Przeglądarka
    participant Middleware as Middleware (Astro)
    participant RegisterPage as /register.astro
    participant RegisterForm as RegisterForm.tsx
    participant SupabaseAuth as Supabase Auth
    participant EmailService as Email Service
    participant CallbackPage as /auth/callback.astro
    participant LoginPage as /login.astro
    participant LoginForm as LoginForm.tsx
    participant Dashboard as /dashboard.astro
    participant ProfilePage as /profile.astro
    participant Database as PostgreSQL (Supabase)

    Note over User,Database: REJESTRACJA NOWEGO UŻYTKOWNIKA
    
    User->>Browser: Otwiera /register
    Browser->>Middleware: Request GET /register
    Middleware->>SupabaseAuth: getSession() (z cookies)
    SupabaseAuth-->>Middleware: session = null
    Middleware->>RegisterPage: Render strony (session = null)
    RegisterPage->>Browser: HTML z RegisterForm.tsx (client:load)
    Browser->>RegisterForm: Hydracja komponentu React
    
    User->>RegisterForm: Wypełnia formularz (email, hasło, potwierdzenie)
    RegisterForm->>RegisterForm: Walidacja client-side (email format, hasło min 8 znaków)
    
    alt Walidacja OK
        User->>RegisterForm: Kliknie "Zarejestruj się"
        RegisterForm->>SupabaseAuth: signUp({ email, password })
        SupabaseAuth->>Database: INSERT INTO auth.users
        Database->>Database: Trigger: handle_new_user() → INSERT INTO profiles (id, wszystkie pola NULL)
        SupabaseAuth->>EmailService: Wyślij email z linkiem potwierdzającym
        EmailService-->>User: Email z linkiem /auth/callback?token=xxx&type=email
        SupabaseAuth-->>RegisterForm: { user, session: null } (email niepotwierdzony)
        RegisterForm->>Browser: Wyświetl komunikat "Sprawdź skrzynkę pocztową"
    else Walidacja błąd
        RegisterForm->>Browser: Wyświetl błąd walidacji
    end

    Note over User,Database: POTWIERDZENIE EMAILA
    
    User->>EmailService: Klika w link z emaila
    EmailService->>Browser: Przekierowanie do /auth/callback?token=xxx&type=email
    Browser->>Middleware: Request GET /auth/callback?token=xxx&type=email
    Middleware->>SupabaseAuth: getSession() (z cookies)
    SupabaseAuth-->>Middleware: session = null (jeszcze nie zalogowany)
    Middleware->>CallbackPage: Render strony
    CallbackPage->>CallbackPage: Pobierz token z query params
    CallbackPage->>SupabaseAuth: verifyOtp({ token_hash: token, type: 'email' })
    SupabaseAuth->>Database: Weryfikuj token, ustaw email_confirmed_at
    Database-->>SupabaseAuth: Token zweryfikowany
    SupabaseAuth->>SupabaseAuth: Automatycznie loguje użytkownika (tworzy sesję)
    SupabaseAuth-->>CallbackPage: { session, user }
    CallbackPage->>SupabaseAuth: getSession() (potwierdzenie)
    SupabaseAuth-->>CallbackPage: session (z access_token)
    CallbackPage->>Database: SELECT * FROM profiles WHERE id = user.id
    Database-->>CallbackPage: profile (wszystkie pola NULL)
    CallbackPage->>CallbackPage: isProfileComplete(profile) → false
    
    alt Profil niekompletny
        CallbackPage->>Browser: Redirect 302 → /profile?returnUrl=/dashboard
        Browser->>ProfilePage: Request GET /profile
        ProfilePage->>Browser: Render strony profilu
    else Profil kompletny
        CallbackPage->>Browser: Redirect 302 → /dashboard
        Browser->>Dashboard: Request GET /dashboard
        Dashboard->>Browser: Render dashboard
    end

    Note over User,Database: LOGOWANIE ISTNIEJĄCEGO UŻYTKOWNIKA
    
    User->>Browser: Otwiera /login
    Browser->>Middleware: Request GET /login
    Middleware->>SupabaseAuth: getSession() (z cookies)
    
    alt Użytkownik już zalogowany
        SupabaseAuth-->>Middleware: session (istniejąca)
        Middleware->>LoginPage: session !== null
        LoginPage->>Browser: Redirect 302 → /dashboard
        Browser->>Dashboard: Request GET /dashboard
    else Użytkownik niezalogowany
        SupabaseAuth-->>Middleware: session = null
        Middleware->>LoginPage: Render strony (session = null)
        LoginPage->>Browser: HTML z LoginForm.tsx (client:load)
        Browser->>LoginForm: Hydracja komponentu React
        
        User->>LoginForm: Wypełnia formularz (email, hasło)
        LoginForm->>LoginForm: Walidacja client-side (email format, hasło niepuste)
        
        alt Walidacja OK
            User->>LoginForm: Kliknie "Zaloguj się"
            LoginForm->>SupabaseAuth: signInWithPassword({ email, password })
            SupabaseAuth->>Database: Weryfikuj email i hasło
            Database-->>SupabaseAuth: Dane poprawne
            
            alt Email potwierdzony
                SupabaseAuth->>SupabaseAuth: Tworzy sesję (access_token, refresh_token)
                SupabaseAuth->>Browser: Ustawia cookie sb-xxx-auth-token
                SupabaseAuth-->>LoginForm: { session, user } (email_confirmed_at istnieje)
                LoginForm->>Browser: Redirect → /dashboard (lub returnUrl)
                Browser->>Middleware: Request GET /dashboard
                Middleware->>SupabaseAuth: getSession() (z cookies)
                SupabaseAuth-->>Middleware: session (istniejąca)
                Middleware->>Dashboard: Render strony (session !== null)
                Dashboard->>Browser: Render dashboard z komponentami
            else Email niepotwierdzony
                SupabaseAuth-->>LoginForm: Error: "Email not confirmed"
                LoginForm->>Browser: Wyświetl błąd + przycisk "Wyślij ponownie email"
                
                alt Użytkownik klika "Wyślij ponownie"
                    User->>LoginForm: Kliknie "Wyślij ponownie email"
                    LoginForm->>SupabaseAuth: resend({ type: 'signup', email })
                    SupabaseAuth->>EmailService: Wyślij nowy email z linkiem
                    EmailService-->>User: Nowy email z linkiem potwierdzającym
                    LoginForm->>Browser: Komunikat "Email został wysłany"
                end
            end
        else Walidacja błąd
            LoginForm->>Browser: Wyświetl błąd walidacji
        end
    end

    Note over User,Database: WYLOGOWANIE
    
    User->>Browser: Klika "Wyloguj się" (w headerze/menu)
    Browser->>LoginForm: Wywołanie signOut() (lub dedykowany komponent)
    LoginForm->>SupabaseAuth: signOut()
    SupabaseAuth->>Database: Usuń sesję, inwaliduj tokeny
    SupabaseAuth->>Browser: Usuń cookie sb-xxx-auth-token
    LoginForm->>Browser: Redirect → /login?message=logged_out
    Browser->>Middleware: Request GET /login
    Middleware->>SupabaseAuth: getSession() (z cookies)
    SupabaseAuth-->>Middleware: session = null (wylogowany)
    Middleware->>LoginPage: Render strony (session = null)
```

## Diagram architektury komponentów

```mermaid
graph TB
    subgraph "Publiczne strony (nie wymagają autentykacji)"
        A[index.astro<br/>Landing Page]
        B[register.astro<br/>Rejestracja]
        C[login.astro<br/>Logowanie]
        D[forgot-password.astro<br/>Reset hasła - żądanie]
        E[auth/callback.astro<br/>Potwierdzenie emaila]
        F[auth/reset-password.astro<br/>Reset hasła - zmiana]
    end

    subgraph "Chronione strony (wymagają autentykacji)"
        G[dashboard.astro<br/>Dashboard]
        H[profile.astro<br/>Profil użytkownika]
        I[generate.astro<br/>Generator planów]
        J[plans/index.astro<br/>Lista planów]
        K[plans/[id].astro<br/>Szczegóły planu]
    end

    subgraph "Komponenty React (Client-side islands)"
        L[RegisterForm.tsx<br/>Formularz rejestracji]
        M[LoginForm.tsx<br/>Formularz logowania]
        N[ForgotPasswordForm.tsx<br/>Formularz resetu hasła]
        O[ResetPasswordForm.tsx<br/>Formularz nowego hasła]
        P[ProfileStatusCard.tsx<br/>Status profilu]
        Q[QuickActions.tsx<br/>Szybkie akcje]
    end

    subgraph "Middleware & Backend"
        MW[middleware.ts<br/>Inicjalizacja Supabase<br/>Pobranie sesji]
        API[api/generate.ts<br/>Generowanie planów AI]
    end

    subgraph "Supabase Services"
        SA[Supabase Auth<br/>Autentykacja]
        DB[(PostgreSQL<br/>auth.users<br/>profiles<br/>plans)]
        ES[Email Service<br/>Wysyłanie emaili]
    end

    subgraph "Hooks & Utilities"
        H1[useSupabaseClient.ts<br/>Hook React]
        H2[supabase.client.ts<br/>Server-side client]
    end

    A -->|Linki| B
    A -->|Linki| C
    B -->|Renderuje| L
    C -->|Renderuje| M
    D -->|Renderuje| N
    E -->|Przetwarza token| SA
    F -->|Renderuje| O
    
    MW -->|Wykonywany przed| A
    MW -->|Wykonywany przed| B
    MW -->|Wykonywany przed| C
    MW -->|Wykonywany przed| G
    MW -->|Wykonywany przed| H
    MW -->|Sprawdza autentykację| SA
    MW -->|Udostępnia| G
    MW -->|Udostępnia| H
    
    L -->|Używa| H1
    M -->|Używa| H1
    N -->|Używa| H1
    O -->|Używa| H1
    
    H1 -->|Client-side| SA
    H2 -->|Server-side| SA
    MW -->|Używa| H2
    
    L -->|signUp| SA
    M -->|signInWithPassword| SA
    M -->|resend| SA
    E -->|verifyOtp| SA
    O -->|verifyOtp + updateUser| SA
    
    SA -->|Wysyła email| ES
    SA -->|Zapisuje użytkownika| DB
    SA -->|Trigger| DB
    DB -->|handle_new_user| DB
    
    G -->|Renderuje| P
    G -->|Renderuje| Q
    P -->|Pobiera profil| DB
    Q -->|Pobiera profil| DB
    
    G -->|Sprawdza session| MW
    H -->|Sprawdza session| MW
    I -->|Sprawdza session| MW
    J -->|Sprawdza session| MW
    K -->|Sprawdza session| MW
    
    I -->|Wywołuje| API
    API -->|Sprawdza session| MW
    API -->|Pobiera profil| DB
    API -->|Generuje plan| SA

    style A fill:#e1f5ff
    style B fill:#e1f5ff
    style C fill:#e1f5ff
    style D fill:#e1f5ff
    style E fill:#e1f5ff
    style F fill:#e1f5ff
    style G fill:#ffe1f5
    style H fill:#ffe1f5
    style I fill:#ffe1f5
    style J fill:#ffe1f5
    style K fill:#ffe1f5
    style MW fill:#fff5e1
    style SA fill:#e1ffe1
    style DB fill:#e1ffe1
    style ES fill:#e1ffe1
```

## Legenda

- **Niebieski** - Publiczne strony (nie wymagają autentykacji)
- **Różowy** - Chronione strony (wymagają autentykacji)
- **Żółty** - Middleware i backend
- **Zielony** - Supabase Services (Auth, Database, Email)

## Kluczowe przepływy

### 1. Rejestracja
1. Użytkownik wypełnia `RegisterForm.tsx`
2. `signUp()` → Supabase Auth
3. Trigger tworzy profil w `profiles` (puste pola)
4. Email z linkiem potwierdzającym
5. Kliknięcie w link → `/auth/callback`
6. `verifyOtp()` → automatyczne logowanie
7. Przekierowanie do `/profile` (niekompletny) lub `/dashboard` (kompletny)

### 2. Logowanie
1. Użytkownik wypełnia `LoginForm.tsx`
2. `signInWithPassword()` → Supabase Auth
3. Weryfikacja email/hasło
4. Jeśli email niepotwierdzony → opcja ponownego wysłania
5. Jeśli potwierdzony → przekierowanie do `/dashboard`

### 3. Middleware
- Wykonywany przed każdym requestem
- Inicjalizuje Supabase client z cookies
- Pobiera sesję przez `getSession()`
- Udostępnia sesję przez `Astro.locals.session`
- Chronione strony sprawdzają `session !== null`

### 4. Zarządzanie sesją
- Sesja przechowywana w cookies (`sb-xxx-auth-token`)
- Automatyczne odświeżanie przez Supabase SDK
- Server-side: dostęp przez `Astro.locals.session`
- Client-side: dostęp przez `useSupabaseClient()` → `getSession()`
