# RSS Server API — multi-stage build. Michael Teixeira.

# -------- Stage 1: dependencies --------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# -------- Stage 2: build --------
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# The Prisma client is generated source, not committed, so it has to be
# regenerated inside the image before the Next build can type-check against it.
RUN npx prisma generate
RUN npm run build

# -------- Stage 3: migrator --------
# Runs schema migrations and seeding as a separate one-shot container before
# the API starts. Kept distinct from the runtime image because the Prisma CLI
# needs the full dependency tree, which the standalone runtime deliberately
# trims away.
FROM builder AS migrator
CMD ["sh", "-c", "npx prisma migrate deploy && npm run seed"]

# -------- Stage 4: production --------
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# tini reaps zombies and forwards signals, so `docker stop` shuts the
# Node process down cleanly instead of timing out.
RUN apk add --no-cache tini

# Run as a non-root user rather than root.
RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

# Next's standalone output already contains the trimmed node_modules it needs.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000
ENV PORT=3000 HOSTNAME=0.0.0.0

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "server.js"]
