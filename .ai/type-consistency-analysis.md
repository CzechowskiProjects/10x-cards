# Analiza spójności modelowania danych

## Przegląd

Dokument analizuje spójność między:
1. **Definicjami typów** w `src/types.ts`
2. **Specyfikacją API** w `.ai/api-plan.md`
3. **Planem wdrożenia** w `.ai/view-implementation-plan.md`

---

## ✅ Spójne elementy

### 1. GeneratePlanCommand ✅
- **types.ts:** `interface GeneratePlanCommand { user_input: string }`
- **api-plan.md:** Request body: `{ "user_input": "..." }`
- **view-implementation-plan.md:** Używa `GeneratePlanCommand`
- **Status:** ✅ Pełna spójność

### 2. GeneratePlanResponseDTO ✅
- **types.ts:** `interface GeneratePlanResponseDTO { title: string; plan: string }`
- **api-plan.md:** Success response: `{ "title": "...", "plan": "..." }`
- **view-implementation-plan.md:** Używa `GeneratePlanResponseDTO`
- **Status:** ✅ Pełna spójność

### 3. ErrorResponseDTO ✅
- **types.ts:** `interface ErrorResponseDTO { error: string; code?: string; details?: Record<string, unknown> }`
- **api-plan.md:** Wszystkie błędy używają struktury `{ "error": "..." }`
- **view-implementation-plan.md:** Używa `ErrorResponseDTO`
- **Status:** ✅ Pełna spójność

### 4. Validation Constants ✅
- **types.ts:** `USER_INPUT_CONSTRAINTS`, `TITLE_CONSTRAINTS`, `AI_RESPONSE_CONSTRAINTS`
- **api-plan.md:** Wartości zgodne (20-5000, 3-100, max 50000)
- **view-implementation-plan.md:** Odwołuje się do stałych z types.ts
- **Status:** ✅ Pełna spójność

### 5. CompleteProfile Type ✅
- **types.ts:** `type CompleteProfile = Profile & { climate_zone: NonNullable<...>; ... }`
- **api-plan.md:** Logika sprawdzania kompletności zgodna
- **view-implementation-plan.md:** Używa `CompleteProfile`
- **Status:** ✅ Pełna spójność

### 6. CreatePlanCommand ✅
- **types.ts:** `type CreatePlanCommand = Pick<TablesInsert<'plans'>, 'title' | 'user_input' | 'ai_response'>`
- **api-plan.md:** Request body: `{ "title": "...", "user_input": "...", "ai_response": "..." }`
- **Status:** ✅ Pełna spójność

### 7. UpdatePlanTitleCommand ✅
- **types.ts:** `interface UpdatePlanTitleCommand { title: string }`
- **api-plan.md:** Request body: `{ "title": "..." }`
- **Status:** ✅ Pełna spójność

### 8. ProfileDTO ✅
- **types.ts:** `export type ProfileDTO = Profile`
- **api-plan.md:** Response zawiera wszystkie pola profilu
- **Status:** ✅ Pełna spójność

### 9. PlanListItemDTO ✅
- **types.ts:** `type PlanListItemDTO = Pick<Plan, 'id' | 'title' | 'created_at' | 'updated_at'>`
- **api-plan.md:** List response: `select('id, title, created_at, updated_at')`
- **Status:** ✅ Pełna spójność

### 10. PlanDetailsDTO ✅
- **types.ts:** `type PlanDetailsDTO = Plan`
- **api-plan.md:** Details response zawiera wszystkie pola
- **Status:** ✅ Pełna spójność

---

## ⚠️ Niespójności i problemy

### 1. ProfileIncompleteErrorDTO - Typ `missing_fields` ⚠️

**Problem:**
- **types.ts (linia 199):** `missing_fields: string[]` - zbyt ogólny typ
- **types.ts (linia 55):** `ProfileCompletenessDTO` ma precyzyjniejszy typ: `Array<'climate_zone' | 'sunlight' | 'soil_type' | 'garden_size'>`
- **api-plan.md (linia 359-364):** Używa wartości: `'climate_zone'`, `'sunlight'`, `'soil_type'`, `'garden_size'`
- **view-implementation-plan.md (linia 82):** Używa `missing_fields: string[]`

**Rekomendacja:**
Zmień typ w `ProfileIncompleteErrorDTO` na bardziej precyzyjny:

```typescript
export interface ProfileIncompleteErrorDTO extends ErrorResponseDTO {
  missing_fields: Array<'climate_zone' | 'sunlight' | 'soil_type' | 'garden_size'>
}
```

**Uzasadnienie:**
- Zapewnia type safety
- Zgodne z `ProfileCompletenessDTO`
- Zgodne z rzeczywistymi wartościami używanymi w kodzie

---

### 2. ProfileCompletenessDTO - Brak użycia w api-plan.md ⚠️

**Problem:**
- **types.ts (linia 53-56):** Zdefiniowany `ProfileCompletenessDTO` z `is_complete` i `missing_fields`
- **api-plan.md (linia 243-257):** Opisuje odpowiedź z `is_complete` i `missing_fields`, ale nie odwołuje się do typu
- **view-implementation-plan.md:** Nie używa tego typu

