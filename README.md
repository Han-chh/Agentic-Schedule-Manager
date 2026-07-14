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

## Networking

- Development binds to `127.0.0.1` by default.
- LAN access is disabled unless explicitly enabled in configuration later.

## Data

- SQLite database path will default to `./data/schedule-manager.db`.
- Backups and export flows will be added in later phases.
