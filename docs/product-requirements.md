# Product Requirements

## Overview

Agentic Schedule Manager is a local-first browser/server planning system for a single user. It provides weekly calendar planning, daily execution, periodic goals, reflections, a local REST API, and an agent-friendly CLI backed by one shared domain layer.

## Product Goals

- Deliver a reliable local planning system that runs on `127.0.0.1` by default.
- Make weekly planning the primary workflow while keeping daily, weekly, monthly, and yearly review flows connected.
- Ensure schedule conflict detection is enforced consistently in API, CLI, and UI flows.
- Provide stable machine-readable interfaces for local AI agents.
- Keep the first release extensible without overbuilding collaboration or cloud features.

## Assumptions

- Single user, single primary timezone, local device only in v1.
- Schedule events cannot span midnight in v1.
- Recurring events are out of scope in v1.
- Rich text is not required for v1 reflections; Markdown/plain multiline text is acceptable.
- Desktop is the primary target; narrow screens remain usable through responsive layouts and horizontal scrolling where needed.

## In Scope

- Weekly calendar view with seven day columns and vertical time axis.
- Daily detail view with events, todos, daily goals, daily reflection, and stats.
- Weekly, monthly, yearly goal/reflection pages with summary statistics.
- CRUD for events, todos, goals, reflections, categories, tags, and settings.
- Import/export/backup features.
- Shared domain logic for browser UI, REST API, and CLI.
- Validation, tests, local persistence, migrations, and documentation.

## Out of Scope

- Multi-user access, auth, accounts.
- Cloud sync, mobile apps, push/email notifications.
- External calendar integrations.
- Complex recurrence rules.
- Multi-timezone collaboration.
- Automatic AI planning and conflict resolution.

## Primary User Flows

1. Weekly planning
   - Open current week.
   - Review week goals summary.
   - Add events into time grid and todos into the all-day/todo area.
   - Navigate to adjacent weeks or return to current week.

2. Daily execution
   - Open a day from week view.
   - Review events and todos.
   - Update daily goals.
   - Write daily reflection and check task completion stats.

3. Periodic review
   - Open weekly/monthly/yearly review pages.
   - Update goals, write reflection, inspect aggregate completion metrics.

4. Agent automation
   - Use CLI to create/query/update/delete schedule data.
   - Import batch data with dry-run and idempotency.
   - Export data or create backups.

## Weekly View Interpretation

The requirement text contains a conflict between “each day in a column” and “horizontal axis contains time”. The product will follow the standard calendar interaction model:

- Horizontal axis: Monday to Sunday.
- Vertical axis: time from top to bottom.
- Left side: time labels.
- Each day occupies one column.

This interpretation is the authoritative UI design for v1.

## Acceptance Criteria Summary

- Today, selected day, and highlighted day have distinct visual states.
- Conflict validation is enforced on create, edit, drag, resize, import, and CLI operations.
- The same domain rules are used by API and CLI.
- Weekly, monthly, and yearly keys remain stable across boundary dates.
- Data remains persistent across restarts.
