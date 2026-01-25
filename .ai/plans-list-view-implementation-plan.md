# Plan implementacji widoku Lista Planów

## 1. Przegląd

Widok "Lista Planów" (`/plans`) to chroniona strona aplikacji GardenPlanner AI, która umożliwia użytkownikom przeglądanie wszystkich zapisanych planów ogrodowych. Widok wyświetla listę planów posortowaną od najnowszych, umożliwia edycję tytułów, kopiowanie planów do schowka oraz usuwanie planów z możliwością cofnięcia operacji. Widok jest zaimplementowany jako strona Astro z React islands dla interaktywnych komponentów.

**Główne funkcjonalności:**
- Link "Powrót do dashboard" na górze strony dla łatwej nawigacji
- Wyświetlanie listy planów użytkownika z sortowaniem od najnowszych
- Przyciski edytuj/usuń bezpośrednio na każdej karcie planu (bez konieczności wchodzenia w szczegóły)
- Inline edycja tytułu planu (desktop) lub modal (mobile)
- Kopiowanie planu do schowka (sformatowany tekst lub markdown)
- Usuwanie planu z potwierdzeniem (window.confirm) bezpośrednio z listy
- Empty state z CTA do generatora
- Loading state z skeleton loaders
- Responsywny grid layout (1 kolumna na mobile, 2-3 na desktop)

## 2. Routing widoku

**Ścieżka:** `/plans`  
**Plik:** `src/pages/plans/index.astro`  
**Typ:** Chroniona (wymaga autentykacji)  
**Middleware:** Sprawdza autentykację użytkownika przed renderowaniem

**Przekierowania:**
- Jeśli użytkownik nie jest zalogowany → `/login?returnUrl=/plans`
- Po usunięciu planu → pozostaje na `/plans` (z toastem undo)

## 3. Struktura komponentów

```
PlansPage.astro (Astro page)
├── Layout.astro (wspólny layout)
├── BackLink (link "Powrót do dashboard" - czysty HTML/Astro)
└── PlansList.tsx (React island - główny komponent)
    ├── PlansListHeader (nagłówek z tytułem)
    ├── PlansListContent (główna zawartość)
    │   ├── PlansGrid (grid z kartami)
    │   │   └── PlanCard.tsx (karta pojedynczego planu)
    │   │       ├── PlanCardHeader (tytuł z inline editing)
    │   │       ├── PlanCardMeta (data utworzenia)
    │   │       └── PlanCardActions (przyciski akcji)
    │   │           ├── EditTitleButton
    │   │           ├── CopyPlanButton
    │   │           └── DeletePlanButton
    │   ├── EmptyState.tsx (stan pusty)
    │   └── PlansListSkeleton (loading state)
    ├── EditTitleModal.tsx (modal edycji tytułu - mobile)
    └── DeleteConfirmModal.tsx (modal potwierdzenia usunięcia)
```

**Komponenty shadcn/ui:**
- `Card` - kontener dla karty planu
- `Button` - przyciski akcji
- `Dialog` - modal edycji tytułu
- `AlertDialog` - modal potwierdzenia usunięcia
- `Skeleton` - loading state
- `Toast` (via sonner) - powiadomienia

## 4. Szczegóły komponentów

### PlansPage.astro

**Opis komponentu:** Główna strona Astro renderująca widok listy planów. Sprawdza autentykację użytkownika i przekazuje dane sesji do komponentu React.

**Główne elementy:**
- Import `Layout.astro` dla wspólnego layoutu
- Import `PlansList.tsx` jako React island
- Przekazanie `session` z `Astro.locals.session` do komponentu React
- Meta tagi SEO (opcjonalnie)

**Obsługiwane zdarzenia:** Brak (komponent Astro jest statyczny)

