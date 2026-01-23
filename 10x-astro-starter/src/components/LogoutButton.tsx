import { useState } from "react";
import { LogOut } from "lucide-react";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/**
 * LogoutButton Component
 *
 * React island component that handles user logout.
 * Calls Supabase signOut and redirects to login page.
 *
 * Features:
 * - Logout button with icon
 * - Loading state during logout
 * - Error handling
 * - Redirect to login after logout
 *
 * @component
 * @example
 * ```tsx
 * <LogoutButton />
 * ```
 */
export default function LogoutButton() {
  const [isLoading, setIsLoading] = useState(false);
  const supabase = useSupabaseClient();

  /**
   * Handles user logout
   */
  const handleLogout = async () => {
    if (!supabase) {
      toast.error("Błąd konfiguracji. Skontaktuj się z administratorem.");
      return;
    }

    setIsLoading(true);

    try {
      // First, sign out on client side to clear localStorage
      const { error } = await supabase.auth.signOut({ scope: "global" });

      if (error) {
        throw error;
      }

      // Clear localStorage items related to auth
      try {
        const keys = Object.keys(localStorage);
        keys.forEach((key) => {
          if (key.includes("supabase") || key.includes("auth")) {
            localStorage.removeItem(key);
          }
        });
      } catch (storageError) {
        // Ignore localStorage errors
        if (import.meta.env.DEV) {
          console.warn("Failed to clear localStorage:", storageError);
        }
      }

      // Call server-side logout endpoint to clear cookies
      // This ensures cookies are properly cleared on the server
      window.location.href = "/api/logout";
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Błąd wylogowania. Spróbuj ponownie.";
      toast.error(errorMessage);

      if (import.meta.env.DEV) {
        console.error("Logout error:", err);
      }

      setIsLoading(false);
    }
  };

  return (
    <Button
      onClick={handleLogout}
      disabled={isLoading || !supabase}
      variant="outline"
      size="sm"
      className="gap-2"
      aria-label="Wyloguj się"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {isLoading ? "Wylogowywanie..." : "Wyloguj się"}
    </Button>
  );
}
