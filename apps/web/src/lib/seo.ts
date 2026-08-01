import { assetUrl } from "@radio/sdk-directus";
import { directusUrl } from "./directus";

export interface SeoInput {
  title: string;
  description?: string | null;
  image?: string | null;
  canonical?: string;
  type?: "website" | "article";
  publishedAt?: string | null;
  author?: string | null;
  siteName?: string;
  locale?: string;
}

export interface ResolvedSeo {
  title: string;
  description: string;
  image: string;
  canonical: string;
  type: "website" | "article";
  publishedAt?: string;
  author?: string;
  siteName: string;
  locale: string;
}

const DEFAULTS = {
  siteName: "Radio",
  locale: "es_VE",
  description:
    "La emisora que suena. Escucha en vivo, revisá los programas grabados y enterate de todo lo que pasa.",
};

export function resolveSeo(
  input: SeoInput,
  siteUrl: string,
  fallbackImage?: string | null,
): ResolvedSeo {
  const image =
    input.image ??
    fallbackImage ??
    new URL("/og-default.png", siteUrl).toString();

  const resolvedImage = image.startsWith("http")
    ? image
    : (assetUrl(directusUrl, image, { width: 1200, height: 630, fit: "cover" }) ??
       new URL("/og-default.png", siteUrl).toString());

  return {
    title: input.title,
    description: input.description ?? DEFAULTS.description,
    image: resolvedImage,
    canonical: input.canonical ?? siteUrl,
    type: input.type ?? "website",
    publishedAt: input.publishedAt ?? undefined,
    author: input.author ?? undefined,
    siteName: input.siteName ?? DEFAULTS.siteName,
    locale: input.locale ?? DEFAULTS.locale,
  };
}

export function organizationJsonLd(params: {
  name: string;
  url: string;
  logo?: string;
  sameAs?: string[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "RadioStation",
    name: params.name,
    url: params.url,
    ...(params.logo ? { logo: params.logo } : {}),
    ...(params.sameAs?.length ? { sameAs: params.sameAs } : {}),
  };
}

export function articleJsonLd(params: {
  title: string;
  description: string;
  image: string;
  url: string;
  publishedAt: string;
  authorName?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: params.title,
    description: params.description,
    image: params.image,
    datePublished: params.publishedAt,
    ...(params.authorName
      ? { author: { "@type": "Person", name: params.authorName } }
      : {}),
    mainEntityOfPage: params.url,
  };
}
