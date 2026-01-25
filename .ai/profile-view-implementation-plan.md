# Plan implementacji widoku Profil

## 1. Przegląd

Widok "Profil" (`/profile`) to chroniona strona aplikacji GardenPlanner AI, która umożliwia użytkownikom konfigurację specyfiki ogrodu. Widok zawiera formularz z 4 polami select (strefa klimatyczna, nasłonecznienie, typ gleby, wielkość ogrodu), które są wymagane do generowania spersonalizowanych aranżacji. Widok jest zaimplementowany jako strona Astro z React island dla interaktywnego formularza.

**Główne funkcjonalności:**
- Link "Powrót do dashboard" na górze strony dla łatwej nawigacji
- Wyświetlanie formularza z 4 polami select
- Pobranie aktualnych wartości profilu (jeśli istnieją)
- Client-side walidacja wszystkich pól (wszystkie wymagane)
- Zapis zmian do bazy danych przez Supabase
- Optymistic update z rollback w przypadku błędu
- Toast notifications dla sukcesu i błędów
- Możliwość późniejszej edycji profilu

## 2. Routing widoku

**Ścieżka:** `/profile`  
**Plik:** `src/pages/profile.astro`  
**Typ:** Chroniona (wymaga autentykacji)  
**Middleware:** Sprawdza autentykację użytkownika przed renderowaniem

**Przekierowania:**
- Jeśli użytkownik nie jest zalogowany → `/login?returnUrl=/profile`
- Po zapisaniu profilu (opcjonalnie) → `/dashboard` lub pozostaje na `/profile` z toastem sukcesu
- Z `/auth/callback` (nowy użytkownik) → `/profile?returnUrl=/dashboard`

## 3. Struktura komponentów

```
ProfilePage.astro (Astro page)
├── Layout.astro (wspólny layout)
├── BackLink (link "Powrót do dashboard" - czysty HTML/Astro)
└── ProfileForm.tsx (React island - główny komponent formularza)
    ├── ProfileFormHeader (nagłówek: [ikona Leaf] Konfiguracja specyfiki ogrodu + opis dostosowany do specyfiki ogrodu)
    ├── ProfileFormContent (zawartość formularza)
    │   ├── FormField (pole formularza - wielokrotne)
    │   │   ├── Label (shadcn/ui)
    │   │   ├── Select (shadcn/ui)
    │   │   │   ├── SelectTrigger
    │   │   │   ├── SelectContent
    │   │   │   └── SelectItem (dla każdej opcji)
    │   │   └── FormErrorMessage (komunikat błędu)
    │   └── FormActions (przyciski akcji)
    │       ├── SubmitButton (przycisk "Zapisz")
    │       └── CancelButton (opcjonalnie, "Anuluj")
    └── ProfileFormSkeleton (loading state)
```

**Komponenty shadcn/ui:**
- `Form` - kontener formularza z react-hook-form
- `Label` - etykiety pól
- `Select` - pola select z opcjami
- `Button` - przyciski akcji
- `Skeleton` - loading state
- `Toast` (via sonner) - powiadomienia

## 4. Szczegóły komponentów

### ProfilePage.astro

**Opis komponentu:** Główna strona Astro renderująca widok profilu. Sprawdza autentykację użytkownika i przekazuje dane sesji do komponentu React.

**Główne elementy:**
- Import `Layout.astro` dla wspólnego layoutu
- Import `ProfileForm.tsx` jako React island
- Link "Powrót do dashboard" na górze strony (przed formularzem)
- Przekazanie `session` z `Astro.locals.session` do komponentu React
- Meta tagi SEO (opcjonalnie)
- Obsługa query params (`returnUrl`)

**Obsługiwane zdarzenia:** Brak (komponent Astro jest statyczny)

**BackLink (element Astro):**

**Opis komponentu:** Link nawigacyjny "Powrót do dashboard" umieszczony na górze strony przed formularzem profilu.

**Główne elementy:**
- Element `<a>` z href="/dashboard"
- Ikona strzałki w lewo (SVG inline)
- Tekst "Powrót do dashboard"
- Stylowanie: tekst szary, hover na ciemniejszy, transition-colors

**Obsługiwane zdarzenia:** Standardowa nawigacja HTML

**Obsługiwana walidacja:** Brak

**Typy:** Brak

---

