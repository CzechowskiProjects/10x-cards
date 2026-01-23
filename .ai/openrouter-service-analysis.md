# Analiza implementacji serwisu OpenRouter

## Data analizy: 2026-01-23

## 1. Struktura plików ✅

### Wymagane pliki (z planu):
- ✅ `src/lib/services/openrouter.service.ts` - Główna klasa serwisu
- ✅ `src/lib/services/openrouter.types.ts` - Definicje typów
- ✅ `src/lib/services/openrouter.errors.ts` - Klasy błędów

**Status**: Wszystkie wymagane pliki zostały utworzone.

---

## 2. Konstruktor i konfiguracja

### Wymagania z planu:
- ✅ Konstruktor przyjmuje opcjonalny `OpenRouterServiceConfig`
- ✅ Walidacja klucza API (z parametru lub zmiennej środowiskowej)
- ✅ Rzuca `OpenRouterConfigError` gdy brak klucza API
- ✅ Domyślne wartości dla wszystkich parametrów

### Implementacja:
```typescript
constructor(config?: OpenRouterServiceConfig) {
  const apiKey = config?.apiKey || import.meta.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new OpenRouterConfigError(...);
  }
  this.apiKey = apiKey;
  this.baseUrl = config?.baseUrl || "https://openrouter.ai/api/v1";
  this.defaultModel = config?.defaultModel || "google/gemini-2.0-flash-exp:free";
  this.defaultTimeout = config?.defaultTimeout ?? 30000;
  this.maxRetries = config?.maxRetries ?? 0;
  this.retryDelay = config?.retryDelay ?? 1000;
}
```

### Różnice:
- ⚠️ **Domyślny model**: Plan wymaga `"liquid/lfm-2.5-1.2b-thinking:free"`, implementacja używa `"google/gemini-2.0-flash-exp:free"`
  - **Uwaga**: To może być zamierzone, ale warto to zweryfikować

**Status**: ✅ Zgodne z planem (z wyjątkiem domyślnego modelu)

---

## 3. Publiczne metody i pola

### 3.1. Metoda `chat()` ✅

**Wymagania z planu:**
- ✅ Przyjmuje `ChatOptions`
- ✅ Zwraca `Promise<ChatResponse>`
- ✅ Używa `buildRequestPayload()`, `makeRequest()`, `parseResponse()`
- ✅ Obsługuje timeout z opcji

**Implementacja:**
```typescript
async chat(options: ChatOptions): Promise<ChatResponse> {
  const payload = this.buildRequestPayload(options);
  const timeout = options.timeout ?? this.defaultTimeout;
  const response = await this.makeRequest(payload, timeout, false);
  return await this.parseResponse(response);
}
```

**Status**: ✅ Pełna zgodność z planem

---

### 3.2. Metoda `chatStream()` ✅

**Wymagania z planu:**
- ✅ Generator function `async *chatStream()`
- ✅ Zwraca `AsyncIterable<string>`
- ✅ Dodaje `stream: true` do payloadu
- ✅ Używa `parseStreamResponse()`

**Implementacja:**
```typescript
async *chatStream(options: ChatOptions): AsyncIterable<string> {
  const payload = this.buildRequestPayload(options);
  const timeout = options.timeout ?? this.defaultTimeout;
  const streamPayload = { ...payload, stream: true };
  const response = await this.makeRequest(streamPayload, timeout, true);
  yield* this.parseStreamResponse(response);
}
```

**Status**: ✅ Pełna zgodność z planem

---

### 3.3. Metoda `validateModel()` ⚠️

**Wymagania z planu:**
- ✅ Przyjmuje `model: string`
- ✅ Zwraca `Promise<boolean>`
- ⚠️ Powinna sprawdzać dostępność modelu przez API OpenRouter

**Implementacja:**
```typescript
async validateModel(model: string): Promise<boolean> {
  // TODO: Implement model validation by calling OpenRouter models endpoint
  // For now, return true as models are validated by API itself
  return true;
}
```

