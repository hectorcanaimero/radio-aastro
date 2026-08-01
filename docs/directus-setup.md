# Setup de Directus — colecciones para Radio Web

Este documento describe **cómo dejar Directus listo** para el frontend Astro. La idea es que puedas ejecutarlo manualmente desde el panel admin **o** dejar que Claude lo haga automáticamente vía MCP (recomendado).

## 1. Crear el static token

1. Admin → Users → tu usuario admin (o creá uno "Bot")
2. Sección **Static Token** → generar → copiar
3. Guardalo en `.env` como `DIRECTUS_TOKEN`

## 2. Configurar el MCP de Directus

En tu terminal (fuera del proyecto):

```bash
# 1) Registrar el MCP con tus credenciales
claude mcp add directus \
  --env DIRECTUS_URL=https://cms.tu-dominio.com \
  --env DIRECTUS_TOKEN=el_token_que_copiaste \
  -- npx -y @directus/content-mcp
```

> Nombre del paquete a validar en el momento de instalar (Directus lo publicó bajo distintos scopes en distintas versiones — chequeá con `context7` la doc actual antes de instalar).

Al abrir Claude de nuevo, va a listar el MCP como `directus` y podés pedirle: *"listá las colecciones que hay en Directus"*.

## 3. Colecciones a crear

Todas las colecciones que representan contenido editable deben tener el campo `status` (dropdown: published/draft/archived) para que funcione el preview mode.

### Singletons (una sola fila)

#### `site_settings`
| Campo | Tipo | Notas |
|-------|------|-------|
| name | string | requerido |
| tagline | text | |
| logo_light | file (image) | |
| logo_dark | file (image) | |
| primary_color | string | hex |
| accent_color | string | hex |
| whatsapp | string | ej: `+58 412 1234567` |
| instagram | string (url) | |
| twitter | string (url) | |
| facebook | string (url) | |
| youtube | string (url) | |
| tiktok | string (url) | |
| address | text | |

#### `radio_config`
| Campo | Tipo |
|-------|------|
| stream_url | string (url) — requerido |
| fallback_stream_url | string (url) |
| metadata_url | string (url) — opcional para "ahora sonando" |
| station_name | string |
| currently_playing_fallback | string |
| default_cover | file (image) |

#### `home_page`
| Campo | Tipo |
|-------|------|
| hero_title | string |
| hero_subtitle | text |
| hero_cta_label | string |
| hero_cta_url | string |
| hero_bg | file (image) |
| featured_programs | M2M → `programs` |
| seo_title | string |
| seo_description | text |
| seo_og_image | file (image) |

#### `quienes_somos`
| Campo | Tipo |
|-------|------|
| content | wysiwyg |
| historia | wysiwyg |
| mision | wysiwyg |
| vision | wysiwyg |
| seo_title | string |
| seo_description | text |
| seo_og_image | file (image) |

#### `contact_page`
| Campo | Tipo |
|-------|------|
| content | wysiwyg |
| form_email_to | string (email) |
| whatsapp_number | string |
| phone | string |
| address | text |
| google_maps_embed | text (HTML) |
| seo_title | string |
| seo_description | text |

### Colecciones múltiples

#### `authors`
- id, name, slug (unique), bio (wysiwyg), avatar (file), instagram, twitter

#### `categories`
- id, name, slug (unique), description

#### `posts`
- id, status, title, slug (unique), excerpt (text), cover (file), content (wysiwyg)
- author → M2O `authors`
- categories → M2M `categories`
- tags (JSON string array o csv)
- published_at (datetime)
- seo_title, seo_description, seo_og_image

#### `programs`
- id, status, name, slug (unique), description (text), cover (file)
- hosts → M2M `authors`
- schedule (JSON: `[{day:"lun", from:"07:00", to:"09:00"}, ...]`)

#### `episodes`
- id, status, program (M2O programs), title, slug, description (text)
- audio_file (file — audio)
- duration_seconds (integer)
- published_at (datetime)
- cover (file)

#### `banners`
- id, status, title, image (file), url, position (dropdown: `home_top`/`home_middle`/`sidebar`/`footer`)
- priority (int)
- active_from, active_to (datetime, nullable)

#### `team`
- id, name, role, photo (file), bio (text)

#### `contact_submissions`
- id, name, email, phone, message (text)
- submitted_at (datetime, default now)
- status (dropdown: new/read/replied/archived, default new)

## 4. Permisos del rol `Public`

- Read en todas menos `contact_submissions`
- **Create** en `contact_submissions` (dejar todos los campos permitidos)

## 5. Rol `Editor`

Rol para clientes/editores no técnicos. Permisos:

- Read + Create + Update en todas las colecciones de contenido
- **No admin**, **no permisos de settings**, **no acceso a users**

## 6. Configurar Preview URL en cada colección

En Directus admin → Data Model → cada colección editable → **Preview URL**:

- `posts`: `{PUBLIC_SITE_URL}/api/preview?secret={PREVIEW_SECRET}&collection=posts&slug={{slug}}`
- `programs`: `{PUBLIC_SITE_URL}/api/preview?secret={PREVIEW_SECRET}&collection=programs&slug={{slug}}`
- `home_page`: `{PUBLIC_SITE_URL}/api/preview?secret={PREVIEW_SECRET}&collection=home_page`
- `quienes_somos`: `{PUBLIC_SITE_URL}/api/preview?secret={PREVIEW_SECRET}&collection=quienes_somos`
- `contact_page`: `{PUBLIC_SITE_URL}/api/preview?secret={PREVIEW_SECRET}&collection=contact_page`

## 7. Sembrar datos iniciales

Como mínimo:

1. `site_settings` con nombre + logo
2. `radio_config` con `stream_url` (para test usá cualquier Icecast venezolano público)
3. `home_page` con hero_title y hero_subtitle
4. `quienes_somos` con contenido básico
5. `contact_page` con `form_email_to`

Ejemplos de streams venezolanos públicos para test (validá que sigan activos):

- Unión Radio 90.3 FM: `https://unionradio.stmcdn.com/9020_udp`
- La Mega 107.3 FM Caracas: `https://24063.live.streamtheworld.com/LA_MEGA_1073AAC_SC`
- Onda La Superestación 107.9: hay varios endpoints públicos; buscá el vigente

En producción reemplazá por el stream propio del cliente.
