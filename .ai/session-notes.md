<conversation_summary>
<decisions>
1. Struktura nawigacji: hierarchiczna z dashboardem jako centralnym punktem (Dashboard → Profil → Generator → Moje Plany)
2. Loading states: wielowarstwowy feedback wizualny z skeleton loader, progress indicator i możliwością anulowania
3. Paginacja: brak dla MVP, lazy loading z virtual scrolling, paginacja dopiero przy >50 planach
4. Walidacja profilu: proaktywna client-side przed wysłaniem requestu do API
5. Edycja tytułu: inline editing z ESC/Enter, modal jako fallback na mobile
6. Zarządzanie stanem: hybrydowe - lokalny stan dla izolowanych komponentów + Context API dla sesji/profilu
7. Obsługa błędów: wielowarstwowa - Error Boundary + specyficzna obsługa per komponent
8. Renderowanie markdown: po stronie klienta w React island z sanitizacją HTML
9. Responsywność: mobile-first approach z Tailwind breakpoints
10. Kopiowanie planu: sformatowany tekst domyślnie, markdown w menu kontekstowym
11. OAuth flow: dedykowana strona `/auth/callback.astro` z automatycznym przekierowaniem
12. Empty states: dedykowane komponenty z ikonami, komunikatami i CTA dla każdego widoku
13. Walidacja formularzy: hybrydowa - onChange dla dirty fields, onSubmit dla wszystkich
14. Anulowanie generowania: przycisk "Anuluj" z AbortController
15. Wygasła sesja: automatyczne odświeżenie tokenu, przekierowanie do login jeśli refresh wygasł
16. Undo po usunięciu: 5-sekundowe okno z możliwością cofnięcia przez toast
17. Struktura URL: UUID w `/plans/[id]`, brak slugów dla MVP
18. Wyszukiwanie/filtrowanie: brak dla MVP, tylko sortowanie po dacie
19. Dostępność: minimalne wymagania - semantyczne HTML, keyboard navigation, ARIA labels
20. Preview przed zapisaniem: brak dla MVP, bezpośredni zapis po wygenerowaniu
21. Szkice planów: brak dla MVP, każdy plan zapisywany bezpośrednio
22. Breadcrumb: brak dla MVP, prosta nawigacja przez menu
23. Eksport PDF: brak dla MVP, tylko kopiowanie do schowka
24. Licznik znaków: widoczny cały czas z kolorową zmianą przy zbliżeniu do limitu
25. Historia zmian: brak dla MVP, tylko timestamp `updated_at`
26. Walidacja enum: przez Supabase CHECK constraints, Select komponenty zapobiegają błędom
27. Udostępnianie planów: brak dla MVP, funkcjonalność post-MVP
28. Obsługa błędów sieciowych: retry logic z przyciskiem "Spróbuj ponownie", wykrywanie offline
29. Filtry dat: brak dla MVP, tylko sortowanie od najnowszych
30. Ochrona stron: middleware przekierowuje niezalogowanych do `/login` z `returnUrl`
</decisions>

<matched_recommendations>
1. Struktura hierarchiczna nawigacji z dashboardem jako hub - wspiera liniowy przepływ użytkownika zgodny z PRD
2. Wielowarstwowy feedback podczas generowania planu (5-30s) - adresuje wymaganie US-003 dotyczące loading state
3. Proaktywna walidacja profilu przed generowaniem - zapewnia zgodność z wymaganiem kompletności profilu z API plan
4. Inline editing tytułu z optymistic update - spełnia US-006 z lepszym UX niż modal
5. Hybrydowe zarządzanie stanem (Context API + lokalny) - optymalne dla Astro + React islands architecture
6. Client-side renderowanie markdown z sanitizacją - bezpieczne i wydajne dla dynamicznych planów AI
7. Mobile-first responsywność - zgodna z wymaganiem "tylko web responsive" z PRD
8. OAuth callback przez dedykowaną stronę - zgodne z Supabase Auth best practices
9. Middleware-based protection stron chronionych - centralna kontrola dostępu zgodna z RLS
10. Minimalne wymagania dostępności - wystarczające dla MVP, zgodne z shadcn/ui defaults
</matched_recommendations>

<ui_architecture_planning_summary>

## Główne wymagania architektury UI