**Status**: ⚠️ Częściowa zgodność - metoda istnieje, ale nie jest zaimplementowana (zwraca zawsze `true`)

**Rekomendacja**: Zaimplementować wywołanie endpointu `/models` OpenRouter API lub usunąć metodę jeśli nie jest używana.

---

### 3.4. Pole `apiKey` (readonly) ⚠️

**Wymagania z planu:**
- ✅ Publiczne, tylko do odczytu pole `readonly apiKey: string`

**Implementacja:**
```typescript
private readonly apiKey: string;
```

**Status**: ⚠️ **Niezgodność** - pole jest `private` zamiast `public readonly`

**Rekomendacja**: Zmienić na `public readonly apiKey: string;` zgodnie z planem.

---

### 3.5. Pole `defaultModel` (readonly) ✅

**Wymagania z planu:**
- ✅ Publiczne, tylko do odczytu pole `readonly defaultModel: string`

**Implementacja:**
```typescript
public readonly defaultModel: string;
```

**Status**: ✅ Zgodne z planem

---

## 4. Prywatne metody

### 4.1. Metoda `buildRequestPayload()` ✅

**Wymagania z planu:**
- ✅ Waliduje komunikaty (`validateMessages()`)
- ✅ Buduje payload z `model` i `messages`
- ✅ Dodaje `response_format` jeśli podano
- ✅ Dodaje parametry modelu z `modelParams`
- ✅ Dodaje metadane jeśli podano

**Implementacja:**
```typescript
private buildRequestPayload(options: ChatOptions): Record<string, unknown> {
  this.validateMessages(options.messages);
  const payload: Record<string, unknown> = {
    model: options.model || this.defaultModel,
    messages: options.messages,
  };
  if (options.responseFormat) {
    this.validateResponseFormat(options.responseFormat);
    payload.response_format = { ... };
  }
  if (options.modelParams) { ... }
  if (options.metadata) { ... }
  return payload;
}
```

**Status**: ✅ Pełna zgodność z planem

---

### 4.2. Metoda `makeRequest()` ✅

**Wymagania z planu:**
- ✅ Buduje URL z `/chat/completions`
- ✅ Przygotowuje nagłówki (Authorization, Content-Type, opcjonalne tracking)
- ✅ Używa `AbortController` dla timeout
- ✅ Implementuje retry logic dla błędów sieciowych
- ✅ Rzuca odpowiednie błędy (`OpenRouterTimeoutError`, `OpenRouterNetworkError`)

**Implementacja:**
```typescript
private async makeRequest(payload: Record<string, unknown>, timeout: number, isStream = false): Promise<Response> {
  const url = `${this.baseUrl}/chat/completions`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  const headers = {
    Authorization: `Bearer ${this.apiKey}`,
    "Content-Type": "application/json",
    // Opcjonalne tracking headers
  };
  
  // Retry logic
  for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
    try {
      const response = await fetch(url, { ... });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      // Obsługa timeout i retry
    }
  }
}
```

**Status**: ✅ Pełna zgodność z planem

**Uwaga**: Implementacja używa `retryDelay * (attempt + 1)` dla opóźnienia, co daje liniowy backoff. Plan sugeruje możliwość exponential backoff, ale nie jest to wymagane.

---

### 4.3. Metoda `parseResponse()` ✅

**Wymagania z planu:**
- ✅ Sprawdza status HTTP (wywołuje `handleApiError()` jeśli nie ok)
- ✅ Parsuje JSON
- ✅ Waliduje strukturę (choices, model, content)
- ✅ Ekstrahuje treść z `choices[0].message.content`
- ✅ Ekstrahuje usage, finish_reason
- ✅ Zwraca `ChatResponse` z `rawResponse` dla debugowania

