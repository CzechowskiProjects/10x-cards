import { useState, useEffect } from "react";
import type { AuthError } from "@supabase/supabase-js";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * Props for LoginForm component
 */
interface LoginFormProps {
  /** Optional URL to return to after successful login */
  returnUrl?: string;
}

/**
 * LoginForm Component
 *
 * Interactive React component that handles email/password login flow.
 * Uses Supabase Auth SDK to authenticate users.
 *
 * Features:
 * - Email and password login
 * - Error handling and display
 * - Loading states
 * - Resend confirmation email option
 * - returnUrl support via localStorage
 *
 * @component
 * @example
 * ```tsx
 * <LoginForm returnUrl="/dashboard" />
 * ```
 */
export default function LoginForm({ returnUrl }: LoginFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isResendingEmail, setIsResendingEmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showResendEmail, setShowResendEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationErrors, setValidationErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  // Initialize Supabase client - hook must be called unconditionally
  const supabaseClient = useSupabaseClient();

  // Set error state if client initialization failed
  useEffect(() => {
    if (!supabaseClient) {
      setError("Błąd konfiguracji. Skontaktuj się z administratorem.");
    }
  }, [supabaseClient]);

  /**
   * Validates email format
   */
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  /**
   * Validates form fields client-side
   */
  const validateForm = (): boolean => {
    const errors: {
      email?: string;
      password?: string;
    } = {};

    // Validate email
    if (!email) {
      errors.email = "Podaj adres email";
    } else if (!validateEmail(email)) {
      errors.email = "Podaj prawidłowy adres email";
    }

    // Validate password
    if (!password) {
      errors.password = "Podaj hasło";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Maps Supabase Auth errors to user-friendly messages
   */
  const mapAuthError = (error: AuthError | Error): string => {
    const errorMessage = error.message || "";

    if (errorMessage.includes("Invalid login credentials")) {
      return "Nieprawidłowy email lub hasło";
    }
    if (errorMessage.includes("Email not confirmed") || errorMessage.includes("email_not_confirmed")) {
      return "Potwierdź swój adres email. Sprawdź skrzynkę pocztową i kliknij w link potwierdzający.";
    }
    if (errorMessage.includes("Too many requests") || errorMessage.includes("rate_limit")) {
      return "Zbyt wiele prób logowania. Spróbuj ponownie za chwilę.";
    }
    if (errorMessage.includes("User not found")) {
      return "Użytkownik o tym adresie email nie istnieje. Zarejestruj się.";
    }
    if (errorMessage.includes("network") || errorMessage.includes("NetworkError")) {
      return "Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie.";
    }
    if (errorMessage.includes("Missing Supabase")) {
      return "Błąd konfiguracji. Skontaktuj się z administratorem.";
    }

    return errorMessage || "Błąd logowania. Spróbuj ponownie później.";
  };

  /**
   * Handles email/password login
   */
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setShowResendEmail(false);

    // Client-side validation
    if (!validateForm()) {
      return;
    }

    if (!supabaseClient) {
      setError("Błąd konfiguracji. Skontaktuj się z administratorem.");
      return;
    }

    setIsLoading(true);

    try {
      // Save returnUrl to localStorage if provided
      if (returnUrl) {
        try {
          localStorage.setItem("auth_return_url", returnUrl);
        } catch (storageError) {
          // localStorage might not be available (e.g., in private browsing)
          if (import.meta.env.DEV) {
            console.warn("Failed to save returnUrl to localStorage:", storageError);
          }
        }
      }

      const { data, error: authError } = await supabaseClient.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        const errorMessage = mapAuthError(authError);
        setError(errorMessage);

        // Show resend email option if email not confirmed
        if (
          authError.message?.includes("Email not confirmed") ||
          authError.message?.includes("email_not_confirmed")
        ) {
          setShowResendEmail(true);
        }

        return;
      }

      // Check if email is confirmed
      if (data.user && !data.user.email_confirmed_at) {
        setError("Potwierdź swój adres email. Sprawdź skrzynkę pocztową i kliknij w link potwierdzający.");
        setShowResendEmail(true);
        return;
      }

      // Verify session was created
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData.session) {
        setError("Błąd tworzenia sesji. Spróbuj ponownie.");
        return;
      }

      // Sync session to server-side cookies so middleware can read it
      try {
        const syncResponse = await fetch("/api/sync-session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            access_token: sessionData.session.access_token,
            refresh_token: sessionData.session.refresh_token,
          }),
        });

        if (!syncResponse.ok) {
          if (import.meta.env.DEV) {
            console.warn("Failed to sync session to cookies, but continuing anyway");
          }
        }
      } catch (syncError) {
        if (import.meta.env.DEV) {
          console.warn("Error syncing session to cookies:", syncError);
        }
        // Continue anyway - user might still be able to access dashboard
      }

      // Successful login - use window.location.href to trigger full page reload
      // This ensures middleware can read the session from cookies on the next request
      const redirectUrl = returnUrl || "/dashboard";
      window.location.href = redirectUrl;
    } catch (err) {
      const errorMessage = err instanceof Error ? mapAuthError(err) : "Błąd logowania. Spróbuj ponownie później.";
      setError(errorMessage);

      if (import.meta.env.DEV) {
        console.error("Login error:", err);
      }
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handles resending confirmation email
   */
  const handleResendConfirmationEmail = async () => {
    if (!supabaseClient || !email) {
      setError("Podaj adres email, aby wysłać ponownie email potwierdzający.");
      return;
    }

    setIsResendingEmail(true);
    setError(null);

    try {
      const { error: resendError } = await supabaseClient.auth.resend({
        type: "signup",
        email: email,
      });

      if (resendError) {
        const errorMessage = mapAuthError(resendError);
        setError(errorMessage);
        return;
      }

      // Show success message
      setError(null);
      setShowResendEmail(false);
      // Use a better notification method - could use toast from sonner
      alert("Email został wysłany. Sprawdź skrzynkę pocztową.");
    } catch (err) {
      const errorMessage = err instanceof Error ? mapAuthError(err) : "Błąd wysyłania emaila. Spróbuj ponownie później.";
      setError(errorMessage);

      if (import.meta.env.DEV) {
        console.error("Resend email error:", err);
      }
    } finally {
      setIsResendingEmail(false);
    }
  };

  /**
   * Handles input changes
   */
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === "email") {
      setEmail(value);
    } else if (name === "password") {
      setPassword(value);
    }

    // Clear validation error for this field when user starts typing
    if (validationErrors[name as keyof typeof validationErrors]) {
      setValidationErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name as keyof typeof validationErrors];
        return newErrors;
      });
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Zaloguj się</h1>
        <p className="text-gray-600 dark:text-gray-400">Zaloguj się, aby kontynuować planowanie ogrodu</p>
      </div>

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Błąd logowania</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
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
            aria-invalid={!!validationErrors.email}
            aria-describedby={validationErrors.email ? "email-error" : undefined}
            required
          />
          {validationErrors.email && (
            <p id="email-error" className="text-sm text-destructive" role="alert">
              {validationErrors.email}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Hasło</Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="Wprowadź hasło"
            value={password}
            onChange={handleChange}
            disabled={isLoading || !supabaseClient}
            aria-invalid={!!validationErrors.password}
            aria-describedby={validationErrors.password ? "password-error" : undefined}
            required
          />
          {validationErrors.password && (
            <p id="password-error" className="text-sm text-destructive" role="alert">
              {validationErrors.password}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between">
          <a
            href="/forgot-password"
            className="text-sm text-green-600 dark:text-green-400 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 transition-colors"
            aria-label="Zapomniałeś hasła?"
          >
            Zapomniałeś hasła?
          </a>
        </div>

        {showResendEmail && (
          <div className="space-y-2">
            <Button
              type="button"
              onClick={handleResendConfirmationEmail}
              disabled={isResendingEmail || !supabaseClient}
              variant="outline"
              className="w-full"
              aria-label="Wyślij ponownie email potwierdzający"
            >
              {isResendingEmail ? (
                <>
                  <span className="animate-spin mr-2">⏳</span>
                  Wysyłanie...
                </>
              ) : (
                "Wyślij ponownie email potwierdzający"
              )}
            </Button>
          </div>
        )}

        <Button
          type="submit"
          onClick={(e) => {
            // Prevent double submission
            e.currentTarget.form?.requestSubmit();
          }}
          disabled={isLoading || !supabaseClient}
          className="w-full"
          size="lg"
          aria-label="Zaloguj się"
        >
          {isLoading ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Logowanie...
            </>
          ) : (
            "Zaloguj się"
          )}
        </Button>
      </form>

      <div className="text-center space-y-2">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Nie masz konta?{" "}
          <a
            href="/register"
            className="text-green-600 dark:text-green-400 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 transition-colors"
            aria-label="Przejdź do rejestracji"
          >
            Zarejestruj się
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
