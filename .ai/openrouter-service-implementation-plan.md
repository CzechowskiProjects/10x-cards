# Plan Wdrożenia Usługi OpenRouter

## 1. Opis usługi

Usługa OpenRouter (`OpenRouterService`) jest serwisem odpowiedzialnym za komunikację z interfejsem API OpenRouter w celu generowania odpowiedzi z modeli językowych (LLM). Usługa ta zapewnia:

- **Unifikację komunikacji z API OpenRouter** - centralizuje wszystkie wywołania do API OpenRouter w jednym miejscu
- **Obsługę różnych modeli LLM** - umożliwia łatwe przełączanie między modelami dostępnymi w OpenRouter
- **Strukturyzowane odpowiedzi** - wspiera wymuszanie formatu JSON poprzez `response_format` z JSON Schema
- **Elastyczną konfigurację** - pozwala na dostosowanie parametrów modelu (temperature, max_tokens, top_p, itp.)
- **Obsługę komunikatów systemowych i użytkownika** - wspiera pełny format konwersacji z rolami (system, user, assistant)
- **Zarządzanie błędami** - zapewnia spójną obsługę błędów API z odpowiednimi kodami i komunikatami
- **Timeout i retry logic** - implementuje mechanizmy timeout i opcjonalne ponowne próby przy błędach sieciowych

Usługa jest zaprojektowana jako klasa TypeScript z metodami publicznymi do interakcji z API oraz metodami prywatnymi do wewnętrznej logiki (walidacja, formatowanie, parsowanie).

## 2. Opis konstruktora

Konstruktor klasy `OpenRouterService` przyjmuje opcjonalny obiekt konfiguracyjny, który pozwala na dostosowanie domyślnych ustawień usługi.

```typescript
constructor(config?: OpenRouterServiceConfig)
```

### Parametry konstruktora

- `config.apiKey` (opcjonalne, string): Klucz API OpenRouter. Jeśli nie zostanie podany, usługa próbuje pobrać wartość ze zmiennej środowiskowej `OPENROUTER_API_KEY`.
- `config.baseUrl` (opcjonalne, string): Bazowy URL API OpenRouter. Domyślnie: `"https://openrouter.ai/api/v1"`.
- `config.defaultModel` (opcjonalne, string): Domyślny model używany w żądaniach. Domyślnie: `"google/gemini-2.0-flash-exp:free"`.
- `config.defaultTimeout` (opcjonalne, number): Domyślny timeout w milisekundach dla żądań API. Domyślnie: `30000` (30 sekund).
- `config.maxRetries` (opcjonalne, number): Maksymalna liczba ponownych prób przy błędach sieciowych. Domyślnie: `0` (brak ponownych prób).
- `config.retryDelay` (opcjonalne, number): Opóźnienie w milisekundach między ponownymi próbami. Domyślnie: `1000` (1 sekunda).

### Przykład użycia

```typescript
// Podstawowa konfiguracja (używa zmiennych środowiskowych)
const service = new OpenRouterService();

// Zaawansowana konfiguracja
const service = new OpenRouterService({
  apiKey: "sk-or-v1-...",
  baseUrl: "https://openrouter.ai/api/v1",
  defaultModel: "google/gemini-2.0-flash-exp:free",
  defaultTimeout: 60000,
  maxRetries: 3,
  retryDelay: 2000,
});
```

### Walidacja w konstruktorze

Konstruktor sprawdza, czy klucz API jest dostępny (z parametru lub zmiennej środowiskowej). Jeśli klucz nie jest dostępny, konstruktor rzuca błąd `OpenRouterConfigError` z komunikatem informującym o konieczności ustawienia klucza API.

## 3. Publiczne metody i pola

### 3.1. Metoda `chat()`

Główna metoda do generowania odpowiedzi z modelu LLM poprzez API OpenRouter.

```typescript
async chat(options: ChatOptions): Promise<ChatResponse>
```

#### Parametry wejściowe (`ChatOptions`)

- `messages` (wymagane, `Message[]`): Tablica komunikatów w formacie konwersacji. Każdy komunikat zawiera:
  - `role` (wymagane, `"system" | "user" | "assistant"`): Rola nadawcy komunikatu
  - `content` (wymagane, string): Treść komunikatu
- `model` (opcjonalne, string): Nazwa modelu do użycia. Jeśli nie podano, używany jest `defaultModel` z konfiguracji.
- `responseFormat` (opcjonalne, `ResponseFormat`): Konfiguracja formatu odpowiedzi. Obsługuje:
  - `{ type: "json_schema", json_schema: { name: string, strict: boolean, schema: object } }`
  - `{ type: "text" }` (domyślnie)
- `modelParams` (opcjonalne, `ModelParameters`): Parametry modelu:
  - `temperature` (number, 0-2): Kontrola losowości odpowiedzi
  - `max_tokens` (number): Maksymalna liczba tokenów w odpowiedzi
  - `top_p` (number, 0-1): Nucleus sampling
  - `top_k` (number): Top-k sampling
  - `frequency_penalty` (number, -2.0 do 2.0): Kara za częste tokeny
  - `presence_penalty` (number, -2.0 do 2.0): Kara za obecność tokenów
  - `stop` (string[]): Sekwencje stopujące generowanie
- `timeout` (opcjonalne, number): Timeout dla tego żądania w milisekundach. Jeśli nie podano, używany jest `defaultTimeout`.
- `metadata` (opcjonalne, `Record<string, unknown>`): Dodatkowe metadane do dołączenia do żądania (np. `metadata`, `transforms` zgodnie z dokumentacją OpenRouter).

#### Wartość zwracana (`ChatResponse`)

```typescript
{
  content: string;                    // Treść odpowiedzi
  model: string;                      // Nazwa użytego modelu
  usage?: {                           // Statystyki użycia (jeśli dostępne)
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  finish_reason?: string;             // Powód zakończenia (stop, length, itp.)
  rawResponse?: unknown;              // Pełna odpowiedź z API (dla debugowania)
}
```

#### Przykłady użycia

**Podstawowe użycie z komunikatami użytkownika:**

```typescript
const response = await service.chat({
  messages: [
    {
      role: "user",
      content: "What is the meaning of life?"
    }
  ]
});
console.log(response.content);
```

**Użycie z komunikatem systemowym:**

```typescript
const response = await service.chat({
  messages: [
    {
      role: "system",
      content: "You are a helpful gardening expert specializing in Polish gardens."
    },
    {
      role: "user",
      content: "What plants grow well in zone 6b?"
    }
  ]
});
```

**Użycie z response_format (JSON Schema):**

```typescript
const response = await service.chat({
  messages: [
    {
      role: "system",
      content: "You are a JSON API. Always respond with valid JSON."
    },
    {
      role: "user",
      content: "Generate a garden plan with title and plants list."
    }
  ],
  responseFormat: {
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
          plants: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                description: { type: "string" }
              },
              required: ["name", "description"]
            }
          }
        },
        required: ["title", "plants"],
        additionalProperties: false
      }
    }
  }
});

// response.content będzie zawierać poprawny JSON zgodny ze schematem
const plan = JSON.parse(response.content);
```

**Użycie z parametrami modelu:**

