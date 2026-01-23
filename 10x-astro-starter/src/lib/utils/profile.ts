/**
 * Profile utility functions
 *
 * Helper functions for profile-related operations, including mapping enum values
 * to Polish labels for display in the UI.
 */

import type { ClimateZone, SunlightOption, SoilType, GardenSize } from "@/types";

/**
 * Form field option with value and Polish label
 */
export interface FormFieldOption {
  value: string;
  label: string;
  description?: string;
}

/**
 * Get Polish label for climate zone
 */
export function getClimateZoneLabel(zone: ClimateZone): string {
  return zone; // Climate zones are already in readable format (5a, 5b, etc.)
}

/**
 * Get Polish label for sunlight option
 */
export function getSunlightLabel(option: SunlightOption): string {
  const labels: Record<SunlightOption, string> = {
    full_sun: "Pełne słońce",
    partial_shade: "Półcień",
    full_shade: "Cień",
  };
  return labels[option];
}

/**
 * Get Polish label for soil type
 */
export function getSoilTypeLabel(type: SoilType): string {
  const labels: Record<SoilType, string> = {
    clay: "Gliniasta",
    sandy: "Piaszczysta",
    loam: "Próchniczna",
    universal: "Uniwersalna",
  };
  return labels[type];
}

/**
 * Get Polish label for garden size
 */
export function getGardenSizeLabel(size: GardenSize): string {
  const labels: Record<GardenSize, string> = {
    small: "Mały (<50m²)",
    medium: "Średni (50-200m²)",
    large: "Duży (>200m²)",
  };
  return labels[size];
}

/**
 * Climate zone options with Polish labels
 */
export const CLIMATE_ZONE_OPTIONS: FormFieldOption[] = [
  { value: "5a", label: "5a" },
  { value: "5b", label: "5b" },
  { value: "6a", label: "6a" },
  { value: "6b", label: "6b" },
  { value: "7a", label: "7a" },
  { value: "7b", label: "7b" },
];

/**
 * Sunlight options with Polish labels
 */
export const SUNLIGHT_OPTIONS_WITH_LABELS: FormFieldOption[] = [
  { value: "full_sun", label: "Pełne słońce" },
  { value: "partial_shade", label: "Półcień" },
  { value: "full_shade", label: "Cień" },
];

/**
 * Soil type options with Polish labels
 */
export const SOIL_TYPE_OPTIONS: FormFieldOption[] = [
  { value: "clay", label: "Gliniasta" },
  { value: "sandy", label: "Piaszczysta" },
  { value: "loam", label: "Próchniczna" },
  { value: "universal", label: "Uniwersalna" },
];

/**
 * Garden size options with Polish labels
 */
export const GARDEN_SIZE_OPTIONS: FormFieldOption[] = [
  { value: "small", label: "Mały (<50m²)" },
  { value: "medium", label: "Średni (50-200m²)" },
  { value: "large", label: "Duży (>200m²)" },
];

/**
 * Get field label in Polish for form fields
 */
export function getFieldLabel(field: "climate_zone" | "sunlight" | "soil_type" | "garden_size"): string {
  const labels: Record<typeof field, string> = {
    climate_zone: "Strefa klimatyczna",
    sunlight: "Nasłonecznienie",
    soil_type: "Typ gleby",
    garden_size: "Wielkość ogrodu",
  };
  return labels[field];
}
