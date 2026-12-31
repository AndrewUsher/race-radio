import { test, expect } from "@playwright/test";
test("release smoke against selected HTTPS origin", async ({ page }) => {
  const origin = process.env.SMOKE_ORIGIN;
  test.skip(!origin, "Requires a deployed candidate");
  if (
    !origin ||
    new URL(origin).origin !== origin ||
    !origin.startsWith("https://")
  )
    throw Error("Select an HTTPS origin");
  const response = await page.goto(origin);
  expect(response?.status()).toBe(200);
  expect(response?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  expect(response?.headers()["x-robots-tag"] ?? "").not.toMatch(/noindex/);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    origin + "/",
  );
  await expect(page.locator("meta[property='og:image']")).toHaveAttribute(
    "content",
    origin + "/social.png",
  );
  await page.getByText("Park loop").click();
  await page.getByRole("button", { name: "Create soundtrack" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect
    .poll(async () => Number(await page.getByLabel("Seek").inputValue()))
    .toBeGreaterThan(0);
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  for (const format of ["WAV", "PNG"]) {
    const pending = page.waitForEvent("download");
    await page.getByText("Download " + format).click();
    expect(await (await pending).failure()).toBeNull();
  }
  await page.getByText("Try another run").click();
  await expect(page.getByText("Choose GPX")).toBeVisible();
});
