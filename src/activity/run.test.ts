import { test, expect } from "vitest";
import { analyze } from "./run";
const line = Array.from({ length: 31 }, (_, i) => ({
  lat: 0,
  lon: i / 3000,
  time: i * 10000,
}));
test("equatorial pace and breaks", () => {
  const a = analyze({ segments: [line], skipped: 0 });
  expect(a.d).toBeCloseTo(1112, 0);
  expect(a.pace).toBeCloseTo(270, 0);
  expect(a.gain).toBeUndefined();
  const b = analyze({
    segments: [line.slice(0, 5), line.slice(6)],
    skipped: 0,
  });
  expect(b.elapsed).toBe(300);
  expect(b.moving).toBe(280);
  expect(b.breaks).toBe(1);
  expect(() =>
    analyze({ segments: [[...line, line[0]]], skipped: 0 }),
  ).toThrow();
});