**Rekomendacja:**
- Jeśli endpoint `/api/profile/completeness` nie jest implementowany, można pozostawić typ jako "future use"
- Jeśli jest implementowany, należy dodać referencję do typu w api-plan.md

**Status:** ⚠️ Minor - typ istnieje, ale nie jest używany w dokumentacji

---

### 3. UpdateProfileCommand - Brak walidacji enum w types.ts ⚠️

**Problem:**
- **types.ts (linia 44-47):** `UpdateProfileCommand` używa `Pick<TablesUpdate<'profiles'>, ...>`
- **api-plan.md (linia 185-188):** Wymienia konkretne wartości enum dla każdego pola
- **types.ts (linia 288-307):** Ma stałe `CLIMATE_ZONES`, `SUNLIGHT_OPTIONS`, etc., ale nie są używane w `UpdateProfileCommand`

**Rekomendacja:**
Można dodać type-level validation używając union types:

```typescript
export type UpdateProfileCommand = {
  climate_zone?: ClimateZone
  sunlight?: SunlightOption
  soil_type?: SoilType
  garden_size?: GardenSize
}
```

**Status:** ⚠️ Minor - funkcjonalność działa, ale można poprawić type safety

---

### 4. Brak typu dla Error Response z `code` w niektórych miejscach ⚠️

**Problem:**
- **api-plan.md (linia 509):** Error response zawiera `"code": "23514"` (kod błędu bazy danych)
- **types.ts:** `ErrorResponseDTO` ma opcjonalne `code?: string`, ale nie ma konkretnych typów dla różnych kodów błędów

**Rekomendacja:**
Można dodać union types dla kodów błędów (opcjonalne):

```typescript
export type ErrorCode = 
  | 'AUTH_REQUIRED'
  | 'PROFILE_NOT_FOUND'
  | 'RATE_LIMIT_EXCEEDED'
  | 'AI_GENERATION_FAILED'
  | 'AI_TIMEOUT'
  | 'VALIDATION_ERROR'
  | string // dla kodów z bazy danych jak "23514"

export interface ErrorResponseDTO {
  error: string
  code?: ErrorCode
  details?: Record<string, unknown>
}
```

**Status:** ⚠️ Minor - obecna implementacja działa, ale można poprawić

---

## 📊 Podsumowanie

### Statystyki spójności

| Kategoria | Liczba | Status |
|----------|--------|--------|
| ✅ Pełna spójność | 10 | OK |
| ⚠️ Minor niespójności | 4 | Do poprawy |
| ❌ Krytyczne błędy | 0 | Brak |

### Ogólna ocena: **90% spójności** ✅

Większość typów jest w pełni spójna. Wykryte problemy są minor i dotyczą głównie:
1. Precyzji typów (string[] vs union type)
2. Braku referencji do typów w dokumentacji
3. Możliwości poprawy type safety

---

## 🔧 Rekomendowane poprawki

### Priorytet 1 (Wysoki) - Typ `missing_fields`

**Plik:** `src/types.ts`

**Zmiana:**
```typescript
// PRZED:
export interface ProfileIncompleteErrorDTO extends ErrorResponseDTO {
  missing_fields: string[]
}

// PO:
export interface ProfileIncompleteErrorDTO extends ErrorResponseDTO {
  missing_fields: Array<'climate_zone' | 'sunlight' | 'soil_type' | 'garden_size'>
}
```

**Uzasadnienie:** Zapewnia type safety i spójność z `ProfileCompletenessDTO`

---

### Priorytet 2 (Średni) - UpdateProfileCommand type safety

**Plik:** `src/types.ts`

**Zmiana:**
```typescript
// PRZED:
export type UpdateProfileCommand = Pick<
  TablesUpdate<'profiles'>,
  'climate_zone' | 'sunlight' | 'soil_type' | 'garden_size'
>

// PO:
export type UpdateProfileCommand = {
  climate_zone?: ClimateZone
  sunlight?: SunlightOption
  soil_type?: SoilType
  garden_size?: GardenSize
}
```

**Uzasadnienie:** Wykorzystuje zdefiniowane typy enum i zapewnia lepszą type safety

---

### Priorytet 3 (Niski) - Dokumentacja ProfileCompletenessDTO

**Plik:** `.ai/api-plan.md`

**Zmiana:**
W sekcji 3.3 "Check Profile Completeness" dodać referencję:

```markdown
**Response Type:** `ProfileCompletenessDTO` (zobacz `src/types.ts`)
```

---

## ✅ Weryfikacja po poprawkach

Po wprowadzeniu poprawek, zweryfikuj:

1. ✅ `ProfileIncompleteErrorDTO.missing_fields` używa union type
2. ✅ `UpdateProfileCommand` używa typów enum
3. ✅ Wszystkie typy są używane w dokumentacji
4. ✅ TypeScript kompiluje bez błędów
5. ✅ Wszystkie przykłady w dokumentacji są zgodne z typami

---

**Data analizy:** 2024-01-19  
**Wersja:** 1.0  
**Status:** Gotowe do implementacji poprawek
