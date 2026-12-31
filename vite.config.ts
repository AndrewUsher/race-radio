import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import deployment from "./vercel.json" with { type: "json" };
const title = "Race Radio — Every run has a soundtrack";
const description =
  "Turn your GPX run into a one-minute soundtrack and route poster, privately in your browser.";
const site = process.env.PUBLIC_ORIGIN;
const live =
  process.env.VERCEL_ENV === "production" || process.env.PUBLIC_RELEASE === "1";
if (
  live &&
  (!site || new URL(site).origin !== site || !site.startsWith("https://"))
)
  throw Error(
    "Set PUBLIC_ORIGIN to the approved HTTPS origin without a trailing slash.",
  );
export default defineConfig({
  preview: {
    headers: {
      ...Object.fromEntries(
        deployment.headers[0].headers.map((h) => [h.key, h.value]),
      ),
      "X-Robots-Tag": "noindex",
    },
  },
  plugins: [
    tailwindcss(),
    {
      name: "radio-head",
      transformIndexHtml() {
        const origin = live ? site : "";
        return [
          {
            tag: "meta",
            attrs: {
              name: "robots",
              content: live ? "index,follow" : "noindex",
            },
          },
          { tag: "meta", attrs: { name: "description", content: description } },
          {
            tag: "meta",
            attrs: { name: "twitter:card", content: "summary_large_image" },
          },
          { tag: "meta", attrs: { property: "og:title", content: title } },
          {
            tag: "meta",
            attrs: { property: "og:description", content: description },
          },
          {
            tag: "meta",
            attrs: { property: "og:image", content: origin + "/social.png" },
          },
          { tag: "meta", attrs: { property: "og:type", content: "website" } },
          ...(live
            ? [
                {
                  tag: "link",
                  attrs: { rel: "canonical", href: origin + "/" },
                },
                {
                  tag: "meta",
                  attrs: { property: "og:url", content: origin + "/" },
                },
              ]
            : []),
        ];
      },
    },
  ],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
});
