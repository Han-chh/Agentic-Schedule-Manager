# Agentic Schedule Manager

Agentic Schedule Manager is a local-first planning system for a single user. It includes a React browser UI, Fastify REST API, SQLite persistence, and an agent-friendly CLI. All entry points share the same domain rules.

Chinese documentation: [README.zh-CN.md](README.zh-CN.md)

## Features

- Weekly planning with a seven-day calendar view.
- Daily execution with events, todos, goals, reflections, and completion stats.
- Daily, weekly, monthly, and yearly goals/reflections.
- Conflict detection for overlapping fixed-time events.
- Local SQLite storage with migrations.
- Import, export, and SQLite backup.
- Settings, categories, and tags.
- GitHub update checks and guarded in-place updates with automatic data backups.
- REST API for the browser app and integrations.
- CLI designed for local AI agents and automation.

Planning semantics:

- Events are fixed-time blocks with a date, start time, and end time.
- Todos are flexible date-attached tasks without a fixed time window.
- Goals are outcomes for a day, week, month, or year.
- Reflections are free-form review notes for a day, week, month, or year.

## Stack

- React + Vite + TypeScript
- Fastify + Node 24 `node:sqlite` + SQL migrations
- Commander CLI
- Vitest + Playwright

## Requirements

- Node.js 24+
- npm 11+

## Configuration

Copy `.env.example` to `.env` when custom runtime settings are needed:

```bash
cp .env.example .env
```

Available settings:

```text
APP_HOST=127.0.0.1
APP_PORT=3001
WEB_HOST=127.0.0.1
WEB_PORT=5173
TIMEZONE=Asia/Shanghai
ALLOW_LAN=false
DATABASE_URL=./data/schedule-manager.db
```

Development binds to `127.0.0.1` by default. Keep that default for private local use.

## Quick Start

macOS/Linux:

```bash
./start
```

Windows:

```bat
start.cmd
```

The start script detects the operating system, verifies Node.js and npm, installs dependencies, and starts both the web app and API service.

Open:

```text
http://127.0.0.1:5173
```

Stop local services:

```bash
./shutdown
```

Windows:

```bat
shutdown.cmd
```

The shutdown script stops services listening on the configured `WEB_PORT` and `APP_PORT`, defaulting to `5173` and `3001`.

## Development Commands

```bash
npm install
npm run dev
npm run build
npm run start
npm run test
npm run lint
npm run typecheck
```

`npm run dev` starts Vite and the Fastify API together. `npm run build` builds the web app, server, and CLI. `npm run start` runs the built server, which serves the API and built web assets from one process.

On Windows, `start.cmd` is encoded for Chinese paths and switches to UTF-8 before reading non-ASCII paths. It skips dependency installation only when the Windows `concurrently.cmd` and `vite.cmd` command shims both exist; otherwise npm regenerates the dependencies and platform-specific shims with `--ignore-scripts` to avoid native build hooks. The window pauses after a startup failure so the error remains visible.

## Usage Guide

Use the browser UI for normal planning:

- Week page: create and review fixed-time events and flexible todos.
- Day page: review a day, complete work, manage daily goals, and write daily reflection.
- Month page: inspect monthly planning and progress.
- Review page: manage weekly, monthly, and yearly goals/reflections.
- Settings page: manage timezone, locale, layout, categories, tags, import/export, and backups.

Use the CLI for automation and agent workflows:

```bash
npm run cli -- health --json
npm run cli -- day get --date 2026-07-14 --json
npm run cli -- week get --scope-key 2026-W29 --json
```

Common examples:

```bash
npm run cli -- event create --date 2026-07-14 --title "Focus block" --start 09:00 --end 10:00 --json
npm run cli -- todo create --date 2026-07-14 --title "Organize meeting notes" --priority HIGH --json
npm run cli -- goal create --scope weekly --scope-key 2026-W29 --title "Finish the first release" --json
npm run cli -- reflection set --scope daily --scope-key 2026-07-14 --content-file reflection.md --json
npm run cli -- import tests/fixtures/import-plan.json --dry-run --json
npm run cli -- export --output data/exports/schedule-export.json --json
npm run cli -- backup --json
npm run cli -- update check --json
npm run cli -- update apply --json
```

