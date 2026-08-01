/**
 * Directus schema types for the radio site.
 *
 * These are hand-written to reflect the collections we create via the MCP
 * during Phase 3. Once Directus is populated we regenerate them from the
 * live schema using `npx directus-sdk-typegen` (or equivalent), but keeping
 * them hand-written here means the frontend can compile before the CMS is
 * fully provisioned.
 */

export type Status = "published" | "draft" | "archived";

export interface DirectusFile {
  id: string;
  filename_download?: string;
  title?: string | null;
  description?: string | null;
  width?: number | null;
  height?: number | null;
  type?: string | null;
}

export interface SiteSettings {
  id: number;
  name: string;
  tagline: string | null;
  logo_light: string | null;
  logo_dark: string | null;
  primary_color: string;
  accent_color: string;
  whatsapp: string | null;
  instagram: string | null;
  twitter: string | null;
  facebook: string | null;
  youtube: string | null;
  tiktok: string | null;
  address: string | null;
}

export interface RadioConfig {
  id: number;
  stream_url: string;
  fallback_stream_url: string | null;
  metadata_url: string | null;
  default_cover: string | null;
  station_name: string;
  currently_playing_fallback: string | null;
}

export interface HomePage {
  id: number;
  hero_title: string;
  hero_subtitle: string | null;
  hero_cta_label: string | null;
  hero_cta_url: string | null;
  /** File reference. Can be plain UUID or expanded { id, type } when SDK pide el mime. */
  hero_bg: string | { id: string; type: string | null } | null;
  featured_programs: number[] | Program[];
  seo_title: string | null;
  seo_description: string | null;
  seo_og_image: string | null;
}

export interface QuienesSomos {
  id: number;
  content: string;
  historia: string | null;
  mision: string | null;
  vision: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_og_image: string | null;
}

export interface ContactPage {
  id: number;
  content: string | null;
  form_email_to: string;
  whatsapp_number: string | null;
  phone: string | null;
  address: string | null;
  google_maps_embed: string | null;
  seo_title: string | null;
  seo_description: string | null;
}

export interface Post {
  id: string;
  status: Status;
  title: string;
  slug: string;
  excerpt: string | null;
  cover: string | null;
  content: string;
  author: number | Author | null;
  categories: (number | Category)[];
  tags: string[] | null;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  seo_og_image: string | null;
}

export interface Author {
  id: number;
  name: string;
  slug: string;
  bio: string | null;
  avatar: string | null;
  instagram: string | null;
  twitter: string | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
}

export interface Program {
  id: number;
  status: Status;
  name: string;
  slug: string;
  description: string;
  cover: string | null;
  hosts: (number | Author)[];
  schedule: ProgramSchedule[] | null;
  episodes?: Episode[];
}

export interface ProgramSchedule {
  day: "lun" | "mar" | "mie" | "jue" | "vie" | "sab" | "dom";
  from: string;
  to: string;
}

export interface Episode {
  id: number;
  status: Status;
  program: number | Program;
  title: string;
  slug: string;
  description: string | null;
  audio_file: string;
  duration_seconds: number | null;
  published_at: string;
  cover: string | null;
}

export type BannerPosition = "home_top" | "home_middle" | "sidebar" | "footer";

export interface Banner {
  id: number;
  status: Status;
  title: string;
  image: string;
  url: string | null;
  position: BannerPosition;
  priority: number;
  active_from: string | null;
  active_to: string | null;
}

export interface ContactSubmission {
  id?: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  submitted_at?: string;
  status?: "new" | "read" | "replied" | "archived";
}

export interface TeamMember {
  id: number;
  name: string;
  role: string;
  photo: string | null;
  bio: string | null;
}

export interface Schema {
  site_settings: SiteSettings;
  radio_config: RadioConfig;
  home_page: HomePage;
  quienes_somos: QuienesSomos;
  contact_page: ContactPage;
  posts: Post[];
  authors: Author[];
  categories: Category[];
  programs: Program[];
  episodes: Episode[];
  banners: Banner[];
  contact_submissions: ContactSubmission[];
  team: TeamMember[];
}
