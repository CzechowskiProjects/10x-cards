import { useState, useEffect } from "react";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * Props for ForgotPasswordForm component
 */
interface ForgotPasswordFormProps {
  /** Initial error message from query params */
  initialError?: string;
  /** Error code from query params */
  errorCode?: string;
  /** Error description from query params */
  errorDescription?: string;
}

/**
 * Maps error codes to user-friendly messages
 */
const mapErrorToMessage = (error: string, errorCode?: string, errorDescription?: string): string => {
  switch (error) {
    case "otp_expired":
    case "expired":
      return "Link resetu hasła wygasł. Poproś o nowy link resetu hasła.";
    case "token_used":
    case "already_used":
      return "Link resetu hasła został już użyty. Poproś o nowy link resetu hasła.";
    case "invalid_token":
    case "access_denied":
      return "Link resetu hasła jest nieprawidłowy. Poproś o nowy link resetu hasła.";
    case "missing_token":
      return "Brak tokenu resetu hasła. Użyj linku z emaila.";
    case "invalid_type":
      return "Nieprawidłowy typ tokenu. Użyj linku z emaila resetu hasła.";
    case "verification_failed":
      return "Błąd weryfikacji tokenu. Spróbuj ponownie później.";
    default:
      if (errorDescription) {
        return decodeURIComponent(errorDescription.replace(/\+/g, " "));
      }
      return "Wystąpił błąd. Spróbuj ponownie później.";
  }
};

/**
 * ForgotPasswordForm Component
 *
 * Interactive React component that handles password recovery request.
 * Allows users to request a password reset email.
 *
 * Features:
 * - Email input field
 * - Client-side validation
 * - Error handling and display
 * - Loading states
 * - Success message after sending email
 * - Handles errors from query params and hash fragment
 *
 * @component
 * @example
 * ```tsx
 * <ForgotPasswordForm />
 * ```
 */
export default function ForgotPasswordForm({
  initialError,
  errorCode,
  errorDescription,
}: ForgotPasswordFormProps = {}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [email, setEmail] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  // Initialize Supabase client - hook must be called unconditionally
  const supabaseClient = useSupabaseClient();

  // Set error state if client initialization failed
  useEffect(() => {
    if (!supabaseClient) {
      setError("Błąd konfiguracji. Skontaktuj się z administratorem.");
    }
  }, [supabaseClient]);

  // Handle initial error from query params or hash fragment
  useEffect(() => {
    if (initialError) {
      const errorMessage = mapErrorToMessage(initialError, errorCode, errorDescription);
      setError(errorMessage);
    } else {
      // Check hash fragment for errors (Supabase sometimes redirects with hash)
      const hash = window.location.hash.substring(1);
      if (hash) {
        const hashParams = new URLSearchParams(hash);
        const hashError = hashParams.get("error");
        const hashErrorCode = hashParams.get("error_code");
        const hashErrorDescription = hashParams.get("error_description");

        if (hashError) {
          const errorMessage = mapErrorToMessage(
            hashError,
            hashErrorCode || undefined,
            hashErrorDescription || undefined
          );
          setError(errorMessage);
          // Clean up hash fragment from URL
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
        }
      }
    }
  }, [initialError, errorCode, errorDescription]);

  /**
   * Validates email format
   */
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  /**
   * Handles form submission
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setValidationError(null);

    // Validate email
    if (!email) {
      setValidationError("Podaj adres email");
      return;
    }

    if (!validateEmail(email)) {
      setValidationError("Podaj prawidłowy adres email");
      return;
    }

    if (!supabaseClient) {
      setError("Błąd konfiguracji. Skontaktuj się z administratorem.");
      return;
    }

    setIsLoading(true);

    try {
      const baseUrl = import.meta.env.PUBLIC_SITE_URL || window.location.origin;
      const { error: resetError } = await supabaseClient.auth.resetPasswordForEmail(email, {
        redirectTo: `${baseUrl}/auth/reset-password`,
      });

      if (resetError) {
        let errorMessage = "Błąd wysyłania emaila. Spróbuj ponownie później.";

        if (resetError.message?.includes("rate limit") || resetError.message?.includes("rate_limit")) {
          errorMessage = "Limit wysyłanych emaili został przekroczony (ok. 2/godz.). Spróbuj za ok. 1 godzinę.";
        } else if (resetError.message) {
          errorMessage = resetError.message;
        }

        setError(errorMessage);
        return;
      }

      // Show success message
      setSuccess(true);
      setEmail("");
    } catch (err) {
      let errorMessage = "Błąd wysyłania emaila. Spróbuj ponownie później.";

      if (err instanceof Error) {
        errorMessage = err.message;
      }

      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handles input changes
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    // Clear validation error when user starts typing
    if (validationError) {
      setValidationError(null);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Odzyskaj hasło</h1>
        <p className="text-gray-600 dark:text-gray-400">Podaj adres email, a wyślemy Ci link do resetu hasła</p>
      </div>

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Błąd</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert role="alert">
          <AlertTitle>Sukces</AlertTitle>
          <AlertDescription>
            Jeśli konto z tym adresem email istnieje, otrzymasz wiadomość z linkiem do resetu hasła. Sprawdź skrzynkę
            pocztową.
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="twoj@email.com"
            value={email}
            onChange={handleChange}
            disabled={isLoading || !supabaseClient}
            aria-invalid={!!validationError}
            aria-describedby={validationError ? "email-error" : undefined}
            required
          />
          {validationError && (
            <p id="email-error" className="text-sm text-destructive" role="alert">
              {validationError}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isLoading || !supabaseClient}
          className="w-full"
          size="lg"
          aria-label="Wyślij link resetu hasła"
        >
          {isLoading ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Wysyłanie...
            </>
          ) : (
            "Wyślij link resetu hasła"
          )}
        </Button>
      </form>

      <div className="text-center space-y-2">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Pamiętasz hasło?{" "}
          <a
            href="/login"
            className="text-green-600 dark:text-green-400 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 transition-colors"
            aria-label="Przejdź do logowania"
          >
            Zaloguj się
          </a>
        </p>
        <a
          href="/"
          className="text-sm text-gray-500 dark:text-gray-500 hover:text-gray-900 dark:hover:text-gray-100 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 transition-colors"
          aria-label="Powrót do strony głównej"
        >
          ← Powrót do strony głównej
        </a>
      </div>
    </div>
  );
}
