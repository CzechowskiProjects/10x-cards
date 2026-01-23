# Generator (`/generate`)

## 1. Opis widoku

**Ścieżka:** `/generate`  
**Typ:** Chroniona (wymaga autentykacji i kompletnego profilu)  
**Główny cel:** Generowanie spersonalizowanych planów ogrodowych przy użyciu AI

**Kluczowe informacje do wyświetlenia:**
- Textarea z placeholderem (min 20, max 5000 znaków)
- Licznik znaków widoczny cały czas z kolorową zmianą przy zbliżeniu do limitu
- Status kompletności profilu (sprawdzany po załadowaniu)
- Alert + disabled button jeśli profil niekompletny
- Przycisk "Generuj plan" (disabled jeśli profil niekompletny lub input za krótki)
- Loading state podczas generowania:
  - Skeleton loader dla obszaru wyniku
  - Progress indicator z możliwością anulowania (5-30s)
  - Komunikaty postępu (opcjonalnie)
- Wygenerowany plan (markdown) po zakończeniu
- Przycisk "Zapisz plan" (na górze i na dole, sticky na mobile)

**Kluczowe komponenty widoku:**
- `GeneratorForm` - React island z formularzem
- `Textarea` z shadcn/ui z licznikiem znaków
- `Button` z loading state
- `Alert` dla niekompletnego profilu
- `PlanPreview` - React island renderujący markdown
- `SavePlanButton` - sticky button na mobile
- AbortController dla anulowania generowania

**UX, dostępność i względy bezpieczeństwa:**
- Placeholder z przykładowymi promptami
- Real-time walidacja długości inputu
- Wizualny feedback (kolory) dla licznika znaków
- Wielowarstwowy loading state (skeleton + progress + możliwość anulowania)
- Sprawdzenie kompletności profilu przed wysłaniem requestu
- Error handling z retry button dla błędów generowania
- Rate limiting feedback (429 z `retry_after`)
- Timeout handling (504) z sugestią skrócenia opisu
- Markdown renderowany z sanitizacją HTML (dompurify)
- Przycisk "Zapisz" widoczny w dwóch miejscach dla lepszej dostępności

---

## 2. User Stories

### US-003: Generowanie planu nasadzeń
**Jako** użytkownik z uzupełnionym profilem  
**Chcę** opisać moje oczekiwania i otrzymać plan nasadzeń  
**Aby** wiedzieć jakie rośliny posadzić

**Kryteria akceptacji:**
- Pole tekstowe na opis (min. 20 znaków)
- Placeholder z przykładowym opisem
- Przycisk "Wygeneruj" aktywny gdy profil uzupełniony
- Loading state podczas generowania (5-15 sek)
- Wyświetlenie planu z listą roślin, opisami, poradami
- Automatyczne nadanie tytułu przez AI

### US-004: Zapisywanie planu
**Jako** użytkownik  
**Chcę** zapisać wygenerowany plan  
**Aby** móc do niego wrócić później

**Kryteria akceptacji:**
- Przycisk "Zapisz plan" widoczny po wygenerowaniu
- Zapis do bazy (user_id, title, input, response)
- Potwierdzenie zapisu (toast notification)
- Przekierowanie do listy planów

---

## 3. Endpoint Description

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

**Success Response (200 OK):**
```json
{
  "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
  "plan": "## Rośliny\n\n### 1. Lawenda wąskolistna (Lavandula angustifolia)\n..."
}
```

**Error Responses:**
- `400 Bad Request` - Validation errors (user_input too short/long, profile incomplete)
- `401 Unauthorized` - User not authenticated
- `404 Not Found` - Profile not found
- `429 Too Many Requests` - Rate limit exceeded (Gemini API limit)
- `500 Internal Server Error` - AI generation failed
- `504 Gateway Timeout` - AI request timeout (>30s)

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
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Attempting to create plan for another user
- `500 Internal Server Error` - Database error

### 3.1 Get User Profile

**Method:** `GET`  
**Path:** Via Supabase client  
**Description:** Retrieves the authenticated user's profile (to check completeness)

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single()
```

---

## 4. Endpoint Implementation

### Custom API Route
- `@src/pages/api/generate.ts` - endpoint dla generowania planów AI

### Supabase SDK
- Profile operations - używane przez `GeneratorForm` do sprawdzenia kompletności profilu
- Plan creation - używane przez `SavePlanButton` do zapisania wygenerowanego planu

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `GeneratePlanCommand` - request do `/api/generate` (`user_input: string`)
- `GeneratePlanResponseDTO` - response z `/api/generate` (`title: string`, `plan: string`)
- `CreatePlanCommand` - dane do zapisania planu (`title`, `user_input`, `ai_response`)
- `ProfileDTO` - profil użytkownika (do sprawdzenia kompletności)
- `CompleteProfile` - typ dla kompletnego profilu
- `isProfileComplete()` - type guard
- `USER_INPUT_CONSTRAINTS` - stałe z limitami długości inputu (min 20, max 5000)
- `TITLE_CONSTRAINTS` - stałe z limitami długości tytułu (min 3, max 100)
- `AI_RESPONSE_CONSTRAINTS` - stałe z limitami długości odpowiedzi AI (max 50000)
