# Schedule Agent Interface

This document explains how an AI agent should connect to, operate, and deploy against the Agentic Schedule Manager.

Chinese documentation: [README.zh-CN.md](README.zh-CN.md)

## Connection Model

The recommended agent connection is the local CLI:

```bash
npm run cli -- <command> --json
```

Run commands from the repository root. Always pass `--json` so the agent receives stable response envelopes:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

The CLI talks directly to the same domain service and SQLite database used by the API. The browser/server does not need to be running for CLI-based agent operations.

For MCP integration, wrap each MCP tool around one CLI command and pass `--json`. The proposed MCP tool surface is documented in [MCP.md](MCP.md). The reusable agent skill is documented in [SKILL.md](SKILL.md).

To bootstrap a new autonomous agent, use [BOOTSTRAP_PROMPT.md](BOOTSTRAP_PROMPT.md). It tells the agent how to read the repository docs, verify the CLI, install or mirror the MCP and skill assets in its own workspace when supported, and keep a git audit trail.

## Deployment for Agent Use

Development deployment:

```bash
./start
```

Windows:

```bat
start.cmd
```

Production-style local deployment:

```bash
npm install
npm run build
npm run start
```

Verify the CLI interface:

```bash
npm run cli -- health --json
```

Verify the full agent CLI workflow:

```bash
npm run test -- tests/integration/cli.test.ts
```

Stop local services when needed:

```bash
./shutdown
```

Windows:

```bat
shutdown.cmd
```

## Agent Capabilities

The agent can safely operate these planning resources through the CLI:

- Events: create, list, get, update, complete, reopen, cancel, delete.
- Todos: create, list, get, update, complete, reopen, delete.
- Goals: create, list, get, update, complete, reopen, delete.
- Reflections: set, get, clear.
- Aggregates: read day, week, month, and year plans.
- Settings: read and update planning settings.
- Categories and tags: create and list.
- Data operations: import, export, backup.

Core planning semantics:

- Event: fixed date plus fixed start/end time.
- Todo: flexible date-attached task without a required time block.
- Goal: desired outcome for a daily, weekly, monthly, or yearly scope.
- Reflection: review text for a daily, weekly, monthly, or yearly scope.

Scope key formats:

- Daily: `YYYY-MM-DD`, for example `2026-07-14`.
- Weekly: ISO week key `YYYY-Www`, for example `2026-W29`.
- Monthly: `YYYY-MM`, for example `2026-07`.
- Yearly: `YYYY`, for example `2026`.

## Command Examples

Events:

```bash
npm run cli -- event create --date 2026-07-14 --title "Doctor visit" --start 08:00 --end 09:00 --json
npm run cli -- event list --date 2026-07-14 --json
npm run cli -- event complete --id evt_x --json
npm run cli -- event cancel --id evt_x --json
```

Todos:

```bash
npm run cli -- todo create --date 2026-07-14 --title "Buy batteries" --priority HIGH --json
npm run cli -- todo list --date 2026-07-14 --json
npm run cli -- todo complete --id todo_x --json
```

Goals:

```bash
npm run cli -- goal create --scope daily --scope-key 2026-07-14 --title "Finish daily plan" --json
npm run cli -- goal create --scope weekly --scope-key 2026-W29 --title "Ship calendar improvements" --json
npm run cli -- goal complete --id goal_x --json
```

Reflections:

```bash
npm run cli -- reflection set --scope daily --scope-key 2026-07-14 --content "Kept fixed-time work separate from flexible todos." --json
npm run cli -- reflection get --scope daily --scope-key 2026-07-14 --json
```

Aggregate reads:

```bash
npm run cli -- day get --date 2026-07-14 --json
npm run cli -- week get --scope-key 2026-W29 --json
npm run cli -- month get --scope-key 2026-07 --json
npm run cli -- year get --scope-key 2026 --json
```

Data operations:

```bash
npm run cli -- import tests/fixtures/import-plan.json --dry-run --json
npm run cli -- export --output data/exports/schedule-export.json --json
npm run cli -- backup --json
```

## Capability Boundaries

The agent must stay within these boundaries:

- Do not create an event unless the user provides a fixed date, start time, and end time.
- Do not turn flexible work into an event just to make it visible on the calendar.
- Do not silently resolve or hide schedule conflicts.
- Do not silently convert a conflicting event into a todo.
- Do not invent missing dates, times, titles, or scope keys when the user request is ambiguous.
- Do not delete, cancel, or overwrite existing items unless the user clearly requested it.
- Do not change database files directly; use CLI/API operations.
- Do not expose the service beyond localhost unless the user explicitly requests network access and accepts the lack of authentication in this version.
- Do not claim support for recurring events, cloud sync, multi-user collaboration, external calendar integration, reminders, or notifications. These are out of scope for the current version.

Error handling:

- Exit code `2`: validation error. Ask for missing or corrected fields.
- Exit code `3`: not found. Refresh data before retrying.
- Exit code `4`: schedule conflict. Ask the user to choose another time, update the existing event, or record the item as a flexible todo.
- Exit code `5`: import partial failure. Report failed records and preserve the import summary.

## Weekly Comparison Behavior

For weekly daily comparison:

1. Call `week get` to retrieve the week-level aggregate.
2. Call `day get` for each date in the week to retrieve daily goals.
3. Count only daily goals in each day row.
4. Keep weekly goals separate because they apply to the whole week.