### Struktura nawigacji i widoków
- Hierarchiczna struktura z dashboardem jako centralnym punktem
- Główne widoki: Landing → Login → Dashboard → Profil → Generator → Moje Plany → Szczegóły Planu
- Menu główne: Dashboard, Profil, Generator, Moje Plany
- Struktura URL: `/dashboard`, `/profile`, `/generate`, `/plans`, `/plans/[uuid]`, `/auth/callback`

### Kluczowe widoki i ekrany

**1. Landing Page (`/`)**
- Publiczna strona z CTA do logowania
- Informacje o produkcie

**2. Login (`/login`)**
- Przycisk "Zaloguj przez Google" (Supabase OAuth)
- Przekierowanie do `/auth/callback` po autoryzacji

**3. Auth Callback (`/auth/callback`)**
- Przetwarzanie kodu OAuth
- Sprawdzenie kompletności profilu
- Przekierowanie: niekompletny profil → `/profile`, kompletny → `/dashboard`

**4. Dashboard (`/dashboard`)**
- Status profilu (kompletny/niekompletny)
- Szybki dostęp do generatora i listy planów
- Empty state z CTA jeśli profil niekompletny

**5. Profil (`/profile`)**
- Formularz z 4 polami Select (strefa, nasłonecznienie, gleba, wielkość)
- Walidacja: wszystkie pola wymagane
- Client-side walidacja onChange dla dirty fields
- Toast notification po zapisie

**6. Generator (`/generate`)**
- Textarea z placeholderem (min 20, max 5000 znaków)
- Licznik znaków widoczny cały czas z kolorową zmianą
- Sprawdzenie kompletności profilu po załadowaniu
- Alert + disabled button jeśli profil niekompletny
- Loading state: skeleton loader + progress indicator + możliwość anulowania
- Wyświetlenie wygenerowanego planu (markdown)
- Przycisk "Zapisz plan" (na górze i na dole, sticky na mobile)

**7. Lista Planów (`/plans`)**
- Wszystkie plany użytkownika, sortowanie od najnowszych
- Lazy loading z virtual scrolling
- Empty state: "Jeszcze nie masz żadnych planów" + CTA
- Karty: tytuł, data utworzenia
- Akcje: kliknięcie → szczegóły, edycja tytułu, usuwanie, kopiowanie

**8. Szczegóły Planu (`/plans/[id]`)**
- UUID w URL (bez slugów dla MVP)
- Tytuł z inline editing (ESC/Enter)
- Renderowanie markdown (client-side, sanitizowane)
- Przyciski: Edytuj tytuł, Kopiuj, Usuń
- Toast z undo (5 sekund) po usunięciu

### Przepływy użytkownika

**Flow 1: Nowy użytkownik**
1. Landing → Login (Google OAuth)
2. Callback → Profil (profil niekompletny)
3. Uzupełnienie profilu → Dashboard
4. Dashboard → Generator
5. Generowanie planu → Zapisywanie
6. Przekierowanie do szczegółów planu

**Flow 2: Powracający użytkownik**
1. Login → Dashboard (profil kompletny)
2. Dashboard → Generator lub Moje Plany
3. Generowanie/Zarządzanie planami

**Flow 3: Generowanie bez profilu**
1. Generator → Sprawdzenie profilu (client-side)
2. Alert + disabled button
3. Przejście do profilu → Uzupełnienie
4. Powrót do generatora (automatyczne lub manual)

### Strategia integracji z API i zarządzania stanem

**Architektura stanu:**
- Context API: `SupabaseContext` (klient, sesja), `ProfileContext` (opcjonalnie)
- Lokalny stan: ProfileForm, GeneratorForm (izolowane komponenty)
- Synchronizacja: Supabase Realtime subscriptions lub refetch po CRUD

**Integracja API:**
- Supabase SDK dla CRUD (profiles, plans)
- Custom API route `/api/generate` dla Gemini AI
- Middleware weryfikuje sesję, przekierowuje niezalogowanych
- Optymistic updates dla edycji tytułu
- Error handling per komponent z Toast notifications

**Komponenty React Islands:**
- `ProfileForm.tsx` - formularz preferencji
- `GeneratorForm.tsx` - input + generowanie
- `PlanCard.tsx` - wyświetlanie planu (markdown)
- `PlansList.tsx` - lista z wirtualizacją
- `DeleteConfirmModal.tsx` - potwierdzenie usunięcia
- `EditTitleModal.tsx` - fallback dla mobile

