import { useState, useEffect } from "react";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * Props for ResetPasswordForm component
 */
interface ResetPasswordFormProps {
  /** Token from URL query params */
  token?: string;
  /** Type from URL query params */
  type?: string;
}

/**
 * ResetPasswordForm Component
 *
 * Interactive React component that handles password reset.
 * Allows users to set a new password after clicking the reset link from email.
 *
 * Features:
 * - New password and confirm password fields
 * - Client-side validation
 * - Error handling and display
 * - Loading states
 * - Token validation from URL
 *
 * @component
 * @example
 * ```tsx
 * <ResetPasswordForm token="xxx" type="recovery" />
 * ```
 */
export default function ResetPasswordForm({ token: tokenProp, type: typeProp }: ResetPasswordFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [token, setToken] = useState<string | undefined>(tokenProp);
  const [type, setType] = useState<string | undefined>(typeProp);
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [validationErrors, setValidationErrors] = useState<{
    password?: string;
    confirmPassword?: string;
  }>({});

  // Initialize Supabase client - hook must be called unconditionally
  const supabaseClient = useSupabaseClient();

  // Set error state if client initialization failed
  useEffect(() => {
    if (!supabaseClient) {
      setError("Błąd konfiguracji. Skontaktuj się z administratorem.");
    }
  }, [supabaseClient]);

  // Check hash fragment first (Supabase redirects with hash), then session, then query params
  useEffect(() => {
    const checkHashSessionOrToken = async () => {
      if (!supabaseClient) return;

      // First, check hash fragment (Supabase redirects here with access_token or errors)
      const hash = window.location.hash.substring(1); // Remove #
      if (hash) {
        const hashParams = new URLSearchParams(hash);

        // Check for errors first
        const hashError = hashParams.get("error");
        if (hashError) {
          let errorMessage = "Link wygasł lub jest nieprawidłowy. Poproś o nowy link resetu hasła.";
          if (hashError === "access_denied" || hashParams.get("error_code") === "otp_expired") {
            errorMessage = "Link wygasł. Poproś o nowy link resetu hasła.";
          }
          setError(errorMessage);
          // Clean up hash fragment from URL
          window.history.replaceState(null, "", window.location.pathname + window.location.search);
          return;
        }

        // Check if we have access_token in hash (Supabase already verified the token)
        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token");
        const hashType = hashParams.get("type");

        if (accessToken && refreshToken && hashType === "recovery") {
          // Supabase verified the token - set session and sync to server (sb-session-id)
          const { error: sessionError } = await supabaseClient.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });

          if (!sessionError) {
            try {
              await fetch("/api/sync-session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ access_token: accessToken, refresh_token: refreshToken }),
                credentials: "include",
              });
            } catch {
              // ignore – sesja w localStorage wystarczy do updateUser
            }
            setToken("session");
            setType("recovery");
            // Clean up hash fragment from URL
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
            return;
          }
        }
      }

      // Second, check if user has a session (token was verified by Supabase earlier)
      const {
        data: { session },
      } = await supabaseClient.auth.getSession();

      if (session) {
        // User has a session - token was already verified, we can proceed without token
        setToken("session");
        setType("recovery");
        return;
      }

      // Third, try to extract token and type from props or query params
      let finalToken = tokenProp;
      let finalType = typeProp;

      // If token/type not provided as props, try to extract from URL query params
      if (!finalToken || !finalType) {
        const urlParams = new URLSearchParams(window.location.search);
        finalToken = finalToken || urlParams.get("token") || "";
        finalType = finalType || urlParams.get("type") || "";
      }

      // Update state with extracted values
      if (finalToken) setToken(finalToken);
      if (finalType) setType(finalType);

      // Validate token and type
      if (!finalToken || !finalType) {
        setError("Brak tokenu resetu hasła. Użyj linku z emaila.");
      } else if (finalType !== "recovery") {
        setError("Nieprawidłowy typ tokenu. Użyj linku z emaila resetu hasła.");
      }
    };

    checkHashSessionOrToken();
  }, [tokenProp, typeProp, supabaseClient]);

  /**
   * Validates form fields client-side
   */
  const validateForm = (): boolean => {
    const errors: {
      password?: string;
      confirmPassword?: string;
    } = {};

    // Validate password
    if (!formData.password) {
      errors.password = "Podaj hasło";
    } else if (formData.password.length < 8) {
      errors.password = "Hasło musi mieć minimum 8 znaków";
    }

    // Validate confirm password
    if (!formData.confirmPassword) {
      errors.confirmPassword = "Potwierdź hasło";
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Hasła nie są identyczne";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Handles form submission
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Get current token and type from state
    const currentToken = token;
    const currentType = type;

    // Validate token and type
    if (!currentToken || !currentType || currentType !== "recovery") {
      setError("Brak lub nieprawidłowy token resetu hasła. Użyj linku z emaila.");
      return;
    }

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
      // If token is "session", it means we already have a verified session (Supabase verified the token)
      // In this case, we can skip token verification and directly update the password
      if (currentToken !== "session") {
        // Step 1: Verify the token
        const { error: verifyError } = await supabaseClient.auth.verifyOtp({
          token_hash: currentToken,
          type: "recovery",
        });

        if (verifyError) {
          let errorMessage = "Link wygasł lub jest nieprawidłowy. Poproś o nowy link resetu hasła.";

          if (verifyError.message?.includes("expired")) {
            errorMessage = "Link wygasł. Poproś o nowy link resetu hasła.";
          } else if (verifyError.message?.includes("already been used")) {
            errorMessage = "Link został już użyty. Poproś o nowy link resetu hasła.";
          } else if (verifyError.message) {
            errorMessage = verifyError.message;
          }

          setError(errorMessage);
          return;
        }
      }

      // Step 2: Update the password
      const { error: updateError } = await supabaseClient.auth.updateUser({
        password: formData.password,
      });

      if (updateError) {
        let errorMessage = "Błąd zmiany hasła. Spróbuj ponownie później.";

        if (updateError.message) {
          errorMessage = updateError.message;
        }

        setError(errorMessage);
        return;
      }

      // Show success message
      setSuccess(true);
      setFormData({ password: "", confirmPassword: "" });

      // Redirect to login after a short delay
      setTimeout(() => {
        window.location.href = "/login?message=password_reset";
      }, 2000);
    } catch (err) {
      let errorMessage = "Błąd resetu hasła. Spróbuj ponownie później.";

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
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear validation error for this field when user starts typing
    if (validationErrors[name as keyof typeof validationErrors]) {
      setValidationErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== name)));
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Ustaw nowe hasło</h1>
        <p className="text-gray-600 dark:text-gray-400">Wprowadź nowe hasło dla swojego konta</p>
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
            Hasło zostało zmienione pomyślnie. Przekierowujemy Cię do strony logowania...
          </AlertDescription>
        </Alert>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">Nowe hasło</Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="Minimum 8 znaków"
            value={formData.password}
            onChange={handleChange}
            disabled={isLoading || !supabaseClient || !token || type !== "recovery"}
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

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Potwierdź nowe hasło</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            placeholder="Powtórz hasło"
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={isLoading || !supabaseClient || !token || type !== "recovery"}
            aria-invalid={!!validationErrors.confirmPassword}
            aria-describedby={validationErrors.confirmPassword ? "confirm-password-error" : undefined}
            required
          />
          {validationErrors.confirmPassword && (
            <p id="confirm-password-error" className="text-sm text-destructive" role="alert">
              {validationErrors.confirmPassword}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={isLoading || !supabaseClient || !token || type !== "recovery" || success}
          className="w-full"
          size="lg"
          aria-label="Zmień hasło"
        >
          {isLoading ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Zmienianie hasła...
            </>
          ) : (
            "Zmień hasło"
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
