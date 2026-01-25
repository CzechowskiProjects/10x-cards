import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

/**
 * Props for RegisterForm component
 */
interface RegisterFormProps {
  /** Optional URL to return to after successful registration */
  returnUrl?: string;
}

/**
 * RegisterForm Component
 *
 * Interactive React component that handles user registration.
 * Uses client-side validation for email and password fields.
 *
 * Features:
 * - Email, password, and confirm password fields
 * - Client-side validation
 * - Error handling and display
 * - Loading states
 * - Success message after registration
 *
 * @component
 * @example
 * ```tsx
 * <RegisterForm returnUrl="/dashboard" />
 * ```
 */
export default function RegisterForm({ returnUrl }: RegisterFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [validationErrors, setValidationErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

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
      confirmPassword?: string;
    } = {};

    // Validate email
    if (!formData.email) {
      errors.email = "Podaj adres email";
    } else if (!validateEmail(formData.email)) {
      errors.email = "Podaj prawidłowy adres email";
    }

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
   * Handles form submission via POST /api/auth/register (Supabase SSR, emailRedirectTo /api/auth/callback).
   */
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        }),
        credentials: "include",
      });

      const data = (await res.json()) as {
        success?: boolean;
        error?: string;
        session?: unknown;
      };

      if (!data.success) {
        let msg = data.error || "Błąd rejestracji. Spróbuj ponownie później.";
        if (msg.includes("User already registered")) msg = "Użytkownik o tym adresie email już istnieje. Zaloguj się.";
        else if (msg.includes("Invalid email")) msg = "Podaj prawidłowy adres email";
        else if (msg.includes("Password should be at least")) msg = "Hasło musi mieć minimum 8 znaków";
        else if (msg.includes("rate limit") || msg.includes("rate_limit"))
          msg = "Limit wysyłanych emaili został przekroczony (Supabase: ok. 2/godz.). Spróbuj za ok. 1 godzinę.";
        setError(msg);
        return;
      }

      if (data.session) {
        window.location.href = returnUrl || "/dashboard";
        return;
      }

      setSuccess(true);
      setFormData({ email: "", password: "", confirmPassword: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Błąd rejestracji. Spróbuj ponownie później.");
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
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Zarejestruj się</h1>
        <p className="text-gray-600 dark:text-gray-400">Utwórz konto, aby rozpocząć planowanie ogrodu</p>
      </div>

      {error && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>Błąd rejestracji</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert role="alert">
          <AlertTitle>Sukces</AlertTitle>
          <AlertDescription>
            Rejestracja zakończona pomyślnie. Sprawdź skrzynkę pocztową i kliknij w link potwierdzający email.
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
            value={formData.email}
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
            placeholder="Minimum 8 znaków"
            value={formData.password}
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

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Potwierdź hasło</Label>
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            placeholder="Powtórz hasło"
            value={formData.confirmPassword}
            onChange={handleChange}
            disabled={isLoading}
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

        <Button type="submit" disabled={isLoading} className="w-full" size="lg" aria-label="Zarejestruj się">
          {isLoading ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Rejestrowanie...
            </>
          ) : (
            "Zarejestruj się"
          )}
        </Button>
      </form>

      <div className="text-center space-y-2">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Masz już konto?{" "}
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
