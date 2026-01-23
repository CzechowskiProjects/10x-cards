# API Endpoint Implementation Plan: POST /api/generate

## 1. Przegląd punktu końcowego

**Cel:** Generowanie spersonalizowanego planu ogrodu przy użyciu AI (Gemini 2.5 Flash) na podstawie preferencji użytkownika i jego opisu oczekiwań.

**Funkcjonalność:**
- Przyjmuje opis oczekiwań użytkownika dotyczących ogrodu
- Pobiera profil użytkownika z preferencjami ogrodniczymi (strefa klimatyczna, nasłonecznienie, typ gleby, wielkość ogrodu)
- Generuje spersonalizowany plan nasadzeń przy użyciu Gemini AI
- Zwraca tytuł i treść planu w formacie markdown

**Wymagania biznesowe:**
- Użytkownik musi być zalogowany
- Profil użytkownika musi być kompletny (wszystkie 4 pola preferencji wypełnione)
- Input użytkownika musi mieć min. 20 znaków i max. 5000 znaków
- Odpowiedź AI musi być zwalidowana (tytuł 3-100 znaków, treść max 50000 znaków)

---

## 2. Szczegóły żądania

**Metoda HTTP:** `POST`

**Struktura URL:** `/api/generate`

**Headers:**
- `Content-Type: application/json` (wymagane)
- `Cookie: sb-<project-ref>-auth-token` (automatycznie przez middleware)

**Request Body:**
```json
{
  "user_input": "Chcę kolorowy ogród z bylinami, który będzie kwitł od wiosny do jesieni. Lubię lawendę i róże."
}
```

**Parametry:**
- `user_input` (wymagane, string):
  - Min. długość: 20 znaków (po trim)
  - Max. długość: 5000 znaków
  - Nie może być pustym stringiem po trim
  - Opis oczekiwań użytkownika dotyczących ogrodu

**Query Parameters:** Brak

**Path Parameters:** Brak

---

## 3. Wykorzystywane typy

### DTOs (z `src/types.ts`):

1. **`GeneratePlanCommand`** - Request body
   ```typescript
   interface GeneratePlanCommand {
     user_input: string
   }
   ```

2. **`GeneratePlanResponseDTO`** - Success response
   ```typescript
   interface GeneratePlanResponseDTO {
     title: string
     plan: string
   }
   ```

3. **`ErrorResponseDTO`** - Error response
   ```typescript
   interface ErrorResponseDTO {
     error: string
     code?: string
     details?: Record<string, unknown>
   }
   ```

4. **`ProfileIncompleteErrorDTO`** - Profile incomplete error
   ```typescript
   interface ProfileIncompleteErrorDTO extends ErrorResponseDTO {
     missing_fields: Array<'climate_zone' | 'sunlight' | 'soil_type' | 'garden_size'>
   }
   ```

5. **`CompleteProfile`** - Type guard dla kompletnego profilu
   ```typescript
   type CompleteProfile = Profile & {
     climate_zone: NonNullable<Profile['climate_zone']>
     sunlight: NonNullable<Profile['sunlight']>
     soil_type: NonNullable<Profile['soil_type']>
     garden_size: NonNullable<Profile['garden_size']>
   }
   ```

### Database Types (z `src/db/database.types.ts`):

- `Profile` - Typ profilu użytkownika z bazy danych
- `Tables<'profiles'>` - Typ tabeli profiles

### Validation Constants (z `src/types.ts`):

- `USER_INPUT_CONSTRAINTS.MIN_LENGTH = 20`
- `USER_INPUT_CONSTRAINTS.MAX_LENGTH = 5000`
- `TITLE_CONSTRAINTS.MIN_LENGTH = 3`
- `TITLE_CONSTRAINTS.MAX_LENGTH = 100`
- `AI_RESPONSE_CONSTRAINTS.MAX_LENGTH = 50000`

---

## 4. Szczegóły odpowiedzi

### Success Response (200 OK)

**Content-Type:** `application/json`

**Body:**
```json
{
  "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
  "plan": "## Rośliny\n\n### 1. Lawenda wąskolistna (Lavandula angustifolia)\n..."
}
```

**Struktura:**
- `title` (string, 3-100 znaków): Tytuł planu wygenerowany przez AI
- `plan` (string, max 50000 znaków): Pełna treść planu w formacie markdown

### Error Responses

#### 400 Bad Request - Validation Error

