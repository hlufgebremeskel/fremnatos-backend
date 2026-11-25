# ── Stage 1: Build ───────────────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /usr/src/app

COPY package*.json ./
COPY tsconfig*.json ./
COPY nest-cli.json ./

RUN npm ci

COPY apps ./apps
COPY libs ./libs

RUN npm run build notification-service

# ── Stage 2: Production ──────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Includes both dist/apps/notification-service/main.js and email/templates/*
COPY --from=builder /usr/src/app/dist/apps/notification-service ./dist/apps/notification-service
COPY --from=builder /usr/src/app/apps/notification-service/src/email/templates ./dist/apps/notification-service/email/templates

EXPOSE 3006

USER node

CMD ["node", "dist/apps/notification-service/main"]
