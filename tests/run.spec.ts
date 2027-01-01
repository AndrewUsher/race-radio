import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("landing", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Race Radio/);
  for (const name of [
    "Park loop",
    "Ridge run",
    "Long climb",
    "Long descent",
    "Climbing repeats",
  ])
    await expect(
      page.getByRole("button", { name: new RegExp(name) }),
    ).toBeVisible();
});
test("drop, recover, listen, save and replace", async ({ page }) => {
  await page.goto("/");
  await page.locator("input[type=file]").setInputFiles({
    name: "bad.gpx",
    mimeType: "text/xml",
    buffer: Buffer.from("<gpx>"),
  });
  await expect(page.getByRole("alert")).toContainText("timestamps");
  await page.locator("main").evaluate(
    (main, xml) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File([xml], "hill.gpx"));
      main.dispatchEvent(
        new DragEvent("drop", {
          dataTransfer,
          bubbles: true,
          cancelable: true,
        }),
      );
    },
    readFileSync("fixtures/hill.gpx", "utf8"),
  );
  await page.getByRole("button", { name: "Create soundtrack" }).click();
  const play = page.getByRole("button", { name: "Play", exact: true });
  await play.click();
  const slider = page.getByRole("slider", { name: "Seek" });
  await expect
    .poll(async () => Number(await slider.inputValue()))
    .toBeGreaterThan(0.1);
  await page.getByRole("button", { name: "Pause" }).click();
  await slider.press("End");
  await expect(page.locator("strong")).toHaveText("Finish");
  await page.getByRole("button", { name: "Replay" }).click();
  await expect
    .poll(async () => Number(await slider.inputValue()))
    .toBeLessThan(3);
  await page.getByRole("slider", { name: "Volume" }).press("Home");
  async function save(ext: string) {
    const pending = page.waitForEvent("download");
    await page.getByText("Download " + ext).click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe("race-radio." + ext.toLowerCase());
    return readFileSync(await file.path());
  }
  const audio = await save("WAV");
  expect(audio.toString("ascii", 0, 4)).toBe("RIFF");
  expect(audio.readUInt32LE(24)).toBe(44100);
  expect(audio.readUInt32LE(40)).toBe(audio.length - 44);
  expect(audio.length).toBeGreaterThan(56 * 44100 * 4);
  expect(audio.subarray(44).some((x) => x > 0)).toBeTruthy();
  const image = await save("PNG");
  expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([
    2700, 4800,
  ]);
  await page.getByRole("checkbox").check();
  expect((await save("PNG")).equals(image)).toBeFalsy();
  await page.getByText("Try another run").click();
  await page.getByText("Ridge run").click();
  await page.getByRole("button", { name: "Create soundtrack" }).click();
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await expect(play).toBeVisible();
});
