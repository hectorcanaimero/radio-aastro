import type { APIRoute } from "astro";

export const GET: APIRoute = async () => {
  const site = import.meta.env.PUBLIC_SITE_URL ?? "http://localhost:4321";
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /api/",
    "",
    `Sitemap: ${site.replace(/\/$/, "")}/sitemap-index.xml`,
    "",
  ].join("\n");
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