Main CLI areas:

- `event`: create, list, get, update, complete, reopen, cancel, delete.
- `todo`: create, list, get, update, complete, reopen, delete.
- `goal`: create, list, get, update, complete, reopen, delete.
- `reflection`: set, get, clear.
- `day`, `week`, `month`, `year`: aggregate reads.
- `settings`: get and update planning settings.
- `category`, `tag`: create and list taxonomy items.
- `import`, `export`, `backup`: data portability and safety.
- `update`: check, apply, and inspect the current CLI updater status.

Prefer `--json` for scripts and agents. Successful JSON output uses:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

## Agent Connection

Agents should connect through the CLI:

```bash
npm run cli -- <command> --json
```

The CLI uses the same application service and SQLite database as the API, so it does not require the web server to be running.

For MCP-style integration, map each MCP tool to a CLI command and always pass `--json`. The intended MCP surface is documented in [agent/MCP.md](agent/MCP.md). Agent operating rules are documented in [agent/README.md](agent/README.md) and [agent/SKILL.md](agent/SKILL.md).

Use [agent/BOOTSTRAP_PROMPT.md](agent/BOOTSTRAP_PROMPT.md) when starting a fresh agent. The prompt instructs the agent to learn Agentic Schedule Manager from the repository docs, install or mirror the MCP and skill assets in its own workspace when supported, verify the CLI, and keep git history visible while it works.

Agent safety rules:

- Do not create events without a fixed start and end time.
- Use todos for flexible work.
- Do not hide schedule conflicts.
- Use explicit `complete` and `reopen` commands for completion state changes.
- Ask for clarification when required scheduling fields are missing.

## Deployment

This project is designed for local deployment on a trusted machine.

Local production build:

```bash
npm install
npm run build
npm run start
```

After build, the Fastify server serves:

- REST API under `/api`
- Built web app from `apps/web/dist`

Default production URL:

```text
http://127.0.0.1:3001
```

Recommended steps:

1. Copy `.env.example` to `.env` and confirm host, port, timezone, and database path.
2. Run `npm install`.
3. Run `npm run build`.
4. Run `npm run start`.
5. Verify with `npm run cli -- health --json`.
6. Create a backup before importing real data: `npm run cli -- backup --json`.

Keep `APP_HOST=127.0.0.1` unless network access is intentionally required. This version does not include authentication, user accounts, cloud sync, or multi-user permissions.

## Data Management

- Default SQLite database: `./data/schedule-manager.db`
- SQLite engine: Node 24 built-in `node:sqlite` `DatabaseSync`, so Windows installs do not require `better-sqlite3`, GitHub prebuild downloads, Visual Studio Build Tools, or C++ compilation.
- JSON export: `npm run cli -- export --output data/exports/schedule-export.json --json`
- JSON import dry run: `npm run cli -- import <file> --dry-run --json`
- JSON import apply: `npm run cli -- import <file> --json`
- SQLite backup: `npm run cli -- backup --json`

Import supports dry-run validation, atomic default behavior, `--continue-on-error`, `--source`, and `externalId` idempotency.

## Software Updates

The Settings page and CLI can compare the installed Git commit with `origin/main`, show incoming commits, and install a fast-forward update. Automatic installation is available only on the `main` branch with a clean working tree. Before source files change, the updater creates both a SQLite backup and a JSON export, then installs dependencies, builds the new version, and opens the existing database so pending migrations run. Restart the application after a successful update.

Agent-facing update commands:

```bash
npm run cli -- update check --json
npm run cli -- update status --json
npm run cli -- update apply --json
```

`update apply` waits until the update finishes and returns the final status.

## Validation

```bash
npm run test
npm run lint
npm run typecheck
```

The CLI agent workflow is covered by `tests/integration/cli.test.ts`.
