# Profil (`/profile`)

## 1. Opis widoku

**Ścieżka:** `/profile`  
**Typ:** Chroniona (wymaga autentykacji)  
**Główny cel:** Umożliwienie użytkownikowi konfiguracji preferencji ogrodowych

**Kluczowe informacje do wyświetlenia:**
- Formularz z 4 polami Select:
  - Strefa klimatyczna: `5a`, `5b`, `6a`, `6b`, `7a`, `7b`
  - Nasłonecznienie: `full_sun`, `partial_shade`, `full_shade`
  - Typ gleby: `clay`, `sandy`, `loam`, `universal`
  - Wielkość ogrodu: `small`, `medium`, `large`
- Aktualne wartości profilu (jeśli istnieją)
- Komunikaty walidacji (client-side)
- Przycisk "Zapisz" z loading state

**Kluczowe komponenty widoku:**
- `ProfileForm` - React island z formularzem
- `Select` komponenty z shadcn/ui dla każdego pola
- `Label` i `Form` komponenty z shadcn/ui
- Toast notification po zapisie (sukces/błąd)

**UX, dostępność i względy bezpieczeństwa:**
- Wszystkie pola wymagane (walidacja przed zapisem)
- Client-side walidacja onChange dla "dirty" fields
- Walidacja onSubmit dla wszystkich pól
- Placeholder teksty wyjaśniające każdy wybór
- Semantyczne `<label>` powiązane z `<select>`
- `aria-describedby` dla komunikatów błędów
- Enum values walidowane przez Supabase CHECK constraints
- Optymistic update z rollback w przypadku błędu

---

## 2. User Stories

### US-002: Uzupełnienie profilu ogrodniczego
**Jako** zalogowany użytkownik  
**Chcę** podać informacje o moim ogrodzie  
**Aby** otrzymywać spersonalizowane rekomendacje roślin

**Kryteria akceptacji:**
- Formularz z 4 polami select (strefa, słońce, gleba, wielkość)
- Walidacja - wszystkie pola wymagane
- Zapis do bazy po kliknięciu "Zapisz"
- Możliwość późniejszej edycji

---

## 3. Endpoint Description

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
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Attempting to update another user's profile
- `500 Internal Server Error` - Database error

---

## 4. Endpoint Implementation

Endpoints są obsługiwane przez Supabase SDK - nie wymagają custom API routes. Implementacja znajduje się w komponencie `ProfileForm` (React island), który używa `@supabase/supabase-js` client do pobrania i aktualizacji profilu.

---

## 5. Type Definitions

Referencja do pliku z definicjami typów: `@types.ts`

Używane typy:
- `ProfileDTO` - pełny profil użytkownika
- `UpdateProfileCommand` - dane do aktualizacji profilu
- `ClimateZone` - typ dla strefy klimatycznej
- `SunlightOption` - typ dla nasłonecznienia
- `SoilType` - typ dla typu gleby
- `GardenSize` - typ dla wielkości ogrodu
- `CLIMATE_ZONES`, `SUNLIGHT_OPTIONS`, `SOIL_TYPES`, `GARDEN_SIZES` - stałe z dostępnymi wartościami
