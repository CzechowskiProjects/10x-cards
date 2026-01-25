import type { APIRoute } from "astro";
import { z } from "zod";

import { OpenRouterService } from "@/lib/services/openrouter.service";
import {
  OpenRouterError,
  OpenRouterConfigError,
  OpenRouterTimeoutError,
  OpenRouterRateLimitError,
  OpenRouterAuthError,
  OpenRouterQuotaError,
  OpenRouterValidationError,
} from "@/lib/services/openrouter.service";
import { getMissingFields } from "@/lib/services/profile.service";
import { checkRateLimit } from "@/lib/services/rate-limit.service";
import { GeneratePlanCommandSchema } from "@/lib/validations/generate-plan.schema";
import type { CompleteProfile, ErrorResponseDTO, GeneratePlanResponseDTO, ProfileIncompleteErrorDTO } from "@/types";
import { isProfileComplete } from "@/types";

export const prerender = false;

/**
 * POST /api/generate
 *
 * Generates a personalized garden plan using OpenRouter API.
 * Model: OPENROUTER_MODEL env or google/gemini-2.0-flash-exp:free.
 * Przy wykupionych kredytach ustaw OPENROUTER_MODEL=google/gemini-2.0-flash-exp (bez :free).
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
 * - 401: Unauthorized (no session) or invalid OpenRouter API key
 * - 402: OpenRouter quota exceeded
 * - 404: Profile not found
 * - 429: Rate limit exceeded (app or OpenRouter)
 * - 500: AI generation failed
 * - 504: AI request timeout
 */

/**
 * Builds system message for OpenRouter API with user profile information
 */
function buildSystemMessage(profile: CompleteProfile): string {
  const climateZoneMap: Record<string, string> = {
    "5a": "strefa 5a (bardzo zimna)",
    "5b": "strefa 5b (zimna)",
    "6a": "strefa 6a (umiarkowana)",
    "6b": "strefa 6b (umiarkowana-ciepła)",
    "7a": "strefa 7a (ciepła)",
    "7b": "strefa 7b (bardzo ciepła)",
  };

  const sunlightMap: Record<string, string> = {
    full_sun: "pełne słońce",
    partial_shade: "półcień",
    full_shade: "pełny cień",
  };

  const soilTypeMap: Record<string, string> = {
    clay: "gliniasta",
    sandy: "piaszczysta",
    loam: "gliniasto-piaszczysta",
    universal: "uniwersalna",
  };

  const gardenSizeMap: Record<string, string> = {
    small: "mały (do 50m²)",
    medium: "średni (50-200m²)",
    large: "duży (powyżej 200m²)",
  };

  return `Jesteś ekspertem od ogrodów w Polsce. Stwórz praktyczny plan ogrodu.

PROFIL: Strefa ${climateZoneMap[profile.climate_zone]}, ${sunlightMap[profile.sunlight]}, gleba ${soilTypeMap[profile.soil_type]}, ${gardenSizeMap[profile.garden_size]}

POPULARNE ROŚLINY DO UŻYCIA (używaj tylko tych lub podobnych prawdziwych nazw):
- Drzewa: klon (Acer), brzoza (Betula), sosna (Pinus), wiśnia (Prunus), jabłoń (Malus)
- Krzewy: azalia (Rhododendron), hortensja (Hydrangea), bukszpan (Buxus), tuja (Thuja), róża (Rosa)
- Byliny: lawenda (Lavandula), hosta (Hosta), funkia (Hosta), irys (Iris), liliowiec (Hemerocallis)
- Pnącza: bluszcz (Hedera), winobluszcz (Parthenocissus), wisteria (Wisteria)
- Wodne: grzybienie (Nymphaea), tatarak (Acorus), pałka (Typha)

ODPOWIEDŹ (TYLKO JSON, bez markdown):
{
  "title": "Krótki tytuł planu",
  "plan": "## Rekomendowane Rośliny\n\n1. [Prawdziwa nazwa polska] ([Prawdziwa nazwa łacińska]) - wysokość, okres kwitnienia\n2. ...\n\n## Rozmieszczenie\n\nKonkretny układ z odległościami\n\n## Pielęgnacja\n\nSzczegółowe instrukcje\n\n## Harmonogram\n\nZadania sezonowe\n\n## Dodatkowe Wskazówki\n\nPraktyczne uwagi"
}

WAŻNE:
- Używaj TYLKO prawdziwych nazw roślin z listy powyżej lub podobnych
- Plan minimum 1200 znaków
- JSON bez markdown code blocks, bez dodatkowych znaków`;
}

