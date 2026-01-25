import { useState, useEffect, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ErrorResponseDTO } from "@/types";
import { formatPlansCount } from "@/lib/utils/dashboard";

/**
 * Props for PlansSummary component
 */
interface PlansSummaryProps {
  /** User session from Supabase Auth */
  session: Session | null;
  /** Whether the component is enabled (default: false for MVP) */
  enabled?: boolean;
}

/**
 * PlansSummary Component
 *
 * React island component that displays optional summary of user's plans:
 * total count of saved plans and optionally list of recent 3 plans.
 *
 * Features:
 * - Fetches plan count from Supabase
 * - Displays formatted count with correct Polish grammar
 * - Link to view all plans
 * - Loading and error states
 * - Empty state message
 *
 * @component
 * @example
 * ```tsx
 * <PlansSummary session={session} enabled={true} />
 * ```
 */
export default function PlansSummary({ session, enabled = false }: PlansSummaryProps) {
  const [totalPlans, setTotalPlans] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);

  const supabase = useSupabaseClient();

  /**
   * Loads plan count from Supabase
   */
  const loadPlans = useCallback(async () => {
    if (!supabase || !session) {
      setError({
        error: "Brak sesji użytkownika",
        code: "NO_SESSION",
      });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      if (!session?.user?.id) throw new Error("User not authenticated");
      if (session.access_token && session.refresh_token) {
        await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });
      }
      const { count, error: plansError } = await supabase
        .from("plans")
        .select("*", { count: "exact", head: true })
        .eq("user_id", session.user.id);

      if (plansError) {
        throw plansError;
      }

      setTotalPlans(count || 0);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się załadować liczby planów";
      setError({
        error: errorMessage,
        code: "LOAD_ERROR",
        details: { originalError: err },
      });
      toast.error("Nie udało się załadować liczby planów");
    } finally {
      setIsLoading(false);
    }
  }, [session, supabase]);

  // Load plans on mount if enabled
  useEffect(() => {
    if (enabled) {
      loadPlans();
    } else {
      setIsLoading(false);
    }
  }, [enabled, loadPlans]);

  /**
   * Handles redirect to plans page
   */
  const handleViewAllPlans = () => {
    window.location.href = "/plans";
  };

  // Don't render if not enabled
  if (!enabled) {
    return null;
  }

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-12 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Error state - optionally hide component or show error
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Podsumowanie aranżacji</CardTitle>
          <CardDescription>Wystąpił błąd podczas ładowania</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 dark:text-gray-400">{error.error}</p>
          <Button onClick={loadPlans} variant="outline" className="mt-4">
            Spróbuj ponownie
          </Button>
        </CardContent>
      </Card>
    );
  }

  const hasPlans = totalPlans > 0;
  const formattedCount = formatPlansCount(totalPlans);

  // Success state
  return (
    <Card>
      <CardHeader>
        <CardTitle>Moje plany</CardTitle>
        <CardDescription>Przeglądaj i zarządzaj swoimi planami ogrodu</CardDescription>
      </CardHeader>
      <CardContent>
        {hasPlans ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{formattedCount}</p>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">W systemie: {formattedCount}.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-600 dark:text-gray-400">Jeszcze nie masz żadnych aranżacji</p>
            <p className="text-sm text-gray-500 dark:text-gray-500">
              Wygeneruj swoją pierwszą aranżację, korzystając z generatora aranżacji.
            </p>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={handleViewAllPlans} variant="outline" className="w-full">
          {hasPlans ? "Zobacz wszystkie aranżacje" : "Wygeneruj aranżację"}
        </Button>
      </CardFooter>
    </Card>
  );
}
