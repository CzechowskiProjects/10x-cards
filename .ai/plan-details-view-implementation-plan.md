# Plan implementacji widoku Szczegóły Planu

## 1. Przegląd

Widok "Szczegóły Planu" (`/plans/[id]`) to chroniona strona aplikacji GardenPlanner AI, która wyświetla pełne szczegóły wygenerowanego planu ogrodowego. Widok umożliwia przeglądanie planu (renderowany markdown), edycję tytułu (inline editing na desktop, modal na mobile), kopiowanie planu do schowka oraz usuwanie planu z potwierdzeniem. Widok jest zaimplementowany jako strona Astro z React islands dla interaktywnych komponentów.

**Główne funkcjonalności:**
- Wyświetlanie pełnych szczegółów planu (tytuł, data utworzenia, input użytkownika, plan w markdown)
- Renderowanie markdown do HTML z sanitizacją
- Inline editing tytułu (desktop) lub modal (mobile)
- Kopiowanie planu do schowka (sformatowany tekst lub markdown)
- Usuwanie planu z modalem potwierdzenia
- Przekierowanie do listy planów po usunięciu
- Obsługa błędów 404 jeśli plan nie istnieje lub należy do innego użytkownika

## 2. Routing widoku

**Ścieżka:** `/plans/[id]` (UUID planu)  
**Plik:** `src/pages/plans/[id].astro`  
**Typ:** Chroniona (wymaga autentykacji)  
**Middleware:** Sprawdza autentykację użytkownika przed renderowaniem

**Przekierowania:**
- Jeśli użytkownik nie jest zalogowany → `/login?returnUrl=/plans/[id]`
- Jeśli plan nie istnieje lub należy do innego użytkownika → `/plans` (404)
- Po usunięciu planu → `/plans` (z toastem "Plan usunięty")

## 3. Struktura komponentów

```
PlanDetailsPage.astro (Astro page)
├── Layout.astro (wspólny layout)
└── PlanDetails.tsx (React island - główny komponent)
    ├── PlanDetailsHeader (nagłówek z breadcrumb)
    ├── PlanDetailsContent (główna zawartość)
    │   ├── PlanTitleSection (tytuł z inline editing)
    │   │   ├── InlineTitleEditor (desktop)
    │   │   └── EditTitleButton (mobile - otwiera modal)
    │   ├── PlanMetadata (data utworzenia i aktualizacji)
    │   ├── PlanUserInput (oryginalny input użytkownika, zwijany)
    │   │   └── CollapsibleSection (shadcn/ui)
    │   ├── MarkdownRenderer.tsx (renderowanie markdown)
    │   │   └── SanitizedMarkdown (sanitizowany HTML)
    │   └── ActionButtons (przyciski akcji)
    │       ├── CopyPlanButton
    │       └── DeletePlanButton
    ├── EditTitleModal.tsx (modal edycji tytułu - mobile)
    └── DeleteConfirmModal.tsx (modal potwierdzenia usunięcia)
```

**Komponenty shadcn/ui:**
- `Card` - kontener dla sekcji planu
- `Button` - przyciski akcji
- `Input` - input dla edycji tytułu
- `Dialog` - modal edycji tytułu
- `AlertDialog` - modal potwierdzenia usunięcia
- `Skeleton` - loading state
- `Collapsible` - sekcja zwijana dla input użytkownika
- `Toast` (via sonner) - powiadomienia

**Biblioteki zewnętrzne:**
- `react-markdown` - renderowanie markdown do React components
- `dompurify` - sanitizacja HTML (zapobieganie XSS)
- `remark-gfm` (opcjonalnie) - wsparcie dla GitHub Flavored Markdown

## 4. Szczegóły komponentów

### PlanDetailsPage.astro

**Opis komponentu:** Główna strona Astro renderująca widok szczegółów planu. Pobiera `id` planu z parametrów URL i przekazuje do komponentu React.

**Główne elementy:**
- Import `Layout.astro` dla wspólnego layoutu
- Import `PlanDetails.tsx` jako React island
- Pobranie `id` z `Astro.params.id`
- Przekazanie `session` z `Astro.locals.session` do komponentu React
- Przekazanie `planId` do komponentu React
- Meta tagi SEO (opcjonalnie)

**Obsługiwane zdarzenia:** Brak (komponent Astro jest statyczny)

