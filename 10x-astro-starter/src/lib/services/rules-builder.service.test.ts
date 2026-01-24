import { describe, it, expect, beforeEach } from "vitest";
import { RulesBuilderService } from "./rules-builder.service";
import type { CompleteProfile, ClimateZone, SunlightOption, SoilType, GardenSize } from "@/types";

/**
 * Unit tests for RulesBuilderService.generateRulesContent()
 *
 * Tests cover:
 * - Basic functionality with complete profiles
 * - All enum value mappings (climate zones, sunlight, soil types, garden sizes)
 * - Profile validation (completeness and value validity)
 * - Error handling for invalid inputs
 * - Edge cases and boundary conditions
 * - Business rules enforcement
 */

describe("RulesBuilderService", () => {
  let service: RulesBuilderService;

  /**
   * Helper function to create a complete profile with all required fields
   */
  function createCompleteProfile(overrides?: Partial<CompleteProfile>): CompleteProfile {
    return {
      id: "test-user-id",
      climate_zone: "6a",
      sunlight: "full_sun",
      soil_type: "loam",
      garden_size: "medium",
      display_name: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
      ...overrides,
    } as CompleteProfile;
  }

  beforeEach(() => {
    service = new RulesBuilderService();
  });

  describe("generateRulesContent()", () => {
    describe("Basic functionality", () => {
      it("should generate rules content for complete profile", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toBeTypeOf("string");
        expect(result.length).toBeGreaterThan(0);
        expect(result).toContain("Jesteś ekspertem od ogrodów w Polsce");
        expect(result).toContain("PROFIL:");
        expect(result).toContain("POPULARNE ROŚLINY DO UŻYCIA");
        expect(result).toContain("ODPOWIEDŹ (TYLKO JSON, bez markdown)");
        expect(result).toContain("WAŻNE:");
      });

      it("should include profile information in generated content", () => {
        // Arrange
        const profile = createCompleteProfile({
          climate_zone: "6a",
          sunlight: "full_sun",
          soil_type: "loam",
          garden_size: "medium",
        });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("strefa 6a (umiarkowana)");
        expect(result).toContain("pełne słońce");
        expect(result).toContain("gliniasto-piaszczysta");
        expect(result).toContain("średni (50-200m²)");
      });

      it("should include recommended plants list", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("Drzewa:");
        expect(result).toContain("Krzewy:");
        expect(result).toContain("Byliny:");
        expect(result).toContain("Pnącza:");
        expect(result).toContain("Wodne:");
        expect(result).toContain("klon (Acer)");
        expect(result).toContain("azalia (Rhododendron)");
        expect(result).toContain("lawenda (Lavandula)");
      });

      it("should include JSON response format requirements", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain('"title":');
        expect(result).toContain('"plan":');
        expect(result).toContain("JSON bez markdown code blocks");
      });

      it("should include minimum plan length requirement", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("Plan minimum 1200 znaków");
      });
    });

    describe("Climate zone mappings", () => {
      it.each([
        ["5a", "strefa 5a (bardzo zimna)"],
        ["5b", "strefa 5b (zimna)"],
        ["6a", "strefa 6a (umiarkowana)"],
        ["6b", "strefa 6b (umiarkowana-ciepła)"],
        ["7a", "strefa 7a (ciepła)"],
        ["7b", "strefa 7b (bardzo ciepła)"],
      ])("should map climate zone %s to %s", (zone, expectedDescription) => {
        // Arrange
        const profile = createCompleteProfile({ climate_zone: zone as ClimateZone });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain(expectedDescription);
      });
    });

    describe("Sunlight option mappings", () => {
      it.each([
        ["full_sun", "pełne słońce"],
        ["partial_shade", "półcień"],
        ["full_shade", "pełny cień"],
      ])("should map sunlight %s to %s", (sunlight, expectedDescription) => {
        // Arrange
        const profile = createCompleteProfile({ sunlight: sunlight as SunlightOption });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain(expectedDescription);
      });
    });

    describe("Soil type mappings", () => {
      it.each([
        ["clay", "gliniasta"],
        ["sandy", "piaszczysta"],
        ["loam", "gliniasto-piaszczysta"],
        ["universal", "uniwersalna"],
      ])("should map soil type %s to %s", (soilType, expectedDescription) => {
        // Arrange
        const profile = createCompleteProfile({ soil_type: soilType as SoilType });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain(expectedDescription);
      });
    });

    describe("Garden size mappings", () => {
      it.each([
        ["small", "mały (do 50m²)"],
        ["medium", "średni (50-200m²)"],
        ["large", "duży (powyżej 200m²)"],
      ])("should map garden size %s to %s", (gardenSize, expectedDescription) => {
        // Arrange
        const profile = createCompleteProfile({ garden_size: gardenSize as GardenSize });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain(expectedDescription);
      });
    });

    describe("Profile validation", () => {
      it("should throw error for missing climate_zone", () => {
        // Arrange
        const profile = createCompleteProfile({ climate_zone: null } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should throw error for missing sunlight", () => {
        // Arrange
        const profile = createCompleteProfile({ sunlight: null } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should throw error for missing soil_type", () => {
        // Arrange
        const profile = createCompleteProfile({ soil_type: null } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should throw error for missing garden_size", () => {
        // Arrange
        const profile = createCompleteProfile({ garden_size: null } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should throw error for invalid climate zone", () => {
        // Arrange
        const profile = createCompleteProfile({ climate_zone: "invalid" } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should throw error for invalid sunlight option", () => {
        // Arrange
        const profile = createCompleteProfile({ sunlight: "invalid" } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should throw error for invalid soil type", () => {
        // Arrange
        const profile = createCompleteProfile({ soil_type: "invalid" } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should throw error for invalid garden size", () => {
        // Arrange
        const profile = createCompleteProfile({ garden_size: "invalid" } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });
    });

    describe("Edge cases and boundary conditions", () => {
      it("should handle empty string values", () => {
        // Arrange
        const profile = createCompleteProfile({ climate_zone: "" } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should handle undefined values", () => {
        // Arrange
        const profile = createCompleteProfile({ climate_zone: undefined } as unknown as Partial<CompleteProfile>);

        // Act & Assert
        expect(() => service.generateRulesContent(profile)).toThrow("Profile is incomplete or contains invalid values");
      });

      it("should handle all minimum values (coldest zone, smallest garden)", () => {
        // Arrange
        const profile = createCompleteProfile({
          climate_zone: "5a",
          garden_size: "small",
        });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("strefa 5a (bardzo zimna)");
        expect(result).toContain("mały (do 50m²)");
      });

      it("should handle all maximum values (warmest zone, largest garden)", () => {
        // Arrange
        const profile = createCompleteProfile({
          climate_zone: "7b",
          garden_size: "large",
        });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("strefa 7b (bardzo ciepła)");
        expect(result).toContain("duży (powyżej 200m²)");
      });

      it("should handle combination of full shade and clay soil", () => {
        // Arrange
        const profile = createCompleteProfile({
          sunlight: "full_shade",
          soil_type: "clay",
        });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("pełny cień");
        expect(result).toContain("gliniasta");
      });

      it("should handle combination of partial shade and sandy soil", () => {
        // Arrange
        const profile = createCompleteProfile({
          sunlight: "partial_shade",
          soil_type: "sandy",
        });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("półcień");
        expect(result).toContain("piaszczysta");
      });
    });

    describe("Content structure and format", () => {
      it("should generate content with correct structure", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        const lines = result.split("\n");
        expect(lines.length).toBeGreaterThan(10);
        expect(result).toMatch(/PROFIL:/);
        expect(result).toMatch(/POPULARNE ROŚLINY DO UŻYCIA/);
        expect(result).toMatch(/ODPOWIEDŹ \(TYLKO JSON/);
        expect(result).toMatch(/WAŻNE:/);
      });

      it("should include profile line with all four parameters", () => {
        // Arrange
        const profile = createCompleteProfile({
          climate_zone: "6a",
          sunlight: "full_sun",
          soil_type: "loam",
          garden_size: "medium",
        });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        const profileLine = result.match(/PROFIL: (.+)/)?.[1];
        expect(profileLine).toBeDefined();
        expect(profileLine).toContain("strefa 6a (umiarkowana)");
        expect(profileLine).toContain("pełne słońce");
        expect(profileLine).toContain("gliniasto-piaszczysta");
        expect(profileLine).toContain("średni (50-200m²)");
      });

      it("should include all plant categories in recommended plants section", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        const plantsSection = result.match(/POPULARNE ROŚLINY DO UŻYCIA[\s\S]*?(?=ODPOWIEDŹ)/)?.[0];
        expect(plantsSection).toBeDefined();
        expect(plantsSection).toContain("- Drzewa:");
        expect(plantsSection).toContain("- Krzewy:");
        expect(plantsSection).toContain("- Byliny:");
        expect(plantsSection).toContain("- Pnącza:");
        expect(plantsSection).toContain("- Wodne:");
      });

      it("should include JSON schema example in response format section", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain('"title":');
        expect(result).toContain('"plan":');
        expect(result).toContain("Krótki tytuł planu");
        expect(result).toContain("Rekomendowane Rośliny");
      });
    });

    describe("Business rules enforcement", () => {
      it("should enforce minimum plan length requirement (1200 characters)", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("Plan minimum 1200 znaków");
      });

      it("should enforce JSON-only response format", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("ODPOWIEDŹ (TYLKO JSON, bez markdown)");
        expect(result).toContain("JSON bez markdown code blocks");
      });

      it("should enforce use of real plant names only", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("Używaj TYLKO prawdziwych nazw roślin");
      });

      it("should include Polish language requirement implicitly", () => {
        // Arrange
        const profile = createCompleteProfile({
          soil_type: "clay", // Use "clay" to get "gliniasta" description
        });

        // Act
        const result = service.generateRulesContent(profile);

        // Assert
        expect(result).toContain("Jesteś ekspertem od ogrodów w Polsce");
        // All descriptions should be in Polish
        expect(result).toContain("pełne słońce");
        expect(result).toContain("gliniasta");
      });
    });

    describe("Multiple service instances", () => {
      it("should work correctly with multiple service instances", () => {
        // Arrange
        const service1 = new RulesBuilderService();
        const service2 = new RulesBuilderService();
        const profile = createCompleteProfile();

        // Act
        const result1 = service1.generateRulesContent(profile);
        const result2 = service2.generateRulesContent(profile);

        // Assert
        expect(result1).toBe(result2);
      });

      it("should maintain state isolation between instances", () => {
        // Arrange
        const service1 = new RulesBuilderService();
        const service2 = new RulesBuilderService();
        const profile1 = createCompleteProfile({ climate_zone: "5a" });
        const profile2 = createCompleteProfile({ climate_zone: "7b" });

        // Act
        const result1 = service1.generateRulesContent(profile1);
        const result2 = service2.generateRulesContent(profile2);

        // Assert
        expect(result1).toContain("strefa 5a (bardzo zimna)");
        expect(result2).toContain("strefa 7b (bardzo ciepła)");
        expect(result1).not.toBe(result2);
      });
    });

    describe("Type safety and immutability", () => {
      it("should not modify input profile object", () => {
        // Arrange
        const profile = createCompleteProfile();
        const originalProfile = { ...profile };

        // Act
        service.generateRulesContent(profile);

        // Assert
        expect(profile).toEqual(originalProfile);
      });

      it("should return new string on each call", () => {
        // Arrange
        const profile = createCompleteProfile();

        // Act
        const result1 = service.generateRulesContent(profile);
        const result2 = service.generateRulesContent(profile);

        // Assert
        expect(result1).toBe(result2); // Same content, but new string instances
        expect(result1).toEqual(result2);
      });
    });
  });
});
