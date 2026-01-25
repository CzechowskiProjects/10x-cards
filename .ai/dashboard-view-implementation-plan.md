# Plan implementacji widoku Dashboard

## 1. Przegląd

Widok "Dashboard" (`/dashboard`) to chroniona strona aplikacji GardenPlanner AI, która służy jako centralny punkt nawigacji dla zalogowanych użytkowników. Widok wyświetla status specyfiki ogrodu (kompletny/niekompletny), opcjonalne szybkie statystyki (liczba zapisanych planów) oraz szybkie linki do głównych funkcji aplikacji: generatora aranżacji, Style / aranżacje ogrodu i Specyfika ogrodu. Widok jest zaimplementowany jako strona Astro z React islands dla interaktywnych komponentów.

**Główne funkcjonalności:**
- Wyświetlanie statusu profilu użytkownika z wizualnymi wskaźnikami (ikony, kolory)
- **Wyświetlanie danych konta użytkownika (email, nazwa użytkownika)**
- **Edycja danych konta (zmiana emaila, hasła, nazwy użytkownika) przez dialogi modalne**
- Alert z linkiem do profilu jeśli profil niekompletny
- Szybkie linki do kluczowych funkcji aplikacji
- Opcjonalne podsumowanie planów (liczba zapisanych planów)
- Responsywny layout z wyraźnymi sekcjami
- Middleware sprawdzający autentykację przed renderowaniem

## 2. Routing widoku

**Ścieżka:** `/dashboard`  
**Plik:** `src/pages/dashboard.astro`  
**Typ:** Chroniona (wymaga autentykacji)  
**Middleware:** Sprawdza autentykację użytkownika przed renderowaniem

**Przekierowania:**
- Jeśli użytkownik nie jest zalogowany → `/login?returnUrl=/dashboard`
- Po zalogowaniu (z `/auth/callback`) → `/dashboard` (lub `returnUrl` z localStorage)

## 3. Struktura komponentów

```
Dashboard.astro (Astro page)
├── Layout.astro (wspólny layout)
└── DashboardContent (główna zawartość)
    ├── DashboardHeader (nagłówek z tytułem)
    ├── ProfileStatusCard.tsx (React island - status profilu)
    │   ├── ProfileStatusIndicator (ikona statusu)
    │   ├── ProfileStatusMessage (komunikat)
    │   └── ProfileStatusAlert (alert jeśli niekompletny)
    ├── QuickActions.tsx (React island - szybkie linki)
    │   ├── QuickActionCard (karta z linkiem)
    │   │   ├── QuickActionIcon (ikona akcji)
    │   │   ├── QuickActionTitle (tytuł)
    │   │   └── QuickActionDescription (opis)
    │   └── QuickActionGrid (grid z kartami)
    └── PlansSummary.tsx (React island - podsumowanie planów, opcjonalnie)
        ├── PlansSummaryCard (karta z liczbą planów)
        ├── PlansSummarySkeleton (loading state)
        └── RecentPlansList (lista ostatnich 3 planów, opcjonalnie)
```

**Komponenty shadcn/ui:**
- `Card` - kontener dla kart statusu i akcji
- `Button` - przyciski i linki
- `Alert` - alert dla niekompletnego profilu
- `Skeleton` - loading state
- `Badge` - badge dla liczby planów (opcjonalnie)
- **`Dialog` - modalne okna dialogowe dla edycji danych konta**
- **`Input` - pola formularzy (email, hasło, nazwa użytkownika)**
- **`Label` - etykiety pól formularzy**

## 4. Szczegóły komponentów

### Dashboard.astro

**Opis komponentu:** Główna strona Astro renderująca widok dashboard. Sprawdza autentykację użytkownika i przekazuje dane sesji do komponentów React.

**Główne elementy:**
- Import `Layout.astro` dla wspólnego layoutu
- Import React islands: `ProfileStatusCard`, `QuickActions`, `PlansSummary`
- Przekazanie `session` z `Astro.locals.session` do komponentów React
- Meta tagi SEO (opcjonalnie)
- Struktura layoutu z sekcjami

**Obsługiwane zdarzenia:** Brak (komponent Astro jest statyczny)

