# Lista Planów (`/plans`)

## 1. Opis widoku

**Ścieżka:** `/plans`  
**Typ:** Chroniona (wymaga autentykacji)  
**Główny cel:** Wyświetlenie wszystkich zapisanych planów użytkownika

**Kluczowe informacje do wyświetlenia:**
- Lista wszystkich planów użytkownika
- Sortowanie: od najnowszych (domyślnie)
- Dla każdego planu:
  - Tytuł (klikalny → szczegóły)
  - Data utworzenia (sformatowana, np. "15 stycznia 2024")
  - Akcje: Edytuj tytuł, Kopiuj, Usuń
- Empty state: "Jeszcze nie masz żadnych planów" + CTA do generatora
- Loading state: skeleton loaders dla kart

**Kluczowe komponenty widoku:**
- `PlansList` - React island z listą
- `PlanCard` - komponent karty planu
- `EmptyState` - dedykowany komponent z ikoną i CTA
- `Skeleton` komponenty dla loading state
- Virtual scrolling (dla >50 planów, opcjonalnie w MVP)
- `DeleteConfirmModal` - modal potwierdzenia usunięcia
- Toast z undo (5 sekund) po usunięciu

**UX, dostępność i względy bezpieczeństwa:**
- Responsywny grid: mobile (1 kolumna), desktop (2-3 kolumny)
- Karty z hover effects dla lepszej interaktywności
- Inline editing tytułu (ESC/Enter) lub modal na mobile
- Kopiowanie planu: sformatowany tekst domyślnie, markdown w menu kontekstowym
- Undo po usunięciu: 5-sekundowe okno z możliwością cofnięcia przez toast
- Lazy loading z virtual scrolling dla dużej liczby planów
- Keyboard navigation (Tab, Enter, ESC)
- ARIA labels dla akcji (edycja, kopiowanie, usuwanie)
- RLS zapewnia, że użytkownik widzi tylko swoje plany

---

## 2. User Stories

### US-005: Przeglądanie zapisanych planów
**Jako** użytkownik  
**Chcę** zobaczyć listę moich planów  
**Aby** wrócić do wcześniejszych rekomendacji

**Kryteria akceptacji:**
- Lista planów posortowana od najnowszych
- Każdy element: tytuł, data utworzenia
- Kliknięcie otwiera szczegóły planu
- Pusty state gdy brak planów

### US-006: Edycja tytułu planu
**Jako** użytkownik  
**Chcę** zmienić tytuł zapisanego planu  
**Aby** lepiej go opisać i łatwiej znaleźć

**Kryteria akceptacji:**
- Przycisk "Edytuj" przy tytule planu
- Inline editing lub modal z inputem
- Walidacja - tytuł min. 3 znaki
- Zapis zmian do bazy
- Toast "Zapisano zmiany"

### US-007: Usuwanie planu
**Jako** użytkownik  
**Chcę** usunąć niepotrzebny plan  
**Aby** utrzymać porządek na liście

**Kryteria akceptacji:**
- Przycisk "Usuń" przy każdym planie
- Modal potwierdzenia "Czy na pewno chcesz usunąć?"
- Usunięcie z bazy po potwierdzeniu
- Toast "Plan usunięty"
- Przekierowanie do listy planów

### US-008: Kopiowanie planu
**Jako** użytkownik  
**Chcę** skopiować plan do schowka  
**Aby** zapisać go w notatkach lub wysłać komuś

**Kryteria akceptacji:**
- Przycisk "Kopiuj" przy każdym planie
- Kopiowanie pełnej treści jako markdown/tekst
- Toast "Skopiowano do schowka"

---

## 3. Endpoint Description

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

### 5.3 Get Plan Details

**Method:** `GET`  
**Path:** Via Supabase client  
**Description:** Retrieves full details of a specific plan (for copying)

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

**Success Response (200 OK):**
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
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks query)
- `404 Not Found` - Plan with given ID not found
- `500 Internal Server Error` - Database error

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
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks update)
- `404 Not Found` - Plan with given ID not found
- `500 Internal Server Error` - Database error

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

**Success Response (204 No Content):**
- No response body
- Plan permanently deleted from database

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks delete)
- `404 Not Found` - Plan with given ID not found
- `500 Internal Server Error` - Database error

---

## 4. Endpoint Implementation

Endpoints są obsługiwane przez Supabase SDK - nie wymagają custom API routes. Implementacja znajduje się w komponentach React islands:
- `PlansList` - pobiera listę planów
- `PlanCard` - edytuje tytuł, kopiuje plan, usuwa plan

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `PlanListItemDTO` - skrócona informacja o planie (dla listy)
- `PlanDetailsDTO` - pełne szczegóły planu (dla kopiowania)
- `UpdatePlanTitleCommand` - dane do aktualizacji tytułu (`title: string`)
- `TITLE_CONSTRAINTS` - stałe z limitami długości tytułu (min 3, max 100)
