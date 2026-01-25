# Authentication Flow Diagrams

## 1. Email/Password Registration Flow

```
User → /register
  ↓
RegisterForm.tsx
  ↓
supabase.auth.signUp()
  ↓
Supabase sends confirmation email
  ↓
User clicks email link
  ↓
Supabase redirects to /auth/callback?code=xxx
  ↓
callback.astro
  ├─ exchangeCodeForSession(code)
  ├─ Save session to cookies
  ├─ Check profile completeness
  └─ Redirect to /dashboard or /profile
```

## 2. Email/Password Login Flow

```
User → /login
  ↓
LoginForm.tsx
  ↓
supabase.auth.signInWithPassword()
  ↓
Session created in localStorage
  ↓
POST /api/sync-session
  ├─ Sync session to cookies
  └─ Return success
  ↓
Redirect to /dashboard or returnUrl
```

## 3. Google OAuth Login Flow

```
User → /login
  ↓
LoginForm.tsx
  ↓
supabase.auth.signInWithOAuth({ provider: 'google' })
  ↓
Redirect to Google OAuth consent
  ↓
User grants permission
  ↓
Google redirects to /auth/callback?code=xxx
  ↓
callback.astro
  ├─ exchangeCodeForSession(code)
  ├─ Save session to cookies
  ├─ Check profile completeness
  └─ Redirect to /dashboard or /profile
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
Client-Side (Browser)
  ↓
Supabase Client
  ├─ Stores session in localStorage
  └─ After login/registration:
      ↓
      POST /api/sync-session
      ├─ Body: { access_token, refresh_token }
      └─ Server saves to HTTP-only cookies
  ↓
Server-Side (Astro)
  ↓
Middleware (src/middleware.ts)
  ├─ Reads session from cookies
  ├─ Validates session by checking if user exists
  ├─ Clears invalid sessions automatically
  └─ Makes available in Astro.locals.session
  ↓
Protected Routes (e.g., /dashboard)
  ├─ Check Astro.locals.session has access_token and user.id
  ├─ Additional validation: verify user exists in Supabase
  └─ Redirect to /login if not authenticated or invalid
  ↓
React Components (e.g., ProfileStatusCard)
  ├─ Check session exists
  ├─ If not authenticated: redirect to /login
  └─ Prevents showing error messages to unauthenticated users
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

- Middleware validates sessions by calling `supabase.auth.getUser()`
- Invalid sessions (missing user, mismatched IDs) are cleared automatically
- Protected routes perform additional validation before rendering
- Components redirect to login instead of showing authentication errors

### Logout Handling

- Multiple cookie deletion methods ensure complete cleanup
- Storage adapter used for proper cookie deletion
- All auth-related cookies cleared (auth token, code verifier, common patterns)
- Dashboard link hidden after logout (isAuthenticated check in index.astro)
