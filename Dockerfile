# syntax=docker/dockerfile:1.7
#
# Multi-stage build para @radio/web (Astro SSR + pnpm monorepo).
#
# Stages:
#   1. deps       — instala workspaces con lockfile congelado (cacheable)
#   2. builder    — compila Astro (SSR bundle en dist/)
#   3. prod-deps  — pnpm deploy → node_modules limpio con solo prod deps de web
#   4. runtime    — imagen final minimal (alpine + dist + prod deps + user no-root)
#
# NOTA: no se pasan secretos como ARG. El build de Astro NO contacta Directus
# porque no hay pages con `prerender = true` — todo es SSR runtime.

# ---------- 1. deps ----------
FROM node:20-alpine AS deps
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
WORKDIR /app

# Copiar solo manifests para maximizar cache hit de docker layers
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json .npmrc turbo.json ./
COPY apps/web/package.json ./apps/web/
COPY packages/sdk-directus/package.json ./packages/sdk-directus/
COPY packages/ui/package.json ./packages/ui/
COPY packages/config/package.json ./packages/config/

RUN --mount=type=cache,id=pnpm,target=/pnpm-store \
    pnpm config set store-dir /pnpm-store && \
    pnpm install --frozen-lockfile

# ---------- 2. builder ----------
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
WORKDIR /app

# Vars públicas necesarias en build (se inyectan en el bundle client)
ARG PUBLIC_SITE_URL=http://localhost:4321
ARG PUBLIC_DIRECTUS_URL=http://localhost:8055
ENV PUBLIC_SITE_URL=$PUBLIC_SITE_URL \
    PUBLIC_DIRECTUS_URL=$PUBLIC_DIRECTUS_URL

# Reusar node_modules del stage deps
COPY --from=deps /app ./
COPY . .

RUN pnpm --filter @radio/web build

# ---------- 3. prod-deps ----------
# pnpm deploy resuelve workspace:* y hoistea solo las prod deps de @radio/web
FROM deps AS prod-deps
WORKDIR /app
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm-store \
    pnpm --filter @radio/web deploy --prod --legacy /prod-web

# ---------- 4. runtime ----------
FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4321

# Usuario no-root
RUN addgroup -g 1001 -S nodejs && \
    adduser -S astro -u 1001 -G nodejs

COPY --from=prod-deps --chown=astro:nodejs /prod-web/node_modules ./node_modules
COPY --from=prod-deps --chown=astro:nodejs /prod-web/package.json ./package.json
COPY --from=builder   --chown=astro:nodejs /app/apps/web/dist ./dist

USER astro
EXPOSE 4321

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD wget -qO- http://127.0.0.1:${PORT}/ >/dev/null 2>&1 || exit 1

CMD ["node", "./dist/server/entry.mjs"]
