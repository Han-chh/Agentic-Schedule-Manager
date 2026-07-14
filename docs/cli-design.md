# CLI Design

## Goals

- Stable machine-readable automation surface.
- Shared business rules with API/server.
- Reliable local execution even when the server is not running.

## Mode Decision

Primary mode: direct application service access.

Why:

- avoids requiring a running server for automation
- reduces failure modes for local agents
- keeps conflict handling close to the domain layer

Secondary mode:

- optional `--api-url http://127.0.0.1:3001/api`
- used for parity checks and future remote scenarios

## Binary Name

- `schedule-cli`
- during development exposed via `npm run cli -- ...`

## Output Contract

- `--json` required for automation
- stable envelope matches API response contract
- stderr may contain human-readable hints when `--json` is omitted

## Exit Codes

- `0` success
- `1` generic failure
- `2` invalid arguments
- `3` not found
- `4` schedule conflict
- `5` partial import failure
- `6` validation failure

## Commands

```text
schedule-cli health

schedule-cli event create|get|list|update|delete
schedule-cli todo create|get|list|update|complete|delete
schedule-cli goal create|list|update|delete
schedule-cli reflection set|get|clear

schedule-cli day get
schedule-cli week get
schedule-cli month get
schedule-cli year get

schedule-cli export
schedule-cli settings get|update
schedule-cli category create|list
schedule-cli tag create|list

schedule-cli import
schedule-cli backup
```

## Event Examples

```bash
schedule-cli event create --date 2026-07-14 --title "完成项目设计" --start 09:00 --end 11:00 --json
schedule-cli event update --id evt_123 --start 10:00 --end 11:00 --json
```

## Import Rules

- file format is versioned JSON
- validate with Zod/shared schema
- supports `--dry-run`
- supports `--atomic`
- supports `--continue-on-error`
- supports idempotency through `externalId`
- records `source` and batch metadata

## CLI Validation

- parse first, then validate with shared schemas
- consistent error codes across direct and API modes
- human and JSON formatters built from one normalized result object

## Phase 4 Implementation Status

Implemented in the current codebase:

- health
- event create/list/get/update/delete
- todo create/list/get/update/complete/delete
- goal create/list/update/delete
- reflection set/get/clear with `--content-file`
- day/week/month/year get
- settings get/update
- category create/list
- tag create/list
- export
- import with `--dry-run`, `--continue-on-error`, and externalId idempotency
- backup

Deferred:

- optional `--api-url` mode
