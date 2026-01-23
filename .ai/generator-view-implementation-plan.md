# Plan implementacji widoku Generator

## 1. Przegląd

Widok Generator (`/generate`) to kluczowy widok aplikacji GardenPlanner AI, który umożliwia użytkownikom generowanie spersonalizowanych planów ogrodowych przy użyciu AI (OpenRouter API z modelem liquid/lfm-2.5-1.2b-thinking:free). Widok wymaga autentykacji oraz kompletnego profilu użytkownika (wszystkie 4 pola preferencji ogrodniczych muszą być wypełnione).

**Główne funkcjonalności:**
- Pole tekstowe do opisu oczekiwań użytkownika (min 20, max 5000 znaków)
- Walidacja kompletności profilu przed generowaniem
- Generowanie planu przez AI z wyświetlaniem stanów ładowania
- Możliwość anulowania długotrwałego generowania
- Wyświetlanie wygenerowanego planu w formacie markdown
- Zapisywanie wygenerowanego planu do bazy danych

## 2. Routing widoku

**Ścieżka:** `/generate`  
**Plik:** `src/pages/generate.astro`  
**Typ:** Chroniona (wymaga autentykacji i kompletnego profilu)  
**Middleware:** Sprawdza autentykację przed renderowaniem

**Ochrona:**
- Middleware (`src/middleware.ts`) weryfikuje sesję użytkownika
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/generate`
- Client-side sprawdzenie kompletności profilu (dodatkowa walidacja)

## 3. Struktura komponentów

```
generate.astro (Astro page)
├── Layout.astro (wrapper)
│   └── GeneratorForm (React island - główny komponent)
│       ├── ProfileStatusAlert (React component - warunkowy)
│       ├── TextareaWithCounter (React component)
│       ├── GenerateButton (React component)
│       ├── LoadingState (React component - warunkowy)
│       │   ├── SkeletonLoader
│       │   ├── ProgressIndicator
│       │   └── CancelButton
│       ├── PlanPreview (React component - warunkowy)
│       │   └── MarkdownRenderer (React component)
│       └── SavePlanButton (React component - warunkowy, sticky na mobile)
```

**Hierarchia komponentów:**
1. **`generate.astro`** - Główna strona Astro (SSR)
2. **`GeneratorForm`** - React island z całą logiką formularza
3. **Komponenty pomocnicze** - ProfileStatusAlert, TextareaWithCounter, LoadingState, PlanPreview, SavePlanButton

## 4. Szczegóły komponentów

### 4.1 generate.astro

**Opis komponentu:** Główna strona Astro renderująca widok generatora. Wykorzystuje SSR do sprawdzenia autentykacji i przekazania danych sesji do komponentu React.

**Główne elementy:**
- Import `Layout.astro` dla spójnego layoutu aplikacji
- Import `GeneratorForm` jako React island
- Przekazanie danych sesji i profilu (jeśli dostępne) do komponentu React

**Obsługiwane zdarzenia:** Brak (komponent statyczny Astro)

**Obsługiwana walidacja:** Brak (walidacja w komponencie React)

**Typy:**
- `SessionDTO` - sesja użytkownika z middleware
- `ProfileDTO` - profil użytkownika (opcjonalnie pobrany server-side)

**Propsy:** Brak (komponent strony Astro)

### 4.2 GeneratorForm (React island)

**Opis komponentu:** Główny komponent React zarządzający całą logiką formularza generowania planu. Obsługuje walidację, wywołania API, stany ładowania i wyświetlanie wyników.

**Główne elementy:**
- `ProfileStatusAlert` - alert informujący o niekompletnym profilu
- `TextareaWithCounter` - pole tekstowe z licznikiem znaków
- `GenerateButton` - przycisk generowania z disabled state
- `LoadingState` - stan ładowania z możliwością anulowania
- `PlanPreview` - podgląd wygenerowanego planu
- `SavePlanButton` - przycisk zapisu planu (sticky na mobile)

**Obsługiwane zdarzenia:**
- `onChange` - walidacja długości inputu w czasie rzeczywistym
- `onSubmit` - walidacja i wywołanie API generowania
- `onCancel` - anulowanie generowania (AbortController)
- `onSave` - zapisanie planu do bazy danych
- `onProfileCheck` - sprawdzenie kompletności profilu przy mount

**Obsługiwana walidacja:**
- Długość `user_input`: min 20 znaków, max 5000 znaków (client-side)
- Kompletność profilu: wszystkie 4 pola muszą być wypełnione (client-side + server-side)
- Trim whitespace przed walidacją
- Sprawdzenie czy input nie jest pusty po trim

**Typy:**
- `GeneratePlanCommand` - request do API (`user_input: string`)
- `GeneratePlanResponseDTO` - response z API (`title: string`, `plan: string`)
- `ProfileDTO` - profil użytkownika
- `CompleteProfile` - type guard dla kompletnego profilu
- `ErrorResponseDTO` - błędy z API
- `ProfileIncompleteErrorDTO` - błąd niekompletnego profilu

**Propsy:**
```typescript
interface GeneratorFormProps {
  initialProfile?: ProfileDTO | null;
  session?: SessionDTO | null;
}
```

### 4.3 ProfileStatusAlert (React component)

**Opis komponentu:** Komponent wyświetlający alert informujący użytkownika o niekompletnym profilu. Pokazuje się tylko gdy profil nie jest kompletny.

**Główne elementy:**
- `Alert` z shadcn/ui (variant: "destructive" lub "warning")
- Ikona ostrzegawcza
- Komunikat tekstowy z linkiem do `/profile`
- Przycisk/link "Uzupełnij profil"

**Obsługiwane zdarzenia:**
- `onClick` - przekierowanie do `/profile`

**Obsługiwana walidacja:** Brak (tylko wyświetlanie)

**Typy:**
- `ProfileDTO` - profil do sprawdzenia kompletności

**Propsy:**
```typescript
interface ProfileStatusAlertProps {
  profile: ProfileDTO | null;
  isComplete: boolean;
}
```

### 4.4 TextareaWithCounter (React component)

**Opis komponentu:** Pole tekstowe z licznikiem znaków i wizualnym feedbackiem (zmiana koloru przy zbliżeniu do limitu).

**Główne elementy:**
- `Textarea` z shadcn/ui
- Licznik znaków (aktualna długość / max długość)
- Wizualny feedback kolorowy:
  - Zielony: < 80% limitu
  - Żółty: 80-95% limitu
  - Czerwony: > 95% limitu
- Placeholder z przykładowymi promptami

**Obsługiwane zdarzenia:**
- `onChange` - aktualizacja licznika i walidacja w czasie rzeczywistym
- `onBlur` - walidacja po opuszczeniu pola

**Obsługiwana walidacja:**
- Min 20 znaków (po trim)
- Max 5000 znaków
- Nie może być pusty po trim

**Typy:**
- `string` - wartość textarea

**Propsy:**
```typescript
interface TextareaWithCounterProps {
  value: string;
  onChange: (value: string) => void;
  onValidationChange?: (isValid: boolean) => void;
  placeholder?: string;
  disabled?: boolean;
  minLength?: number;
  maxLength?: number;
}
```

### 4.5 GenerateButton (React component)

**Opis komponentu:** Przycisk generowania planu z disabled state gdy warunki nie są spełnione.

**Główne elementy:**
- `Button` z shadcn/ui
- Ikona ładowania (spinner) podczas generowania
- Tekst zmieniający się w zależności od stanu

**Obsługiwane zdarzenia:**
- `onClick` - wywołanie funkcji generowania

**Obsługiwana walidacja:** Brak (disabled state zamiast walidacji)

**Typy:** Brak (tylko callback)

**Propsy:**
```typescript
interface GenerateButtonProps {
  onClick: () => void;
  disabled: boolean;
  isLoading: boolean;
}
```

### 4.6 LoadingState (React component)

**Opis komponentu:** Komponent wyświetlający stan ładowania podczas generowania planu. Zawiera skeleton loader, progress indicator i możliwość anulowania.

**Główne elementy:**
- `Skeleton` z shadcn/ui dla obszaru wyniku
- Progress indicator (opcjonalnie z procentami)
- Przycisk "Anuluj" z AbortController
- Komunikaty postępu (opcjonalnie)

**Obsługiwane zdarzenia:**
- `onCancel` - anulowanie generowania (AbortController.abort())

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:**
```typescript
interface LoadingStateProps {
  onCancel: () => void;
  progress?: number; // opcjonalnie 0-100
  message?: string; // opcjonalny komunikat postępu
}
```

### 4.7 PlanPreview (React component)

**Opis komponentu:** Komponent wyświetlający wygenerowany plan w formacie markdown z sanitizacją HTML.

**Główne elementy:**
- `MarkdownRenderer` - renderowanie markdown do HTML
- Sanitizacja HTML (dompurify)
- Stylowanie z Tailwind dla elementów markdown

**Obsługiwane zdarzenia:** Brak (tylko wyświetlanie)

**Obsługiwana walidacja:** Brak (dane już zwalidowane przez API)

**Typy:**
- `GeneratePlanResponseDTO` - wygenerowany plan

**Propsy:**
```typescript
interface PlanPreviewProps {
  plan: string; // markdown content
  title: string;
}
```

### 4.8 MarkdownRenderer (React component)

**Opis komponentu:** Komponent renderujący markdown do HTML z sanitizacją.

**Główne elementy:**
- Biblioteka markdown parser (np. `react-markdown` lub `marked`)
- `dompurify` do sanitizacji HTML
- Stylowanie elementów markdown (nagłówki, listy, akapity, etc.)

**Obsługiwane zdarzenia:** Brak

**Obsługiwana walidacja:** Sanitizacja HTML

**Typy:**
- `string` - markdown content

**Propsy:**
```typescript
interface MarkdownRendererProps {
  content: string;
}
```

### 4.9 SavePlanButton (React component)

**Opis komponentu:** Przycisk zapisu planu, widoczny na górze i na dole wyniku. Sticky na mobile.

**Główne elementy:**
- `Button` z shadcn/ui
- Ikona zapisu
- Loading state podczas zapisu
- Toast notification po zapisie

**Obsługiwane zdarzenia:**
- `onClick` - zapis planu do bazy danych

**Obsługiwana walidacja:** Brak (plan już wygenerowany i zwalidowany)

**Typy:**
- `CreatePlanCommand` - dane do zapisu (`title`, `user_input`, `ai_response`)

**Propsy:**
```typescript
interface SavePlanButtonProps {
  plan: GeneratePlanResponseDTO;
  userInput: string;
  onSave: (command: CreatePlanCommand) => Promise<void>;
  isLoading?: boolean;
  sticky?: boolean; // dla mobile
}
```

## 5. Typy

### 5.1 Typy DTO (z `src/types.ts`)

**GeneratePlanCommand:**
```typescript
interface GeneratePlanCommand {
  user_input: string; // min 20, max 5000 znaków
}
```

**GeneratePlanResponseDTO:**
```typescript
interface GeneratePlanResponseDTO {
  title: string; // 3-100 znaków
  plan: string; // max 50000 znaków, markdown format
}
```

**CreatePlanCommand:**
```typescript
type CreatePlanCommand = {
  title: string;
  user_input: string;
  ai_response: string;
};
```

**ProfileDTO:**
```typescript
type ProfileDTO = {
  id: string;
  climate_zone: ClimateZone | null;
  sunlight: SunlightOption | null;
  soil_type: SoilType | null;
  garden_size: GardenSize | null;
  created_at: string;
  updated_at: string;
};
```

**CompleteProfile:**
```typescript
type CompleteProfile = ProfileDTO & {
  climate_zone: NonNullable<ProfileDTO["climate_zone"]>;
  sunlight: NonNullable<ProfileDTO["sunlight"]>;
  soil_type: NonNullable<ProfileDTO["soil_type"]>;
  garden_size: NonNullable<ProfileDTO["garden_size"]>;
};
```

**ErrorResponseDTO:**
```typescript
interface ErrorResponseDTO {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}
```

**ProfileIncompleteErrorDTO:**
```typescript
interface ProfileIncompleteErrorDTO extends ErrorResponseDTO {
  missing_fields: Array<"climate_zone" | "sunlight" | "soil_type" | "garden_size">;
}
```

### 5.2 Typy ViewModel (lokalne dla komponentu)

**GeneratorFormState:**
```typescript
interface GeneratorFormState {
  userInput: string;
  isValid: boolean;
  isGenerating: boolean;
  generatedPlan: GeneratePlanResponseDTO | null;
  error: ErrorResponseDTO | null;
  profile: ProfileDTO | null;
  isProfileComplete: boolean;
  isSaving: boolean;
}
```

**CharacterCounterState:**
```typescript
interface CharacterCounterState {
  current: number;
  max: number;
  percentage: number; // 0-100
  color: "green" | "yellow" | "red";
}
```

### 5.3 Stałe walidacji (z `src/types.ts`)

```typescript
const USER_INPUT_CONSTRAINTS = {
  MIN_LENGTH: 20,
  MAX_LENGTH: 5000,
} as const;

