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
ARG API_URL=
ENV API_URL=${API_URL} \
	NODE_ENV=production

COPY packages/shared ./packages/shared
COPY apps/api/src ./apps/api/src
COPY apps/web ./apps/web

RUN bun run --cwd apps/web build

FROM oven/bun:1.5.0-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
	HOST=0.0.0.0 \
	PORT=3001

COPY --from=build --chown=bun:bun /app/apps/web/build ./build

USER bun
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
	CMD bun -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3001) + '/').then((r) => process.exit(r.status < 500 ? 0 : 1)).catch(() => process.exit(1))"

CMD ["bun", "build/index.js"]
