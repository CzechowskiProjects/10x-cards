import { useState, useEffect } from "react";
import type { Session } from "@supabase/supabase-js";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { ProfileDTO, ErrorResponseDTO } from "@/types";
import { isProfileComplete } from "@/types";
import { getMissingFields } from "@/lib/services/profile.service";
import { calculateProfileCompletion, getProfileStatusColor } from "@/lib/utils/dashboard";

/**
 * Props for ProfileStatusCard component
 */
interface ProfileStatusCardProps {
  /** User session from Supabase Auth */
  session: Session | null;
}

/**
 * ProfileStatusCard Component
 *
 * React island component that displays user profile status (complete/incomplete)
 * with visual indicators and an alert if profile requires completion.
 *
 * Features:
 * - Fetches user profile from Supabase
 * - Checks profile completeness
 * - Displays status with icons and colors
 * - Shows alert with link to profile if incomplete
 * - Loading and error states
 *
 * @component
 * @example
 * ```tsx
 * <ProfileStatusCard session={session} />
 * ```
 */
export default function ProfileStatusCard({ session }: ProfileStatusCardProps) {
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);

  const supabase = useSupabaseClient();


  /**
   * Loads user profile from Supabase
   */
  const loadProfile = async () => {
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
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        // User is not authenticated - redirect to login
        window.location.href = "/login?returnUrl=/dashboard";
        return;
      }

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) {
        // Handle 404 (profile not found) - create profile automatically
        if (profileError.code === "PGRST116") {
          // Profile doesn't exist - create it automatically
          const { data: newProfile, error: createError } = await supabase
            .from("profiles")
            .insert({ id: user.id })
            .select()
            .single();

          if (createError) {
            setError({
              error: "Nie udało się utworzyć profilu",
              code: "CREATE_ERROR",
              details: { originalError: createError },
            });
            toast.error("Nie udało się utworzyć profilu. Spróbuj ponownie.");
            return;
          }

          setProfile(newProfile);
          toast.success("Profil został utworzony automatycznie");
          return;
        }
        throw profileError;
      }

      setProfile(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się załadować profilu";
      setError({
        error: errorMessage,
        code: "LOAD_ERROR",
        details: { originalError: err },
      });
      toast.error("Nie udało się załadować profilu");
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handles redirect to profile page
   */
  const handleCompleteProfile = () => {
    window.location.href = "/profile";
  };

  // Load profile on mount
  useEffect(() => {
    // If no session, redirect immediately
    if (!session) {
      window.location.href = "/login?returnUrl=/dashboard";
      return;
    }
    loadProfile();
  }, [session, supabase]);

  // Calculate profile status
  const isComplete = profile ? isProfileComplete(profile) : false;
  const completionPercentage = calculateProfileCompletion(profile);
  const missingFields = profile ? getMissingFields(profile) : [];

  // Determine status icon and color
  const StatusIcon = isComplete ? CheckCircle2 : AlertCircle;
  const statusColor = getProfileStatusColor(isComplete);
  const statusMessage = isComplete
    ? "Profil kompletny"
    : `Profil uzupełniony w ${completionPercentage}%`;

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Status profilu</CardTitle>
          <CardDescription>Wystąpił błąd podczas ładowania profilu</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Błąd</AlertTitle>
            <AlertDescription>{error.error}</AlertDescription>
          </Alert>
          <Button onClick={loadProfile} variant="outline" className="mt-4">
            Spróbuj ponownie
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Success state
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status profilu</CardTitle>
        <CardDescription>Informacje o uzupełnieniu Twojego profilu</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status indicator */}
        <div className="flex items-center gap-3">
          <StatusIcon className={`h-6 w-6 ${statusColor}`} aria-hidden="true" />
          <div className="flex-1">
            <p className="font-medium text-gray-900 dark:text-gray-100">{statusMessage}</p>
            {!isComplete && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Brakujące pola: {missingFields.length} z 4
              </p>
            )}
          </div>
        </div>

        {/* Progress bar (optional visual indicator) */}
        {!isComplete && (
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                completionPercentage >= 75 ? "bg-yellow-500" : "bg-yellow-400"
              }`}
              style={{ width: `${completionPercentage}%` }}
              role="progressbar"
              aria-valuenow={completionPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Profil uzupełniony w ${completionPercentage}%`}
            />
          </div>
        )}

        {/* Alert for incomplete profile */}
        {!isComplete && (
          <Alert variant="default" className="border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20">
            <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
            <AlertTitle className="text-yellow-800 dark:text-yellow-200">Uzupełnij profil</AlertTitle>
            <AlertDescription className="text-yellow-700 dark:text-yellow-300">
              Aby móc korzystać z generatora planów, musisz uzupełnić wszystkie wymagane pola profilu.
              <Button
                onClick={handleCompleteProfile}
                variant="link"
                className="p-0 h-auto ml-1 text-yellow-800 dark:text-yellow-200 underline"
                aria-label="Przejdź do profilu, aby uzupełnić brakujące pola"
              >
                Przejdź do profilu
              </Button>
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
