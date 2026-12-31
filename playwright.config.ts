import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 3,
  timeout: 60000,
  expect: { timeout: 12000 },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "webkit", use: { browserName: "webkit" } },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
  use: { screenshot: "only-on-failure", baseURL: "http://127.0.0.1:4173" },
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --strictPort",
    port: 4173,
  },
});
