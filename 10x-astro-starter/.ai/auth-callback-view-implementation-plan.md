# Auth Callback View Implementation Plan

## Overview

This document describes the implementation of authentication callback views, password reset flow, and logout handling.

## Current Implementation

### 1. OAuth/Email Confirmation Callback (`/auth/callback`)

**File:** `src/pages/auth/callback.astro`

**Purpose:**

- Handles OAuth callbacks from Google
- Handles email confirmation callbacks from registration
- Exchanges authorization code for session token
- Checks profile completeness
- Redirects to appropriate destination

**Flow:**

1. Receives `code` query parameter from Supabase redirect
2. Exchanges code for session using `exchangeCodeForSession()`
3. Saves session to HTTP-only cookies
4. Fetches user profile from database
5. Checks profile completeness using `isProfileComplete()`
6. Redirects to `/dashboard` or `/profile` based on completeness

**Key Features:**

- Server-side session management
- Profile completeness validation
- Secure cookie storage
- Error handling with redirects to login

### 2. Logout Flow

**File:** `src/pages/api/logout.ts` + `src/components/LogoutButton.tsx`

**Purpose:**

- Handles user logout on both client and server side
- Clears all authentication data (localStorage and cookies)
- Ensures complete session cleanup
- Redirects to login page

**Flow:**

1. User clicks logout button (e.g., in dashboard)
2. `LogoutButton` component:
   - Calls `supabase.auth.signOut({ scope: "global" })` on client
   - Clears all localStorage items containing "supabase" or "auth"
   - Redirects to `/api/logout` endpoint
3. Server-side `/api/logout` endpoint:
   - Attempts to sign out via Supabase (may fail if session already invalid - handled gracefully)
   - Uses storage adapter's `removeItem()` to delete auth cookie
   - Manually deletes auth cookie with all possible parameter combinations
   - Deletes all common Supabase cookie patterns (`sb-access-token`, `sb-refresh-token`, `sb-auth-token`)
   - Deletes code-verifier cookie
   - Redirects to `/login?message=logged_out&force_logout=true&force_register=true`

**Key Features:**

- Client-side localStorage clearing
- Server-side cookie clearing (multiple methods for reliability)
- Graceful error handling (continues even if signOut fails)
- Multiple cookie deletion attempts to ensure cleanup
- Redirect to login with success message

**Security Considerations:**

- Global sign out scope clears all sessions
- Multiple deletion methods ensure cookies are cleared even if one method fails
- Storage adapter used for proper cookie deletion with same parameters as creation
- All auth-related cookies cleared to prevent session persistence

**Error Handling:**

- If `signOut()` fails (e.g., session already invalid), continues with manual cookie deletion
- All errors are logged in development mode
- Always redirects to login page, even on error

### 3. Password Reset Flow

#### Step 1: Request Password Reset

**File:** `src/pages/forgot-password.astro` + `src/components/ForgotPasswordForm.tsx`

**Flow:**

1. User enters email address
2. `ForgotPasswordForm` calls `supabase.auth.resetPasswordForEmail(email, { redirectTo: '/auth/reset-password' })`
3. Supabase sends email with reset link

#### Step 2: Handle Reset Link

**File:** `src/pages/auth/reset-password.astro` + `src/components/ResetPasswordForm.tsx`

**Current Implementation:**

- Supabase redirects directly to `/auth/reset-password` with hash fragment
- Hash fragment contains `access_token`, `refresh_token`, and `type=recovery` (if token valid)
- Hash fragment contains `error` and `error_code` (if token invalid/expired)

**Component Logic (`ResetPasswordForm.tsx`):**

```typescript
// Priority order:
1. Check hash fragment for access_token (Supabase verified token)
   ├─ If found: Set session, use token="session"
   └─ If error: Display error message

2. Check if user has existing session
   ├─ If found: Use token="session"
   └─ Continue to form

3. Check query params for token (fallback for direct links)
   ├─ If found: Verify token using verifyOtp()
   └─ Continue to form
```

**Key Implementation Details:**

1. **Hash Fragment Handling (Client-Side Only)**
   - Hash fragments are only available in browser JavaScript
   - `ResetPasswordForm` uses `useEffect` to read `window.location.hash`
   - Extracts `access_token` and `refresh_token` from hash
   - Sets session using `supabase.auth.setSession()`
   - Cleans hash from URL after processing

2. **Session-Based Token Verification**
   - When Supabase redirects with `access_token` in hash, token is already verified
   - Component sets session and uses `token="session"` as marker
   - Form submission skips token verification if `token === "session"`

3. **Error Handling**
   - Errors in hash fragment are detected and displayed
   - User-friendly Polish error messages
   - Users can request new reset link

4. **Password Update**
   - After successful token verification (or session exists), user can update password
   - Uses `supabase.auth.updateUser({ password })`
   - Redirects to `/login` with success message

### 4. Session Validation and Protection

**File:** `src/middleware.ts` + `src/pages/dashboard.astro` + `src/components/ProfileStatusCard.tsx`

**Purpose:**

- Validate sessions at multiple levels
- Prevent showing error messages to unauthenticated users
- Automatically clear invalid sessions
- Redirect to login when authentication fails

**Middleware Validation (`src/middleware.ts`):**

1. Reads session from cookies
2. If session error (refresh_token_not_found, Invalid Refresh Token, Auth session missing):
   - Clears invalid session from cookies
   - Sets session to null
3. If session exists:
   - Validates by calling `supabase.auth.getUser()`
   - If user doesn't exist or ID doesn't match: clears session
   - If validation fails: clears session
