# Architektura UI dla GardenPlanner AI

## 1. Przegląd struktury UI

GardenPlanner AI to aplikacja webowa oparta na architekturze Astro z React islands, która umożliwia użytkownikom generowanie spersonalizowanych planów ogrodowych przy użyciu AI (Gemini 2.5 Flash). Interfejs użytkownika został zaprojektowany z myślą o prostocie, dostępności i responsywności, zapewniając płynne doświadczenie od pierwszego logowania przez konfigurację profilu, generowanie planów, aż po zarządzanie zapisanymi planami.

Struktura UI opiera się na hierarchicznej nawigacji z dashboardem jako centralnym punktem, który kieruje użytkowników do kluczowych funkcji: konfiguracji profilu, generatora planów i zarządzania planami. Wszystkie widoki chronione wymagają autentykacji przez Google OAuth, a dostęp do danych jest kontrolowany przez Row Level Security (RLS) w Supabase.

Aplikacja wykorzystuje hybrydowe zarządzanie stanem (Context API dla sesji i profilu, lokalny stan dla izolowanych komponentów) oraz React islands dla interaktywnych elementów, co zapewnia optymalną wydajność i prostotę utrzymania.

---

## 2. Lista widoków

### 2.1 Landing Page (`/`)

**Ścieżka:** `/`  
**Typ:** Publiczna (nie wymaga autentykacji)  
**Główny cel:** Prezentacja produktu i zachęcenie użytkowników do rozpoczęcia korzystania z aplikacji

**Kluczowe informacje do wyświetlenia:**
- Nazwa produktu: "GardenPlanner AI"
- Krótki opis: "AI-powered garden planting plans in minutes — tailored to your conditions and preferences"
- Główne korzyści: szybkość generowania planów, personalizacja, łatwość użycia
- Call-to-action: przycisk "Rozpocznij" prowadzący do `/login`

**Kluczowe komponenty widoku:**
- `Hero` - sekcja z głównym komunikatem i CTA
- `Features` - lista kluczowych funkcji (opcjonalnie)
- `Welcome.astro` - komponent Astro (już istniejący, może być rozszerzony)

**UX, dostępność i względy bezpieczeństwa:**
- Prosty, czytelny layout bez rozpraszających elementów
- Semantyczne HTML dla lepszej dostępności
- Przycisk CTA z wyraźnym kontrastem i odpowiednim rozmiarem
- Brak wrażliwych danych - strona publiczna

---

### 2.2 Login (`/login`)

**Ścieżka:** `/login`  
**Typ:** Publiczna (nie wymaga autentykacji)  
**Główny cel:** Umożliwienie użytkownikom zalogowania się przez Google OAuth

**Kluczowe informacje do wyświetlenia:**
- Tytuł: "Zaloguj się"
- Opis: "Zaloguj się przez Google, aby rozpocząć planowanie ogrodu"
- Przycisk OAuth: "Zaloguj przez Google" (Supabase Auth)
- Informacja o przekierowaniu do Google

**Kluczowe komponenty widoku:**
- `LoginForm` - React island z przyciskiem OAuth
- Integracja z Supabase Auth: `signInWithOAuth({ provider: 'google' })`
- Obsługa `returnUrl` z query params (dla powrotu po zalogowaniu)

**UX, dostępność i względy bezpieczeństwa:**
- Jeden główny przycisk - prosty wybór
- Informacja o tym, że użytkownik zostanie przekierowany do Google
- Obsługa błędów OAuth z komunikatem dla użytkownika
- `returnUrl` zapisywany w localStorage przed przekierowaniem
- OAuth flow obsługiwany przez Supabase (bezpieczne)

---

### 2.3 Auth Callback (`/auth/callback`)

**Ścieżka:** `/auth/callback`  
**Typ:** Publiczna (przetwarzanie OAuth)  
**Główny cel:** Przetworzenie kodu OAuth i przekierowanie użytkownika do odpowiedniego widoku

**Kluczowe informacje do wyświetlenia:**
- Loading state podczas przetwarzania autoryzacji
- Sprawdzenie kompletności profilu użytkownika
- Automatyczne przekierowanie (użytkownik nie widzi szczegółów)