**Przykład 1: Za krótki input**
```json
{
  "error": "user_input must be at least 20 characters"
}
```

**Przykład 2: Za długi input**
```json
{
  "error": "user_input must not exceed 5000 characters"
}
```

**Przykład 3: Niekompletny profil**
```json
{
  "error": "Please complete your profile before generating plans",
  "missing_fields": ["climate_zone", "sunlight"]
}
```

**Przykład 4: Nieprawidłowy format JSON**
```json
{
  "error": "Invalid request body. Expected JSON with 'user_input' field."
}
```

#### 401 Unauthorized - Not Authenticated

```json
{
  "error": "Unauthorized",
  "code": "AUTH_REQUIRED"
}
```

#### 404 Not Found - Profile Not Found

```json
{
  "error": "Profile not found",
  "code": "PROFILE_NOT_FOUND"
}
```

#### 429 Too Many Requests - Rate Limit Exceeded

```json
{
  "error": "Rate limit exceeded. Please try again in a few minutes.",
  "code": "RATE_LIMIT_EXCEEDED",
  "retry_after": 60
}
```

#### 500 Internal Server Error - AI Generation Failed

```json
{
  "error": "Failed to generate plan. Please try again.",
  "code": "AI_GENERATION_FAILED"
}
```

#### 504 Gateway Timeout - AI Request Timeout

```json
{
  "error": "Request timeout. Please try again with a shorter description.",
  "code": "AI_TIMEOUT"
}
```

---

## 5. Przepływ danych

### Krok 1: Middleware Authentication
```
Request → Middleware → Sprawdzenie sesji → locals.session
```
- Middleware (`src/middleware.ts`) pobiera sesję z Supabase
- Sesja jest dostępna w `context.locals.session`
- Jeśli brak sesji, endpoint zwróci 401 (w kroku 2)

### Krok 2: Walidacja autentykacji
```
POST /api/generate → Sprawdź locals.session → Jeśli null → 401 Unauthorized
```

### Krok 3: Parsowanie i walidacja request body
```
Request body → JSON.parse() → Walidacja user_input (Zod) → Jeśli błąd → 400 Bad Request
```

### Krok 4: Pobranie profilu użytkownika
```
locals.supabase → from('profiles') → select('*') → eq('id', session.user.id) → single()
```
- Jeśli profil nie istnieje → 404 Not Found
- Jeśli błąd bazy danych → 500 Internal Server Error

### Krok 5: Sprawdzenie kompletności profilu
```
Profile → isProfileComplete() → Jeśli false → 400 Bad Request (z missing_fields)
```

### Krok 6: Rate limiting (opcjonalne dla MVP)
```
userId → checkRateLimit() → Jeśli przekroczony → 429 Too Many Requests
```

### Krok 7: Generowanie planu przez AI
```
Profile + user_input → buildPrompt() → Gemini API → parseResponse() → { title, plan }
```
- Timeout: 30 sekund
- Jeśli timeout → 504 Gateway Timeout
- Jeśli błąd API → 500 Internal Server Error

### Krok 8: Walidacja odpowiedzi AI
```
AI Response → Walidacja title (3-100) → Walidacja plan (max 50000) → Jeśli błąd → 500
```

### Krok 9: Zwrócenie odpowiedzi
```
{ title, plan } → JSON.stringify() → Response (200 OK)
```

### Diagram przepływu:

```
[Client Request]
    ↓
[Middleware: Auth Check]
    ↓
[Validate Session] → [No Session] → [401 Unauthorized]
    ↓ [Valid Session]
[Parse Request Body] → [Invalid] → [400 Bad Request]
    ↓ [Valid]
[Validate user_input] → [Invalid] → [400 Bad Request]
    ↓ [Valid]
[Fetch Profile] → [Not Found] → [404 Not Found]
    ↓ [Found]
[Check Profile Complete] → [Incomplete] → [400 Bad Request + missing_fields]
    ↓ [Complete]
[Check Rate Limit] → [Exceeded] → [429 Too Many Requests]
    ↓ [OK]
[Generate Plan (AI)] → [Timeout] → [504 Gateway Timeout]
    ↓ [Success]
[Validate AI Response] → [Invalid] → [500 Internal Server Error]
    ↓ [Valid]
[200 OK + { title, plan }]
```

---

## 6. Względy bezpieczeństwa

### 6.1 Uwierzytelnianie

