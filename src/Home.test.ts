// @vitest-environment jsdom
import { expect, test } from "vitest";
import { example } from "./Home";
import { analyze } from "./activity/run";
import { read } from "./activity/parse";

test("sample climbs include a sustained ascent, descent, and repeated climbs", async () => {
  const climb = analyze(await read(example("climb")));
  const descent = analyze(await read(example("descent")));
  const repeats = analyze(await read(example("repeats")));

  expect(climb.gain).toBeGreaterThan(150);
  expect(descent.loss).toBeGreaterThan(150);
  expect(repeats.gain).toBeGreaterThan(200);
  expect(repeats.loss).toBeGreaterThan(200);
});
