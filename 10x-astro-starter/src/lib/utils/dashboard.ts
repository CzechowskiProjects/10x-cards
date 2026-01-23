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
 * - 1 plan
 * - 2-4 plany
 * - 5+ planów
 * - 0 planów
 *
 * @param count - Number of plans
 * @returns Formatted string with correct form
 *
 * @example
 * ```ts
 * formatPlansCount(1); // "1 plan"
 * formatPlansCount(2); // "2 plany"
 * formatPlansCount(5); // "5 planów"
 * formatPlansCount(0); // "0 planów"
 * ```
 */
export function formatPlansCount(count: number): string {
  if (count === 0) {
    return "0 planów";
  }

  if (count === 1) {
    return "1 plan";
  }

  // Polish pluralization: 2-4 use "plany", 5+ use "planów"
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;

  // Special cases for 12-14 (use "planów")
  if (lastTwoDigits >= 12 && lastTwoDigits <= 14) {
    return `${count} planów`;
  }

  // 2-4 use "plany"
  if (lastDigit >= 2 && lastDigit <= 4) {
    return `${count} plany`;
  }

  // 5-9, 0, 1 (when not exactly 1), 11, 15+ use "planów"
  return `${count} planów`;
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