**Mechanizm:** Session-based authentication przez Supabase Auth

**Implementacja:**
- Middleware pobiera sesję z cookies (`sb-<project-ref>-auth-token`)
- Sesja jest walidowana przez Supabase
- Brak sesji = 401 Unauthorized

**Kod:**
```typescript
const session = locals.session
if (!session) {
  return new Response(JSON.stringify({ error: 'Unauthorized' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  })
}
```

### 6.2 Autoryzacja

**Mechanizm:** Row Level Security (RLS) w bazie danych

**Implementacja:**
- RLS policy na tabeli `profiles`: `auth.uid() = id`
- Użytkownik może pobrać tylko swój własny profil
- Nie wymaga dodatkowej walidacji w kodzie aplikacji

### 6.3 Walidacja danych wejściowych

**Zod Schema:**
```typescript
import { z } from 'zod'

const GeneratePlanCommandSchema = z.object({
  user_input: z
    .string()
    .min(USER_INPUT_CONSTRAINTS.MIN_LENGTH, {
      message: `user_input must be at least ${USER_INPUT_CONSTRAINTS.MIN_LENGTH} characters`
    })
    .max(USER_INPUT_CONSTRAINTS.MAX_LENGTH, {
      message: `user_input must not exceed ${USER_INPUT_CONSTRAINTS.MAX_LENGTH} characters`
    })
    .refine((val) => val.trim().length >= USER_INPUT_CONSTRAINTS.MIN_LENGTH, {
      message: 'user_input cannot be empty or only whitespace'
    })
})
```

**Sanityzacja:**
- Trim whitespace przed walidacją
- Sprawdzenie długości przed i po trim
- Walidacja formatu JSON

### 6.4 Ochrona API Key

**Gemini API Key:**
- Przechowywany w zmiennej środowiskowej `GEMINI_API_KEY` (bez prefiksu `PUBLIC_`)
- Dostępny tylko po stronie serwera
- Nigdy nie eksponowany w kodzie klienta

**Kod:**
```typescript
const genAI = new GoogleGenerativeAI(import.meta.env.GEMINI_API_KEY)
```

### 6.5 Rate Limiting

**Strategia (opcjonalna dla MVP):**
- Max 10 generacji na użytkownika dziennie
- Implementacja w pamięci (Map) lub Redis (produkcja)
- Reset o północy UTC

**Kod:**
```typescript
const userGenerationCounts = new Map<string, { count: number; resetAt: Date }>()

export const checkRateLimit = (userId: string): { allowed: boolean; retryAfter?: number } => {
  const now = new Date()
  const userLimit = userGenerationCounts.get(userId)
  
  if (!userLimit || now > userLimit.resetAt) {
    // Reset lub pierwsze użycie
    const resetAt = new Date(now)
    resetAt.setHours(24, 0, 0, 0) // Następna północ
    
    userGenerationCounts.set(userId, { count: 1, resetAt })
    return { allowed: true }
  }
  
  if (userLimit.count >= 10) {
    const retryAfter = Math.ceil((userLimit.resetAt.getTime() - now.getTime()) / 1000)
    return { allowed: false, retryAfter }
  }
  
  userLimit.count++
  return { allowed: true }
}
```

### 6.6 Sanityzacja odpowiedzi AI

**Strategia:**
- Parsowanie odpowiedzi AI do strukturyzowanego formatu
- Walidacja długości tytułu i treści
- Renderowanie markdown z sanitizacją (po stronie klienta)

**Kod:**
```typescript
function parseAIResponse(text: string): { title: string; plan: string } {
  // Parsowanie odpowiedzi AI (np. "TYTUŁ: ...\n\nPLAN:\n...")
  // Walidacja długości
  // Zwrócenie strukturyzowanych danych
}
```

---

## 7. Obsługa błędów

### 7.1 Kategorie błędów

#### A. Błędy walidacji (400 Bad Request)
- **Za krótki user_input:** `user_input must be at least 20 characters`
- **Za długi user_input:** `user_input must not exceed 5000 characters`
- **Pusty user_input:** `user_input cannot be empty or only whitespace`
- **Nieprawidłowy format JSON:** `Invalid request body. Expected JSON with 'user_input' field.`
- **Niekompletny profil:** `Please complete your profile before generating plans` + `missing_fields`

