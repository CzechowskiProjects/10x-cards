# Astro + Supabase + Cloudflare Pages - Kompletny przewodnik logowania z sesjami

## 📋 Spis treści
1. [Konfiguracja środowiska](#1-konfiguracja-środowiska)
2. [Struktura projektu](#2-struktura-projektu)
3. [Konfiguracja Supabase](#3-konfiguracja-supabase)
4. [Implementacja kodu](#4-implementacja-kodu)
5. [Deployment na Cloudflare](#5-deployment-na-cloudflare)
6. [Testowanie](#6-testowanie)

---

## 1. Konfiguracja środowiska

### Instalacja pakietów

```bash
npm install @supabase/ssr @supabase/supabase-js
npm install -D @astrojs/cloudflare
```

### Plik `.env` (lokalnie)

```env
PUBLIC_SUPABASE_URL=https://twojproject.supabase.co
PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...  # Opcjonalnie, tylko dla admin operacji
```

### `astro.config.mjs`

```javascript
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  output: 'server',
  adapter: cloudflare({
    mode: 'directory',
  }),
});
```

---

## 2. Struktura projektu

```
src/
├── lib/
│   ├── supabase.ts          # Klient Supabase
│   └── types.ts             # TypeScript typy
├── middleware.ts            # Middleware dla sesji
├── pages/
│   ├── login.astro          # Strona logowania
│   ├── register.astro       # Rejestracja
│   ├── dashboard.astro      # Chroniona strona
│   └── api/
│       ├── auth/
│       │   ├── login.ts     # POST /api/auth/login
│       │   ├── register.ts  # POST /api/auth/register
│       │   ├── logout.ts    # POST /api/auth/logout
│       │   └── callback.ts  # GET /api/auth/callback
└── env.d.ts                 # TypeScript deklaracje
```

---

## 3. Konfiguracja Supabase

### W Supabase Dashboard:

1. **Authentication → URL Configuration**
   ```
   Site URL: https://gardner-ai.pages.dev
   Redirect URLs: 
   - https://gardner-ai.pages.dev/api/auth/callback
   - http://localhost:4321/api/auth/callback
   ```

2. **Authentication → Email Templates**
   - Dostosuj template potwierdzenia email (opcjonalnie)

3. **Database → RLS (Row Level Security)**
   ```sql
   -- Przykład: tabela profiles
   CREATE TABLE profiles (
     id UUID REFERENCES auth.users PRIMARY KEY,
     email TEXT,
     full_name TEXT,
     created_at TIMESTAMPTZ DEFAULT NOW()
   );

   -- RLS Policy: Użytkownik może czytać tylko swój profil
   ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

   CREATE POLICY "Users can view own profile"
     ON profiles FOR SELECT
     USING (auth.uid() = id);

   CREATE POLICY "Users can update own profile"
     ON profiles FOR UPDATE
     USING (auth.uid() = id);
   ```

---

## 4. Implementacja kodu

### `src/env.d.ts`

```typescript
/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_SUPABASE_URL: string;
  readonly PUBLIC_SUPABASE_ANON_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    supabase: ReturnType<typeof import('./lib/supabase').createSupabaseServerClient>;
    session: import('@supabase/supabase-js').Session | null;
    user: import('@supabase/supabase-js').User | null;
  }
}
```

### `src/lib/types.ts`

```typescript
import type { User, Session } from '@supabase/supabase-js';

export interface AuthResponse {
  success: boolean;
  message?: string;
  error?: string;
  user?: User;
  session?: Session;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  fullName?: string;
}
```

### `src/lib/supabase.ts`

```typescript
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import type { AstroCookies } from 'astro';

export function createSupabaseServerClient(cookies: AstroCookies) {
  return createServerClient(
    import.meta.env.PUBLIC_SUPABASE_URL,
    import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        get(key: string) {
          return cookies.get(key)?.value;
        },
        set(key: string, value: string, options: CookieOptions) {
          cookies.set(key, value, {
            ...options,
            path: '/',
            sameSite: 'lax',
            secure: import.meta.env.PROD,
            httpOnly: true,
          });
        },
        remove(key: string, options: CookieOptions) {
          cookies.delete(key, {
            ...options,
            path: '/',
          });
        },
      },
    }
  );
}

// Opcjonalnie: Admin client (używaj ostrożnie!)
export function createSupabaseAdminClient() {
  const serviceRoleKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set');
  }

  return createServerClient(
    import.meta.env.PUBLIC_SUPABASE_URL,
    serviceRoleKey,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );
}
```

### `src/middleware.ts`

```typescript
import { defineMiddleware } from 'astro:middleware';
import { createSupabaseServerClient } from './lib/supabase';

export const onRequest = defineMiddleware(async (context, next) => {
  // Utwórz klienta Supabase
  const supabase = createSupabaseServerClient(context.cookies);
  
  // Pobierz sesję
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError) {
    console.error('Session error:', sessionError);
  }

  // Pobierz użytkownika (jeśli jest sesja)
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError && session) {
    console.error('User error:', userError);
  }

  // Udostępnij w context.locals
  context.locals.supabase = supabase;
  context.locals.session = session;
  context.locals.user = user;

  // Przekierowania dla chronionych stron
  const url = new URL(context.request.url);
  const protectedRoutes = ['/dashboard', '/profile', '/settings'];
  const isProtectedRoute = protectedRoutes.some(route => 
    url.pathname.startsWith(route)
  );

  if (isProtectedRoute && !session) {
    return context.redirect('/login');
  }

  // Przekieruj zalogowanych z login/register
  const authRoutes = ['/login', '/register'];
  const isAuthRoute = authRoutes.some(route => url.pathname === route);
  
  if (isAuthRoute && session) {
    return context.redirect('/dashboard');
  }

  return next();
});
```

### `src/pages/api/auth/login.ts`

```typescript
import type { APIRoute } from 'astro';
import type { LoginCredentials, AuthResponse } from '../../../lib/types';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  try {
    const body: LoginCredentials = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Email i hasło są wymagane',
        } as AuthResponse),
        { status: 400 }
      );
    }

    const { data, error } = await locals.supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return new Response(
        JSON.stringify({
          success: false,
          error: error.message,
        } as AuthResponse),
        { status: 401 }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Zalogowano pomyślnie',
        user: data.user,
        session: data.session,
      } as AuthResponse),
      { status: 200 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Wystąpił błąd podczas logowania',
      } as AuthResponse),
      { status: 500 }
    );
  }
};
```

### `src/pages/api/auth/register.ts`

```typescript
import type { APIRoute } from 'astro';
import type { RegisterCredentials, AuthResponse } from '../../../lib/types';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const body: RegisterCredentials = await request.json();
    const { email, password, fullName } = body;

    if (!email || !password) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Email i hasło są wymagane',
        } as AuthResponse),
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Hasło musi mieć minimum 8 znaków',
        } as AuthResponse),
        { status: 400 }
      );
    }

    const { data, error } = await locals.supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || '',
        },
        emailRedirectTo: `${new URL(request.url).origin}/api/auth/callback`,
      },
    });

    if (error) {
      return new Response(
        JSON.stringify({
          success: false,
          error: error.message,
        } as AuthResponse),
        { status: 400 }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Konto utworzone. Sprawdź email aby potwierdzić rejestrację.',
        user: data.user,
      } as AuthResponse),
      { status: 201 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Wystąpił błąd podczas rejestracji',
      } as AuthResponse),
      { status: 500 }
    );
  }
};
```

### `src/pages/api/auth/logout.ts`

```typescript
import type { APIRoute } from 'astro';
import type { AuthResponse } from '../../../lib/types';

export const POST: APIRoute = async ({ locals }) => {
  try {
    const { error } = await locals.supabase.auth.signOut();

    if (error) {
      return new Response(
        JSON.stringify({
          success: false,
          error: error.message,
        } as AuthResponse),
        { status: 400 }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Wylogowano pomyślnie',
      } as AuthResponse),
      { status: 200 }
    );
  } catch (error) {
    console.error('Logout error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Wystąpił błąd podczas wylogowywania',
      } as AuthResponse),
      { status: 500 }
    );
  }
};
```

### `src/pages/api/auth/callback.ts`

```typescript
import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const code = url.searchParams.get('code');
  const next = url.searchParams.get('next') || '/dashboard';

  if (code) {
    const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
    
    if (error) {
      console.error('Callback error:', error);
      return redirect('/login?error=callback_failed');
    }
  }

  return redirect(next);
};
```

### `src/pages/login.astro`

```astro
---
import Layout from '../layouts/Layout.astro';

const errorParam = Astro.url.searchParams.get('error');
const successParam = Astro.url.searchParams.get('success');
---

<Layout title="Logowanie">
  <div class="login-container">
    <h1>Logowanie</h1>
    
    {errorParam && (
      <div class="alert alert-error">
        {errorParam === 'callback_failed' ? 'Błąd podczas potwierdzania email' : errorParam}
      </div>
    )}
    
    {successParam && (
      <div class="alert alert-success">
        {successParam}
      </div>
    )}

    <form id="login-form">
      <div class="form-group">
        <label for="email">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          required
          autocomplete="email"
        />
      </div>

      <div class="form-group">
        <label for="password">Hasło</label>
        <input
          type="password"
          id="password"
          name="password"
          required
          autocomplete="current-password"
          minlength="8"
        />
      </div>

      <button type="submit" id="submit-btn">Zaloguj się</button>
    </form>

    <p>
      Nie masz konta? <a href="/register">Zarejestruj się</a>
    </p>
  </div>

  <style>
    .login-container {
      max-width: 400px;
      margin: 2rem auto;
      padding: 2rem;
    }

    .form-group {
      margin-bottom: 1rem;
    }

    .form-group label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 500;
    }

    .form-group input {
      width: 100%;
      padding: 0.5rem;
      border: 1px solid #ccc;
      border-radius: 4px;
    }

    button {
      width: 100%;
      padding: 0.75rem;
      background: #3b82f6;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 1rem;
    }

    button:hover {
      background: #2563eb;
    }

    button:disabled {
      background: #9ca3af;
      cursor: not-allowed;
    }

    .alert {
      padding: 1rem;
      border-radius: 4px;
      margin-bottom: 1rem;
    }

    .alert-error {
      background: #fee;
      color: #c00;
      border: 1px solid #fcc;
    }

    .alert-success {
      background: #efe;
      color: #0a0;
      border: 1px solid #cfc;
    }
  </style>

  <script>
    const form = document.getElementById('login-form') as HTMLFormElement;
    const submitBtn = document.getElementById('submit-btn') as HTMLButtonElement;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const formData = new FormData(form);
      const email = formData.get('email') as string;
      const password = formData.get('password') as string;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Logowanie...';

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (data.success) {
          window.location.href = '/dashboard';
        } else {
          alert(data.error || 'Błąd logowania');
          submitBtn.disabled = false;
          submitBtn.textContent = 'Zaloguj się';
        }
      } catch (error) {
        console.error('Login error:', error);
        alert('Wystąpił błąd podczas logowania');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Zaloguj się';
      }
    });
  </script>
</Layout>
```

### `src/pages/dashboard.astro`

```astro
---
import Layout from '../layouts/Layout.astro';

const { user, session } = Astro.locals;

if (!user || !session) {
  return Astro.redirect('/login');
}
---

<Layout title="Dashboard">
  <div class="dashboard">
    <h1>Dashboard</h1>
    <p>Witaj, {user.email}!</p>
    
    <div class="user-info">
      <h2>Informacje o koncie</h2>
      <p><strong>Email:</strong> {user.email}</p>
      <p><strong>ID:</strong> {user.id}</p>
      <p><strong>Utworzono:</strong> {new Date(user.created_at).toLocaleDateString('pl-PL')}</p>
    </div>

    <button id="logout-btn" class="logout-btn">Wyloguj się</button>
  </div>

  <style>
    .dashboard {
      max-width: 800px;
      margin: 2rem auto;
      padding: 2rem;
    }

    .user-info {
      background: #f9fafb;
      padding: 1.5rem;
      border-radius: 8px;
      margin: 2rem 0;
    }

    .logout-btn {
      padding: 0.75rem 1.5rem;
      background: #dc2626;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    }

    .logout-btn:hover {
      background: #b91c1c;
    }
  </style>

  <script>
    const logoutBtn = document.getElementById('logout-btn');

    logoutBtn?.addEventListener('click', async () => {
      try {
        const response = await fetch('/api/auth/logout', {
          method: 'POST',
        });

        const data = await response.json();

        if (data.success) {
          window.location.href = '/login?success=Wylogowano pomyślnie';
        } else {
          alert('Błąd wylogowania');
        }
      } catch (error) {
        console.error('Logout error:', error);
        alert('Wystąpił błąd podczas wylogowywania');
      }
    });
  </script>
</Layout>
```

---

## 5. Deployment na Cloudflare

### Krok 1: Environment Variables w Cloudflare Pages

1. Idź do: https://dash.cloudflare.com/YOUR_ACCOUNT_ID/pages/view/gardner-ai
2. **Settings** → **Environment variables**
3. Dodaj zmienne dla **Production** i **Preview**:

```
PUBLIC_SUPABASE_URL = https://twojproject.supabase.co
PUBLIC_SUPABASE_ANON_KEY = eyJhbGc...twój_anon_key
```

### Krok 2: Deploy

```bash
git add .
git commit -m "feat: add Supabase authentication"
git push
```

Cloudflare automatycznie zbuduje i wdroży aplikację.

### Krok 3: Aktualizuj Redirect URLs w Supabase

W Supabase Dashboard → Authentication → URL Configuration:
```
https://twoja-domena.pages.dev/api/auth/callback
```

---

## 6. Testowanie

### Test 1: Rejestracja
1. Idź na `/register`
2. Zarejestruj nowe konto
3. Sprawdź email potwierdzający
4. Kliknij link aktywacyjny

### Test 2: Logowanie
1. Idź na `/login`
2. Zaloguj się
3. Powinieneś być przekierowany na `/dashboard`
4. Odśwież stronę - sesja powinna się utrzymać

### Test 3: Ochrona tras
1. Będąc niezalogowanym, spróbuj wejść na `/dashboard`
2. Powinieneś być przekierowany na `/login`

### Test 4: Wylogowanie
1. Na `/dashboard` kliknij "Wyloguj się"
2. Powinieneś być przekierowany na `/login`
3. Sesja powinna być wyczyszczona

---

## 🔒 Bezpieczeństwo - Best Practices

### ✅ CO ROBIĆ:
- Używaj HTTPS w produkcji (Cloudflare robi to automatycznie)
- Ustaw `httpOnly: true` dla cookies
- Używaj RLS (Row Level Security) w Supabase
- Waliduj dane wejściowe na serwerze
- Używaj `ANON_KEY` na froncie, `SERVICE_ROLE_KEY` tylko na backendzie

### ❌ CZEGO NIE ROBIĆ:
- Nie eksponuj `SERVICE_ROLE_KEY` na froncie
- Nie ufaj danym od klienta bez walidacji
- Nie przechowuj wrażliwych danych w localStorage
- Nie pomijaj RLS w bazie danych

---

## 🐛 Troubleshooting

### Problem: "Invalid Refresh Token"
**Rozwiązanie:** Wyczyść cookies i zaloguj się ponownie.

### Problem: Redirect loop na /login
**Rozwiązanie:** Sprawdź middleware - upewnij się że `/login` nie jest w `protectedRoutes`.

### Problem: Session nie utrzymuje się po odświeżeniu
**Rozwiązanie:** 
1. Sprawdź czy cookies są ustawiane (`httpOnly`, `secure`, `sameSite`)
2. Sprawdź czy middleware działa poprawnie
3. Sprawdź konsole - czy są błędy z Supabase

### Problem: CORS errors
**Rozwiązanie:** Dodaj domenę do Supabase → Settings → API → CORS.

---

## 📚 Dodatkowe zasoby

- [Supabase Auth Docs](https://supabase.com/docs/guides/auth)
- [Astro Middleware Docs](https://docs.astro.build/en/guides/middleware/)
- [Cloudflare Pages Docs](https://developers.cloudflare.com/pages/)

---

## 🎯 Następne kroki

1. **Dodaj OAuth providers** (Google, GitHub)
2. **Implementuj forgot password** flow
3. **Dodaj email verification** wymóg
4. **Stwórz profile management** stronę
5. **Dodaj role-based access control** (RBAC)

Powodzenia! 🚀