```typescript
const response = await service.chat({
  messages: [
    {
      role: "user",
      content: "Tell me a creative story about a garden."
    }
  ],
  model: "anthropic/claude-3.5-sonnet",
  modelParams: {
    temperature: 0.9,
    max_tokens: 1000,
    top_p: 0.95
  }
});
```

### 3.2. Metoda `chatStream()`

Metoda do generowania odpowiedzi w trybie strumieniowym (streaming). Zwraca `AsyncIterable<string>` z fragmentami odpowiedzi.

```typescript
async *chatStream(options: ChatOptions): AsyncIterable<string>
```

#### Parametry

Identyczne jak w metodzie `chat()`, z wyjątkiem że odpowiedź jest zwracana fragmentami.

#### Przykład użycia

```typescript
for await (const chunk of service.chatStream({
  messages: [
    { role: "user", content: "Tell me a long story." }
  ]
})) {
  process.stdout.write(chunk);
}
```

### 3.3. Metoda `validateModel()`

Sprawdza, czy podany model jest dostępny w OpenRouter (opcjonalna walidacja przed wysłaniem żądania).

**Uwaga**: Metoda jest obecnie nie zaimplementowana i zwraca zawsze `true`. Modele są walidowane przez samo API OpenRouter podczas żądania.

```typescript
async validateModel(model: string): Promise<boolean>
```

#### Parametry

- `model` (string): Nazwa modelu do sprawdzenia.

#### Wartość zwracana

- `true` (obecnie zawsze zwraca `true`, implementacja może być dodana w przyszłości)

### 3.4. Pole `apiKey` (readonly)

Prywatne, tylko do odczytu pole zawierające klucz API użyty przez usługę.

**Uwaga**: Pole jest prywatne ze względów bezpieczeństwa - klucz API nie powinien być dostępny publicznie.

```typescript
private readonly apiKey: string
```

### 3.5. Pole `defaultModel` (readonly)

Publiczne, tylko do odczytu pole zawierające domyślny model.

```typescript
readonly defaultModel: string
```

## 4. Prywatne metody i pola

### 4.1. Metoda `buildRequestPayload()`

Buduje obiekt żądania zgodny z formatem API OpenRouter.

```typescript
private buildRequestPayload(options: ChatOptions): OpenRouterRequestPayload
```

#### Logika

1. **Przygotowanie messages**: Waliduje i formatuje tablicę komunikatów, zapewniając, że:
   - Istnieje co najmniej jeden komunikat
   - Komunikaty systemowe są na początku (jeśli występują)
   - Komunikaty mają poprawne role i niepuste treści

2. **Dodanie response_format**: Jeśli `responseFormat` jest podany, dodaje go do payloadu w formacie:
   ```typescript
   {
     response_format: {
       type: "json_schema",
       json_schema: {
         name: string,
         strict: boolean,
         schema: object
       }
     }
   }
   ```

3. **Dodanie parametrów modelu**: Łączy domyślne parametry z parametrami podanymi w `modelParams`, priorytetyzując te z `modelParams`.

4. **Dodanie metadanych**: Jeśli `metadata` jest podane, dodaje je do payloadu.

#### Przykład wygenerowanego payloadu

```typescript
{
  model: "google/gemini-2.5-pro",
  messages: [
    { role: "system", content: "You are a helpful assistant." },
    { role: "user", content: "Hello!" }
  ],
  response_format: {
    type: "json_schema",
    json_schema: {
      name: "response",
      strict: true,
      schema: { /* JSON Schema */ }
    }
  },
  temperature: 0.7,
  max_tokens: 1000
}
```

### 4.2. Metoda `makeRequest()`

Wykonuje żądanie HTTP do API OpenRouter z obsługą retry logic i timeout.

```typescript
private async makeRequest(
  payload: OpenRouterRequestPayload,
  timeout: number,
  isStream: boolean
): Promise<Response>
```

#### Logika

1. **Budowanie URL**: Łączy `baseUrl` z endpointem `/chat/completions` (lub `/chat/completions` dla streamingu).

2. **Przygotowanie nagłówków**:
   ```typescript
   {
     "Authorization": `Bearer ${this.apiKey}`,
     "Content-Type": "application/json",
     "HTTP-Referer": "https://your-app.com", // Opcjonalnie, dla tracking
     "X-Title": "Your App Name"              // Opcjonalnie, dla tracking
   }
   ```

3. **Wykonanie żądania z timeout**: Używa `AbortController` z `setTimeout`, aby zapewnić, że żądanie nie przekroczy limitu czasu.

4. **Retry logic**: Jeśli `maxRetries > 0` i wystąpił błąd sieciowy (network error, timeout), metoda ponawia żądanie z opóźnieniem `retryDelay`.

5. **Obsługa błędów**: Rzuca odpowiednie błędy (`OpenRouterTimeoutError`, `OpenRouterNetworkError`, itp.) z kontekstem.

### 4.3. Metoda `parseResponse()`

Parsuje odpowiedź z API OpenRouter i zwraca ustrukturyzowany obiekt.

```typescript
private async parseResponse(response: Response): Promise<ChatResponse>
```

#### Logika

1. **Sprawdzenie statusu HTTP**: Jeśli status nie jest 200-299, parsuje odpowiedź błędu i rzuca odpowiedni błąd.

2. **Parsowanie JSON**: Parsuje odpowiedź JSON z API.

3. **Walidacja struktury**: Sprawdza, czy odpowiedź zawiera wymagane pola (`choices`, `model`, itp.).

4. **Ekstrakcja treści**: Wyciąga treść z różnych możliwych lokalizacji w odpowiedzi:
   - `choices[0].message.content` (standardowy format)
   - `choices[0].message.reasoning` (dla thinking models jak `liquid/lfm-2.5-1.2b-thinking`)
   - `choices[0].text` (niektóre modele zwracają treść bezpośrednio)
   - `choices[0].content` (alternatywny format)
   - `choices[0].delta.content` (dla streamingu)

5. **Ekstrakcja metadanych**: Wyciąga `usage`, `finish_reason`, itp. jeśli są dostępne.

6. **Zwrócenie obiektu**: Zwraca obiekt `ChatResponse` z wszystkimi danymi, w tym `rawResponse` dla debugowania.

### 4.4. Metoda `parseStreamResponse()`

Parsuje strumieniową odpowiedź z API OpenRouter.

```typescript
private async *parseStreamResponse(response: Response): AsyncIterable<string>
```

#### Logika

1. **Czytanie strumienia**: Czyta odpowiedź jako strumień tekstowy (text stream).

2. **Parsowanie SSE (Server-Sent Events)**: Jeśli odpowiedź jest w formacie SSE, parsuje każdą linię.

3. **Ekstrakcja danych**: Dla każdego eventu typu `content_block_delta` lub `text_delta`, wyciąga fragment treści.

4. **Yield fragmentów**: Yield'uje każdy fragment jako string.

### 4.5. Metoda `validateMessages()`

Waliduje tablicę komunikatów przed wysłaniem żądania.

```typescript
private validateMessages(messages: Message[]): void
```

#### Walidacje

1. Tablica nie jest pusta
2. Każdy komunikat ma `role` z dozwolonych wartości
3. Każdy komunikat ma niepustą `content`
4. Komunikaty systemowe są na początku (jeśli występują)
5. Nie ma dwóch kolejnych komunikatów systemowych

