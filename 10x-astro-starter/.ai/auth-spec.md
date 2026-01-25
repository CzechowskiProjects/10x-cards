# Authentication Specification

## Overview

This document describes the authentication flows implemented in the application using Supabase Auth.

## Authentication Methods

### 1. Email/Password Registration

**Flow:**

1. User fills registration form (`/register`)
2. `RegisterForm` component calls `supabase.auth.signUp()`
3. Supabase sends confirmation email with link to `/auth/callback`
4. User clicks link in email
5. Supabase redirects to `/auth/callback` with `code` query param
6. `callback.astro` exchanges code for session using `exchangeCodeForSession()`
7. Session is saved to cookies
8. Profile is checked for completeness
9. User is redirected to `/dashboard` or `/profile` if incomplete

**Components:**

- `src/pages/register.astro` - Registration page
- `src/components/RegisterForm.tsx` - Registration form component
- `src/pages/auth/callback.astro` - OAuth/Email confirmation callback handler

**Features:**

- Email confirmation required
- Password validation (minimum 8 characters)
- Automatic profile creation via database trigger
- Profile completeness check after registration

### 2. Email/Password Login

**Flow:**

1. User fills login form (`/login`)
2. `LoginForm` component calls `supabase.auth.signInWithPassword()`
3. Session is created and synced to server-side cookies via `/api/sync-session`
4. User is redirected to `/dashboard` or `returnUrl` if provided

**Components:**

- `src/pages/login.astro` - Login page
- `src/components/LoginForm.tsx` - Login form component
- `src/pages/api/sync-session.ts` - Session synchronization endpoint

**Features:**

- Email confirmation check
- Resend confirmation email option
- Return URL support with validation
- Session synchronization to server-side cookies

### 3. Google OAuth Login

**Flow:**

1. User clicks "Sign in with Google" button on `/login`
2. `LoginForm` component calls `supabase.auth.signInWithOAuth({ provider: 'google' })`
3. User is redirected to Google OAuth consent screen
4. After consent, Google redirects to `/auth/callback` with `code` query param
5. `callback.astro` exchanges code for session using `exchangeCodeForSession()`
6. Session is saved to cookies
7. Profile is checked for completeness
8. User is redirected to `/dashboard` or `/profile` if incomplete

**Components:**

- `src/pages/login.astro` - Login page with OAuth button
- `src/components/LoginForm.tsx` - OAuth login handler
- `src/pages/auth/callback.astro` - OAuth callback handler

**Features:**

- Google OAuth integration
- Automatic profile creation
- Profile completeness check

### 4. Logout

**Flow:**

1. User clicks logout button (e.g., in dashboard)
2. `LogoutButton` component calls `supabase.auth.signOut({ scope: "global" })` on client
3. Client clears localStorage items related to auth
4. Client redirects to `/api/logout` endpoint
5. Server-side `/api/logout` endpoint:
   - Attempts to sign out via Supabase (may fail if session already invalid)
   - Uses storage adapter to remove auth cookie
   - Manually deletes auth cookie with all possible parameter combinations
   - Deletes all common Supabase cookie patterns
   - Deletes code-verifier cookie
   - Redirects to `/login` with success message

**Components:**

- `src/components/LogoutButton.tsx` - Logout button component
- `src/pages/api/logout.ts` - Server-side logout endpoint (GET)

**Features:**

- Client-side localStorage clearing
- Server-side cookie clearing (multiple methods for reliability)
- Graceful error handling (continues even if signOut fails)
- Redirect to login with success message
- Prevents showing dashboard link after logout

**Security:**

- Clears all auth-related cookies
- Uses storage adapter for proper cookie deletion
- Multiple deletion attempts to ensure cookies are cleared
- Global sign out scope to clear all sessions

### 5. Password Reset (Forgot Password)

**Flow:**

1. User requests password reset on `/forgot-password`
2. `ForgotPasswordForm` component calls `supabase.auth.resetPasswordForEmail()`
3. Supabase sends email with reset link pointing to `/auth/reset-password`
4. User clicks link in email
5. Supabase Auth API verifies token and redirects to `/auth/reset-password` with `access_token` and `refresh_token` in hash fragment
6. `ResetPasswordForm` component detects hash fragment, extracts `access_token` and `refresh_token`
7. Component sets session using `supabase.auth.setSession()`
8. User enters new password
9. Component calls `supabase.auth.updateUser({ password })`
10. User is redirected to `/login` with success message

