import type { Profile } from "@/types";

/**
 * Type for missing profile fields
 */
export type MissingProfileField = "climate_zone" | "sunlight" | "soil_type" | "garden_size";

/**
 * Gets list of missing required fields from user profile.
 *
 * @param profile - User profile to check
 * @returns Array of missing field names, empty array if profile is complete
 */
export function getMissingFields(profile: Profile): MissingProfileField[] {
  const missing: MissingProfileField[] = [];

  if (!profile.climate_zone) {
    missing.push("climate_zone");
  }
  if (!profile.sunlight) {
    missing.push("sunlight");
  }
  if (!profile.soil_type) {
    missing.push("soil_type");
  }
  if (!profile.garden_size) {
    missing.push("garden_size");
  }

  return missing;
}
