import type { ProfileDTO } from "@/types";
import { getMissingFields } from "@/lib/services/profile.service";

/**
 * Calculates profile completion percentage based on required fields.
 *
 * @param profile - User profile to check
 * @returns Completion percentage (0-100)
 *
 * @example
 * ```ts
 * const percentage = calculateProfileCompletion(profile);
 * // Returns 75 if 3 out of 4 fields are filled
 * ```
 */
export function calculateProfileCompletion(profile: ProfileDTO | null): number {
  if (!profile) return 0;

  const requiredFields = ["climate_zone", "sunlight", "soil_type", "garden_size"];
  const filledFields = requiredFields.filter((field) => {
    return profile[field as keyof ProfileDTO] !== null;
  });

  return Math.round((filledFields.length / requiredFields.length) * 100);
}

/**
 * Gets Tailwind CSS color class for profile status based on completeness.
 *
 * @param isComplete - Whether profile is complete
 * @returns Tailwind color class string
 *
 * @example
 * ```ts
 * const colorClass = getProfileStatusColor(true);
 * // Returns "text-green-500"
 * ```
 */
export function getProfileStatusColor(isComplete: boolean): string {
  return isComplete ? "text-green-500" : "text-yellow-500";
}

/**
 * Formats plan count with correct Polish grammatical form.
 *
 * Handles Polish pluralization rules:
 * - 1 aranżacja
 * - 2-4 aranżacje
 * - 5+ aranżacji
 * - 0 aranżacji
 *
 * @param count - Number of plans (aranżacji)
 * @returns Formatted string with correct form
 *
 * @example
 * ```ts
 * formatPlansCount(1); // "1 aranżacja"
 * formatPlansCount(2); // "2 aranżacje"
 * formatPlansCount(5); // "5 aranżacji"
 * formatPlansCount(0); // "0 aranżacji"
 * ```
 */
export function formatPlansCount(count: number): string {
  if (count === 0) {
    return "0 aranżacji";
  }

  if (count === 1) {
    return "1 aranżacja";
  }

  // Polish pluralization: 2-4 use "aranżacje", 5+ use "aranżacji"
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;

  // Special cases for 12-14 (use "aranżacji")
  if (lastTwoDigits >= 12 && lastTwoDigits <= 14) {
    return `${count} aranżacji`;
  }

  // 2-4 use "aranżacje"
  if (lastDigit >= 2 && lastDigit <= 4) {
    return `${count} aranżacje`;
  }

  // 5-9, 0, 1 (when not exactly 1), 11, 15+ use "aranżacji"
  return `${count} aranżacji`;
}

/**
 * Gets list of missing profile fields as human-readable labels.
 *
 * @param profile - User profile to check
 * @returns Array of human-readable field labels
 *
 * @example
 * ```ts
 * const missing = getMissingFieldsLabels(profile);
 * // Returns ["Strefa klimatyczna", "Nasłonecznienie"]
 * ```
 */
export function getMissingFieldsLabels(profile: ProfileDTO | null): string[] {
  if (!profile) {
    return ["Strefa klimatyczna", "Nasłonecznienie", "Typ gleby", "Wielkość ogrodu"];
  }

  const fieldLabels: Record<string, string> = {
    climate_zone: "Strefa klimatyczna",
    sunlight: "Nasłonecznienie",
    soil_type: "Typ gleby",
    garden_size: "Wielkość ogrodu",
  };

  const missingFields = getMissingFields(profile);
  return missingFields.map((field) => fieldLabels[field] || field);
}