**Kluczowe komponenty widoku:**
- `AuthCallback.astro` - komponent Astro przetwarzający callback
- Logika sprawdzania sesji i profilu
- Przekierowanie:
  - Profil niekompletny → `/profile?returnUrl=/dashboard`
  - Profil kompletny → `/dashboard` (lub `returnUrl` z localStorage)

**UX, dostępność i względy bezpieczeństwa:**
- Szybkie przekierowanie (minimalny czas widoczności)
- Skeleton loader lub spinner podczas przetwarzania
- Obsługa błędów OAuth z przekierowaniem do `/login`
- Walidacja sesji przed przekierowaniem

---

### 2.4 Dashboard (`/dashboard`)

**Ścieżka:** `/dashboard`  
**Typ:** Chroniona (wymaga autentykacji)  
**Główny cel:** Centralny punkt nawigacji i szybki dostęp do kluczowych funkcji

**Kluczowe informacje do wyświetlenia:**
- Status profilu użytkownika (kompletny/niekompletny)
- Szybkie statystyki (liczba zapisanych planów - opcjonalnie)
- Szybkie linki do:
  - Generatora planów (`/generate`)
  - Listy planów (`/plans`)
  - Profilu (`/profile`)
- Empty state z CTA jeśli profil niekompletny

**Kluczowe komponenty widoku:**
- `Dashboard.astro` - główny layout
- `ProfileStatusCard` - React island pokazujący status profilu
- `QuickActions` - React island z przyciskami do głównych funkcji
- `PlansSummary` - React island z podsumowaniem planów (opcjonalnie)

**UX, dostępność i względy bezpieczeństwa:**
- Czytelny layout z wyraźnymi sekcjami
- Wizualne wskaźniki statusu profilu (ikony, kolory)
- Jeśli profil niekompletny: wyraźny alert z linkiem do `/profile`
- Middleware sprawdza autentykację przed renderowaniem
- RLS zapewnia, że użytkownik widzi tylko swoje dane

---

### 2.5 Profil (`/profile`)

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

### 2.6 Generator (`/generate`)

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

### 2.7 Lista Planów (`/plans`)

**Ścieżka:** `/plans`  
**Typ:** Chroniona (wymaga autentykacji)  
**Główny cel:** Wyświetlenie wszystkich zapisanych planów użytkownika

**Kluczowe informacje do wyświetlenia:**
- Lista wszystkich planów użytkownika
- Sortowanie: od najnowszych (domyślnie)
- Dla każdego planu:
  - Tytuł (klikalny → szczegóły)
  - Data utworzenia (sformatowana, np. "15 stycznia 2024")
  - Akcje: Edytuj tytuł, Kopiuj, Usuń
- Empty state: "Jeszcze nie masz żadnych planów" + CTA do generatora
- Loading state: skeleton loaders dla kart

**Kluczowe komponenty widoku:**
- `PlansList` - React island z listą
- `PlanCard` - komponent karty planu
- `EmptyState` - dedykowany komponent z ikoną i CTA
- `Skeleton` komponenty dla loading state
- Virtual scrolling (dla >50 planów, opcjonalnie w MVP)
- `DeleteConfirmModal` - modal potwierdzenia usunięcia
- Toast z undo (5 sekund) po usunięciu

**UX, dostępność i względy bezpieczeństwa:**
- Responsywny grid: mobile (1 kolumna), desktop (2-3 kolumny)
- Karty z hover effects dla lepszej interaktywności
- Inline editing tytułu (ESC/Enter) lub modal na mobile
- Kopiowanie planu: sformatowany tekst domyślnie, markdown w menu kontekstowym
- Undo po usunięciu: 5-sekundowe okno z możliwością cofnięcia przez toast
- Lazy loading z virtual scrolling dla dużej liczby planów
- Keyboard navigation (Tab, Enter, ESC)
- ARIA labels dla akcji (edycja, kopiowanie, usuwanie)
- RLS zapewnia, że użytkownik widzi tylko swoje plany

---

### 2.8 Szczegóły Planu (`/plans/[id]`)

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

## 3. Mapa podróży użytkownika

### 3.1 Flow 1: Nowy użytkownik (First-time user)

**Krok 1:** Użytkownik wchodzi na Landing Page (`/`)
- Widzi prezentację produktu
- Kliknie "Rozpocznij" → przekierowanie do `/login`

**Krok 2:** Login (`/login`)
- Kliknie "Zaloguj przez Google"
- Przekierowanie do Google OAuth consent screen
- Po autoryzacji: przekierowanie do `/auth/callback`

