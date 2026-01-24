import { test, expect } from "@playwright/test";

/**
 * Example E2E test
 *
 * This is a basic example test to verify Playwright is working correctly.
 * Replace this with your actual test scenarios.
 */
test.describe("Example E2E Test", () => {
  test("should load the homepage", async ({ page }) => {
    // Arrange & Act
    await page.goto("/");

    // Assert - wait for page to load and check title
    await expect(page).toHaveTitle(/GardenPlanner AI/i);
  });

  test("should navigate to login page", async ({ page }) => {
    // Arrange & Act
    await page.goto("/");
    await page.click('a[href="/login"]');

    // Assert
    await expect(page).toHaveURL(/.*login/);
  });
});
