# Authentication Flow Diagrams

## 1. Email/Password Registration Flow

```
User → /register
  ↓
RegisterForm.tsx
  ↓
POST /api/auth/register { email, password }
  ↓
Server: locals.supabase.auth.signUp({ email, password, emailRedirectTo: /api/auth/callback })
  ↓
Supabase:
  ├─ Creates user in auth.users
  ├─ Triggers handle_new_user() → creates profile (all fields NULL)
  └─ Sends confirmation email with code
  ↓
Server returns { success: true, message, user, session? }
  ↓
[If email confirmation enabled]
  ↓
User clicks email link: /api/auth/callback?code=xxx
  ↓
GET /api/auth/callback
  ├─ exchangeCodeForSession(code) → session saved to cookies via @supabase/ssr
  ├─ getUser() → verify user
  ├─ Get profile from DB
  ├─ Check profile completeness
  └─ Redirect to /dashboard (complete) or /profile (incomplete)

[If email confirmation disabled]
  ↓
Server returns session → redirect to /dashboard
```

## 2. Email/Password Login Flow

```
User → /login
  ↓
LoginForm.tsx
  ↓
POST /api/auth/login { email, password }
  ↓
Server: locals.supabase.auth.signInWithPassword({ email, password })
  ↓
Supabase:
  ├─ Verifies credentials
  ├─ Checks email_confirmed_at
  ├─ Creates session (access_token, refresh_token)
  └─ Session automatically saved to cookies via @supabase/ssr
  ↓
Server returns { success: true, user, session }
  ↓
Client redirects to /dashboard or returnUrl
```

## 3. Google OAuth Login Flow (if enabled)

```
User → /login
  ↓
LoginForm.tsx
  ↓
supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: /api/auth/callback } })
  ↓
Redirect to Google OAuth consent
  ↓
User grants permission
  ↓
Google redirects to /api/auth/callback?code=xxx
  ↓
GET /api/auth/callback
  ├─ exchangeCodeForSession(code) → session saved to cookies via @supabase/ssr
  ├─ getUser() → verify user
  ├─ Get profile from DB
  ├─ Check profile completeness
  └─ Redirect to /dashboard (complete) or /profile (incomplete)
```

## 4. Password Reset Flow (Current Implementation)

```
User → /forgot-password
  ↓
ForgotPasswordForm.tsx
  ↓
supabase.auth.resetPasswordForEmail(email, {
  redirectTo: '/auth/reset-password'
})
  ↓
Supabase sends email with reset link
  ↓
User clicks link in email
  ↓
Supabase Auth API verifies token
  ↓
[If token valid]
  ↓
Supabase redirects to /auth/reset-password#access_token=xxx&refresh_token=xxx&type=recovery
  ↓
ResetPasswordForm.tsx (client-side)
  ├─ Extract access_token from hash fragment
  ├─ Set session: supabase.auth.setSession({ access_token, refresh_token })
  ├─ Set token="session", type="recovery"
  └─ Display password reset form
  ↓
User enters new password
  ↓
supabase.auth.updateUser({ password })
  ↓
Redirect to /login?message=password_reset

[If token invalid/expired]
  ↓
Supabase redirects to /auth/reset-password#error=access_denied&error_code=otp_expired
  ↓
ResetPasswordForm.tsx
  ├─ Detect error in hash fragment
  └─ Display error message
  ↓
User can request new reset link
```

## 5. Logout Flow

```
User clicks logout button
  ↓
LogoutButton.tsx
  ├─ supabase.auth.signOut({ scope: "global" })
  ├─ Clear localStorage (all supabase/auth items)
  └─ Redirect to /api/logout
  ↓
/api/logout (GET endpoint)
  ├─ Attempt supabase.auth.signOut() (may fail if already logged out)
  ├─ Use storage adapter to remove auth cookie
  ├─ Manually delete auth cookie (multiple parameter combinations)
  ├─ Delete all common Supabase cookie patterns
  ├─ Delete code-verifier cookie
  └─ Redirect to /login?message=logged_out
  ↓
User redirected to login page
  ├─ Dashboard link hidden (isAuthenticated = false)
  └─ Can log in again or register
```

## 6. Session Management Flow

```
Server-Side (Astro) - Primary Session Management
  ↓
API Routes (login, register, callback)
  ├─ Use createSupabaseServerClient(cookies)
  ├─ All auth operations automatically save to cookies via @supabase/ssr
  └─ Cookies: sb-<project-ref>-auth-token (httpOnly, secure, sameSite: lax)
  ↓
Middleware (src/middleware.ts)
  ├─ createSupabaseServerClient(context.cookies)
  ├─ getSession() → reads from cookies
  ├─ getUser() → verifies with Auth server
  ├─ Clears invalid sessions automatically
  └─ Makes available: locals.supabase, locals.session, locals.user
  ↓
Protected Routes (e.g., /dashboard)
  ├─ Check Astro.locals.user exists
  ├─ Middleware already validates session
  └─ Redirect to /login if not authenticated (handled by middleware)
  ↓
Client-Side (Browser) - Limited Use
  ↓
React Components (e.g., ProfileStatusCard)
  ├─ Check session exists (from server props or API)
  ├─ If not authenticated: redirect to /login
  └─ Prevents showing error messages to unauthenticated users
  ↓
Client-Side SDK (useSupabaseClient)
  ├─ Only for: resend email, reset password (hash fragment handling)
  └─ Normal login/register uses API routes (server-side)
```

## 7. Profile Completeness Check Flow

```
User authenticates (login/register/OAuth)
  ↓
callback.astro or after login
  ↓
Check isProfileComplete(profile)
  ├─ [If incomplete]
  │   └─ Redirect to /profile?returnUrl=/dashboard
  └─ [If complete]
      └─ Redirect to /dashboard or returnUrl
```

## Key Implementation Details

### Hash Fragment Handling

- Hash fragments (`#access_token=xxx`) are **only available client-side**
- They are **not sent to the server** in HTTP requests
- `ResetPasswordForm` component handles hash fragment extraction in `useEffect` hook
- After extracting tokens, hash fragment is cleaned from URL using `window.history.replaceState()`

### Token Verification States

1. **Hash fragment with access_token**: Supabase already verified token, session can be set directly
2. **Session exists**: Token was verified earlier, can proceed with password reset
3. **Query params with token**: Direct link, need to verify token using `verifyOtp()`

### Error Handling

- Errors in hash fragment are detected client-side
- Errors are mapped to user-friendly Polish messages
- Users can request new reset links if token expired

### Session Validation

- Middleware validates sessions by calling `supabase.auth.getUser()` (verifies with Auth server)
- Invalid sessions (missing user, mismatched IDs, expired tokens) are cleared automatically
- Protected routes rely on middleware validation (check `locals.user`)
- Components redirect to login instead of showing authentication errors
- Session stored in cookies (httpOnly, secure) - not accessible from client-side JavaScript

### Logout Handling

- Multiple cookie deletion methods ensure complete cleanup
- Storage adapter used for proper cookie deletion
- All auth-related cookies cleared (auth token, code verifier, common patterns)
- Dashboard link hidden after logout (isAuthenticated check in index.astro)