**Krok 3:** Auth Callback (`/auth/callback`)
- Przetworzenie kodu OAuth
- Sprawdzenie profilu: **niekompletny** (nowy użytkownik)
- Przekierowanie do `/profile?returnUrl=/dashboard`

**Krok 4:** Profil (`/profile`)
- Użytkownik widzi pusty formularz
- Wypełnia wszystkie 4 pola (strefa, nasłonecznienie, gleba, wielkość)
- Kliknie "Zapisz"
- Toast: "Profil zapisany pomyślnie"
- Przekierowanie do `/dashboard` (z `returnUrl`)

**Krok 5:** Dashboard (`/dashboard`)
- Status profilu: ✅ Kompletny
- Szybkie linki do generatora i listy planów
- Kliknie "Generuj plan" → `/generate`

**Krok 6:** Generator (`/generate`)
- Wpisuje opis ogrodu (min 20 znaków)
- Kliknie "Generuj plan"
- Loading state (5-30s) z możliwością anulowania
- Wyświetlenie wygenerowanego planu
- Kliknie "Zapisz plan" → zapis do bazy danych
- Przekierowanie do `/plans/[id]` (szczegóły zapisanego planu)

**Krok 7:** Szczegóły Planu (`/plans/[id]`)
- Wyświetlenie pełnego planu
- Może edytować tytuł, kopiować, lub wrócić do listy

---

### 3.2 Flow 2: Powracający użytkownik (Returning user)

**Krok 1:** Login (`/login`)
- Kliknie "Zaloguj przez Google"
- Przekierowanie do Google (może być automatyczne jeśli sesja Google aktywna)
- Przekierowanie do `/auth/callback`

**Krok 2:** Auth Callback (`/auth/callback`)
- Sprawdzenie profilu: **kompletny**
- Przekierowanie do `/dashboard`

**Krok 3:** Dashboard (`/dashboard`)
- Status profilu: ✅ Kompletny
- Może wybrać:
  - Generator (`/generate`) - utworzyć nowy plan
  - Moje Plany (`/plans`) - przeglądanie zapisanych planów

**Krok 4a:** Generator → Generowanie nowego planu
- Analogicznie do Flow 1, Krok 6

**Krok 4b:** Moje Plany → Przeglądanie i zarządzanie
- Lista wszystkich planów
- Kliknięcie karty → szczegóły planu
- Możliwość edycji tytułu, kopiowania, usuwania

---

### 3.3 Flow 3: Generowanie bez kompletnego profilu

**Krok 1:** Użytkownik próbuje wejść na `/generate` z niekompletnym profilem
- Middleware sprawdza autentykację (OK)
- Komponent `GeneratorForm` sprawdza profil po załadowaniu (client-side)
- **Profil niekompletny**

**Krok 2:** Wyświetlenie alertu
- Alert: "Uzupełnij profil, aby generować plany"
- Przycisk "Generuj plan" - **disabled**
- Link do `/profile` w alercie

**Krok 3:** Przejście do profilu
- Użytkownik uzupełnia profil
- Zapisuje
- Może wrócić do generatora (manual lub automatyczny returnUrl)

**Krok 4:** Powrót do generatora
- Profil kompletny
- Alert znika
- Przycisk "Generuj plan" - **enabled**
- Może generować plan

---

### 3.4 Flow 4: Zarządzanie planami

**Krok 1:** Lista Planów (`/plans`)
- Użytkownik widzi wszystkie swoje plany
- Sortowanie: od najnowszych

**Krok 2a:** Przeglądanie szczegółów
- Kliknięcie karty planu → `/plans/[id]`
- Wyświetlenie pełnego planu

**Krok 2b:** Edycja tytułu (inline)
- Kliknięcie tytułu → tryb edycji
- Wpisanie nowego tytułu
- Enter (zapis) lub ESC (anuluj)
- Optymistic update z rollback w przypadku błędu

**Krok 2c:** Kopiowanie planu
- Kliknięcie "Kopiuj"
- Wybór formatu (sformatowany tekst domyślnie, markdown w menu)
- Toast: "Skopiowano do schowka"

