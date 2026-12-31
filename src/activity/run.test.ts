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
import { timeline } from "./timeline";
test("bounded monotone beats", () => {
  for (const n of [2, 31, 4200]) {
    const beats = timeline(
      analyze({
        segments: [
          Array.from({ length: n }, (_, i) => ({
            lat: 0,
            lon: i / 3000,
            time: i * 10000,
            ele: i,
          })),
        ],
        skipped: 0,
      }),
    );
    expect(beats).toHaveLength(128);
    expect(beats[0].progress).toBe(0);
    expect(beats[127].progress).toBe(1);
    expect(
      beats.every(
        (b, i) =>
          b.effort === 0.5 && b.progress >= (beats[i - 1]?.progress ?? 0),
      ),
    ).toBe(true);
  }
});
import { project } from "../Artwork";
test("exclude pauses and jumps from distance and moving time", () => {
  const run = analyze({
    segments: [
      [
        line[0],
        line[1],
        { ...line[1], time: 20000 },
        { ...line[1], time: 30000 },
        line[4],
        { ...line[5], lon: 12 },
      ],
    ],
    skipped: 0,
  });
  expect(run.moving).toBe(20);
  expect(run.breaks).toBe(1);
  expect(run.elapsed).toBe(50);
  expect(run.d).toBeCloseTo(148, 0);
  expect(timeline(run).some((b) => b.rest)).toBe(true);
  expect(project(run).path.match(/M/g)).toHaveLength(2);
});
test("unwrap the date line", () => {
  const run = analyze({
    segments: [
      [
        { lat: 0, lon: 179.9999, time: 0 },
        { lat: 0, lon: -179.9999, time: 10000 },
      ],
    ],
    skipped: 0,
  });
  expect(run.d).toBeCloseTo(22, 0);
  expect(project(run).path).not.toMatch(/NaN|Infinity/);
});
