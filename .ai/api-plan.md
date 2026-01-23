# GardenPlanner AI - REST API Plan

## Overview

This API plan defines the RESTful endpoints for the GardenPlanner AI application. The API combines Supabase's built-in REST API (via client SDK) for data operations with custom Astro API routes for AI integration and business logic.

**Architecture:**
- **Supabase REST API**: CRUD operations on `profiles` and `plans` tables via `@supabase/supabase-js` client
- **Custom API Routes**: AI generation, business logic validation
- **Authentication**: Session-based via Supabase Auth (Google OAuth)
- **Authorization**: Row Level Security (RLS) enforced at database level

---

## 1. Resources

### 1.1 Profile Resource
**Database Table:** `public.profiles`  
**Description:** User's gardening preferences (1:1 with auth.users)  
**Access:** User can only access their own profile (enforced by RLS)

### 1.2 Plan Resource
**Database Table:** `public.plans`  
**Description:** AI-generated garden planting plans (N:1 with profiles)  
**Access:** User can only access their own plans (enforced by RLS)

---

## 2. Authentication Endpoints

### 2.1 Login with Google OAuth

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** Supabase client method  
**Description:** Initiates Google OAuth flow

**Implementation:**
```typescript
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/dashboard`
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

### 2.2 Logout

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** Supabase client method  
**Description:** Signs out the current user

**Implementation:**
```typescript
const { error } = await supabase.auth.signOut()
```

**Success Response:**
- Status: `204 No Content`
- Clears session cookies

**Error Responses:**
- `500 Internal Server Error` - Logout failed

---

### 2.3 Get Current Session

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** Supabase client method  
**Description:** Retrieves current user session

**Implementation:**
```typescript
const { data: { session }, error } = await supabase.auth.getSession()
```

**Success Response:**
```json
{
  "access_token": "eyJ...",
  "refresh_token": "...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "user_metadata": {
      "full_name": "John Doe",
      "avatar_url": "https://..."
    }
  }
}
```

**Error Responses:**
- `401 Unauthorized` - No active session

---

## 3. Profile Endpoints

### 3.1 Get User Profile

**Method:** `GET`  
**Path:** Via Supabase client  
**Description:** Retrieves the authenticated user's profile

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single()
```

**Authorization:** RLS policy enforces `auth.uid() = id`

**Success Response (200 OK):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "climate_zone": "6b",
  "sunlight": "partial_shade",
  "soil_type": "loam",
  "garden_size": "medium",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

**Validation:**
- All preference fields are nullable (optional)
- Profile must exist for authenticated user

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `404 Not Found` - Profile not found (should not happen due to trigger)
- `500 Internal Server Error` - Database error

---

### 3.2 Update User Profile

**Method:** `PATCH`  
**Path:** Via Supabase client  
**Description:** Updates user's gardening preferences

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('profiles')
  .update({
    climate_zone,
    sunlight,
    soil_type,
    garden_size
  })
  .eq('id', userId)
  .select()
```

**Authorization:** RLS policy enforces `auth.uid() = id`

**Request Body:**
```json
{
  "climate_zone": "6b",
  "sunlight": "full_sun",
  "soil_type": "loam",
  "garden_size": "large"
}
```

**Validation Rules:**
- `climate_zone`: Must be one of: `'5a'`, `'5b'`, `'6a'`, `'6b'`, `'7a'`, `'7b'` (optional)
- `sunlight`: Must be one of: `'full_sun'`, `'partial_shade'`, `'full_shade'` (optional)
- `soil_type`: Must be one of: `'clay'`, `'sandy'`, `'loam'`, `'universal'` (optional)
- `garden_size`: Must be one of: `'small'`, `'medium'`, `'large'` (optional)
- All fields are optional in update request
- CHECK constraints enforced at database level