**Warunki walidacji:**
- Sprawdzenie czy użytkownik jest zalogowany (via middleware)
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/profile`

**Typy:**
- `Session` z `@supabase/supabase-js` (przekazywany do React island)

**Propsy:** Brak (komponent Astro)

---

### ProfileForm.tsx

**Opis komponentu:** Główny React island zarządzający formularzem konfiguracji specyfiki ogrodu, walidacją, pobieraniem danych z API oraz zapisem zmian.

**Nagłówek formularza (CardHeader):**
- **Tytuł (CardTitle):** [ikona Leaf – ta sama co w QuickActions na dashboard] Konfiguracja specyfiki ogrodu
- **Opis (CardDescription):** Dostosowany do specyfiki ogrodu, np. „Uzupełnij specyfikę ogrodu. Dane są używane do generowania spersonalizowanych aranżacji.”

**Główne elementy:**
- `useState` dla wartości formularza (`formValues: UpdateProfileCommand`)
- `useState` dla błędów walidacji (`errors: Record<string, string>`)
- `useState` dla stanu ładowania (`isLoading: boolean`)
- `useState` dla stanu zapisywania (`isSaving: boolean`)
- `useState` dla stanu błędu (`error: ErrorResponseDTO | null`)
- `useState` dla flagi "dirty" (`isDirty: boolean`)
- `useEffect` do pobrania profilu przy mount
- `useSupabaseClient()` hook do inicjalizacji klienta Supabase
- `react-hook-form` (opcjonalnie) lub własna logika formularza
- `Form` (shadcn/ui) jako kontener formularza

**Obsługiwane zdarzenia:**
- `handleLoadProfile()` - pobranie profilu z API
- `handleFieldChange(field, value)` - aktualizacja wartości pola
- `handleSubmit()` - walidacja i zapis formularza
- `handleReset()` - reset formularza do wartości początkowych
- `handleCancel()` - anulowanie zmian (opcjonalnie)

**Obsługiwana walidacja:**
- Client-side walidacja wszystkich pól (wszystkie wymagane)
- Walidacja enum values (sprawdzenie czy wartość jest w dozwolonych wartościach)
- Walidacja onChange dla "dirty" fields (opcjonalnie)
- Walidacja onSubmit dla wszystkich pól
- Sprawdzenie czy wartości się zmieniły przed zapisem

**Typy:**
- `ProfileDTO` - pełny profil użytkownika
- `UpdateProfileCommand` - dane do aktualizacji profilu
- `ErrorResponseDTO` - typ dla błędów API
- `Session` - typ dla sesji użytkownika
- `ClimateZone`, `SunlightOption`, `SoilType`, `GardenSize` - typy enum

**Propsy:**
```typescript
interface ProfileFormProps {
  session: Session | null;
  returnUrl?: string; // opcjonalnie, dla przekierowania po zapisie
}
```

---

### FormField.tsx (wielokrotne użycie)

**Opis komponentu:** Komponent pola formularza używany dla każdego z 4 pól select. Zawiera label, select z opcjami oraz komunikat błędu.

**Główne elementy:**
- `Label` (shadcn/ui) z tekstem opisu pola
- `Select` (shadcn/ui) z opcjami
- `FormErrorMessage` - komunikat błędu walidacji (jeśli występuje)
- Placeholder tekst wyjaśniający wybór

**Obsługiwane zdarzenia:**
- `onValueChange(value)` - zmiana wartości selecta
- `onBlur()` - utrata focusu (dla walidacji)

**Obsługiwana walidacja:**
- Sprawdzenie czy pole jest wypełnione (required)
- Sprawdzenie czy wartość jest w dozwolonych wartościach enum
- Wyświetlenie komunikatu błędu pod selectem jeśli walidacja nie przechodzi

**Typy:**
- `ClimateZone` | `SunlightOption` | `SoilType` | `GardenSize` - wartość pola
- `string` - komunikat błędu

**Propsy:**
```typescript
interface FormFieldProps {
  label: string;
  name: 'climate_zone' | 'sunlight' | 'soil_type' | 'garden_size';
  value: string | null;
  options: readonly string[];
  optionLabels: Record<string, string>; // polskie etykiety dla opcji
  error?: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}
