import { defineConfig } from "vitest/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Vitest configuration for unit testing
 *
 * Configured for:
 * - TypeScript with path aliases (@/*)
 * - Node.js environment (for service tests)
 * - Coverage reporting
 * - Test file patterns
 */
export default defineConfig({
  test: {
    // Enable globals (describe, it, expect, etc. available without import)
    globals: true,

    // Use Node.js environment for service/utility tests
    environment: "node",

    // Test file patterns
    include: ["src/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}"],

    // Exclude patterns
    exclude: ["node_modules", "dist", ".astro", ".idea", ".git", ".cache"],

    // Coverage configuration
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        "dist/",
        ".astro/",
        "**/*.d.ts",
        "**/*.config.*",
        "**/types.ts",
        "**/database.types.ts",
        "**/*.test.{ts,tsx}",
        "**/*.spec.{ts,tsx}",
      ],
    },

    // Test timeout (30 seconds)
    testTimeout: 30000,

    // Setup files (if needed in the future)
    // setupFiles: ['./src/test/setup.ts'],
  },

  // Resolve path aliases (matching tsconfig.json)
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
