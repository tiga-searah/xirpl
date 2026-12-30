# syntax=docker/dockerfile:1.7

FROM oven/bun:1.5.0-alpine AS deps
WORKDIR /app

COPY package.json bun.lock ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY apps/mobile/package.json ./apps/mobile/
COPY packages/shared/package.json ./packages/shared/

RUN bun install --frozen-lockfile --ignore-scripts

FROM deps AS build
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN bun build apps/api/src/index.ts apps/api/src/lib/db/migrate.ts apps/api/src/lib/db/seeders/index.ts \
	--outdir apps/api/dist \
	--target bun \
	--minify

FROM oven/bun:1.5.0-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
	HOST=0.0.0.0 \
	PORT=3000

COPY --from=build --chown=bun:bun /app/apps/api/package.json ./package.json
COPY --from=build --chown=bun:bun /app/apps/api/dist ./dist
COPY --from=build --chown=bun:bun /app/apps/api/.drizzle ./.drizzle

USER bun
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
	CMD bun -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["sh", "-c", "bun dist/lib/db/migrate.js && exec bun dist/index.js"]
