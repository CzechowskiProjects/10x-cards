/**
 * OpenRouter Service
 *
 * Service for interacting with OpenRouter API to generate LLM responses.
 * Supports system messages, user messages, structured JSON responses via response_format,
 * model selection, and model parameters configuration.
 */

import type { OpenRouterServiceConfig, ChatOptions, ChatResponse, Message, ResponseFormat } from "./openrouter.types";
import {
  OpenRouterError,
  OpenRouterConfigError,
  OpenRouterValidationError,
  OpenRouterAuthError,
  OpenRouterQuotaError,
  OpenRouterRateLimitError,
  OpenRouterNetworkError,
  OpenRouterTimeoutError,
  OpenRouterServerError,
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

  /**
   * Generates a chat completion using OpenRouter API
   *
   * @param options - Chat options including messages, model, response format, and parameters
   * @returns Promise resolving to chat response with content and metadata
   * @throws OpenRouterError and its subclasses for various error scenarios
   */
  async chat(options: ChatOptions): Promise<ChatResponse> {
    const payload = this.buildRequestPayload(options);
    const timeout = options.timeout ?? this.defaultTimeout;

    const response = await this.makeRequest(payload, timeout);
    return await this.parseResponse(response);
  }

  /**
   * Generates a streaming chat completion using OpenRouter API
   *
   * @param options - Chat options including messages, model, response format, and parameters
   * @returns AsyncIterable yielding content chunks as they arrive
   * @throws OpenRouterError and its subclasses for various error scenarios
   */
  async *chatStream(options: ChatOptions): AsyncIterable<string> {
    const payload = this.buildRequestPayload(options);
    const timeout = options.timeout ?? this.defaultTimeout;

    // Dla streamingu, dodaj stream: true do payloadu
    const streamPayload = { ...payload, stream: true };

    const response = await this.makeRequest(streamPayload, timeout);
    yield* this.parseStreamResponse(response);
  }

  /**
   * Validates if a model is available in OpenRouter (optional validation)
   *
   * @param model - Model name to validate
   * @returns Promise resolving to true if model is available, false otherwise
   */
  async validateModel(model: string): Promise<boolean> {
    // TODO: Implement model validation by calling OpenRouter models endpoint. Param model reserved for that.
    void model;
    return true;
  }

  /**
   * Builds request payload for OpenRouter API
   */
  private buildRequestPayload(options: ChatOptions): Record<string, unknown> {
    // Walidacja komunikatów
    this.validateMessages(options.messages);

    // Budowanie podstawowego payloadu
    const payload: Record<string, unknown> = {
      model: options.model || this.defaultModel,
      messages: options.messages,
    };

    // Dodanie response_format jeśli podano
    if (options.responseFormat) {
      this.validateResponseFormat(options.responseFormat);
      payload.response_format = {
        type: options.responseFormat.type,
        json_schema: options.responseFormat.json_schema,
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

  /**
   * Makes HTTP request to OpenRouter API with timeout and retry logic
   */
  private async makeRequest(payload: Record<string, unknown>, timeout: number): Promise<Response> {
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

  /**
   * Parses response from OpenRouter API into structured format
   */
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
      // eslint-disable-next-line no-console
      console.error("OpenRouter response structure:", JSON.stringify(data, null, 2));
      throw new OpenRouterError("Invalid response format: missing or empty choices array");
    }

    const choice = data.choices[0];

    // Try different possible locations for content
    let content: string | undefined;

    if (choice.message?.content) {
      content = choice.message.content;
    } else if (choice.message?.reasoning) {
      // Thinking models (like liquid/lfm-2.5-1.2b-thinking) return content in reasoning field
      content = choice.message.reasoning;
    } else if (choice.text) {
      // Some models return content directly in choice.text
      content = choice.text;
    } else if (typeof choice.content === "string") {
      // Some models return content directly in choice.content
      content = choice.content;
    } else if (choice.delta?.content) {
      // Streaming responses might have content in delta
      content = choice.delta.content;
    }

    if (!content) {
      // eslint-disable-next-line no-console
      console.error("OpenRouter response structure:", JSON.stringify(data, null, 2));
      // eslint-disable-next-line no-console
      console.error("Choice structure:", JSON.stringify(choice, null, 2));
      throw new OpenRouterError("Invalid response format: missing content in response");
    }

    return {
      content,
      model: data.model || "unknown",
      usage: data.usage,
      finish_reason: choice.finish_reason,
      rawResponse: data, // Dla debugowania
    };
  }

  /**
   * Parses streaming response from OpenRouter API
   */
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

  /**
   * Validates messages array before sending request
   */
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
        throw new OpenRouterValidationError(`Message content at index ${i} must be a non-empty string`);
      }

      if (message.content.length > MAX_MESSAGE_LENGTH) {
        throw new OpenRouterValidationError(
          `Message content at index ${i} too long: ${message.content.length} characters (max ${MAX_MESSAGE_LENGTH})`
        );
      }

      // Sprawdzenie, czy komunikaty systemowe są na początku
      if (i > 0 && message.role === "system" && messages[i - 1].role !== "system") {
        throw new OpenRouterValidationError("System messages must be at the beginning of the messages array");
      }
    }
  }

  /**
   * Validates response format, especially JSON Schema
   */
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

  /**
   * Handles API errors and maps them to appropriate error classes
   */
  private async handleApiError(response: Response): Promise<never> {
    let errorData: {
      error?: { message?: string; type?: string };
      message?: string;
    } = {};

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
      case 429: {
        let retryAfter: number | undefined;
        const header = response.headers.get("Retry-After");
        if (header) {
          const n = parseInt(header, 10);
          if (!Number.isNaN(n)) retryAfter = n;
        }
        if (retryAfter === undefined && errorData && typeof errorData === "object") {
          const d = errorData as Record<string, unknown>;
          const fromBody = d.retry_after ?? (d.error as Record<string, unknown> | undefined)?.retry_after;
          if (typeof fromBody === "number" && !Number.isNaN(fromBody)) retryAfter = fromBody;
        }
        const rateLimitError = new OpenRouterRateLimitError(`Rate limit exceeded: ${errorMessage}`);
        if (retryAfter != null) rateLimitError.retryAfter = retryAfter;
        throw rateLimitError;
      }
      default:
        if (statusCode >= 500 && statusCode < 600) {
          throw new OpenRouterServerError(`OpenRouter API server error: ${statusCode}`, statusCode, errorData);
        }
        throw new OpenRouterError(
          `OpenRouter API error: ${errorMessage}`,
          "OPENROUTER_API_ERROR",
          statusCode,
          errorData
        );
    }
  }
}

// Export types and errors for convenience
export type {
  ChatOptions,
  ChatResponse,
  Message,
  ResponseFormat,
  ModelParameters,
  OpenRouterServiceConfig,
} from "./openrouter.types";

export {
  OpenRouterError,
  OpenRouterConfigError,
  OpenRouterValidationError,
  OpenRouterAuthError,
  OpenRouterQuotaError,
  OpenRouterRateLimitError,
  OpenRouterNetworkError,
  OpenRouterTimeoutError,
  OpenRouterServerError,
} from "./openrouter.errors";