const TITLE_CONSTRAINTS = {
  MIN_LENGTH: 3,
  MAX_LENGTH: 100,
} as const;

const AI_RESPONSE_CONSTRAINTS = {
  MAX_LENGTH: 50000,
} as const;
```

## 6. Zarządzanie stanem

### 6.1 Stan lokalny komponentu

Widok wykorzystuje lokalny stan React (`useState`, `useReducer`) w komponencie `GeneratorForm`:

**Stany:**
- `userInput` - wartość pola tekstowego
- `isValid` - czy input spełnia warunki walidacji
- `isGenerating` - czy trwa generowanie planu
- `generatedPlan` - wygenerowany plan (null jeśli nie wygenerowano)
- `error` - błąd z API (null jeśli brak błędu)
- `profile` - profil użytkownika
- `isProfileComplete` - czy profil jest kompletny
- `isSaving` - czy trwa zapisywanie planu
- `abortController` - AbortController dla anulowania generowania

### 6.2 Custom hook: `useProfileCheck`

**Cel:** Sprawdzenie kompletności profilu przy mount komponentu i po zmianach.

**Implementacja:**
```typescript
function useProfileCheck(supabase: SupabaseClient, userId: string) {
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function checkProfile() {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error || !data) {
        setProfile(null);
        setIsComplete(false);
        setIsLoading(false);
        return;
      }

      setProfile(data);
      setIsComplete(isProfileComplete(data));
      setIsLoading(false);
    }

    checkProfile();
  }, [supabase, userId]);

  return { profile, isComplete, isLoading };
}
```

### 6.3 Custom hook: `usePlanGeneration`

**Cel:** Zarządzanie procesem generowania planu z obsługą anulowania.

**Implementacja:**
```typescript
function usePlanGeneration() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);

  const generate = async (
    userInput: string,
    profile: CompleteProfile
  ): Promise<GeneratePlanResponseDTO | null> => {
    setIsGenerating(true);
    setError(null);

    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_input: userInput }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData: ErrorResponseDTO = await response.json();
        setError(errorData);
        return null;
      }

      const data: GeneratePlanResponseDTO = await response.json();
      return data;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError({ error: 'Generowanie anulowane' });
        return null;
      }
      setError({ error: 'Błąd podczas generowania planu' });
      return null;
    } finally {
      setIsGenerating(false);
      setAbortController(null);
    }
  };

  const cancel = () => {
    if (abortController) {
      abortController.abort();
    }
  };

  return { generate, cancel, isGenerating, error };
}
```

## 7. Integracja API

### 7.1 Endpoint: POST /api/generate

**Integracja z OpenRouter API:**
- Używa usługi `OpenRouterService` z `src/lib/services/openrouter.service.ts`
- Model: `liquid/lfm-2.5-1.2b-thinking:free` (domyślny)
- Komunikaty: system message (instrukcje) + user message (oczekiwania użytkownika)
- Response format: JSON Schema dla strukturyzowanej odpowiedzi
- Parametry modelu: temperature 0.7, max_tokens 2000

**Request:**
```typescript
const request: GeneratePlanCommand = {
  user_input: string; // min 20, max 5000 znaków
};
```

**Response (200 OK):**
```typescript
const response: GeneratePlanResponseDTO = {
  title: string; // 3-100 znaków
  plan: string; // max 50000 znaków, markdown
};
```

**Error Responses:**
- `400 Bad Request` - walidacja inputu lub niekompletny profil
- `401 Unauthorized` - brak sesji lub nieprawidłowy klucz OpenRouter API
- `402 Payment Required` - przekroczony quota OpenRouter
- `404 Not Found` - profil nie istnieje
- `429 Too Many Requests` - przekroczony rate limit (aplikacja lub OpenRouter)
- `500 Internal Server Error` - błąd generowania AI
- `504 Gateway Timeout` - timeout AI (>30s)

### 7.2 Endpoint: POST /plans (Supabase)

**Request:**
```typescript
const request: CreatePlanCommand = {
  title: string;
  user_input: string;
  ai_response: string;
};
```

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .insert({
    title: command.title,
    user_input: command.user_input,
    ai_response: command.ai_response,
  })
  .select()
  .single();
```