**Krok 2d:** Usuwanie planu
- Kliknięcie "Usuń"
- Modal potwierdzenia: "Czy na pewno chcesz usunąć ten plan?"
- Potwierdzenie → usunięcie
- Toast z undo (5 sekund)
- Jeśli undo: przywrócenie planu
- Jeśli timeout: plan usunięty, przekierowanie do `/plans`

---

### 3.5 Flow 5: Obsługa błędów i edge cases

**Scenariusz 1:** Wygasła sesja podczas korzystania
- Middleware wykrywa brak sesji
- Przekierowanie do `/login?returnUrl=/current-path`
- Po zalogowaniu: powrót do poprzedniej strony

**Scenariusz 2:** Błąd generowania planu (500, 504)
- Wyświetlenie alertu z komunikatem błędu
- Przycisk "Spróbuj ponownie"
- Możliwość skrócenia opisu (dla timeout)

**Scenariusz 3:** Rate limit (429)
- Toast: "Zbyt wiele żądań. Spróbuj ponownie za X minut"
- Wyświetlenie `retry_after` z API response
- Przycisk disabled do czasu wygaśnięcia limitu

**Scenariusz 4:** Błąd sieciowy (offline)
- Wykrycie offline (navigator.onLine)
- Alert: "Brak połączenia z internetem"
- Przycisk "Spróbuj ponownie" po powrocie online

**Scenariusz 5:** Plan nie istnieje (404)
- Próba dostępu do `/plans/[invalid-id]`
- Wyświetlenie strony 404
- Link powrotu do listy planów

---

## 4. Układ i struktura nawigacji

### 4.1 Główne menu nawigacyjne

**Desktop:**
- Poziome menu w headerze z linkami:
  - Dashboard (`/dashboard`)
  - Profil (`/profile`)
  - Generator (`/generate`)
  - Moje Plany (`/plans`)
- Menu użytkownika (dropdown):
  - Avatar/Email
  - Wyloguj

**Mobile:**
- Hamburger menu (Sheet z shadcn/ui)
- Taki sam zestaw linków jak desktop
- Menu użytkownika w hamburgerze

**Komponenty:**
- `Navigation.astro` - główny komponent nawigacji
- `MobileMenu` - React island z Sheet dla mobile
- `UserMenu` - React island z dropdown dla desktop

---

### 4.2 Struktura URL

```
/                          → Landing Page (publiczna)
/login                     → Login (publiczna)
/auth/callback             → OAuth Callback (publiczna)
/dashboard                 → Dashboard (chroniona)
/profile                   → Profil (chroniona)
/generate                  → Generator (chroniona, wymaga kompletnego profilu)
/plans                     → Lista Planów (chroniona)
/plans/[uuid]              → Szczegóły Planu (chroniona)
```

**Konwencje:**
- UUID w URL dla planów (bez slugów dla MVP)
- `returnUrl` query param dla przekierowań po logowaniu
- Middleware chroni wszystkie ścieżki oprócz `/`, `/login`, `/auth/callback`

---

### 4.3 Breadcrumbs (opcjonalnie dla MVP)

**Decyzja:** Brak breadcrumbs dla MVP - prosta nawigacja przez menu

**Alternatywa (post-MVP):**
- Dashboard → Generator
- Dashboard → Moje Plany → Szczegóły Planu

---

### 4.4 Linki kontekstowe

**W Generatorze:**
- Link do profilu w alercie (jeśli profil niekompletny)
- Link do listy planów po zapisaniu planu

**W Szczegółach Planu:**
- Link powrotu do listy planów
- Link do generatora (utwórz nowy plan)

**W Liście Planów:**
- Link do generatora w empty state
- Link do generatora w headerze (utwórz nowy plan)

---

### 4.5 Ochrona stron i przekierowania

**Middleware (`src/middleware.ts`):**
- Sprawdza `locals.session` dla wszystkich ścieżek oprócz publicznych
- Przekierowanie niezalogowanych do `/login?returnUrl=/current-path`
- Zapisanie `returnUrl` w localStorage przed przekierowaniem

**Client-side protection:**
- `GeneratorForm` sprawdza kompletność profilu po załadowaniu
- Wyświetlenie alertu i disabled button jeśli profil niekompletny

**Server-side protection:**
- RLS w Supabase zapewnia, że użytkownik widzi tylko swoje dane
- API route `/api/generate` sprawdza autentykację i kompletność profilu

---

## 5. Kluczowe komponenty

### 5.1 Komponenty nawigacyjne

