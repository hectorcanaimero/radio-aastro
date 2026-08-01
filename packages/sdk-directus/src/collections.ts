import { readItem, readItems, readSingleton, createItem } from "@directus/sdk";
import type { RadioDirectusClient } from "./client";
import type {
  Banner,
  BannerPosition,
  ContactPage,
  ContactSubmission,
  HomePage,
  Post,
  Program,
  QuienesSomos,
  RadioConfig,
  SiteSettings,
  Status,
} from "./types";

export interface FetchOptions {
  /** When true, includes draft items in results (used by preview mode). */
  includeDrafts?: boolean;
}

function statusFilter(includeDrafts?: boolean): { status?: { _in: Status[] } } {
  if (includeDrafts) return {};
  return { status: { _in: ["published"] } };
}

/**
 * Directus M2M returns junction rows: `{ id, <parent>_id, <target>_id: {...target} }`.
 * This flattens `arr.map(row => row[junctionField])` in-place at `path` inside `obj`.
 * `path` can be nested like ["featured_programs", "hosts"] for M2M-within-M2M.
 */
function flattenM2M<T extends Record<string, unknown>>(
  obj: T | null | undefined,
  path: string[],
  junctionField: string,
): void {
  if (!obj) return;
  const [head, ...rest] = path;
  if (!head) return;
  const value = obj[head] as unknown;
  if (rest.length === 0) {
    if (Array.isArray(value)) {
      (obj as Record<string, unknown>)[head] = value
        .map((row) => (row && typeof row === "object" ? (row as Record<string, unknown>)[junctionField] : row))
        .filter((v) => v != null);
    }
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      if (item && typeof item === "object") {
        flattenM2M(item as Record<string, unknown>, rest, junctionField);
      }
    }
  } else if (value && typeof value === "object") {
    flattenM2M(value as Record<string, unknown>, rest, junctionField);
  }
}