**Response (201 Created):**
```typescript
const response: PlanDetailsDTO = {
  id: string; // UUID
  user_id: string;
  title: string;
  user_input: string;
  ai_response: string;
  created_at: string;
  updated_at: string;
};
```

### 7.3 Endpoint: GET /profiles (Supabase)

**Implementation:**
```typescript
const { data, error } = await supabase
  .from('profiles')
  .select('*')
  .eq('id', userId)
  .single();
```

**Response (200 OK):**
```typescript
const response: ProfileDTO = {
  id: string;
  climate_zone: ClimateZone | null;
  sunlight: SunlightOption | null;
  soil_type: SoilType | null;
  garden_size: GardenSize | null;
  created_at: string;
  updated_at: string;
};
```

## 8. Interakcje użytkownika

### 8.1 Wpisanie opisu ogrodu

**Akcja:** Użytkownik wpisuje tekst w textarea

**Reakcja:**
- Licznik znaków aktualizuje się w czasie rzeczywistym
- Kolor licznika zmienia się w zależności od długości:
  - < 4000 znaków: zielony
  - 4000-4750 znaków: żółty
  - > 4750 znaków: czerwony
- Walidacja długości (min 20, max 5000)
- Przycisk "Generuj plan" jest disabled jeśli input < 20 znaków