```

---

### ProfileFormSkeleton.tsx

**Opis komponentu:** Komponent wyświetlający skeleton loaders podczas ładowania profilu.

**Główne elementy:**
- `Skeleton` komponenty (shadcn/ui) dla każdego pola formularza
- `Skeleton` dla przycisku "Zapisz"

**Obsługiwane zdarzenia:** Brak

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:** Brak

## 5. Typy

### ProfileDTO

**Źródło:** `src/types.ts`  
**Opis:** Pełny profil użytkownika z preferencjami ogrodniczymi.

```typescript
export type ProfileDTO = Profile;
```

**Pola:**
- `id: string` - UUID użytkownika (z `auth.users`)
- `climate_zone: string | null` - Strefa klimatyczna (`'5a'`, `'5b'`, `'6a'`, `'6b'`, `'7a'`, `'7b'` lub `null`)
- `sunlight: string | null` - Nasłonecznienie (`'full_sun'`, `'partial_shade'`, `'full_shade'` lub `null`)
- `soil_type: string | null` - Typ gleby (`'clay'`, `'sandy'`, `'loam'`, `'universal'` lub `null`)
- `garden_size: string | null` - Wielkość ogrodu (`'small'`, `'medium'`, `'large'` lub `null`)
- `created_at: string` - Data utworzenia profilu (ISO 8601)
- `updated_at: string` - Data ostatniej aktualizacji (ISO 8601)

---

### UpdateProfileCommand

**Źródło:** `src/types.ts`  
**Opis:** Dane do aktualizacji profilu użytkownika. Wszystkie pola są opcjonalne.

```typescript
export interface UpdateProfileCommand {
  climate_zone?: ClimateZone;
  sunlight?: SunlightOption;
  soil_type?: SoilType;
  garden_size?: GardenSize;
}
```

**Pola:**
- `climate_zone?: ClimateZone` - Strefa klimatyczna (opcjonalna)
- `sunlight?: SunlightOption` - Nasłonecznienie (opcjonalne)
- `soil_type?: SoilType` - Typ gleby (opcjonalny)
- `garden_size?: GardenSize` - Wielkość ogrodu (opcjonalna)

**Uwaga:** W formularzu wszystkie pola są wymagane (client-side walidacja), ale w API wszystkie są opcjonalne.

---

### ClimateZone

**Źródło:** `src/types.ts`  
**Opis:** Typ dla strefy klimatycznej.

```typescript
export const CLIMATE_ZONES = ["5a", "5b", "6a", "6b", "7a", "7b"] as const;
export type ClimateZone = (typeof CLIMATE_ZONES)[number];
```

**Wartości:**
- `"5a"`, `"5b"`, `"6a"`, `"6b"`, `"7a"`, `"7b"`

---

### SunlightOption

**Źródło:** `src/types.ts`  
**Opis:** Typ dla nasłonecznienia.

```typescript
export const SUNLIGHT_OPTIONS = ["full_sun", "partial_shade", "full_shade"] as const;
export type SunlightOption = (typeof SUNLIGHT_OPTIONS)[number];
```

**Wartości:**
- `"full_sun"` - Pełne słońce
- `"partial_shade"` - Półcień
- `"full_shade"` - Cień

---

### SoilType

**Źródło:** `src/types.ts`  
**Opis:** Typ dla typu gleby.

```typescript
export const SOIL_TYPES = ["clay", "sandy", "loam", "universal"] as const;
export type SoilType = (typeof SOIL_TYPES)[number];
```

**Wartości:**
- `"clay"` - Gliniasta
- `"sandy"` - Piaszczysta
- `"loam"` - Próchniczna
- `"universal"` - Uniwersalna

---

### GardenSize

**Źródło:** `src/types.ts`  
**Opis:** Typ dla wielkości ogrodu.

```typescript
export const GARDEN_SIZES = ["small", "medium", "large"] as const;
export type GardenSize = (typeof GARDEN_SIZES)[number];
```

**Wartości:**
- `"small"` - Mały (<50m²)
- `"medium"` - Średni (50-200m²)
- `"large"` - Duży (>200m²)

---

### ErrorResponseDTO

**Źródło:** `src/types.ts`  
**Opis:** Standardowa struktura odpowiedzi błędu z API.

```typescript
export interface ErrorResponseDTO {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}
```

**Pola:**
- `error: string` - Komunikat błędu
- `code?: string` - Kod błędu (opcjonalny)
- `details?: Record<string, unknown>` - Dodatkowe szczegóły (opcjonalne)

---

### ViewModel: ProfileFormState

**Opis:** Niestandardowy typ ViewModel dla komponentu `ProfileForm`, zawierający stan formularza.

```typescript
interface ProfileFormState {
  formValues: UpdateProfileCommand;
  initialValues: UpdateProfileCommand;
  errors: Record<string, string>;
  isDirty: boolean;
  isValid: boolean;
  isLoading: boolean;
  isSaving: boolean;
}
```

**Pola:**
- `formValues: UpdateProfileCommand` - Aktualne wartości formularza
- `initialValues: UpdateProfileCommand` - Początkowe wartości (dla porównania i resetu)
- `errors: Record<string, string>` - Błędy walidacji dla każdego pola
- `isDirty: boolean` - Flaga wskazująca czy formularz został zmodyfikowany
- `isValid: boolean` - Flaga wskazująca czy formularz jest poprawny
- `isLoading: boolean` - Flaga stanu ładowania profilu
- `isSaving: boolean` - Flaga stanu zapisywania zmian

---

### ViewModel: FormFieldOption

**Opis:** Niestandardowy typ ViewModel dla opcji w polu select, zawierający wartość i polską etykietę.

```typescript
interface FormFieldOption {
  value: string;
  label: string;
  description?: string; // opcjonalny opis dla tooltip
}
```

**Pola:**
- `value: string` - Wartość enum (np. `"full_sun"`)
- `label: string` - Polska etykieta (np. `"Pełne słońce"`)
- `description?: string` - Opcjonalny opis wyjaśniający wybór

## 6. Zarządzanie stanem

### Stan lokalny w ProfileForm.tsx

Komponent `ProfileForm` zarządza stanem lokalnym za pomocą React hooks:

```typescript
const [formValues, setFormValues] = useState<UpdateProfileCommand>({
  climate_zone: undefined,
  sunlight: undefined,
  soil_type: undefined,
  garden_size: undefined,
});
const [initialValues, setInitialValues] = useState<UpdateProfileCommand>({});
const [errors, setErrors] = useState<Record<string, string>>({});
const [isDirty, setIsDirty] = useState<boolean>(false);
const [isLoading, setIsLoading] = useState<boolean>(true);
const [isSaving, setIsSaving] = useState<boolean>(false);
const [error, setError] = useState<ErrorResponseDTO | null>(null);
```

### Custom Hook: useProfileForm

**Opis:** Opcjonalny custom hook do zarządzania logiką formularza profilu, który można wyodrębnić z komponentu `ProfileForm` dla lepszej reużywalności.

**Funkcjonalność:**
- Pobieranie profilu użytkownika z API
- Zarządzanie wartościami formularza
- Walidacja pól formularza
- Zapis zmian do API
- Optymistic update z rollback w przypadku błędu

**Typ zwracany:**
```typescript
interface UseProfileFormReturn {
  formValues: UpdateProfileCommand;
  errors: Record<string, string>;
  isDirty: boolean;
  isValid: boolean;
  isLoading: boolean;
  isSaving: boolean;
  error: ErrorResponseDTO | null;
  loadProfile: () => Promise<void>;
  updateField: (field: keyof UpdateProfileCommand, value: string | undefined) => void;
  validateField: (field: keyof UpdateProfileCommand) => string | null;
  validateForm: () => boolean;
  submitForm: () => Promise<void>;
  resetForm: () => void;
}
```

**Użycie:**
```typescript
const {
  formValues,
  errors,
  isDirty,
  isValid,
  isLoading,
  isSaving,
  error,
  loadProfile,
  updateField,
  validateField,
  validateForm,
  submitForm,
  resetForm,
} = useProfileForm(session);
```

### Funkcje pomocnicze do walidacji

**Funkcja `validateProfileField`:**
```typescript
const validateProfileField = (
  field: keyof UpdateProfileCommand,
  value: string | undefined
): string | null => {
  if (!value) {
    return 'To pole jest wymagane';
  }
  
  // Walidacja enum values
  switch (field) {
    case 'climate_zone':
      if (!CLIMATE_ZONES.includes(value as ClimateZone)) {
        return 'Nieprawidłowa strefa klimatyczna';
      }
      break;
    case 'sunlight':
      if (!SUNLIGHT_OPTIONS.includes(value as SunlightOption)) {
        return 'Nieprawidłowe nasłonecznienie';
      }
      break;
    case 'soil_type':
      if (!SOIL_TYPES.includes(value as SoilType)) {
        return 'Nieprawidłowy typ gleby';
      }
      break;
    case 'garden_size':
      if (!GARDEN_SIZES.includes(value as GardenSize)) {
        return 'Nieprawidłowa wielkość ogrodu';
      }
      break;
  }
  
  return null;
};
```

## 7. Integracja API

### 3.1 Get User Profile

**Endpoint:** Supabase client  
**Method:** `GET`  
**Description:** Retrieves the authenticated user's profile

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single()
```

