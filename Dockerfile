# lesson-hub container: Next.js standalone server on Node 24, run as a non-root user.
# Build:  docker build -t lesson-hub .
# Data (database and media, once those exist) lives in /data: mount a volume there.

FROM node:26.15.0-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1

# Install dependencies (dev dependencies too: the build needs them).
FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --no-audit --no-fund

# Build the app.
FROM base AS builder
WORKDIR /app
# Coolify's build container has less memory than the host; cap the heap so a
# failed build says so instead of dying silently.
ENV NODE_OPTIONS="--max-old-space-size=3072"
# The public address, for full links in link previews (see src/app/layout.tsx).
ARG BETTER_AUTH_URL
ENV BETTER_AUTH_URL=${BETTER_AUTH_URL}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Run it.
FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=8310 \
    HOSTNAME=0.0.0.0 \
    DATA_DIR=/data

# curl: Coolify's health check uses it. tini: runs as PID 1 and cleans up
# finished health-check processes, which Node would leave behind as zombies.
RUN apt-get update \
 && apt-get install -y --no-install-recommends curl tini \
 && rm -rf /var/lib/apt/lists/*

RUN groupadd --system --gid 1001 nodejs \
 && useradd --system --uid 1001 --gid nodejs --no-create-home nextjs

# App files stay owned by root, so the running app can't change its own code.
# Only /data and the Next.js cache folder are writable by the app user.
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
RUN mkdir -p /data .next/cache \
 && chown nextjs:nodejs /data .next/cache

# Coolify passes the commit being deployed; the health check reports it.
ARG SOURCE_COMMIT
ENV SOURCE_COMMIT=${SOURCE_COMMIT}

USER nextjs
EXPOSE 8310
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8310/api/health || exit 1

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "server.js"]