### 8.2 Kliknięcie "Generuj plan"

**Akcja:** Użytkownik klika przycisk "Generuj plan"

**Reakcja:**
1. Walidacja inputu (client-side)
2. Sprawdzenie kompletności profilu (client-side)
3. Jeśli wszystko OK:
   - Przycisk zmienia się na loading state
   - Wyświetla się `LoadingState` z skeleton loader
   - Wywołanie API `/api/generate`
   - Progress indicator (opcjonalnie)
   - Możliwość anulowania
4. Po otrzymaniu odpowiedzi:
   - Ukrycie `LoadingState`
   - Wyświetlenie `PlanPreview` z wygenerowanym planem
   - Wyświetlenie `SavePlanButton` (na górze i na dole)

### 8.3 Anulowanie generowania

**Akcja:** Użytkownik klika "Anuluj" podczas generowania

**Reakcja:**
- AbortController przerywa request
- Ukrycie `LoadingState`
- Przywrócenie formularza do stanu początkowego
- Toast notification: "Generowanie anulowane"

### 8.4 Kliknięcie "Zapisz plan"

**Akcja:** Użytkownik klika "Zapisz plan"

**Reakcja:**
1. Przycisk zmienia się na loading state
2. Wywołanie Supabase INSERT do tabeli `plans`
3. Po sukcesie:
   - Toast notification: "Plan zapisany pomyślnie"
   - Przekierowanie do `/plans/[id]` (szczegóły zapisanego planu)