**Warunki walidacji:**
- Sprawdzenie czy użytkownik jest zalogowany (via middleware)
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/plans`

**Typy:**
- `Session` z `@supabase/supabase-js` (przekazywany do React island)

**Propsy:** Brak (komponent Astro)

---

### BackLink (element Astro)

**Opis komponentu:** Link nawigacyjny "Powrót do dashboard" umieszczony na górze strony przed nagłówkiem.

**Główne elementy:**
- Element `<a>` z href="/dashboard"
- Ikona strzałki w lewo (SVG inline)
- Tekst "Powrót do dashboard"
- Stylowanie: tekst szary, hover na ciemniejszy

**Obsługiwane zdarzenia:** Standardowa nawigacja HTML

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:** Brak (element Astro/HTML)

---

### PlansList.tsx

**Opis komponentu:** Główny React island zarządzający stanem listy planów, pobieraniem danych z API, oraz koordynacją interakcji użytkownika (edycja, kopiowanie, usuwanie).

**Główne elementy:**
- `useState` dla listy planów (`plans: PlanListItemDTO[]`)
- `useState` dla stanu ładowania (`isLoading: boolean`)
- `useState` dla stanu błędu (`error: ErrorResponseDTO | null`)
- `useState` dla edytowanego planu (`editingPlanId: string | null`)
- `useState` dla usuniętego planu (undo) (`deletedPlan: PlanListItemDTO | null`)
- `useEffect` do pobrania planów przy mount
- `useSupabaseClient()` hook do inicjalizacji klienta Supabase
- `useToast()` hook do wyświetlania powiadomień

**Obsługiwane zdarzenia:**
- `handleLoadPlans()` - pobranie listy planów z API
- `handleEditTitle(planId, newTitle)` - aktualizacja tytułu planu
- `handleCopyPlan(planId)` - kopiowanie planu do schowka
- `handleDeletePlan(planId)` - usunięcie planu z możliwością undo
- `handleUndoDelete()` - przywrócenie usuniętego planu
- `handleRefresh()` - odświeżenie listy planów

**Obsługiwana walidacja:**
- Walidacja tytułu przed zapisem: min 3 znaki, max 100 znaków (zgodnie z `TITLE_CONSTRAINTS`)
- Sprawdzenie czy plan istnieje przed operacjami (edycja, kopiowanie, usuwanie)
- Walidacja uprawnień użytkownika (RLS zapewnia dostęp tylko do własnych planów)

**Typy:**
- `PlanListItemDTO` - typ dla elementu listy planów
- `UpdatePlanTitleCommand` - typ dla aktualizacji tytułu
- `ErrorResponseDTO` - typ dla błędów API
- `Session` - typ dla sesji użytkownika

**Propsy:**
```typescript
interface PlansListProps {
  session: Session | null;
}
```

---

### PlanCard.tsx

**Opis komponentu:** Komponent karty wyświetlającej pojedynczy plan z tytułem, datą utworzenia i przyciskami akcji (edytuj/usuń). Kliknięcie na kartę przenosi do szczegółów planu.

**Główne elementy:**
- `Card` (shadcn/ui) jako kontener z obsługą kliknięcia
- `CardHeader` z tytułem planu i przyciskami akcji (edytuj/usuń) w prawym górnym rogu
- `CardContent` z metadanymi (data utworzenia, data aktualizacji)
- Ikony `Pencil` i `Trash2` z lucide-react dla przycisków akcji
- Przyciski akcji zatrzymują propagację kliknięcia (stopPropagation) żeby nie przechodziło do szczegółów

**Obsługiwane zdarzenia:**
- `onClick()` - przejście do szczegółów planu (`/plans/[id]`)
- `onEdit(planId)` - przekierowanie do edycji planu (`/plans/[id]?edit=true`)
- `onDelete(planId)` - usunięcie planu (z potwierdzeniem window.confirm w komponencie nadrzędnym)
- `onKeyDown(event)` - obsługa Enter/Space dla nawigacji klawiszowej

**Obsługiwana walidacja:** Brak (walidacja w komponencie nadrzędnym)

**Typy:**
- `PlanListItemDTO` - dane planu do wyświetlenia

**Propsy:**
```typescript
interface PlanCardProps {
  plan: PlanListItemDTO;
  onNavigate: (planId: string) => void;
  onEdit: (planId: string) => void;
  onDelete: (planId: string) => void;
}
```

---

### EmptyState.tsx

**Opis komponentu:** Komponent wyświetlany gdy użytkownik nie ma żadnych zapisanych aranżacji. Zawiera ikonę, komunikat oraz CTA do generatora aranżacji.

**Główne elementy:**
- Ikona (opcjonalnie z lucide-react)
- Nagłówek: "Brak zapisanych aranżacji"
- Opis: "Wygeneruj swoją pierwszą aranżację ogrodową"
- Przycisk CTA: "Wygeneruj aranżację" → `/generate`

**Obsługiwane zdarzenia:**
- `onCreateClick()` - przekierowanie do `/generate`

**Obsługiwana walidacja:** Brak

**Typy:** Brak (komponent prezentacyjny)

**Propsy:**
```typescript
interface EmptyStateProps {
  onCreateClick?: () => void;
}
```

---

### PlansListSkeleton.tsx

**Opis komponentu:** Komponent wyświetlający skeleton loaders podczas ładowania listy planów. Symuluje strukturę kart planów.

**Główne elementy:**
- Grid z skeleton cards (1 kolumna mobile, 2-3 desktop)
- `Skeleton` komponenty (shadcn/ui) dla tytułu, daty, przycisków

**Obsługiwane zdarzenia:** Brak

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:**
```typescript
interface PlansListSkeletonProps {
  count?: number; // domyślnie 6
}
```

---

### EditTitleModal.tsx

**Opis komponentu:** Modal do edycji tytułu planu, używany na urządzeniach mobilnych jako alternatywa dla inline editing.

**Główne elementy:**
- `Dialog` (shadcn/ui) jako kontener
- `DialogHeader` z tytułem modala
- `DialogContent` z `Input` (shadcn/ui) dla nowego tytułu
- `DialogFooter` z przyciskami "Anuluj" i "Zapisz"
- Komunikat błędu walidacji (jeśli występuje)

**Obsługiwane zdarzenia:**
- `onSave(newTitle)` - zapisanie nowego tytułu
- `onCancel()` - zamknięcie modala bez zapisu
- `onOpenChange(open)` - zmiana stanu otwarcia modala

**Obsługiwana walidacja:**
- Walidacja długości tytułu (min 3, max 100 znaków)
- Wyświetlanie komunikatu błędu pod inputem
- Blokada przycisku "Zapisz" jeśli tytuł jest nieprawidłowy

**Typy:**
- `PlanListItemDTO` - plan do edycji
- `UpdatePlanTitleCommand` - dane do aktualizacji

**Propsy:**
```typescript
interface EditTitleModalProps {
  plan: PlanListItemDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (planId: string, newTitle: string) => Promise<void>;
}
```

---

### DeleteConfirmModal.tsx

**Opis komponentu:** Modal potwierdzenia usunięcia planu z ostrzeżeniem i przyciskami "Anuluj" i "Usuń".

**Główne elementy:**
- `AlertDialog` (shadcn/ui) jako kontener
- `AlertDialogHeader` z tytułem i opisem
- `AlertDialogContent` z komunikatem ostrzegawczym
- `AlertDialogFooter` z przyciskami "Anuluj" i "Usuń"

**Obsługiwane zdarzenia:**
- `onConfirm()` - potwierdzenie usunięcia planu
- `onCancel()` - anulowanie usunięcia
- `onOpenChange(open)` - zmiana stanu otwarcia modala

**Obsługiwana walidacja:** Brak

**Typy:**
- `PlanListItemDTO` - plan do usunięcia

**Propsy:**
```typescript
interface DeleteConfirmModalProps {
  plan: PlanListItemDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (planId: string) => Promise<void>;
}
```

---

### PlansListHeader.tsx (opcjonalny)

**Opis komponentu:** Nagłówek sekcji z tytułem "Moje aranżacje" i ewentualnie przyciskiem odświeżania.

**Główne elementy:**
- Nagłówek H1: "Moje aranżacje"
- Opcjonalnie: przycisk odświeżania (ikona refresh)

**Obsługiwane zdarzenia:**
- `onRefresh()` - odświeżenie listy planów

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:**
```typescript
interface PlansListHeaderProps {
  onRefresh?: () => void;
}
```

## 5. Typy

### PlanListItemDTO

**Źródło:** `src/types.ts`  
**Opis:** Skrócona informacja o planie używana w liście planów. Zawiera tylko podstawowe pola bez dużych tekstów (`user_input`, `ai_response`).

```typescript
export type PlanListItemDTO = Pick<Plan, "id" | "title" | "created_at" | "updated_at">;
```

**Pola:**
- `id: string` - UUID planu
- `title: string` - Tytuł planu (min 3, max 100 znaków)
- `created_at: string` - Data utworzenia (ISO 8601)
- `updated_at: string` - Data ostatniej aktualizacji (ISO 8601)

---

### PlanDetailsDTO

**Źródło:** `src/types.ts`  
**Opis:** Pełne szczegóły planu używane przy kopiowaniu planu do schowka.

```typescript
export type PlanDetailsDTO = Plan;
```

**Pola:**
- `id: string` - UUID planu
- `user_id: string` - UUID użytkownika
- `title: string` - Tytuł planu
- `user_input: string` - Oryginalny input użytkownika
- `ai_response: string` - Odpowiedź AI (markdown)
- `created_at: string` - Data utworzenia
- `updated_at: string` - Data ostatniej aktualizacji

---

### UpdatePlanTitleCommand

**Źródło:** `src/types.ts`  
**Opis:** Dane do aktualizacji tytułu planu.

```typescript
export interface UpdatePlanTitleCommand {
  title: string;
}
```

**Pola:**
- `title: string` - Nowy tytuł planu (min 3, max 100 znaków)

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

### TITLE_CONSTRAINTS

**Źródło:** `src/types.ts`  
**Opis:** Stałe z limitami długości tytułu planu.

```typescript
export const TITLE_CONSTRAINTS = {
  MIN_LENGTH: 3,
  MAX_LENGTH: 100,
} as const;
```

---

### ViewModel: PlanCardViewModel

**Opis:** Niestandardowy typ ViewModel dla komponentu `PlanCard`, zawierający sformatowane dane do wyświetlenia.

```typescript
interface PlanCardViewModel {
  id: string;
  title: string;
  formattedDate: string; // np. "15 stycznia 2024"
  isNew: boolean; // czy plan został utworzony w ciągu ostatnich 7 dni
  relativeTime: string; // np. "2 dni temu"
}
```

**Pola:**
- `id: string` - UUID planu
- `title: string` - Tytuł planu
- `formattedDate: string` - Sformatowana data utworzenia (polski format)
- `isNew: boolean` - Flaga wskazująca czy plan jest nowy (utworzony w ciągu 7 dni)
- `relativeTime: string` - Relatywny czas utworzenia (np. "2 dni temu")

---

### ViewModel: PlansListState

**Opis:** Stan komponentu `PlansList` zarządzany przez React hooks.

```typescript
interface PlansListState {
  plans: PlanListItemDTO[];
  isLoading: boolean;
  error: ErrorResponseDTO | null;
  editingPlanId: string | null;
  deletedPlan: PlanListItemDTO | null;
  undoTimeoutId: NodeJS.Timeout | null;
}
```

**Pola:**
- `plans: PlanListItemDTO[]` - Lista planów użytkownika
- `isLoading: boolean` - Flaga stanu ładowania
- `error: ErrorResponseDTO | null` - Błąd API (jeśli występuje)
- `editingPlanId: string | null` - ID planu w trybie edycji
- `deletedPlan: PlanListItemDTO | null` - Ostatnio usunięty plan (dla undo)
- `undoTimeoutId: NodeJS.Timeout | null` - ID timeoutu dla undo (5 sekund)

## 6. Zarządzanie stanem

### Stan lokalny w PlansList.tsx

Komponent `PlansList` zarządza stanem lokalnym za pomocą React hooks:

```typescript
const [plans, setPlans] = useState<PlanListItemDTO[]>([]);
const [isLoading, setIsLoading] = useState<boolean>(true);
const [error, setError] = useState<ErrorResponseDTO | null>(null);
const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
const [deletedPlan, setDeletedPlan] = useState<PlanListItemDTO | null>(null);
const [undoTimeoutId, setUndoTimeoutId] = useState<NodeJS.Timeout | null>(null);
```

### Custom Hook: usePlansList

**Opis:** Opcjonalny custom hook do zarządzania logiką listy planów, który można wyodrębnić z komponentu `PlansList` dla lepszej reużywalności.

**Funkcjonalność:**
- Pobieranie listy planów z API
- Aktualizacja tytułu planu
- Kopiowanie planu do schowka
- Usuwanie planu z obsługą undo
- Zarządzanie timeoutem undo (5 sekund)

**Typ zwracany:**
```typescript
interface UsePlansListReturn {
  plans: PlanListItemDTO[];
  isLoading: boolean;
  error: ErrorResponseDTO | null;
  loadPlans: () => Promise<void>;
  updatePlanTitle: (planId: string, newTitle: string) => Promise<void>;
  copyPlan: (planId: string) => Promise<void>;
  deletePlan: (planId: string) => Promise<void>;
  undoDelete: () => Promise<void>;
  refresh: () => Promise<void>;
}
```

**Użycie:**
```typescript
const {
  plans,
  isLoading,
  error,
  loadPlans,
  updatePlanTitle,
  copyPlan,
  deletePlan,
  undoDelete,
  refresh,
} = usePlansList(session);
```

### Stan w PlanCard.tsx

Komponent `PlanCard` zarządza lokalnym stanem edycji tytułu:

```typescript
const [isEditing, setIsEditing] = useState<boolean>(false);
const [editValue, setEditValue] = useState<string>(plan.title);
const [validationError, setValidationError] = useState<string | null>(null);
```

### Stan w modalach

Modale (`EditTitleModal`, `DeleteConfirmModal`) zarządzają stanem otwarcia przez props `open` i `onOpenChange` (kontrolowane komponenty).

## 7. Integracja API

### 5.2 List User Plans

**Endpoint:** Supabase client  
**Method:** `GET`  
**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .select('id, title, created_at, updated_at')
  .eq('user_id', userId)
  .order('created_at', { ascending: false });
```

