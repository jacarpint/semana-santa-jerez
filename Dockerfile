# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Dependencias (incluye devDependencies: el build las necesita)
# ---------------------------------------------------------------------------
FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# ---------------------------------------------------------------------------
# Build
# ---------------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1

# Las variables NEXT_PUBLIC_* se incrustan en el bundle en tiempo de build.
# `GITHUB_SHA` alimenta el BUILD_ID del service worker: sin él, todos los
# despliegues compartirían el mismo id y la PWA no se actualizaría.
ARG NEXT_PUBLIC_SITE_URL="https://carrera-oficial-jerez.es"
ARG NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
ARG GITHUB_SHA=""
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_VAPID_PUBLIC_KEY=$NEXT_PUBLIC_VAPID_PUBLIC_KEY \
    GITHUB_SHA=$GITHUB_SHA

COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ---------------------------------------------------------------------------
# Runtime (solo el servidor standalone)
# ---------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    PGLITE_DATA_DIR=/data/pglite \
    CARRERA_DATA_DIR=/data/temporada/2027 \
    # Todas las horas del dominio son hora local de Jerez. Sin TZ, un contenedor
    # arranca en UTC y los horarios de salida, cortes y "minutos para…" se
    # desplazan una o dos horas.
    TZ=Europe/Madrid

RUN apk add --no-cache tzdata \
    && addgroup -g 1001 -S nodejs \
    && adduser -S nextjs -u 1001 \
    && mkdir -p /data/pglite /data/temporada/2027 \
    && chown -R nextjs:nodejs /data

# `.next/standalone` ya incluye un `node_modules` mínimo y `server.js`.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

# Cinturón y tirantes: PGlite carga WASM desde su propio paquete.
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@electric-sql/pglite ./node_modules/@electric-sql/pglite

# Utilidades de operación que se ejecutan con `docker compose exec`.
COPY --from=builder --chown=nextjs:nodejs /app/scripts/auth-hash.mjs ./scripts/auth-hash.mjs
COPY --from=builder --chown=nextjs:nodejs /app/scripts/push-keys.mjs ./scripts/push-keys.mjs

USER nextjs
EXPOSE 3000

# `/api/salud` comprueba base, esquema, snapshot y configuración de push.
# Devuelve 503 si algo impide servir la app; wget lo trata como fallo.
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/salud > /dev/null || exit 1

CMD ["node", "server.js"]
