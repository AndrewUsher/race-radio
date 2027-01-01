import { test, expect } from "@playwright/test";
test("cold start and repeated 50k track replacement", async ({ browser }) => {
  test.skip(!process.env.PROFILE, "Opt in with PROFILE=1");
  test.setTimeout(180000);
  const cold = [],
    stress = [];
  for (let i = 0; i < 5; i++) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const start = Date.now();
    await page.goto("/");
    await page.getByText("Park loop").tap();
    await page.getByRole("button", { name: "Create soundtrack" }).tap();
    await page.getByRole("button", { name: "Play", exact: true }).tap();
    await page.waitForFunction(
      () =>
        Number(
          document.querySelector("input[type=range]")?.getAttribute("value"),
        ) > 0,
    );
    cold.push(Date.now() - start);
    await page.close();
  }
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  await page.goto("/");
  const buffer = Buffer.from(
    "<gpx><trk><trkseg>" +
      Array.from(
        { length: 50000 },
        (_, i) =>
          '<trkpt lat="0" lon="' +
          (i * 0.00003).toFixed(5) +
          '"><time>' +
          new Date(1700000000000 + i * 1000).toISOString() +
          "</time></trkpt>",
      ).join("") +
      "</trkseg></trk></gpx>",
  );
  for (let i = 0; i < 3; i++) {
    const start = Date.now();
    await page
      .locator("input[type=file]")
      .setInputFiles({ name: "stress.gpx", mimeType: "text/xml", buffer });
    await expect(page.getByText("103.64 mi")).toBeVisible({ timeout: 30000 });
    stress.push(Date.now() - start);
    await page.getByRole("button", { name: "Create soundtrack" }).tap();
    await page.getByRole("button", { name: "Play", exact: true }).tap();
    const fps = await page.evaluate(async () => {
      const start = performance.now();
      for (let n = 0; n < 60; n++) await new Promise(requestAnimationFrame);
      return 60000 / (performance.now() - start);
    });
    console.log("fps", Math.round(fps));
    for (const ext of ["PNG", "WAV"]) {
      const download = page.waitForEvent("download");
      await page.getByText("Download " + ext).tap();
      await (await download).delete();
    }
    await page.getByText("Try another run").tap();
  }
  console.log({ cold, stress });
  await page.close();
  expect(cold.filter((ms) => ms < 30000).length).toBeGreaterThanOrEqual(4);
});