**Request:**
- Brak parametrów (userId pobierany z sesji)

**Response (Success - 200 OK):**
```typescript
PlanListItemDTO[] // Array planów użytkownika
```

**Response (Empty - 200 OK):**
```typescript
[] // Pusta tablica
```

**Error Responses:**
- `401 Unauthorized` - Użytkownik nie jest zalogowany
- `500 Internal Server Error` - Błąd bazy danych

**Obsługa w komponencie:**
```typescript
const loadPlans = async () => {
  setIsLoading(true);
  setError(null);
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('plans')
      .select('id, title, created_at, updated_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    setPlans(data || []);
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

---

### 5.3 Get Plan Details (dla kopiowania)

**Endpoint:** Supabase client  
**Method:** `GET`  
**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .select('*')
  .eq('id', planId)
  .eq('user_id', userId)
  .single();
```

**Request:**
- `planId: string` - UUID planu do skopiowania

**Response (Success - 200 OK):**
```typescript
PlanDetailsDTO // Pełne szczegóły planu
```

**Error Responses:**
- `401 Unauthorized` - Użytkownik nie jest zalogowany
- `403 Forbidden` - Plan należy do innego użytkownika (RLS)
- `404 Not Found` - Plan nie istnieje
- `500 Internal Server Error` - Błąd bazy danych