**Warunki walidacji:**
- Sprawdzenie czy użytkownik jest zalogowany (via middleware)
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/plans/[id]`
- Walidacja formatu UUID `planId` (opcjonalnie)

**Typy:**
- `Session` z `@supabase/supabase-js` (przekazywany do React island)
- `string` - `planId` z parametrów URL

**Propsy:** Brak (komponent Astro)

---

### PlanDetails.tsx

**Opis komponentu:** Główny React island zarządzający stanem szczegółów planu, pobieraniem danych z API, renderowaniem markdown oraz koordynacją interakcji użytkownika (edycja, kopiowanie, usuwanie).

**Główne elementy:**
- `useState` dla szczegółów planu (`plan: PlanDetailsDTO | null`)
- `useState` dla stanu ładowania (`isLoading: boolean`)
- `useState` dla stanu błędu (`error: ErrorResponseDTO | null`)
- `useState` dla edytowanego tytułu (`editingTitle: boolean`)
- `useState` dla wartości edycji (`editValue: string`)
- `useState` dla walidacji (`validationError: string | null`)
- `useState` dla otwartego modala (`deleteModalOpen: boolean`)
- `useEffect` do pobrania planu przy mount
- `useSupabaseClient()` hook do inicjalizacji klienta Supabase
- `useToast()` hook do wyświetlania powiadomień

**Obsługiwane zdarzenia:**
- `handleLoadPlan()` - pobranie szczegółów planu z API
- `handleEditTitleStart()` - rozpoczęcie edycji tytułu
- `handleEditTitleSave()` - zapisanie nowego tytułu
- `handleEditTitleCancel()` - anulowanie edycji tytułu
- `handleCopyPlan()` - kopiowanie planu do schowka
- `handleDeletePlan()` - otwarcie modala potwierdzenia usunięcia
- `handleDeleteConfirm()` - potwierdzenie i wykonanie usunięcia
- `handleBackToList()` - powrót do listy planów

**Obsługiwana walidacja:**
- Walidacja tytułu przed zapisem: min 3 znaki, max 100 znaków (zgodnie z `TITLE_CONSTRAINTS`)
- Sprawdzenie czy plan istnieje przed operacjami
- Walidacja uprawnień użytkownika (RLS zapewnia dostęp tylko do własnych planów)

**Typy:**
- `PlanDetailsDTO` - pełne szczegóły planu
- `UpdatePlanTitleCommand` - dane do aktualizacji tytułu
- `ErrorResponseDTO` - typ dla błędów API
- `Session` - typ dla sesji użytkownika

**Propsy:**
```typescript
interface PlanDetailsProps {
  session: Session | null;
  planId: string;
}
```

---

### MarkdownRenderer.tsx

**Opis komponentu:** Komponent renderujący markdown do HTML z sanitizacją dla bezpieczeństwa (zapobieganie XSS).

**Główne elementy:**
- `react-markdown` do renderowania markdown
- `dompurify` do sanitizacji HTML
- `remark-gfm` (opcjonalnie) dla GitHub Flavored Markdown
- Własne style CSS dla markdown (nagłówki, listy, akapity, kod)

**Obsługiwane zdarzenia:** Brak (komponent prezentacyjny)

**Obsługiwana walidacja:**
- Sanitizacja HTML przed renderowaniem (usunięcie potencjalnie niebezpiecznych tagów)
- Walidacja czy `markdown` jest stringiem

**Typy:**
- `string` - markdown do renderowania

**Propsy:**
```typescript
interface MarkdownRendererProps {
  markdown: string;
  className?: string;
}
```

---

### InlineTitleEditor.tsx

**Opis komponentu:** Komponent do inline edycji tytułu planu (desktop). Wyświetla input zamiast tekstu podczas edycji.

**Główne elementy:**
- Warunkowe renderowanie: tekst tytułu vs input
- `Input` (shadcn/ui) dla edycji
- Przyciski "Zapisz" i "Anuluj" (opcjonalnie, lub ESC/Enter)
- Komunikat błędu walidacji (jeśli występuje)

**Obsługiwane zdarzenia:**
- `onEditStart()` - rozpoczęcie edycji
- `onEditSave(newTitle)` - zapisanie nowego tytułu
- `onEditCancel()` - anulowanie edycji
- `onKeyDown(event)` - obsługa ESC/Enter podczas edycji

**Obsługiwana walidacja:**
- Walidacja długości tytułu podczas edycji (min 3, max 100 znaków)
- Wyświetlanie komunikatu błędu pod inputem jeśli walidacja nie przechodzi
- Blokada zapisu jeśli tytuł jest nieprawidłowy

**Typy:**
- `string` - aktualny tytuł planu
- `string | null` - komunikat błędu walidacji

**Propsy:**
```typescript
interface InlineTitleEditorProps {
  title: string;
  isEditing: boolean;
  onEditStart: () => void;
  onEditSave: (newTitle: string) => Promise<void>;
  onEditCancel: () => void;
  validationError?: string | null;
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
- `string` - aktualny tytuł planu
- `string | null` - komunikat błędu walidacji

**Propsy:**
```typescript
interface EditTitleModalProps {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (newTitle: string) => Promise<void>;
  validationError?: string | null;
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
- `string` - tytuł planu do usunięcia (dla wyświetlenia w komunikacie)

**Propsy:**
```typescript
interface DeleteConfirmModalProps {
  planTitle: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
}
```

---

### ActionButtons.tsx

**Opis komponentu:** Grupa przycisków akcji (kopiuj, usuń) wyświetlana w sekcji akcji planu.

**Główne elementy:**
- `Button` (shadcn/ui) dla każdej akcji
- Ikony (lucide-react): `Copy`, `Trash2`
- Tooltip (opcjonalnie) z opisem akcji

**Obsługiwane zdarzenia:**
- `onCopyClick()` - kopiowanie planu do schowka
- `onDeleteClick()` - otwarcie modala potwierdzenia usunięcia

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:**
```typescript
interface ActionButtonsProps {
  onCopy: () => Promise<void>;
  onDelete: () => void;
  isDeleting?: boolean; // flaga dla loading state podczas usuwania
}
```

---

### PlanDetailsSkeleton.tsx

**Opis komponentu:** Komponent wyświetlający skeleton loaders podczas ładowania szczegółów planu.

**Główne elementy:**
- `Skeleton` komponenty (shadcn/ui) dla tytułu, metadanych, treści planu

**Obsługiwane zdarzenia:** Brak

**Obsługiwana walidacja:** Brak

**Typy:** Brak

**Propsy:** Brak

---

### CollapsibleUserInput.tsx (opcjonalny)

**Opis komponentu:** Komponent wyświetlający oryginalny input użytkownika w zwijanej sekcji.

**Główne elementy:**
- `Collapsible` (shadcn/ui) jako kontener
- `CollapsibleTrigger` z przyciskiem "Pokaż/Ukryj oryginalny opis"
- `CollapsibleContent` z tekstem input użytkownika

**Obsługiwane zdarzenia:**
- `onToggle()` - przełączenie widoczności sekcji

**Obsługiwana walidacja:** Brak

**Typy:**
- `string` - oryginalny input użytkownika

**Propsy:**
```typescript
interface CollapsibleUserInputProps {
  userInput: string;
}
```

## 5. Typy

### PlanDetailsDTO

**Źródło:** `src/types.ts`  
**Opis:** Pełne szczegóły planu używane w widoku szczegółów.

```typescript
export type PlanDetailsDTO = Plan;
```

**Pola:**
- `id: string` - UUID planu
- `user_id: string` - UUID użytkownika
- `title: string` - Tytuł planu (min 3, max 100 znaków)
- `user_input: string` - Oryginalny input użytkownika
- `ai_response: string` - Odpowiedź AI (markdown)
- `created_at: string` - Data utworzenia (ISO 8601)
- `updated_at: string` - Data ostatniej aktualizacji (ISO 8601)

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

### ViewModel: PlanDetailsViewModel

**Opis:** Niestandardowy typ ViewModel dla komponentu `PlanDetails`, zawierający sformatowane dane do wyświetlenia.

```typescript
interface PlanDetailsViewModel {
  id: string;
  title: string;
  formattedCreatedDate: string; // np. "15 stycznia 2024"
  formattedUpdatedDate: string; // np. "16 stycznia 2024"
  relativeCreatedTime: string; // np. "2 dni temu"
  userInput: string;
  markdownContent: string;
  isNew: boolean; // czy plan został utworzony w ciągu ostatnich 7 dni
  hasUserInput: boolean; // czy input użytkownika nie jest pusty
}
```

**Pola:**
- `id: string` - UUID planu
- `title: string` - Tytuł planu
- `formattedCreatedDate: string` - Sformatowana data utworzenia (polski format)
- `formattedUpdatedDate: string` - Sformatowana data ostatniej aktualizacji (polski format)
- `relativeCreatedTime: string` - Relatywny czas utworzenia (np. "2 dni temu")
- `userInput: string` - Oryginalny input użytkownika
- `markdownContent: string` - Treść planu w markdown
- `isNew: boolean` - Flaga wskazująca czy plan jest nowy (utworzony w ciągu 7 dni)
- `hasUserInput: boolean` - Flaga wskazująca czy input użytkownika nie jest pusty

## 6. Zarządzanie stanem

### Stan lokalny w PlanDetails.tsx

Komponent `PlanDetails` zarządza stanem lokalnym za pomocą React hooks:

```typescript
const [plan, setPlan] = useState<PlanDetailsDTO | null>(null);
const [isLoading, setIsLoading] = useState<boolean>(true);
const [error, setError] = useState<ErrorResponseDTO | null>(null);
const [editingTitle, setEditingTitle] = useState<boolean>(false);
const [editValue, setEditValue] = useState<string>('');
const [validationError, setValidationError] = useState<string | null>(null);
const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
const [isDeleting, setIsDeleting] = useState<boolean>(false);
```

### Custom Hook: usePlanDetails

**Opis:** Opcjonalny custom hook do zarządzania logiką szczegółów planu, który można wyodrębnić z komponentu `PlanDetails` dla lepszej reużywalności.

**Funkcjonalność:**
- Pobieranie szczegółów planu z API
- Aktualizacja tytułu planu
- Kopiowanie planu do schowka
- Usuwanie planu
- Zarządzanie stanem edycji tytułu

**Typ zwracany:**
```typescript
interface UsePlanDetailsReturn {
  plan: PlanDetailsDTO | null;
  isLoading: boolean;
  error: ErrorResponseDTO | null;
  editingTitle: boolean;
  editValue: string;
  validationError: string | null;
  deleteModalOpen: boolean;
  isDeleting: boolean;
  loadPlan: () => Promise<void>;
  startEditTitle: () => void;
  saveTitle: (newTitle: string) => Promise<void>;
  cancelEditTitle: () => void;
  copyPlan: () => Promise<void>;
  openDeleteModal: () => void;
  closeDeleteModal: () => void;
  deletePlan: () => Promise<void>;
}
```

**Użycie:**
```typescript
const {
  plan,
  isLoading,
  error,
  editingTitle,
  editValue,
  validationError,
  deleteModalOpen,
  isDeleting,
  loadPlan,
  startEditTitle,
  saveTitle,
  cancelEditTitle,
  copyPlan,
  openDeleteModal,
  closeDeleteModal,
  deletePlan,
} = usePlanDetails(session, planId);
```

## 7. Integracja API

### 5.3 Get Plan Details

**Endpoint:** Supabase client  
**Method:** `GET`  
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

**Request:**
- `planId: string` - UUID planu (z parametrów URL)
- `userId: string` - UUID użytkownika (pobierany z sesji)

**Response (Success - 200 OK):**
```typescript
PlanDetailsDTO // Pełne szczegóły planu
```

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks query)
- `404 Not Found` - Plan with given ID not found
- `500 Internal Server Error` - Database error

**Obsługa w komponencie:**
```typescript
const loadPlan = async () => {
  setIsLoading(true);
  setError(null);
  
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
    
    setPlan(data);
  } catch (err) {
    setError({
      error: err instanceof Error ? err.message : 'Failed to load plan',
      code: 'LOAD_ERROR',
    });
    
    // Przekierowanie do /plans jeśli plan nie istnieje
    if (err?.code === 'PGRST116') {
      setTimeout(() => {
        window.location.href = '/plans';
      }, 2000);
    }
  } finally {
    setIsLoading(false);
  }
};
```

---

### 5.4 Update Plan Title

**Endpoint:** Supabase client  
**Method:** `PATCH`  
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

**Request:**
- `planId: string` - UUID planu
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
- `400 Bad Request` - Validation error
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks update)
- `404 Not Found` - Plan with given ID not found
- `500 Internal Server Error` - Database error

**Obsługa w komponencie (z optymistic update):**
```typescript
const saveTitle = async (newTitle: string) => {
  // Walidacja client-side
  if (newTitle.length < TITLE_CONSTRAINTS.MIN_LENGTH || 
      newTitle.length > TITLE_CONSTRAINTS.MAX_LENGTH) {
    setValidationError(`Tytuł musi mieć od ${TITLE_CONSTRAINTS.MIN_LENGTH} do ${TITLE_CONSTRAINTS.MAX_LENGTH} znaków`);
    return;
  }
  
  // Optymistic update
  const previousTitle = plan?.title || '';
  setPlan(prev => prev ? { ...prev, title: newTitle } : null);
  setEditingTitle(false);
  setValidationError(null);
  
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
    
    // Aktualizacja planu z odpowiedzi API
    setPlan(data);
    toast.success('Zapisano zmiany');
  } catch (err) {
    // Rollback optymistic update
    setPlan(prev => prev ? { ...prev, title: previousTitle } : null);
    setEditingTitle(true);
    setEditValue(newTitle);
    
    toast.error('Nie udało się zapisać zmian');
    setError({
      error: err instanceof Error ? err.message : 'Failed to update title',
      code: 'UPDATE_ERROR',
    });
  }
};
```

---

### 5.5 Delete Plan

**Endpoint:** Supabase client  
**Method:** `DELETE`  
**Description:** Permanently deletes a plan

**Implementation:**
```typescript
const { error } = await supabase
  .from('plans')
  .delete()
  .eq('id', planId)
  .eq('user_id', userId)
