# Plans List View Implementation Plan

## Overview

The plans list view (`/plans`) is a **protected page** that displays all user's saved garden plans in a list format. Users can view, navigate to details, edit titles, and delete plans.

## Access Control

### Authentication Requirement

**Plans list is ONLY accessible to authenticated users.**

- **Unauthenticated users**: Automatically redirected to `/login` with `returnUrl=/plans`
- **Authenticated users**: Can access plans list regardless of profile completeness
- **Profile completeness**: Not required for viewing plans list

### Implementation

**File:** `src/pages/plans.astro`

```typescript
const session = Astro.locals.session;

// If user is not authenticated, redirect to login with returnUrl
if (!session || !session.user || !session.user.id || !session.access_token) {
  const returnUrl = `/plans${Astro.url.search}`;
  return Astro.redirect(`/login?returnUrl=${encodeURIComponent(returnUrl)}`, 302);
}
```

## Components

### 1. PlansList (React Island)

**Purpose:** Main component that displays list of user's plans

**Features:**

- Fetches plans from Supabase on mount using `PlanListItemDTO` type
- Displays plans in a responsive grid/list layout
- Shows plan title, creation date, and last update date
- Loading state with skeletons
- Error state with retry button
- Empty state with message and link to generator
- Click on plan card navigates to plan details (`/plans/[id]`)
- Responsive design (mobile-first)

**Access:** Available to all authenticated users

**Data Fetching:**

- Uses Supabase client to query `plans` table
- Filters by `user_id` from session
- Selects only: `id`, `title`, `created_at`, `updated_at` (PlanListItemDTO)
- Orders by `updated_at DESC` (most recent first)

### 2. PlanCard (Sub-component)

**Purpose:** Individual plan card component

**Features:**

- Displays plan title (truncated if too long)
- Shows formatted creation and update dates
- Click handler for navigation to details
- Hover effects and transitions
- Keyboard navigation support (Enter/Space)
- ARIA labels for accessibility

**Props:**

```typescript
interface PlanCardProps {
  plan: PlanListItemDTO;
  onNavigate: (planId: string) => void;
}
```

### 3. PlanActions (Sub-component, Future)

**Purpose:** Action buttons for each plan (edit title, delete)

**Features:**

- Edit button (opens inline edit or modal)
- Delete button (opens confirmation dialog)
- Only shown on hover/focus for cleaner UI
- Accessible keyboard navigation

**Note:** This component will be implemented in later steps (not in first 3 steps)

## User Flows

### Flow 1: Authenticated User Views Plans List

```
User → /plans
  ↓
Middleware checks session → Session exists
  ↓
PlansList component loads
  ├─ Fetches plans from Supabase
  ├─ Displays loading skeleton
  ├─ Shows plans in grid/list
  └─ User can click plan to view details
```

### Flow 2: Authenticated User with No Plans

```
User → /plans
  ↓
Middleware checks session → Session exists
  ↓
PlansList component loads
  ├─ Fetches plans from Supabase
  ├─ Returns empty array
  └─ Displays empty state with message and link to generator
```

### Flow 3: Unauthenticated User

```
User → /plans
  ↓
Middleware checks session → Session is null
  ↓
Redirect to /login?returnUrl=/plans
  ↓
User logs in
  ↓
Redirect back to /plans
```

## API Integration

### Supabase Query

**Endpoint:** Direct Supabase client query (no API route needed)

**Query:**

```typescript
const { data, error } = await supabase
  .from("plans")
  .select("id, title, created_at, updated_at")
  .eq("user_id", user.id)
  .order("updated_at", { ascending: false });
```

**Response Type:** `PlanListItemDTO[]`

**Error Handling:**

- Network errors: Show error message with retry button
- Authentication errors: Redirect to login
- Empty results: Show empty state

## State Management

### PlansList Component State

