import { test, expect } from "@playwright/test";
test("landing", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Race Radio/);
});
