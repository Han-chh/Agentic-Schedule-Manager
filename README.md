# Local Schedule Manager

Local-first weekly planner with a React browser UI, Fastify API, SQLite persistence, and an agent-friendly CLI.

## Stack

- React + Vite + TypeScript
- Fastify + SQLite + Drizzle
- Commander CLI
- Vitest + Playwright

## Requirements

- Node.js 24+
- npm 11+

## Quick Start

```bash
npm install
npm run dev
```

Open:

```text
http://127.0.0.1:5173
```

## Commands

```bash
npm run dev
npm run build
npm run start
npm run test
npm run lint
npm run typecheck
npm run cli -- health --json
```

## CLI Examples

```bash
npm run cli -- event create --date 2026-07-14 --title "Focus block" --start 09:00 --end 10:00 --json
npm run cli -- todo create --date 2026-07-14 --title "Organize meeting notes" --priority HIGH --json
npm run cli -- goal create --scope weekly --scope-key 2026-W29 --title "Finish the first release" --json
npm run cli -- reflection set --scope daily --scope-key 2026-07-14 --content-file reflection.md --json
npm run cli -- day get --date 2026-07-14 --json
npm run cli -- import tests/fixtures/import-plan.json --dry-run --json
npm run cli -- import tests/fixtures/import-plan.json --json
npm run cli -- export --json
npm run cli -- export --output data/exports/schedule-export.json --json
npm run cli -- backup --json
```

## Networking

- Development binds to `127.0.0.1` by default.
- LAN access is disabled unless explicitly enabled in configuration later.

## Data

- SQLite database path will default to `./data/schedule-manager.db`.
- `/api/import` and `npm run cli -- import <file> --json` import versioned JSON plans.
- Import supports `--dry-run`, default atomic behavior, `--continue-on-error`, and `externalId` idempotency.
- `/api/export` and `npm run cli -- export --json` return a versioned JSON snapshot of the local data.
- `/api/backup` and `npm run cli -- backup --json` create timestamped SQLite backups.
