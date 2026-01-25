# Dashboard View Implementation Plan

## Overview

The dashboard (`/dashboard`) is a **protected page** that serves as the central navigation point for authenticated users. It displays user profile status, quick action links, and optional plans summary.

## Access Control

### Authentication Requirement

**Dashboard is ONLY accessible to authenticated users.**

- **Unauthenticated users**: Automatically redirected to `/login` with `returnUrl=/dashboard`
- **Authenticated users**: Can access dashboard regardless of profile completeness
- **Profile completeness**: Checked and displayed, but does NOT block access to dashboard

### Implementation

**File:** `src/pages/dashboard.astro`

```typescript
const session = Astro.locals.session;

// If user is not authenticated, redirect to login with returnUrl
if (session === null) {
  const returnUrl = `/dashboard${Astro.url.search}`;
  return Astro.redirect(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, 302);
}
```

**Key Points:**

- Session is checked via middleware (`Astro.locals.session`)
- If `session === null`, user is redirected to login
- `returnUrl` is preserved so user can return to dashboard after login
- No profile completeness check - dashboard is accessible even with incomplete profile

## Components

### 1. ProfileStatusCard

**Purpose:** Displays user profile status and completeness

**Features:**

- Fetches user profile from Supabase on mount
- Checks profile completeness using `isProfileComplete()`
- Displays status with visual indicators (icons, colors)
- Shows completion percentage and progress bar
- Alert with link to profile if incomplete
- Handles loading, error, and success states

**Access:** Available to all authenticated users (even with incomplete profile)

### 2. QuickActions

**Purpose:** Displays quick action links to main app features

**Features:**

- Quick action cards for:
  - Generator aranżacji (`/generate`)
  - Style / aranżacje ogrodu (`/plans`)
  - Specyfika ogrodu (`/profile`)
- Validates profile completeness before navigation
- **Disables generator if profile incomplete** (but still shows the card)
- Responsive grid layout
- Keyboard navigation support

**Access:** Available to all authenticated users

**Profile Validation:**

- Generator requires complete profile (disabled if incomplete)
- Plans and Profile links are always available

### 3. PlansSummary

**Purpose:** Displays summary of user's plans (optional, disabled by default)

**Features:**

- Fetches plan count from Supabase
- Displays formatted count with Polish grammar
- Link to view all plans
- Handles loading, error, and empty states
- Can be enabled via `enabled` prop (currently `enabled={false}`)

**Access:** Available to all authenticated users

## User Flows

### Flow 1: Authenticated User with Complete Profile

```
User → /dashboard
  ↓
Middleware checks session → Session exists
  ↓
Dashboard renders
  ├─ ProfileStatusCard: Shows "Profile complete"
  ├─ QuickActions: All actions enabled
  └─ PlansSummary: Shows plan count (if enabled)
```

### Flow 2: Authenticated User with Incomplete Profile

```
User → /dashboard
  ↓
Middleware checks session → Session exists
  ↓
Dashboard renders
  ├─ ProfileStatusCard: Shows "Profile incomplete" with alert
  ├─ QuickActions: Generator disabled, others enabled
  └─ PlansSummary: Shows plan count (if enabled)
```

### Flow 3: Unauthenticated User

```
User → /dashboard
  ↓
Middleware checks session → Session is null
  ↓
Redirect to /login?returnUrl=/dashboard
  ↓
User logs in
  ↓
Redirect back to /dashboard
```

## Security Considerations

### 1. Authentication Check

- **Server-side check** in `dashboard.astro` before rendering
- Uses `Astro.locals.session` from middleware
- Cannot be bypassed by client-side manipulation

### 2. Session Validation

- Middleware validates session on every request
- Invalid/expired sessions are cleared
- User is redirected to login if session is invalid

### 3. Profile Data

- Profile data is fetched client-side in React components
- Components handle missing/incomplete profiles gracefully
- No sensitive data exposed to unauthenticated users

## Error Handling

### Missing Session

- Redirects to login with `returnUrl`
- User can return to dashboard after login

### Profile Fetch Errors

- Components handle errors gracefully
- Display appropriate error messages
- Do not block dashboard access

### Network Errors

- Components show loading states
- Retry mechanisms in place
- Fallback UI for errors

## Design Decisions

### Why Dashboard is Accessible with Incomplete Profile?

**Decision:** Dashboard is accessible even if profile is incomplete.

**Reasoning:**

1. **Better UX**: Users can see their status and navigate to complete profile
2. **Clear Status**: ProfileStatusCard shows what's missing
3. **Easy Access**: QuickActions provides direct link to profile
4. **No Blocking**: Users aren't forced to complete profile immediately

**Alternative Considered:**

- Redirect to `/profile` if incomplete
- **Rejected**: Too restrictive, users should see their dashboard status

### Why Generator is Disabled (Not Hidden) for Incomplete Profile?

**Decision:** Generator card is shown but disabled if profile is incomplete.

**Reasoning:**

1. **Visibility**: Users see what they can do after completing profile
2. **Motivation**: Encourages profile completion
3. **Clarity**: Clear indication of why it's disabled
4. **Accessibility**: Screen readers can announce disabled state

**Alternative Considered:**

- Hide generator card completely
- **Rejected**: Less informative, users might not know feature exists

## Testing Scenarios

### Test 1: Unauthenticated Access

1. User not logged in
2. Navigate to `/dashboard`
3. **Expected**: Redirect to `/login?returnUrl=/dashboard`

### Test 2: Authenticated with Complete Profile

1. User logged in with complete profile
2. Navigate to `/dashboard`
3. **Expected**: Dashboard renders, all actions enabled

### Test 3: Authenticated with Incomplete Profile

1. User logged in with incomplete profile
2. Navigate to `/dashboard`
3. **Expected**: Dashboard renders, generator disabled, profile alert shown

### Test 4: Session Expiry

1. User logged in
2. Session expires
3. Navigate to `/dashboard`
4. **Expected**: Redirect to login (middleware clears invalid session)

## Future Improvements

1. **Profile Completion Modal**
   - Show modal on first visit if profile incomplete
   - Option to complete now or later

2. **Dashboard Customization**
   - Allow users to customize dashboard layout
   - Show/hide components based on preferences

3. **Analytics**
   - Track dashboard visits
   - Monitor profile completion rates
   - Analyze feature usage

4. **Onboarding Flow**
   - Guided tour for new users
   - Step-by-step profile completion
   - Feature introductions
