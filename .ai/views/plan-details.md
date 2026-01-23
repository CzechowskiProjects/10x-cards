# Szczegóły Planu (`/plans/[id]`)

## 1. Opis widoku

**Ścieżka:** `/plans/[id]` (UUID)  
**Typ:** Chroniona (wymaga autentykacji)  
**Główny cel:** Wyświetlenie pełnych szczegółów wygenerowanego planu

**Kluczowe informacje do wyświetlenia:**
- Tytuł planu z inline editing (ESC/Enter, modal na mobile)
- Data utworzenia i ostatniej aktualizacji
- Oryginalny input użytkownika (opcjonalnie, w sekcji zwijanej)
- Pełny plan (markdown) renderowany jako HTML
- Przyciski akcji:
  - Edytuj tytuł (inline lub modal)
  - Kopiuj plan (sformatowany tekst lub markdown)
  - Usuń plan (z potwierdzeniem)
- Breadcrumb lub link powrotu do listy (opcjonalnie)

**Kluczowe komponenty widoku:**
- `PlanDetails` - React island z szczegółami
- `MarkdownRenderer` - React island renderujący markdown z sanitizacją
- `InlineTitleEditor` - inline editing z optymistic update
- `EditTitleModal` - fallback dla mobile
- `ActionButtons` - grupa przycisków akcji
- `DeleteConfirmModal` - modal potwierdzenia
- Toast z undo po usunięciu

**UX, dostępność i względy bezpieczeństwa:**
- Czytelny layout z wyraźną hierarchią informacji
- Markdown renderowany z odpowiednimi stylami (nagłówki, listy, akapity)
- Inline editing z wizualnym feedbackiem (focus, hover)
- Keyboard shortcuts: ESC (anuluj), Enter (zapisz)
- Scroll-to-top przy renderowaniu długich planów
- Copy-to-clipboard z feedback (toast notification)
- Sanitizacja HTML w markdown (dompurify)
- 404 handling jeśli plan nie istnieje lub należy do innego użytkownika
- RLS zapewnia dostęp tylko do własnych planów

---

## 2. User Stories

### US-005: Przeglądanie zapisanych planów
**Jako** użytkownik  
**Chcę** zobaczyć listę moich planów  
**Aby** wrócić do wcześniejszych rekomendacji

**Kryteria akceptacji:**
- Kliknięcie otwiera szczegóły planu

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

Endpoints są obsługiwane przez Supabase SDK - nie wymagają custom API routes. Implementacja znajduje się w komponencie `PlanDetails` (React island), który używa `@supabase/supabase-js` client do:
- Pobrania szczegółów planu
- Aktualizacji tytułu
- Usunięcia planu

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `PlanDetailsDTO` - pełne szczegóły planu
- `UpdatePlanTitleCommand` - dane do aktualizacji tytułu (`title: string`)
- `TITLE_CONSTRAINTS` - stałe z limitami długości tytułu (min 3, max 100)