```

**Request:**
- `planId: string` - UUID planu do usunięcia

**Response (Success - 204 No Content):**
- Brak body odpowiedzi
- Plan trwale usunięty z bazy

**Error Responses:**
- `401 Unauthorized` - User not authenticated
- `403 Forbidden` - Plan belongs to another user (RLS blocks delete)
- `404 Not Found` - Plan with given ID not found
- `500 Internal Server Error` - Database error

**Obsługa w komponencie:**
```typescript
const deletePlan = async () => {
  setIsDeleting(true);
  setDeleteModalOpen(false);
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const { error } = await supabase
      .from('plans')
      .delete()
      .eq('id', planId)
      .eq('user_id', user.id);
    
    if (error) throw error;
    
    toast.success('Plan usunięty');
    
    // Przekierowanie do listy planów
    setTimeout(() => {
      window.location.href = '/plans';
    }, 1000);
  } catch (err) {
    toast.error('Nie udało się usunąć planu');
    setError({
      error: err instanceof Error ? err.message : 'Failed to delete plan',
      code: 'DELETE_ERROR',
    });
  } finally {
    setIsDeleting(false);
  }
};
```

## 8. Interakcje użytkownika

### 8.1 Otwarcie strony szczegółów planu

**Akcja:** Użytkownik otwiera `/plans/[id]`  
**Rezultat:**
1. Middleware sprawdza autentykację
2. Jeśli brak sesji → przekierowanie do `/login?returnUrl=/plans/[id]`
3. Jeśli sesja istnieje → renderowanie widoku
4. `PlanDetails` pobiera szczegóły planu z API
5. Wyświetlenie skeleton loaders podczas ładowania
6. Wyświetlenie szczegółów planu po załadowaniu

**Obsługa:**
- `useEffect` w `PlanDetails` wywołuje `loadPlan()` przy mount
- Stan `isLoading` kontroluje wyświetlanie skeleton vs szczegóły

---

### 8.2 Edycja tytułu planu (Desktop - inline)

**Akcja:** Użytkownik klika przycisk "Edytuj" przy tytule planu (na desktop)  
**Rezultat:**
1. Tytuł przechodzi w tryb edycji (input zamiast tekstu)
2. Użytkownik może edytować tytuł
3. ESC - anulowanie edycji (przywrócenie oryginalnego tytułu)
4. Enter - zapisanie zmian (walidacja + API call)
5. Toast "Zapisano zmiany" po sukcesie

**Obsługa:**
```typescript
const handleEditTitleStart = () => {
  setEditingTitle(true);
  setEditValue(plan?.title || '');
  setValidationError(null);
};