4. Makes validated session available in `Astro.locals.session`

**Protected Route Validation (`src/pages/dashboard.astro`):**

1. Checks if session has `access_token` and `user.id`
2. Additional validation: verifies user exists in Supabase
3. If validation fails: redirects to login with returnUrl
4. Only renders page if all validations pass

**Component-Level Validation (`src/components/ProfileStatusCard.tsx`):**

1. Checks if session exists on mount
2. If no session: redirects to login immediately
3. When loading profile, if `getUser()` returns no user:
   - Redirects to login instead of showing error
   - Prevents "User not authenticated" error messages

**Key Features:**

- Multi-layer validation (middleware, route, component)
- Automatic cleanup of invalid sessions
- Redirects instead of error messages for better UX
- Prevents dashboard link from showing after logout

## Architecture Decisions

### Why Direct Redirect to `/auth/reset-password`?

**Previous Approach (Not Used):**

- Redirect to `/api/verify-reset` endpoint
- Server-side hash fragment handling (impossible - hash not sent to server)
- Multiple redirects

**Current Approach:**

- Direct redirect to `/auth/reset-password`
- Client-side hash fragment handling
- Single redirect, better UX

**Reason:**

- Hash fragments (`#access_token=xxx`) are **never sent to the server** in HTTP requests
- They are only available in browser JavaScript via `window.location.hash`
- Therefore, hash fragment handling must be done client-side

### Session vs Token Verification

**Two Methods:**

1. **Session-Based (Preferred)**
   - Supabase verifies token and provides `access_token` in hash
   - Component sets session immediately
   - No additional token verification needed
   - Faster, more secure

2. **Token-Based (Fallback)**
   - Direct link with token in query params
   - Component verifies token using `verifyOtp()`
   - Then updates password
   - Used for edge cases

## Error Scenarios

### 1. Logout with Invalid Session

- User already logged out or session expired
- `signOut()` may fail with "Auth session missing"
- Endpoint continues with manual cookie deletion
- Always redirects to login page
- No error shown to user (graceful degradation)

### 2. Dashboard Access After Logout

- User tries to access `/dashboard` after logout
- Middleware detects invalid session and clears it
- Dashboard page validates session and redirects to login
- Components (e.g., ProfileStatusCard) redirect if session missing
- No error messages shown, smooth redirect to login

### 3. Invalid Session in Middleware

- Cookie exists but session is invalid (expired, user deleted, etc.)
- Middleware calls `getUser()` to validate
- If validation fails: session cleared, set to null
- Protected routes redirect to login
- Prevents showing content to unauthenticated users

### 4. Token Expired

### 1. Token Expired

- Supabase redirects with `#error=access_denied&error_code=otp_expired`
- Component detects error and displays: "Link wygasł. Poproś o nowy link resetu hasła."

### 6. Token Already Used

- Supabase returns error during verification
- Component displays: "Link został już użyty. Poproś o nowy link resetu hasła."

### 3. Invalid Token

- Supabase redirects with error in hash
- Component displays: "Link resetu hasła jest nieprawidłowy. Poproś o nowy link resetu hasła."

### 8. Missing Token

- No token in hash or query params
- Component displays: "Brak tokenu resetu hasła. Użyj linku z emaila."

## Security Considerations

1. **Hash Fragment Security**
   - Hash fragments are not sent to server (by design)
   - Tokens in hash are processed client-side only
   - Session is set immediately to prevent token reuse

2. **Token Expiration**
   - Tokens expire after configured time (default: 1 hour)
   - Expired tokens cannot be used

3. **One-Time Use**
   - Tokens should only be used once
   - Session is set immediately to prevent multiple uses

4. **Session Validation**
   - Multi-layer validation prevents unauthorized access
   - Invalid sessions are automatically cleared
   - Components redirect instead of showing errors (prevents information leakage)

5. **Logout Security**
   - Multiple cookie deletion methods ensure complete cleanup
   - Global sign out scope clears all sessions
   - All auth-related cookies cleared (prevents session persistence)

6. **Error Messages**
   - Generic error messages prevent information leakage
   - Specific error codes are mapped to user-friendly messages
   - Authentication errors result in redirects, not error displays

## Testing Scenarios

### Happy Path

1. User requests password reset
2. Receives email with link
3. Clicks link (token valid)
4. Redirected to `/auth/reset-password#access_token=xxx&refresh_token=xxx&type=recovery`
5. Component sets session
6. User enters new password
7. Password updated successfully
8. Redirected to `/login`

### Error Path - Dashboard Access After Logout

1. User logs out successfully
2. User tries to access `/dashboard` directly
3. Middleware detects invalid session and clears it
4. Dashboard page validates and redirects to login
5. ProfileStatusCard redirects if session missing
6. No error messages shown

### Error Path - Expired Token

1. User requests password reset
2. Receives email with link
3. Waits too long (token expires)
4. Clicks link
5. Redirected to `/auth/reset-password#error=access_denied&error_code=otp_expired`
6. Component displays error message
7. User can request new link

### Error Path - Invalid Token

1. User requests password reset
2. Receives email with link
3. Token is invalid (tampered or expired)
4. Redirected with error in hash
5. Component displays error message
6. User can request new link

## Future Improvements

1. **Rate Limiting**
   - Add rate limiting for password reset requests
   - Prevent abuse

2. **Token Refresh**
   - Handle token refresh if user takes too long
   - Extend token expiration

3. **Email Templates**
   - Customize email templates
   - Better branding

4. **Analytics**
   - Track password reset success/failure rates
   - Monitor for abuse