Rzuca `OpenRouterValidationError` jeśli walidacja nie przejdzie.

### 4.6. Metoda `validateResponseFormat()`

Waliduje obiekt `responseFormat`, szczególnie JSON Schema.

```typescript
private validateResponseFormat(responseFormat: ResponseFormat): void
```

#### Walidacje dla JSON Schema

1. `json_schema.name` jest niepustym stringiem
2. `json_schema.schema` jest poprawnym obiektem JSON Schema
3. `json_schema.strict` jest booleanem

Rzuca `OpenRouterValidationError` jeśli walidacja nie przejdzie.

### 4.7. Metoda `handleApiError()`

Parsuje błędy z API OpenRouter i rzuca odpowiednie błędy aplikacyjne.

```typescript
private async handleApiError(response: Response): Promise<never>
```

#### Logika

1. **Parsowanie odpowiedzi błędu**: Próbuje sparsować JSON z odpowiedzi błędu.

2. **Mapowanie kodów HTTP na błędy**:
   - `400`: `OpenRouterValidationError` (nieprawidłowe żądanie)
   - `401`: `OpenRouterAuthError` (nieprawidłowy klucz API)
   - `402`: `OpenRouterQuotaError` (przekroczony limit)
   - `429`: `OpenRouterRateLimitError` (zbyt wiele żądań)
   - `500-599`: `OpenRouterServerError` (błąd serwera)
   - Inne: `OpenRouterError` (ogólny błąd)

3. **Ekstrakcja szczegółów**: Wyciąga szczegóły błędu z odpowiedzi API (jeśli dostępne).

4. **Rzucenie błędu**: Rzuca odpowiedni błąd z komunikatem i kodem.

### 4.8. Pola prywatne

```typescript
private readonly baseUrl: string;
private readonly defaultTimeout: number;
private readonly maxRetries: number;
private readonly retryDelay: number;
```

## 5. Obsługa błędów

Usługa OpenRouter definiuje hierarchię błędów dla różnych scenariuszy:

### 5.1. Hierarchia błędów

```typescript
// Bazowy błąd
class OpenRouterError extends Error {
  code: string;
  statusCode?: number;
  details?: unknown;
}

// Błędy konfiguracji
class OpenRouterConfigError extends OpenRouterError {
  code = "OPENROUTER_CONFIG_ERROR";
}

// Błędy walidacji
class OpenRouterValidationError extends OpenRouterError {
  code = "OPENROUTER_VALIDATION_ERROR";
}

// Błędy autoryzacji
class OpenRouterAuthError extends OpenRouterError {
  code = "OPENROUTER_AUTH_ERROR";
  statusCode = 401;
}

// Błędy limitu
class OpenRouterQuotaError extends OpenRouterError {
  code = "OPENROUTER_QUOTA_ERROR";
  statusCode = 402;
}

class OpenRouterRateLimitError extends OpenRouterError {
  code = "OPENROUTER_RATE_LIMIT_ERROR";
  statusCode = 429;
  retryAfter?: number;
}

// Błędy sieciowe
class OpenRouterNetworkError extends OpenRouterError {
  code = "OPENROUTER_NETWORK_ERROR";
}

class OpenRouterTimeoutError extends OpenRouterError {
  code = "OPENROUTER_TIMEOUT_ERROR";
}

// Błędy serwera
class OpenRouterServerError extends OpenRouterError {
  code = "OPENROUTER_SERVER_ERROR";
  statusCode = 500;
}
```

### 5.2. Scenariusze błędów i obsługa

#### 5.2.1. Brak klucza API

**Scenariusz**: Konstruktor nie otrzymał klucza API i zmienna środowiskowa `OPENROUTER_API_KEY` nie jest ustawiona.

**Obsługa**: Rzuca `OpenRouterConfigError` z komunikatem: `"OpenRouter API key is required. Set OPENROUTER_API_KEY environment variable or pass apiKey in constructor."`

**Przykład użycia w kodzie**:
```typescript
try {
  const service = new OpenRouterService();
} catch (error) {
  if (error instanceof OpenRouterConfigError) {
    console.error("Configuration error:", error.message);
  }
}
```

#### 5.2.2. Nieprawidłowy format komunikatów

**Scenariusz**: Tablica `messages` jest pusta lub zawiera nieprawidłowe dane.

**Obsługa**: Rzuca `OpenRouterValidationError` z komunikatem opisującym problem (np. `"Messages array cannot be empty"`, `"Message must have a non-empty content"`).

**Przykład**:
```typescript
try {
  await service.chat({ messages: [] });
} catch (error) {
  if (error instanceof OpenRouterValidationError) {
    console.error("Validation error:", error.message);
  }
}
```

#### 5.2.3. Nieprawidłowy JSON Schema w response_format

**Scenariusz**: `responseFormat.json_schema.schema` nie jest poprawnym JSON Schema.

**Obsługa**: Rzuca `OpenRouterValidationError` z komunikatem: `"Invalid JSON Schema in response_format"`.

#### 5.2.4. Timeout żądania

**Scenariusz**: Żądanie do API przekroczyło limit czasu.

**Obsługa**: Rzuca `OpenRouterTimeoutError` z komunikatem: `"Request to OpenRouter API timed out after ${timeout}ms"`.

**Przykład**:
```typescript
try {
  const response = await service.chat({
    messages: [{ role: "user", content: "..." }],
    timeout: 5000
  });
} catch (error) {
  if (error instanceof OpenRouterTimeoutError) {
    console.error("Request timed out:", error.message);
    // Można zwiększyć timeout lub skrócić treść żądania
  }
}
```

#### 5.2.5. Błąd autoryzacji (401)

**Scenariusz**: Klucz API jest nieprawidłowy lub wygasł.

**Obsługa**: Rzuca `OpenRouterAuthError` z komunikatem: `"Invalid or expired API key"`.

**Przykład**:
```typescript
try {
  await service.chat({ messages: [...] });
} catch (error) {
  if (error instanceof OpenRouterAuthError) {
    console.error("Authentication failed. Check your API key.");
  }
}
```

#### 5.2.6. Przekroczony limit quota (402)

**Scenariusz**: Przekroczono limit płatności/quota na koncie OpenRouter.

**Obsługa**: Rzuca `OpenRouterQuotaError` z komunikatem: `"Quota exceeded. Please check your OpenRouter account balance."`.

#### 5.2.7. Rate limit (429)

**Scenariusz**: Zbyt wiele żądań w krótkim czasie.

**Obsługa**: Rzuca `OpenRouterRateLimitError` z komunikatem i opcjonalnym `retryAfter` (w sekundach) z nagłówka `Retry-After`.

**Przykład**:
```typescript
try {
  await service.chat({ messages: [...] });
} catch (error) {
  if (error instanceof OpenRouterRateLimitError) {
    const waitTime = error.retryAfter || 60;
    console.error(`Rate limited. Retry after ${waitTime} seconds.`);
    await new Promise(resolve => setTimeout(resolve, waitTime * 1000));
    // Ponów żądanie
  }
}
```

#### 5.2.8. Błąd sieciowy

