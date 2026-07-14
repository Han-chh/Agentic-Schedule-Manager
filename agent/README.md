# Schedule Agent Interface

This directory documents how an agent should operate the local schedule manager.

## Core Semantics

- Schedule events record tasks that must happen at a specific date and time.
- Todos record flexible tasks that can be completed at any time on a date.
- Goals record desired outcomes for a day, week, month, or year.
- Reflections record free-form notes for a day, week, month, or year.

Agents must not put flexible work into events just to make it visible on a calendar. Use events only when a task has a fixed start and end time, such as a meeting, appointment, class, call, or travel block. Use todos for flexible work such as buying supplies, drafting notes, reading, chores, or follow-ups.

## CLI Entry Point

Use:

```bash
npm run cli -- <command> --json
```

Always prefer `--json` so results are machine-readable envelopes.

## Required Agent Capabilities

The CLI supports the complete agent workflow:

- Events: create, list, get, update, complete, reopen, cancel, delete.
- Todos: create, list, get, update, complete, reopen, delete.
- Goals: create, list, get, update, complete, reopen, delete for daily, weekly, monthly, and yearly scopes.
- Reflections: set, get, clear for daily, weekly, monthly, and yearly scopes.
- Aggregate reads: get day, week, month, and year plans.
- Weekly view controls: set weekly goals, write weekly reflection, and build per-day weekly comparisons from week/day aggregate reads.

## Scope Keys

- Daily: `YYYY-MM-DD`, for example `2026-07-14`.
- Weekly: ISO week key `YYYY-Www`, for example `2026-W29`.
- Monthly: `YYYY-MM`, for example `2026-07`.
- Yearly: `YYYY`, for example `2026`.

CLI scope names are case-insensitive in normal use. Recommended spellings are `daily`, `weekly`, `monthly`, and `yearly`.

## Completion Semantics

- Event incomplete state is `PLANNED`; completed state is `DONE`; cancelled state is `CANCELLED`.
- Todo incomplete state is `OPEN`; completed state is `DONE`.
- Goal incomplete state is `OPEN`; completed state is `DONE`.

Use the explicit `complete` and `reopen` commands when changing completion state.

## Weekly Daily Comparison

To compare each day inside a week, read the weekly aggregate for events and todos, then read each daily aggregate for daily goals. Do not mix weekly goals into the daily rows; weekly goals apply to the whole week.
