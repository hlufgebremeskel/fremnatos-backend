# ── Stage 1: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig*.json ./
COPY nest-cli.json ./

RUN npm ci

COPY apps ./apps
COPY libs ./libs

RUN npm run build requests-service

# ── Stage 2: Production ──────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /usr/src/app/dist/apps/requests-service ./dist/apps/requests-service

EXPOSE 3004

USER node

CMD ["node", "dist/apps/requests-service/main"]
