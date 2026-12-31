import { test, expect } from "vitest";
import { compose } from "./score";
test("repeatable phrases and resolution", () => {
  for (const effort of [0, 0.5, 1]) {
    const beats = Array.from({ length: 128 }, (_, index) => ({
      index,
      meters: 5000,
      movingSeconds: 1600,
      progress: index / 127,
      grade: 0.03,
      rest: index === 6,
      effort,
      accent: false,
    }));
    const score = compose(beats);
    expect(compose(beats)).toEqual(score);
    expect(score.duration).toBeGreaterThan(56);
    expect(score.duration).toBeLessThan(65);
    expect(score.frames[6].cue).toBe("Breathing room");
    expect(
      score.notes.every((n) => n.start + n.length <= score.duration + 0.01),
    ).toBe(true);
    expect(score.frames.at(-1)?.cue).toBe("Finish");
  }
});
