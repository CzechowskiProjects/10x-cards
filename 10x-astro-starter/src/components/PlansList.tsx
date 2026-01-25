import { useState, useEffect, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { FileText, AlertCircle } from "lucide-react";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { PlanListItemDTO, ErrorResponseDTO } from "@/types";
import PlanCard from "./PlanCard";

/**
 * Props for PlansList component
 */
interface PlansListProps {
  /** User session from Supabase Auth */
  session: Session | null;
}

/**
 * PlansList Component
 *
 * React island component that displays list of user's saved garden plans.
 *
 * Features:
 * - Fetches plans from Supabase on mount
 * - Displays plans in responsive grid layout
 * - Shows loading, error, and empty states
 * - Handles navigation to plan details
 *
 * @component
 * @example
 * ```tsx
 * <PlansList session={session} />
 * ```
 */
export default function PlansList({ session }: PlansListProps) {
  const [plans, setPlans] = useState<PlanListItemDTO[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);

  const supabase = useSupabaseClient();

  /**
   * Loads plans from Supabase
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
      // Ustaw sesję z propsa — klient Supabase w przeglądarce używa localStorage,
      // a przy logowaniu OAuth sesja jest tylko w ciasteczkach (serwer).
      if (session?.access_token && session?.refresh_token) {
        await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Fetch only minimal fields needed for list view (PlanListItemDTO)
      const { data, error: plansError } = await supabase
        .from("plans")
        .select("id, title, created_at, updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false });

      if (plansError) {
        throw plansError;
      }

      setPlans(data || []);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się załadować planów";
      setError({
        error: errorMessage,
        code: "LOAD_ERROR",
        details: { originalError: err },
      });
      toast.error("Nie udało się załadować planów");
    } finally {
      setIsLoading(false);
    }
  }, [session, supabase]);

  // Load plans on mount
  useEffect(() => {
    if (session && supabase) {
      loadPlans();
    }
  }, [session, supabase, loadPlans]);

  /**
   * Handles navigation to plan details
   */
  const handlePlanNavigate = (planId: string) => {
    window.location.href = `/plans/${planId}`;
  };

  /**
   * Handles navigation to plan edit
   */
  const handlePlanEdit = (planId: string) => {
    window.location.href = `/plans/${planId}?edit=true`;
  };

  /**
   * Handles plan deletion
   */
  const handlePlanDelete = async (planId: string) => {
    const plan = plans.find((p) => p.id === planId);
    if (!plan) return;

    const confirmed = window.confirm(`Czy na pewno chcesz usunąć plan "${plan.title}"?`);
    if (!confirmed) return;

    if (!supabase) {
      toast.error("Brak połączenia z bazą danych");
      return;
    }

    try {
      const { error: deleteError } = await supabase.from("plans").delete().eq("id", planId);

      if (deleteError) {
        throw deleteError;
      }

      // Remove plan from local state
      setPlans((prev) => prev.filter((p) => p.id !== planId));
      toast.success("Plan został usunięty");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się usunąć planu";
      toast.error(errorMessage);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-2" />
                <Skeleton className="h-4 w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <AlertCircle className="h-12 w-12 text-red-500" aria-hidden="true" />
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Wystąpił błąd</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{error.error}</p>
            </div>
            <Button onClick={loadPlans} variant="outline">
              Spróbuj ponownie
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Empty state
  if (plans.length === 0) {
    return (
      <Card>
        <CardContent className="p-12">
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <FileText className="h-16 w-16 text-gray-400 dark:text-gray-500" aria-hidden="true" />
            <div className="space-y-2">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Brak zapisanych aranżacji</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Nie masz jeszcze żadnych zapisanych aranżacji. Wygeneruj swoją pierwszą aranżację ogrodową!
              </p>
            </div>
            <Button onClick={() => (window.location.href = "/generate")} className="mt-4">
              Wygeneruj aranżację
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Success state - render plans list
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Znaleziono {plans.length} {plans.length === 1 ? "aranżację" : plans.length < 5 ? "aranżacje" : "aranżacji"}
        </p>
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        role="list"
        aria-label="Lista aranżacji ogrodu"
      >
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            onNavigate={handlePlanNavigate}
            onEdit={handlePlanEdit}
            onDelete={handlePlanDelete}
          />
        ))}
      </div>
    </div>
  );
}
