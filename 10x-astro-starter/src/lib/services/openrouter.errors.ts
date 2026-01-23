/**
 * Custom error classes for OpenRouter service
 */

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

export class OpenRouterValidationError extends OpenRouterError {
  constructor(message: string) {
    super(message, "OPENROUTER_VALIDATION_ERROR");
  }
}

export class OpenRouterAuthError extends OpenRouterError {
  constructor(message = "Invalid or expired API key") {
    super(message, "OPENROUTER_AUTH_ERROR", 401);
  }
}

export class OpenRouterQuotaError extends OpenRouterError {
  constructor(message = "Quota exceeded. Please check your OpenRouter account balance.") {
    super(message, "OPENROUTER_QUOTA_ERROR", 402);
  }
}

export class OpenRouterRateLimitError extends OpenRouterError {
  public retryAfter?: number;

  constructor(message: string) {
    super(message, "OPENROUTER_RATE_LIMIT_ERROR", 429);
  }
}

export class OpenRouterNetworkError extends OpenRouterError {
  constructor(message: string) {
    super(message, "OPENROUTER_NETWORK_ERROR");
  }
}

export class OpenRouterTimeoutError extends OpenRouterError {
  constructor(message: string) {
    super(message, "OPENROUTER_TIMEOUT_ERROR");
  }
}

export class OpenRouterServerError extends OpenRouterError {
  constructor(message: string, statusCode: number, details?: unknown) {
    super(message, "OPENROUTER_SERVER_ERROR", statusCode, details);
  }
}
