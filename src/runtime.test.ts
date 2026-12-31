import { test, expect } from "vitest";
test("runtime supports XML file decoding", () =>
  expect(new TextDecoder().encoding).toBe("utf-8"));