const handleEditTitleSave = async () => {
  await saveTitle(editValue);
};

const handleEditTitleCancel = () => {
  setEditingTitle(false);
  setEditValue('');
  setValidationError(null);
};
```

---

### 8.3 Edycja tytułu planu (Mobile - modal)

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

### 8.4 Kopiowanie planu

**Akcja:** Użytkownik klika przycisk "Kopiuj"  
**Rezultat:**
1. Formatowanie planu do tekstu (markdown lub sformatowany tekst)
2. Skopiowanie do schowka przez `navigator.clipboard.writeText()`
3. Toast "Skopiowano do schowka"

**Obsługa:**
```typescript
const formatPlanForCopy = (plan: PlanDetailsDTO): string => {
  return `# ${plan.title}\n\n` +
         `Data utworzenia: ${formatDate(plan.created_at)}\n\n` +
         `## Twój opis:\n${plan.user_input}\n\n` +
         `## Plan nasadzeń:\n${plan.ai_response}`;
};

const handleCopyPlan = async () => {
  if (!plan) return;
  
  try {
    const formattedText = formatPlanForCopy(plan);
    await navigator.clipboard.writeText(formattedText);
    toast.success('Skopiowano do schowka');
  } catch (err) {
    // Fallback do document.execCommand
    const textArea = document.createElement('textarea');
    textArea.value = formatPlanForCopy(plan);
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      toast.success('Skopiowano do schowka');
    } catch (fallbackErr) {
      toast.error('Nie udało się skopiować planu');
    }
    document.body.removeChild(textArea);
  }
};
```

---

### 8.5 Usuwanie planu

**Akcja:** Użytkownik klika przycisk "Usuń"  
**Rezultat:**
1. Otwarcie modala `DeleteConfirmModal` z komunikatem ostrzegawczym
2. "Anuluj" - zamknięcie modala bez usunięcia
3. "Usuń" - API call + zamknięcie modala
4. Toast "Plan usunięty"
5. Przekierowanie do `/plans` po 1 sekundzie

**Obsługa:**
- Modal z potwierdzeniem przed usunięciem
- Loading state podczas usuwania (`isDeleting`)
- Przekierowanie po sukcesie

---

### 8.6 Rozwijanie/zwijanie sekcji input użytkownika

**Akcja:** Użytkownik klika przycisk "Pokaż/Ukryj oryginalny opis"  
**Rezultat:**
1. Sekcja z oryginalnym inputem użytkownika rozwija się/zwija
2. Animacja przejścia (opcjonalnie)

**Obsługa:**
- `Collapsible` komponent z shadcn/ui
- Stan otwarcia zarządzany lokalnie w komponencie

---

### 8.7 Przejście do listy planów

**Akcja:** Użytkownik klika breadcrumb lub przycisk "Powrót do listy"  
**Rezultat:** Przekierowanie do `/plans`

**Obsługa:**
```typescript
const handleBackToList = () => {
  window.location.href = '/plans';
};
```

## 9. Warunki i walidacja

### 9.1 Walidacja autentykacji

**Warunek:** Użytkownik musi być zalogowany  
**Weryfikacja:** Middleware sprawdza `Astro.locals.session`  
**Komponent:** `PlanDetailsPage.astro`  
**Wpływ na UI:**
- Jeśli brak sesji → przekierowanie do `/login?returnUrl=/plans/[id]`
- Jeśli sesja istnieje → renderowanie widoku

---

### 9.2 Walidacja formatu UUID planId

**Warunek:** `planId` musi być poprawnym UUID  
**Weryfikacja:** Sprawdzenie formatu UUID (opcjonalnie, przed wywołaniem API)  
**Komponent:** `PlanDetailsPage.astro`  
**Wpływ na UI:**
- Jeśli format nieprawidłowy → przekierowanie do `/plans` z komunikatem błędu

---

### 9.3 Walidacja długości tytułu (client-side)

**Warunek:** Tytuł planu musi mieć od 3 do 100 znaków  
**Weryfikacja:** Client-side walidacja przed wysłaniem do API  
**Komponenty:** `InlineTitleEditor`, `EditTitleModal`  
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

### 9.4 Walidacja długości tytułu (server-side)

**Warunek:** Tytuł planu musi mieć od 3 do 100 znaków (CHECK constraint w bazie)  
**Weryfikacja:** Supabase CHECK constraint  
**Komponent:** API endpoint (Supabase)  
**Wpływ na UI:**
- Jeśli walidacja nie przechodzi → błąd 400 Bad Request
- Toast "Nieprawidłowy tytuł planu"
- Rollback optymistic update (przywrócenie oryginalnego tytułu)

---

### 9.5 Walidacja uprawnień użytkownika

**Warunek:** Użytkownik może edytować/kopiować/usunąć tylko swoje plany  
**Weryfikacja:** RLS (Row Level Security) w Supabase  
**Komponenty:** Wszystkie operacje CRUD  
**Wpływ na UI:**
- Jeśli użytkownik próbuje edytować plan innego użytkownika → błąd 403 Forbidden
- Toast "Brak uprawnień do wykonania tej operacji"
- RLS automatycznie filtruje zapytania, więc użytkownik nie zobaczy planów innych użytkowników

---

### 9.6 Walidacja istnienia planu

**Warunek:** Plan musi istnieć przed operacjami (edycja, kopiowanie, usuwanie)  
**Weryfikacja:** Sprawdzenie czy plan istnieje w odpowiedzi API  
**Komponenty:** `PlanDetails`  
**Wpływ na UI:**
- Jeśli plan nie istnieje → błąd 404 Not Found
- Wyświetlenie komunikatu "Plan nie został znaleziony"
- Przekierowanie do `/plans` po 2 sekundach

---

### 9.7 Walidacja dostępności Clipboard API

**Warunek:** `navigator.clipboard` musi być dostępne (HTTPS lub localhost)  
**Weryfikacja:** Sprawdzenie `navigator.clipboard` przed użyciem  
**Komponent:** `PlanDetails` (funkcja `copyPlan`)  
**Wpływ na UI:**
- Jeśli Clipboard API nie jest dostępne → fallback do `document.execCommand('copy')`
- Toast "Skopiowano do schowka" (lub błąd jeśli fallback też nie działa)

---

### 9.8 Walidacja stanu ładowania

**Warunek:** Operacje nie powinny być wykonywane podczas ładowania  
**Weryfikacja:** Sprawdzenie `isLoading` przed operacjami  
**Komponenty:** Wszystkie komponenty z akcjami  
**Wpływ na UI:**
- Przyciski są zablokowane (`disabled`) podczas `isLoading`
- Skeleton loaders są wyświetlane zamiast treści podczas ładowania

## 10. Obsługa błędów

### 10.1 Błąd autentykacji (401 Unauthorized)

**Scenariusz:** Użytkownik nie jest zalogowany lub sesja wygasła  
**Obsługa:**
- Middleware przekierowuje do `/login?returnUrl=/plans/[id]`
- Toast "Sesja wygasła. Zaloguj się ponownie" (jeśli wyświetlony przed przekierowaniem)

**Implementacja:**
```typescript
if (error?.code === 'PGRST301' || error?.message.includes('JWT')) {
  window.location.href = `/login?returnUrl=/plans/${planId}`;
  return;
}
```

---

### 10.2 Błąd pobierania planu (404 Not Found)

**Scenariusz:** Plan nie istnieje lub należy do innego użytkownika  
**Obsługa:**
- Wyświetlenie komunikatu błędu "Plan nie został znaleziony"
- Przekierowanie do `/plans` po 2 sekundach
- Toast "Plan nie został znaleziony"

**Implementacja:**
```typescript
if (error?.code === 'PGRST116') { // Not found
  setError({
    error: 'Plan nie został znaleziony',
    code: 'NOT_FOUND',
  });
  toast.error('Plan nie został znaleziony');
  setTimeout(() => {
    window.location.href = '/plans';
  }, 2000);
}
```

---

### 10.3 Błąd pobierania planu (500 Internal Server Error)

**Scenariusz:** Błąd bazy danych podczas pobierania planu  
**Obsługa:**
- Wyświetlenie komunikatu błędu w komponencie
- Przycisk "Spróbuj ponownie" do retry
- Toast "Nie udało się załadować planu"

**Implementacja:**
```typescript
if (error) {
  setError({
    error: 'Nie udało się załadować planu',
    code: 'LOAD_ERROR',
    details: { originalError: error },
  });
  toast.error('Nie udało się załadować planu');
}
```

---

### 10.4 Błąd walidacji tytułu (400 Bad Request)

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
  setPlan(prev => prev ? { ...prev, title: previousTitle } : null);
}
```