```typescript
const [plans, setPlans] = useState<PlanListItemDTO[]>([]);
const [isLoading, setIsLoading] = useState<boolean>(true);
const [error, setError] = useState<ErrorResponseDTO | null>(null);
```

### State Transitions

1. **Initial**: `isLoading = true`, `plans = []`, `error = null`
2. **Loading**: Show skeleton loaders
3. **Success**: `isLoading = false`, `plans = [...]`, `error = null`
4. **Error**: `isLoading = false`, `plans = []`, `error = {...}`
5. **Empty**: `isLoading = false`, `plans = []`, `error = null`

## Design Decisions

### Why Direct Supabase Query (Not API Route)?

**Decision:** Use Supabase client directly in React component.

**Reasoning:**

1. **Simplicity**: No need for intermediate API layer for simple CRUD
2. **Performance**: Direct database query is faster
3. **Type Safety**: Supabase client provides TypeScript types
4. **Consistency**: Matches pattern used in PlansSummary component

### Why PlanListItemDTO (Not Full Plan)?

**Decision:** Only fetch minimal fields needed for list view.

**Reasoning:**

1. **Performance**: Avoids loading large `user_input` and `ai_response` fields
2. **Network**: Reduces payload size significantly
3. **UX**: Faster page load times
4. **Scalability**: Better performance as number of plans grows

### Why Order by updated_at DESC?

**Decision:** Show most recently updated plans first.

**Reasoning:**

1. **User Expectation**: Most recent activity is most relevant
2. **UX**: Users likely want to see their latest plans first
3. **Consistency**: Matches common list view patterns

## Error Handling

### Missing Session

- Redirects to login with `returnUrl`
- User can return to plans list after login

### Network Errors

- Display error message in component
- Show retry button
- Use toast notification for user feedback

### Empty State

- Show friendly message
- Provide link to generator (`/generate`)
- Check if profile is complete before showing generator link

## Accessibility

### ARIA Labels

- Use `aria-label` for plan cards
- Use `aria-describedby` for dates
- Use `role="list"` and `role="listitem"` for semantic structure

### Keyboard Navigation

- All interactive elements keyboard accessible
- Enter/Space to activate plan card
- Focus indicators visible (WCAG AA compliant)

### Screen Reader Support

- Announce loading state
- Announce error state
- Announce empty state
- Announce plan count

## Responsive Design

### Mobile (< 640px)

- Single column layout
- Full-width cards
- Stacked date information

### Tablet (640px - 1024px)

- 2 column grid
- Medium-sized cards

### Desktop (> 1024px)

- 3 column grid
- Larger cards with more spacing

## Future Improvements

1. **Pagination**
   - Implement pagination for large plan lists
   - Use `PaginationMetadataDTO` from types

2. **Search/Filter**
   - Add search by title
   - Filter by date range
   - Sort options (date, title)

3. **Bulk Actions**
   - Select multiple plans
   - Bulk delete
   - Bulk export

4. **Plan Actions**
   - Inline title editing
   - Delete with confirmation
   - Copy plan link

5. **Performance**
   - Virtual scrolling for large lists
   - Infinite scroll
   - Optimistic updates

## Testing Scenarios

### Test 1: Unauthenticated Access

1. User not logged in
2. Navigate to `/plans`
3. **Expected**: Redirect to `/login?returnUrl=/plans`

### Test 2: Authenticated with Plans

1. User logged in with saved plans
2. Navigate to `/plans`
3. **Expected**: Plans list displays all user's plans

### Test 3: Authenticated with No Plans

1. User logged in with no saved plans
2. Navigate to `/plans`
3. **Expected**: Empty state message with link to generator

### Test 4: Network Error

1. User logged in
2. Simulate network error
3. Navigate to `/plans`
4. **Expected**: Error message with retry button

### Test 5: Plan Navigation

1. User logged in with plans
2. Click on plan card
3. **Expected**: Navigate to `/plans/[id]` (to be implemented later)
