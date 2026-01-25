import { useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { useProfileCheck } from "@/lib/hooks/useProfileCheck";
import ProfileStatusAlert from "@/components/ProfileStatusAlert";
import TextareaWithCounter from "@/components/TextareaWithCounter";
import GenerateButton from "@/components/GenerateButton";
import type { ProfileDTO, GeneratePlanResponseDTO, ErrorResponseDTO, GeneratePlanCommand } from "@/types";
import { USER_INPUT_CONSTRAINTS as INPUT_CONSTRAINTS, TITLE_CONSTRAINTS, isErrorResponse } from "@/types";

/**
 * Props for GeneratorForm component
 */
interface GeneratorFormProps {
  /** User session from Supabase Auth */
  session: Session | null;
  /** Optional initial profile data (from server-side fetch) */
  initialProfile?: ProfileDTO | null;
}

/**
 * GeneratorForm Component
 *
 * Main React component managing the entire plan generation form logic.
 * Handles validation, API calls, loading states, and result display.
 *
 * Features:
 * - Profile completeness validation
 * - Real-time input validation (20-5000 characters)
 * - AI plan generation with abort capability
 * - Plan preview with markdown rendering
 * - Save plan functionality
 * - Error handling and user feedback
 *
 * @component
 * @example
 * ```tsx
 * <GeneratorForm session={session} initialProfile={profile} />
 * ```
 */
export default function GeneratorForm({ session, initialProfile }: GeneratorFormProps) {
  const [planTitle, setPlanTitle] = useState<string>("");
  const [userInput, setUserInput] = useState<string>("");
  const [isValid, setIsValid] = useState<boolean>(false);
  const [isTitleValid, setIsTitleValid] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedPlan, setGeneratedPlan] = useState<GeneratePlanResponseDTO | null>(null);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const supabase = useSupabaseClient();
  const userId = session?.user?.id;

  // Check profile completeness
  const { profile, isComplete: isProfileComplete } = useProfileCheck(supabase, userId, initialProfile);

  /**
   * Validates user input length
   */
  const validateInput = (input: string): boolean => {
    const trimmed = input.trim();
    return trimmed.length >= INPUT_CONSTRAINTS.MIN_LENGTH && trimmed.length <= INPUT_CONSTRAINTS.MAX_LENGTH;
  };

  /**
   * Validates plan title length
   */
  const validateTitle = (title: string): boolean => {
    const trimmed = title.trim();
    return trimmed.length >= TITLE_CONSTRAINTS.MIN_LENGTH && trimmed.length <= TITLE_CONSTRAINTS.MAX_LENGTH;
  };

  /**
   * Handles plan title change with real-time validation
   */
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPlanTitle(value);
    setIsTitleValid(validateTitle(value));
    if (error) {
      setError(null);
    }
  };

  /**
   * Handles input change with real-time validation
   */
  const handleInputChange = (value: string) => {
    setUserInput(value);
    // Clear error when user starts typing
    if (error) {
      setError(null);
    }
  };

  /**
   * Handles validation state change from TextareaWithCounter
   */
  const handleValidationChange = (isValidValue: boolean) => {
    setIsValid(isValidValue);
  };

  /**
   * Handles form submission - generates plan via API
   */
  const handleGenerate = async () => {
    // Validate title
    const trimmedTitle = planTitle.trim();
    if (!validateTitle(trimmedTitle)) {
      setError({
        error: `Nazwa aranżacji musi mieć od ${TITLE_CONSTRAINTS.MIN_LENGTH} do ${TITLE_CONSTRAINTS.MAX_LENGTH} znaków`,
        code: "VALIDATION_ERROR",
      });
      return;
    }

    // Validate input
    const trimmedInput = userInput.trim();
    if (!validateInput(trimmedInput)) {
      setError({
        error: `Opis musi mieć od ${INPUT_CONSTRAINTS.MIN_LENGTH} do ${INPUT_CONSTRAINTS.MAX_LENGTH} znaków`,
        code: "VALIDATION_ERROR",
      });
      return;
    }

    // Check profile completeness
    if (!isProfileComplete || !profile) {
      setError({
        error: "Profil użytkownika nie jest kompletny. Uzupełnij specyfikę ogrodu.",
        code: "PROFILE_INCOMPLETE",
      });
      return;
    }

    setIsGenerating(true);
    setError(null);
    setGeneratedPlan(null);

    // Create AbortController for cancellation
    const controller = new AbortController();
    setAbortController(controller);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_input: trimmedInput } as GeneratePlanCommand),
        signal: controller.signal,
      });

      if (!response.ok) {
        let errorData: ErrorResponseDTO;
        try {
          const parsed: unknown = await response.json();
          if (isErrorResponse(parsed)) {
            errorData = parsed;
          } else if (response.status === 429) {
            errorData = {
              error: "Limit żądań został przekroczony. Spróbuj ponownie za kilka minut.",
              code: "RATE_LIMIT_EXCEEDED",
            };
          } else {
            errorData = {
              error: `Wystąpił błąd (${response.status}). Spróbuj ponownie.`,
              code: "HTTP_ERROR",
            };
          }
        } catch {
          if (response.status === 429) {
            errorData = {
              error: "Limit żądań został przekroczony. Spróbuj ponownie za kilka minut.",
              code: "RATE_LIMIT_EXCEEDED",
            };
          } else {
            errorData = {
              error: `Wystąpił błąd (${response.status}). Spróbuj ponownie.`,
              code: "HTTP_ERROR",
            };
          }
        }
        setError(errorData);

        // Handle 401 - redirect to login
        if (response.status === 401) {
          const returnUrl = `/generate${window.location.search}`;
          window.location.href = `/login?returnUrl=${encodeURIComponent(returnUrl)}`;
          return;
        }

        return;
      }

      const data: GeneratePlanResponseDTO = await response.json();
      setGeneratedPlan(data);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setError({ error: "Generowanie anulowane", code: "ABORTED" });
      } else {
        setError({
          error: "Błąd podczas generowania planu. Spróbuj ponownie.",
          code: "GENERATION_ERROR",
        });
      }
    } finally {
      setIsGenerating(false);
      setAbortController(null);
    }
  };

  /**
   * Handles cancellation of plan generation
   */
  const handleCancel = () => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
    }
    setIsGenerating(false);
  };

  /**
   * Handles saving generated plan to database
   */
  const handleSave = async () => {
    if (!generatedPlan || !supabase || !userId) {
      return;
    }

    setIsSaving(true);

    try {
      const { data, error: saveError } = await supabase
        .from("plans")
        .insert({
          user_id: userId,
          title: planTitle.trim(),
          user_input: userInput.trim(),
          ai_response: generatedPlan.plan,
        })
        .select()
        .single();

      if (saveError) {
        throw saveError;
      }

      // Redirect to plan details page
      if (data?.id) {
        window.location.href = `/plans/${data.id}`;
      }
    } catch {
      setError({
        error: "Nie udało się zapisać aranżacji. Spróbuj ponownie.",
        code: "SAVE_ERROR",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Determine if generate button should be disabled
  const isGenerateDisabled = !isValid || !isTitleValid || !isProfileComplete || isGenerating;

  return (
    <div className="space-y-6">
      {/* Profile Status Alert */}
      <ProfileStatusAlert profile={profile} isComplete={isProfileComplete} />

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-sm text-red-800 dark:text-red-200">{error.error}</p>
          {typeof error.details?.hint === "string" && (
            <p className="text-sm text-red-700/90 dark:text-red-300/90 mt-2">{error.details.hint}</p>
          )}
          {typeof error.details?.message === "string" && (
            <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-2 font-mono">{error.details.message}</p>
          )}
        </div>
      )}

      {/* Input Form */}
      <div className="space-y-4">
        {/* Plan Title Input */}
        <div>
          <label htmlFor="plan-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Nazwa planu
          </label>
          <input
            id="plan-title"
            type="text"
            value={planTitle}
            onChange={handleTitleChange}
            disabled={isGenerating}
            placeholder="Np. Mój ogród warzywny 2026"
            maxLength={TITLE_CONSTRAINTS.MAX_LENGTH}
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-100 dark:disabled:bg-gray-700 disabled:cursor-not-allowed"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {planTitle.trim().length}/{TITLE_CONSTRAINTS.MAX_LENGTH} znaków (min. {TITLE_CONSTRAINTS.MIN_LENGTH})
          </p>
        </div>

        <label htmlFor="garden-description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Opisz swoje oczekiwania dotyczące ogrodu
        </label>
        <TextareaWithCounter
          value={userInput}
          onChange={handleInputChange}
          onValidationChange={handleValidationChange}
          disabled={isGenerating}
          placeholder="Np. Chciałbym mieć ogród z warzywami i ziołami, który będzie łatwy w utrzymaniu. Mieszkam w strefie klimatycznej 6a, mam słoneczne miejsce i gliniastą glebę..."
        />
      </div>

      {/* Generate Button */}
      <GenerateButton onClick={handleGenerate} disabled={isGenerateDisabled} isLoading={isGenerating} />

      {/* Loading State - will be implemented in next step */}
      {isGenerating && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-5/6"></div>
            </div>
          </div>
          <button
            onClick={handleCancel}
            className="w-full px-6 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 font-medium rounded-lg transition-colors"
          >
            Anuluj
          </button>
        </div>
      )}

      {/* Plan Preview - will be implemented in next step */}
      {generatedPlan && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4">{planTitle.trim()}</h2>
            <div className="prose dark:prose-invert max-w-none">
              <pre className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">{generatedPlan.plan}</pre>
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            {isSaving ? "Zapisywanie..." : "Zapisz aranżację"}
          </button>
        </div>
      )}
    </div>
  );
}
