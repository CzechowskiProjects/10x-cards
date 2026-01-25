import { useState } from "react";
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

  const supabaseClient = useSupabaseClient();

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
   * Handles email/password login via POST /api/auth/login (Supabase SSR, ciasteczka).
   */
  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setShowResendEmail(false);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      if (returnUrl) {
        try {
          localStorage.setItem("auth_return_url", returnUrl);
        } catch {
          /* ignore */
        }
      }

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      const data = (await res.json()) as { success?: boolean; error?: string };

      if (data.success) {
        window.location.href = returnUrl || "/dashboard";
        return;
      }

      const errMsg = data.error || "Błąd logowania";
      setError(mapAuthError({ message: errMsg } as AuthError));

      if (errMsg.includes("Email not confirmed") || errMsg.includes("email_not_confirmed")) {
        setShowResendEmail(true);
      }
    } catch (err) {
      setError(err instanceof Error ? mapAuthError(err) : "Błąd logowania. Spróbuj ponownie później.");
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
      const errorMessage =
        err instanceof Error ? mapAuthError(err) : "Błąd wysyłania emaila. Spróbuj ponownie później.";
      setError(errorMessage);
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
      setValidationErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== name)));
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Zaloguj się</h1>
        <p className="text-gray-600 dark:text-gray-400">Zaloguj się, aby przejść do dashboardu</p>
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
            disabled={isLoading}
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
            disabled={isLoading}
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
          disabled={isLoading}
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