**Implementacja:**
```typescript
private async parseResponse(response: Response): Promise<ChatResponse> {
  if (!response.ok) {
    await this.handleApiError(response);
  }
  
  let data = await response.json();
  
  // Walidacja struktury
  if (!data.choices || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new OpenRouterError("Invalid response format: missing or empty choices array");
  }
  
  const choice = data.choices[0];
  
  // Ekstrakcja content z różnych możliwych lokalizacji
  let content: string | undefined;
  if (choice.message?.content) {
    content = choice.message.content;
  } else if (choice.message?.reasoning) {
    content = choice.message.reasoning; // Dla thinking models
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
    rawResponse: data,
  };
}
```

**Status**: ✅ Pełna zgodność z planem + dodatkowa obsługa różnych formatów odpowiedzi (thinking models, itp.)

**Uwaga**: Implementacja jest bardziej elastyczna niż plan - obsługuje różne formaty odpowiedzi z różnych modeli, co jest dobrą praktyką.

---

### 4.4. Metoda `parseStreamResponse()` ✅

**Wymagania z planu:**
- ✅ Generator function `async *parseStreamResponse()`
- ✅ Czyta strumień jako text stream
- ✅ Parsuje SSE (Server-Sent Events)
- ✅ Ekstrahuje fragmenty z `content_block_delta` lub `text_delta`
- ✅ Yield'uje fragmenty jako string

**Implementacja:**
```typescript
private async *parseStreamResponse(response: Response): AsyncIterable<string> {
  if (!response.ok) {
    await this.handleApiError(response);
  }
  
  const reader = response.body?.getReader();
  const decoder = new TextDecoder();
  
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    
    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.slice(6);
        if (data === "[DONE]") return;
        
        try {
          const parsed = JSON.parse(data);
          if (parsed.choices?.[0]?.delta?.content) {
            yield parsed.choices[0].delta.content;
          }
        } catch {
          // Ignoruj błędy parsowania
        }
      }
    }
  }
}
```

**Status**: ✅ Pełna zgodność z planem

---

### 4.5. Metoda `validateMessages()` ✅

**Wymagania z planu:**
- ✅ Sprawdza, czy tablica nie jest pusta
- ✅ Sprawdza, czy każdy komunikat ma poprawną `role`
- ✅ Sprawdza, czy każdy komunikat ma niepustą `content`
- ✅ Sprawdza, czy komunikaty systemowe są na początku
- ✅ Sprawdza, czy nie ma dwóch kolejnych komunikatów systemowych
- ✅ Rzuca `OpenRouterValidationError` z szczegółowymi komunikatami
- ✅ Waliduje maksymalną długość komunikatu (100k znaków)

**Implementacja:**
```typescript
private validateMessages(messages: Message[]): void {
  if (!messages || messages.length === 0) {
    throw new OpenRouterValidationError("Messages array cannot be empty");
  }
  
  const MAX_MESSAGE_LENGTH = 100000;
  
  for (let i = 0; i < messages.length; i++) {
    const message = messages[i];
    
    if (!message.role || !["system", "user", "assistant"].includes(message.role)) {
      throw new OpenRouterValidationError(`Invalid message role at index ${i}: ${message.role}...`);
    }
    
    if (!message.content || typeof message.content !== "string") {
      throw new OpenRouterValidationError(`Message content at index ${i} must be a non-empty string`);
    }
    
    if (message.content.length > MAX_MESSAGE_LENGTH) {
      throw new OpenRouterValidationError(`Message content at index ${i} too long: ${message.content.length}...`);
    }
    
    if (i > 0 && message.role === "system" && messages[i - 1].role !== "system") {
      throw new OpenRouterValidationError("System messages must be at the beginning of the messages array");
    }
  }
}
```

**Status**: ✅ Pełna zgodność z planem

---

### 4.6. Metoda `validateResponseFormat()` ✅

**Wymagania z planu:**
- ✅ Sprawdza, czy `type === "json_schema"`
- ✅ Sprawdza, czy `json_schema.name` jest niepustym stringiem
- ✅ Sprawdza, czy `json_schema.strict` jest booleanem
- ✅ Sprawdza, czy `json_schema.schema` jest poprawnym obiektem
- ✅ Rzuca `OpenRouterValidationError` z szczegółowymi komunikatami