**Warunki walidacji:**
- Sprawdzenie czy użytkownik jest zalogowany (via middleware)
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/dashboard`

**Typy:**
- `Session` z `@supabase/supabase-js` (przekazywany do React islands)

**Propsy:** Brak (komponent Astro)

---

### ProfileStatusCard.tsx

**Opis komponentu:** React island wyświetlający status profilu użytkownika (kompletny/niekompletny) z wizualnymi wskaźnikami, alertem jeśli profil wymaga uzupełnienia, oraz **sekcję danych konta z możliwością edycji emaila, hasła i nazwy użytkownika**.

**Główne elementy:**
- `useState` dla profilu (`profile: ProfileDTO | null`)
- `useState` dla stanu ładowania (`isLoading: boolean`)
- `useState` dla stanu błędu (`error: ErrorResponseDTO | null`)
- **`useState` dla aktualnego emaila użytkownika (`currentUserEmail: string`)**
- **`useState` dla stanów dialogów edycji (`isEditNameOpen`, `isEditEmailOpen`, `isEditPasswordOpen`)**
- **`useState` dla wartości formularzy (`newDisplayName`, `newEmail`, `newPassword`, `confirmPassword`)**
- **`useState` dla stanów zapisywania (`isSavingName`, `isSavingEmail`, `isSavingPassword`)**
- `useEffect` do pobrania profilu przy mount
- `useSupabaseClient()` hook do inicjalizacji klienta Supabase
- Funkcja `isProfileComplete()` do sprawdzenia kompletności profilu
- `Card` (shadcn/ui) jako kontener
- **`Dialog` (shadcn/ui) dla modalnych formularzy edycji**
- **`Input` (shadcn/ui) dla pól formularzy**
- **`Label` (shadcn/ui) dla etykiet pól**
- Ikony (lucide-react): `CheckCircle2` (kompletny), `AlertCircle` (niekompletny), **`Mail`, `User`, `Lock`, `Pencil`**

**Obsługiwane zdarzenia:**
- `handleLoadProfile()` - pobranie profilu z API
- `handleCompleteProfile()` - przekierowanie do `/profile`
- **`handleSaveDisplayName()` - zapisanie nowej nazwy użytkownika do tabeli `profiles`**
- **`handleSaveEmail()` - zmiana emaila przez `supabase.auth.updateUser()` (wysyła link potwierdzający)**
- **`handleSavePassword()` - zmiana hasła przez `supabase.auth.updateUser()`**

**Obsługiwana walidacja:**
- Sprawdzenie kompletności profilu przez `isProfileComplete()`
- Sprawdzenie czy wszystkie wymagane pola są wypełnione: `climate_zone`, `sunlight`, `soil_type`, `garden_size`
- **Walidacja formatu emaila (regex)**
- **Walidacja długości hasła (min. 6 znaków)**
- **Walidacja zgodności haseł (newPassword === confirmPassword)**

**Typy:**
- `ProfileDTO` - pełny profil użytkownika
- `ProfileCompletenessDTO` - status kompletności profilu
- `ErrorResponseDTO` - typ dla błędów API
- `Session` - typ dla sesji użytkownika
- `CompleteProfile` - type guard dla kompletnego profilu

**Propsy:**
```typescript
interface ProfileStatusCardProps {
  session: Session | null;
}
```

**Sekcja danych konta:**
Komponent wyświetla dwie główne sekcje:
1. **Dane konta** - wyświetla:
   - Nazwa użytkownika (`display_name` z profilu) z przyciskiem edycji
   - Adres e-mail (pobierany z `supabase.auth.getUser()`) z przyciskiem edycji
   - Hasło (maskowane `••••••••`) z przyciskiem edycji
2. **Specyfika ogrodu** - wyświetla status kompletności profilu z paskiem postępu

---

### QuickActions.tsx

**Opis komponentu:** React island wyświetlający szybkie linki do głównych funkcji aplikacji: generatora aranżacji, Style / aranżacje ogrodu i Specyfika ogrodu.

**Główne elementy:**
- Tablica akcji z konfiguracją (ścieżka, ikona, tytuł, opis)
- `Card` (shadcn/ui) dla każdej akcji
- Ikony (lucide-react): `Sparkles` (Generator aranżacji), `List` (Style / aranżacje ogrodu), `Leaf` lub `Sprout` (Specyfika ogrodu)
- Grid layout (1 kolumna mobile, 2-3 desktop)
- Linki jako `Button` komponenty z nawigacją

**Obsługiwane zdarzenia:**
- `handleNavigate(path)` - nawigacja do wybranej ścieżki
- Kliknięcie w kartę akcji → przekierowanie do odpowiedniej strony

**Obsługiwana walidacja:**
- Sprawdzenie czy użytkownik jest zalogowany przed nawigacją
- Jeśli próba przejścia do generatora aranżacji z niekompletnym profilem → przekierowanie do profilu z komunikatem

**Typy:**
- `QuickAction` - typ dla konfiguracji akcji:
```typescript
interface QuickAction {
  id: string;
  path: string;
  icon: React.ComponentType;
  title: string;
  description: string;
  disabled?: boolean;
}
```

**Propsy:**
```typescript
interface QuickActionsProps {
  session: Session | null;
  isProfileComplete: boolean;
}
```

---

### PlansSummary.tsx

**Opis komponentu:** React island wyświetlający opcjonalne podsumowanie planów użytkownika: liczbę zapisanych planów oraz ewentualnie listę ostatnich 3 planów.

**Główne elementy:**
- `useState` dla listy planów (`plans: PlanListItemDTO[]`)
- `useState` dla stanu ładowania (`isLoading: boolean`)
- `useState` dla stanu błędu (`error: ErrorResponseDTO | null`)
- `useEffect` do pobrania planów przy mount (opcjonalnie, tylko jeśli włączone)
- `Card` (shadcn/ui) jako kontener
- `Skeleton` (shadcn/ui) dla loading state
- `Badge` (shadcn/ui) dla liczby planów (opcjonalnie)

**Obsługiwane zdarzenia:**
- `handleLoadPlans()` - pobranie listy planów z API (tylko liczba, bez szczegółów)
- `handleViewAllPlans()` - przekierowanie do `/plans`

**Obsługiwana walidacja:**
- Sprawdzenie czy użytkownik jest zalogowany przed pobraniem planów
- Jeśli brak planów → wyświetlenie komunikatu "Jeszcze nie masz żadnych planów"

**Typy:**
- `PlanListItemDTO` - skrócona informacja o planie (tylko `id`, `title`, `created_at` dla liczenia)
- `ErrorResponseDTO` - typ dla błędów API
- `Session` - typ dla sesji użytkownika

**Propsy:**
```typescript
interface PlansSummaryProps {
  session: Session | null;
  enabled?: boolean; // opcjonalnie, domyślnie false w MVP
}
```

---

### DashboardHeader.tsx (opcjonalny)

**Opis komponentu:** Nagłówek sekcji dashboard z tytułem "Dashboard" oraz powitaniem: jeśli ustawiona nazwa użytkownika (`display_name`) — "witaj, [podana nazwa]", jeśli brak nazwy — wyświetl e-mail użytkownika.

**Główne elementy:**
- Nagłówek H1: "Dashboard"
- Powitanie pod nagłówkiem: "witaj, [display_name]" gdy `display_name` ustawione, w przeciwnym razie e-mail użytkownika
- Opcjonalnie: avatar użytkownika z `user_metadata`

**Obsługiwane zdarzenia:** Brak

**Obsługiwana walidacja:** Brak

**Typy:**
- `Session` - typ dla sesji użytkownika (dla `user.email` oraz `user_metadata`)

**Propsy:**
```typescript
interface DashboardHeaderProps {
  session: Session | null;
  displayName?: string | null; // z tabeli profiles – gdy ustawione: "witaj, [displayName]"; gdy null: wyświetl session.user.email
}
```

## 5. Typy

### ProfileDTO

**Źródło:** `src/types.ts`
**Opis:** Pełny profil użytkownika z preferencjami ogrodniczymi.

```typescript
export type ProfileDTO = Profile;
```

**Pola:**
- `id: string` - UUID użytkownika (z `auth.users`)
- **`display_name: string | null` - Opcjonalna nazwa wyświetlana użytkownika**
- `climate_zone: string | null` - Strefa klimatyczna (`'5a'`, `'5b'`, `'6a'`, `'6b'`, `'7a'`, `'7b'` lub `null`)
- `sunlight: string | null` - Nasłonecznienie (`'full_sun'`, `'partial_shade'`, `'full_shade'` lub `null`)
- `soil_type: string | null` - Typ gleby (`'clay'`, `'sandy'`, `'loam'`, `'universal'` lub `null`)
- `garden_size: string | null` - Wielkość ogrodu (`'small'`, `'medium'`, `'large'` lub `null`)
- `created_at: string` - Data utworzenia profilu (ISO 8601)
- `updated_at: string` - Data ostatniej aktualizacji (ISO 8601)

---

### ProfileCompletenessDTO

**Źródło:** `src/types.ts`  
**Opis:** Status kompletności profilu użytkownika.

```typescript
export interface ProfileCompletenessDTO {
  is_complete: boolean;
  missing_fields: ("climate_zone" | "sunlight" | "soil_type" | "garden_size")[];
}
```

**Pola:**
- `is_complete: boolean` - Flaga wskazująca czy profil jest kompletny
- `missing_fields: string[]` - Lista brakujących pól profilu

---

### CompleteProfile

**Źródło:** `src/types.ts`  
**Opis:** Type guard dla kompletnego profilu (wszystkie wymagane pola wypełnione).

```typescript
export type CompleteProfile = Profile & {
  climate_zone: NonNullable<Profile["climate_zone"]>;
  sunlight: NonNullable<Profile["sunlight"]>;
  soil_type: NonNullable<Profile["soil_type"]>;
  garden_size: NonNullable<Profile["garden_size"]>;
};
```

**Pola:** Wszystkie pola z `ProfileDTO`, ale z gwarancją że `climate_zone`, `sunlight`, `soil_type`, `garden_size` nie są `null`.

---

### PlanListItemDTO

**Źródło:** `src/types.ts`  
**Opis:** Skrócona informacja o planie używana w podsumowaniu (tylko do liczenia).

```typescript
export type PlanListItemDTO = Pick<Plan, "id" | "title" | "created_at" | "updated_at">;
```

**Pola:**
- `id: string` - UUID planu
- `title: string` - Tytuł planu
- `created_at: string` - Data utworzenia (ISO 8601)
- `updated_at: string` - Data ostatniej aktualizacji (ISO 8601)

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

### SessionDTO

**Źródło:** `src/types.ts`  
**Opis:** Informacje o sesji użytkownika z Supabase Auth.

```typescript
export interface SessionDTO {
  access_token: string;
  refresh_token: string;
  user: UserDTO;
}
```

**Pola:**
- `access_token: string` - Token dostępu
- `refresh_token: string` - Token odświeżania
- `user: UserDTO` - Dane użytkownika

---

### ViewModel: ProfileStatusViewModel

**Opis:** Niestandardowy typ ViewModel dla komponentu `ProfileStatusCard`, zawierający sformatowane dane do wyświetlenia.

```typescript
interface ProfileStatusViewModel {
  isComplete: boolean;
  statusIcon: React.ComponentType;
  statusColor: string; // Tailwind color class
  statusMessage: string;
  missingFields: string[];
  completionPercentage: number; // 0-100
}
```

**Pola:**
- `isComplete: boolean` - Flaga kompletności profilu
- `statusIcon: React.ComponentType` - Komponent ikony (CheckCircle2 lub AlertCircle)
- `statusColor: string` - Klasa Tailwind dla koloru (np. "text-green-500" lub "text-yellow-500")
- `statusMessage: string` - Komunikat statusu (np. "Specyfika ogrodu kompletna" lub "Uzupełnij specyfikę ogrodu")
- `missingFields: string[]` - Lista brakujących pól (dla wyświetlenia w alercie)
- `completionPercentage: number` - Procent uzupełnienia specyfiki ogrodu (0-100). Wyświetlany jako: "Specyfika ogrodu uzupełniona w X%"

---

### ViewModel: QuickActionViewModel

**Opis:** Niestandardowy typ ViewModel dla komponentu `QuickActions`, zawierający konfigurację akcji.

```typescript
interface QuickActionViewModel {
  id: string;
  path: string;
  icon: React.ComponentType;
  title: string;
  description: string;
  disabled: boolean;
  badge?: string; // opcjonalnie, np. "Nowy"
}
```

**Pola:**
- `id: string` - Unikalny identyfikator akcji
- `path: string` - Ścieżka do przekierowania
- `icon: React.ComponentType` - Komponent ikony
- `title: string` - Tytuł akcji
- `description: string` - Opis akcji
- `disabled: boolean` - Flaga wyłączenia akcji (np. generator aranżacji gdy profil niekompletny)
- `badge?: string` - Opcjonalny badge (np. "Nowy" dla nowych funkcji)

---

### ViewModel: PlansSummaryViewModel

**Opis:** Niestandardowy typ ViewModel dla komponentu `PlansSummary`, zawierający sformatowane dane podsumowania.

```typescript
interface PlansSummaryViewModel {
  totalPlans: number;
  recentPlans: PlanListItemDTO[]; // ostatnie 3 plany
  hasPlans: boolean;
  formattedCount: string; // np. "5 planów" lub "1 plan"
}
```

**Pola:**
- `totalPlans: number` - Całkowita liczba planów użytkownika
- `recentPlans: PlanListItemDTO[]` - Ostatnie 3 plany (opcjonalnie, dla przyszłej implementacji)
- `hasPlans: boolean` - Flaga wskazująca czy użytkownik ma jakiekolwiek plany
- `formattedCount: string` - Sformatowana liczba planów z odpowiednią formą gramatyczną (polski język)

## 6. Zarządzanie stanem

### Stan lokalny w ProfileStatusCard.tsx

Komponent `ProfileStatusCard` zarządza stanem lokalnym za pomocą React hooks:

```typescript
const [profile, setProfile] = useState<ProfileDTO | null>(null);
const [isLoading, setIsLoading] = useState<boolean>(true);
const [error, setError] = useState<ErrorResponseDTO | null>(null);
```

### Stan lokalny w PlansSummary.tsx

Komponent `PlansSummary` zarządza stanem lokalnym za pomocą React hooks:

```typescript
const [plans, setPlans] = useState<PlanListItemDTO[]>([]);
const [isLoading, setIsLoading] = useState<boolean>(true);
const [error, setError] = useState<ErrorResponseDTO | null>(null);
```

### Custom Hook: useProfileStatus

**Opis:** Opcjonalny custom hook do zarządzania logiką statusu profilu, który można wyodrębnić z komponentu `ProfileStatusCard` dla lepszej reużywalności.

**Funkcjonalność:**
- Pobieranie profilu użytkownika z API
- Sprawdzanie kompletności profilu przez `isProfileComplete()`
- Obliczanie procentu uzupełnienia profilu
- Identyfikacja brakujących pól

**Typ zwracany:**
```typescript
interface UseProfileStatusReturn {
  profile: ProfileDTO | null;
  isLoading: boolean;
  error: ErrorResponseDTO | null;
  isComplete: boolean;
  missingFields: string[];
  completionPercentage: number;
  loadProfile: () => Promise<void>;
}
```

**Użycie:**
```typescript
const {
  profile,
  isLoading,
  error,
  isComplete,
  missingFields,
  completionPercentage,
  loadProfile,
} = useProfileStatus(session);
```

### Custom Hook: usePlansSummary

**Opis:** Opcjonalny custom hook do zarządzania logiką podsumowania planów, który można wyodrębnić z komponentu `PlansSummary` dla lepszej reużywalności.

**Funkcjonalność:**
- Pobieranie liczby planów użytkownika z API
- Formatowanie liczby planów z odpowiednią formą gramatyczną (polski język)
- Pobieranie ostatnich 3 planów (opcjonalnie, dla przyszłej implementacji)

**Typ zwracany:**
```typescript
interface UsePlansSummaryReturn {
  plans: PlanListItemDTO[];
  isLoading: boolean;
  error: ErrorResponseDTO | null;
  totalPlans: number;
  formattedCount: string;
  hasPlans: boolean;
  loadPlans: () => Promise<void>;
}
```

**Użycie:**
```typescript
const {
  plans,
  isLoading,
  error,
  totalPlans,
  formattedCount,
  hasPlans,
  loadPlans,
} = usePlansSummary(session);
```

## 7. Integracja API

### 2.3 Get Current Session

**Endpoint:** Supabase Auth (handled by SDK)  
**Method:** Supabase client method  
**Description:** Retrieves current user session

**Implementation:**
```typescript
const { data: { session }, error } = await supabase.auth.getSession()
```

**Request:** Brak parametrów (sesja pobierana z cookies przez middleware)

**Response (Success):**
```typescript
Session | null // Sesja użytkownika lub null jeśli nie zalogowany
```

**Error Responses:**
- `401 Unauthorized` - No active session

**Obsługa w komponencie:**
- Sesja jest przekazywana z `Astro.locals.session` do komponentów React
- Komponenty sprawdzają `session` przed wywołaniem API

---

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
    setProfile(data);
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

### 5.2 List User Plans (dla podsumowania)

**Endpoint:** Supabase client  
**Method:** `GET`  
**Description:** Retrieves count of plans for the authenticated user (dla podsumowania, tylko liczba)

**Implementation:**
```typescript
const { data, error, count } = await supabase
  .from('plans')
  .select('id', { count: 'exact', head: true })
  .eq('user_id', userId);