**`Navigation.astro`**
- Główny komponent nawigacji
- Responsywny: hamburger na mobile, poziome menu na desktop
- Integracja z `SupabaseContext` dla statusu sesji

**`MobileMenu` (React island)**
- Sheet z shadcn/ui
- Lista linków nawigacyjnych
- Menu użytkownika

**`UserMenu` (React island)**
- Dropdown z avatar/email
- Przycisk wylogowania
- Integracja z Supabase Auth

---

### 5.2 Komponenty formularzy

**`ProfileForm` (React island)**
- Formularz z 4 polami Select
- Client-side walidacja
- Integracja z Supabase dla zapisu profilu
- Toast notifications

**`GeneratorForm` (React island)**
- Textarea z licznikiem znaków
- Sprawdzenie kompletności profilu
- Integracja z `/api/generate`
- Loading states i error handling
- AbortController dla anulowania

---

### 5.3 Komponenty wyświetlania planów

**`PlanCard` (React island)**
- Karta planu w liście
- Tytuł, data, akcje
- Inline editing tytułu
- Hover effects

**`PlansList` (React island)**
- Lista wszystkich planów
- Virtual scrolling (opcjonalnie)
- Empty state
- Skeleton loaders

**`PlanDetails` (React island)**
- Pełne szczegóły planu
- Renderowanie markdown
- Akcje (edycja, kopiowanie, usuwanie)

**`MarkdownRenderer` (React island)**
- Renderowanie markdown do HTML
- Sanitizacja z dompurify
- Stylowanie z Tailwind

---

### 5.4 Komponenty modali i dialogów

**`DeleteConfirmModal` (React island)**
- Modal potwierdzenia usunięcia
- Dialog z shadcn/ui
- Przyciski: Anuluj, Usuń

**`EditTitleModal` (React island)**
- Fallback dla inline editing na mobile
- Input z walidacją
- Przyciski: Anuluj, Zapisz

---

### 5.5 Komponenty stanów

**`EmptyState` (React island)**
- Dedykowany komponent dla pustych stanów
- Ikona, komunikat, CTA
- Używany w: Lista Planów, Dashboard (jeśli profil niekompletny)

**`LoadingState` (React island)**
- Skeleton loaders
- Progress indicators
- Używany w: Generator, Lista Planów

**`ErrorState` (React island)**
- Wyświetlanie błędów
- Przycisk retry
- Używany w: Generator, Szczegóły Planu

---

### 5.6 Komponenty kontekstowe

**`SupabaseContext` (React Context)**
- Dostęp do Supabase client
- Status sesji
- Funkcje: login, logout, getSession

**`ProfileContext` (React Context, opcjonalnie)**
- Cache profilu użytkownika
- Funkcje: getProfile, updateProfile, isComplete
- Synchronizacja z Supabase

---

### 5.7 Komponenty pomocnicze

**`CharacterCounter`**
- Licznik znaków dla textarea
- Kolorowa zmiana przy zbliżeniu do limitu
- Używany w: GeneratorForm

**`Toast` (z shadcn/ui Sonner)**
- Toast notifications
- Obsługa undo (dla usunięcia planu)
- aria-live regions dla dostępności

**`Alert` (z shadcn/ui)**
- Alerty informacyjne
- Używany w: Generator (profil niekompletny), Error states

---

### 5.8 Komponenty layoutu

**`Layout.astro`**
- Główny layout aplikacji
- Header z nawigacją
- Footer (opcjonalnie)
- Error Boundary (React)

**`ProtectedLayout.astro`**
- Wrapper dla chronionych stron
- Sprawdzenie autentykacji (server-side)
- Przekierowanie jeśli niezalogowany

---

## 6. Mapowanie wymagań na elementy UI

### 6.1 Wymagania autentykacji

**US-001: Login przez Google OAuth**
- ✅ Widok: `/login` z przyciskiem OAuth
- ✅ Komponent: `LoginForm` z integracją Supabase Auth
- ✅ Callback: `/auth/callback` przetwarzający OAuth

**US-002: Automatyczne tworzenie profilu**
- ✅ Trigger w bazie danych (migration)
- ✅ Przekierowanie do `/profile` jeśli profil niekompletny

**US-003: Logout**
- ✅ Przycisk w `UserMenu`
- ✅ Integracja z Supabase Auth

---

