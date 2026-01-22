// TODO: Uncomment when ready to use real Gemini API
// import { GoogleGenerativeAI } from "@google/generative-ai";

import type { CompleteProfile, GeneratePlanResponseDTO } from "@/types";
import { AI_RESPONSE_CONSTRAINTS, TITLE_CONSTRAINTS } from "@/types";

/**
 * Timeout for Gemini API requests (30 seconds)
 * TODO: Uncomment when ready to use real Gemini API
 */
// const GEMINI_TIMEOUT_MS = 30000;

/**
 * Model name for Gemini API
 * TODO: Uncomment when ready to use real Gemini API
 */
// const GEMINI_MODEL = "gemini-2.0-flash-exp";

/**
 * Builds a personalized prompt for garden plan generation based on user profile and input.
 *
 * TODO: Uncomment when ready to use real Gemini API
 *
 * @param profile - Complete user profile with all gardening preferences
 * @param userInput - User's description of their garden expectations
 * @returns Formatted prompt string for Gemini API
 */
/* eslint-disable @typescript-eslint/no-unused-vars */
function buildPrompt(profile: CompleteProfile, userInput: string): string {
  const climateZoneMap: Record<string, string> = {
    "5a": "strefa 5a (bardzo zimna)",
    "5b": "strefa 5b (zimna)",
    "6a": "strefa 6a (umiarkowana)",
    "6b": "strefa 6b (umiarkowana-ciepła)",
    "7a": "strefa 7a (ciepła)",
    "7b": "strefa 7b (bardzo ciepła)",
  };

  const sunlightMap: Record<string, string> = {
    full_sun: "pełne słońce",
    partial_shade: "półcień",
    full_shade: "pełny cień",
  };

  const soilTypeMap: Record<string, string> = {
    clay: "gliniasta",
    sandy: "piaszczysta",
    loam: "gliniasto-piaszczysta",
    universal: "uniwersalna",
  };

  const gardenSizeMap: Record<string, string> = {
    small: "mały (do 50m²)",
    medium: "średni (50-200m²)",
    large: "duży (powyżej 200m²)",
  };

  return `Jesteś ekspertem od projektowania ogrodów. Stwórz spersonalizowany plan ogrodu w języku polskim na podstawie poniższych informacji.

PROFIL UŻYTKOWNIKA:
- Strefa klimatyczna: ${climateZoneMap[profile.climate_zone]}
- Nasłonecznienie: ${sunlightMap[profile.sunlight]}
- Typ gleby: ${soilTypeMap[profile.soil_type]}
- Wielkość ogrodu: ${gardenSizeMap[profile.garden_size]}

OCZEKIWANIA UŻYTKOWNIKA:
${userInput}

WYMAGANIA:
1. Wygeneruj tytuł planu (3-100 znaków) - krótki, zachęcający opis planu
2. Wygeneruj szczegółowy plan w formacie Markdown, który zawiera:
   - Listę rekomendowanych roślin z opisami
   - Układ nasadzeń
   - Wskazówki dotyczące pielęgnacji
   - Harmonogram prac sezonowych
   - Wskazówki dotyczące kompozycji kolorystycznej (jeśli użytkownik wspomniał o kolorach)

FORMAT ODPOWIEDZI:
Odpowiedz TYLKO w następującym formacie JSON (bez dodatkowych komentarzy):
{
  "title": "Tytuł planu (3-100 znaków)",
  "plan": "## Nagłówek\n\nTreść planu w Markdown..."
}

WAŻNE:
- Tytuł musi mieć 3-100 znaków
- Plan musi być w języku polskim
- Plan musi być szczegółowy i praktyczny
- Uwzględnij wszystkie preferencje z profilu użytkownika
- Odpowiedz TYLKO w formacie JSON, bez dodatkowych tekstów przed lub po JSON`;
}

/**
 * Parses AI response text into structured format.
 * Handles both JSON and plain text responses.
 *
 * TODO: Uncomment when ready to use real Gemini API
 *
 * @param text - Raw response text from Gemini API
 * @returns Parsed response with title and plan
 * @throws Error if response cannot be parsed or is invalid
 */