**Obsługa w komponencie:**
```typescript
const copyPlan = async (planId: string) => {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('plans')
      .select('*')
      .eq('id', planId)
      .eq('user_id', user.id)
      .single();
    
    if (error) throw error;
    if (!data) throw new Error('Plan not found');
    
    // Formatowanie planu do kopiowania
    const formattedText = formatPlanForCopy(data);
    await navigator.clipboard.writeText(formattedText);
    
    toast.success('Skopiowano do schowka');
  } catch (err) {
    toast.error('Nie udało się skopiować planu');
  }
};
```

---

### 5.4 Update Plan Title

**Endpoint:** Supabase client  
**Method:** `PATCH`  
**Implementation:**
```typescript
const { data, error } = await supabase
  .from('plans')
  .update({ title: newTitle })
  .eq('id', planId)
  .eq('user_id', userId)
  .select();
```

**Request:**
- `planId: string` - UUID planu do aktualizacji
- `newTitle: string` - Nowy tytuł (min 3, max 100 znaków)

**Request Body:**
```typescript
UpdatePlanTitleCommand // { title: string }
```

**Validation Rules:**
- `title`: Required, string, min 3 chars, max 100 chars (CHECK constraint w bazie)

**Response (Success - 200 OK):**
```typescript
PlanDetailsDTO // Zaktualizowany plan
```

**Error Responses:**
- `400 Bad Request` - Błąd walidacji (nieprawidłowa długość tytułu)
- `401 Unauthorized` - Użytkownik nie jest zalogowany
- `403 Forbidden` - Plan należy do innego użytkownika (RLS)
- `404 Not Found` - Plan nie istnieje
- `500 Internal Server Error` - Błąd bazy danych

**Obsługa w komponencie:**
```typescript
const updatePlanTitle = async (planId: string, newTitle: string) => {
  // Walidacja client-side
  if (newTitle.length < TITLE_CONSTRAINTS.MIN_LENGTH || 
      newTitle.length > TITLE_CONSTRAINTS.MAX_LENGTH) {
    throw new Error(`Tytuł musi mieć od ${TITLE_CONSTRAINTS.MIN_LENGTH} do ${TITLE_CONSTRAINTS.MAX_LENGTH} znaków`);
  }
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { data, error } = await supabase
      .from('plans')
      .update({ title: newTitle })
      .eq('id', planId)
      .eq('user_id', user.id)
      .select()
      .single();
    
    if (error) throw error;
    
    // Optymistic update
    setPlans(prev => prev.map(p => p.id === planId ? { ...p, title: newTitle } : p));
    toast.success('Zapisano zmiany');
  } catch (err) {
    toast.error('Nie udało się zapisać zmian');
    throw err; // Re-throw dla rollbacku
  }
};
```

---

### 5.5 Delete Plan

**Endpoint:** Supabase client  
**Method:** `DELETE`  
**Implementation:**
```typescript
const { error } = await supabase
  .from('plans')
  .delete()
  .eq('id', planId)
  .eq('user_id', userId);
```

**Request:**
- `planId: string` - UUID planu do usunięcia

**Response (Success - 204 No Content):**
- Brak body odpowiedzi
- Plan trwale usunięty z bazy

**Error Responses:**
- `401 Unauthorized` - Użytkownik nie jest zalogowany
- `403 Forbidden` - Plan należy do innego użytkownika (RLS)
- `404 Not Found` - Plan nie istnieje
- `500 Internal Server Error` - Błąd bazy danych

**Obsługa w komponencie (z undo):**
```typescript
const deletePlan = async (planId: string) => {
  try {
    const planToDelete = plans.find(p => p.id === planId);
    if (!planToDelete) return;
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { error } = await supabase
      .from('plans')
      .delete()
      .eq('id', planId)
      .eq('user_id', user.id);
    
    if (error) throw error;
    
    // Optymistic update
    setPlans(prev => prev.filter(p => p.id !== planId));
    setDeletedPlan(planToDelete);
    
    // Toast z undo
    toast.success('Plan usunięty', {
      action: {
        label: 'Cofnij',
        onClick: () => undoDelete(planToDelete),
      },
      duration: 5000,
    });
    
    // Timeout dla automatycznego usunięcia (5 sekund)
    const timeoutId = setTimeout(() => {
      setDeletedPlan(null);
    }, 5000);
    setUndoTimeoutId(timeoutId);
  } catch (err) {
    toast.error('Nie udało się usunąć planu');
  }
};

const undoDelete = async (deletedPlan: PlanListItemDTO) => {
  if (!deletedPlan) return;
  
  try {
    // Przywrócenie planu (wymaga ponownego utworzenia z pełnymi danymi)
    // W MVP: tylko informujemy użytkownika, że undo nie jest możliwe
    // (plan został trwale usunięty z bazy)
    toast.info('Nie można przywrócić planu. Został trwale usunięty.');
    
    // Alternatywnie: można zaimplementować soft delete w przyszłości
    if (undoTimeoutId) {
      clearTimeout(undoTimeoutId);
      setUndoTimeoutId(null);
    }
    setDeletedPlan(null);
  } catch (err) {
    toast.error('Nie udało się przywrócić planu');
  }
};
```

**Uwaga:** W MVP undo nie jest w pełni funkcjonalne, ponieważ plan jest trwale usunięty z bazy. W przyszłości można zaimplementować soft delete (pole `deleted_at`) aby umożliwić przywracanie.

## 8. Interakcje użytkownika

### 8.1 Przeglądanie listy planów

**Akcja:** Użytkownik otwiera `/plans`
**Rezultat:**
1. Wyświetlenie linku "Powrót do dashboard" na górze strony
2. Wyświetlenie skeleton loaders podczas ładowania
3. Pobranie listy planów z API (sortowanie od najnowszych)
4. Wyświetlenie kart planów w grid layout z przyciskami edytuj/usuń na każdej karcie
5. Jeśli brak planów → wyświetlenie `EmptyState` z CTA do generatora

**Obsługa:**
- `useEffect` w `PlansList` wywołuje `loadPlans()` przy mount
- Stan `isLoading` kontroluje wyświetlanie skeleton vs lista

---

### 8.1a Powrót do dashboard

