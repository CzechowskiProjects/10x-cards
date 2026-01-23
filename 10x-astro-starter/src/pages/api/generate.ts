import type { APIRoute } from "astro";
import { z } from "zod";

import { generateGardenPlan } from "@/lib/services/gemini.service";
import { getMissingFields } from "@/lib/services/profile.service";
import { checkRateLimit } from "@/lib/services/rate-limit.service";
import { GeneratePlanCommandSchema } from "@/lib/validations/generate-plan.schema";
import type { ErrorResponseDTO, GeneratePlanResponseDTO, ProfileIncompleteErrorDTO } from "@/types";
import { isProfileComplete } from "@/types";

export const prerender = false;

/**
 * POST /api/generate
 *
 * Generates a personalized garden plan using AI based on user profile and input.
 *
 * Request Body:
 * {
 *   "user_input": "Chcę kolorowy ogród z bylinami..."
 * }
 *
 * Success Response (200):
 * {
 *   "title": "Kolorowy Ogród Bylinowy",
 *   "plan": "## Rośliny\n\n..."
 * }
 *
 * Error Responses:
 * - 400: Validation error or incomplete profile
 * - 401: Unauthorized (no session)
 * - 404: Profile not found
 * - 500: AI generation failed
 * - 504: AI request timeout
 */
export const POST: APIRoute = async ({ request, locals }) => {
  // Step 1: Authentication check
  if (!locals.session) {
    const errorResponse: ErrorResponseDTO = {
      error: "Unauthorized",
      code: "AUTH_REQUIRED",
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userId = locals.session.user.id;

  // Step 2: Parse and validate request body
  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    const errorResponse: ErrorResponseDTO = {
      error: "Invalid request body. Expected JSON with 'user_input' field.",
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Step 3: Validate request body with Zod
  let validatedData: z.infer<typeof GeneratePlanCommandSchema>;
  try {
    validatedData = GeneratePlanCommandSchema.parse(body);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorResponse: ErrorResponseDTO = {
        error: error.errors[0]?.message || "Validation error",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }
    const errorResponse: ErrorResponseDTO = {
      error: "Invalid request body. Expected JSON with 'user_input' field.",
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { user_input } = validatedData;

  // Step 4: Fetch user profile
  const { data: fetchedProfile, error: profileError } = await locals.supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (profileError || !fetchedProfile) {
    const errorResponse: ErrorResponseDTO = {
      error: "Profile not found",
      code: "PROFILE_NOT_FOUND",
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const profile = fetchedProfile;

  // Step 5: Check profile completeness
  if (!isProfileComplete(profile)) {
    const missingFields = getMissingFields(profile);
    const errorResponse: ProfileIncompleteErrorDTO = {
      error: "Please complete your profile before generating plans",
      missing_fields: missingFields,
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Step 6: Check rate limit
  const rateLimit = checkRateLimit(userId);
  if (!rateLimit.allowed) {
    const errorResponse: ErrorResponseDTO = {
      error: "Rate limit exceeded. Please try again in a few minutes.",
      code: "RATE_LIMIT_EXCEEDED",
      details: {
        retry_after: rateLimit.retryAfter,
      },
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(rateLimit.retryAfter || 60),
      },
    });
  }

  // Step 7: Generate plan using AI
  try {
    const result: GeneratePlanResponseDTO = await generateGardenPlan(profile, user_input.trim());

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    // Handle timeout specifically
    if (error instanceof Error && error.message === "AI request timeout") {
      const errorResponse: ErrorResponseDTO = {
        error: "Request timeout. Please try again with a shorter description.",
        code: "AI_TIMEOUT",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 504,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Log error for debugging (without sensitive data)
    console.error("AI generation error:", {
      userId: userId,
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : "Unknown error",
    });

    // Return generic error to user
    const errorResponse: ErrorResponseDTO = {
      error: "Failed to generate plan. Please try again.",
      code: "AI_GENERATION_FAILED",
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