**Success Response (200 OK):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "climate_zone": "6b",
  "sunlight": "full_sun",
  "soil_type": "loam",
  "garden_size": "large",
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-16T14:20:00Z"
}
```

**Error Responses:**
- `400 Bad Request` - Invalid enum value (CHECK constraint violation)
  ```json
  {
    "error": "Invalid value for climate_zone. Must be one of: 5a, 5b, 6a, 6b, 7a, 7b"
  }
  ```
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Attempting to update another user's profile
- `500 Internal Server Error` - Database error

---

### 3.3 Check Profile Completeness

**Method:** `GET`  
**Path:** Via custom query or client-side check  
**Description:** Checks if all required profile fields are filled

**Implementation (Client-side):**
```typescript
const isProfileComplete = (profile: Profile): boolean => {
  return !!(
    profile.climate_zone &&
    profile.sunlight &&
    profile.soil_type &&
    profile.garden_size
  )
}
```

**Or via Supabase RPC (Optional):**
```typescript
const { data, error } = await supabase.rpc('is_profile_complete', {
  user_id: userId
})
```

**Success Response:**
```json
{
  "is_complete": true,
  "missing_fields": []
}
```

Or if incomplete:
```json
{
  "is_complete": false,
  "missing_fields": ["climate_zone", "sunlight"]
}
```

---

## 4. Plan Generation Endpoints

### 4.1 Generate Garden Plan (AI)

**Method:** `POST`  
**Path:** `/api/generate`  
**Description:** Generates a personalized garden plan using Gemini AI

**Authorization:** Requires authenticated session

**Request Body:**
```json
{
  "user_input": "Chcę kolorowy ogród z bylinami, który będzie kwitł od wiosny do jesieni. Lubię lawende i róże."
}
```

**Validation Rules:**
- `user_input`: Required, string, min length 20 characters, max length 5000 characters
- `user_input`: Must not be empty after trimming whitespace
- Profile must be complete (all 4 preference fields filled)

**Business Logic:**
1. Validate user is authenticated
2. Fetch user's profile from database
3. Verify profile is complete (all 4 fields non-null)
4. Validate `user_input` length (20-5000 chars)
5. Build prompt with profile preferences + user input
6. Call Gemini 2.5 Flash API
7. Parse AI response to extract title and plan content
8. Validate title length (3-100 chars)
9. Validate response length (max 50000 chars)
10. Return structured response

**Implementation:**
```typescript
// src/pages/api/generate.ts
import type { APIRoute } from 'astro'
import { generateGardenPlan } from '@/lib/gemini'

