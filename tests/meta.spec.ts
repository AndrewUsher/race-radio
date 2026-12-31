import { expect, test } from "@playwright/test";
test("preview is private from search and denies connections", async ({
  page,
}) => {
  const res = await page.goto("/");
  expect(res?.headers()["content-security-policy"]).toContain(
    "connect-src 'none'",
  );
  expect(res?.headers()["referrer-policy"]).toBe("no-referrer");
  expect(res?.headers()["x-robots-tag"]).toBe("noindex");
  await page.reload();
  await expect(page.locator("meta[property='og:title']")).toHaveAttribute(
    "content",
    /Race Radio/,
  );
  const image = await page.request.get("/social.png");
  expect((await image.body()).readUInt32BE(16)).toBe(1200);
});
