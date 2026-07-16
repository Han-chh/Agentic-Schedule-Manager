# Changelog

## Unreleased

## 0.2.1 - 2026-07-16

### Fixed

- Windows startup now detects missing `.cmd` command shims in copied or incomplete `node_modules` directories and performs a clean dependency installation.
- Windows startup keeps the console open after a failure so the error remains visible instead of the window closing immediately.

## 0.2.0 - 2026-07-16

### Added

- v0.2.0 settings version display and weekly calendar display-range controls with validation.
- Agent CLI update commands for checking, applying, and monitoring software updates.
- Windows deployment hardening: Chinese-path-safe startup, `node:sqlite` instead of `better-sqlite3`, `concurrently` install checks, and cross-platform `tsx` execution through Node.
- Settings-page update checks against `Han-chh/Agentic-Schedule-Manager` `main`, including commit details, safe-update blockers, automatic SQLite/JSON backups, fast-forward installation, build, and database migration status.
- Phase 0 product, architecture, data model, API, CLI, UI/UX, testing, risk, and progress documentation.
- Phase 1 workspace scaffold with React web shell, Fastify server, CLI health command, shared config, testing setup, and loopback-only runtime defaults.
- Phase 2 domain and persistence foundation with SQLite migrations, planner repository, conflict-safe event writes, and aggregate services.
- Phase 3 API CRUD and aggregate endpoints with unified error envelopes.
- Phase 4 direct-service CLI commands for core planning entities and aggregate reads.
- Completed Phase 2-4 gaps with settings, categories, tags, export, reflection file input, and CLI/API integration tests.
- Phase 5 import/export/backup workflow with dry-run, atomic import, continue-on-error, externalId idempotency, reusable fixture data, API endpoints, CLI commands, and tests.
- Phase 6 responsive frontend design system with shared tokens, UI primitives, app navigation, and route skeletons.
- Frontend English/Chinese locale packs with a persisted in-app language switcher and localized route skeleton copy.
- Phase 7-9 frontend flows for weekly event CRUD, todo completion, daily reflection autosave, daily goals, review goals, scoped reflections, and aggregate stats.
