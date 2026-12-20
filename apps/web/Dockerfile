# syntax=docker/dockerfile:1
# Imagen de apps/web (Next.js standalone). El contexto es la RAÍZ del monorepo:
#   docker build -f apps/web/Dockerfile -t paisabor-web .
# Coolify: Build Pack "Dockerfile", Base Directory "/", Dockerfile Location "/apps/web/Dockerfile", puerto 3000.

FROM node:24-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# 1) Dependencias. Solo los package.json + el lock: si no cambian, Docker reutiliza esta capa.
FROM base AS deps
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
COPY packages/config/package.json packages/config/
RUN npm ci -w @paisabor/web --no-audit --no-fund

# 2) Build. Las NEXT_PUBLIC_* quedan escritas en el JavaScript del navegador durante el build,
#    por eso llegan como ARG (en Coolify: variables marcadas como de build). Nunca van secretos aquí.
FROM deps AS build
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_PROTOTIPO=true
ARG NEXT_PUBLIC_FEEDBACK_URL
ARG NEXT_PUBLIC_DEMO_MODE
ARG NEXT_PUBLIC_DEMO_CLIENTE_EMAIL
ARG NEXT_PUBLIC_DEMO_CLIENTE_PASSWORD
ARG NEXT_PUBLIC_DEMO_ADMIN_EMAIL
ARG NEXT_PUBLIC_DEMO_ADMIN_PASSWORD
ENV NEXT_OUTPUT_STANDALONE=true
COPY apps/web apps/web
RUN npm run build -w @paisabor/web

# 3) Imagen final: solo el servidor standalone, los estáticos y public/.
FROM base AS runner
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
CMD ["node", "apps/web/server.js"]