### 6.2 Wymagania profilu

**US-004: Edycja preferencji ogrodowych**
- ✅ Widok: `/profile` z formularzem
- ✅ Komponent: `ProfileForm` z 4 polami Select
- ✅ Walidacja: client-side + Supabase CHECK constraints
- ✅ Toast notification po zapisie

**US-005: Kompletność profilu**
- ✅ Sprawdzanie w `GeneratorForm` (client-side)
- ✅ Sprawdzanie w `/api/generate` (server-side)
- ✅ Alert w Generatorze jeśli profil niekompletny

---

### 6.3 Wymagania generatora

**US-006: Generowanie planu**
- ✅ Widok: `/generate` z textarea
- ✅ Komponent: `GeneratorForm` z integracją `/api/generate`
- ✅ Loading state: skeleton + progress + anulowanie
- ✅ Wyświetlenie wyniku: `PlanPreview` z markdown

**US-007: Zapisywanie planu**
- ✅ Przycisk "Zapisz plan" w Generatorze
- ✅ Integracja z Supabase (INSERT do `plans`)
- ✅ Przekierowanie do `/plans/[id]` po zapisie

---

### 6.4 Wymagania zarządzania planami

**US-008: Lista planów**
- ✅ Widok: `/plans` z listą wszystkich planów
- ✅ Komponent: `PlansList` z `PlanCard`
- ✅ Sortowanie: od najnowszych (domyślnie)
- ✅ Empty state z CTA

**US-009: Szczegóły planu**
- ✅ Widok: `/plans/[id]` z pełnym planem
- ✅ Komponent: `PlanDetails` z `MarkdownRenderer`
- ✅ Renderowanie markdown z sanitizacją

**US-010: Edycja tytułu**
- ✅ Inline editing w `PlanCard` i `PlanDetails`
- ✅ Modal fallback na mobile
- ✅ Optymistic update z rollback

**US-011: Usuwanie planu**
- ✅ Modal potwierdzenia: `DeleteConfirmModal`
- ✅ Toast z undo (5 sekund)
- ✅ Integracja z Supabase (DELETE)

**US-012: Kopiowanie planu**
- ✅ Przycisk "Kopiuj" w `PlanDetails`
- ✅ Wybór formatu (sformatowany tekst / markdown)
- ✅ Toast notification po skopiowaniu

---

### 6.5 Wymagania UX i dostępności

**US-013: Loading states**
- ✅ Skeleton loaders w `PlansList`
- ✅ Progress indicator w `GeneratorForm`
- ✅ Możliwość anulowania długich operacji

**US-014: Error handling**
- ✅ Error Boundary na poziomie layoutu
- ✅ Specyficzna obsługa per komponent
- ✅ Toast notifications dla błędów operacyjnych
- ✅ Retry buttons dla błędów generowania

**US-015: Responsywność**
- ✅ Mobile-first approach z Tailwind
- ✅ Hamburger menu na mobile
- ✅ Responsywny grid dla listy planów
- ✅ Sticky buttons na mobile

**US-016: Dostępność (minimalne wymagania)**
- ✅ Semantyczne HTML
- ✅ Keyboard navigation (Tab, Enter, ESC)
- ✅ ARIA labels dla ikon
- ✅ Focus management w modalach
- ✅ aria-live regions dla toast

---

## 7. Rozwiązanie punktów bólu użytkownika

### 7.1 Ból: Nie wiem, jak rozpocząć

**Rozwiązanie:**
- Landing Page z wyraźnym CTA
- Dashboard z szybkimi linkami do kluczowych funkcji
- Empty states z instrukcjami i CTA

---

### 7.2 Ból: Nie wiem, czy mój profil jest kompletny

**Rozwiązanie:**
- Wizualne wskaźniki statusu profilu w Dashboard
- Alert w Generatorze jeśli profil niekompletny
- Link do profilu w alercie

---

### 7.3 Ból: Długie czekanie na wygenerowanie planu

**Rozwiązanie:**
- Wielowarstwowy loading state (skeleton + progress)
- Możliwość anulowania generowania
- Komunikaty postępu (opcjonalnie)
- Timeout handling z sugestią skrócenia opisu

---

### 7.4 Ból: Przypadkowe usunięcie planu

**Rozwiązanie:**
- Modal potwierdzenia przed usunięciem
- Toast z undo (5 sekund) po usunięciu
- Możliwość przywrócenia planu