**Scenariusz**: Błąd połączenia sieciowego (ECONNREFUSED, ENOTFOUND, itp.).

**Obsługa**: Rzuca `OpenRouterNetworkError` z komunikatem: `"Network error: ${error.message}"`. Jeśli `maxRetries > 0`, usługa automatycznie ponawia żądanie.

**Przykład**:
```typescript
const service = new OpenRouterService({
  maxRetries: 3,
  retryDelay: 2000
});

try {
  await service.chat({ messages: [...] });
} catch (error) {
  if (error instanceof OpenRouterNetworkError) {
    console.error("Network error after retries:", error.message);
  }
}
```

#### 5.2.9. Błąd serwera OpenRouter (500-599)

**Scenariusz**: Błąd po stronie serwera OpenRouter.

**Obsługa**: Rzuca `OpenRouterServerError` z komunikatem: `"OpenRouter API server error: ${statusCode}"` i szczegółami z odpowiedzi API.

#### 5.2.10. Nieprawidłowa odpowiedź z API

**Scenariusz**: API zwróciło odpowiedź w nieoczekiwanym formacie (brak `choices`, brak `content`, itp.).

**Obsługa**: Rzuca `OpenRouterError` z komunikatem: `"Invalid response format from OpenRouter API"`.

#### 5.2.11. Błąd parsowania JSON w odpowiedzi

**Scenariusz**: Odpowiedź z API nie jest poprawnym JSON (np. błąd HTML zamiast JSON).

**Obsługa**: Rzuca `OpenRouterError` z komunikatem: `"Failed to parse response from OpenRouter API: ${error.message}"`.

### 5.3. Wzorce obsługi błędów w aplikacji

#### Wzorzec 1: Obsługa w API endpoint

```typescript
// src/pages/api/generate.ts
import { OpenRouterService } from "@/lib/services/openrouter.service";
import {
  OpenRouterError,
  OpenRouterTimeoutError,
  OpenRouterRateLimitError,
  OpenRouterAuthError
} from "@/lib/services/openrouter.service";

export const POST: APIRoute = async ({ request }) => {
  const service = new OpenRouterService();
  
  try {
    const response = await service.chat({
      messages: [...]
    });
    
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    if (error instanceof OpenRouterTimeoutError) {
      return new Response(JSON.stringify({
        error: "Request timeout. Please try again.",
        code: "AI_TIMEOUT"
      }), {
        status: 504,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    if (error instanceof OpenRouterRateLimitError) {
      return new Response(JSON.stringify({
        error: "Rate limit exceeded. Please try again later.",
        code: "RATE_LIMIT_EXCEEDED",
        retryAfter: error.retryAfter
      }), {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(error.retryAfter || 60)
        }
      });
    }
    
    if (error instanceof OpenRouterAuthError) {
      console.error("OpenRouter API key issue:", error.message);
      return new Response(JSON.stringify({
        error: "AI service configuration error.",
        code: "AI_CONFIG_ERROR"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    if (error instanceof OpenRouterError) {
      console.error("OpenRouter error:", error.message, error.details);
      return new Response(JSON.stringify({
        error: "AI generation failed. Please try again.",
        code: "AI_GENERATION_FAILED"
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    // Nieoczekiwany błąd
    console.error("Unexpected error:", error);
    return new Response(JSON.stringify({
      error: "An unexpected error occurred.",
      code: "UNKNOWN_ERROR"
    }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
```

#### Wzorzec 2: Retry logic z exponential backoff

```typescript
async function chatWithRetry(
  service: OpenRouterService,
  options: ChatOptions,
  maxRetries = 3
): Promise<ChatResponse> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await service.chat(options);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      // Nie ponawiaj dla błędów, które nie powinny być ponawiane
      if (
        error instanceof OpenRouterAuthError ||
        error instanceof OpenRouterValidationError ||
        error instanceof OpenRouterQuotaError
      ) {
        throw error;
      }
      
      // Jeśli to ostatnia próba, rzuć błąd
      if (attempt === maxRetries) {
        break;
      }
      
      // Exponential backoff: 1s, 2s, 4s
      const delay = Math.pow(2, attempt) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError || new Error("Unknown error");
}
```

## 6. Kwestie bezpieczeństwa

### 6.1. Ochrona klucza API

**Problem**: Klucz API OpenRouter jest wrażliwym danym, które nie powinno być ujawniane klientom.

**Rozwiązanie**:
- Klucz API jest przechowywany tylko w zmiennych środowiskowych po stronie serwera (`OPENROUTER_API_KEY`).
- Klucz nie jest nigdy logowany, nie jest wysyłany do klienta, nie jest commitowany do repozytorium.
- W pliku `.env.example` umieść placeholder: `OPENROUTER_API_KEY=your-api-key-here`.
- W pliku `.gitignore` upewnij się, że `.env` i `.env.local` są zignorowane.

**Implementacja**:
```typescript
// src/lib/services/openrouter.service.ts
constructor(config?: OpenRouterServiceConfig) {
  const apiKey = config?.apiKey || import.meta.env.OPENROUTER_API_KEY;
  
  if (!apiKey) {
    throw new OpenRouterConfigError(
      "OpenRouter API key is required. Set OPENROUTER_API_KEY environment variable or pass apiKey in constructor."
    );
  }
  
  // Nigdy nie loguj klucza API
  this.apiKey = apiKey;
}
```

### 6.2. Walidacja danych wejściowych

**Problem**: Nieprawidłowe dane wejściowe mogą prowadzić do nieoczekiwanych kosztów lub błędów.

**Rozwiązanie**:
- Walidacja wszystkich danych wejściowych przed wysłaniem do API.
- Ograniczenie długości komunikatów (np. maksymalna długość `content` w każdym komunikacie).
- Walidacja JSON Schema w `response_format` przed wysłaniem.

**Implementacja**:
```typescript
private validateMessages(messages: Message[]): void {
  if (!messages || messages.length === 0) {
    throw new OpenRouterValidationError("Messages array cannot be empty");
  }
  
  const MAX_MESSAGE_LENGTH = 100000; // 100k znaków na komunikat
  
  for (const message of messages) {
    if (!message.role || !["system", "user", "assistant"].includes(message.role)) {
      throw new OpenRouterValidationError(`Invalid message role: ${message.role}`);
    }
    
    if (!message.content || typeof message.content !== "string") {
      throw new OpenRouterValidationError("Message content must be a non-empty string");
    }
    
    if (message.content.length > MAX_MESSAGE_LENGTH) {
      throw new OpenRouterValidationError(
        `Message content too long: ${message.content.length} characters (max ${MAX_MESSAGE_LENGTH})`
      );
    }
  }
}
```

### 6.3. Rate limiting po stronie aplikacji

**Problem**: Nawet jeśli OpenRouter ma własny rate limiting, aplikacja powinna mieć dodatkową warstwę ochrony.

**Rozwiązanie**:
- Implementacja rate limitingu po stronie aplikacji (np. w middleware lub w endpoint API).
- Użycie istniejącego serwisu `rate-limit.service.ts` do kontroli liczby żądań na użytkownika.