**Request:**
- `userId: string` - UUID użytkownika (pobierany z `session.user.id`)

**Response (Success - 200 OK):**
```typescript
ProfileDTO // Pełny profil użytkownika
```

**Response (Empty - 404 Not Found):**
- Profil nie istnieje (nie powinno się zdarzyć dzięki triggerowi)

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `404 Not Found` - Profile not found (should not happen due to trigger)
- `500 Internal Server Error` - Database error

**Obsługa w komponencie:**
```typescript
const loadProfile = async () => {
  setIsLoading(true);
  setError(null);
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    
    if (error) throw error;
    
    // Ustawienie wartości formularza
    setFormValues({
      climate_zone: data.climate_zone || undefined,
      sunlight: data.sunlight || undefined,
      soil_type: data.soil_type || undefined,
      garden_size: data.garden_size || undefined,
    });
    
    setInitialValues({
      climate_zone: data.climate_zone || undefined,
      sunlight: data.sunlight || undefined,
      soil_type: data.soil_type || undefined,
      garden_size: data.garden_size || undefined,
    });
  } catch (err) {
    setError({
      error: err instanceof Error ? err.message : 'Failed to load profile',
      code: 'LOAD_ERROR',
    });
  } finally {
    setIsLoading(false);
  }
};
```

---

### 3.2 Update User Profile

**Endpoint:** Supabase client  
**Method:** `PATCH`  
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

**Request:**
- `userId: string` - UUID użytkownika (pobierany z `session.user.id`)
- `UpdateProfileCommand` - Dane do aktualizacji (wszystkie pola opcjonalne)

**Request Body:**
```typescript
UpdateProfileCommand // { climate_zone?, sunlight?, soil_type?, garden_size? }
```

**Validation Rules:**
- `climate_zone`: Must be one of: `'5a'`, `'5b'`, `'6a'`, `'6b'`, `'7a'`, `'7b'` (optional)
- `sunlight`: Must be one of: `'full_sun'`, `'partial_shade'`, `'full_shade'` (optional)
- `soil_type`: Must be one of: `'clay'`, `'sandy'`, `'loam'`, `'universal'` (optional)
- `garden_size`: Must be one of: `'small'`, `'medium'`, `'large'` (optional)
- All fields are optional in update request
- CHECK constraints enforced at database level

**Response (Success - 200 OK):**
```typescript
ProfileDTO // Zaktualizowany profil
```

**Error Responses:**
- `400 Bad Request` - Invalid enum value (CHECK constraint violation)
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Attempting to update another user's profile
- `500 Internal Server Error` - Database error

**Obsługa w komponencie (z optymistic update):**
```typescript
const submitForm = async () => {
  // Walidacja przed zapisem
  if (!validateForm()) {
    toast.error('Wypełnij wszystkie pola');
    return;
  }
  
  setIsSaving(true);
  setError(null);
  
  // Optymistic update - zapisanie początkowych wartości dla rollbacku
  const previousValues = { ...initialValues };
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('profiles')
      .update({
        climate_zone: formValues.climate_zone,
        sunlight: formValues.sunlight,
        soil_type: formValues.soil_type,
        garden_size: formValues.garden_size,
      })
      .eq('id', user.id)
      .select()
      .single();
    
    if (error) throw error;
    
    // Aktualizacja początkowych wartości
    setInitialValues({
      climate_zone: data.climate_zone || undefined,
      sunlight: data.sunlight || undefined,
      soil_type: data.soil_type || undefined,
      garden_size: data.garden_size || undefined,
    });
    
    setIsDirty(false);
    toast.success('Profil zapisany pomyślnie');
    
    // Opcjonalnie: przekierowanie po zapisie
    if (returnUrl) {
      setTimeout(() => {
        window.location.href = returnUrl;
      }, 1000);
    }
  } catch (err) {
    // Rollback optymistic update
    setFormValues(previousValues);
    setError({
      error: err instanceof Error ? err.message : 'Failed to save profile',
      code: 'SAVE_ERROR',
    });
    toast.error('Nie udało się zapisać profilu');
  } finally {
    setIsSaving(false);
  }
};
```