4. Po błędzie:
   - Toast notification z komunikatem błędu
   - Przycisk wraca do normalnego stanu

### 8.5 Sprawdzenie profilu przy mount

**Akcja:** Komponent montuje się

**Reakcja:**
- Wywołanie `useProfileCheck` hook
- Jeśli profil niekompletny:
   - Wyświetlenie `ProfileStatusAlert`
   - Disabled przycisk "Generuj plan"
   - Link do `/profile` w alercie

## 9. Warunki i walidacja

### 9.1 Walidacja client-side

**Długość user_input:**
- Min: 20 znaków (po trim)
- Max: 5000 znaków
- Sprawdzenie w czasie rzeczywistym (onChange)
- Sprawdzenie przed wysłaniem (onSubmit)

**Kompletność profilu:**
- Wszystkie 4 pola muszą być wypełnione:
  - `climate_zone` !== null
  - `sunlight` !== null
  - `soil_type` !== null
  - `garden_size` !== null
- Sprawdzenie przy mount komponentu
- Sprawdzenie przed wysłaniem requestu

**Warunki dla przycisku "Generuj plan":**
- `userInput.length >= 20` (po trim)
- `userInput.length <= 5000`
- `isProfileComplete === true`
- `isGenerating === false`

### 9.2 Walidacja server-side

**Endpoint `/api/generate`:**
- Walidacja autentykacji (401 jeśli brak sesji)
- Walidacja `user_input` (Zod schema):
  - String
  - Min 20 znaków (po trim)
  - Max 5000 znaków
- Walidacja kompletności profilu (400 jeśli niekompletny)
- Rate limiting (429 jeśli przekroczony)

**Endpoint POST `/plans` (Supabase):**
- RLS policy: `auth.uid() = user_id`
- CHECK constraints:
  - `title`: min 3, max 100 znaków
  - `user_input`: non-empty
  - `ai_response`: non-empty

### 9.3 Wpływ walidacji na stan UI

**Niekompletny profil:**
- `ProfileStatusAlert` widoczny
- `GenerateButton` disabled
- `TextareaWithCounter` enabled (użytkownik może wpisać input)

**Nieprawidłowy input (< 20 znaków):**
- `GenerateButton` disabled
- Licznik znaków pokazuje błąd (czerwony kolor)
- Komunikat walidacji pod textarea (opcjonalnie)

**Prawidłowy input i profil:**
- `GenerateButton` enabled
- `ProfileStatusAlert` ukryty
- Możliwość generowania planu

## 10. Obsługa błędów

### 10.1 Błędy walidacji (400 Bad Request)

**Scenariusz:** Input za krótki/za długi lub niekompletny profil

