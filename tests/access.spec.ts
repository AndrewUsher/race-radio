import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("keyboard, reduced motion and narrow layout", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  async function audit() {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
      [],
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
  await audit();
  await page.getByRole("button", { name: /Park loop/ }).press("Enter");
  await page.getByRole("button", { name: "Create soundtrack" }).press("Enter");
  await expect(
    page.getByRole("heading", { name: "Your soundtrack" }),
  ).toBeVisible();
  await audit();
  await expect(page.locator(".art circle").first()).toHaveAttribute(
    "visibility",
    "visible",
  );
  await page.getByRole("slider", { name: "Seek" }).press("ArrowRight");
  await page.getByRole("checkbox").press("Space");
  await page.getByText("Try another run").press("Enter");
  await expect(page.getByText("Choose GPX")).toBeVisible();
});
