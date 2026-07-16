# Architecture

## Stack Decision

- Frontend: React, TypeScript, Vite, React Router, TanStack Query, Zustand, React Hook Form, Zod, date-fns, dnd-kit, CSS Modules, Lucide React.
- Backend: Fastify, TypeScript, Node 24 `node:sqlite`, SQL migrations, Zod.
- CLI: Commander.js with shared application services.
- Testing: Vitest, Testing Library, Playwright.

## Architectural Principles

- One trusted implementation of business rules.
- UI does not talk to SQLite directly.
- CLI defaults to direct application-service/database access for reliability when the server is not running.
- API and CLI share validation schemas, domain services, repositories, and error types.
- Database access is centralized in dedicated packages.
- Date/time utilities are pure and heavily tested.

## Workspace Layout

```text
apps/
  web/
  server/
  cli/
packages/
  shared/
  domain/
  database/
  api-client/
docs/
data/
tests/
```

## Package Responsibilities

- `apps/web`: React UI, routes, page-level state, API integration.
- `apps/server`: Fastify app, route registration, server startup, static file hosting in production.
- `apps/cli`: Commander entrypoint, output formatter, exit code mapping.
- `packages/shared`: shared types, constants, schemas, date/time utilities, formatting helpers.
- `packages/domain`: domain services, repositories interfaces, use cases, error mapping.
- `packages/database`: SQL migrations, Node 24 `node:sqlite` connection, repository implementations.
- `packages/api-client`: strongly typed client for web app use.

## Runtime Topology

- Development:
  - Web app runs on `127.0.0.1:${WEB_PORT}`.
  - API server runs on `127.0.0.1:${API_PORT}`.
  - Root `npm run dev` launches both processes together.
- Production/local start:
  - Fastify serves built static assets and API from one process on `127.0.0.1:${APP_PORT}` by default.

## Data Flow

1. UI calls API client.
2. API validates request with shared schemas.
3. Application service executes in `packages/domain`.
4. Repository implementation in `packages/database` performs transaction and persistence.
5. Domain result or typed error returns to API/CLI formatter.

CLI direct mode:

1. CLI parses command and validates input.
2. Application service executes directly using database repositories.
3. Structured formatter returns JSON or human-readable output.

## Concurrency Strategy

SQLite cannot express interval exclusion directly. Event writes will use a transaction with:

1. `BEGIN IMMEDIATE` transaction semantics through Drizzle/SQLite driver.
2. Query conflicting same-day events excluding current record when updating.
3. Abort with `SCHEDULE_CONFLICT` if overlap exists.
4. Insert/update event.

This prevents two near-simultaneous writes from bypassing conflict checks in separate transactions.

## Backup and Export Strategy

- Canonical data store is SQLite in `data/schedule-manager.db`.
- JSON export covers business entities with versioned schema.
- Backup command creates timestamped SQLite copies under `data/backups/`.
- Restore procedure is documented, not automated in v1.

## Key Decisions

- CLI default mode: direct shared services, optional `--api-url` mode for parity testing and remote future use.
- Scope entities: unified `goals` and `reflections` tables keyed by `scopeType` + `scopeKey`.
- Event times: store date separately from start/end minute offsets to avoid accidental UTC drift.