**Obsługa:**
- Wyświetlenie komunikatu błędu w `ErrorResponseDTO`
- Toast notification z komunikatem
- Jeśli niekompletny profil: wyświetlenie `ProfileStatusAlert` z `missing_fields`
- Przycisk pozostaje disabled

**Kod:**
```typescript
if (response.status === 400) {
  const error: ErrorResponseDTO | ProfileIncompleteErrorDTO = await response.json();
  if ('missing_fields' in error) {
    // Profil niekompletny
    setError(error);
    setIsProfileComplete(false);
  } else {
    // Błąd walidacji inputu
    setError(error);
  }
}
```

### 10.2 Błąd autentykacji (401 Unauthorized)

**Scenariusz:** Sesja wygasła podczas korzystania

**Obsługa:**
- Przekierowanie do `/login?returnUrl=/generate`
- Zapisanie `returnUrl` w localStorage przed przekierowaniem

### 10.3 Rate limit (429 Too Many Requests)

**Scenariusz:** Przekroczony limit generowania planów

**Obsługa:**
- Toast notification: "Zbyt wiele żądań. Spróbuj ponownie za X minut"
- Wyświetlenie `retry_after` z response
- Przycisk "Generuj plan" disabled do czasu wygaśnięcia limitu
- Timer odliczający czas do możliwości ponownej próby

### 10.4 Timeout AI (504 Gateway Timeout)

**Scenariusz:** Generowanie trwa dłużej niż 30 sekund

**Obsługa:**
- Toast notification: "Request timeout. Please try again with a shorter description."
- Sugestia skrócenia opisu
- Możliwość ponownej próby

### 10.5 Błąd generowania (500 Internal Server Error)

**Scenariusz:** Błąd po stronie serwera lub OpenRouter API

**Obsługa:**
- Toast notification: "Failed to generate plan. Please try again."
- Przycisk "Spróbuj ponownie" w `ErrorState`
- Logowanie błędu (bez wrażliwych danych)
- Obsługa błędów OpenRouter (OpenRouterError, OpenRouterAuthError, OpenRouterQuotaError, itp.)

### 10.5.1 Błąd autoryzacji OpenRouter (401)

**Scenariusz:** Nieprawidłowy lub wygasły klucz OpenRouter API

**Obsługa:**
- Logowanie błędu po stronie serwera
- Toast notification: "AI service configuration error."
- Kod błędu: `AI_CONFIG_ERROR`

### 10.5.2 Przekroczony quota OpenRouter (402)

**Scenariusz:** Przekroczony limit płatności/quota na koncie OpenRouter

**Obsługa:**
- Toast notification: "AI service quota exceeded. Please contact support."
- Kod błędu: `AI_QUOTA_EXCEEDED`

### 10.6 Błąd sieciowy (offline)

**Scenariusz:** Brak połączenia z internetem

**Obsługa:**
- Wykrycie offline (`navigator.onLine`)
- Alert: "Brak połączenia z internetem"
- Przycisk "Spróbuj ponownie" po powrocie online

### 10.7 Błąd zapisu planu

**Scenariusz:** Błąd podczas zapisywania do bazy danych

**Obsługa:**
- Toast notification z komunikatem błędu
- Przycisk "Zapisz plan" wraca do normalnego stanu
- Możliwość ponownej próby

## 11. Integracja z OpenRouter API

### 11.1 Struktura komunikatów

**System Message:**
Zawiera instrukcje dla modelu AI dotyczące:
- Roli eksperta od projektowania ogrodów
- Formatowania odpowiedzi (JSON z title i plan)
- Wymagań dotyczących treści (język polski, szczegółowość, praktyczność)
- Informacji o profilu użytkownika (strefa klimatyczna, nasłonecznienie, typ gleby, wielkość)

**User Message:**
Zawiera oczekiwania użytkownika (user_input) - opis tego, jakiego ogrodu użytkownik oczekuje.

### 11.2 Response Format (JSON Schema)

Używa `response_format` z JSON Schema do wymuszenia strukturyzowanej odpowiedzi:

```typescript
{
  type: "json_schema",
  json_schema: {
    name: "garden_plan",
    strict: true,
    schema: {
      type: "object",
      properties: {
        title: {
          type: "string",
          minLength: 3,
          maxLength: 100
        },
        plan: {
          type: "string"
        }
      },
      required: ["title", "plan"],
      additionalProperties: false
    }
  }
}
```

### 11.3 Parametry modelu

- `temperature`: 0.7 (balans między kreatywnością a spójnością)
- `max_tokens`: 2000 (wystarczająco dla szczegółowego planu)
- `model`: `google/gemini-2.5-pro` (domyślny)

