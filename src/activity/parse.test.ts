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
