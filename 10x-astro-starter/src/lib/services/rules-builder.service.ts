import type { CompleteProfile } from "@/types";

/**
 * RulesBuilderService
 *
 * Service responsible for generating AI prompt rules/content based on user profile.
 * Transforms user profile data into structured instructions for AI garden plan generation.
 */
export class RulesBuilderService {
  /**
   * Maps climate zone codes to Polish descriptions
   */
  private readonly climateZoneMap: Record<string, string> = {
    "5a": "strefa 5a (bardzo zimna)",
    "5b": "strefa 5b (zimna)",
    "6a": "strefa 6a (umiarkowana)",
    "6b": "strefa 6b (umiarkowana-ciepła)",
    "7a": "strefa 7a (ciepła)",
    "7b": "strefa 7b (bardzo ciepła)",
  };

  /**
   * Maps sunlight options to Polish descriptions
   */
  private readonly sunlightMap: Record<string, string> = {
    full_sun: "pełne słońce",
    partial_shade: "półcień",
    full_shade: "pełny cień",
  };

  /**
   * Maps soil types to Polish descriptions
   */
  private readonly soilTypeMap: Record<string, string> = {
    clay: "gliniasta",
    sandy: "piaszczysta",
    loam: "gliniasto-piaszczysta",
    universal: "uniwersalna",
  };

  /**
   * Maps garden sizes to Polish descriptions
   */
  private readonly gardenSizeMap: Record<string, string> = {
    small: "mały (do 50m²)",
    medium: "średni (50-200m²)",
    large: "duży (powyżej 200m²)",
  };

  /**
   * Generates rules content for AI prompt based on user profile.
   *
   * Business Rules:
   * - Profile must be complete (all required fields filled)
   * - All enum values must be valid and mapped correctly
   * - Generated content must include all profile information
   * - Content must be in Polish language
   * - Content must include recommended plants list
   * - Content must specify minimum plan length (1200 characters)
   * - Content must specify JSON response format requirements
   *
   * @param profile - Complete user profile with all required fields
   * @returns Generated rules content as string
   * @throws Error if profile is incomplete or contains invalid values
   *
   * @example
   * ```ts
   * const service = new RulesBuilderService();
   * const rules = service.generateRulesContent({
   *   id: "user-id",
   *   climate_zone: "6a",
   *   sunlight: "full_sun",
   *   soil_type: "loam",
   *   garden_size: "medium",
   *   // ... other profile fields
   * });
   * ```
   */
  generateRulesContent(profile: CompleteProfile): string {
    // Validate profile completeness
    if (!this.isProfileValid(profile)) {
      throw new Error("Profile is incomplete or contains invalid values");
    }

    // Get mapped values
    const climateZone = this.getClimateZoneDescription(profile.climate_zone);
    const sunlight = this.getSunlightDescription(profile.sunlight);
    const soilType = this.getSoilTypeDescription(profile.soil_type);
    const gardenSize = this.getGardenSizeDescription(profile.garden_size);

    // Build rules content
    return `Jesteś ekspertem od ogrodów w Polsce. Stwórz praktyczny plan ogrodu.

PROFIL: Strefa ${climateZone}, ${sunlight}, gleba ${soilType}, ${gardenSize}

POPULARNE ROŚLINY DO UŻYCIA (używaj tylko tych lub podobnych prawdziwych nazw):
- Drzewa: klon (Acer), brzoza (Betula), sosna (Pinus), wiśnia (Prunus), jabłoń (Malus)
- Krzewy: azalia (Rhododendron), hortensja (Hydrangea), bukszpan (Buxus), tuja (Thuja), róża (Rosa)
- Byliny: lawenda (Lavandula), hosta (Hosta), funkia (Hosta), irys (Iris), liliowiec (Hemerocallis)
- Pnącza: bluszcz (Hedera), winobluszcz (Parthenocissus), wisteria (Wisteria)
- Wodne: grzybienie (Nymphaea), tatarak (Acorus), pałka (Typha)

ODPOWIEDŹ (TYLKO JSON, bez markdown):
{
  "title": "Krótki tytuł planu",
  "plan": "## Rekomendowane Rośliny\\n\\n1. [Prawdziwa nazwa polska] ([Prawdziwa nazwa łacińska]) - wysokość, okres kwitnienia\\n2. ...\\n\\n## Rozmieszczenie\\n\\nKonkretny układ z odległościami\\n\\n## Pielęgnacja\\n\\nSzczegółowe instrukcje\\n\\n## Harmonogram\\n\\nZadania sezonowe\\n\\n## Dodatkowe Wskazówki\\n\\nPraktyczne uwagi"
}

WAŻNE:
- Używaj TYLKO prawdziwych nazw roślin z listy powyżej lub podobnych
- Plan minimum 1200 znaków
- JSON bez markdown code blocks, bez dodatkowych znaków`;
  }

  /**
   * Validates that profile is complete and contains valid values
   */
  private isProfileValid(profile: CompleteProfile): boolean {
    return (
      !!profile.climate_zone &&
      !!profile.sunlight &&
      !!profile.soil_type &&
      !!profile.garden_size &&
      this.isValidClimateZone(profile.climate_zone) &&
      this.isValidSunlight(profile.sunlight) &&
      this.isValidSoilType(profile.soil_type) &&
      this.isValidGardenSize(profile.garden_size)
    );
  }

  /**
   * Checks if climate zone is valid
   */
  private isValidClimateZone(zone: string): boolean {
    return zone in this.climateZoneMap;
  }

  /**
   * Checks if sunlight option is valid
   */
  private isValidSunlight(sunlight: string): boolean {
    return sunlight in this.sunlightMap;
  }

  /**
   * Checks if soil type is valid
   */
  private isValidSoilType(soilType: string): boolean {
    return soilType in this.soilTypeMap;
  }

  /**
   * Checks if garden size is valid
   */
  private isValidGardenSize(gardenSize: string): boolean {
    return gardenSize in this.gardenSizeMap;
  }

  /**
   * Gets Polish description for climate zone
   */
  private getClimateZoneDescription(zone: string): string {
    const description = this.climateZoneMap[zone];
    if (!description) {
      throw new Error(`Invalid climate zone: ${zone}`);
    }
    return description;
  }

  /**
   * Gets Polish description for sunlight option
   */
  private getSunlightDescription(sunlight: string): string {
    const description = this.sunlightMap[sunlight];
    if (!description) {
      throw new Error(`Invalid sunlight option: ${sunlight}`);
    }
    return description;
  }

  /**
   * Gets Polish description for soil type
   */
  private getSoilTypeDescription(soilType: string): string {
    const description = this.soilTypeMap[soilType];
    if (!description) {
      throw new Error(`Invalid soil type: ${soilType}`);
    }
    return description;
  }

  /**
   * Gets Polish description for garden size
   */
  private getGardenSizeDescription(gardenSize: string): string {
    const description = this.gardenSizeMap[gardenSize];
    if (!description) {
      throw new Error(`Invalid garden size: ${gardenSize}`);
    }
    return description;
  }
}