**Obsługa:**
```typescript
try {
  const body = await request.json()
  const validated = GeneratePlanCommandSchema.parse(body)
} catch (error) {
  if (error instanceof z.ZodError) {
    return new Response(JSON.stringify({
      error: error.errors[0].message
    }), { status: 400, headers: { 'Content-Type': 'application/json' } })
  }
  // JSON parse error
  return new Response(JSON.stringify({
    error: 'Invalid request body. Expected JSON with \'user_input\' field.'
  }), { status: 400, headers: { 'Content-Type': 'application/json' } })
}
```

#### B. Błędy autentykacji (401 Unauthorized)
- **Brak sesji:** `Unauthorized`

**Obsługa:**
```typescript
if (!locals.session) {
  return new Response(JSON.stringify({ 
    error: 'Unauthorized',
    code: 'AUTH_REQUIRED'
  }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  })
}
```

#### C. Błędy zasobów (404 Not Found)
- **Profil nie istnieje:** `Profile not found`

**Obsługa:**
```typescript
const { data: profile, error: profileError } = await locals.supabase
  .from('profiles')
  .select('*')
  .eq('id', session.user.id)
  .single()

if (profileError || !profile) {
  return new Response(JSON.stringify({
    error: 'Profile not found',
    code: 'PROFILE_NOT_FOUND'
  }), {
    status: 404,
    headers: { 'Content-Type': 'application/json' }
  })
}
```

#### D. Błędy rate limiting (429 Too Many Requests)
- **Przekroczony limit:** `Rate limit exceeded. Please try again in a few minutes.`

**Obsługa:**
```typescript
const rateLimit = checkRateLimit(session.user.id)
if (!rateLimit.allowed) {
  return new Response(JSON.stringify({
    error: 'Rate limit exceeded. Please try again in a few minutes.',
    code: 'RATE_LIMIT_EXCEEDED',
    retry_after: rateLimit.retryAfter
  }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json',
      'Retry-After': String(rateLimit.retryAfter || 60)
    }
  })
}
```

#### E. Błędy AI (500 Internal Server Error, 504 Gateway Timeout)
- **Błąd generacji AI:** `Failed to generate plan. Please try again.`
- **Timeout AI:** `Request timeout. Please try again with a shorter description.`

**Obsługa:**
```typescript
try {
  const result = await generateGardenPlan(profile, user_input)
  // Walidacja odpowiedzi
  if (result.title.length < TITLE_CONSTRAINTS.MIN_LENGTH || 
      result.title.length > TITLE_CONSTRAINTS.MAX_LENGTH) {
    throw new Error('Invalid title length from AI')
  }
  if (result.plan.length > AI_RESPONSE_CONSTRAINTS.MAX_LENGTH) {
    throw new Error('AI response too long')
  }
  return new Response(JSON.stringify(result), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  })
} catch (error) {
  if (error instanceof Error && error.message.includes('timeout')) {
    return new Response(JSON.stringify({
      error: 'Request timeout. Please try again with a shorter description.',
      code: 'AI_TIMEOUT'
    }), {
      status: 504,
      headers: { 'Content-Type': 'application/json' }
    })
  }
  
  console.error('AI generation error:', error)
  return new Response(JSON.stringify({
    error: 'Failed to generate plan. Please try again.',
    code: 'AI_GENERATION_FAILED'
  }), {
    status: 500,
    headers: { 'Content-Type': 'application/json' }
  })
}
```

### 7.2 Logowanie błędów

**Strategia:**
- Logowanie wszystkich błędów do konsoli (development) lub serwisu logowania (produkcja)
- Nie logowanie wrażliwych danych (API keys, pełne treści requestów)
- Logowanie z kontekstem (userId, timestamp, error message)

**Kod:**
```typescript
console.error('AI generation error:', {
  userId: session.user.id,
  timestamp: new Date().toISOString(),
  error: error instanceof Error ? error.message : 'Unknown error',
  // Nie logujemy user_input ani API keys
})
```

### 7.3 User-Friendly Messages

**Zasada:** Wszystkie komunikaty błędów są zrozumiałe dla użytkownika końcowego, bez szczegółów technicznych.

**Przykłady:**
- ❌ `Error: ENOENT: no such file or directory`
- ✅ `Failed to generate plan. Please try again.`

---

## 8. Rozważania dotyczące wydajności

### 8.1 Wąskie gardła

#### A. Gemini API Call
- **Czas odpowiedzi:** 5-30 sekund (zależnie od długości promptu)
- **Limit:** 15 RPM (requests per minute) na free tier
- **Strategia:** Timeout 30 sekund, queue dla rate limiting