**Akcja:** Użytkownik klika link "Powrót do dashboard"
**Rezultat:** Przekierowanie do `/dashboard`

**Obsługa:** Standardowy link HTML `<a href="/dashboard">`

---

### 8.2 Kliknięcie w kartę planu

**Akcja:** Użytkownik klika w tytuł planu na karcie  
**Rezultat:** Przekierowanie do `/plans/[id]` (szczegóły planu)

**Obsługa:**
```typescript
const handleTitleClick = (planId: string) => {
  window.location.href = `/plans/${planId}`;
};
```

---

### 8.3 Edycja tytułu planu (Desktop - inline)

**Akcja:** Użytkownik klika przycisk "Edytuj" przy tytule planu  
**Rezultat:**
1. Tytuł przechodzi w tryb edycji (input zamiast tekstu)
2. Użytkownik może edytować tytuł
3. ESC - anulowanie edycji (przywrócenie oryginalnego tytułu)
4. Enter - zapisanie zmian (walidacja + API call)
5. Toast "Zapisano zmiany" po sukcesie

**Obsługa:**
```typescript
const handleEditStart = (planId: string) => {
  setEditingPlanId(planId);
  setEditValue(plans.find(p => p.id === planId)?.title || '');
};

const handleEditSave = async (planId: string, newTitle: string) => {
  // Walidacja
  if (newTitle.length < TITLE_CONSTRAINTS.MIN_LENGTH) {
    setValidationError(`Tytuł musi mieć minimum ${TITLE_CONSTRAINTS.MIN_LENGTH} znaki`);
    return;
  }
  if (newTitle.length > TITLE_CONSTRAINTS.MAX_LENGTH) {
    setValidationError(`Tytuł może mieć maksimum ${TITLE_CONSTRAINTS.MAX_LENGTH} znaków`);
    return;
  }
  
  try {
    await updatePlanTitle(planId, newTitle);
    setEditingPlanId(null);
    setValidationError(null);
  } catch (err) {
    // Błąd już obsłużony w updatePlanTitle
  }
};

const handleEditCancel = () => {
  setEditingPlanId(null);
  setEditValue('');
  setValidationError(null);
};
```

---

### 8.4 Edycja tytułu planu (Mobile - modal)

**Akcja:** Użytkownik klika przycisk "Edytuj" przy tytule planu (na urządzeniu mobilnym)  
**Rezultat:**
1. Otwarcie modala `EditTitleModal` z inputem
2. Użytkownik edytuje tytuł w modalu
3. "Anuluj" - zamknięcie modala bez zapisu
4. "Zapisz" - walidacja + API call + zamknięcie modala
5. Toast "Zapisano zmiany" po sukcesie

**Obsługa:**
- Wykrywanie urządzenia mobilnego przez media query lub szerokość ekranu
- Warunkowe renderowanie: inline editing (desktop) vs modal (mobile)

---

### 8.5 Kopiowanie planu

**Akcja:** Użytkownik klika przycisk "Kopiuj" przy planie  
**Rezultat:**
1. Pobranie pełnych szczegółów planu z API
2. Formatowanie planu do tekstu (markdown lub sformatowany tekst)
3. Skopiowanie do schowka przez `navigator.clipboard.writeText()`
4. Toast "Skopiowano do schowka"

**Obsługa:**
```typescript
const formatPlanForCopy = (plan: PlanDetailsDTO): string => {
  return `# ${plan.title}\n\n` +
         `Data utworzenia: ${formatDate(plan.created_at)}\n\n` +
         `## Twój opis:\n${plan.user_input}\n\n` +
         `## Plan nasadzeń:\n${plan.ai_response}`;
};

const handleCopyPlan = async (planId: string) => {
  try {
    const planDetails = await fetchPlanDetails(planId);
    const formattedText = formatPlanForCopy(planDetails);
    await navigator.clipboard.writeText(formattedText);
    toast.success('Skopiowano do schowka');
  } catch (err) {
    toast.error('Nie udało się skopiować planu');
  }
};
```

---

### 8.5a Edycja planu z listy

**Akcja:** Użytkownik klika przycisk "Edytuj" (ikona ołówka) na karcie planu
**Rezultat:** Przekierowanie do `/plans/[id]?edit=true` (strona szczegółów w trybie edycji)

**Obsługa:**
```typescript
const handlePlanEdit = (planId: string) => {
  window.location.href = `/plans/${planId}?edit=true`;
};
```

---

### 8.6 Usuwanie planu z listy

**Akcja:** Użytkownik klika przycisk "Usuń" (ikona kosza) na karcie planu
**Rezultat:**
1. Wyświetlenie `window.confirm()` z pytaniem o potwierdzenie usunięcia
2. "Anuluj" - zamknięcie dialogu bez usunięcia
3. "OK" - API call do usunięcia planu z bazy
4. Natychmiastowe usunięcie planu z lokalnej listy (optimistic update)
5. Toast "Plan został usunięty"

**Obsługa:**
```typescript
const handlePlanDelete = async (planId: string) => {
  const plan = plans.find((p) => p.id === planId);
  if (!plan) return;

  const confirmed = window.confirm(`Czy na pewno chcesz usunąć plan "${plan.title}"?`);
  if (!confirmed) return;

  try {
    const { error } = await supabase.from("plans").delete().eq("id", planId);
    if (error) throw error;

    setPlans((prev) => prev.filter((p) => p.id !== planId));
    toast.success("Plan został usunięty");
  } catch (err) {
    toast.error("Nie udało się usunąć planu");
  }
};
```

**Uwaga:** Usunięcie jest trwałe - brak funkcji undo w uproszczonej implementacji.

---

### 8.7 Odświeżanie listy planów

**Akcja:** Użytkownik klika przycisk odświeżania (opcjonalnie)  
**Rezultat:**
1. Wyświetlenie skeleton loaders
2. Ponowne pobranie listy planów z API
3. Aktualizacja listy

**Obsługa:**
```typescript
const handleRefresh = async () => {
  await loadPlans();
  toast.success('Lista odświeżona');
};
```

---

### 8.8 Przejście do generatora (z EmptyState)

**Akcja:** Użytkownik klika "Utwórz plan" w `EmptyState`  
**Rezultat:** Przekierowanie do `/generate`

**Obsługa:**
```typescript
const handleCreateClick = () => {
  window.location.href = '/generate';
};
```

## 9. Warunki i walidacja

### 9.1 Walidacja autentykacji

**Warunek:** Użytkownik musi być zalogowany  
**Weryfikacja:** Middleware sprawdza `Astro.locals.session`  
**Komponent:** `PlansPage.astro`  
**Wpływ na UI:**
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/plans`
- Jeśli sesja istnieje → renderowanie `PlansList`