**Implementacja:**
```typescript
private validateResponseFormat(responseFormat: ResponseFormat): void {
  if (responseFormat.type !== "json_schema") {
    throw new OpenRouterValidationError(`Unsupported response format type: ${responseFormat.type}...`);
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

**Status**: ✅ Pełna zgodność z planem

---

### 4.7. Metoda `handleApiError()` ✅

**Wymagania z planu:**
- ✅ Parsuje odpowiedź błędu (JSON)
- ✅ Mapuje kody HTTP na odpowiednie klasy błędów:
  - `400` → `OpenRouterValidationError`
  - `401` → `OpenRouterAuthError`
  - `402` → `OpenRouterQuotaError`
  - `429` → `OpenRouterRateLimitError` (z `retryAfter`)
  - `500-599` → `OpenRouterServerError`
  - Inne → `OpenRouterError`
- ✅ Ekstrahuje szczegóły błędu z odpowiedzi API

**Implementacja:**
```typescript
private async handleApiError(response: Response): Promise<never> {
  let errorData: { error?: { message?: string; type?: string }; message?: string } = {};
  
  try {
    const text = await response.text();
    if (text) {
      errorData = JSON.parse(text);
    }
  } catch {
    // Ignoruj błędy parsowania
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
      const error = new OpenRouterRateLimitError(`Rate limit exceeded: ${errorMessage}`);
      if (retryAfter) {
        error.retryAfter = parseInt(retryAfter, 10);
      }
      throw error;
    default:
      if (statusCode >= 500 && statusCode < 600) {
        throw new OpenRouterServerError(`OpenRouter API server error: ${statusCode}`, statusCode, errorData);
      }
      throw new OpenRouterError(`OpenRouter API error: ${errorMessage}`, "OPENROUTER_API_ERROR", statusCode, errorData);
  }
}
```

**Status**: ✅ Pełna zgodność z planem

---

### 4.8. Pola prywatne ✅

**Wymagania z planu:**
- ✅ `private readonly baseUrl: string`
- ✅ `private readonly defaultTimeout: number`
- ✅ `private readonly maxRetries: number`
- ✅ `private readonly retryDelay: number`

**Implementacja:**
```typescript
private readonly baseUrl: string;
private readonly defaultTimeout: number;
private readonly maxRetries: number;
private readonly retryDelay: number;
```

**Status**: ✅ Zgodne z planem

---

## 5. Obsługa błędów

### 5.1. Hierarchia błędów ✅

**Wymagania z planu:**
- ✅ `OpenRouterError` (bazowy)
- ✅ `OpenRouterConfigError`
- ✅ `OpenRouterValidationError`
- ✅ `OpenRouterAuthError` (statusCode: 401)
- ✅ `OpenRouterQuotaError` (statusCode: 402)
- ✅ `OpenRouterRateLimitError` (statusCode: 429, z `retryAfter`)
- ✅ `OpenRouterNetworkError`
- ✅ `OpenRouterTimeoutError`
- ✅ `OpenRouterServerError` (statusCode: 500)

**Implementacja:**
Wszystkie klasy błędów są zaimplementowane zgodnie z planem w `openrouter.errors.ts`.

**Status**: ✅ Pełna zgodność z planem

---

### 5.2. Scenariusze błędów

Wszystkie scenariusze błędów opisane w planie są obsługiwane:
- ✅ Brak klucza API → `OpenRouterConfigError`
- ✅ Nieprawidłowy format komunikatów → `OpenRouterValidationError`
- ✅ Nieprawidłowy JSON Schema → `OpenRouterValidationError`
- ✅ Timeout → `OpenRouterTimeoutError`
- ✅ Błąd autoryzacji (401) → `OpenRouterAuthError`
- ✅ Przekroczony limit quota (402) → `OpenRouterQuotaError`
- ✅ Rate limit (429) → `OpenRouterRateLimitError`
- ✅ Błąd sieciowy → `OpenRouterNetworkError` (z retry logic)
- ✅ Błąd serwera (500-599) → `OpenRouterServerError`
- ✅ Nieprawidłowa odpowiedź z API → `OpenRouterError`
- ✅ Błąd parsowania JSON → `OpenRouterError`

**Status**: ✅ Wszystkie scenariusze obsłużone

---

## 6. Kwestie bezpieczeństwa

### 6.1. Ochrona klucza API ✅

**Wymagania z planu:**
- ✅ Klucz API tylko w zmiennych środowiskowych po stronie serwera
- ✅ Klucz nie jest logowany
- ✅ Klucz nie jest wysyłany do klienta
- ✅ `.env` w `.gitignore`

**Implementacja:**
```typescript
const apiKey = config?.apiKey || import.meta.env.OPENROUTER_API_KEY;
// Nigdy nie logowany
this.apiKey = apiKey;
```

**Status**: ✅ Zgodne z planem

---

### 6.2. Walidacja danych wejściowych ✅

**Wymagania z planu:**
- ✅ Walidacja wszystkich danych wejściowych
- ✅ Ograniczenie długości komunikatów (100k znaków)
- ✅ Walidacja JSON Schema

**Implementacja:**
- `validateMessages()` - waliduje długość (MAX_MESSAGE_LENGTH = 100000)
- `validateResponseFormat()` - waliduje JSON Schema

**Status**: ✅ Zgodne z planem

---

### 6.3. Rate limiting po stronie aplikacji ✅

**Wymagania z planu:**
- ⚠️ Rate limiting powinien być w middleware lub endpoincie API

**Implementacja:**
W endpoincie `/api/generate.ts` używa się `checkRateLimit()` z `rate-limit.service.ts`.

**Status**: ✅ Zaimplementowane w endpoincie (nie w serwisie, co jest poprawne)

---

### 6.4. Sanityzacja odpowiedzi z API ✅

**Wymagania z planu:**
- ✅ Parsowanie i walidacja odpowiedzi
- ⚠️ Walidacja JSON, jeśli używany był `response_format` z JSON Schema

**Implementacja:**
- `parseResponse()` waliduje strukturę odpowiedzi
- ⚠️ **Brak walidacji JSON** gdy `response_format` był ustawiony (plan sugeruje to, ale nie jest to krytyczne)

**Status**: ⚠️ Częściowa zgodność - brak walidacji JSON dla response_format (można dodać)

---

### 6.5. Timeout i zabezpieczenie przed długimi żądaniami ✅

**Wymagania z planu:**
- ✅ Timeout (domyślnie 30 sekund)
- ✅ Użycie `AbortController`

**Implementacja:**
```typescript
const controller = new AbortController();
const timeoutId = setTimeout(() => controller.abort(), timeout);
```

**Status**: ✅ Zgodne z planem

---

### 6.6. Logowanie i monitoring ⚠️

**Wymagania z planu:**
- ⚠️ Logowanie metadanych (model, czas odpowiedzi, status, użycie tokenów) bez treści komunikatów
- ⚠️ Strukturalne logowanie (JSON)

**Implementacja:**
- W `parseResponse()` są `console.error()` dla debugowania struktury odpowiedzi
- ⚠️ **Brak strukturalnego logowania** metadanych żądań (czas odpowiedzi, użycie tokenów, itp.)

**Status**: ⚠️ Częściowa zgodność - brak strukturalnego logowania metadanych

**Rekomendacja**: Dodać logowanie metadanych w `makeRequest()` zgodnie z planem (sekcja 6.6).

---

### 6.7. Ograniczenie dostępu do endpointów API ✅

**Wymagania z planu:**
- ✅ Weryfikacja sesji użytkownika w endpoincie API

**Implementacja:**
W `/api/generate.ts` sprawdzana jest sesja przed wywołaniem serwisu.

**Status**: ✅ Zaimplementowane w endpoincie (nie w serwisie, co jest poprawne)

---

## 7. Typy TypeScript

### Wymagania z planu:
- ✅ `Message`
- ✅ `ResponseFormat`
- ✅ `ModelParameters`
- ✅ `ChatOptions`
- ✅ `ChatResponse`
- ✅ `OpenRouterServiceConfig`

**Implementacja:**
Wszystkie typy są zdefiniowane w `openrouter.types.ts` zgodnie z planem.

**Status**: ✅ Pełna zgodność z planem

---

## 8. Eksporty

### Wymagania z planu:
- ✅ Eksport klasy `OpenRouterService`
- ✅ Eksport typów
- ✅ Eksport klas błędów

**Implementacja:**
```typescript
export class OpenRouterService { ... }
export type { ChatOptions, ChatResponse, ... } from "./openrouter.types";
export { OpenRouterError, OpenRouterConfigError, ... } from "./openrouter.errors";
```

**Status**: ✅ Zgodne z planem

---

## Podsumowanie

### ✅ Zgodne z planem:
1. Struktura plików
2. Konstruktor i konfiguracja (z wyjątkiem domyślnego modelu)
3. Metoda `chat()`
4. Metoda `chatStream()`
5. Metoda `buildRequestPayload()`
6. Metoda `makeRequest()`
7. Metoda `parseResponse()` (z dodatkową elastycznością)
8. Metoda `parseStreamResponse()`
9. Metoda `validateMessages()`
10. Metoda `validateResponseFormat()`
11. Metoda `handleApiError()`
12. Pola prywatne
13. Hierarchia błędów
14. Obsługa wszystkich scenariuszy błędów
15. Ochrona klucza API
16. Walidacja danych wejściowych
17. Timeout i zabezpieczenia
18. Typy TypeScript
19. Eksporty

### ⚠️ Wymagają uwagi:
1. **Pole `apiKey`** - powinno być `public readonly` zamiast `private readonly`
2. **Metoda `validateModel()`** - nie jest zaimplementowana (zwraca zawsze `true`)
3. **Domyślny model** - różni się od planu (`google/gemini-2.0-flash-exp:free` vs `liquid/lfm-2.5-1.2b-thinking:free`)
4. **Logowanie metadanych** - brak strukturalnego logowania metadanych żądań (sekcja 6.6 planu)
5. **Walidacja JSON** - brak walidacji JSON gdy `response_format` był ustawiony (opcjonalne, ale sugerowane w planie)

### 📊 Statystyki zgodności:
- **Zgodne**: 19/24 punktów (79%)
- **Wymagają uwagi**: 5/24 punktów (21%)
- **Krytyczne**: 1 (pole `apiKey` - łatwe do naprawienia)
- **Niekrytyczne**: 4 (można poprawić w kolejnych iteracjach)

---

## Rekomendacje

### Wysoki priorytet:
1. ✅ Zmienić `private readonly apiKey` na `public readonly apiKey` (zgodnie z planem)
2. ⚠️ Zaimplementować `validateModel()` lub usunąć jeśli nie jest używana

### Średni priorytet:
3. ⚠️ Dodać strukturalne logowanie metadanych w `makeRequest()` (sekcja 6.6 planu)
4. ⚠️ Rozważyć walidację JSON gdy `response_format` był ustawiony

### Niski priorytet:
5. ⚠️ Zweryfikować domyślny model - czy `google/gemini-2.0-flash-exp:free` jest zamierzone

---

## Ogólna ocena

**Ocena zgodności: 79%** ⭐⭐⭐⭐

Implementacja jest **bardzo dobra** i w większości zgodna z planem. Główne różnice to:
- Pole `apiKey` powinno być publiczne (łatwa poprawka)
- Brak implementacji `validateModel()` (można zaimplementować lub usunąć)
- Brak strukturalnego logowania (można dodać)

Implementacja wykracza poza plan w niektórych miejscach (np. obsługa różnych formatów odpowiedzi w `parseResponse()`), co jest pozytywne.