---

### 7.5 Ból: Nie wiem, jak używać aplikacji

**Rozwiązanie:**
- Placeholder teksty w Generatorze z przykładami
- Komunikaty pomocne w empty states
- Prosta nawigacja przez menu

---

### 7.6 Ból: Trudność w edycji tytułu na mobile

**Rozwiązanie:**
- Inline editing na desktop
- Modal fallback na mobile
- Keyboard shortcuts (ESC/Enter)

---

### 7.7 Ból: Błędy bez informacji zwrotnej

**Rozwiązanie:**
- Toast notifications dla wszystkich operacji
- Komunikaty błędów z sugestiami (np. "Spróbuj ponownie", "Skróć opis")
- Retry buttons dla błędów generowania
- Rate limiting feedback z `retry_after`

---

## 8. Zgodność z planem API

### 8.1 Mapowanie endpointów API na widoki

**Authentication:**
- `signInWithOAuth` → `/login` (LoginForm)
- `signOut` → UserMenu (przycisk wylogowania)
- `getSession` → Middleware (sprawdzenie autentykacji)

**Profile:**
- `GET /profiles` → `/profile` (ProfileForm - pobranie aktualnych wartości)
- `PATCH /profiles` → `/profile` (ProfileForm - zapis zmian)
- `isProfileComplete` → `/generate` (GeneratorForm - sprawdzenie przed generowaniem)

**Plan Generation:**
- `POST /api/generate` → `/generate` (GeneratorForm)
- Request: `{ user_input: string }`
- Response: `{ title: string, plan: string }`

**Plan Management:**
- `POST /plans` → `/generate` (zapis po wygenerowaniu)
- `GET /plans` → `/plans` (PlansList - lista wszystkich planów)
- `GET /plans/:id` → `/plans/[id]` (PlanDetails - szczegóły planu)
- `PATCH /plans/:id` → `/plans/[id]` (edycja tytułu)
- `DELETE /plans/:id` → `/plans/[id]` (usunięcie planu)

---

### 8.2 Walidacja zgodna z API

**Profile Validation:**
- Enum values walidowane przez Supabase CHECK constraints
- Client-side walidacja przed wysłaniem requestu
- Wszystkie pola wymagane przed generowaniem planu

**Plan Generation Validation:**
- `user_input`: min 20, max 5000 znaków (client-side + server-side)
- Sprawdzenie kompletności profilu (client-side + server-side)
- Rate limiting feedback (429 z `retry_after`)

**Plan Management Validation:**
- `title`: min 3, max 100 znaków (client-side + Supabase CHECK)
- UUID walidacja w URL (`/plans/[id]`)

---

### 8.3 Obsługa błędów zgodna z API

**Error Responses:**
- `400 Bad Request` → Toast z komunikatem walidacji
- `401 Unauthorized` → Przekierowanie do `/login`
- `403 Forbidden` → Alert "Brak uprawnień"
- `404 Not Found` → Strona 404 z linkiem powrotu
- `429 Too Many Requests` → Toast z `retry_after`
- `500 Internal Server Error` → Alert z retry button
- `504 Gateway Timeout` → Alert z sugestią skrócenia opisu

---

## 9. Podsumowanie architektury

Architektura UI dla GardenPlanner AI została zaprojektowana z myślą o prostocie, dostępności i responsywności. Kluczowe decyzje architektoniczne:

1. **Hierarchiczna nawigacja** z dashboardem jako centralnym punktem
2. **Hybrydowe zarządzanie stanem** (Context API + lokalny stan)
3. **React islands** dla interaktywnych elementów w Astro
4. **Wielowarstwowy feedback** podczas długich operacji (loading, progress, anulowanie)
5. **Proaktywna walidacja** przed wysłaniem requestów do API
6. **Optymistic updates** z rollback dla lepszego UX
7. **Mobile-first responsywność** z adaptacyjnymi komponentami
8. **Minimalne wymagania dostępności** (semantyczne HTML, keyboard navigation, ARIA)

Wszystkie widoki są zgodne z planem API, wykorzystują Supabase SDK dla operacji CRUD i custom API route `/api/generate` dla generowania planów AI. Bezpieczeństwo jest zapewnione przez RLS w Supabase i middleware weryfikujący sesję przed renderowaniem chronionych stron.
