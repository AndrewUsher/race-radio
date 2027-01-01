// @vitest-environment jsdom
import { expect, test } from "vitest";
import { parse, read } from "./parse";
import hill from "../../fixtures/hill.gpx?raw";
test("timed tracks", () => {
  expect(parse(hill).segments[0]).toHaveLength(3);
  expect(
    parse(
      hill
        .replace("1/1", "1/0")
        .replaceAll(
          "<trk>",
          "<g:trk xmlns:g='http://www.topografix.com/GPX/1/0'>",
        )
        .replace("</trk>", "</g:trk>"),
    ).skipped,
  ).toBe(0);
  for (const xml of [
    "<!DOCTYPE gpx>" + hill,
    hill.slice(2),
    hill.replaceAll("01-01", "02-31"),
    hill.replaceAll("lat=", "x="),
    hill.replaceAll("trkseg", "extensions"),
    hill.replaceAll("Z", ""),
  ])
    expect(() => parse(xml)).toThrow();
});
test("bounds before read", async () =>
  expect(read({ size: 5242881 } as File)).rejects.toThrow(/MiB/));
test("keeps explicit UTC offsets across daylight-saving transitions", () => {
  const xml = hill
    .replace("2025-01-01T00:00:00Z", "2025-01-01T00:00:00-05:00")
    .replace("2025-01-01T00:00:10Z", "2025-01-01T00:00:10-04:00");
  const parsed = parse(xml);
  expect(parsed.segments[0][0].time).toBe(Date.parse("2025-01-01T00:00:00-05:00"));
});

test("non-GPX root rejection", () => {
  expect(() => parse("<root/>" )).toThrow();
});

test("unsupported version rejection", () => {
  expect(() => parse(hill.replace("version="1.1"", "version="2.0""))).toThrow();
});

test("foreign namespace rejection", () => {
  expect(() => parse(hill.replace("http://www.topografix.com/GPX/1/1", "urn:example:gpx"))).toThrow();
});

test("entity declaration rejection", () => {
  expect(() => parse("<!ENTITY x "x">" + hill)).toThrow();
});

test("timezone requirement", () => {
  expect(() => parse(hill.replaceAll("Z</time>", "</time>"))).toThrow(/timestamps/);
});

test("impossible date rejection", () => {
  expect(() => parse(hill.replaceAll("2025-01-01", "2025-02-30"))).toThrow();
});

test("latitude bounds", () => {
  expect(() => parse(hill.replaceAll("lat="", "lat="91"))).toThrow(/latitude/);
});

test("longitude bounds", () => {
  expect(() => parse(hill.replaceAll("lon="", "lon="181"))).toThrow(/longitude/);
});

test("malformed elevation handling", () => {
  expect(parse(hill.replace("<ele>12</ele>", "<ele>high</ele>")).segments[0][0].ele).toBeUndefined();
});

test("extreme elevation handling", () => {
  expect(parse(hill.replace("<ele>12</ele>", "<ele>10000</ele>")).segments[0][0].ele).toBeUndefined();
});

test("cadence extension parsing", () => {
  expect(parse(hill.replace("</trkpt>", "<extensions><cad>172</cad></extensions></trkpt>")).segments[0][0].cadence).toBe(172);
});

test("cadence range limits", () => {
  expect(parse(hill.replace("</trkpt>", "<extensions><cad>251</cad></extensions></trkpt>")).segments[0][0].cadence).toBeUndefined();
});

test("skipped malformed points", () => {
  expect(parse(hill.replace("lat="", "lat="bad")).skipped).toBe(1);
});

test("optional namespace support", () => {
  expect(parse(hill.replace(" xmlns="http://www.topografix.com/GPX/1/1"", "")).segments[0]).toHaveLength(3);
});

test("empty track detection", () => {
  expect(() => parse(hill.replaceAll("<trkpt", "<xpt").replaceAll("</trkpt>", "</xpt>"))).toThrow(/No track points/);
});