### 11.4 Obsługa błędów OpenRouter

Endpoint `/api/generate` obsługuje następujące błędy z OpenRouter:
- `OpenRouterAuthError` (401) → `AI_CONFIG_ERROR` (500)
- `OpenRouterQuotaError` (402) → `AI_QUOTA_EXCEEDED` (500)
- `OpenRouterRateLimitError` (429) → `RATE_LIMIT_EXCEEDED` (429)
- `OpenRouterTimeoutError` → `AI_TIMEOUT` (504)
- `OpenRouterError` (inne) → `AI_GENERATION_FAILED` (500)

## 12. Kroki implementacji

### Krok 1: Utworzenie strony Astro

**Zadania:**
1. Utwórz `src/pages/generate.astro`
2. Zaimportuj `Layout.astro`
3. Zaimportuj `GeneratorForm` jako React island
4. Przekaż dane sesji z `locals.session` (jeśli dostępne)

**Pliki do utworzenia:**
- `src/pages/generate.astro`

### Krok 2: Utworzenie komponentu GeneratorForm

**Zadania:**
1. Utwórz `src/components/GeneratorForm.tsx`
2. Zaimplementuj podstawową strukturę komponentu
3. Dodaj import Supabase client
4. Zaimplementuj podstawowy stan (useState)

**Pliki do utworzenia:**
- `src/components/GeneratorForm.tsx`

**Zależności:**
```bash
npm install @supabase/supabase-js
```

### Krok 3: Implementacja custom hook useProfileCheck

**Zadania:**
1. Utwórz `src/hooks/useProfileCheck.ts` (lub w komponencie)
2. Zaimplementuj logikę sprawdzania profilu
3. Użyj `isProfileComplete` type guard z `src/types.ts`

**Pliki do utworzenia:**
- `src/hooks/useProfileCheck.ts` (opcjonalnie, może być w komponencie)

### Krok 4: Implementacja komponentu ProfileStatusAlert

**Zadania:**
1. Utwórz `src/components/ProfileStatusAlert.tsx`
2. Użyj komponentu `Alert` z shadcn/ui
3. Dodaj link do `/profile`
4. Warunkowe renderowanie na podstawie `isProfileComplete`

**Pliki do utworzenia:**
- `src/components/ProfileStatusAlert.tsx`

**Zależności:**
```bash
npx shadcn@latest add alert
```

### Krok 5: Implementacja komponentu TextareaWithCounter

**Zadania:**
1. Utwórz `src/components/TextareaWithCounter.tsx`
2. Użyj komponentu `Textarea` z shadcn/ui
3. Zaimplementuj licznik znaków z kolorowym feedbackiem
4. Dodaj walidację w czasie rzeczywistym
5. Dodaj placeholder z przykładowymi promptami

**Pliki do utworzenia:**
- `src/components/TextareaWithCounter.tsx`

**Zależności:**
```bash
npx shadcn@latest add textarea
```

### Krok 6: Implementacja komponentu GenerateButton

**Zadania:**
1. Utwórz `src/components/GenerateButton.tsx` (lub inline w GeneratorForm)
2. Użyj komponentu `Button` z shadcn/ui
3. Dodaj disabled state
4. Dodaj loading state z spinnerem

**Pliki do utworzenia:**
- `src/components/GenerateButton.tsx` (opcjonalnie)

**Zależności:**
```bash
npx shadcn@latest add button
```

### Krok 7: Implementacja custom hook usePlanGeneration

**Zadania:**
1. Utwórz `src/hooks/usePlanGeneration.ts` (lub w komponencie)
2. Zaimplementuj funkcję `generate` z AbortController
3. Zaimplementuj funkcję `cancel`
4. Obsługa błędów z API

**Pliki do utworzenia:**
- `src/hooks/usePlanGeneration.ts` (opcjonalnie)

### Krok 8: Implementacja komponentu LoadingState

**Zadania:**
1. Utwórz `src/components/LoadingState.tsx`
2. Użyj komponentu `Skeleton` z shadcn/ui
3. Dodaj progress indicator (opcjonalnie)
4. Dodaj przycisk "Anuluj"

**Pliki do utworzenia:**
- `src/components/LoadingState.tsx`

**Zależności:**
```bash
npx shadcn@latest add skeleton
```

### Krok 9: Implementacja komponentu MarkdownRenderer

**Zadania:**
1. Utwórz `src/components/MarkdownRenderer.tsx`
2. Zainstaluj bibliotekę markdown (np. `react-markdown`)
3. Zainstaluj `dompurify` do sanitizacji
4. Zaimplementuj renderowanie z sanitizacją
5. Dodaj stylowanie z Tailwind

