<pytania>
1. Czy nawigacja między widokami powinna być zorganizowana jako struktura płaska (wszystkie główne widoki dostępne z menu) czy hierarchiczna (landing → dashboard → konkretne widoki)?

Rekomendacja: Struktura hierarchiczna z dashboardem jako centralnym punktem nawigacji. Po zalogowaniu użytkownik trafia na dashboard, który wyświetla status profilu (kompletny/niekompletny) i szybki dostęp do generatora oraz listy planów. Menu główne powinno zawierać: Dashboard, Profil, Generator, Moje Plany. Struktura wspiera liniowy przepływ użytkownika: logowanie → profil → generowanie → zapisywanie → przeglądanie.

2. Jak powinien wyglądać stan loading podczas generowania planu (5-30 sekund), aby użytkownik wiedział, że proces trwa i nie opuścił strony?

Rekomendacja: Implementacja wielowarstwowego feedbacku wizualnego. Początkowy stan: przycisk "Wygeneruj" zmienia się na "Generowanie..." z disabled state. Następnie wyświetlenie skeleton loader dla obszaru planu z animacją pulsowania. Dodatkowo progress indicator (np. kroki: "Analizowanie preferencji...", "Dobieranie roślin...", "Tworzenie planu...") aktualizowany co 5-7 sekund. W przypadku timeout (30s) wyświetlenie komunikatu z możliwością ponowienia próby. Wykorzystanie komponentu Skeleton z shadcn/ui oraz Toast dla powiadomień o statusie.

3. Czy lista planów powinna być paginowana od razu w MVP, czy wystarczy wyświetlenie wszystkich planów użytkownika z lazy loading?

Rekomendacja: Dla MVP wystarczy wyświetlenie wszystkich planów bez paginacji, ale z implementacją lazy loading dla listy (virtual scrolling lub infinite scroll jeśli planów będzie dużo). API plan wspiera paginację przez `.range()`, ale dla MVP można założyć, że użytkownik nie będzie miał więcej niż 20-30 planów. Jeśli lista przekroczy 50 elementów, wówczas dodać paginację. Komponenty React islands: PlansList.tsx z wirtualizacją dla wydajności renderowania.

4. Jak powinien wyglądać przepływ użytkownika, gdy próbuje wygenerować plan bez uzupełnionego profilu?

Rekomendacja: Proaktywna walidacja przed wysłaniem requestu do API. W widoku generatora sprawdzenie kompletności profilu po załadowaniu (client-side check). Jeśli profil niekompletny, wyświetlenie Alert z komunikatem: "Aby wygenerować plan, najpierw uzupełnij swój profil ogrodniczy" z przyciskiem "Przejdź do profilu". Przycisk "Wygeneruj plan" powinien być disabled z tooltipem wyjaśniającym powód. Po uzupełnieniu profilu automatyczne przekierowanie z powrotem do generatora lub wyświetlenie success toast "Profil uzupełniony! Możesz teraz wygenerować plan".

5. Czy edycja tytułu planu powinna być realizowana jako inline editing (bezpośrednio w widoku szczegółów) czy przez modal dialog?

Rekomendacja: Inline editing z możliwością anulowania (ESC) i zapisania (Enter lub przycisk "Zapisz"). W widoku szczegółów planu tytuł powinien być klikalny (ikonka edycji obok), po kliknięciu przechodzi w tryb edycji z inputem. Walidacja w czasie rzeczywistym (min 3, max 100 znaków) z wyświetleniem błędu pod inputem jeśli niepoprawny. Po zapisie optymistic update w UI + toast notification "Tytuł zaktualizowany". Modal tylko jako fallback dla urządzeń mobilnych, gdzie inline editing może być problematyczne. Komponent EditTitleModal.tsx jako React island z shadcn/ui Dialog.

6. Jak powinna być zorganizowana struktura komponentów React islands w kontekście zarządzania stanem - czy każdy island powinien mieć własny stan lokalny, czy użyć globalnego state management (Context API, Zustand)?

