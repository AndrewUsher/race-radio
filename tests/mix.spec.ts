import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
test("both arrangements have headroom and an audible finish", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "Cross-engine downloads covered in run.spec",
  );
  await page.goto("/");
  const levels = [];
  for (const name of ["Park loop", "Ridge run"]) {
    await page.getByText(name).click();
    const pending = page.waitForEvent("download");
    await page.getByText("Download WAV").click();
    const audio = readFileSync(await (await pending).path());
    let peak = 0,
      sum = 0;
    const windows = [];
    for (let i = 44; i < audio.length; i += 2) {
      const v = audio.readInt16LE(i) / 32768;
      peak = Math.max(peak, Math.abs(v));
      sum += v * v;
      if ((i - 42) % (44100 * 4) === 0) {
        windows.push(Math.sqrt(sum / 88200));
        sum = 0;
      }
    }
    const quiet = Math.min(...windows);
    console.log(name, { peak, quiet, seconds: windows.length });
    expect(peak).toBeLessThan(0.892);
    expect(quiet).toBeGreaterThan(0.001);
    expect(windows.length).toBeGreaterThanOrEqual(56);
    expect(audio.readInt16LE(audio.length - 2)).toBe(0);
    levels.push(windows);
    await page.getByText("Try another run").click();
  }
  expect(levels[0]).not.toEqual(levels[1]);
});