**Pliki do utworzenia:**
- `src/components/MarkdownRenderer.tsx`

**Zależności:**
```bash
npm install react-markdown dompurify @types/dompurify
```

### Krok 10: Implementacja komponentu PlanPreview

**Zadania:**
1. Utwórz `src/components/PlanPreview.tsx`
2. Użyj `MarkdownRenderer` do renderowania planu
3. Dodaj tytuł planu
4. Dodaj stylowanie layoutu

**Pliki do utworzenia:**
- `src/components/PlanPreview.tsx`

### Krok 11: Implementacja komponentu SavePlanButton

**Zadania:**
1. Utwórz `src/components/SavePlanButton.tsx`
2. Użyj komponentu `Button` z shadcn/ui
3. Zaimplementuj zapis do Supabase
4. Dodaj loading state
5. Dodaj sticky positioning na mobile
6. Integracja z toast notifications

**Pliki do utworzenia:**
- `src/components/SavePlanButton.tsx`

**Zależności:**
```bash
npx shadcn@latest add sonner  # dla toast notifications
```

### Krok 12: Integracja z OpenRouter API w endpoint /api/generate

**Zadania:**
1. Zaktualizuj `src/pages/api/generate.ts` aby używał `OpenRouterService`
2. Utwórz funkcję `buildSystemMessage()` do budowania komunikatu systemowego
3. Utwórz funkcję `buildUserMessage()` do budowania komunikatu użytkownika
4. Skonfiguruj `response_format` z JSON Schema
5. Dodaj obsługę błędów OpenRouter
6. Zaktualizuj parsowanie odpowiedzi (JSON z response.content)

**Pliki do modyfikacji:**
- `src/pages/api/generate.ts`

**Zależności:**
- `src/lib/services/openrouter.service.ts` (już utworzony)

**Przykład integracji:**
```typescript
import { OpenRouterService } from "@/lib/services/openrouter.service";
import {
  OpenRouterError,
  OpenRouterTimeoutError,
  OpenRouterRateLimitError,
  OpenRouterAuthError,
  OpenRouterQuotaError
} from "@/lib/services/openrouter.service";

// W funkcji POST:
const openRouterService = new OpenRouterService();

const systemMessage = buildSystemMessage(profile);
const userMessage = buildUserMessage(user_input);

const response = await openRouterService.chat({
  messages: [
    { role: "system", content: systemMessage },
    { role: "user", content: userMessage }
  ],
  model: "liquid/lfm-2.5-1.2b-thinking:free",
  responseFormat: {
    type: "json_schema",
    json_schema: {
      name: "garden_plan",
      strict: true,
      schema: {
        type: "object",
        properties: {
          title: { type: "string", minLength: 3, maxLength: 100 },
          plan: { type: "string" }
        },
        required: ["title", "plan"],
        additionalProperties: false
      }
    }
  },
  modelParams: {
    temperature: 0.7,
    max_tokens: 2000
  }
});

// Parsuj JSON z odpowiedzi
const planData = JSON.parse(response.content);
```

### Krok 13: Integracja wszystkich komponentów w GeneratorForm

**Zadania:**
1. Połącz wszystkie komponenty w `GeneratorForm`
2. Zaimplementuj przepływ danych między komponentami
3. Dodaj obsługę błędów
4. Dodaj routing po zapisaniu planu

**Pliki do modyfikacji:**
- `src/components/GeneratorForm.tsx`

### Krok 14: Dodanie stylowania i responsywności

**Zadania:**
1. Dodaj Tailwind classes dla layoutu
2. Zaimplementuj responsywność (mobile-first)
3. Dodaj sticky positioning dla `SavePlanButton` na mobile
4. Stylowanie elementów markdown

**Pliki do modyfikacji:**
- Wszystkie komponenty React
- `src/components/MarkdownRenderer.tsx` (stylowanie markdown)

### Krok 14: Testy i weryfikacja

**Zadania:**
1. Przetestuj wszystkie scenariusze użytkownika
2. Przetestuj obsługę błędów
3. Przetestuj responsywność
4. Przetestuj dostępność (keyboard navigation, ARIA)
5. Weryfikacja zgodności z PRD

### Krok 16: Dokumentacja i optymalizacja

**Zadania:**
1. Dodaj komentarze w kodzie
2. Zoptymalizuj wydajność (lazy loading, memoization)
3. Weryfikacja zgodności z tech stack
4. Finalna weryfikacja przed merge