Rekomendacja: Hybrydowe podejście: lokalny stan dla komponentów izolowanych (ProfileForm, GeneratorForm) + Context API dla stanu współdzielonego (sesja użytkownika, profil). Supabase client powinien być dostępny przez Context Provider na poziomie layoutu Astro. Dla synchronizacji danych między widokami (np. lista planów po zapisaniu nowego planu) użyć Supabase Realtime subscriptions lub prostego refetch po akcjach CRUD. Unikać Zustand/Redux dla MVP - Context API wystarczy. Struktura: `src/contexts/SupabaseContext.tsx` dla klienta i sesji, `src/contexts/ProfileContext.tsx` dla danych profilu (opcjonalne).

7. Jak powinna wyglądać obsługa błędów API na poziomie UI - czy każdy komponent powinien obsługiwać własne błędy, czy stworzyć centralny error boundary?

Rekomendacja: Wielowarstwowa strategia obsługi błędów. Error Boundary na poziomie layoutu Astro dla nieoczekiwanych błędów React. Dla błędów API: każdy komponent obsługuje swoje specyficzne błędy (400, 401, 404, 429, 500, 504) z wyświetleniem odpowiednich komunikatów użytkownikowi. Wykorzystanie Toast notifications (shadcn/ui) dla błędów operacyjnych (zapis, edycja, usuwanie). Dla błędów generowania planu: wyświetlenie Alert z komunikatem i przyciskiem "Spróbuj ponownie". Dla 401 Unauthorized: automatyczne przekierowanie do strony logowania. Dla 429 Rate Limit: wyświetlenie komunikatu z informacją o czasie oczekiwania (retry_after z API).

8. Czy markdown z odpowiedzi AI powinien być renderowany po stronie klienta (biblioteka markdown parser) czy po stronie serwera (Astro SSR)?

Rekomendacja: Renderowanie po stronie klienta w React island (PlanCard.tsx) z sanitizacją HTML. Użycie biblioteki `marked` lub `react-markdown` z pluginem sanitizacji (`dompurify`). Powody: (1) plan jest generowany dynamicznie i zapisywany w bazie jako surowy markdown, (2) renderowanie po stronie klienta pozwala na lepszą interakcję (np. kopiowanie fragmentów), (3) mniejsze obciążenie serwera. W widoku szczegółów planu (`/plans/[id].astro`) wyświetlenie markdown jako React island z pełnym formatowaniem (nagłówki, listy, akcenty). Dla bezpieczeństwa: zawsze sanitizować HTML przed renderowaniem, nawet jeśli źródło jest zaufane.

9. Jak powinna być zorganizowana responsywność interfejsu - czy zastosować mobile-first approach z breakpointami Tailwind, czy osobne widoki dla mobile/desktop?

Rekomendacja: Mobile-first approach z breakpointami Tailwind (sm, md, lg, xl). Wszystkie komponenty powinny być responsywne z wykorzystaniem utility classes Tailwind. Dla generatora: na mobile textarea pełnej szerokości, na desktop ograniczona szerokość z wyśrodkowaniem. Dla listy planów: na mobile karty w pełnej szerokości, na desktop grid 2-3 kolumny. Menu nawigacji: na mobile hamburger menu (shadcn/ui Sheet), na desktop poziome menu w headerze. Wszystkie modale (DeleteConfirmModal, EditTitleModal) powinny być responsywne z wykorzystaniem Dialog z shadcn/ui, który automatycznie adaptuje się do rozmiaru ekranu. Testowanie na rzeczywistych urządzeniach lub DevTools Chrome (mobile emulation).

10. Czy funkcja kopiowania planu do schowka (US-008) powinna kopiować surowy markdown, sformatowany tekst, czy oba formaty z możliwością wyboru?

Rekomendacja: Domyślnie kopiowanie sformatowanego tekstu (plain text bez markdown syntax) dla łatwego wklejenia do notatek czy emaila. Implementacja funkcji `copyPlanToClipboard()` która konwertuje markdown na czytelny tekst (usunięcie znaczników markdown, zachowanie struktury przez odpowiednie formatowanie). Przycisk "Kopiuj" z ikoną clipboard obok tytułu planu w widoku szczegółów. Po kliknięciu: toast notification "Plan skopiowany do schowka" z ikoną checkmark. Dla zaawansowanych użytkowników: opcjonalnie dostęp do surowego markdown przez menu kontekstowe (trzy kropki) z opcją "Kopiuj jako Markdown". Wykorzystanie Web Clipboard API z fallbackiem dla starszych przeglądarek.
</pytania>