## 8. Interakcje użytkownika

### 8.1 Otwarcie strony profilu

**Akcja:** Użytkownik otwiera `/profile`  
**Rezultat:**
1. Middleware sprawdza autentykację
2. Jeśli brak sesji → przekierowanie do `/login?returnUrl=/profile`
3. Jeśli sesja istnieje → renderowanie formularza
4. `ProfileForm` pobiera profil użytkownika
5. Wyświetlenie formularza z aktualnymi wartościami (jeśli istnieją) lub pustymi polami

**Obsługa:**
- `useEffect` w `ProfileForm` wywołuje `loadProfile()` przy mount
- Skeleton loaders są wyświetlane podczas ładowania

---

### 8.2 Zmiana wartości pola select

**Akcja:** Użytkownik wybiera wartość w polu select  
**Rezultat:**
1. Wartość pola jest aktualizowana w stanie formularza
2. Flaga `isDirty` jest ustawiana na `true`
3. Walidacja pola jest wykonywana (onChange)
4. Jeśli błąd → wyświetlenie komunikatu błędu pod selectem
5. Jeśli poprawnie → usunięcie komunikatu błędu

**Obsługa:**
```typescript
const handleFieldChange = (field: keyof UpdateProfileCommand, value: string) => {
  setFormValues(prev => ({ ...prev, [field]: value }));
  setIsDirty(true);
  
  // Walidacja onChange
  const error = validateProfileField(field, value);
  if (error) {
    setErrors(prev => ({ ...prev, [field]: error }));
  } else {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[field];
      return newErrors;
    });
  }
};
```

---

### 8.3 Kliknięcie przycisku "Zapisz"

**Akcja:** Użytkownik klika przycisk "Zapisz"  
**Rezultat:**
1. Walidacja wszystkich pól formularza
2. Jeśli błędy → wyświetlenie komunikatów błędów pod polami
3. Jeśli poprawnie → optymistic update + API call
4. Toast "Profil zapisany pomyślnie" po sukcesie
5. Opcjonalnie: przekierowanie do `returnUrl` (jeśli podane)