---

### 9.2 Walidacja długości tytułu (client-side)

**Warunek:** Tytuł planu musi mieć od 3 do 100 znaków  
**Weryfikacja:** Client-side walidacja przed wysłaniem do API  
**Komponenty:** `PlanCard.tsx` (inline editing), `EditTitleModal.tsx`  
**Wpływ na UI:**
- Jeśli tytuł < 3 znaki → wyświetlenie komunikatu błędu pod inputem
- Jeśli tytuł > 100 znaków → wyświetlenie komunikatu błędu pod inputem
- Przycisk "Zapisz" jest zablokowany jeśli walidacja nie przechodzi
- Input ma czerwony border jeśli występuje błąd

**Implementacja:**
```typescript
const validateTitle = (title: string): string | null => {
  if (title.length < TITLE_CONSTRAINTS.MIN_LENGTH) {
    return `Tytuł musi mieć minimum ${TITLE_CONSTRAINTS.MIN_LENGTH} znaki`;
  }
  if (title.length > TITLE_CONSTRAINTS.MAX_LENGTH) {
    return `Tytuł może mieć maksimum ${TITLE_CONSTRAINTS.MAX_LENGTH} znaków`;
  }
  return null;
};
```

---

### 9.3 Walidacja długości tytułu (server-side)

**Warunek:** Tytuł planu musi mieć od 3 do 100 znaków (CHECK constraint w bazie)  
**Weryfikacja:** Supabase CHECK constraint  
**Komponent:** API endpoint (Supabase)  
**Wpływ na UI:**
- Jeśli walidacja nie przechodzi → błąd 400 Bad Request
- Toast "Nie udało się zapisać zmian" z komunikatem błędu
- Rollback optymistic update (przywrócenie oryginalnego tytułu)

---

### 9.4 Walidacja uprawnień użytkownika

**Warunek:** Użytkownik może edytować/kopiować/usunąć tylko swoje plany  
**Weryfikacja:** RLS (Row Level Security) w Supabase  
**Komponenty:** Wszystkie operacje CRUD  
**Wpływ na UI:**
- Jeśli użytkownik próbuje edytować plan innego użytkownika → błąd 403 Forbidden
- Toast "Brak uprawnień do wykonania tej operacji"
- RLS automatycznie filtruje zapytania, więc użytkownik nie zobaczy planów innych użytkowników

---

### 9.5 Walidacja istnienia planu

**Warunek:** Plan musi istnieć przed operacjami (edycja, kopiowanie, usuwanie)  
**Weryfikacja:** Sprawdzenie czy plan istnieje w lokalnej liście przed operacją  
**Komponenty:** `PlanCard.tsx`, `PlansList.tsx`  
**Wpływ na UI:**
- Jeśli plan nie istnieje → toast "Plan nie został znaleziony"
- Operacja nie jest wykonywana

---

### 9.6 Walidacja dostępności Clipboard API

**Warunek:** `navigator.clipboard` musi być dostępne (HTTPS lub localhost)  
**Weryfikacja:** Sprawdzenie `navigator.clipboard` przed użyciem  
**Komponent:** `PlansList.tsx` (funkcja `copyPlan`)  
**Wpływ na UI:**
- Jeśli Clipboard API nie jest dostępne → fallback do `document.execCommand('copy')`
- Toast "Skopiowano do schowka" (lub błąd jeśli fallback też nie działa)

---

### 9.7 Walidacja stanu ładowania

**Warunek:** Operacje nie powinny być wykonywane podczas ładowania  
**Weryfikacja:** Sprawdzenie `isLoading` przed operacjami  
**Komponenty:** Wszystkie komponenty z akcjami  
**Wpływ na UI:**
- Przyciski są zablokowane (`disabled`) podczas `isLoading`
- Skeleton loaders są wyświetlane zamiast listy podczas ładowania

## 10. Obsługa błędów

### 10.1 Błąd autentykacji (401 Unauthorized)

**Scenariusz:** Użytkownik nie jest zalogowany lub sesja wygasła  
**Obsługa:**
- Middleware przekierowuje do `/login?returnUrl=/plans`
- Toast "Sesja wygasła. Zaloguj się ponownie"

**Implementacja:**
```typescript
if (error?.code === 'PGRST301' || error?.message.includes('JWT')) {
  window.location.href = `/login?returnUrl=/plans`;
  return;
}
```

---

### 10.2 Błąd pobierania listy planów (500 Internal Server Error)

**Scenariusz:** Błąd bazy danych podczas pobierania listy planów  
**Obsługa:**
- Wyświetlenie komunikatu błędu w komponencie (zamiast listy)
- Przycisk "Spróbuj ponownie" do retry
- Toast "Nie udało się załadować listy planów"

**Implementacja:**
```typescript
if (error) {
  setError({
    error: 'Nie udało się załadować listy planów',
    code: 'LOAD_ERROR',
    details: { originalError: error },
  });
  toast.error('Nie udało się załadować listy planów');
}
```

---

### 10.3 Błąd walidacji tytułu (400 Bad Request)

**Scenariusz:** Tytuł planu nie spełnia wymagań (min 3, max 100 znaków)  
**Obsługa:**
- Client-side walidacja przed wysłaniem (zapobiega większości błędów)
- Jeśli błąd nadal występuje → wyświetlenie komunikatu błędu pod inputem
- Toast "Nieprawidłowy tytuł planu"
- Rollback optymistic update

**Implementacja:**
```typescript
if (error?.code === '23514') { // CHECK constraint violation
  setValidationError('Tytuł musi mieć od 3 do 100 znaków');
  toast.error('Nieprawidłowy tytuł planu');
  // Rollback
  setPlans(prev => prev.map(p => p.id === planId ? originalPlan : p));
}
```

---

### 10.4 Błąd uprawnień (403 Forbidden)

**Scenariusz:** Użytkownik próbuje edytować/usunąć plan innego użytkownika  
**Obsługa:**
- Toast "Brak uprawnień do wykonania tej operacji"
- Operacja nie jest wykonywana
- RLS automatycznie blokuje zapytania, więc ten błąd nie powinien wystąpić w normalnych warunkach

