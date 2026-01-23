# Dashboard (`/dashboard`)

## 1. Opis widoku

**Ścieżka:** `/dashboard`  
**Typ:** Chroniona (wymaga autentykacji)  
**Główny cel:** Centralny punkt nawigacji i szybki dostęp do kluczowych funkcji

**Kluczowe informacje do wyświetlenia:**
- Status profilu użytkownika (kompletny/niekompletny)
- Szybkie statystyki (liczba zapisanych planów - opcjonalnie)
- Szybkie linki do:
  - Generatora planów (`/generate`)
  - Listy planów (`/plans`)
  - Profilu (`/profile`)
- Empty state z CTA jeśli profil niekompletny

**Kluczowe komponenty widoku:**
- `Dashboard.astro` - główny layout
- `ProfileStatusCard` - React island pokazujący status profilu
- `QuickActions` - React island z przyciskami do głównych funkcji
- `PlansSummary` - React island z podsumowaniem planów (opcjonalnie)

**UX, dostępność i względy bezpieczeństwa:**
- Czytelny layout z wyraźnymi sekcjami
- Wizualne wskaźniki statusu profilu (ikony, kolory)
- Jeśli profil niekompletny: wyraźny alert z linkiem do `/profile`
- Middleware sprawdza autentykację przed renderowaniem
- RLS zapewnia, że użytkownik widzi tylko swoje dane

---

## 2. User Stories

Ten widok nie adresuje bezpośrednio żadnej user story z PRD, ale jest centralnym punktem nawigacji dla wszystkich zalogowanych użytkowników, umożliwiając dostęp do:
- Profilu (US-002)
- Generatora planów (US-003)
- Listy planów (US-005)

---

## 3. Endpoint Description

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

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `404 Not Found` - Profile not found (should not happen due to trigger)
- `500 Internal Server Error` - Database error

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

**Success Response (200 OK):**
```json
[
  {
    "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
    "created_at": "2024-01-16T15:30:00Z",
    "updated_at": "2024-01-16T15:30:00Z"
  }
]
```

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `500 Internal Server Error` - Database error

---

## 4. Endpoint Implementation

Endpoints są obsługiwane przez Supabase SDK - nie wymagają custom API routes. Implementacja znajduje się w komponentach React islands (`ProfileStatusCard`, `PlansSummary`), które używają `@supabase/supabase-js` client.

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `SessionDTO` - informacje o sesji użytkownika
- `ProfileDTO` - pełny profil użytkownika
- `ProfileCompletenessDTO` - status kompletności profilu
- `PlanListItemDTO` - skrócona informacja o planie (dla listy)
- `isProfileComplete()` - type guard do sprawdzenia kompletności profilu
