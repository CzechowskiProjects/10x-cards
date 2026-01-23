import { useState, useEffect } from "react";
import type { AuthError } from "@supabase/supabase-js";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Button } from "@/components/ui/button";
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
 * Interactive React component that handles Google OAuth login flow.
 * Uses Supabase Auth SDK to initiate OAuth authentication.
 *
 * Features:
 * - Google OAuth login button
 * - Error handling and display
 * - Loading states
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
  const [error, setError] = useState<string | null>(null);

  // Initialize Supabase client - hook must be called unconditionally
  const supabaseClient = useSupabaseClient();

  // Set error state if client initialization failed
  useEffect(() => {
    if (!supabaseClient) {
      setError("Błąd konfiguracji. Skontaktuj się z administratorem.");
    }
  }, [supabaseClient]);

  /**
   * Handles dev mode login bypass
   */
  const handleDevLogin = () => {
    const url = returnUrl || "/dashboard";
    window.location.href = `/auth/dev-login?returnUrl=${encodeURIComponent(url)}`;
  };

  /**
   * Handles Google OAuth login
   */
  const handleGoogleLogin = async () => {
    if (!supabaseClient) {
      setError("Błąd konfiguracji. Skontaktuj się z administratorem.");
      return;
    }

    setIsLoading(true);
    setError(null);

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

      // Initiate OAuth flow
      const { data, error: authError } = await supabaseClient.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (authError) {
        throw authError;
      }

      // If data.url exists, the redirect should happen automatically
      // If not, there might be an issue
      if (!data?.url) {
        throw new Error("Błąd logowania. Spróbuj ponownie później.");
      }
    } catch (err) {
      setIsLoading(false);

      let errorMessage = "Błąd logowania. Spróbuj ponownie później.";

      if (err instanceof Error) {
        // Handle different error types
        if (err.message.includes("network") || err.message.includes("NetworkError")) {
          errorMessage = "Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie.";
        } else if (err.message.includes("Missing Supabase")) {
          errorMessage = "Błąd konfiguracji. Skontaktuj się z administratorem.";
        } else {
          errorMessage = err.message;
        }
      } else if (typeof err === "object" && err !== null && "message" in err) {
        const authError = err as AuthError;
        if (authError.message) {
          errorMessage = authError.message;
        }
      }

      setError(errorMessage);

      if (import.meta.env.DEV) {
        console.error("OAuth login error:", err);
      }
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Zaloguj się</h1>
        <p className="text-gray-600 dark:text-gray-400">Zaloguj się przez Google, aby rozpocząć planowanie ogrodu</p>
      </div>

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Błąd logowania</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGoogleLogin();
        }}
        className="space-y-4"
      >
        <Button
          type="submit"
          onClick={handleGoogleLogin}
          disabled={isLoading || !supabaseClient}
          className="w-full"
          size="lg"
          aria-label="Zaloguj się przez Google"
        >
          {isLoading ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Logowanie...
            </>
          ) : (
            <>
              <svg
                className="w-5 h-5 mr-2"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              Zaloguj przez Google
            </>
          )}
        </Button>
      </form>

      <p className="text-sm text-center text-gray-500 dark:text-gray-400">
        Po kliknięciu zostaniesz przekierowany do Google w celu autoryzacji
      </p>

      {/* Dev mode bypass - only shown in development */}
      {(import.meta.env.DEV || import.meta.env.DEV_MODE === "true") && (
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <Button
            type="button"
            onClick={handleDevLogin}
            variant="outline"
            className="w-full"
            aria-label="Pomiń logowanie (tryb deweloperski)"
          >
            🚀 Pomiń logowanie (Dev Mode)
          </Button>
          <p className="text-xs text-center text-gray-400 dark:text-gray-500 mt-2">
            Tylko w trybie deweloperskim
          </p>
        </div>
      )}
    </div>
  );
}