**Implementacja:**
```typescript
if (error?.code === '42501') { // Insufficient privilege
  toast.error('Brak uprawnień do wykonania tej operacji');
  return;
}
```

---

### 10.5 Błąd nieznalezienia planu (404 Not Found)

**Scenariusz:** Plan został usunięty przez innego użytkownika lub nie istnieje  
**Obsługa:**
- Toast "Plan nie został znaleziony"
- Odświeżenie listy planów (plan zostanie usunięty z listy)
- Przekierowanie do `/plans` jeśli użytkownik był na szczegółach planu

**Implementacja:**
```typescript
if (error?.code === 'PGRST116') { // Not found
  toast.error('Plan nie został znaleziony');
  await loadPlans(); // Odświeżenie listy
}
```

---

### 10.6 Błąd kopiowania do schowka

**Scenariusz:** Clipboard API nie jest dostępne lub operacja kopiowania nie powiodła się  
**Obsługa:**
- Fallback do `document.execCommand('copy')` jeśli dostępne
- Toast "Nie udało się skopiować planu. Spróbuj ręcznie skopiować tekst."
- Wyświetlenie tekstu planu w modalu jako alternatywa

**Implementacja:**
```typescript
try {
  await navigator.clipboard.writeText(formattedText);
  toast.success('Skopiowano do schowka');
} catch (err) {
  // Fallback
  const textArea = document.createElement('textarea');
  textArea.value = formattedText;
  document.body.appendChild(textArea);
  textArea.select();
  try {
    document.execCommand('copy');
    toast.success('Skopiowano do schowka');
  } catch (fallbackErr) {
    toast.error('Nie udało się skopiować planu. Spróbuj ręcznie skopiować tekst.');
  }
  document.body.removeChild(textArea);
}
```

---

### 10.7 Błąd sieci (Network Error)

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

### 10.8 Błąd podczas undo usunięcia

**Scenariusz:** Próba przywrócenia usuniętego planu (w MVP nie jest możliwe)  
**Obsługa:**
- Toast "Nie można przywrócić planu. Został trwale usunięty."
- Wyczyszczenie `deletedPlan` i `undoTimeoutId`

**Implementacja:**
```typescript
const undoDelete = async (deletedPlan: PlanListItemDTO) => {
  // W MVP: undo nie jest możliwe (plan został trwale usunięty)
  toast.info('Nie można przywrócić planu. Został trwale usunięty.');
  
  if (undoTimeoutId) {
    clearTimeout(undoTimeoutId);
    setUndoTimeoutId(null);
  }
  setDeletedPlan(null);
};
```

---

### 10.9 Obsługa przypadków brzegowych

**Pusta lista planów:**
- Wyświetlenie `EmptyState` zamiast pustej listy
- CTA do generatora planów

**Brak danych w odpowiedzi API:**
- Traktowanie jako pusta lista (wyświetlenie `EmptyState`)

**Duplikacja planów w liście:**
- Filtrowanie duplikatów po ID przed wyświetleniem
- Logowanie ostrzeżenia w konsoli (development)

**Równoczesna edycja tego samego planu:**
- Ostatnia zmiana wygrywa (optymistic update)
- Toast "Plan został zaktualizowany przez innego użytkownika" (jeśli wykryto konflikt)

## 11. Kroki implementacji

### Krok 1: Utworzenie strony Astro

1. Utworzyć plik `src/pages/plans/index.astro`
2. Zaimportować `Layout.astro` i `PlansList.tsx`
3. Sprawdzić autentykację użytkownika (via `Astro.locals.session`)
4. Przekazać `session` do komponentu React `PlansList`
5. Dodać meta tagi SEO (opcjonalnie)

---

### Krok 2: Utworzenie głównego komponentu PlansList.tsx

1. Utworzyć plik `src/components/PlansList.tsx`
2. Zaimportować wymagane zależności:
   - `useState`, `useEffect` z React
   - `useSupabaseClient` hook (lub utworzyć własny)
   - Typy: `PlanListItemDTO`, `ErrorResponseDTO`, `Session`
   - Komponenty shadcn/ui: `Card`, `Skeleton`, `Toast`
3. Zaimplementować stan komponentu:
   - `plans`, `isLoading`, `error`, `editingPlanId`, `deletedPlan`, `undoTimeoutId`
4. Zaimplementować funkcję `loadPlans()` do pobierania listy planów
5. Zaimplementować `useEffect` do wywołania `loadPlans()` przy mount
6. Zaimplementować funkcje akcji:
   - `updatePlanTitle()`
   - `copyPlan()`
   - `deletePlan()`
   - `undoDelete()`
7. Zaimplementować renderowanie:
   - Loading state: `PlansListSkeleton`
   - Error state: komunikat błędu z przyciskiem retry
   - Empty state: `EmptyState`
   - Success state: `PlansGrid` z kartami planów

---

### Krok 3: Utworzenie komponentu PlanCard.tsx

1. Utworzyć plik `src/components/PlanCard.tsx`
2. Zaimportować wymagane zależności:
   - Komponenty shadcn/ui: `Card`, `Button`, `Input`
   - Typy: `PlanListItemDTO`, `UpdatePlanTitleCommand`
   - Ikony (lucide-react): `Edit`, `Copy`, `Trash2`, `ExternalLink`
3. Zaimplementować stan edycji:
   - `isEditing`, `editValue`, `validationError`
4. Zaimplementować funkcje:
   - `handleEditStart()`, `handleEditSave()`, `handleEditCancel()`
   - `handleTitleClick()` - przekierowanie do szczegółów
   - `handleCopyClick()`, `handleDeleteClick()`
5. Zaimplementować walidację tytułu (client-side)
6. Zaimplementować renderowanie:
   - `Card` z `CardHeader` (tytuł z inline editing)
   - `CardContent` (data utworzenia)
   - `CardFooter` (przyciski akcji)
7. Dodać obsługę klawiatury (ESC/Enter) podczas edycji
8. Dodać wykrywanie urządzenia mobilnego (media query) dla warunkowego renderowania inline vs modal

---

### Krok 4: Utworzenie komponentu EmptyState.tsx

1. Utworzyć plik `src/components/EmptyState.tsx`
2. Zaimportować komponenty shadcn/ui: `Button`
3. Zaimplementować renderowanie:
   - Ikona (opcjonalnie)
   - Nagłówek i opis
   - Przycisk CTA do `/generate`
4. Dodać styling (Tailwind CSS)

---

### Krok 5: Utworzenie komponentu PlansListSkeleton.tsx