**Przykład integracji**:
```typescript
// src/pages/api/generate.ts
import { checkRateLimit } from "@/lib/services/rate-limit.service";

export const POST: APIRoute = async ({ request, locals }) => {
  const userId = locals.session?.user.id;
  
  if (userId) {
    const rateLimit = checkRateLimit(userId);
    if (!rateLimit.allowed) {
      return new Response(JSON.stringify({
        error: "Rate limit exceeded",
        code: "RATE_LIMIT_EXCEEDED"
      }), {
        status: 429,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
  
  // Kontynuuj z wywołaniem OpenRouter
};
```

### 6.4. Sanityzacja odpowiedzi z API

**Problem**: Odpowiedzi z API mogą zawierać niebezpieczne treści (XSS, nieprawidłowy JSON, itp.).

**Rozwiązanie**:
- Parsowanie i walidacja odpowiedzi przed zwróceniem do klienta.
- Sanityzacja treści HTML (jeśli aplikacja renderuje odpowiedzi jako HTML).
- Walidacja JSON Schema jest opcjonalna - jeśli używany jest `response_format` z JSON Schema, aplikacja może walidować JSON po otrzymaniu odpowiedzi.

**Implementacja**:
```typescript
private async parseResponse(response: Response): Promise<ChatResponse> {
  if (!response.ok) {
    await this.handleApiError(response);
  }
  
  let data = await response.json();
  
  // Walidacja struktury odpowiedzi
  if (!data.choices || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new OpenRouterError("Invalid response format: missing or empty choices array");
  }
  
  const choice = data.choices[0];
  
  // Elastyczna ekstrakcja treści z różnych formatów odpowiedzi
  let content: string | undefined;
  if (choice.message?.content) {
    content = choice.message.content;
  } else if (choice.message?.reasoning) {
    // Thinking models zwracają treść w polu reasoning
    content = choice.message.reasoning;
  } else if (choice.text) {
    content = choice.text;
  } else if (typeof choice.content === "string") {
    content = choice.content;
  }
  
  if (!content) {
    throw new OpenRouterError("Invalid response format: missing content in response");
  }
  
  return {
    content,
    model: data.model || "unknown",
    usage: data.usage,
    finish_reason: choice.finish_reason,
    rawResponse: data // Dla debugowania
  };
}
```

**Uwaga**: Walidacja JSON dla `response_format` jest opcjonalna i może być wykonana po stronie aplikacji po otrzymaniu odpowiedzi.

### 6.5. Timeout i zabezpieczenie przed długimi żądaniami

**Problem**: Długie żądania mogą blokować zasoby i prowadzić do wysokich kosztów.

**Rozwiązanie**:
- Ustawienie rozsądnego timeoutu (domyślnie 30 sekund).
- Ograniczenie `max_tokens` w parametrach modelu, aby uniknąć zbyt długich odpowiedzi.
- Monitorowanie czasu odpowiedzi i logowanie długich żądań.

**Implementacja**:
```typescript
private async makeRequest(
  payload: Record<string, unknown>,
  timeout: number,
  isStream: boolean = false
): Promise<Response> {
  const url = `${this.baseUrl}/chat/completions`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const headers: Record<string, string> = {
    Authorization: `Bearer ${this.apiKey}`,
    "Content-Type": "application/json",
  };

  // Opcjonalne nagłówki dla tracking
  if (import.meta.env.PUBLIC_APP_URL) {
    headers["HTTP-Referer"] = import.meta.env.PUBLIC_APP_URL;
  }
  if (import.meta.env.PUBLIC_APP_NAME) {
    headers["X-Title"] = import.meta.env.PUBLIC_APP_NAME;
  }

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error && error.name === "AbortError") {
        throw new OpenRouterTimeoutError(`Request timed out after ${timeout}ms`);
      }

      // Jeśli to błąd sieciowy i mamy jeszcze próby, ponów
      if (
        attempt < this.maxRetries &&
        (error instanceof TypeError || // Network error
          (error instanceof Error && error.message.includes("fetch")))
      ) {
        lastError = error;
        await new Promise((resolve) => setTimeout(resolve, this.retryDelay * (attempt + 1)));
        continue;
      }

      // Jeśli to nie błąd sieciowy lub skończyły się próby, rzuć błąd
      if (error instanceof Error) {
        throw new OpenRouterNetworkError(`Network error: ${error.message}`);
      }
      throw error;
    }
  }

  throw lastError || new OpenRouterNetworkError("Network error after retries");
}
```

### 6.6. Logowanie i monitoring

**Problem**: Potrzeba monitorowania użycia API bez logowania wrażliwych danych.

**Rozwiązanie**:
- Logowanie metadanych żądań (model, czas odpowiedzi, status, użycie tokenów) bez logowania treści komunikatów jest opcjonalne.
- W implementacji logowanie jest używane tylko do debugowania struktury odpowiedzi w przypadku błędów.
- Strukturalne logowanie (JSON) może być dodane w przyszłości dla łatwiejszej analizy.
- Alerty przy wysokim wskaźniku błędów lub przekroczeniu budżetu mogą być zaimplementowane po stronie aplikacji.

**Uwaga**: Obecna implementacja nie zawiera strukturalnego logowania metadanych żądań. Logowanie jest używane tylko do debugowania błędów parsowania odpowiedzi.

### 6.7. Ograniczenie dostępu do endpointów API

**Problem**: Endpointy API powinny być dostępne tylko dla autoryzowanych użytkowników.

**Rozwiązanie**:
- Weryfikacja sesji użytkownika w middleware lub w endpoint API przed wywołaniem usługi OpenRouter.
- Użycie istniejącego mechanizmu autoryzacji Supabase.

**Przykład** (już zaimplementowany w `src/pages/api/generate.ts`):
```typescript
export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.session) {
    return new Response(JSON.stringify({
      error: "Unauthorized",
      code: "AUTH_REQUIRED"
    }), {
      status: 401,
      headers: { "Content-Type": "application/json" }
    });
  }
  
  // Kontynuuj tylko jeśli użytkownik jest zalogowany
};
```

## 7. Plan wdrożenia krok po kroku

### Krok 1: Przygotowanie struktury plików

**Cel**: Utworzenie podstawowej struktury plików dla usługi OpenRouter.

**Akcje**:
1. Utwórz plik `src/lib/services/openrouter.service.ts` z podstawową strukturą klasy.
2. Utwórz plik `src/lib/services/openrouter.types.ts` z definicjami typów TypeScript.
3. Utwórz plik `src/lib/services/openrouter.errors.ts` z klasami błędów.

**Struktura plików**:
```
src/lib/services/
├── openrouter.service.ts      # Główna klasa serwisu
├── openrouter.types.ts        # Definicje typów
└── openrouter.errors.ts       # Klasy błędów
```

**Szczegóły implementacji**:

W `openrouter.errors.ts`:
```typescript
export class OpenRouterError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode?: number,
    public details?: unknown
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class OpenRouterConfigError extends OpenRouterError {
  constructor(message: string) {
    super(message, "OPENROUTER_CONFIG_ERROR");
  }
}

// ... pozostałe klasy błędów
```

