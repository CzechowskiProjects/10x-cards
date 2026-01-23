import { useState, useEffect } from "react";

import type { ProfileDTO } from "@/types";
import { isProfileComplete } from "@/types";
import type { Database } from "@/db/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Custom hook for checking profile completeness
 *
 * Fetches user profile from Supabase and checks if all required fields are filled.
 * Used to validate profile before allowing AI plan generation.
 *
 * @param supabase - Supabase client instance (from useSupabaseClient hook)
 * @param userId - User ID to fetch profile for
 * @param initialProfile - Optional initial profile data (from server-side fetch)
 * @returns Object with profile, isComplete flag, and loading state
 *
 * @example
 * ```tsx
 * const { profile, isComplete, isLoading } = useProfileCheck(supabase, userId);
 * ```
 */
export function useProfileCheck(
  supabase: SupabaseClient<Database> | null,
  userId: string | undefined,
  initialProfile?: ProfileDTO | null
) {
  const [profile, setProfile] = useState<ProfileDTO | null>(initialProfile ?? null);
  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(!initialProfile);

  useEffect(() => {
    async function checkProfile() {
      if (!supabase || !userId) {
        setProfile(null);
        setIsComplete(false);
        setIsLoading(false);
        return;
      }

      // If we have initial profile, verify it's still valid
      if (initialProfile && initialProfile.id === userId) {
        setIsComplete(isProfileComplete(initialProfile));
        setIsLoading(false);
        return;
      }

      setIsLoading(true);

      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .single();

        if (error || !data) {
          setProfile(null);
          setIsComplete(false);
          setIsLoading(false);
          return;
        }

        setProfile(data);
        setIsComplete(isProfileComplete(data));
      } catch (err) {
        if (import.meta.env.DEV) {
          console.error("Error checking profile:", err);
        }
        setProfile(null);
        setIsComplete(false);
      } finally {
        setIsLoading(false);
      }
    }

    checkProfile();
  }, [supabase, userId, initialProfile]);

  return { profile, isComplete, isLoading };
}
