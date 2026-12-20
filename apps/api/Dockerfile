# syntax=docker/dockerfile:1
# Imagen de apps/api (Fastify). El contexto es la RAÍZ del monorepo:
#   docker build -f apps/api/Dockerfile -t paisabor-api .
# Coolify: Build Pack "Dockerfile", Base Directory "/", Dockerfile Location "/apps/api/Dockerfile", puerto 4000.
# Las variables (DATABASE_URL, MOLLIE_API_KEY...) se ponen en Coolify y llegan al arrancar, no en el build.

FROM node:24-alpine AS base
WORKDIR /app

# Copia solo los package.json del monorepo + el lock (capa reutilizable mientras no cambien)
FROM base AS manifiestos
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/config/package.json packages/config/

# 1) Dependencias completas (incluye TypeScript) y compilación de shared + api
FROM manifiestos AS build
RUN npm ci -w @paisabor/api -w @paisabor/shared --no-audit --no-fund
COPY packages/config packages/config
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN npm run build -w @paisabor/shared && npm run build -w @paisabor/api

# 2) Imagen final: dependencias de producción y el JavaScript compilado
FROM manifiestos AS runner
ENV NODE_ENV=production PORT=4000 HOST=0.0.0.0
RUN npm ci --omit=dev -w @paisabor/api -w @paisabor/shared --no-audit --no-fund && npm cache clean --force
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/apps/api/dist apps/api/dist
USER node
WORKDIR /app/apps/api
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:4000/health >/dev/null || exit 1
CMD ["node", "dist/server.js"]