W `openrouter.types.ts`:
```typescript
export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ResponseFormat {
  type: "json_schema";
  json_schema: {
    name: string;
    strict: boolean;
    schema: Record<string, unknown>;
  };
}

export interface ModelParameters {
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  top_k?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
  stop?: string[];
}

export interface ChatOptions {
  messages: Message[];
  model?: string;
  responseFormat?: ResponseFormat;
  modelParams?: ModelParameters;
  timeout?: number;
  metadata?: Record<string, unknown>;
}

export interface ChatResponse {
  content: string;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  finish_reason?: string;
  rawResponse?: unknown;
}

export interface OpenRouterServiceConfig {
  apiKey?: string;
  baseUrl?: string;
  defaultModel?: string;
  defaultTimeout?: number;
  maxRetries?: number;
  retryDelay?: number;
}
```

### Krok 2: Implementacja konstruktora i podstawowych pól

**Cel**: Implementacja konstruktora z walidacją konfiguracji.

**Akcje**:
1. Zaimplementuj konstruktor z obsługą opcjonalnej konfiguracji.
2. Dodaj walidację klucza API (z parametru lub zmiennej środowiskowej).
3. Ustaw domyślne wartości dla wszystkich opcjonalnych parametrów.
4. Zdefiniuj prywatne pola klasy.

**Kod**:
```typescript
// src/lib/services/openrouter.service.ts
import type {
  OpenRouterServiceConfig,
  ChatOptions,
  ChatResponse
} from "./openrouter.types";
import {
  OpenRouterConfigError
} from "./openrouter.errors";

export class OpenRouterService {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  public readonly defaultModel: string;
  private readonly defaultTimeout: number;
  private readonly maxRetries: number;
  private readonly retryDelay: number;

  constructor(config?: OpenRouterServiceConfig) {
    // Walidacja i ustawienie klucza API
    const apiKey = config?.apiKey || import.meta.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      throw new OpenRouterConfigError(
        "OpenRouter API key is required. Set OPENROUTER_API_KEY environment variable or pass apiKey in constructor."
      );
    }
    this.apiKey = apiKey;

    // Ustawienie pozostałych parametrów z domyślnymi wartościami
    this.baseUrl = config?.baseUrl || "https://openrouter.ai/api/v1";
    this.defaultModel = config?.defaultModel || "google/gemini-2.0-flash-exp:free";
    this.defaultTimeout = config?.defaultTimeout ?? 30000;
    this.maxRetries = config?.maxRetries ?? 0;
    this.retryDelay = config?.retryDelay ?? 1000;
  }
}
```

### Krok 3: Implementacja metody `buildRequestPayload()`

**Cel**: Budowanie poprawnego payloadu żądania zgodnego z formatem API OpenRouter.

**Akcje**:
1. Zaimplementuj metodę `buildRequestPayload()`.
2. Dodaj walidację komunikatów (wywołanie `validateMessages()`).
3. Zbuduj obiekt payloadu z wszystkimi wymaganymi polami.
4. Obsłuż `response_format` z JSON Schema.
5. Połącz domyślne parametry modelu z parametrami z `modelParams`.

**Kod**:
```typescript
private buildRequestPayload(options: ChatOptions): Record<string, unknown> {
  // Walidacja komunikatów
  this.validateMessages(options.messages);

  // Budowanie podstawowego payloadu
  const payload: Record<string, unknown> = {
    model: options.model || this.defaultModel,
    messages: options.messages
  };

  // Dodanie response_format jeśli podano
  if (options.responseFormat) {
    this.validateResponseFormat(options.responseFormat);
    payload.response_format = {
      type: options.responseFormat.type,
      json_schema: options.responseFormat.json_schema
    };
  }

  // Dodanie parametrów modelu
  if (options.modelParams) {
    const params = options.modelParams;
    if (params.temperature !== undefined) payload.temperature = params.temperature;
    if (params.max_tokens !== undefined) payload.max_tokens = params.max_tokens;
    if (params.top_p !== undefined) payload.top_p = params.top_p;
    if (params.top_k !== undefined) payload.top_k = params.top_k;
    if (params.frequency_penalty !== undefined) payload.frequency_penalty = params.frequency_penalty;
    if (params.presence_penalty !== undefined) payload.presence_penalty = params.presence_penalty;
    if (params.stop !== undefined) payload.stop = params.stop;
  }

  // Dodanie metadanych jeśli podano
  if (options.metadata) {
    Object.assign(payload, options.metadata);
  }

  return payload;
}
```

### Krok 4: Implementacja metod walidacji

**Cel**: Walidacja danych wejściowych przed wysłaniem żądania.

**Akcje**:
1. Zaimplementuj metodę `validateMessages()`.
2. Zaimplementuj metodę `validateResponseFormat()`.
3. Dodaj szczegółowe komunikaty błędów dla każdego przypadku walidacji.

**Kod**:
```typescript
private validateMessages(messages: Message[]): void {
  if (!messages || messages.length === 0) {
    throw new OpenRouterValidationError("Messages array cannot be empty");
  }

  const MAX_MESSAGE_LENGTH = 100000;

  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];

    if (!message.role || !["system", "user", "assistant"].includes(message.role)) {
      throw new OpenRouterValidationError(
        `Invalid message role at index ${i}: ${message.role}. Must be one of: system, user, assistant`
      );
    }

    if (!message.content || typeof message.content !== "string") {
      throw new OpenRouterValidationError(
        `Message content at index ${i} must be a non-empty string`
      );
    }

    if (message.content.length > MAX_MESSAGE_LENGTH) {
      throw new OpenRouterValidationError(
        `Message content at index ${i} too long: ${message.content.length} characters (max ${MAX_MESSAGE_LENGTH})`
      );
    }

    // Sprawdzenie, czy komunikaty systemowe są na początku
    if (i > 0 && message.role === "system" && messages[i - 1].role !== "system") {
      throw new OpenRouterValidationError(
        "System messages must be at the beginning of the messages array"
      );
    }
  }
}

private validateResponseFormat(responseFormat: ResponseFormat): void {
  if (responseFormat.type !== "json_schema") {
    throw new OpenRouterValidationError(
      `Unsupported response format type: ${responseFormat.type}. Only "json_schema" is supported.`
    );
  }

  if (!responseFormat.json_schema) {
    throw new OpenRouterValidationError("response_format.json_schema is required");
  }

  if (!responseFormat.json_schema.name || typeof responseFormat.json_schema.name !== "string") {
    throw new OpenRouterValidationError("response_format.json_schema.name must be a non-empty string");
  }

  if (typeof responseFormat.json_schema.strict !== "boolean") {
    throw new OpenRouterValidationError("response_format.json_schema.strict must be a boolean");
  }

  if (!responseFormat.json_schema.schema || typeof responseFormat.json_schema.schema !== "object") {
    throw new OpenRouterValidationError("response_format.json_schema.schema must be a valid JSON Schema object");
  }
}
```

### Krok 5: Implementacja metody `makeRequest()`

**Cel**: Wykonanie żądania HTTP do API OpenRouter z obsługą timeout i retry logic.

**Akcje**:
1. Zaimplementuj metodę `makeRequest()`.
2. Dodaj obsługę timeout używając `AbortController`.
3. Zaimplementuj retry logic dla błędów sieciowych.
4. Dodaj odpowiednie nagłówki HTTP (Authorization, Content-Type, itp.).