#### B. Database Query (Profile)
- **Czas odpowiedzi:** <100ms (z indeksem na PRIMARY KEY)
- **Optymalizacja:** Indeks na `profiles.id` (automatyczny przez PRIMARY KEY)

### 8.2 Strategie optymalizacji

#### A. Caching profilu (opcjonalne)
- Cache profilu w sesji użytkownika (redukcja zapytań do bazy)
- Inwalidacja przy aktualizacji profilu

**Kod:**
```typescript
// W middleware lub service
const cachedProfile = sessionCache.get(session.user.id)
if (cachedProfile) {
  return cachedProfile
}
// Fetch z bazy i cache
```

#### B. Timeout dla AI
- Timeout 30 sekund na wywołanie Gemini API
- Zwrócenie 504 Gateway Timeout jeśli przekroczony

**Kod:**
```typescript
const controller = new AbortController()
const timeoutId = setTimeout(() => controller.abort(), 30000)

try {
  const result = await generateGardenPlan(profile, user_input, {
    signal: controller.signal
  })
  clearTimeout(timeoutId)
} catch (error) {
  if (error.name === 'AbortError') {
    throw new Error('AI request timeout')
  }
  throw error
}
```

#### C. Async Processing (future enhancement)
- Dla długich generacji: zwróć 202 Accepted, procesuj w tle
- Webhook lub polling dla statusu

### 8.3 Monitoring

**Metryki do śledzenia:**
- Czas odpowiedzi endpointu (p50, p95, p99)
- Liczba błędów 500, 504
- Rate limit hits (429)
- Gemini API response time

**Narzędzia:**
- Vercel Analytics (dla deploymentu na Vercel)
- Custom logging do Supabase Logs lub external service

---

## 9. Etapy wdrożenia

### Krok 1: Przygotowanie infrastruktury

**Zadania:**
1. Zaktualizuj middleware (`src/middleware.ts`) do obsługi sesji użytkownika
2. Utwórz helper do pobierania sesji z Supabase
3. Skonfiguruj zmienne środowiskowe (`GEMINI_API_KEY`)

**Pliki do modyfikacji:**
- `src/middleware.ts` - dodaj obsługę sesji
- `.env.example` - dodaj `GEMINI_API_KEY`

**Kod middleware:**
```typescript
import type { MiddlewareHandler } from 'astro'
import { getSupabaseClient } from './db/supabase.client.ts'

export const onRequest: MiddlewareHandler = async (context, next) => {
  try {
    const supabase = getSupabaseClient(context.cookies)
    const { data: { session } } = await supabase.auth.getSession()
    
    context.locals.supabase = supabase
    context.locals.session = session
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error)
  }
  return next()
}
```

### Krok 2: Utworzenie service dla Gemini AI

**Zadania:**
1. Utwórz `src/lib/services/gemini.service.ts`
2. Zaimplementuj funkcję `generateGardenPlan(profile, userInput)`
3. Zaimplementuj `buildPrompt()` i `parseAIResponse()`
4. Dodaj timeout i error handling

**Pliki do utworzenia:**
- `src/lib/services/gemini.service.ts`

**Zależności:**
```bash
npm install @google/generative-ai
```

### Krok 3: Utworzenie service dla walidacji profilu

**Zadania:**
1. Utwórz `src/lib/services/profile.service.ts`
2. Zaimplementuj `isProfileComplete(profile)` (lub użyj z `src/types.ts`)
3. Zaimplementuj `getMissingFields(profile)`

**Pliki do utworzenia:**
- `src/lib/services/profile.service.ts` (opcjonalne, jeśli logika jest w types.ts)

### Krok 4: Utworzenie schematu walidacji Zod

**Zadania:**
1. Utwórz `src/lib/validations/generate-plan.schema.ts`
2. Zdefiniuj `GeneratePlanCommandSchema` z walidacją `user_input`

**Pliki do utworzenia:**
- `src/lib/validations/generate-plan.schema.ts`

**Zależności:**
```bash
npm install zod
```

### Krok 5: Implementacja endpointu API

**Zadania:**
1. Utwórz `src/pages/api/generate.ts`
2. Zaimplementuj handler `POST`
3. Dodaj wszystkie kroki walidacji i obsługi błędów
4. Zwróć odpowiednie kody statusu

