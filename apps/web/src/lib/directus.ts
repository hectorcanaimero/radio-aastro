import { createRadioDirectusClient } from "@radio/sdk-directus";
import type { RadioDirectusClient } from "@radio/sdk-directus";

const url = import.meta.env.DIRECTUS_URL ?? process.env.DIRECTUS_URL;
const token = import.meta.env.DIRECTUS_TOKEN ?? process.env.DIRECTUS_TOKEN;

if (!url) {
  throw new Error(
    "DIRECTUS_URL env var is not set. Copy env.example to .env and fill it in.",
  );
}
if (!token) {
  throw new Error(
    "DIRECTUS_TOKEN env var is not set. Create a static token in Directus admin and add it to .env.",
  );
}

/**
 * Singleton Directus client. Astro re-imports this module per request in dev
 * but modules are cached in prod, so keeping it as a module-level constant
 * is safe and cheap.
 */
export const directus: RadioDirectusClient = createRadioDirectusClient({
  url,
  token,
});

export const directusUrl = url;

/**
 * Reads the preview cookie from an Astro APIContext / request and returns
 * whether drafts should be included in fetches.
 */
export function isPreviewRequest(request: Request): boolean {
  const cookie = request.headers.get("cookie") ?? "";
  return /(?:^|;\s*)radio-preview=1(?:;|$)/.test(cookie);
}
