# Radio Web

![Astro](https://img.shields.io/badge/Astro-5.x-BC52EE?logo=astro&logoColor=white)
![Node](https://img.shields.io/badge/Node-20.11%2B-339933?logo=node.js&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-10%2B-F69220?logo=pnpm&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3.x-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/license-Proprietary-red)

Monorepo para sitios web de radios (streaming en vivo + programas grabados) montado sobre **Astro 5 SSR + Directus** self-hosted. Diseñado para venderse como plantilla y correr en un VPS pequeño junto al CMS.

## Features

- 🎧 **Reproductor persistente** entre navegaciones (View Transitions + `transition:persist`) — el audio nunca corta al cambiar de página
- 📻 **Stream en vivo + fallback automático** + episodios pregrabados empujables desde cualquier página
- ✍️ **CMS visual** con Directus (Draft mode + Live Preview integrado)
- 🔍 **SEO listo de fábrica** — sitemap, robots, JSON-LD, Open Graph, canonical
- 🚀 **SSR con Node adapter** — deploy con PM2 + Nginx en un VPS de 5 USD
- 🌎 **i18n en es-VE** por default (fácil de cambiar en `BaseLayout.astro`)
- 🎨 **Tailwind 3 + design tokens** vía preset compartido en `packages/config`

## Arquitectura

```
apps/
  web/                    # Astro SSR (Node adapter), Tailwind, ViewTransitions
packages/
  sdk-directus/           # Cliente tipado + queries a Directus
  ui/                     # Utilidades JS/TS compartidas (formatDate, cx, ...)
  config/                 # tsconfig / tailwind preset / eslint compartidos
```

### Stack

- **Frontend**: Astro 5 SSR + Tailwind 3 + nanostores para el player
- **CMS**: Directus self-hosted (mismo VPS)
- **Persistencia del player**: `transition:persist` de Astro + View Transitions
- **Idioma**: es-VE (venezolano contemporáneo)
- **Deploy**: Node.js + PM2 + Nginx + Certbot

## Requisitos

- Node.js **20.11+**
- pnpm **10+** (`npm i -g pnpm`)
- Directus corriendo con acceso admin (necesitás un static token)

## Setup local

```bash
# 1. Instalar dependencias
pnpm install

# 2. Copiar variables de entorno
cp env.example .env
# Editar .env con la URL y token de tu Directus

# 3. Arrancar en dev
pnpm dev
# → http://localhost:4321
```

### Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `DIRECTUS_URL` | URL del Directus (ej: `https://cms.radio.com`) |
| `DIRECTUS_TOKEN` | Static token con permisos de lectura (y create en `contact_submissions`) |
| `DIRECTUS_PREVIEW_SECRET` | Secreto para el endpoint `/api/preview` |
| `PUBLIC_SITE_URL` | URL pública del sitio |
| `PUBLIC_DIRECTUS_URL` | URL pública del Directus para servir assets |

## Primer arranque: configurar la radio

Tras `pnpm dev`, el player va a intentar cargar el stream desde el singleton `radio_config`. Si es una instancia nueva, editá el singleton en Directus (`/admin/settings/data-model/radio_config`) con URLs de streams **reales y vivos**:

| Campo | Valor de ejemplo (Unión Radio 90.3, VE) |
|-------|------------------------------------------|
| `stream_url` | `https://securestreams5.autopo.st:1979/stream` |
| `fallback_stream_url` | `https://server6.globalhostla.com:9168/stream` (Adulto Joven 88.1) |
| `metadata_url` | *(opcional — endpoint de now-playing tipo Icecast `/status-json.xsl`)* |
| `station_name` | Nombre visible arriba del título del track |
| `currently_playing_fallback` | Texto mientras no llega metadata en vivo |

### Requisitos del stream

- **HTTPS obligatorio** — mixed content bloquea el `<audio>` en sitios HTTPS
- **Content-Type `audio/mpeg`, `audio/aac` o `audio/aacp`** — verificable con `curl -sI <url>`
- **No usar URLs firmadas** (Zeno.fm con `?zt=...JWT`) — expiran a los minutos

**Verificar un stream antes de configurarlo:**

```bash
curl -sI -A "Mozilla/5.0" --max-time 6 "<STREAM_URL>" | rg -i "^(http|content-type|icy-)"
# Debe responder: HTTP/1.1 200 + Content-Type: audio/*
```

**Buscar streams públicos verificados por país (radio-browser.info):**

```bash
curl -s "https://de1.api.radio-browser.info/json/stations/bycountrycodeexact/<CC>?hidebroken=true&order=votes&reverse=true&limit=20"
```

> Tip: los streams SHOUTcast/Icecast responden `HTTP 200 + Content-Type: audio/*` en unos milisegundos. Si tarda, devuelve `404 text/html`, o el hostname no resuelve por DNS, ese mount está muerto — buscá otro.

## Colecciones de Directus

Se crean vía MCP en Fase 3. Ver `apps/web/src/lib/directus.ts` y `packages/sdk-directus/src/types.ts` para el shape esperado. Resumen:

**Singletons:** `site_settings`, `radio_config`, `home_page`, `quienes_somos`, `contact_page`
**Colecciones:** `posts`, `authors`, `categories`, `programs`, `episodes`, `banners`, `team`, `contact_submissions`

Cada item usa `status` (`published` / `draft` / `archived`). El preview mode incluye drafts automáticamente.

### Permisos rol `Public`

- **Read** en todas las colecciones excepto `contact_submissions`
- **Create** en `contact_submissions`

## Directus Live Preview

En Directus admin, en cada colección editable, seteá el Preview URL:

```
{PUBLIC_SITE_URL}/api/preview?secret={DIRECTUS_PREVIEW_SECRET}&collection=posts&slug={{slug}}
```

Cambiá `collection` por: `posts`, `programs`, `home_page`, `quienes_somos`, `contact_page`.

El endpoint valida el secret, setea la cookie `radio-preview=1` (HttpOnly, 30 min), y redirige a la URL real. Todos los fetches del server incluyen drafts mientras la cookie esté vigente. Salir con `/api/preview-exit`.

## Widget de radio persistente

El `RadioPlayer` vive en `apps/web/src/components/player/` y se monta una sola vez desde `BaseLayout.astro` con `transition:persist="radio-player"`. Su DOM y el `<audio>` NO se recrean entre páginas — la reproducción sigue.

### Cambiar de fuente desde una página

Cualquier botón puede empujar un episodio al player:

```html
<button
  type="button"
  data-play-episode
  data-source='{"kind":"episode","url":"...","title":"Ep 42","subtitle":"Programa X","cover":"..."}'
>Play</button>
```

El script del player los engancha en cada `astro:page-load`.

## Comandos

```bash
pnpm dev          # dev server (turbo → astro dev)
pnpm build        # build de producción de todos los paquetes/apps
pnpm check        # type-check
pnpm lint         # eslint
pnpm clean        # limpia node_modules + caches
```

## Deploy con Coolify (Dockerfile — recomendado)

El repo trae un `Dockerfile` multi-stage optimizado para este monorepo. Usalo en Coolify en vez de Nixpacks — más rápido, sin secretos en la imagen, reproducible.

**Config en Coolify:**

| Campo | Valor |
|---|---|
| Build Pack | **Dockerfile** |
| Dockerfile Location | `/Dockerfile` |
| Base Directory | `/` |
| Ports Exposes | `4321` |
| Health Check Path | `/` |

**Environment Variables** — marcá el flag "Available at Buildtime" **solo** en las `PUBLIC_*` (van al bundle client):

| Variable | Buildtime | Runtime | Nota |
|----------|-----------|---------|------|
| `PUBLIC_SITE_URL` | ✅ | ✅ | Se inyecta en el bundle + usada en sitemap |
| `PUBLIC_DIRECTUS_URL` | ✅ | ✅ | Idem + `image.domains` de Astro |
| `DIRECTUS_URL` | ❌ | ✅ | Solo runtime — no hay pages con prerender |
| `DIRECTUS_TOKEN` | ❌ | ✅ | 🔒 secreto, nunca en build |
| `DIRECTUS_PREVIEW_SECRET` | ❌ | ✅ | 🔒 secreto |
| `NODE_ENV` | ❌ | (ya seteado en Dockerfile) | El Dockerfile lo hardcodea a `production` en runtime |

**Actualización de contenido:** todo el sitio es SSR (`output: server`, cero `prerender = true`). Crear/editar posts, programas, banners en Directus impacta al toque — **no requiere restart ni redeploy** del container. La única excepción es `sitemap.xml` que se genera en build.

## Deploy manual en VPS (sin Coolify)

### Prerequisitos en el server

```bash
# Node y pnpm
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/master/install.sh | bash
nvm install 20
npm i -g pnpm@10 pm2

# Nginx + Certbot
sudo apt install nginx certbot python3-certbot-nginx
```

### Build y run

```bash
git clone <repo> /var/www/radio-web
cd /var/www/radio-web
pnpm install --frozen-lockfile
cp env.example .env  # editar con producción
pnpm --filter @radio/web build
pm2 start apps/web/dist/server/entry.mjs --name radio-web --update-env
pm2 save
pm2 startup  # seguí las instrucciones para arrancar en boot
```

### Nginx reverse proxy

`/etc/nginx/sites-available/radio-web`:

```nginx
server {
  listen 80;
  server_name radio.tu-dominio.com;

  location / {
    proxy_pass http://127.0.0.1:4321;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/radio-web /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d radio.tu-dominio.com
```

### CORS en Directus

Editá el `.env` de Directus:

```
CORS_ENABLED=true
CORS_ORIGIN=https://radio.tu-dominio.com,https://cms.tu-dominio.com
```

Reiniciá Directus para que tome efecto.

### Backup diario del CMS

Ejemplo con Postgres (agrega al cron del server):

```
0 3 * * * pg_dump -Fc directus | gzip > /var/backups/directus/$(date +\%F).sql.gz && find /var/backups/directus -mtime +14 -delete
```

Y subilo a S3 / R2 / Backblaze con `rclone`.

## Roadmap

- [x] Estructura del monorepo
- [x] Sitio Astro SSR con SEO, sitemap, robots, JSON-LD
- [x] Widget de radio persistente (live + episodios)
- [x] Formulario de contacto con throttling + honeypot
- [x] Directus Live Preview con draft mode
- [x] Directus MCP configurado + colecciones creadas
- [ ] Auditoría Lighthouse 90+
- [ ] Documentación de instalación paso a paso para venta

## Licencia

Propietario. Contactá al autor antes de redistribuir.