export const POST: APIRoute = async ({ request, locals }) => {
  // 1. Check authentication
  const session = locals.session
  if (!session) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  // 2. Parse request body
  const { user_input } = await request.json()

  // 3. Validate user_input
  if (!user_input || user_input.trim().length < 20) {
    return new Response(
      JSON.stringify({ 
        error: 'user_input must be at least 20 characters' 
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  if (user_input.length > 5000) {
    return new Response(
      JSON.stringify({ 
        error: 'user_input must not exceed 5000 characters' 
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 4. Fetch user profile
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .single()

  if (profileError || !profile) {
    return new Response(
      JSON.stringify({ error: 'Profile not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 5. Check profile completeness
  const isComplete = !!(
    profile.climate_zone &&
    profile.sunlight &&
    profile.soil_type &&
    profile.garden_size
  )

  if (!isComplete) {
    return new Response(
      JSON.stringify({ 
        error: 'Please complete your profile before generating plans',
        missing_fields: [
          !profile.climate_zone && 'climate_zone',
          !profile.sunlight && 'sunlight',
          !profile.soil_type && 'soil_type',
          !profile.garden_size && 'garden_size'
        ].filter(Boolean)
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 6. Generate plan with AI
  try {
    const result = await generateGardenPlan(profile, user_input)
    
    // 7. Validate response
    if (result.title.length < 3 || result.title.length > 100) {
      throw new Error('Invalid title length from AI')
    }
    
    if (result.plan.length > 50000) {
      throw new Error('AI response too long')
    }

    return new Response(
      JSON.stringify(result),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('AI generation error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate plan. Please try again.' 
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}
```

**Success Response (200 OK):**
```json
{
  "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
  "plan": "## Rośliny\n\n### 1. Lawenda wąskolistna (Lavandula angustifolia)\n..."
}
```

**Error Responses:**
- `400 Bad Request` - Validation errors
  ```json
  {
    "error": "user_input must be at least 20 characters"
  }
  ```
  ```json
  {
    "error": "Please complete your profile before generating plans",
    "missing_fields": ["climate_zone", "sunlight"]
  }
  ```
- `401 Unauthorized` - User not authenticated
  ```json
  {
    "error": "Unauthorized"
  }
  ```
- `404 Not Found` - Profile not found
  ```json
  {
    "error": "Profile not found"
  }
  ```
- `429 Too Many Requests` - Rate limit exceeded (Gemini API limit)
  ```json
  {
    "error": "Rate limit exceeded. Please try again in a few minutes."
  }
  ```
- `500 Internal Server Error` - AI generation failed
  ```json
  {
    "error": "Failed to generate plan. Please try again."
  }
  ```
- `504 Gateway Timeout` - AI request timeout (>30s)
  ```json
  {
    "error": "Request timeout. Please try again with a shorter description."
  }
  ```

---

## 5. Plan Management Endpoints

### 5.1 Create Plan (Save Generated Plan)

**Method:** `POST`  
**Path:** Via Supabase client  
**Description:** Saves an AI-generated plan to the database

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .insert({
    user_id: userId,
    title: title,
    user_input: userInput,
    ai_response: aiResponse
  })
  .select()
```

**Authorization:** RLS policy enforces `auth.uid() = user_id`

**Request Body:**
```json
{
  "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
  "user_input": "Chcę kolorowy ogród z bylinami...",
  "ai_response": "## Rośliny\n\n### 1. Lawenda..."
}
```

**Validation Rules:**
- `title`: Required, string, min 3 chars, max 100 chars (CHECK constraint)
- `user_input`: Required, non-empty after trim (CHECK constraint), 20-5000 chars (app-level)
- `ai_response`: Required, max 50000 chars (app-level)
- `user_id`: Automatically set from authenticated session

**Success Response (201 Created):**
```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
  "user_input": "Chcę kolorowy ogród z bylinami...",
  "ai_response": "## Rośliny\n\n### 1. Lawenda...",
  "created_at": "2024-01-16T15:30:00Z",
  "updated_at": "2024-01-16T15:30:00Z"
}
```

**Error Responses:**
- `400 Bad Request` - Validation error
  ```json
  {
    "error": "Title must be between 3 and 100 characters",
    "code": "23514"
  }
  ```
  ```json
  {
    "error": "user_input cannot be empty"
  }
  ```
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Attempting to create plan for another user
- `500 Internal Server Error` - Database error

---

### 5.2 List User Plans

**Method:** `GET`  
**Path:** Via Supabase client  
**Description:** Retrieves all plans for the authenticated user, sorted by creation date (newest first)

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .select('id, title, created_at, updated_at')
  .eq('user_id', userId)
  .order('created_at', { ascending: false })
```

**Authorization:** RLS policy enforces `auth.uid() = user_id`

**Query Parameters:**
- `limit` (optional): Number of plans to return (default: all, can add pagination)
- `offset` (optional): Number of plans to skip (for pagination)

**Example with pagination:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .select('id, title, created_at, updated_at')
  .eq('user_id', userId)
  .order('created_at', { ascending: false })
  .range(offset, offset + limit - 1)
```

**Success Response (200 OK):**
```json
[
  {
    "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
    "created_at": "2024-01-16T15:30:00Z",
    "updated_at": "2024-01-16T15:30:00Z"
  },
  {
    "id": "8d7f5680-8536-51ef-b158-f18gd2g01bf8",
    "title": "Ogród Cienisty z Paprociami",
    "created_at": "2024-01-15T10:15:00Z",
    "updated_at": "2024-01-15T10:15:00Z"
  }
]
```

**Empty State (200 OK):**
```json
[]
```

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `500 Internal Server Error` - Database error

---

### 5.3 Get Plan Details

**Method:** `GET`  
**Path:** Via Supabase client  
**Description:** Retrieves full details of a specific plan

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .select('*')
  .eq('id', planId)
  .eq('user_id', userId)
  .single()
```

**Authorization:** RLS policy enforces `auth.uid() = user_id`

**Path Parameters:**
- `planId` (UUID): The plan's unique identifier

**Success Response (200 OK):**
```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
  "user_input": "Chcę kolorowy ogród z bylinami, który będzie kwitł od wiosny do jesieni...",
  "ai_response": "## Rośliny\n\n### 1. Lawenda wąskolistna (Lavandula angustifolia)\nLawenda to klasyk...",
  "created_at": "2024-01-16T15:30:00Z",
  "updated_at": "2024-01-16T15:30:00Z"
}
```

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks query)
- `404 Not Found` - Plan with given ID not found
  ```json
  {
    "error": "Plan not found"
  }
  ```
- `500 Internal Server Error` - Database error

---

### 5.4 Update Plan Title

**Method:** `PATCH`  
**Path:** Via Supabase client  
**Description:** Updates the title of an existing plan

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .update({ title: newTitle })
  .eq('id', planId)
  .eq('user_id', userId)
  .select()
```

**Authorization:** RLS policy enforces `auth.uid() = user_id`

**Path Parameters:**
- `planId` (UUID): The plan's unique identifier

**Request Body:**
```json
{
  "title": "Mój Wymarzony Ogród Bylinowy"
}
```

**Validation Rules:**
- `title`: Required, string, min 3 chars, max 100 chars (CHECK constraint)
- Cannot update `user_input`, `ai_response`, or other fields (MVP restriction)

**Success Response (200 OK):**
```json
{
  "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "user_id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Mój Wymarzony Ogród Bylinowy",
  "user_input": "Chcę kolorowy ogród z bylinami...",
  "ai_response": "## Rośliny\n\n### 1. Lawenda...",
  "created_at": "2024-01-16T15:30:00Z",
  "updated_at": "2024-01-16T16:45:00Z"
}
```

**Error Responses:**
- `400 Bad Request` - Validation error
  ```json
  {
    "error": "Title must be between 3 and 100 characters",
    "code": "23514"
  }
  ```
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks update)
- `404 Not Found` - Plan with given ID not found
- `500 Internal Server Error` - Database error

---

### 5.5 Delete Plan

**Method:** `DELETE`  
**Path:** Via Supabase client  
**Description:** Permanently deletes a plan

**Implementation:**
```typescript
const { error } = await supabase
  .from('plans')
  .delete()
  .eq('id', planId)
  .eq('user_id', userId)
```

**Authorization:** RLS policy enforces `auth.uid() = user_id`

**Path Parameters:**
- `planId` (UUID): The plan's unique identifier

**Success Response (204 No Content):**
- No response body
- Plan permanently deleted from database

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks delete)
- `404 Not Found` - Plan with given ID not found
  ```json
  {
    "error": "Plan not found or already deleted"
  }
  ```
- `500 Internal Server Error` - Database error

---

## 6. Error Response Format

All error responses follow a consistent JSON structure:

```json
{
  "error": "Human-readable error message",
  "code": "ERROR_CODE",
  "details": {
    "field": "additional context"
  }
}
```

**Common Error Codes:**
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (not authenticated)
- `403` - Forbidden (authenticated but not authorized)
- `404` - Not Found (resource doesn't exist)
- `429` - Too Many Requests (rate limit exceeded)
- `500` - Internal Server Error (server-side error)
- `504` - Gateway Timeout (request timeout)

---

## 7. Authentication & Authorization

### 7.1 Session-Based Authentication

**Mechanism:** Supabase Auth with JWT tokens stored in HTTP-only cookies

**Flow:**
1. User clicks "Login with Google"
2. Redirected to Google OAuth consent screen
3. Google redirects back with authorization code
4. Supabase exchanges code for JWT tokens
5. Tokens stored in HTTP-only cookies
6. All subsequent requests include session cookie

**Session Validation:**
```typescript
// In Astro middleware
export const onRequest = async ({ locals, request, cookies }, next) => {
  const supabase = createSupabaseServerClient(cookies)
  
  const { data: { session }, error } = await supabase.auth.getSession()
  
  locals.session = session
  locals.supabase = supabase
  
  return next()
}
```

### 7.2 Row Level Security (RLS)

All data access is enforced at the database level through RLS policies.

**Profile Policies:**
- SELECT: `auth.uid() = id`
- UPDATE: `auth.uid() = id`
- INSERT: `auth.uid() = id`

**Plan Policies:**
- SELECT: `auth.uid() = user_id`
- INSERT: `auth.uid() = user_id`
- UPDATE: `auth.uid() = user_id`
- DELETE: `auth.uid() = user_id`

**Enforcement:**
- RLS is always enforced, even for service role (except in triggers)
- Client SDK automatically includes user JWT in requests
- Database validates JWT and applies RLS policies
- No application-level authorization checks needed

---

## 8. Rate Limiting

### 8.1 Gemini API Limits

**Free Tier Constraints:**
- 1000 requests per day
- 15 requests per minute
- 250,000 tokens per minute

**Mitigation Strategy:**
1. **Per-User Rate Limiting:**
   - Max 10 plan generations per user per day (MVP)
   - Tracked in application layer or Redis cache
   
2. **Request Timeout:**
   - 30-second timeout on Gemini API calls
   - Return `504 Gateway Timeout` if exceeded

3. **Graceful Degradation:**
   - Queue requests if RPM limit approached
   - Return `429 Too Many Requests` with retry-after header

**Implementation (Optional for MVP):**
```typescript
// Simple in-memory rate limiter
const userGenerationCounts = new Map<string, number>()

export const checkRateLimit = (userId: string): boolean => {
  const count = userGenerationCounts.get(userId) || 0
  if (count >= 10) {
    return false
  }
  userGenerationCounts.set(userId, count + 1)
  return true
}

// Reset daily at midnight
setInterval(() => {
  userGenerationCounts.clear()
}, 24 * 60 * 60 * 1000)
```

---

## 9. Validation Summary

### 9.1 Profile Validation

| Field | Database | Application |
|-------|----------|-------------|
| `climate_zone` | CHECK constraint (enum) | Optional, validated by DB |
| `sunlight` | CHECK constraint (enum) | Optional, validated by DB |
| `soil_type` | CHECK constraint (enum) | Optional, validated by DB |
| `garden_size` | CHECK constraint (enum) | Optional, validated by DB |

### 9.2 Plan Validation

| Field | Database | Application |
|-------|----------|-------------|
| `title` | CHECK: length(title) >= 3 AND <= 100 | Validated by DB |
| `user_input` | CHECK: trim(user_input) != '' | Min 20, max 5000 chars |
| `ai_response` | NOT NULL | Max 50000 chars |

### 9.3 Business Logic Validation

**Before AI Generation:**
1. User must be authenticated
2. User profile must exist
3. All 4 profile fields must be non-null
4. `user_input` must be 20-5000 characters
5. Rate limit check (optional in MVP)

**After AI Generation:**
1. Title must be 3-100 characters
2. Response must not exceed 50000 characters
3. Response must be parseable (title + plan content)

---

## 10. API Usage Examples

### 10.1 Complete User Flow

```typescript
// 1. Login with Google
const { data } = await supabase.auth.signInWithOAuth({
  provider: 'google'
})

// 2. Get current session
const { data: { session } } = await supabase.auth.getSession()

// 3. Get user profile
const { data: profile } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', session.user.id)
  .single()

// 4. Update profile (if incomplete)
if (!profile.climate_zone) {
  await supabase
    .from('profiles')
    .update({
      climate_zone: '6b',
      sunlight: 'partial_shade',
      soil_type: 'loam',
      garden_size: 'medium'
    })
    .eq('id', session.user.id)
}

// 5. Generate plan
const response = await fetch('/api/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    user_input: 'Chcę kolorowy ogród z bylinami...'
  })
})

const { title, plan } = await response.json()

// 6. Save plan
const { data: savedPlan } = await supabase
  .from('plans')
  .insert({
    title,
    user_input: 'Chcę kolorowy ogród z bylinami...',
    ai_response: plan
  })
  .select()
  .single()

// 7. List all plans
const { data: plans } = await supabase
  .from('plans')
  .select('id, title, created_at')
  .order('created_at', { ascending: false })

// 8. Get plan details
const { data: planDetails } = await supabase
  .from('plans')
  .select('*')
  .eq('id', savedPlan.id)
  .single()

// 9. Update plan title
await supabase
  .from('plans')
  .update({ title: 'Mój Wymarzony Ogród' })
  .eq('id', savedPlan.id)

// 10. Delete plan
await supabase
  .from('plans')
  .delete()
  .eq('id', savedPlan.id)

// 11. Logout
await supabase.auth.signOut()
```

---

## 11. Security Considerations

### 11.1 API Key Protection

**Gemini API Key:**
- NEVER exposed to client
- Stored in environment variable (`GEMINI_API_KEY`)
- Only accessed in server-side code (Astro API routes)
- Not prefixed with `PUBLIC_` (Astro convention)

**Supabase Keys:**
- `PUBLIC_SUPABASE_URL`: Safe to expose (public)
- `PUBLIC_SUPABASE_ANON_KEY`: Safe to expose (RLS enforced)
- `SUPABASE_SERVICE_ROLE_KEY`: NEVER exposed, only used in migrations

### 11.2 Input Sanitization

**User Input Validation:**
- Length limits enforced (20-5000 chars for `user_input`)
- HTML/script injection prevented by markdown parsing
- SQL injection impossible (Supabase parameterized queries)

**Output Sanitization:**
- AI responses rendered as markdown (not raw HTML)
- Use safe markdown parser (e.g., `marked` with sanitization)

### 11.3 CORS Configuration

**Allowed Origins:**
- Production: `https://yourdomain.com`
- Development: `http://localhost:4321`

**Supabase CORS:**
- Configured in Supabase dashboard
- Allow only your domain origins

---

## 12. Performance Optimization

### 12.1 Database Indexes

**Existing Index:**
- `plans_user_created_idx`: Composite index on `(user_id, created_at DESC)`
- Optimizes: List plans query with sorting

**Query Performance:**
```sql
-- Efficiently uses index
SELECT * FROM plans 
WHERE user_id = ? 
ORDER BY created_at DESC;
```

### 12.2 Caching Strategy (Future)

**Potential Caching:**
1. **Profile cache**: Cache user profile in session (reduce DB calls)
2. **Plans list cache**: Cache list view, invalidate on create/update/delete
3. **AI responses**: Consider caching similar prompts (post-MVP)

**Not Cached in MVP:**
- Keep it simple for MVP
- Add caching when performance bottlenecks identified

### 12.3 Pagination

**Plans List Pagination (Optional for MVP):**
```typescript
// Example: 20 plans per page
const pageSize = 20
const page = 1

const { data, error } = await supabase
  .from('plans')
  .select('id, title, created_at', { count: 'exact' })
  .order('created_at', { ascending: false })
  .range((page - 1) * pageSize, page * pageSize - 1)
```

**Response with pagination metadata:**
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total_count": 45,
    "total_pages": 3
  }
}
```

---

## 13. Testing Considerations

### 13.1 API Testing Strategy

**Unit Tests (Vitest):**
- Validation functions
- AI response parsing
- Business logic utilities

**Integration Tests:**
- API route handlers
- Mock Gemini API responses
- Mock Supabase client

**E2E Tests (Playwright):**
- Full user flow (login → profile → generate → save → edit → delete)
- Mock OAuth flow
- Mock AI generation (use fixture responses)

### 13.2 Test Data

**Fixtures:**
```typescript
// tests/fixtures/plans.ts
export const mockAIResponse = {
  title: "Ogród Testowy",
  plan: "## Rośliny\n\n### 1. Lawenda..."
}

export const mockProfile = {
  id: "test-user-id",
  climate_zone: "6b",
  sunlight: "full_sun",
  soil_type: "loam",
  garden_size: "medium"
}

export const mockPlan = {
  id: "test-plan-id",
  user_id: "test-user-id",
  title: "Ogród Testowy",
  user_input: "Chcę piękny ogród...",
  ai_response: "## Rośliny...",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
}
```

---

## 14. API Documentation Format

### 14.1 OpenAPI Specification (Future)

For API consumers (if opening API to third parties in future):

```yaml
openapi: 3.0.0
info:
  title: GardenPlanner AI API
  version: 1.0.0
  description: REST API for garden planning with AI

paths:
  /api/generate:
    post:
      summary: Generate garden plan
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                user_input:
                  type: string
                  minLength: 20
                  maxLength: 5000
      responses:
        200:
          description: Successfully generated plan
          content:
            application/json:
              schema:
                type: object
                properties:
                  title:
                    type: string
                  plan:
                    type: string
```

---

## 15. Migration & Deployment

### 15.1 Database Migrations

**Migration Files:**
1. `20260119120000_create_profiles_table.sql`
2. `20260119120100_create_plans_table.sql`
3. `20260119120200_disable_all_rls_policies.sql` (verify this is correct - name suggests disabling)

**Deployment Order:**
1. Run Supabase migrations
2. Verify triggers created
3. Verify RLS policies active
4. Test with API calls

### 15.2 Environment Variables

**Required for Production:**
```bash
# Supabase
PUBLIC_SUPABASE_URL=https://xxx.supabase.co
PUBLIC_SUPABASE_ANON_KEY=eyJ...

# Gemini AI
GEMINI_API_KEY=AIza...

# Optional
NODE_ENV=production
```

---

## 16. Future API Enhancements (Post-MVP)

1. **Pagination for plans list** (standard limit/offset)
2. **Search/filter plans** (by title, date range)
3. **Export plan to PDF** (POST `/api/plans/:id/export`)
4. **Duplicate plan** (POST `/api/plans/:id/duplicate`)
5. **Plan versioning** (track edit history)
6. **Sharing plans** (public links, GET `/api/plans/:id/share`)
7. **Webhooks** (notify external services on plan creation)
8. **GraphQL API** (alternative to REST for complex queries)

---

## Appendix A: HTTP Status Codes Reference

| Code | Meaning | Usage |
|------|---------|-------|
| 200 | OK | Successful GET, PATCH |
| 201 | Created | Successful POST (create) |
| 204 | No Content | Successful DELETE |
| 400 | Bad Request | Validation errors, malformed request |
| 401 | Unauthorized | Not authenticated |
| 403 | Forbidden | Authenticated but not authorized |
| 404 | Not Found | Resource doesn't exist |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server-side error |
| 504 | Gateway Timeout | Request timeout (AI generation) |

---

## Appendix B: Supabase SDK vs REST API

This API plan uses **Supabase JavaScript SDK** for all database operations rather than direct REST API calls. This is the recommended approach because:

1. **Automatic RLS Enforcement**: SDK includes JWT automatically
2. **Type Safety**: TypeScript types generated from database schema
3. **Simplified Auth**: Session management handled by SDK
4. **Better DX**: Chainable query builder vs manual HTTP requests

**Example Comparison:**

```typescript
// ✅ Supabase SDK (Recommended)
const { data } = await supabase
  .from('plans')
  .select('*')
  .eq('user_id', userId)
  .single()

// ❌ Direct REST API (Not recommended)
const response = await fetch(
  `https://xxx.supabase.co/rest/v1/plans?user_id=eq.${userId}`,
  {
    headers: {
      'apikey': ANON_KEY,
      'Authorization': `Bearer ${jwt}`
    }
  }
)
```

---

**Version:** 1.0  
**Last Updated:** January 2024  
**Status:** Ready for implementation
