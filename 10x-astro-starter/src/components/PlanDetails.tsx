import { useState, useEffect, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { AlertCircle, Edit2, Copy, Check } from "lucide-react";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { PlanDetailsDTO, ErrorResponseDTO, UpdatePlanTitleCommand } from "@/types";
import EditPlanTitle from "./EditPlanTitle";
import DeletePlanButton from "./DeletePlanButton";

/**
 * Props for PlanDetails component
 */
interface PlanDetailsProps {
  /** User session from Supabase Auth */
  session: Session | null;
  /** Plan ID to fetch and display */
  planId: string;
}

/**
 * PlanDetails Component
 *
 * React island component that displays full details of a garden plan.
 *
 * Features:
 * - Fetches plan from Supabase on mount
 * - Displays plan title, user input, and AI response
 * - Edit title functionality
 * - Delete plan functionality
 * - Copy to clipboard functionality
 * - Handles loading, error, and not found states
 *
 * @component
 * @example
 * ```tsx
 * <PlanDetails session={session} planId="123e4567-e89b-12d3-a456-426614174000" />
 * ```
 */
export default function PlanDetails({ session, planId }: PlanDetailsProps) {
  const [plan, setPlan] = useState<PlanDetailsDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const supabase = useSupabaseClient();

  /**
   * Loads plan from Supabase
   */
  const loadPlan = useCallback(async () => {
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
      // setSession zapisze JWT w kliencie, dzięki czemu zapytanie do plans przejdzie RLS.
      if (session.access_token && session.refresh_token) {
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

      // Fetch full plan details
      const { data, error: planError } = await supabase
        .from("plans")
        .select("*")
        .eq("id", planId)
        .eq("user_id", user.id)
        .single();

      if (planError) {
        // Check if plan doesn't exist or user doesn't own it
        if (planError.code === "PGRST116") {
          setError({
            error: "Plan nie został znaleziony",
            code: "NOT_FOUND",
          });
        } else {
          throw planError;
        }
      } else if (!data) {
        setError({
          error: "Plan nie został znaleziony",
          code: "NOT_FOUND",
        });
      } else {
        setPlan(data);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się załadować planu";
      setError({
        error: errorMessage,
        code: "LOAD_ERROR",
        details: { originalError: err },
      });
      toast.error("Nie udało się załadować planu");
    } finally {
      setIsLoading(false);
    }
  }, [session, supabase, planId]);

  /**
   * Handles title update
   */
  const handleTitleUpdate = async (newTitle: string) => {
    if (!supabase || !session || !plan) {
      return;
    }

    try {
      const updateCommand: UpdatePlanTitleCommand = { title: newTitle };

      const { error: updateError } = await supabase.from("plans").update(updateCommand).eq("id", plan.id);

      if (updateError) {
        throw updateError;
      }

      // Update local state optimistically
      setPlan({ ...plan, title: newTitle, updated_at: new Date().toISOString() });
      setIsEditingTitle(false);
      toast.success("Tytuł planu został zaktualizowany");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się zaktualizować tytułu";
      toast.error(errorMessage);
      throw err; // Re-throw to let EditPlanTitle handle it
    }
  };

  /**
   * Handles plan deletion
   */
  const handlePlanDelete = () => {
    // Redirect to plans list after deletion
    window.location.href = "/plans";
  };

  /**
   * Handles copy to clipboard
   */
  const handleCopyToClipboard = async () => {
    if (!plan) return;

    const fullText = `# ${plan.title}\n\n## Twoje wymagania\n\n${plan.user_input}\n\n## Plan ogrodu\n\n${plan.ai_response}`;

    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      toast.success("Plan skopiowany do schowka");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Nie udało się skopiować planu");
    }
  };

  // Load plan on mount
  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-3/4 mb-4" />
          <Skeleton className="h-4 w-1/2" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div>
            <Skeleton className="h-6 w-32 mb-2" />
            <Skeleton className="h-64 w-full" />
          </div>
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error) {
    const isNotFound = error.code === "NOT_FOUND";
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col items-center justify-center text-center space-y-4">
            <AlertCircle className="h-12 w-12 text-red-500" aria-hidden="true" />
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {isNotFound ? "Plan nie został znaleziony" : "Wystąpił błąd"}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{error.error}</p>
            </div>
            {isNotFound ? (
              <Button onClick={() => (window.location.href = "/plans")} variant="outline">
                Powrót do listy planów
              </Button>
            ) : (
              <Button onClick={loadPlan} variant="outline">
                Spróbuj ponownie
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // No plan state (shouldn't happen, but safety check)
  if (!plan) {
    return null;
  }

  // Success state - render plan details
  return (
    <div className="space-y-6">
      {/* Plan Title Section */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              {isEditingTitle ? (
                <EditPlanTitle
                  currentTitle={plan.title}
                  onSave={handleTitleUpdate}
                  onCancel={() => setIsEditingTitle(false)}
                />
              ) : (
                <>
                  <CardTitle className="text-2xl mb-2">{plan.title}</CardTitle>
                  <div className="flex items-center gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditingTitle(true)}
                      aria-label="Edytuj tytuł planu"
                    >
                      <Edit2 className="h-4 w-4 mr-2" aria-hidden="true" />
                      Edytuj tytuł
                    </Button>
                    <DeletePlanButton planId={plan.id} planTitle={plan.title} onDelete={handlePlanDelete} />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopyToClipboard}
                      aria-label="Kopiuj plan do schowka"
                    >
                      {copied ? (
                        <>
                          <Check className="h-4 w-4 mr-2" aria-hidden="true" />
                          Skopiowano
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" aria-hidden="true" />
                          Kopiuj
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* User Input Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Twoje wymagania</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{plan.user_input}</p>
          </div>
        </CardContent>
      </Card>

      {/* AI Response Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Plan ogrodu</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">{plan.ai_response}</div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