### Responsywność i dostępność

**Responsywność:**
- Mobile-first z Tailwind breakpoints (sm, md, lg, xl)
- Generator: mobile full-width, desktop centered
- Lista planów: mobile cards full-width, desktop grid 2-3 kolumny
- Menu: mobile hamburger (Sheet), desktop horizontal
- Modale: automatyczna adaptacja przez shadcn/ui Dialog

**Dostępność (MVP):**
- Semantyczne HTML (button, input, label)
- Keyboard navigation (Tab, Enter, ESC)
- ARIA labels dla ikon
- Focus management w modalach
- aria-live regions dla toast notifications
- aria-describedby dla błędów formularzy

### Bezpieczeństwo i autoryzacja

**Ochrona stron:**
- Middleware sprawdza `locals.session`
- Przekierowanie niezalogowanych do `/login?returnUrl=...`
- RLS w Supabase zapewnia izolację danych

**Sanityzacja:**
- Markdown renderowany z `dompurify` sanitization
- Walidacja enum przez Supabase CHECK constraints
- Client-side walidacja przed API calls

**Sesja:**
- Automatyczne odświeżenie tokenu przez Supabase SDK
- Przekierowanie do login jeśli refresh token wygasł
- Zapisanie `returnUrl` w localStorage przed przekierowaniem

### Obsługa błędów i stanów

**Strategia błędów:**
- Error Boundary na poziomie layoutu (React errors)
- Specyficzna obsługa per komponent (400, 401, 404, 429, 500, 504)
- Toast notifications dla błędów operacyjnych
- Alert z retry dla błędów generowania
- Automatyczne przekierowanie dla 401

**Stany loading:**
- Skeleton loaders dla list
- Progress indicator dla generowania (5-7s updates)
- Disabled buttons podczas operacji
- Możliwość anulowania długich operacji

**Empty states:**
- Dedykowane komponenty z ikonami i CTA
- Komunikaty pomocne i zachęcające
- Akcje prowadzące do następnego kroku

### Optymalizacja wydajności

**Lazy loading:**
- Virtual scrolling dla listy planów
- React islands hydratują się tylko gdzie potrzebne
- Markdown renderowany po stronie klienta

**Caching:**
- Brak cache dla MVP (prostota)
- Refetch po CRUD operacjach
- Opcjonalnie: Supabase Realtime subscriptions

**Code splitting:**
- Astro automatycznie optymalizuje bundle
- React islands jako osobne chunks
- Markdown parser lazy-loaded

</ui_architecture_planning_summary>

<unresolved_issues>
1. **Implementacja undo po usunięciu**: Decyzja o 5-sekundowym oknie undo wymaga wyboru między opóźnieniem DELETE query a soft delete z flagą `deleted_at`. Dla MVP zalecane opóźnienie DELETE, ale wymaga to dokładnej implementacji timeout management.

2. **Supabase Realtime vs Refetch**: Zalecenie użycia Realtime subscriptions lub prostego refetch pozostaje otwarte. Dla MVP refetch jest prostszy, ale Realtime zapewnia lepszą synchronizację. Wymaga decyzji podczas implementacji.

3. **Virtual scrolling library**: Wybór biblioteki do virtual scrolling (np. `react-window`, `react-virtualized`) nie został określony. Wymaga decyzji podczas implementacji PlansList.

4. **Markdown parser choice**: Zalecenie `marked` lub `react-markdown` wymaga wyboru konkretnej biblioteki. `react-markdown` jest bardziej React-friendly, ale `marked` jest lżejszy.

5. **Error Boundary implementation**: Szczegóły implementacji Error Boundary w Astro (czy użyć `react-error-boundary` czy custom) wymagają decyzji podczas implementacji.

6. **Rate limiting UI feedback**: Implementacja wyświetlania `retry_after` z API response (429) wymaga integracji z toast notification system.

7. **OAuth redirect URL configuration**: Konfiguracja `redirectTo` w Supabase OAuth wymaga ustawienia w Supabase dashboard - wymaga weryfikacji podczas setup.

8. **Mobile inline editing fallback**: Decyzja kiedy użyć modal zamiast inline editing na mobile (breakpoint, user agent detection) wymaga testowania na rzeczywistych urządzeniach.
</unresolved_issues>
</conversation_summary>