---

### 10.5 Błąd uprawnień (403 Forbidden)

**Scenariusz:** Użytkownik próbuje edytować/usunąć plan innego użytkownika  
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

### 10.6 Błąd kopiowania do schowka

**Scenariusz:** Clipboard API nie jest dostępne lub operacja kopiowania nie powiodła się  
**Obsługa:**
- Fallback do `document.execCommand('copy')` jeśli dostępne
- Toast "Nie udało się skopiować planu. Spróbuj ręcznie skopiować tekst."
- Wyświetlenie tekstu planu w modalu jako alternatywa (opcjonalnie)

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

### 10.8 Obsługa przypadków brzegowych

**Pusty markdown:**
- Wyświetlenie komunikatu "Plan nie zawiera treści" zamiast pustego obszaru

**Bardzo długi plan:**
- Scroll-to-top przy renderowaniu
- Opcjonalnie: lazy loading dla bardzo długich planów

**Brak input użytkownika:**
- Sekcja z input użytkownika nie jest wyświetlana lub jest ukryta

**Równoczesna edycja tego samego planu:**
- Ostatnia zmiana wygrywa (optymistic update)
- Toast "Plan został zaktualizowany przez innego użytkownika" (jeśli wykryto konflikt)

## 11. Kroki implementacji

### Krok 1: Instalacja bibliotek do renderowania markdown