**Kod**:
```typescript
private async makeRequest(
  payload: Record<string, unknown>,
  timeout: number,
  isStream: boolean = false
): Promise<Response> {
  const url = `${this.baseUrl}/chat/completions`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const headers: Record<string, string> = {
    "Authorization": `Bearer ${this.apiKey}`,
    "Content-Type": "application/json"
  };

  // Opcjonalne nagłówki dla tracking (można dodać konfigurację)
  if (import.meta.env.PUBLIC_APP_URL) {
    headers["HTTP-Referer"] = import.meta.env.PUBLIC_APP_URL;
  }
  if (import.meta.env.PUBLIC_APP_NAME) {
    headers["X-Title"] = import.meta.env.PUBLIC_APP_NAME;
  }

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error && error.name === "AbortError") {
        throw new OpenRouterTimeoutError(`Request timed out after ${timeout}ms`);
      }

      // Jeśli to błąd sieciowy i mamy jeszcze próby, ponów
      if (
        attempt < this.maxRetries &&
        (error instanceof TypeError || // Network error
         error instanceof Error && error.message.includes("fetch"))
      ) {
        lastError = error;
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * (attempt + 1)));
        continue;
      }

      // Jeśli to nie błąd sieciowy lub skończyły się próby, rzuć błąd
      if (error instanceof Error) {
        throw new OpenRouterNetworkError(`Network error: ${error.message}`);
      }
      throw error;
    }
  }

  throw lastError || new OpenRouterNetworkError("Network error after retries");
}
```

### Krok 6: Implementacja metody `handleApiError()`

**Cel**: Parsowanie i mapowanie błędów z API OpenRouter na błędy aplikacyjne.

**Akcje**:
1. Zaimplementuj metodę `handleApiError()`.
2. Dodaj mapowanie kodów HTTP na odpowiednie klasy błędów.
3. Wyciągnij szczegóły błędu z odpowiedzi API (jeśli dostępne).

**Kod**:
```typescript
private async handleApiError(response: Response): Promise<never> {
  let errorData: { error?: { message?: string; type?: string }; message?: string } = {};

  try {
    const text = await response.text();
    if (text) {
      errorData = JSON.parse(text);
    }
  } catch {
    // Ignoruj błędy parsowania - użyj domyślnego komunikatu
  }

  const errorMessage = errorData.error?.message || errorData.message || "Unknown error";
  const statusCode = response.status;

  switch (statusCode) {
    case 400:
      throw new OpenRouterValidationError(`Invalid request: ${errorMessage}`);
    case 401:
      throw new OpenRouterAuthError("Invalid or expired API key");
    case 402:
      throw new OpenRouterQuotaError("Quota exceeded. Please check your OpenRouter account balance.");
    case 429:
      const retryAfter = response.headers.get("Retry-After");
      const error = new OpenRouterRateLimitError(
        `Rate limit exceeded: ${errorMessage}`
      );
      if (retryAfter) {
        error.retryAfter = parseInt(retryAfter, 10);
      }
      throw error;
    default:
      if (statusCode >= 500 && statusCode < 600) {
        throw new OpenRouterServerError(
          `OpenRouter API server error: ${statusCode}`,
          statusCode,
          errorData
        );
      }
      throw new OpenRouterError(
        `OpenRouter API error: ${errorMessage}`,
        "OPENROUTER_API_ERROR",
        statusCode,
        errorData
      );
  }
}
```

### Krok 7: Implementacja metody `parseResponse()`

**Cel**: Parsowanie odpowiedzi z API OpenRouter do ustrukturyzowanego formatu.

**Akcje**:
1. Zaimplementuj metodę `parseResponse()`.
2. Dodaj walidację struktury odpowiedzi.
3. Wyciągnij treść, model, usage, finish_reason.
4. Obsłuż walidację JSON, jeśli używany był `response_format` z JSON Schema.

