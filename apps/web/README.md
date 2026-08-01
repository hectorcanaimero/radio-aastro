# @radio/web

Aplicación Astro SSR para radios (en vivo + programas grabados).

Ver el `README.md` de la raíz del monorepo para setup, deploy y arquitectura general.

## Estructura interna

```
src/
  components/
    layout/       # Header, Footer, Nav
    player/       # RadioPlayer + island script
    home/         # Hero, BannerSlot
    programs/     # ProgramCard
    blog/         # PostCard
    ui/           # Container, Button, Card, SectionHeading
  layouts/
    BaseLayout.astro   # ClientRouter + player persistente + SEO
  lib/
    directus.ts        # singleton client + preview cookie helper
    seo.ts             # meta tags + JSON-LD helpers
    player-store.ts    # nanostores (volume, muted, currentSource...)
  pages/
    index.astro
    blog/
      index.astro
      [slug].astro
    programas/
      index.astro
      [slug].astro
    quienes-somos.astro
    contacto.astro
    api/
      contact.ts       # POST → Directus (throttle + honeypot)
      preview.ts       # setea cookie de draft-mode
      preview-exit.ts  # limpia cookie
    robots.txt.ts
    404.astro
```

## Comandos

```bash
pnpm dev          # dev
pnpm build        # build (astro check + astro build)
pnpm check        # type check
pnpm start        # producción (después de build)
```

## Puntos clave para modificar

- **Diseño / paleta**: `packages/config/tailwind.preset.js` (compartido) + `src/styles/global.css`
- **Rutas / navegación**: `src/components/layout/Nav.astro`
- **Layout del player**: `src/components/player/RadioPlayer.astro`
- **Comportamiento del player**: `src/components/player/radio-player-island.ts`
- **Queries a Directus**: `packages/sdk-directus/src/collections.ts`