export const getSiteSettings = (client: RadioDirectusClient) =>
  client.request(
    readSingleton("site_settings", {
      fields: ["*"],
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  ) as Promise<SiteSettings>;

export const getRadioConfig = (client: RadioDirectusClient) =>
  client.request(
    readSingleton("radio_config", {
      fields: ["*"],
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  ) as Promise<RadioConfig>;

export const getHomePage = async (client: RadioDirectusClient) => {
  const home = (await client.request(
    readSingleton("home_page", {
      fields: [
        "*",
        "hero_bg.id",
        "hero_bg.type",
        "featured_programs.programs_id.*",
        "featured_programs.programs_id.hosts.authors_id.*",
      ],
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  )) as HomePage;
  flattenM2M(home as unknown as Record<string, unknown>, ["featured_programs"], "programs_id");
  flattenM2M(home as unknown as Record<string, unknown>, ["featured_programs", "hosts"], "authors_id");
  return home;
};

export const getQuienesSomos = (client: RadioDirectusClient) =>
  client.request(
    readSingleton("quienes_somos", {
      fields: ["*"],
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  ) as Promise<QuienesSomos>;

export const getContactPage = (client: RadioDirectusClient) =>
  client.request(
    readSingleton("contact_page", {
      fields: ["*"],
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  ) as Promise<ContactPage>;

export const listPosts = async (
  client: RadioDirectusClient,
  opts: FetchOptions & { limit?: number; page?: number; categorySlug?: string } = {},
) => {
  const rows = (await client.request(
    readItems("posts", {
      fields: [
        "id",
        "title",
        "slug",
        "excerpt",
        "cover",
        "published_at",
        "author.name",
        "author.slug",
        "author.avatar",
        "categories.categories_id.name",
        "categories.categories_id.slug",
      ],
      filter: {
        ...statusFilter(opts.includeDrafts),
        ...(opts.categorySlug
          ? { categories: { categories_id: { slug: { _eq: opts.categorySlug } } } }
          : {}),
      },
      sort: ["-published_at"],
      limit: opts.limit ?? 12,
      page: opts.page ?? 1,
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  )) as Post[];
  for (const row of rows) flattenM2M(row as unknown as Record<string, unknown>, ["categories"], "categories_id");
  return rows;
};

export const getPostBySlug = async (
  client: RadioDirectusClient,
  slug: string,
  opts: FetchOptions = {},
) => {
  const rows = (await client.request(
    readItems("posts", {
      fields: [
        "*",
        "author.name",
        "author.slug",
        "author.avatar",
        "author.bio",
        "categories.categories_id.name",
        "categories.categories_id.slug",
      ],
      filter: {
        slug: { _eq: slug },
        ...statusFilter(opts.includeDrafts),
      },
      limit: 1,
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  )) as Post[];
  const post = rows[0] ?? null;
  flattenM2M(post as unknown as Record<string, unknown> | null, ["categories"], "categories_id");
  return post;
};

export const listPrograms = async (
  client: RadioDirectusClient,
  opts: FetchOptions = {},
) => {
  const rows = (await client.request(
    readItems("programs", {
      fields: [
        "id",
        "name",
        "slug",
        "description",
        "cover",
        "schedule",
        "hosts.authors_id.name",
        "hosts.authors_id.slug",
        "hosts.authors_id.avatar",
      ],
      filter: statusFilter(opts.includeDrafts),
      sort: ["name"],
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  )) as Program[];
  for (const row of rows) flattenM2M(row as unknown as Record<string, unknown>, ["hosts"], "authors_id");
  return rows;
};

export const getProgramBySlug = async (
  client: RadioDirectusClient,
  slug: string,
  opts: FetchOptions = {},
) => {
  const rows = (await client.request(
    readItems("programs", {
      fields: [
        "*",
        "hosts.authors_id.*",
        "episodes.id",
        "episodes.title",
        "episodes.slug",
        "episodes.description",
        "episodes.audio_file",
        "episodes.duration_seconds",
        "episodes.published_at",
        "episodes.cover",
      ],
      filter: {
        slug: { _eq: slug },
        ...statusFilter(opts.includeDrafts),
      },
      limit: 1,
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  )) as Program[];
  const program = rows[0] ?? null;
  flattenM2M(program as unknown as Record<string, unknown> | null, ["hosts"], "authors_id");
  return program;
};

export const listBannersByPosition = (
  client: RadioDirectusClient,
  position: BannerPosition,
  opts: FetchOptions = {},
) => {
  const now = new Date().toISOString();
  return client.request(
    readItems("banners", {
      fields: ["id", "title", "image", "url", "position", "priority"],
      filter: {
        position: { _eq: position },
        ...statusFilter(opts.includeDrafts),
        _and: [
          {
            _or: [
              { active_from: { _null: true } },
              { active_from: { _lte: now } },
            ],
          },
          {
            _or: [
              { active_to: { _null: true } },
              { active_to: { _gte: now } },
            ],
          },
        ],
      },
      sort: ["-priority"],
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  ) as Promise<Banner[]>;
};

export const submitContact = (
  client: RadioDirectusClient,
  data: ContactSubmission,
) =>
  client.request(
    createItem("contact_submissions", {
      ...data,
      status: "new",
    }) as unknown as Parameters<RadioDirectusClient["request"]>[0],
  ) as Promise<ContactSubmission>;

/**
 * Build a public URL for a Directus asset. If `key` is null returns null so
 * consumers can render a fallback.
 */
export function assetUrl(
  directusUrl: string,
  file: string | { id: string; type?: string | null } | null | undefined,
  transform?: { width?: number; height?: number; quality?: number; fit?: "cover" | "contain" | "inside" | "outside" },
): string | null {
  if (!file) return null;
  const fileId = typeof file === "string" ? file : file.id;
  if (!fileId) return null;
  const base = directusUrl.replace(/\/$/, "");
  const url = new URL(`${base}/assets/${fileId}`);
  if (transform?.width) url.searchParams.set("width", String(transform.width));
  if (transform?.height) url.searchParams.set("height", String(transform.height));
  if (transform?.quality) url.searchParams.set("quality", String(transform.quality));
  if (transform?.fit) url.searchParams.set("fit", transform.fit);
  return url.toString();
}

/** Devuelve el mime type de un file field expandido. Null si es UUID plano. */
export function assetType(file: string | { id: string; type?: string | null } | null | undefined): string | null {
  if (!file || typeof file === "string") return null;
  return file.type ?? null;
}