function parseAIResponse(text: string): GeneratePlanResponseDTO {
  // Try to extract JSON from response (in case AI adds extra text)
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Invalid AI response format: No JSON found");
  }

  let parsed: { title?: string; plan?: string };
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch (error) {
    throw new Error(
      `Invalid AI response format: Failed to parse JSON - ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }

  if (!parsed.title || !parsed.plan) {
    throw new Error("Invalid AI response format: Missing title or plan field");
  }

  // Validate title length
  if (parsed.title.length < TITLE_CONSTRAINTS.MIN_LENGTH || parsed.title.length > TITLE_CONSTRAINTS.MAX_LENGTH) {
    throw new Error(
      `Invalid title length: ${parsed.title.length} characters (must be ${TITLE_CONSTRAINTS.MIN_LENGTH}-${TITLE_CONSTRAINTS.MAX_LENGTH})`
    );
  }

  // Validate plan length
  if (parsed.plan.length > AI_RESPONSE_CONSTRAINTS.MAX_LENGTH) {
    throw new Error(`Plan too long: ${parsed.plan.length} characters (max ${AI_RESPONSE_CONSTRAINTS.MAX_LENGTH})`);
  }

  return {
    title: parsed.title.trim(),
    plan: parsed.plan.trim(),
  };
}
/* eslint-enable @typescript-eslint/no-unused-vars */

/**
 * Generates mock garden plan data for UI testing.
 *
 * TODO: Replace with actual Gemini API call when ready.
 * This function currently returns dummy data based on user profile and input.
 *
 * @param profile - Complete user profile with gardening preferences
 * @param userInput - User's description of garden expectations (validated, 20-5000 chars)
 * @returns Promise resolving to generated plan with title and markdown content
 */
function generateMockPlan(profile: CompleteProfile, userInput: string): GeneratePlanResponseDTO {
  const climateZoneMap: Record<string, string> = {
    "5a": "strefie 5a",
    "5b": "strefie 5b",
    "6a": "strefie 6a",
    "6b": "strefie 6b",
    "7a": "strefie 7a",
    "7b": "strefie 7b",
  };

  const sunlightMap: Record<string, string> = {
    full_sun: "pełnym słońcu",
    partial_shade: "półcieniu",
    full_shade: "pełnym cieniu",
  };

  const soilTypeMap: Record<string, string> = {
    clay: "gliniastej",
    sandy: "piaszczystej",
    loam: "gliniasto-piaszczystej",
    universal: "uniwersalnej",
  };

  const gardenSizeMap: Record<string, string> = {
    small: "małym",
    medium: "średnim",
    large: "dużym",
  };

  // Generate title based on user input (first 50 chars or custom)
  const titleBase = userInput.length > 50 ? userInput.substring(0, 47) + "..." : userInput;

  const title = `Plan Ogrodu: ${titleBase.substring(0, 60)}`;

  // Generate plan content based on profile
  const plan = `## Plan Ogrodu Spersonalizowany

### Informacje o Twoim Ogrodzie
- **Strefa klimatyczna:** ${climateZoneMap[profile.climate_zone]}
- **Nasłonecznienie:** ${sunlightMap[profile.sunlight]}
- **Typ gleby:** ${soilTypeMap[profile.soil_type]}
- **Wielkość ogrodu:** ${gardenSizeMap[profile.garden_size]}

### Twoje Oczekiwania
${userInput}

---

## Rekomendowane Rośliny

### 1. Byliny Kwitnące

#### Lawenda wąskolistna (Lavandula angustifolia)
- **Wysokość:** 30-50 cm
- **Okres kwitnienia:** Czerwiec - Sierpień
- **Wymagania:** ${sunlightMap[profile.sunlight]}, gleba ${soilTypeMap[profile.soil_type]}
- **Zastosowanie:** Rabaty, obwódki, ziołowe zakątki
- **Pielęgnacja:** Przycinanie wiosną i po kwitnieniu

#### Róże (Rosa)
- **Wysokość:** 50-150 cm (zależnie od odmiany)
- **Okres kwitnienia:** Czerwiec - Październik
- **Wymagania:** ${sunlightMap[profile.sunlight]}, gleba żyzna
- **Zastosowanie:** Rabaty, żywopłoty, pojedyncze nasadzenia
- **Pielęgnacja:** Regularne podlewanie, nawożenie wiosną i latem

### 2. Rośliny Sezonowe

#### Aksamitki (Tagetes)
- **Wysokość:** 20-40 cm
- **Okres kwitnienia:** Czerwiec - Październik
- **Wymagania:** ${sunlightMap[profile.sunlight]}
- **Zastosowanie:** Rabaty, donice, obwódki
- **Pielęgnacja:** Minimalna, bardzo łatwa w uprawie

---

## Układ Nasadzeń

### Strefa Centralna
Umieść wyższe rośliny (róże, krzewy) w centrum ${gardenSizeMap[profile.garden_size]} ogrodu, tworząc punkt centralny kompozycji.

### Strefa Obwodowa
Niższe byliny (lawenda, aksamitki) posadź wzdłuż krawędzi, tworząc naturalne obramowanie.

### Strefa Tła
Wyższe krzewy i drzewa ozdobne umieść z tyłu, jeśli masz ${gardenSizeMap[profile.garden_size]} ogród.

---

## Harmonogram Prac Sezonowych

### Wiosna (Marzec - Maj)
- Przycinanie bylin i krzewów
- Nawożenie gleby
- Sadzenie nowych roślin
- Przygotowanie rabat

### Lato (Czerwiec - Sierpień)
- Regularne podlewanie (rano lub wieczorem)
- Usuwanie przekwitłych kwiatów
- Kontrola szkodników
- Nawożenie co 2-3 tygodnie

### Jesień (Wrzesień - Listopad)
- Ostatnie nawożenie
- Przygotowanie roślin do zimy
- Mulczowanie rabat
- Zbiór nasion

### Zima (Grudzień - Luty)
- Okrywanie wrażliwych roślin
- Planowanie na następny sezon
- Konserwacja narzędzi

---

## Wskazówki Pielęgnacyjne

### Podlewanie
- Podlewaj regularnie, szczególnie w okresie suszy
- Unikaj podlewania w pełnym słońcu
- Używaj wody o temperaturze pokojowej

### Nawożenie
- Używaj nawozów organicznych lub mineralnych
- Nawożenie wiosną i latem
- Unikaj nawożenia jesienią

### Przycinanie
- Przycinaj byliny po kwitnieniu
- Krzewy przycinaj wiosną lub jesienią
- Usuwaj chore i uszkodzone części roślin

---

## Kompozycja Kolorystyczna

Zaproponowany plan uwzględnia różnorodność kolorów:
- **Fioletowy:** Lawenda
- **Różowy/Czerwony:** Róże
- **Żółty/Pomarańczowy:** Aksamitki

Ta paleta zapewnia harmonijną kompozycję przez cały sezon wegetacyjny.

---

*Plan wygenerowany na podstawie Twoich preferencji i oczekiwań. Pamiętaj, że każdy ogród jest wyjątkowy i możesz dostosować nasadzenia do swoich potrzeb.*`;

  return {
    title: title.substring(0, TITLE_CONSTRAINTS.MAX_LENGTH),
    plan: plan.substring(0, AI_RESPONSE_CONSTRAINTS.MAX_LENGTH),
  };
}

/**
 * Generates a personalized garden plan using Gemini AI.
 *
 * NOTE: Currently returns mock data for UI testing.
 * TODO: Replace with actual Gemini API integration when ready.
 *
 * This function:
 * - Simulates API delay (1-3 seconds)
 * - Returns mock data based on user profile and input
 * - Maintains the same interface as the real API implementation
 *
 * @param profile - Complete user profile with gardening preferences
 * @param userInput - User's description of garden expectations (validated, 20-5000 chars)
 * @returns Promise resolving to generated plan with title and markdown content
 * @throws Error if generation fails (for testing error scenarios)
 */
export async function generateGardenPlan(
  profile: CompleteProfile,
  userInput: string
): Promise<GeneratePlanResponseDTO> {
  // Simulate API delay (1-3 seconds)
  const delay = Math.random() * 2000 + 1000; // 1000-3000ms
  await new Promise((resolve) => setTimeout(resolve, delay));

  // Return mock data
  return generateMockPlan(profile, userInput);

  /* TODO: Uncomment when ready to use real Gemini API
  const apiKey = import.meta.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY environment variable is not set',
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

  const prompt = buildPrompt(profile, userInput);

  try {
    // Generate content with timeout using Promise.race
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error('AI request timeout'));
      }, GEMINI_TIMEOUT_MS);
    });

    const result = await Promise.race([
      model.generateContent(prompt),
      timeoutPromise,
    ]);

    const response = await result.response;
    const text = response.text();

    if (!text || text.trim().length === 0) {
      throw new Error('Empty response from AI');
    }

    return parseAIResponse(text);
  } catch (error) {
    if (error instanceof Error && error.message === 'AI request timeout') {
      throw new Error('AI request timeout');
    }

    // Re-throw with more context
    throw new Error(
      `Failed to generate plan: ${error instanceof Error ? error.message : "Unknown error"}`,
    );

    
  }
  */
}