1. Zainstalować wymagane biblioteki:
   ```bash
   npm install react-markdown dompurify @types/dompurify
   npm install remark-gfm --save-dev # opcjonalnie, dla GFM
   ```

---

### Krok 2: Utworzenie strony Astro

1. Utworzyć plik `src/pages/plans/[id].astro`
2. Zaimportować `Layout.astro`
3. Sprawdzić autentykację użytkownika (via `Astro.locals.session`)
4. Pobrać `planId` z `Astro.params.id`
5. Przekazać `session` i `planId` do komponentu React `PlanDetails`
6. Dodać meta tagi SEO (opcjonalnie)

---

### Krok 3: Utworzenie komponentu PlanDetails.tsx

1. Utworzyć plik `src/components/PlanDetails.tsx`
2. Zaimportować wymagane zależności:
   - `useState`, `useEffect` z React
   - `useSupabaseClient` hook
   - Typy: `PlanDetailsDTO`, `UpdatePlanTitleCommand`, `ErrorResponseDTO`, `Session`
   - Komponenty shadcn/ui: `Card`, `Button`, `Skeleton`
   - `useToast()` hook
3. Zaimplementować stan komponentu
4. Zaimplementować funkcję `loadPlan()` do pobrania planu
5. Zaimplementować `useEffect` do wywołania `loadPlan()` przy mount
6. Zaimplementować funkcje akcji:
   - `startEditTitle()`, `saveTitle()`, `cancelEditTitle()`
   - `copyPlan()`
   - `deletePlan()`
