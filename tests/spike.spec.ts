import { test, expect } from "@playwright/test";
test("render four layers for one minute", async ({ page }) => {
  const times = await page.evaluate(async () => {
    const ms = [];
    for (const speed of [2, 4, 2]) {
      const start = performance.now();
      const ctx = new OfflineAudioContext(2, 60 * 44100, 44100);
      for (const f of [110, 220, 330, 440])
        for (let t = 0; t < 60; t += 1 / speed) {
          const o = ctx.createOscillator(),
            g = ctx.createGain();
          o.frequency.value = f;
          g.gain.setValueAtTime(0.05, t).linearRampToValueAtTime(0, t + 0.25);
          o.connect(g).connect(ctx.destination);
          o.start(t);
          o.stop(t + 0.25);
        }
      const b = await ctx.startRendering();
      if (!b.getChannelData(0).some(Boolean)) throw Error("silent");
      ms.push(Math.round(performance.now() - start));
    }
    return ms;
  });
  console.log(times);
  expect(times).toHaveLength(3);
});
