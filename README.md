# Fremnatos Charity Organization — Backend Monorepo

NestJS 11 microservices backend powering the **Fremnatos Social Development Organization** platform, using an HTTP API Gateway, internal TCP RPC microservices, separated PostgreSQL 16 databases via TypeORM, JWT/RBAC authentication, and Handlebars SMTP notifications.

---

## Architecture Overview

| Application | Transport / Port | Database | Responsibilities |
| :--- | :--- | :--- | :--- |
| `api-gateway` | HTTP `3000` | — | Public REST entrypoint, Swagger (`/api/docs`), Helmet, CORS, Throttler, global `ValidationPipe`, `AllExceptionsFilter`, `JwtAuthGuard` / `OptionalJwtAuthGuard` / `RolesGuard`, `/api/health` |
| `auth-service` | TCP `3001` | `auth_db` | Registration, bcrypt password hashing, JWT access/refresh rotation, email verification, role updates |
| `user-service` | TCP `3002` | `user_db` | User profiles, decoupled role/status management, expert membership application workflow & approval tracking |
| `content-service` | TCP `3003` | `content_db` | News posts, community events, view/like counters, and moderated public comments |
| `requests-service` | TCP `3004` | `requests_db` | Contact inquiries, volunteer applications, partnership proposals, fundraising requests, community membership inquiries |
| `admin-service` | TCP `3005` | — | Internal admin microservice scaffold |
| `notification-service` | TCP `3006` | — | Event-driven transactional emails (`welcome`, `membership-received`, `membership-status-update`, `request-received`, `request-status-updated`) |
| `libs/common` (`@app/common`) | Library | — | Shared message/event patterns, roles/status enums, decorators, pagination DTO, `ServiceTokenGuard` |

---

## Prerequisites

- **Node.js** `20+` (LTS recommended) and **npm** `10+`
- **PostgreSQL 16** (or Docker + Docker Compose via `docker-compose.yml`)
- **SMTP Server** (Mailpit included in `docker-compose.yml` for local testing on ports `1025`/`8025`)

---

## Quick Start (Local Development)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the example templates and populate local credentials (never commit `.env` files):

```bash
cp .env.example .env
cp apps/api-gateway/.env.example apps/api-gateway/.env
cp apps/auth-service/.env.example apps/auth-service/.env
cp apps/user-service/.env.example apps/user-service/.env
cp apps/content-service/.env.example apps/content-service/.env
cp apps/requests-service/.env.example apps/requests-service/.env
cp apps/admin-service/.env.example apps/admin-service/.env
cp apps/notification-service/.env.example apps/notification-service/.env
```

> Ensure `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `SERVICE_AUTH_TOKEN` match between `api-gateway` and `auth-service`.

### 3. Bootstrap Infrastructure (PostgreSQL, Redis, Mailpit)

```bash
docker compose up -d
```

`init-databases.sh` automatically initializes `auth_db`, `user_db`, `requests_db`, and `content_db`. Local development exposes Docker PostgreSQL on host port `5433` (`${POSTGRES_PORT:-5433}:5432`) to avoid conflicts with local Windows PostgreSQL services on `5432`.

### 4. Start All Services

Run each service in development watch mode (in separate terminals or via a process manager):

```bash
npx nest start api-gateway --watch
npx nest start auth-service --watch
npx nest start user-service --watch
npx nest start content-service --watch
npx nest start requests-service --watch
npx nest start admin-service --watch
npx nest start notification-service --watch
```

### 5. Seed Initial Data (Optional)

```bash
npm run seed
```

Seeds baseline admin/member accounts and published news/event content.

- **API Gateway:** `http://localhost:3000`
- **Health Check:** `http://localhost:3000/api/health`
- **Swagger UI:** `http://localhost:3000/api/docs`
- **Mailpit UI:** `http://localhost:8025`

---

## Build, Lint & Test Scripts

```bash
# Build all monorepo apps & shared library
npm run build

# Unit tests across all services and libs (Jest)
npm test

# End-to-end API Gateway integration tests (Supertest)
npm run test:e2e

# Code formatting & linting
npm run lint
```

---

## Production Container Deployment

All seven services include multi-stage production Dockerfiles (`builder` -> minimal `node:20-alpine` runtime running as non-root `node`). Internal TCP hosts and ports are configured dynamically via `*_SERVICE_HOST` / `*_SERVICE_PORT` environment variables.

Set required secrets (`POSTGRES_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SERVICE_AUTH_TOKEN`, `MAIL_HOST`) in your environment or root `.env`, then deploy with:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```
