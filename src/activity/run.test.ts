import { test, expect } from "vitest";
import { analyze } from "./run";
import { timeline } from "./timeline";
import { project } from "../Artwork";
import { compose } from "../audio/score";
import { stats } from "../Artwork";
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
test("score ignores absolute time and separates steady efforts of different lengths", () => {
  const score = (length: number, offset: number) =>
    compose(
      timeline(
        analyze({
          segments: [
            line.slice(0, length).map((p) => ({ ...p, time: p.time + offset })),
          ],
          skipped: 0,
        }),
      ),
    );
  expect(score(15, 0)).toEqual(score(15, 2000000));
  expect(score(15, 0).notes).not.toEqual(score(30, 0).notes);
});
test("an initial pause owns the first beat", () => {
  const beats = timeline(
    analyze({
      segments: [[line[0], { ...line[0], time: 10000 }, ...line.slice(2)]],
      skipped: 0,
    }),
  );
  expect(beats[0].rest).toBe(true);
  expect(beats[0].progress).toBe(0);
});

test("recording gap elapsed time", () => {
  expect(
    analyze({ segments: [line.slice(0, 4), line.slice(5)], skipped: 0 })
      .elapsed,
  ).toBe(300);
});

test("duplicate timestamp accounting", () => {
  expect(
    analyze({ segments: [[line[0], line[0], line[1]]], skipped: 0 }).skipped,
  ).toBe(1);
});

test("long pause segmentation", () => {
  expect(
    analyze({
      segments: [[line[0], line[1], { ...line[2], time: 50000 }]],
      skipped: 0,
    }).breaks,
  ).toBe(1);
});

test("implausible jump segmentation", () => {
  expect(
    analyze({
      segments: [[line[0], line[1], { ...line[2], lon: 1 }]],
      skipped: 0,
    }).breaks,
  ).toBe(1);
});

test("stationary sample distance", () => {
  expect(
    analyze({
      segments: [
        [line[0], { ...line[0], time: 10000 }, { ...line[1], time: 20000 }],
      ],
      skipped: 0,
    }).d,
  ).toBeCloseTo(37, 0);
});

test("stationary only rejection", () => {
  expect(() =>
    analyze({ segments: [[line[0], { ...line[0], time: 10000 }]], skipped: 0 }),
  ).toThrow(/No moving section/);
});

test("elevation completeness threshold", () => {
  expect(analyze({ segments: [line], skipped: 0 }).gain).toBeUndefined();
});

test("finite valid pace", () => {
  expect(Number.isFinite(analyze({ segments: [line], skipped: 0 }).pace)).toBe(
    true,
  );
});

test("cadence preservation", () => {
  expect(
    analyze({ segments: [[{ ...line[0], cadence: 168 }, line[1]]], skipped: 0 })
      .steps[0].cadence,
  ).toBe(168);
});

test("segment start gap marking", () => {
  expect(
    analyze({ segments: [line.slice(0, 2), line.slice(2, 4)], skipped: 0 })
      .steps[2].gap,
  ).toBe(true);
});

test("multiple break counting", () => {
  expect(
    analyze({
      segments: [line.slice(0, 2), line.slice(2, 4), line.slice(4, 6)],
      skipped: 0,
    }).breaks,
  ).toBe(2);
});

test("monotone distance values", () => {
  expect(
    analyze({ segments: [line], skipped: 0 }).steps.every(
      (p, i, a) => !i || p.d >= a[i - 1].d,
    ),
  ).toBe(true);
});

test("nonnegative speed values", () => {
  expect(
    analyze({ segments: [line], skipped: 0 }).steps.every((p) => p.speed >= 0),
  ).toBe(true);
});

test("positive moving duration", () => {
  expect(analyze({ segments: [line], skipped: 0 }).moving).toBeGreaterThan(0);
});
test("metric and imperial summaries use matching distance and pace units", () => {
  const run = analyze({ segments: [line], skipped: 0 });
  const metric = stats(run, "metric");
  const imperial = stats(run, "imperial");
  expect(metric[0][1]).toMatch(/ km$/);
  expect(imperial[0][1]).toMatch(/ mi$/);
  expect(metric[2][1]).toMatch(/\/km$/);
  expect(imperial[2][1]).toMatch(/\/mi$/);
});
