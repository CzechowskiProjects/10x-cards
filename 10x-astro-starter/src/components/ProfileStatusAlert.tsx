import { AlertCircle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ProfileDTO } from "@/types";
import { getMissingFields } from "@/lib/services/profile.service";
import { getMissingFieldsLabels } from "@/lib/utils/dashboard";

/**
 * Props for ProfileStatusAlert component
 */
interface ProfileStatusAlertProps {
  /** User profile to check completeness */
  profile: ProfileDTO | null;
  /** Whether profile is complete */
  isComplete: boolean;
}

/**
 * ProfileStatusAlert Component
 *
 * Displays an alert informing the user about incomplete profile.
 * Shows missing fields and provides a link to profile page.
 *
 * Features:
 * - Alert with warning/destructive variant
 * - List of missing fields
 * - Link/button to navigate to profile page
 * - Only renders when profile is incomplete
 *
 * @component
 * @example
 * ```tsx
 * <ProfileStatusAlert profile={profile} isComplete={false} />
 * ```
 */
export default function ProfileStatusAlert({ profile, isComplete }: ProfileStatusAlertProps) {
  // Don't render if profile is complete
  if (isComplete || !profile) {
    return null;
  }

  const missingFields = getMissingFields(profile);
  const missingFieldsLabels = getMissingFieldsLabels(profile);

  const handleNavigateToProfile = () => {
    window.location.href = "/profile";
  };

  return (
    <Alert variant="destructive" className="mb-6">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Profil niekompletny</AlertTitle>
      <AlertDescription>
        <p className="mb-3">
          Aby móc generować plany ogrodowe, musisz uzupełnić wszystkie preferencje ogrodnicze.
        </p>
        {missingFields.length > 0 && (
          <div className="mb-3">
            <p className="font-medium mb-1">Brakujące pola:</p>
            <ul className="list-disc list-inside space-y-1 text-sm">
              {missingFieldsLabels.map((label, index) => (
                <li key={missingFields[index]}>{label}</li>
              ))}
            </ul>
          </div>
        )}
        <Button
          onClick={handleNavigateToProfile}
          variant="outline"
          size="sm"
          className="mt-2"
        >
          Uzupełnij profil
        </Button>
      </AlertDescription>
    </Alert>
  );
}