**Obsługa:**
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  
  // Walidacja wszystkich pól
  const allErrors: Record<string, string> = {};
  let isValid = true;
  
  (Object.keys(formValues) as Array<keyof UpdateProfileCommand>).forEach(field => {
    const error = validateProfileField(field, formValues[field]);
    if (error) {
      allErrors[field] = error;
      isValid = false;
    }
  });
  
  if (!isValid) {
    setErrors(allErrors);
    toast.error('Wypełnij wszystkie pola poprawnie');
    return;
  }
  
  await submitForm();
};
```

---

### 8.4 Kliknięcie przycisku "Anuluj" (opcjonalnie)

**Akcja:** Użytkownik klika przycisk "Anuluj"  
**Rezultat:**
1. Reset formularza do początkowych wartości
2. Usunięcie wszystkich błędów walidacji
3. Ustawienie `isDirty` na `false`
4. Opcjonalnie: przekierowanie do poprzedniej strony

**Obsługa:**
```typescript
const handleCancel = () => {
  setFormValues(initialValues);
  setErrors({});
  setIsDirty(false);
  
  // Opcjonalnie: przekierowanie
  if (returnUrl) {
    window.location.href = returnUrl;
  }
};
```

---

### 8.5 Próba zapisu z nieprawidłowymi danymi

**Akcja:** Użytkownik próbuje zapisać formularz z pustymi lub nieprawidłowymi polami  
**Rezultat:**
1. Walidacja wykrywa błędy
2. Wyświetlenie komunikatów błędów pod polami z błędami
3. Scroll do pierwszego pola z błędem
4. Toast "Wypełnij wszystkie pola poprawnie"
5. Formularz nie jest zapisywany

**Obsługa:**
- Walidacja przed zapisem
- Scroll do pierwszego pola z błędem: `document.getElementById(fieldName)?.scrollIntoView()`

---

### 8.6 Próba opuszczenia strony z niezapisanych zmian

**Akcja:** Użytkownik próbuje opuścić stronę gdy `isDirty === true`  
**Rezultat:**
1. Wyświetlenie potwierdzenia (opcjonalnie, przez `beforeunload`)
2. Jeśli użytkownik potwierdza → opuszczenie strony
3. Jeśli użytkownik anuluje → pozostanie na stronie

**Obsługa:**
```typescript
useEffect(() => {
  const handleBeforeUnload = (e: BeforeUnloadEvent) => {
    if (isDirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  };
  
  window.addEventListener('beforeunload', handleBeforeUnload);
  return () => window.removeEventListener('beforeunload', handleBeforeUnload);
}, [isDirty]);
```

## 9. Warunki i walidacja

### 9.1 Walidacja autentykacji

**Warunek:** Użytkownik musi być zalogowany  
**Weryfikacja:** Middleware sprawdza `Astro.locals.session`  
**Komponent:** `ProfilePage.astro`  
**Wpływ na UI:**
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/profile`
- Jeśli sesja istnieje → renderowanie formularza

---

### 9.2 Walidacja wymaganych pól (client-side)

**Warunek:** Wszystkie 4 pola muszą być wypełnione  
**Weryfikacja:** Client-side walidacja przed zapisem  
**Komponenty:** `ProfileForm`, `FormField`  
**Wpływ na UI:**
- Jeśli pole jest puste → wyświetlenie komunikatu błędu "To pole jest wymagane" pod selectem
- Przycisk "Zapisz" jest zablokowany (`disabled`) jeśli formularz nie jest poprawny
- Select ma czerwony border jeśli występuje błąd

**Implementacja:**
```typescript
const validateProfileField = (
  field: keyof UpdateProfileCommand,
  value: string | undefined
): string | null => {
  if (!value) {
    return 'To pole jest wymagane';
  }
  return null;
};
```

---

### 9.3 Walidacja enum values (client-side)

**Warunek:** Wartości pól muszą być w dozwolonych wartościach enum  
**Weryfikacja:** Client-side walidacja sprawdzająca czy wartość jest w tablicy dozwolonych wartości  
**Komponenty:** `ProfileForm`, `FormField`  
**Wpływ na UI:**
- Jeśli wartość nie jest w dozwolonych → wyświetlenie komunikatu błędu "Nieprawidłowa wartość"
- Select ma czerwony border jeśli występuje błąd

**Implementacja:**
```typescript
const validateProfileField = (
  field: keyof UpdateProfileCommand,
  value: string | undefined
): string | null => {
  if (!value) {
    return 'To pole jest wymagane';
  }
  
  switch (field) {
    case 'climate_zone':
      if (!CLIMATE_ZONES.includes(value as ClimateZone)) {
        return 'Nieprawidłowa strefa klimatyczna';
      }
      break;
    // ... podobnie dla innych pól
  }
  
  return null;
};
```

---

### 9.4 Walidacja enum values (server-side)

**Warunek:** Wartości pól muszą być w dozwolonych wartościach enum (CHECK constraint w bazie)  
**Weryfikacja:** Supabase CHECK constraint  
**Komponent:** API endpoint (Supabase)  
**Wpływ na UI:**
- Jeśli walidacja nie przechodzi → błąd 400 Bad Request
- Toast "Nieprawidłowa wartość w polu [nazwa pola]"
- Rollback optymistic update (przywrócenie poprzednich wartości)

---

### 9.5 Walidacja uprawnień użytkownika

**Warunek:** Użytkownik może edytować tylko swój profil  
**Weryfikacja:** RLS (Row Level Security) w Supabase  
**Komponenty:** Wszystkie operacje CRUD  
**Wpływ na UI:**
- RLS automatycznie filtruje zapytania, więc użytkownik może edytować tylko swój profil
- Jeśli próba edycji profilu innego użytkownika → błąd 403 Forbidden
- Toast "Brak uprawnień do wykonania tej operacji"

---

### 9.6 Walidacja istnienia profilu

**Warunek:** Profil musi istnieć dla zalogowanego użytkownika  
**Weryfikacja:** Sprawdzenie czy profil istnieje w odpowiedzi API  
**Komponent:** `ProfileForm`  
**Wpływ na UI:**
- Jeśli profil nie istnieje (nie powinno się zdarzyć dzięki triggerowi) → wyświetlenie komunikatu błędu
- Sugestia utworzenia profilu (automatycznie przez trigger przy rejestracji)

---

### 9.7 Walidacja zmian w formularzu

**Warunek:** Formularz powinien być zapisywany tylko jeśli wartości się zmieniły  
**Weryfikacja:** Porównanie `formValues` z `initialValues`  
**Komponent:** `ProfileForm`  
**Wpływ na UI:**
- Jeśli wartości się nie zmieniły → przycisk "Zapisz" może być wyłączony lub wyświetlony komunikat "Brak zmian do zapisania"
- Flaga `isDirty` kontroluje czy formularz został zmodyfikowany

**Implementacja:**
```typescript
const hasChanges = useMemo(() => {
  return JSON.stringify(formValues) !== JSON.stringify(initialValues);
}, [formValues, initialValues]);
```

## 10. Obsługa błędów

### 10.1 Błąd autentykacji (401 Unauthorized)

**Scenariusz:** Użytkownik nie jest zalogowany lub sesja wygasła  
**Obsługa:**
- Middleware przekierowuje do `/login?returnUrl=/profile`
- Toast "Sesja wygasła. Zaloguj się ponownie" (jeśli wyświetlony przed przekierowaniem)

**Implementacja:**
```typescript
if (error?.code === 'PGRST301' || error?.message.includes('JWT')) {
  window.location.href = `/login?returnUrl=/profile`;
  return;
}
```

---

### 10.2 Błąd pobierania profilu (500 Internal Server Error)

**Scenariusz:** Błąd bazy danych podczas pobierania profilu  
**Obsługa:**
- Wyświetlenie komunikatu błędu w komponencie
- Przycisk "Spróbuj ponownie" do retry
- Toast "Nie udało się załadować profilu"

**Implementacja:**
```typescript
if (error) {
  setError({
    error: 'Nie udało się załadować profilu',
    code: 'LOAD_ERROR',
    details: { originalError: error },
  });
  toast.error('Nie udało się załadować profilu');
}
```

---

### 10.3 Błąd walidacji enum (400 Bad Request)

**Scenariusz:** Wartość pola nie spełnia wymagań CHECK constraint  
**Obsługa:**
- Toast "Nieprawidłowa wartość w polu [nazwa pola]"
- Rollback optymistic update (przywrócenie poprzednich wartości)
- Wyświetlenie komunikatu błędu pod odpowiednim polem

**Implementacja:**
```typescript
if (error?.code === '23514') { // CHECK constraint violation
  const field = error.details?.field as keyof UpdateProfileCommand;
  setErrors(prev => ({
    ...prev,
    [field]: 'Nieprawidłowa wartość',
  }));
  toast.error(`Nieprawidłowa wartość w polu ${getFieldLabel(field)}`);
  // Rollback
  setFormValues(initialValues);
}
```

---

### 10.4 Błąd uprawnień (403 Forbidden)

**Scenariusz:** Użytkownik próbuje edytować profil innego użytkownika  
**Obsługa:**
- Toast "Brak uprawnień do wykonania tej operacji"
- RLS automatycznie blokuje zapytania, więc ten błąd nie powinien wystąpić w normalnych warunkach

**Implementacja:**
```typescript
if (error?.code === '42501') { // Insufficient privilege
  toast.error('Brak uprawnień do wykonania tej operacji');
  return;
}
```

---

### 10.5 Profil nie istnieje (404 Not Found)

**Scenariusz:** Profil użytkownika nie istnieje (nie powinno się zdarzyć dzięki triggerowi)  
**Obsługa:**
- Toast "Profil nie został znaleziony. Utwórz profil."
- Sugestia utworzenia profilu (automatycznie przez trigger przy rejestracji)

**Implementacja:**
```typescript
if (error?.code === 'PGRST116') { // Not found
  setError({
    error: 'Profil nie został znaleziony',
    code: 'NOT_FOUND',
  });
  toast.error('Profil nie został znaleziony. Utwórz profil.');
}
```

---

### 10.6 Błąd sieci (Network Error)

**Scenariusz:** Brak połączenia z internetem lub timeout  
**Obsługa:**
- Toast "Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie."
- Przycisk "Spróbuj ponownie" do retry
- Wyświetlenie komunikatu błędu w komponencie

**Implementacja:**
```typescript
if (error?.message.includes('network') || error?.message.includes('timeout')) {
  toast.error('Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie.');
  setError({
    error: 'Błąd połączenia',
    code: 'NETWORK_ERROR',
  });
}
```

---

### 10.7 Obsługa przypadków brzegowych

**Profil częściowo wypełniony:**
- Formularz wyświetla istniejące wartości w odpowiednich polach
- Puste pola są wyświetlane jako "Wybierz..." (placeholder)

**Brak zmian w formularzu:**
- Przycisk "Zapisz" może być wyłączony jeśli `!isDirty`
- Toast "Brak zmian do zapisania" jeśli próba zapisu bez zmian

**Równoczesna edycja profilu:**
- Ostatnia zmiana wygrywa (optymistic update)
- Toast "Profil został zaktualizowany" po sukcesie

**Błąd podczas zapisu:**
- Rollback optymistic update
- Przywrócenie poprzednich wartości w formularzu
- Toast z komunikatem błędu

## 11. Kroki implementacji

### Krok 1: Utworzenie strony Astro

1. Utworzyć plik `src/pages/profile.astro`
2. Zaimportować `Layout.astro`
3. Sprawdzić autentykację użytkownika (via `Astro.locals.session`)
4. Przekazać `session` i `returnUrl` (z query params) do komponentu React
5. Dodać meta tagi SEO (opcjonalnie)

---

### Krok 2: Utworzenie komponentu ProfileForm.tsx

1. Utworzyć plik `src/components/ProfileForm.tsx`
2. Zaimportować wymagane zależności:
   - `useState`, `useEffect`, `useMemo` z React
   - `useSupabaseClient` hook (lub utworzyć własny)
   - Typy: `ProfileDTO`, `UpdateProfileCommand`, `ErrorResponseDTO`, `Session`
   - Typy enum: `ClimateZone`, `SunlightOption`, `SoilType`, `GardenSize`
   - Stałe: `CLIMATE_ZONES`, `SUNLIGHT_OPTIONS`, `SOIL_TYPES`, `GARDEN_SIZES`
   - Komponenty shadcn/ui: `Form`, `Label`, `Select`, `Button`, `Skeleton`, `Card`, `CardHeader`, `CardTitle`, `CardDescription`
   - Ikona: `Leaf` (lucide-react) – ta sama co w QuickActions na dashboard
   - `useToast()` hook do wyświetlania powiadomień
3. Zaimplementować stan komponentu:
   - `formValues`, `initialValues`, `errors`, `isDirty`, `isLoading`, `isSaving`, `error`
4. Zaimplementować funkcję `loadProfile()` do pobrania profilu
5. Zaimplementować `useEffect` do wywołania `loadProfile()` przy mount
6. Zaimplementować funkcje:
   - `handleFieldChange()` - aktualizacja wartości pola
   - `validateProfileField()` - walidacja pojedynczego pola
   - `validateForm()` - walidacja całego formularza
   - `submitForm()` - zapis formularza z optymistic update
   - `resetForm()` - reset formularza
7. Zaimplementować renderowanie:
   - Loading state: `ProfileFormSkeleton`
   - Error state: komunikat błędu z przyciskiem retry
   - Success state: `Card` z `CardHeader` (ikona Leaf + „Konfiguracja specyfiki ogrodu” w CardTitle, CardDescription z opisem dostosowanym do specyfiki ogrodu), formularz z polami select

---

### Krok 3: Utworzenie komponentu FormField.tsx

1. Utworzyć plik `src/components/FormField.tsx` (lub zaimplementować inline w `ProfileForm`)
2. Zaimportować komponenty shadcn/ui: `Label`, `Select`, `FormErrorMessage`
3. Zaimplementować renderowanie:
   - `Label` z tekstem opisu pola
   - `Select` z opcjami (wartości enum + polskie etykiety)
   - `FormErrorMessage` z komunikatem błędu (jeśli występuje)
4. Dodać placeholder teksty wyjaśniające każdy wybór
5. Dodać obsługę `onValueChange` i `onBlur`

---

### Krok 4: Utworzenie mapowania opcji enum na polskie etykiety

1. Utworzyć plik `src/lib/utils/profile.ts` z funkcjami:
   - `getClimateZoneLabel(zone: ClimateZone): string` - mapowanie stref klimatycznych
   - `getSunlightLabel(option: SunlightOption): string` - mapowanie nasłonecznienia
   - `getSoilTypeLabel(type: SoilType): string` - mapowanie typu gleby
   - `getGardenSizeLabel(size: GardenSize): string` - mapowanie wielkości ogrodu
2. Utworzyć stałe z opcjami i etykietami:
   ```typescript
   export const CLIMATE_ZONE_OPTIONS: FormFieldOption[] = [
     { value: '5a', label: '5a' },
     { value: '5b', label: '5b' },
     // ...
   ];
   ```

---

### Krok 5: Integracja z Supabase

1. Utworzyć hook `useSupabaseClient()` (jeśli nie istnieje) w `src/lib/hooks/useSupabaseClient.ts`
2. Zaimplementować funkcje API w `ProfileForm.tsx`:
   - `loadProfile()` - GET `/profiles`
   - `submitForm()` - PATCH `/profiles`
3. Dodać obsługę błędów dla każdej funkcji
4. Zaimplementować optymistic update z rollback w przypadku błędu

---

### Krok 6: Implementacja walidacji

1. Zaimplementować funkcję `validateProfileField()` w `ProfileForm.tsx`
2. Zaimplementować funkcję `validateForm()` sprawdzającą wszystkie pola
3. Dodać walidację onChange dla "dirty" fields (opcjonalnie)
4. Dodać walidację onSubmit dla wszystkich pól
5. Dodać scroll do pierwszego pola z błędem po walidacji

---

### Krok 7: Integracja Toast notifications

1. Dodać `Toaster` (sonner) do `Layout.astro` (jeśli jeszcze nie dodany)
2. Użyć `useToast()` hook w `ProfileForm.tsx` do wyświetlania powiadomień
3. Dodać toasty dla:
   - Sukces: "Profil zapisany pomyślnie"
   - Błąd: "Nie udało się zapisać profilu", "Wypełnij wszystkie pola poprawnie"
   - Info: "Brak zmian do zapisania" (jeśli próba zapisu bez zmian)

---

### Krok 8: Implementacja optymistic update

1. Zaimplementować zapisanie początkowych wartości przed zapisem
2. Zaktualizować stan formularza natychmiast po kliknięciu "Zapisz"
3. Wykonać API call w tle
4. Jeśli sukces → zaktualizować `initialValues`
5. Jeśli błąd → rollback do poprzednich wartości + toast z błędem

---

### Krok 9: Styling i responsywność

1. Dodać Tailwind CSS classes dla:
   - Layout formularza (grid lub flex)
   - Pola select z odpowiednimi stylami
   - Komunikaty błędów (czerwony kolor)
   - Przyciski akcji
   - Responsive breakpoints
2. Dodać animacje (opcjonalnie):
   - Fade-in dla formularza
   - Pulse animation dla skeleton loaders
   - Transition dla komunikatów błędów

---

### Krok 10: Dostępność (a11y)

1. Dodać ARIA labels dla:
   - Pól select: `aria-label="Wybierz strefę klimatyczną"`
   - Przycisku "Zapisz": `aria-label="Zapisz specyfikę ogrodu"`
2. Dodać `aria-describedby` dla komunikatów błędów
3. Dodać `aria-invalid` dla pól z błędami
4. Dodać keyboard navigation:
   - Tab order
   - Enter do zapisu formularza
   - ESC do anulowania (jeśli przycisk "Anuluj" istnieje)
5. Dodać focus management (focus na pierwszym polu z błędem po walidacji)

---

### Krok 11: Obsługa beforeunload (opcjonalnie)

1. Zaimplementować `useEffect` z `beforeunload` event listener
2. Wyświetlić potwierdzenie jeśli `isDirty === true`
3. Dodać cleanup w `useEffect` return

---

### Krok 12: Testowanie manualne

1. Przetestować wszystkie scenariusze użytkownika:
   - Otwarcie profilu z istniejącymi wartościami
   - Otwarcie profilu z pustym profilem
   - Zmiana wartości pól
   - Zapis formularza
   - Walidacja błędów (puste pola, nieprawidłowe wartości)
   - Obsługa błędów (brak połączenia, błędy API)
2. Przetestować responsywność na różnych urządzeniach
3. Przetestować dostępność (keyboard navigation, screen reader)

---

### Krok 13: Code review i poprawki

1. Przeprowadzić code review
2. Naprawić znalezione błędy i problemy
3. Zoptymalizować kod jeśli potrzebne
4. Upewnić się, że wszystkie wymagania z PRD są spełnione
