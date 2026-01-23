/**
 * DTO (Data Transfer Object) and Command Model Type Definitions
 *
 * This file contains all DTO and Command Model types used throughout the application.
 * All types are derived from the database models defined in src/db/database.types.ts
 * to maintain type safety and consistency between the database layer and API layer.
 */

import type { Tables, TablesInsert, TablesUpdate } from "./db/database.types";

// ============================================================================
// BASE ENTITY TYPES (from database)
// ============================================================================

/**
 * Base Profile entity from database
 */
export type Profile = Tables<"profiles">;

/**
 * Base Plan entity from database
 */
export type Plan = Tables<"plans">;

// ============================================================================
// PROFILE DTOs
// ============================================================================

/**
 * Profile DTO - Full user profile information
 * Used for: GET /profiles (via Supabase client)
 *
 * Directly maps to database Row type with all fields
 */
export type ProfileDTO = Profile;

/**
 * Update Profile Command - Data for updating user's gardening preferences
 * Used for: PATCH /profiles (via Supabase client)
 *
 * Uses enum types for better type safety and validation.
 * All fields are optional - user can update any subset of preferences.
 */
export interface UpdateProfileCommand {
  climate_zone?: ClimateZone;
  sunlight?: SunlightOption;
  soil_type?: SoilType;
  garden_size?: GardenSize;
  display_name?: string;
}

/**
 * Profile Completeness DTO - Status of profile completion
 * Used for: Client-side validation or GET /api/profile/completeness (if implemented)
 */
export interface ProfileCompletenessDTO {
  is_complete: boolean;
  missing_fields: ("climate_zone" | "sunlight" | "soil_type" | "garden_size")[];
}

/**
 * Complete Profile - Profile with all required fields filled
 * Used for: Type guard to ensure profile is complete before AI generation
 */
export type CompleteProfile = Profile & {
  climate_zone: NonNullable<Profile["climate_zone"]>;
  sunlight: NonNullable<Profile["sunlight"]>;
  soil_type: NonNullable<Profile["soil_type"]>;
  garden_size: NonNullable<Profile["garden_size"]>;
};

// ============================================================================
// PLAN DTOs
// ============================================================================

/**
 * Plan List Item DTO - Condensed plan information for list views
 * Used for: GET /plans list (via Supabase client)
 *
 * Omits large text fields (user_input, ai_response) to improve performance
 * when fetching multiple plans
 */
export type PlanListItemDTO = Pick<Plan, "id" | "title" | "created_at" | "updated_at">;

/**
 * Plan Details DTO - Full plan information including AI response
 * Used for: GET /plans/:id (via Supabase client)
 *
 * Directly maps to database Row type with all fields
 */
export type PlanDetailsDTO = Plan;

/**
 * Create Plan Command - Data for saving a generated plan
 * Used for: POST /plans (via Supabase client)
 *
 * Derived from TablesInsert<'plans'> but excludes auto-generated fields
 * (id, created_at, updated_at) and user_id (set from session)
 */
export type CreatePlanCommand = Pick<TablesInsert<"plans">, "title" | "user_input" | "ai_response">;

/**
 * Update Plan Title Command - Data for updating plan title
 * Used for: PATCH /plans/:id (via Supabase client)
 *
 * Only allows updating the title field (MVP restriction)
 */
export interface UpdatePlanTitleCommand {
  title: string;
}

// ============================================================================
// AI GENERATION DTOs
// ============================================================================

/**
 * Generate Plan Command - Request data for AI plan generation
 * Used for: POST /api/generate
 *
 * Contains user's custom input for personalized garden plan generation
 */
export interface GeneratePlanCommand {
  user_input: string;
}

/**
 * Generate Plan Response DTO - AI-generated plan data
 * Used for: POST /api/generate response
 *
 * Contains the AI-generated title and plan content (markdown format)
 */
export interface GeneratePlanResponseDTO {
  title: string;
  plan: string;
}

// ============================================================================
// AUTHENTICATION DTOs
// ============================================================================

/**
 * User Metadata DTO - User information from auth provider
 * Part of session data from Supabase Auth
 */
export interface UserMetadataDTO {
  full_name?: string;
  avatar_url?: string;
  [key: string]: unknown;
}

