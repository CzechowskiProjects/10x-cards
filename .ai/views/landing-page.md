# Landing Page (`/`)

## 1. Opis widoku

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

## 2. User Stories

Ten widok nie adresuje bezpośrednio żadnej user story z PRD, ale jest punktem wejścia dla wszystkich użytkowników, prowadząc do logowania (US-001).

---

## 3. Endpoint Description

Ten widok nie korzysta z żadnych endpointów API - jest to statyczna strona publiczna.

---

## 4. Endpoint Implementation

Brak implementacji endpointów - widok statyczny.

---

## 5. Type Definitions

Brak definicji typów - widok nie korzysta z żadnych DTOs.