```

**Alternatywnie (jeśli potrzebne szczegóły):**
```typescript
const { data, error } = await supabase
  .from('plans')
  .select('id, title, created_at, updated_at')
  .eq('user_id', userId)
  .order('created_at', { ascending: false })
  .limit(3); // tylko ostatnie 3 dla podsumowania
```

**Request:**
- `userId: string` - UUID użytkownika (pobierany z `session.user.id`)

**Response (Success - 200 OK):**
```typescript
PlanListItemDTO[] // Lista planów użytkownika (lub tylko liczba jeśli użyto count)
```

**Response (Empty - 200 OK):**
```typescript
[] // Pusta tablica
```

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `500 Internal Server Error` - Database error

**Obsługa w komponencie:**
```typescript
const loadPlans = async () => {
  setIsLoading(true);
  setError(null);
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    // Opcja 1: Tylko liczba (szybsze)
    const { count, error } = await supabase
      .from('plans')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);
    
    if (error) throw error;
    setTotalPlans(count || 0);
    
    // Opcja 2: Ostatnie 3 plany (dla przyszłej implementacji)
    // const { data, error } = await supabase
    //   .from('plans')
    //   .select('id, title, created_at, updated_at')
    //   .eq('user_id', user.id)
    //   .order('created_at', { ascending: false })
    //   .limit(3);
    // 
    // if (error) throw error;
    // setPlans(data || []);
  } catch (err) {
    setError({
      error: err instanceof Error ? err.message : 'Failed to load plans',
      code: 'LOAD_ERROR',
    });
  } finally {
    setIsLoading(false);
  }
};
```

## 8. Interakcje użytkownika

### 8.1 Otwarcie dashboard

**Akcja:** Użytkownik otwiera `/dashboard`  
**Rezultat:**
1. Middleware sprawdza autentykację
2. Jeśli brak sesji → przekierowanie do `/login?returnUrl=/dashboard`
3. Jeśli sesja istnieje → renderowanie dashboard
4. `ProfileStatusCard` pobiera profil użytkownika
5. `PlansSummary` pobiera liczbę planów (jeśli włączone)
6. Wyświetlenie statusu profilu i szybkich akcji

**Obsługa:**
- `useEffect` w `ProfileStatusCard` wywołuje `loadProfile()` przy mount
- `useEffect` w `PlansSummary` wywołuje `loadPlans()` przy mount (jeśli włączone)

---

### 8.2 Kliknięcie w link "Uzupełnij specyfikę ogrodu"

**Akcja:** Użytkownik klika link w alercie niekompletnej specyfiki ogrodu  
**Rezultat:** Przekierowanie do `/profile`

**Obsługa:**
```typescript
const handleCompleteProfile = () => {
  window.location.href = '/profile';
};
```

---

### 8.3 Kliknięcie w kartę "Generator aranżacji"

**Akcja:** Użytkownik klika kartę "Generator aranżacji" w `QuickActions`  
**Rezultat:**
1. Jeśli profil kompletny → przekierowanie do `/generate`
2. Jeśli profil niekompletny → przekierowanie do `/profile` z komunikatem

**Obsługa:**
```typescript
const handleNavigate = (path: string) => {
  if (path === '/generate' && !isProfileComplete) {
    toast.warning('Uzupełnij specyfikę ogrodu, aby wygenerować aranżację');
    window.location.href = '/profile';
    return;
  }
  window.location.href = path;
};
```

---

### 8.4 Kliknięcie w kartę "Style / aranżacje ogrodu"

**Akcja:** Użytkownik klika kartę "Style / aranżacje ogrodu" w `QuickActions`  
**Rezultat:** Przekierowanie do `/plans`

**Obsługa:**
```typescript
const handleNavigate = (path: string) => {
  window.location.href = path;
};
```

---

### 8.5 Kliknięcie w kartę "Specyfika ogrodu"

**Akcja:** Użytkownik klika kartę "Specyfika ogrodu" w `QuickActions`  
**Rezultat:** Przekierowanie do `/profile`

**Obsługa:**
```typescript
const handleNavigate = (path: string) => {
  window.location.href = path;
};
```

---

### 8.6 Kliknięcie w "Zobacz wszystkie plany" (w PlansSummary)

**Akcja:** Użytkownik klika link "Zobacz wszystkie plany" w `PlansSummary`  
**Rezultat:** Przekierowanie do `/plans`

**Obsługa:**
```typescript
const handleViewAllPlans = () => {
  window.location.href = '/plans';
};
```

---

### 8.7 Odświeżanie dashboard

**Akcja:** Użytkownik odświeża stronę (F5)
**Rezultat:**
1. Ponowne pobranie profilu i planów z API
2. Aktualizacja statusu profilu i liczby planów

**Obsługa:**
- `useEffect` w komponentach React wywołuje funkcje ładowania przy mount
- Automatyczne odświeżenie danych

---

### 8.8 Edycja nazwy użytkownika

**Akcja:** Użytkownik klika przycisk edycji przy nazwie użytkownika
**Rezultat:**
1. Otwarcie dialogu modalnego z polem nazwy użytkownika
2. Użytkownik wprowadza nową nazwę
3. Po kliknięciu "Zapisz" → aktualizacja `display_name` w tabeli `profiles`
4. Toast "Nazwa użytkownika została zaktualizowana"
5. Zamknięcie dialogu i aktualizacja wyświetlanej nazwy

**Obsługa:**
```typescript
const handleSaveDisplayName = async () => {
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: newDisplayName.trim() || null })
    .eq("id", session.user.id);

  if (error) throw error;
  setProfile(prev => ({ ...prev, display_name: newDisplayName.trim() || null }));
  toast.success("Nazwa użytkownika została zaktualizowana");
};
```

---

### 8.9 Edycja adresu e-mail

**Akcja:** Użytkownik klika przycisk edycji przy adresie e-mail
**Rezultat:**
1. Otwarcie dialogu modalnego z polem nowego emaila
2. Użytkownik wprowadza nowy adres e-mail
3. Po kliknięciu "Zapisz" → wywołanie `supabase.auth.updateUser({ email })`
4. Supabase wysyła link potwierdzający na nowy adres e-mail
5. Toast "Link do potwierdzenia zmiany e-maila został wysłany"
6. Zamknięcie dialogu
7. Po kliknięciu linka przez użytkownika → email jest zmieniony

**Obsługa:**
```typescript
const handleSaveEmail = async () => {
  const redirectUrl = `${window.location.origin}/dashboard`;
  const { error } = await supabase.auth.updateUser(
    { email: newEmail.trim() },
    { emailRedirectTo: redirectUrl }
  );

  if (error) throw error;
  toast.success("Link do potwierdzenia zmiany e-maila został wysłany");
};
```

**Wymagana konfiguracja Supabase:**
- `double_confirm_changes = false` w `supabase/config.toml` (domyślnie `true`)
- Redirect URL musi być na białej liście w `additional_redirect_urls`

---

### 8.10 Edycja hasła

**Akcja:** Użytkownik klika przycisk edycji przy haśle
**Rezultat:**
1. Otwarcie dialogu modalnego z polami: nowe hasło, potwierdzenie hasła
2. Użytkownik wprowadza nowe hasło i je potwierdza
3. Walidacja: min. 6 znaków, zgodność haseł
4. Po kliknięciu "Zmień hasło" → wywołanie `supabase.auth.updateUser({ password })`
5. Toast "Hasło zostało zmienione"
6. Zamknięcie dialogu

**Obsługa:**
```typescript
const handleSavePassword = async () => {
  if (newPassword.length < 6) {
    toast.error("Hasło musi mieć co najmniej 6 znaków");
    return;
  }
  if (newPassword !== confirmPassword) {
    toast.error("Hasła nie są identyczne");
    return;
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  toast.success("Hasło zostało zmienione");
};
```

## 9. Warunki i walidacja

### 9.1 Walidacja autentykacji

**Warunek:** Użytkownik musi być zalogowany  
**Weryfikacja:** Middleware sprawdza `Astro.locals.session`  
**Komponent:** `Dashboard.astro`  
**Wpływ na UI:**
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/dashboard`
- Jeśli sesja istnieje → renderowanie dashboard

---

### 9.2 Walidacja kompletności profilu

**Warunek:** Profil użytkownika musi być kompletny (wszystkie 4 pola wypełnione)  
**Weryfikacja:** Funkcja `isProfileComplete()` sprawdza czy wszystkie pola są wypełnione  
**Komponenty:** `ProfileStatusCard`, `QuickActions`  
**Wpływ na UI:**
- Jeśli specyfika ogrodu kompletna:
  - Zielona ikona i komunikat "Specyfika ogrodu kompletna"
  - Wszystkie akcje są dostępne
- Jeśli specyfika ogrodu niekompletna:
  - Żółta/czerwona ikona i komunikat "Uzupełnij specyfikę ogrodu"
  - Alert z linkiem do `/profile`
  - Generator aranżacji jest wyłączony lub przekierowuje do `/profile`

**Implementacja:**
```typescript
const isProfileComplete = (profile: ProfileDTO): boolean => {
  return !!(
    profile.climate_zone &&
    profile.sunlight &&
    profile.soil_type &&
    profile.garden_size
  );
};
```

---

### 9.3 Walidacja uprawnień użytkownika

**Warunek:** Użytkownik może pobrać tylko swój profil i swoje plany  
**Weryfikacja:** RLS (Row Level Security) w Supabase  
**Komponenty:** `ProfileStatusCard`, `PlansSummary`  
**Wpływ na UI:**
- RLS automatycznie filtruje zapytania, więc użytkownik widzi tylko swoje dane
- Jeśli próba pobrania danych innego użytkownika → błąd 403 Forbidden

---

### 9.4 Walidacja istnienia profilu

**Warunek:** Profil musi istnieć dla zalogowanego użytkownika  
**Weryfikacja:** Sprawdzenie czy profil istnieje w odpowiedzi API  
**Komponent:** `ProfileStatusCard`  
**Wpływ na UI:**
- Jeśli profil nie istnieje (nie powinno się zdarzyć dzięki triggerowi) → wyświetlenie komunikatu błędu
- Sugestia utworzenia profilu

---

### 9.5 Walidacja stanu ładowania

**Warunek:** Operacje nie powinny być wykonywane podczas ładowania  
**Weryfikacja:** Sprawdzenie `isLoading` przed operacjami  
**Komponenty:** Wszystkie komponenty z akcjami  
**Wpływ na UI:**
- Skeleton loaders są wyświetlane podczas ładowania
- Przyciski są zablokowane (`disabled`) podczas `isLoading`

---

### 9.6 Walidacja dostępności PlansSummary

**Warunek:** `PlansSummary` jest opcjonalne w MVP  
**Weryfikacja:** Sprawdzenie prop `enabled` w komponencie  
**Komponent:** `PlansSummary`  
**Wpływ na UI:**
- Jeśli `enabled === false` → komponent nie jest renderowany
- Jeśli `enabled === true` → komponent jest renderowany i pobiera dane

## 10. Obsługa błędów

### 10.1 Błąd autentykacji (401 Unauthorized)

**Scenariusz:** Użytkownik nie jest zalogowany lub sesja wygasła  
**Obsługa:**
- Middleware przekierowuje do `/login?returnUrl=/dashboard`
- Toast "Sesja wygasła. Zaloguj się ponownie" (jeśli wyświetlony przed przekierowaniem)

**Implementacja:**
```typescript
if (error?.code === 'PGRST301' || error?.message.includes('JWT')) {
  window.location.href = `/login?returnUrl=/dashboard`;
  return;
}
```

---

### 10.2 Błąd pobierania profilu (500 Internal Server Error)

**Scenariusz:** Błąd bazy danych podczas pobierania profilu  
**Obsługa:**
- Wyświetlenie komunikatu błędu w `ProfileStatusCard`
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

### 10.3 Błąd pobierania planów (500 Internal Server Error)

**Scenariusz:** Błąd bazy danych podczas pobierania liczby planów  
**Obsługa:**
- Wyświetlenie komunikatu błędu w `PlansSummary` (lub ukrycie komponentu)
- Przycisk "Spróbuj ponownie" do retry
- Toast "Nie udało się załadować liczby planów"

**Implementacja:**
```typescript
if (error) {
  setError({
    error: 'Nie udało się załadować liczby planów',
    code: 'LOAD_ERROR',
    details: { originalError: error },
  });
  toast.error('Nie udało się załadować liczby planów');
  // Opcjonalnie: ukryj komponent jeśli błąd
  // setEnabled(false);
}
```

---

### 10.4 Profil nie istnieje (404 Not Found)

**Scenariusz:** Profil użytkownika nie istnieje (nie powinno się zdarzyć dzięki triggerowi)  
**Obsługa:**
- Wyświetlenie komunikatu błędu
- Sugestia utworzenia profilu (przekierowanie do `/profile`)
- Toast "Profil nie został znaleziony. Utwórz profil."

**Implementacja:**
```typescript
if (error?.code === 'PGRST116') { // Not found
  setError({
    error: 'Profil nie został znaleziony',
    code: 'NOT_FOUND',
  });
  toast.error('Profil nie został znaleziony. Utwórz profil.');
  // Opcjonalnie: automatyczne przekierowanie do /profile
  // setTimeout(() => window.location.href = '/profile', 2000);
}
```

---

### 10.5 Błąd sieci (Network Error)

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

### 10.6 Obsługa przypadków brzegowych

**Profil częściowo wypełniony:**
- Wyświetlenie procentu uzupełnienia (np. "Specyfika ogrodu uzupełniona w 50%")
- Lista brakujących pól w alercie

**Brak planów:**
- Wyświetlenie komunikatu "Jeszcze nie masz żadnych planów" w `PlansSummary`
- Link "Utwórz pierwszy plan" → `/generate` (jeśli profil kompletny) lub `/profile` (jeśli niekompletny)

**Równoczesne ładowanie wielu komponentów:**
- Każdy komponent zarządza własnym stanem ładowania
- Skeleton loaders są wyświetlane niezależnie dla każdego komponentu

**Brak danych w odpowiedzi API:**
- Traktowanie jako pusta lista/pusty profil
- Wyświetlenie odpowiedniego empty state

---

### 10.7 Błąd zmiany nazwy użytkownika

**Scenariusz:** Błąd podczas zapisywania nazwy użytkownika
**Obsługa:**
- Toast "Nie udało się zaktualizować nazwy użytkownika"
- Dialog pozostaje otwarty
- Możliwość ponownej próby

---

### 10.8 Błąd zmiany adresu e-mail

**Scenariusz:** Błąd podczas zmiany emaila (np. email już zajęty, rate limit)
**Obsługa:**
- Jeśli "already registered" → Toast "Ten adres e-mail jest już zajęty"
- Jeśli "rate limit" → Toast "Zbyt wiele prób. Spróbuj ponownie później."
- Inny błąd → Toast "Nie udało się zaktualizować e-maila: [szczegóły]"
- Logowanie błędu w konsoli dla debugowania

**Implementacja:**
```typescript
if (errorMessage.includes("already registered")) {
  toast.error("Ten adres e-mail jest już zajęty");
} else if (errorMessage.includes("rate limit")) {
  toast.error("Zbyt wiele prób. Spróbuj ponownie później.");
} else {
  toast.error(`Nie udało się zaktualizować e-maila: ${errorMessage}`);
}
```

---

### 10.9 Błąd zmiany hasła

**Scenariusz:** Błąd podczas zmiany hasła
**Obsługa:**
- Toast "Nie udało się zmienić hasła"
- Dialog pozostaje otwarty
- Możliwość ponownej próby

**Walidacja przed wysłaniem:**
- Hasło < 6 znaków → Toast "Hasło musi mieć co najmniej 6 znaków"
- Hasła nie są identyczne → Toast "Hasła nie są identyczne"

## 11. Kroki implementacji

### Krok 1: Utworzenie strony Astro

1. Utworzyć plik `src/pages/dashboard.astro`
2. Zaimportować `Layout.astro`
3. Sprawdzić autentykację użytkownika (via `Astro.locals.session`)
4. Przekazać `session` do komponentów React islands
5. Dodać meta tagi SEO (opcjonalnie)
6. Utworzyć strukturę layoutu z sekcjami

---

### Krok 2: Utworzenie komponentu ProfileStatusCard.tsx

1. Utworzyć plik `src/components/ProfileStatusCard.tsx`
2. Zaimportować wymagane zależności:
   - `useState`, `useEffect` z React
   - `useSupabaseClient` hook (lub utworzyć własny)
   - Typy: `ProfileDTO`, `ErrorResponseDTO`, `Session`, `CompleteProfile`
   - Komponenty shadcn/ui: `Card`, `Alert`, `Skeleton`, **`Dialog`, `Input`, `Label`**
   - Ikony (lucide-react): `CheckCircle2`, `AlertCircle`, **`Mail`, `User`, `Lock`, `Pencil`**
3. Zaimplementować stan komponentu:
   - `profile`, `isLoading`, `error`
   - **`currentUserEmail` - aktualny email pobierany z `supabase.auth.getUser()`**
   - **`isEditNameOpen`, `isEditEmailOpen`, `isEditPasswordOpen` - stany dialogów**
   - **`newDisplayName`, `newEmail`, `newPassword`, `confirmPassword` - wartości formularzy**
   - **`isSavingName`, `isSavingEmail`, `isSavingPassword` - stany zapisywania**
4. Zaimplementować funkcję `loadProfile()` do pobrania profilu **i aktualnego emaila**
5. Zaimplementować `useEffect` do wywołania `loadProfile()` przy mount
6. Zaimplementować funkcję `isProfileComplete()` lub użyć z `types.ts`
7. Zaimplementować obliczanie procentu uzupełnienia profilu
8. **Zaimplementować funkcje edycji:**
   - `handleSaveDisplayName()` - aktualizacja nazwy w tabeli `profiles`
   - `handleSaveEmail()` - zmiana emaila przez `supabase.auth.updateUser()`
   - `handleSavePassword()` - zmiana hasła przez `supabase.auth.updateUser()`
9. Zaimplementować renderowanie:
   - Loading state: `Skeleton`
   - Error state: komunikat błędu z przyciskiem retry
   - Success state: `Card` z **dwoma sekcjami:**
     - **Dane konta** - email, nazwa użytkownika, hasło z przyciskami edycji
     - **Specyfika ogrodu** - status z paskiem postępu i tekstem "Specyfika ogrodu uzupełniona w X%"
   - Alert jeśli specyfika niekompletna
   - **Dialogi modalne dla edycji danych konta**

---

### Krok 3: Utworzenie komponentu QuickActions.tsx

1. Utworzyć plik `src/components/QuickActions.tsx`
2. Zaimportować wymagane zależności:
   - Komponenty shadcn/ui: `Card`, `Button`
   - Ikony (lucide-react): `Sparkles`, `List`, `Leaf` lub `Sprout`
3. Zdefiniować konfigurację akcji (tablica `QuickAction`): Generator aranżacji (Sparkles), Style / aranżacje ogrodu (List) → `/plans`, Specyfika ogrodu (Leaf/Sprout) → `/profile`
4. Zaimplementować funkcję `handleNavigate()` z walidacją profilu
5. Zaimplementować renderowanie:
   - Grid layout (1 kolumna mobile, 2-3 desktop)
   - `Card` dla każdej akcji z ikoną, tytułem i opisem
   - Linki jako `Button` komponenty
6. Dodać warunkowe wyłączenie generatora jeśli profil niekompletny

---

### Krok 4: Utworzenie komponentu PlansSummary.tsx (opcjonalnie)

1. Utworzyć plik `src/components/PlansSummary.tsx`
2. Zaimportować wymagane zależności:
   - `useState`, `useEffect` z React
   - `useSupabaseClient` hook
   - Typy: `PlanListItemDTO`, `ErrorResponseDTO`, `Session`
   - Komponenty shadcn/ui: `Card`, `Skeleton`, `Badge`
3. Zaimplementować stan komponentu:
   - `plans`, `isLoading`, `error`, `totalPlans`
4. Zaimplementować funkcję `loadPlans()` do pobrania liczby planów
5. Zaimplementować `useEffect` do wywołania `loadPlans()` przy mount (jeśli `enabled`)
6. Zaimplementować funkcję formatowania liczby planów (polski język)
7. Zaimplementować renderowanie:
   - Loading state: `Skeleton`
   - Error state: komunikat błędu (lub ukrycie komponentu)
   - Success state: `Card` z liczbą planów i linkiem "Zobacz wszystkie"
   - Empty state: komunikat "Jeszcze nie masz żadnych planów"

---

### Krok 5: Integracja z Supabase

1. Utworzyć hook `useSupabaseClient()` (jeśli nie istnieje) w `src/lib/hooks/useSupabaseClient.ts`
2. Zaimplementować funkcje API w komponentach:
   - `loadProfile()` - GET `/profiles` w `ProfileStatusCard`
   - `loadPlans()` - GET `/plans` (count) w `PlansSummary`
   - **`handleSaveDisplayName()` - UPDATE `/profiles` dla nazwy użytkownika**
   - **`handleSaveEmail()` - `supabase.auth.updateUser({ email })` dla zmiany emaila**
   - **`handleSavePassword()` - `supabase.auth.updateUser({ password })` dla zmiany hasła**
3. Dodać obsługę błędów dla każdej funkcji
4. Dodać retry logic (opcjonalnie)

---

### Krok 5a: Migracja bazy danych dla display_name

1. Utworzyć plik migracji `supabase/migrations/20260123000002_add_display_name_to_profiles.sql`
2. Dodać kolumnę `display_name` do tabeli `profiles`
3. Zaktualizować typy w `src/db/database.types.ts`
4. Zaktualizować `UpdateProfileCommand` w `src/types.ts`
5. Uruchomić migrację: `supabase db push` (lub restart Supabase dla lokalnej bazy)

---

### Krok 5b: Konfiguracja Supabase Auth dla zmiany emaila

1. Edytować `supabase/config.toml`:
   - Dodać dozwolone URL-i do `additional_redirect_urls`
   - Ustawić `double_confirm_changes = false` (opcjonalnie)
2. Zrestartować Supabase: `supabase stop && supabase start`
3. Zweryfikować działanie zmiany emaila przez link potwierdzający

---

### Krok 6: Implementacja funkcji pomocniczych

1. Utworzyć plik `src/lib/utils/dashboard.ts` z funkcjami:
   - `calculateProfileCompletion(profile: ProfileDTO): number` - obliczanie procentu uzupełnienia
   - `getMissingFields(profile: ProfileDTO): string[]` - identyfikacja brakujących pól
   - `formatPlansCount(count: number): string` - formatowanie liczby planów (polski język)
   - `getProfileStatusColor(isComplete: boolean): string` - kolor statusu (Tailwind class)
2. Dodać testy jednostkowe dla funkcji pomocniczych (opcjonalnie)

---

### Krok 7: Integracja Toast notifications

1. Dodać `Toaster` (sonner) do `Layout.astro` (jeśli jeszcze nie dodany)
2. Użyć `useToast()` hook w komponentach do wyświetlania powiadomień
3. Dodać toasty dla:
   - Błędy ładowania profilu/planów
   - Ostrzeżenia (np. profil niekompletny przy próbie użycia generatora aranżacji)

---

### Krok 8: Styling i responsywność

1. Dodać Tailwind CSS classes dla:
   - Grid layout (1 kolumna mobile, 2-3 desktop)
   - Hover effects na kartach akcji
   - Responsive breakpoints
   - Spacing i typography
   - Kolory statusu (zielony dla kompletnego, żółty/czerwony dla niekompletnego)
2. Dodać animacje (opcjonalnie):
   - Fade-in dla komponentów
   - Pulse animation dla skeleton loaders

---

### Krok 9: Dostępność (a11y)

1. Dodać ARIA labels dla:
   - Kart akcji: `aria-label="Przejdź do generatora aranżacji"`, `aria-label="Przejdź do style / aranżacje ogrodu"`, `aria-label="Przejdź do specyfiki ogrodu"`
   - Statusu: `aria-label="Specyfika ogrodu: kompletna"`
   - Linków: `aria-label="Uzupełnij specyfikę ogrodu"`
2. Dodać `aria-describedby` dla komunikatów statusu
3. Dodać keyboard navigation:
   - Tab order
   - Enter/Space do aktywacji kart akcji
4. Dodać focus management

---

### Krok 10: Optymalizacja wydajności

1. Dodać memoization dla komponentów (React.memo) jeśli potrzebne
2. Rozważyć lazy loading dla `PlansSummary` (jeśli opcjonalne)
3. Dodać debounce dla operacji odświeżania (jeśli potrzebne)
4. Zoptymalizować zapytania API (użyć `count` zamiast pełnej listy dla `PlansSummary`)

---

### Krok 11: Testowanie manualne

1. Przetestować wszystkie scenariusze użytkownika:
   - Otwarcie dashboard z kompletnym profilem
   - Otwarcie dashboard z niekompletnym profilem
   - Kliknięcie w karty akcji
   - Obsługa błędów (brak połączenia, błędy API)
2. Przetestować responsywność na różnych urządzeniach
3. Przetestować dostępność (keyboard navigation, screen reader)

---

### Krok 12: Code review i poprawki

1. Przeprowadzić code review
2. Naprawić znalezione błędy i problemy
3. Zoptymalizować kod jeśli potrzebne
4. Upewnić się, że wszystkie wymagania z PRD są spełnione

## 12. Migracja bazy danych

### Migracja: Dodanie kolumny display_name

**Plik:** `supabase/migrations/20260123000002_add_display_name_to_profiles.sql`

```sql
-- Dodanie kolumny display_name do tabeli profiles
alter table public.profiles
  add column if not exists display_name text;

comment on column public.profiles.display_name is 'Opcjonalna nazwa wyświetlana użytkownika';
```

**Aktualizacja typów TypeScript:**

W `src/db/database.types.ts`:
```typescript
profiles: {
  Row: {
    // ... inne pola
    display_name: string | null;
  };
  Insert: {
    // ... inne pola
    display_name?: string | null;
  };
  Update: {
    // ... inne pola
    display_name?: string | null;
  };
};
```

W `src/types.ts`:
```typescript
export interface UpdateProfileCommand {
  climate_zone?: ClimateZone;
  sunlight?: SunlightOption;
  soil_type?: SoilType;
  garden_size?: GardenSize;
  display_name?: string; // Dodane
}
```

## 13. Konfiguracja Supabase Auth

### Zmiana adresu e-mail

Aby zmiana emaila działała poprawnie, należy skonfigurować Supabase:

**Plik:** `supabase/config.toml`

```toml
[auth]
# Dodanie dozwolonych URL-i przekierowania
additional_redirect_urls = ["http://localhost:3001", "http://localhost:3002", "http://127.0.0.1:3001", "http://127.0.0.1:3002"]

[auth.email]
# Wyłączenie wymagania potwierdzenia przez oba adresy email
# Gdy false - wystarczy potwierdzenie z nowego adresu
double_confirm_changes = false
```

**Uwagi:**
- Po zmianie `config.toml` wymagany jest restart Supabase: `supabase stop && supabase start`
- W produkcji należy dodać domenę produkcyjną do `additional_redirect_urls`
- Zmiana emaila przez `supabase.auth.updateUser()` wysyła link potwierdzający
- Po kliknięciu linka użytkownik jest przekierowywany na `emailRedirectTo`

### Pobieranie aktualnego emaila

Email użytkownika powinien być pobierany z `supabase.auth.getUser()` zamiast z sesji przekazanej jako props, aby zawsze wyświetlać aktualny adres:

```typescript
const loadProfile = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (user?.email) {
    setCurrentUserEmail(user.email);
  }
  // ... reszta logiki
};
```