7. Zaimplementować renderowanie:
   - Loading state: `PlanDetailsSkeleton`
   - Error state: komunikat błędu z przyciskiem retry
   - Success state: szczegóły planu z komponentami

---

### Krok 4: Utworzenie komponentu MarkdownRenderer.tsx

1. Utworzyć plik `src/components/MarkdownRenderer.tsx`
2. Zaimportować `react-markdown` i `dompurify`
3. Zaimplementować sanitizację HTML przed renderowaniem
4. Zaimplementować renderowanie markdown do React components
5. Dodać style CSS dla markdown (nagłówki, listy, akapity, kod)
6. Dodać obsługę GitHub Flavored Markdown (opcjonalnie)

---

### Krok 5: Utworzenie komponentu InlineTitleEditor.tsx

1. Utworzyć plik `src/components/InlineTitleEditor.tsx`
2. Zaimportować komponenty shadcn/ui: `Input`, `Button`
3. Zaimplementować warunkowe renderowanie: tekst vs input
4. Zaimplementować obsługę ESC/Enter podczas edycji
5. Zaimplementować walidację tytułu
6. Dodać wizualny feedback (focus, hover)

---

### Krok 6: Utworzenie komponentu EditTitleModal.tsx

1. Utworzyć plik `src/components/EditTitleModal.tsx`
2. Zaimportować komponenty shadcn/ui: `Dialog`, `Input`, `Button`
3. Zaimplementować renderowanie modala
4. Zaimplementować walidację tytułu
5. Dodać obsługę `onSave` i `onCancel`