/**
 * Builds user message from user input
 */
function buildUserMessage(userInput: string): string {
  return `OCZEKIWANIA UŻYTKOWNIKA:
${userInput}`;
}
export const POST: APIRoute = async ({ request, locals }) => {
  // Step 1: Authentication – tylko user z getUser() (zweryfikowany z serwerem Auth)
  if (!locals.user) {
    const errorResponse: ErrorResponseDTO = {
      error: "Unauthorized",
      code: "AUTH_REQUIRED",
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userId = locals.user.id;

  // Step 2: Parse and validate request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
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

  // Step 6: Check rate limit (application-level)
  const rateLimit = checkRateLimit(userId);
  if (!rateLimit.allowed) {
    const hoursUntilReset = rateLimit.retryAfter ? Math.ceil((rateLimit.retryAfter || 0) / 3600) : 24;
    const errorResponse: ErrorResponseDTO = {
      error: `Dzienny limit generowania planów został przekroczony (maksymalnie 10 planów dziennie). Spróbuj ponownie za ${hoursUntilReset} ${hoursUntilReset === 1 ? "godzinę" : "godzin"}.`,
      code: "RATE_LIMIT_EXCEEDED",
      details: {
        source: "app",
        retry_after: rateLimit.retryAfter,
        limit: 10,
        period: "day",
      },
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 429,
      headers: {
        "Content-Type": "application/json",
        "Retry-After": String(rateLimit.retryAfter || 86400), // 24 hours in seconds
      },
    });
  }

  // Step 7: Generate plan using OpenRouter API
  // Na Cloudflare Pages zmienne z dashboardu (Production/Preview) są w runtime; import.meta.env
  // jest ustawiane przy buildzie i może być puste. Priorytet: runtime.env, potem import.meta.env.
  const runtimeEnv = (locals as unknown as { runtime?: { env?: Record<string, string | undefined> } }).runtime?.env;
  const openRouterApiKey = runtimeEnv?.OPENROUTER_API_KEY ?? import.meta.env.OPENROUTER_API_KEY;
  const openRouterModel =
    runtimeEnv?.OPENROUTER_MODEL ?? import.meta.env.OPENROUTER_MODEL ?? "google/gemini-2.0-flash-exp:free";

  try {
    const openRouterService = new OpenRouterService({ apiKey: openRouterApiKey });

    const systemMessage = buildSystemMessage(profile);
    const userMessage = buildUserMessage(user_input.trim());

    // Try with response_format first (for models that support it)
    let response;
    try {
      response = await openRouterService.chat({
        messages: [
          { role: "system", content: systemMessage },
          { role: "user", content: userMessage },
        ],
        model: openRouterModel,
        responseFormat: {
          type: "json_schema",
          json_schema: {
            name: "garden_plan",
            strict: true,
            schema: {
              type: "object",
              properties: {
                title: {
                  type: "string",
                  minLength: 3,
                  maxLength: 100,
                },
                plan: {
                  type: "string",
                },
              },
              required: ["title", "plan"],
              additionalProperties: false,
            },
          },
        },
        modelParams: {
          temperature: 0.7,
          max_tokens: 3000, // Increased for detailed plans with all sections
        },
      });
    } catch (formatError) {
      // Przy 429 (rate limit) lub 402 (quota) nie ponawiamy — drugie żądanie też by się nie udało.
      // Od razu przekazujemy błąd do zewnętrznego catch, który zwróci 429 z czytelnym komunikatem.
      if (formatError instanceof OpenRouterRateLimitError || formatError instanceof OpenRouterQuotaError) {
        throw formatError;
      }
      // To samo dla timeout, auth, server — ponowienie bez response_format nic nie da.
      if (formatError instanceof OpenRouterError && !(formatError instanceof OpenRouterValidationError)) {
        throw formatError;
      }
      // Tylko przy OpenRouterValidationError (np. 400 – model nie obsługuje json_schema)
      // ponawiamy bez response_format.
      // eslint-disable-next-line no-console
      console.warn(
        "Response format not supported, trying without it:",
        formatError instanceof Error ? formatError.message : "Unknown error"
      );

      response = await openRouterService.chat({
        messages: [
          { role: "system", content: systemMessage },
          { role: "user", content: userMessage },
        ],
        model: openRouterModel,
        modelParams: {
          temperature: 0.7,
          max_tokens: 3000, // Increased for detailed plans with all sections
        },
      });
    }

    // Parse JSON from response content
    // For thinking models, content might be in reasoning field or at the end of reasoning
    // Try to extract JSON from response (in case AI adds extra text or markdown code blocks)
    let planData: { title?: string; tytuł?: string; plan?: string | Record<string, unknown> };

    // Helper: escape unescaped literal newlines inside JSON string values (LLMs often emit these)
    const escapeNewlinesInJsonStrings = (raw: string): string => {
      let out = "";
      let i = 0;
      let inString = false;
      let escapeNext = false;
      while (i < raw.length) {
        const c = raw[i];
        if (escapeNext) {
          out += c;
          escapeNext = false;
          i++;
          continue;
        }
        if (!inString) {
          if (c === '"') inString = true;
          out += c;
          i++;
          continue;
        }
        if (c === "\\") {
          escapeNext = true;
          out += c;
          i++;
          continue;
        }
        if (c === '"') {
          inString = false;
          out += c;
          i++;
          continue;
        }
        if (c === "\n") {
          out += "\\n";
          i++;
          continue;
        }
        if (c === "\r") {
          out += "\\r";
          i++;
          continue;
        }
        out += c;
        i++;
      }
      return out;
    };

    // Helper function to extract JSON from text
    const extractJSON = (
      text: string
    ): { title?: string; tytuł?: string; plan?: string | Record<string, unknown> } | null => {
      // Remove markdown code blocks only at the very start/end (avoid touching content inside strings)
      let cleanedText = text
        .replace(/^\s*```(?:json)?\s*\n?/i, "")
        .replace(/\n?```\s*$/, "")
        .trim();
      cleanedText = cleanedText.replace(/^\s+|\s+$/g, "");

      // LLMs sometimes put literal newlines inside JSON strings; escape them so JSON.parse works
      cleanedText = escapeNewlinesInJsonStrings(cleanedText);

      // First, try direct JSON parse
      try {
        return JSON.parse(cleanedText);
      } catch {
        // If direct parse fails, try to extract JSON from text
        // Look for JSON object that starts with { and try to find complete structure
        const jsonStart = cleanedText.indexOf("{");
        if (jsonStart === -1) {
          return null;
        }

        // Try to find the matching closing brace
        let braceCount = 0;
        let jsonEnd = -1;
        for (let i = jsonStart; i < cleanedText.length; i++) {
          if (cleanedText[i] === "{") braceCount++;
          if (cleanedText[i] === "}") braceCount--;
          if (braceCount === 0) {
            jsonEnd = i + 1;
            break;
          }
        }

        if (jsonEnd > jsonStart) {
          try {
            const jsonStr = cleanedText.substring(jsonStart, jsonEnd);
            const parsed = JSON.parse(jsonStr);
            // Validate it has the expected structure
            if (parsed.title || parsed.plan || parsed.tytuł) {
              return parsed;
            }
          } catch {
            // Continue to fallback
          }
        } else {
          // JSON might be incomplete (cut off), try to fix it
          // Look for incomplete JSON structure and try to complete it
          const incompleteJson = cleanedText.substring(jsonStart);
          // Check if we have at least title and partial plan
          if (incompleteJson.includes('"title"') && incompleteJson.includes('"plan"')) {
            try {
              // Try to find where plan string starts and add closing quotes/braces if missing
              const planStart = incompleteJson.indexOf('"plan"');
              if (planStart !== -1) {
                // Find the opening quote after "plan":
                const valueStart = incompleteJson.indexOf('"', planStart + 6);
                if (valueStart !== -1) {
                  // Try to complete the JSON by adding closing quote and brace
                  let fixedJson = incompleteJson;
                  // If it doesn't end with ", add it
                  if (!fixedJson.trim().endsWith('"')) {
                    fixedJson = fixedJson.trim() + '"';
                  }
                  // If it doesn't end with }, add it
                  if (!fixedJson.trim().endsWith("}")) {
                    fixedJson = fixedJson.trim() + "\n}";
                  }
                  try {
                    const parsed = JSON.parse(fixedJson);
                    if (parsed.title || parsed.plan || parsed.tytuł) {
                      // eslint-disable-next-line no-console
                      console.warn("Used incomplete JSON response (was cut off)");
                      return parsed;
                    }
                  } catch {
                    // Failed to fix, continue to fallback
                  }
                }
              }
            } catch {
              // Continue to fallback
            }
          }
        }

        // Fallback: try regex matching (less reliable but might work for incomplete JSON)
        const jsonMatches = cleanedText.match(/\{[\s\S]*\}/g);
        if (jsonMatches && jsonMatches.length > 0) {
          // Try the last match (most likely to be the final answer)
          for (let i = jsonMatches.length - 1; i >= 0; i--) {
            try {
              const parsed = JSON.parse(jsonMatches[i]);
              // Validate it has the expected structure
              if (parsed.title || parsed.plan || parsed.tytuł) {
                return parsed;
              }
            } catch {
              // Continue to next match
            }
          }
        }
        return null;
      }
    };

    try {
      const extracted = extractJSON(response.content);
      if (extracted) {
        planData = extracted;
      } else {
        throw new Error("No valid JSON found in response");
      }
    } catch (parseError) {
      // eslint-disable-next-line no-console
      console.error("Failed to parse OpenRouter response:", {
        userId: userId,
        timestamp: new Date().toISOString(),
        error: parseError instanceof Error ? parseError.message : "Unknown error",
        rawContent: response.content.substring(0, 1000), // First 1000 chars for debugging
        contentLength: response.content.length,
      });

      const errorResponse: ErrorResponseDTO = {
        error: "Invalid response format from AI. Please try again.",
        code: "AI_INVALID_RESPONSE",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Normalize field names (handle both "title"/"tytuł" and "plan")
    if (planData.tytuł && !planData.title) {
      planData.title = planData.tytuł;
    }

    // Handle different plan structures
    // Plan can be a string (expected) or an object (convert to markdown)
    let planContent: string;
    if (typeof planData.plan === "string") {
      planContent = planData.plan;
      // If plan seems incomplete (ends abruptly), log warning but use what we have
      if (
        planContent.length > 0 &&
        !planContent.trim().endsWith(".") &&
        !planContent.trim().endsWith("!") &&
        !planContent.trim().endsWith("?")
      ) {
        // Check if it ends mid-sentence (common when response is cut off)
        const lastChar = planContent.trim().slice(-1);
        if (lastChar && lastChar.match(/[a-ząćęłńóśźż]/i)) {
          // Plan might be incomplete, but use what we have
          // eslint-disable-next-line no-console
          console.warn("Plan might be incomplete (ends mid-sentence)");
        }
      }
    } else if (typeof planData.plan === "object" && planData.plan !== null) {
      // Convert plan object to markdown format
      const planObj = planData.plan as Record<string, unknown>;
      const sections: string[] = [];

      if (Array.isArray(planObj.rośliny) || Array.isArray(planObj.rosliny)) {
        const plants = (planObj.rośliny || planObj.rosliny) as string[];
        sections.push("## Rekomendowane Rośliny\n\n" + plants.map((p, i) => `${i + 1}. ${p}`).join("\n"));
      }

      if (planObj.uploznijanie || planObj.układ) {
        sections.push(`## Układ Nasadzeń\n\n${planObj.uploznijanie || planObj.układ}`);
      }

      if (planObj.pełnrather || planObj.pielęgnacja) {
        sections.push(`## Wskazówki Pielęgnacyjne\n\n${planObj.pełnrather || planObj.pielęgnacja}`);
      }

      if (planObj.harmonogram) {
        sections.push(`## Harmonogram Prac Sezonowych\n\n${planObj.harmonogram}`);
      }

      // If no sections were created, stringify the whole object
      planContent = sections.length > 0 ? sections.join("\n\n") : JSON.stringify(planObj, null, 2);
    } else {
      planContent = "";
    }

    // Validate parsed data
    if (!planData.title || !planContent) {
      const errorResponse: ErrorResponseDTO = {
        error: "Invalid response format: missing title or plan field.",
        code: "AI_INVALID_RESPONSE",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    const result: GeneratePlanResponseDTO = {
      title: planData.title.trim(),
      plan: planContent.trim(),
    };

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    // Handle OpenRouter-specific errors
    if (error instanceof OpenRouterConfigError) {
      // eslint-disable-next-line no-console
      console.error("OpenRouter configuration error:", {
        userId: userId,
        timestamp: new Date().toISOString(),
        error: error.message,
      });

      const errorResponse: ErrorResponseDTO = {
        error: "AI service is not configured. Please contact support.",
        code: "AI_CONFIG_ERROR",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (error instanceof OpenRouterTimeoutError) {
      const errorResponse: ErrorResponseDTO = {
        error: "Request timeout. Please try again with a shorter description.",
        code: "AI_TIMEOUT",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 504,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (error instanceof OpenRouterRateLimitError) {
      // eslint-disable-next-line no-console
      console.error("OpenRouter 429 (rate limit):", {
        userId,
        model: openRouterModel,
        message: error.message,
        retryAfter: error.retryAfter,
        timestamp: new Date().toISOString(),
      });
      const retryAfterMinutes = error.retryAfter ? Math.ceil((error.retryAfter || 0) / 60) : 5;
      const errorResponse: ErrorResponseDTO = {
        error: `Limit żądań do usługi AI (OpenRouter) został przekroczony. Spróbuj ponownie za ${retryAfterMinutes} ${retryAfterMinutes === 1 ? "minutę" : "minut"}.`,
        code: "RATE_LIMIT_EXCEEDED",
        details: {
          source: "openrouter",
          retry_after: error.retryAfter,
          model: openRouterModel,
          hint: "Przy wykupionych kredytach ustaw OPENROUTER_MODEL=google/gemini-2.0-flash-exp (bez :free).",
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 429,
        headers: {
          "Content-Type": "application/json",
          "Retry-After": String(error.retryAfter || 300), // 5 minutes default
        },
      });
    }

    if (error instanceof OpenRouterAuthError) {
      // eslint-disable-next-line no-console
      console.error("OpenRouter API key issue:", {
        userId: userId,
        timestamp: new Date().toISOString(),
        error: error.message,
      });

      const errorResponse: ErrorResponseDTO = {
        error: "AI service configuration error.",
        code: "AI_CONFIG_ERROR",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (error instanceof OpenRouterQuotaError) {
      // eslint-disable-next-line no-console
      console.error("OpenRouter quota exceeded:", {
        userId: userId,
        timestamp: new Date().toISOString(),
        error: error.message,
      });

      const errorResponse: ErrorResponseDTO = {
        error: "AI service quota exceeded. Please contact support.",
        code: "AI_QUOTA_EXCEEDED",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (error instanceof OpenRouterError) {
      // eslint-disable-next-line no-console
      console.error("OpenRouter error:", {
        userId: userId,
        timestamp: new Date().toISOString(),
        error: error.message,
        code: error.code,
        statusCode: error.statusCode,
      });

      const errorResponse: ErrorResponseDTO = {
        error: "Failed to generate plan. Please try again.",
        code: "AI_GENERATION_FAILED",
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Handle unexpected errors
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    // eslint-disable-next-line no-console
    console.error("Unexpected AI generation error:", {
      userId: userId,
      timestamp: new Date().toISOString(),
      error: errMsg,
    });

    const errorResponse: ErrorResponseDTO = {
      error: "Failed to generate plan. Please try again.",
      code: "AI_GENERATION_FAILED",
      ...(import.meta.env.DEV && { details: { message: errMsg } }),
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
};