/**
 * User DTO - Authenticated user information
 * Part of session data from Supabase Auth
 */
export interface UserDTO {
  id: string;
  email: string;
  user_metadata: UserMetadataDTO;
}

/**
 * Session DTO - Complete session information
 * Used for: GET session (via Supabase Auth)
 */
export interface SessionDTO {
  access_token: string;
  refresh_token: string;
  user: UserDTO;
}

// ============================================================================
// ERROR RESPONSE DTOs
// ============================================================================

/**
 * Error Response DTO - Standardized error response structure
 * Used for: All API error responses
 */
export interface ErrorResponseDTO {
  error: string;
  code?: string;
  details?: Record<string, unknown>;
}

/**
 * Validation Error Details - Additional context for validation errors
 */
export interface ValidationErrorDetails {
  field: string;
  message: string;
  value?: unknown;
}

/**
 * Profile Incomplete Error DTO - Error when profile is not complete
 * Used for: POST /api/generate error response
 *
 * Uses union type for missing_fields to ensure type safety and consistency
 * with ProfileCompletenessDTO.
 */
export interface ProfileIncompleteErrorDTO extends ErrorResponseDTO {
  missing_fields: ("climate_zone" | "sunlight" | "soil_type" | "garden_size")[];
}

// ============================================================================
// PAGINATION DTOs (Optional - for future use)
// ============================================================================

/**
 * Pagination Metadata DTO - Information about paginated results
 * Used for: Future pagination implementation
 */
export interface PaginationMetadataDTO {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

/**
 * Paginated Response DTO - Generic paginated response wrapper
 * Used for: Future pagination implementation
 */
export interface PaginatedResponseDTO<T> {
  data: T[];
  pagination: PaginationMetadataDTO;
}

// ============================================================================
// TYPE GUARDS
// ============================================================================

/**
 * Type guard to check if profile is complete
 * @param profile - Profile to check
 * @returns true if all required fields are filled
 */
export function isProfileComplete(profile: Profile): profile is CompleteProfile {
  return !!(profile.climate_zone && profile.sunlight && profile.soil_type && profile.garden_size);
}

/**
 * Type guard to check if value is an ErrorResponseDTO
 * @param value - Value to check
 * @returns true if value matches ErrorResponseDTO structure
 */
export function isErrorResponse(value: unknown): value is ErrorResponseDTO {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as ErrorResponseDTO).error === "string"
  );
}

// ============================================================================
// VALIDATION CONSTANTS
// ============================================================================

/**
 * Validation constraints for user input in plan generation
 */
export const USER_INPUT_CONSTRAINTS = {
  MIN_LENGTH: 20,
  MAX_LENGTH: 5000,
} as const;

/**
 * Validation constraints for plan title
 */
export const TITLE_CONSTRAINTS = {
  MIN_LENGTH: 3,
  MAX_LENGTH: 100,
} as const;

/**
 * Validation constraints for AI response
 */
export const AI_RESPONSE_CONSTRAINTS = {
  MAX_LENGTH: 50000,
} as const;

/**
 * Valid climate zone values (from database CHECK constraint)
 */
export const CLIMATE_ZONES = ["5a", "5b", "6a", "6b", "7a", "7b"] as const;
export type ClimateZone = (typeof CLIMATE_ZONES)[number];

/**
 * Valid sunlight values (from database CHECK constraint)
 */
export const SUNLIGHT_OPTIONS = ["full_sun", "partial_shade", "full_shade"] as const;
export type SunlightOption = (typeof SUNLIGHT_OPTIONS)[number];

/**
 * Valid soil type values (from database CHECK constraint)
 */
export const SOIL_TYPES = ["clay", "sandy", "loam", "universal"] as const;
export type SoilType = (typeof SOIL_TYPES)[number];

/**
 * Valid garden size values (from database CHECK constraint)
 */
export const GARDEN_SIZES = ["small", "medium", "large"] as const;
export type GardenSize = (typeof GARDEN_SIZES)[number];

// ============================================================================
// HELPER TYPES
// ============================================================================

/**
 * API Response wrapper - Generic success response
 */
export type ApiSuccessResponse<T> = T;

/**
 * API Response wrapper - Generic response that can be success or error
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ErrorResponseDTO;