---

### Krok 7: Utworzenie komponentu DeleteConfirmModal.tsx

1. Utworzyć plik `src/components/DeleteConfirmModal.tsx`
2. Zaimportować komponent shadcn/ui: `AlertDialog`
3. Zaimplementować renderowanie modala z ostrzeżeniem
4. Dodać obsługę `onConfirm` i `onCancel`

---

### Krok 8: Integracja z Supabase

1. Zaimplementować funkcje API w `PlanDetails.tsx`:
   - `loadPlan()` - GET `/plans/:id`
   - `saveTitle()` - PATCH `/plans/:id`
   - `deletePlan()` - DELETE `/plans/:id`
2. Dodać obsługę błędów dla każdej funkcji
3. Zaimplementować optymistic updates gdzie odpowiednie

---

### Krok 9: Implementacja funkcji pomocniczych

1. Utworzyć plik `src/lib/utils/plans.ts` z funkcjami:
   - `formatPlanForCopy(plan: PlanDetailsDTO): string` - formatowanie planu do kopiowania
   - `formatDate(date: string): string` - formatowanie daty (polski format)
   - `formatRelativeTime(date: string): string` - relatywny czas
   - `validateTitle(title: string): string | null` - walidacja tytułu
2. Dodać testy jednostkowe dla funkcji pomocniczych (opcjonalnie)

---

### Krok 10: Integracja Toast notifications

1. Dodać `Toaster` (sonner) do `Layout.astro` (jeśli jeszcze nie dodany)
2. Użyć `useToast()` hook w `PlanDetails.tsx`
3. Dodać toasty dla wszystkich operacji

---

### Krok 11: Styling i responsywność

1. Dodać Tailwind CSS classes dla:
   - Layout szczegółów planu
   - Stylowanie markdown (nagłówki, listy, akapity, kod)
   - Inline editing z wizualnym feedbackiem
   - Responsive breakpoints
2. Dodać animacje (opcjonalnie):
   - Fade-in dla szczegółów planu
   - Slide-in dla modali
   - Transition dla inline editing

---

### Krok 12: Dostępność (a11y)

1. Dodać ARIA labels dla:
   - Przycisków akcji
   - Input edycji tytułu
   - Modali
2. Dodać `aria-describedby` dla komunikatów błędów
3. Dodać keyboard navigation:
   - Tab order
   - ESC do zamknięcia modali i anulowania edycji
   - Enter do zapisu podczas edycji
4. Dodać focus management w modalach

---

### Krok 13: Optymalizacja wydajności

1. Dodać memoization dla `MarkdownRenderer` (React.memo) jeśli potrzebne
2. Rozważyć lazy loading dla bardzo długich planów (opcjonalnie)
3. Zoptymalizować renderowanie markdown (cache przetworzonego HTML)

---

### Krok 14: Testowanie manualne

1. Przetestować wszystkie scenariusze użytkownika:
   - Wyświetlanie szczegółów planu
   - Edycja tytułu (desktop inline, mobile modal)
   - Kopiowanie planu
   - Usuwanie planu
   - Obsługa błędów (404, 403, błędy sieci)
2. Przetestować responsywność na różnych urządzeniach
3. Przetestować dostępność (keyboard navigation, screen reader)

---

### Krok 15: Code review i poprawki

1. Przeprowadzić code review
2. Naprawić znalezione błędy i problemy
3. Zoptymalizować kod jeśli potrzebne
4. Upewnić się, że wszystkie wymagania z PRD są spełnione