**Pliki do utworzenia:**
- `src/pages/api/generate.ts`

**Struktura:**
```typescript
import type { APIRoute } from 'astro'
import { GeneratePlanCommandSchema } from '@/lib/validations/generate-plan.schema'
import { generateGardenPlan } from '@/lib/services/gemini.service'
import { isProfileComplete } from '@/types'

export const prerender = false

export const POST: APIRoute = async ({ request, locals }) => {
  // 1. Auth check
  // 2. Parse & validate request
  // 3. Fetch profile
  // 4. Check completeness
  // 5. Generate plan
  // 6. Return response
}
```

### Krok 6: Implementacja rate limiting (opcjonalne dla MVP)

**Zadania:**
1. Utwórz `src/lib/services/rate-limit.service.ts`
2. Zaimplementuj `checkRateLimit(userId)`
3. Zintegruj z endpointem

**Pliki do utworzenia:**
- `src/lib/services/rate-limit.service.ts` (opcjonalne)

### Krok 7: Testy jednostkowe

**Zadania:**
1. Utwórz testy dla `gemini.service.ts`
2. Utwórz testy dla walidacji
3. Utwórz testy dla endpointu (mock Supabase i Gemini)

**Pliki do utworzenia:**
- `src/lib/services/__tests__/gemini.service.test.ts`
- `src/pages/api/__tests__/generate.test.ts`

**Zależności:**
```bash
npm install -D vitest @vitest/ui
```

### Krok 8: Testy integracyjne (opcjonalne)

**Zadania:**
1. Utwórz testy E2E dla pełnego flow
2. Mock Gemini API responses
3. Test różnych scenariuszy błędów

**Pliki do utworzenia:**
- `tests/e2e/generate-plan.spec.ts`

### Krok 9: Dokumentacja i weryfikacja

**Zadania:**
1. Zweryfikuj wszystkie kody statusu
2. Przetestuj wszystkie scenariusze błędów
3. Zweryfikuj timeout handling
4. Sprawdź logowanie błędów

### Krok 10: Deployment

**Zadania:**
1. Ustaw zmienne środowiskowe w Vercel
2. Zweryfikuj działanie w środowisku produkcyjnym
3. Monitoruj metryki i błędy

---

## 10. Checklist implementacji

### Infrastruktura
- [ ] Middleware z obsługą sesji
- [ ] Zmienne środowiskowe skonfigurowane
- [ ] Zależności zainstalowane (`@google/generative-ai`, `zod`)

### Services
- [ ] `gemini.service.ts` - generowanie planu
- [ ] `profile.service.ts` - walidacja profilu (opcjonalne)
- [ ] `rate-limit.service.ts` - rate limiting (opcjonalne)

### Walidacja
- [ ] `generate-plan.schema.ts` - Zod schema
- [ ] Walidacja `user_input` (min 20, max 5000)
- [ ] Walidacja kompletności profilu

### Endpoint
- [ ] `src/pages/api/generate.ts` - implementacja
- [ ] Obsługa wszystkich kodów statusu (200, 400, 401, 404, 429, 500, 504)
- [ ] Error handling i logowanie
- [ ] Timeout dla AI (30s)

### Testy
- [ ] Testy jednostkowe dla services
- [ ] Testy dla endpointu (mock)
- [ ] Testy E2E (opcjonalne)

### Dokumentacja
- [ ] Komentarze w kodzie
- [ ] README z przykładami użycia (opcjonalne)

---

## 11. Przykładowe użycie

### Request (cURL)
```bash
curl -X POST http://localhost:4321/api/generate \
  -H "Content-Type: application/json" \
  -H "Cookie: sb-xxx-auth-token=..." \
  -d '{
    "user_input": "Chcę kolorowy ogród z bylinami, który będzie kwitł od wiosny do jesieni. Lubię lawendę i róże."
  }'
```

### Success Response
```json
{
  "title": "Kolorowy Ogród Bylinowy na Cztery Pory Roku",
  "plan": "## Rośliny\n\n### 1. Lawenda wąskolistna (Lavandula angustifolia)\n..."
}
```

### Error Response (Profile Incomplete)
```json
{
  "error": "Please complete your profile before generating plans",
  "missing_fields": ["climate_zone", "sunlight"]
}
```

---

**Wersja planu:** 1.0  
**Data utworzenia:** 2024-01-19  
**Status:** Gotowy do implementacji