**Kod**:
```typescript
private async parseResponse(response: Response): Promise<ChatResponse> {
  if (!response.ok) {
    await this.handleApiError(response);
  }

  let data: {
    choices?: {
      message?: { content?: string; reasoning?: string };
      text?: string;
      content?: string;
      delta?: { content?: string };
      finish_reason?: string;
    }[];
    model?: string;
    usage?: {
      prompt_tokens: number;
      completion_tokens: number;
      total_tokens: number;
    };
  };

  try {
    data = await response.json();
  } catch (error) {
    throw new OpenRouterError(
      `Failed to parse response from OpenRouter API: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }

  if (!data.choices || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new OpenRouterError("Invalid response format: missing or empty choices array");
  }

  const choice = data.choices[0];

  // Elastyczna ekstrakcja treści z różnych formatów odpowiedzi
  let content: string | undefined;

  if (choice.message?.content) {
    content = choice.message.content;
  } else if (choice.message?.reasoning) {
    // Thinking models (jak liquid/lfm-2.5-1.2b-thinking) zwracają treść w polu reasoning
    content = choice.message.reasoning;
  } else if (choice.text) {
    // Niektóre modele zwracają treść bezpośrednio w choice.text
    content = choice.text;
  } else if (typeof choice.content === "string") {
    // Alternatywny format
    content = choice.content;
  } else if (choice.delta?.content) {
    // Dla streamingu
    content = choice.delta.content;
  }

  if (!content) {
    throw new OpenRouterError("Invalid response format: missing content in response");
  }

  return {
    content,
    model: data.model || "unknown",
    usage: data.usage,
    finish_reason: choice.finish_reason,
    rawResponse: data // Dla debugowania
  };
}
```

### Krok 8: Implementacja metody `chat()`

**Cel**: Główna metoda publiczna do generowania odpowiedzi z modelu LLM.

**Akcje**:
1. Zaimplementuj metodę `chat()`.
2. Połącz wszystkie poprzednie metody (buildRequestPayload, makeRequest, parseResponse).
3. Dodaj obsługę timeout z opcji.

**Kod**:
```typescript
async chat(options: ChatOptions): Promise<ChatResponse> {
  const payload = this.buildRequestPayload(options);
  const timeout = options.timeout ?? this.defaultTimeout;

  const response = await this.makeRequest(payload, timeout, false);
  return await this.parseResponse(response);
}
```

### Krok 9: Implementacja metody `chatStream()` (opcjonalna)

**Cel**: Obsługa strumieniowych odpowiedzi z API.

**Akcje**:
1. Zaimplementuj metodę `parseStreamResponse()`.
2. Zaimplementuj metodę `chatStream()`.
3. Dodaj obsługę formatu SSE (Server-Sent Events).

**Kod**:
```typescript
private async *parseStreamResponse(response: Response): AsyncIterable<string> {
  if (!response.ok) {
    await this.handleApiError(response);
  }

  const reader = response.body?.getReader();
  const decoder = new TextDecoder();

  if (!reader) {
    throw new OpenRouterError("Response body is not readable");
  }

  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          const data = line.slice(6);
          if (data === "[DONE]") {
            return;
          }

          try {
            const parsed = JSON.parse(data);
            if (parsed.choices?.[0]?.delta?.content) {
              yield parsed.choices[0].delta.content;
            }
          } catch {
            // Ignoruj błędy parsowania pojedynczych linii
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

async *chatStream(options: ChatOptions): AsyncIterable<string> {
  const payload = this.buildRequestPayload(options);
  const timeout = options.timeout ?? this.defaultTimeout;

  // Dla streamingu, dodaj stream: true do payloadu
  const streamPayload = { ...payload, stream: true };

  const response = await this.makeRequest(streamPayload, timeout, true);
  yield* this.parseStreamResponse(response);
}
```

### Krok 10: Aktualizacja zmiennych środowiskowych

**Cel**: Dodanie klucza API OpenRouter do konfiguracji środowiskowej.

**Akcje**:
1. Zaktualizuj plik `.env.example` z placeholderem dla `OPENROUTER_API_KEY`.
2. Zaktualizuj plik `src/env.d.ts` (jeśli potrzeba) - już zawiera `OPENROUTER_API_KEY`.
3. Upewnij się, że `.gitignore` zawiera `.env` i `.env.local`.

**Kod**:
```bash
# .env.example
OPENROUTER_API_KEY=your-openrouter-api-key-here
```

### Krok 11: Utworzenie testów jednostkowych (opcjonalne, ale zalecane)

**Cel**: Zapewnienie jakości kodu poprzez testy.

**Akcje**:
1. Utwórz plik `src/lib/services/__tests__/openrouter.service.test.ts`.
2. Dodaj testy dla:
   - Konstruktora (walidacja klucza API)
   - Walidacji komunikatów
   - Budowania payloadu
   - Obsługi błędów
   - Parsowania odpowiedzi

**Przykład testu**:
```typescript
// src/lib/services/__tests__/openrouter.service.test.ts
import { describe, it, expect, vi, beforeEach } from "vitest";
import { OpenRouterService } from "../openrouter.service";
import { OpenRouterConfigError, OpenRouterValidationError } from "../openrouter.errors";

describe("OpenRouterService", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  describe("constructor", () => {
    it("should throw error if API key is not provided", () => {
      vi.stubEnv("OPENROUTER_API_KEY", "");
      
      expect(() => {
        new OpenRouterService();
      }).toThrow(OpenRouterConfigError);
    });

    it("should use API key from environment variable", () => {
      vi.stubEnv("OPENROUTER_API_KEY", "test-key");
      
      const service = new OpenRouterService();
      // Uwaga: apiKey jest prywatne, więc nie można go bezpośrednio sprawdzić
      // Test może sprawdzić, czy konstruktor nie rzuca błędu
      expect(service).toBeInstanceOf(OpenRouterService);
    });

    it("should use API key from config", () => {
      const service = new OpenRouterService({ apiKey: "config-key" });
      // Uwaga: apiKey jest prywatne, więc nie można go bezpośrednio sprawdzić
      expect(service).toBeInstanceOf(OpenRouterService);
    });
  });

  describe("chat", () => {
    it("should validate empty messages array", async () => {
      vi.stubEnv("OPENROUTER_API_KEY", "test-key");
      const service = new OpenRouterService();

      await expect(
        service.chat({ messages: [] })
      ).rejects.toThrow(OpenRouterValidationError);
    });

    // Dodatkowe testy...
  });
});
```

### Krok 12: Integracja z istniejącym endpointem API

**Cel**: Zastąpienie lub dodanie opcji użycia OpenRouter w istniejącym endpoincie `/api/generate`.

**Akcje**:
1. Otwórz plik `src/pages/api/generate.ts`.
2. Dodaj import usługi OpenRouter.
3. Zaktualizuj logikę generowania planu, aby używała OpenRouter zamiast Gemini (lub dodaj opcję wyboru).
4. Zaktualizuj obsługę błędów, aby używała klas błędów z OpenRouter.

**Przykład integracji**:
```typescript
// src/pages/api/generate.ts
import { OpenRouterService } from "@/lib/services/openrouter.service";
import {
  OpenRouterError,
  OpenRouterTimeoutError,
  OpenRouterRateLimitError
} from "@/lib/services/openrouter.service";

// W funkcji POST:
const openRouterService = new OpenRouterService();

try {
  const response = await openRouterService.chat({
    messages: [
      {
        role: "system",
        content: buildSystemMessage(profile) // Funkcja budująca komunikat systemowy
      },
      {
        role: "user",
        content: user_input
      }
    ],
    model: "google/gemini-2.0-flash-exp:free",
    responseFormat: {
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
    },
    modelParams: {
      temperature: 0.7,
      max_tokens: 2000
    }
  });

  // Parsuj JSON z odpowiedzi
  const planData = JSON.parse(response.content);

  return new Response(JSON.stringify({
    title: planData.title,
    plan: planData.plan
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
} catch (error) {
  // Obsługa błędów (patrz sekcja 5.3)
}
```

### Krok 13: Dokumentacja i przykłady użycia

**Cel**: Utworzenie dokumentacji dla deweloperów.

**Akcje**:
1. Dodaj JSDoc komentarze do wszystkich publicznych metod.
2. Utwórz plik `docs/openrouter-service.md` z przykładami użycia (opcjonalne).
3. Zaktualizuj README.md z informacją o usłudze OpenRouter (jeśli potrzeba).

### Krok 14: Weryfikacja i testowanie

**Cel**: Przetestowanie usługi w środowisku deweloperskim.

**Akcje**:
1. Ustaw zmienną środowiskową `OPENROUTER_API_KEY` w pliku `.env.local`.
2. Uruchom aplikację w trybie deweloperskim (`npm run dev`).
3. Przetestuj endpoint `/api/generate` z różnymi scenariuszami:
   - Podstawowe żądanie z komunikatami użytkownika
   - Żądanie z komunikatem systemowym
   - Żądanie z `response_format` (JSON Schema)
   - Żądanie z parametrami modelu
   - Test timeout (skróć timeout i wyślij długie żądanie)
   - Test błędów (nieprawidłowy klucz API, nieprawidłowy model, itp.)
4. Sprawdź logi pod kątem poprawności logowania metadanych (bez treści komunikatów).

### Krok 15: Optymalizacja i refaktoryzacja (opcjonalne)

**Cel**: Poprawa wydajności i czytelności kodu.

**Akcje**:
1. Przejrzyj kod pod kątem możliwości optymalizacji.
2. Dodaj cache dla odpowiedzi (jeśli ma to sens w kontekście aplikacji).
3. Zoptymalizuj retry logic (np. exponential backoff zamiast liniowego).
4. Dodaj metryki i monitoring (czas odpowiedzi, wskaźnik błędów, itp.).

---

## Podsumowanie

Plan wdrożenia usługi OpenRouter obejmuje 15 kroków, od przygotowania struktury plików po weryfikację i optymalizację. Kluczowe elementy implementacji:

1. **Struktura klasowa**: Usługa jako klasa TypeScript z wyraźnym podziałem na metody publiczne i prywatne.
2. **Obsługa błędów**: Hierarchia klas błędów z odpowiednimi komunikatami i kodami.
3. **Bezpieczeństwo**: Ochrona klucza API, walidacja danych wejściowych, rate limiting.
4. **Elastyczność**: Wsparcie dla różnych modeli, parametrów, response_format.
5. **Niezawodność**: Timeout, retry logic, walidacja odpowiedzi.

Usługa jest gotowa do integracji z istniejącym endpointem `/api/generate` i może zastąpić lub uzupełnić obecną implementację opartą na Gemini API.
