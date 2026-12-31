import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("local GPX never leaves the page", async ({ page }) => {
  const logs: string[] = [],
    requests: string[] = [];
  page.on("console", (msg) => logs.push(msg.text()));
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  await page.route("**/*", (route) => {
    requests.push(route.request().url());
    return route.abort();
  });
  await page.locator("input[type=file]").setInputFiles({
    name: "canary.gpx",
    mimeType: "application/xml",
    buffer: Buffer.from(
      readFileSync("fixtures/hill.gpx", "utf8")
        .replace("<trk>", "<trk><name>canary</name>")
        .replaceAll('lat="0"', 'lat="0.00000123"'),
    ),
  });
  await page.getByRole("button", { name: "Create soundtrack" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.getByText("Try another run").click();
  expect(requests).toEqual([]);
  expect(logs.join(" ")).not.toMatch(/canary|00000123/);
  expect(
    await page.evaluate(
      () =>
        localStorage.length + sessionStorage.length + document.cookie.length,
    ),
  ).toBe(0);
});