**Error Handling:**

- If token is expired/invalid, Supabase redirects with error in hash fragment
- `ResetPasswordForm` detects error and displays appropriate message
- User can request new reset link

**Components:**

- `src/pages/forgot-password.astro` - Forgot password page
- `src/components/ForgotPasswordForm.tsx` - Password reset request form
- `src/pages/auth/reset-password.astro` - Reset password page
- `src/components/ResetPasswordForm.tsx` - Password reset form component

**Features:**

- Hash fragment handling (client-side only)
- Session-based token verification (Supabase verifies token before redirect)
- Fallback to query params for direct links
- Error handling with user-friendly messages
- Automatic redirect to login after success

## Session Management

### Client-Side Session Storage

- Supabase client stores session in `localStorage` by default
- Session is synced to server-side cookies via `/api/sync-session` endpoint

### Server-Side Session Storage

- Session is stored in HTTP-only cookies
- Cookie name format: `sb-{projectRef}-auth-token` (determined by `getSupabaseAuthCookieKey()`)
- Middleware (`src/middleware.ts`) reads session from cookies on each request
- Middleware validates session by checking if user exists in Supabase
- Invalid sessions are automatically cleared from cookies
- Session is available in `Astro.locals.session`

### Session Synchronization

- After login/registration, client calls `/api/sync-session` to sync session to cookies
- This ensures middleware can read session on server-side

## Profile Management

### Profile Creation

- Profile is automatically created via database trigger when user signs up
- Profile table: `profiles`
- Required fields: `id` (UUID, references `auth.users`)

### Profile Completeness

- Function `isProfileComplete()` checks if profile has all required fields
- If incomplete, user is redirected to `/profile` page
- After completing profile, user is redirected to `/dashboard`

## Security Features

### URL Validation

- `returnUrl` parameters are validated to prevent open redirect attacks
- Only same-origin URLs are allowed

### Session Validation

- Middleware validates sessions by checking if user exists in Supabase
- Invalid sessions are automatically cleared from cookies
- Protected routes perform additional validation before rendering
- Components redirect to login if authentication fails (prevents showing error messages)

### Token Verification

- Password reset tokens are verified by Supabase before use
- Tokens expire after configured time (default: 1 hour)
- Tokens can only be used once

### Logout Security

- Multiple cookie deletion methods ensure complete cleanup
- Storage adapter used for proper cookie deletion
- All auth-related cookies are cleared (auth token, code verifier, common patterns)
- Global sign out scope clears all sessions

### Error Handling

- All authentication errors are caught and displayed to user
- Sensitive error details are not exposed in production
- User-friendly error messages in Polish
- Components redirect to login instead of showing authentication errors

## Routes

### Public Routes

- `/` - Landing page
- `/login` - Login page
- `/register` - Registration page
- `/forgot-password` - Password reset request page
- `/auth/reset-password` - Password reset page (requires valid token)
- `/auth/callback` - OAuth/Email confirmation callback

### Protected Routes

- `/dashboard` - Main dashboard (requires authentication)
  - Validates session has `access_token` and `user.id`
  - Additional validation: verifies user exists in Supabase
  - Redirects to login if session is invalid
  - Components (e.g., `ProfileStatusCard`) redirect to login if authentication fails
- `/profile` - User profile page (requires authentication)

### API Routes

- `/api/sync-session` - POST - Syncs client session to server cookies
- `/api/logout` - GET - Logs out user and clears session (server-side cookie clearing)
- `/api/verify-reset` - GET - Verifies password reset token (legacy, not used in current flow)

## Configuration

### Supabase Configuration

- File: `supabase/config.toml`
- Site URL: `http://localhost:3002` (development)
- Additional redirect URLs: `http://localhost:3002`, `http://127.0.0.1:3002`
- Email confirmation: Enabled
- Password reset: Enabled
- Google OAuth: Enabled

### Environment Variables

- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` - Google OAuth client ID
- `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` - Google OAuth client secret
