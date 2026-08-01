import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import tailwind from "@astrojs/tailwind";
import sitemap from "@astrojs/sitemap";

const siteUrl = process.env.PUBLIC_SITE_URL ?? "http://localhost:4321";
const directusUrl = process.env.PUBLIC_DIRECTUS_URL ?? "http://localhost:8055";

export default defineConfig({
  site: siteUrl,
  output: "server",
  adapter: node({ mode: "standalone" }),
  server: {
    host: process.env.HOST ?? "0.0.0.0",
    port: Number(process.env.PORT ?? 4321),
  },
  integrations: [
    tailwind({ applyBaseStyles: false, nesting: true }),
    sitemap({
      filter: (page) =>
        !page.includes("/api/") && !page.includes("/preview"),
    }),
  ],
  image: {
    domains: [new URL(directusUrl).hostname],
    remotePatterns: [{ protocol: "https" }],
  },
  vite: {
    resolve: {
      alias: {
        "~": "/src",
      },
    },
    ssr: {
      noExternal: ["@radio/sdk-directus", "@radio/ui"],
    },
  },
  security: {
    checkOrigin: true,
  },
});
