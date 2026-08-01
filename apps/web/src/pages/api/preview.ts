import type { APIRoute } from "astro";

/**
 * Directus Live Preview endpoint.
 *
 * Configure in Directus admin per collection:
 *   Preview URL: {PUBLIC_SITE_URL}/api/preview?secret={secret}&collection=posts&slug={{slug}}
 *
 * Behavior: sets an httpOnly cookie so subsequent SSR fetches include drafts,
 * then redirects to the actual public URL of the item.
 */

const PREVIEW_COOKIE = "radio-preview";
type PathBuilder = (params: { slug: string; programSlug: string }) => string;
const COLLECTION_TO_PATH: Record<string, PathBuilder> = {
  posts: ({ slug }) => `/blog/${slug}`,
  programs: ({ slug }) => `/programas/${slug}`,
  // Los episodios viven dentro de la página del programa. Directus manda
  // program_slug via {{program.slug}} en el preview_url.
  episodes: ({ slug, programSlug }) =>
    programSlug ? `/programas/${programSlug}#ep-${slug}` : "/programas",
  home_page: () => "/",
  quienes_somos: () => "/quienes-somos",
  contact_page: () => "/contacto",
};

export const GET: APIRoute = async ({ request }) => {
  const secret = import.meta.env.DIRECTUS_PREVIEW_SECRET ?? process.env.DIRECTUS_PREVIEW_SECRET;
  if (!secret) {
    return new Response("Preview secret not configured", { status: 500 });
  }

  const url = new URL(request.url);
  const provided = url.searchParams.get("secret");
  const collection = url.searchParams.get("collection") ?? "";
  const slug = url.searchParams.get("slug") ?? "";
  const programSlug = url.searchParams.get("program_slug") ?? "";

  if (provided !== secret) {
    return new Response("Invalid preview secret", { status: 401 });
  }

  const builder = COLLECTION_TO_PATH[collection];
  if (!builder) {
    return new Response(`Unknown collection: ${collection}`, { status: 400 });
  }

  const target = builder({ slug, programSlug });

  return new Response(null, {
    status: 302,
    headers: {
      "Set-Cookie": `${PREVIEW_COOKIE}=1; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800`,
      Location: target,
    },
  });
};