1. Utworzyć plik `src/components/PlansListSkeleton.tsx`
2. Zaimportować komponent shadcn/ui: `Skeleton`, `Card`
3. Zaimplementować grid z skeleton cards (1 kolumna mobile, 2-3 desktop)
4. Dodać skeleton loaders dla tytułu, daty, przycisków

---

### Krok 6: Utworzenie komponentu EditTitleModal.tsx

1. Utworzyć plik `src/components/EditTitleModal.tsx`
2. Zaimportować komponenty shadcn/ui: `Dialog`, `Input`, `Button`
3. Zaimplementować stan:
   - `editValue`, `validationError`
4. Zaimplementować funkcje:
   - `handleSave()` - walidacja + wywołanie `onSave`
   - `handleCancel()` - zamknięcie modala
5. Zaimplementować renderowanie:
   - `Dialog` z `DialogHeader`, `DialogContent`, `DialogFooter`
   - Input z walidacją
   - Przyciski "Anuluj" i "Zapisz"

---

### Krok 7: Utworzenie komponentu DeleteConfirmModal.tsx

1. Utworzyć plik `src/components/DeleteConfirmModal.tsx`
2. Zaimportować komponent shadcn/ui: `AlertDialog`
3. Zaimplementować renderowanie:
   - `AlertDialog` z ostrzeżeniem
   - Przyciski "Anuluj" i "Usuń"
4. Dodać obsługę `onConfirm` i `onCancel`

---

### Krok 8: Integracja z Supabase

1. Utworzyć hook `useSupabaseClient()` (jeśli nie istnieje) w `src/lib/hooks/useSupabaseClient.ts`
2. Zaimplementować funkcje API w `PlansList.tsx`:
   - `loadPlans()` - GET `/plans`
   - `updatePlanTitle()` - PATCH `/plans/:id`
   - `fetchPlanDetails()` - GET `/plans/:id` (dla kopiowania)
   - `deletePlan()` - DELETE `/plans/:id`
3. Dodać obsługę błędów dla każdej funkcji
4. Dodać optymistic updates gdzie odpowiednie

---

### Krok 9: Implementacja funkcji pomocniczych

1. Utworzyć plik `src/lib/utils/plans.ts` z funkcjami:
   - `formatPlanForCopy(plan: PlanDetailsDTO): string` - formatowanie planu do kopiowania
   - `formatDate(date: string): string` - formatowanie daty (polski format)
   - `formatRelativeTime(date: string): string` - relatywny czas (np. "2 dni temu")
   - `validateTitle(title: string): string | null` - walidacja tytułu
2. Dodać testy jednostkowe dla funkcji pomocniczych (opcjonalnie)

---

### Krok 10: Integracja Toast notifications

1. Dodać `Toaster` (sonner) do `Layout.astro` (jeśli jeszcze nie dodany)
2. Użyć `useToast()` hook w `PlansList.tsx` do wyświetlania powiadomień
3. Dodać toasty dla wszystkich operacji:
   - Sukces: "Zapisano zmiany", "Skopiowano do schowka", "Plan usunięty"
   - Błąd: "Nie udało się zapisać zmian", "Nie udało się skopiować planu", itp.
   - Info: "Nie można przywrócić planu" (undo)

---

### Krok 11: Implementacja undo dla usunięcia

1. W `PlansList.tsx` zaimplementować logikę undo:
   - Zapisać usunięty plan w `deletedPlan`
   - Wyświetlić toast z przyciskiem "Cofnij" (5 sekund)
   - Ustawić timeout na 5 sekund dla automatycznego finalizowania
   - Zaimplementować `undoDelete()` (w MVP: tylko informacja, że undo nie jest możliwe)
2. Dodać cleanup timeout przy unmount komponentu

---

### Krok 12: Styling i responsywność

1. Dodać Tailwind CSS classes dla:
   - Grid layout (1 kolumna mobile, 2-3 desktop)
   - Hover effects na kartach
   - Responsive breakpoints
   - Spacing i typography
2. Dodać animacje (opcjonalnie):
   - Fade-in dla listy planów
   - Slide-in dla modali
   - Loading spinner

---

### Krok 13: Dostępność (a11y)

1. Dodać ARIA labels dla przycisków akcji:
   - `aria-label="Edytuj tytuł planu"`
   - `aria-label="Kopiuj plan do schowka"`
   - `aria-label="Usuń plan"`
2. Dodać `aria-describedby` dla komunikatów błędów
3. Dodać keyboard navigation:
   - Tab order
   - ESC do zamknięcia modali
   - Enter do zapisu podczas edycji
4. Dodać focus management w modalach

---

### Krok 14: Testy (opcjonalnie)

1. Utworzyć testy E2E (Playwright) dla:
   - Wyświetlanie listy planów
   - Edycja tytułu planu
   - Kopiowanie planu
   - Usuwanie planu
2. Utworzyć testy jednostkowe (Vitest) dla:
   - Funkcje pomocnicze (`formatPlanForCopy`, `validateTitle`)
   - Walidacja tytułu

---

### Krok 15: Optymalizacja wydajności

1. Dodać lazy loading dla komponentów (jeśli potrzebne)
2. Dodać memoization dla `PlanCard` (React.memo) jeśli lista jest duża
3. Rozważyć virtual scrolling dla >50 planów (opcjonalnie w MVP)
4. Dodać debounce dla operacji odświeżania (jeśli potrzebne)

---

### Krok 16: Dokumentacja i cleanup

1. Dodać komentarze JSDoc do funkcji API
2. Sprawdzić czy wszystkie typy są poprawnie zaimportowane
3. Uruchomić linter i naprawić błędy
4. Sprawdzić czy wszystkie komponenty są zgodne z design system (shadcn/ui)

---

### Krok 17: Testowanie manualne

1. Przetestować wszystkie scenariusze użytkownika:
   - Wyświetlanie listy planów (z planami i bez)
   - Edycja tytułu (desktop inline, mobile modal)
   - Kopiowanie planu
   - Usuwanie planu z undo
   - Obsługa błędów (brak połączenia, błędy API)
2. Przetestować responsywność na różnych urządzeniach
3. Przetestować dostępność (keyboard navigation, screen reader)

---

### Krok 18: Code review i poprawki

1. Przeprowadzić code review
2. Naprawić znalezione błędy i problemy
3. Zoptymalizować kod jeśli potrzebne
4. Upewnić się, że wszystkie wymagania z PRD są spełnione
