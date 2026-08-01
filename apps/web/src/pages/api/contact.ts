import type { APIRoute } from "astro";
import { directus } from "~/lib/directus";
import { submitContact } from "@radio/sdk-directus";

/**
 * In-memory IP throttle. Good enough for a single-node deployment; if you
 * ever run the frontend on more than one process, move this to Directus
 * itself (e.g. a rate-limit collection queried by IP) or to Redis.
 */
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 5;
const buckets = new Map<string, number[]>();

function throttled(ip: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(ip)?.filter((t) => now - t < RATE_LIMIT_WINDOW_MS) ?? [];
  bucket.push(now);
  buckets.set(ip, bucket);
  return bucket.length > RATE_LIMIT_MAX;
}

function safeString(v: FormDataEntryValue | null, max: number): string | null {
  if (typeof v !== "string") return null;
  const trimmed = v.trim();
  if (!trimmed) return null;
  if (trimmed.length > max) return trimmed.slice(0, max);
  return trimmed;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  const ip = clientAddress ?? request.headers.get("x-forwarded-for") ?? "unknown";
  if (throttled(ip)) {
    return redirect("/contacto?err=rate_limit", 303);
  }

  const form = await request.formData();

  // Honeypot: if the hidden field is filled, silently drop.
  if (typeof form.get("_hp") === "string" && (form.get("_hp") as string).length > 0) {
    return redirect("/contacto?ok=1", 303);
  }

  const name = safeString(form.get("name"), 120);
  const email = safeString(form.get("email"), 200);
  const phone = safeString(form.get("phone"), 40);
  const message = safeString(form.get("message"), 2000);

  if (!name || !email || !message || !EMAIL_RE.test(email)) {
    return redirect("/contacto?err=validation", 303);
  }

  try {
    await submitContact(directus, { name, email, phone, message });
    return redirect("/contacto?ok=1", 303);
  } catch (err) {
    console.error("contact submit failed", err);
    return redirect("/contacto?err=server", 303);
  }
};
