# Agent MCP Design

This document defines the MCP surface an agent should expose for Agentic Schedule Manager. The current implementation target is the local CLI; each MCP tool maps directly to a CLI command and should pass `--json`.

## Tool Naming

Use a small, explicit tool set:

- `schedule_event_create`
- `schedule_event_list`
- `schedule_event_get`
- `schedule_event_update`
- `schedule_event_complete`
- `schedule_event_reopen`
- `schedule_event_cancel`
- `schedule_event_delete`
- `schedule_todo_create`
- `schedule_todo_list`
- `schedule_todo_get`
- `schedule_todo_update`
- `schedule_todo_complete`
- `schedule_todo_reopen`
- `schedule_todo_delete`
- `schedule_goal_create`
- `schedule_goal_list`
- `schedule_goal_get`
- `schedule_goal_update`
- `schedule_goal_complete`
- `schedule_goal_reopen`
- `schedule_goal_delete`
- `schedule_reflection_set`
- `schedule_reflection_get`
- `schedule_reflection_clear`
- `schedule_day_get`
- `schedule_week_get`
- `schedule_month_get`
- `schedule_year_get`

## Tool Schemas

### Events

`schedule_event_create`

```json
{
  "date": "YYYY-MM-DD",
  "title": "string",
  "start": "HH:mm",
  "end": "HH:mm",
  "description": "string?",
  "location": "string?",
  "color": "string?"
}
```

Maps to:

```bash
npm run cli -- event create --date <date> --title <title> --start <start> --end <end> --json
```

`schedule_event_list`: `{ "date": "YYYY-MM-DD" }`

`schedule_event_get`: `{ "id": "string" }`

`schedule_event_update`

```json
{
  "id": "string",
  "date": "YYYY-MM-DD?",
  "title": "string?",
  "start": "HH:mm?",
  "end": "HH:mm?",
  "description": "string?",
  "location": "string?",
  "color": "string?",
  "status": "PLANNED|DONE|CANCELLED?"
}
```

`schedule_event_complete`, `schedule_event_reopen`, `schedule_event_cancel`, `schedule_event_delete`: `{ "id": "string" }`

### Todos

`schedule_todo_create`

```json
{
  "date": "YYYY-MM-DD",
  "title": "string",
  "description": "string?",
  "priority": "LOW|MEDIUM|HIGH?",
  "dueTime": "HH:mm?"
}
```

Use todos for flexible tasks that do not require a specific start and end time.

`schedule_todo_list`: `{ "date": "YYYY-MM-DD" }`

`schedule_todo_get`: `{ "id": "string" }`

`schedule_todo_update`

```json
{
  "id": "string",
  "date": "YYYY-MM-DD?",
  "title": "string?",
  "description": "string?",
  "priority": "LOW|MEDIUM|HIGH?",
  "dueTime": "HH:mm?",
  "status": "OPEN|DONE?"
}
```

`schedule_todo_complete`, `schedule_todo_reopen`, `schedule_todo_delete`: `{ "id": "string" }`

### Goals

`schedule_goal_create`

```json
{
  "scope": "daily|weekly|monthly|yearly",
  "scopeKey": "string",
  "title": "string",
  "description": "string?",
  "status": "OPEN|DONE?"
}
```

Scope key formats:

- Daily: `YYYY-MM-DD`
- Weekly: `YYYY-Www`
- Monthly: `YYYY-MM`
- Yearly: `YYYY`

`schedule_goal_list`: `{ "scope": "daily|weekly|monthly|yearly", "scopeKey": "string" }`

`schedule_goal_get`: `{ "id": "string" }`

`schedule_goal_update`

```json
{
  "id": "string",
  "scope": "daily|weekly|monthly|yearly?",
  "scopeKey": "string?",
  "title": "string?",
  "description": "string?",
  "status": "OPEN|DONE?"
}
```

`schedule_goal_complete`, `schedule_goal_reopen`, `schedule_goal_delete`: `{ "id": "string" }`

### Reflections

`schedule_reflection_set`

```json
{
  "scope": "daily|weekly|monthly|yearly",
  "scopeKey": "string",
  "content": "string"
}
```

`schedule_reflection_get` and `schedule_reflection_clear` use the same scope and scope key fields.

### Aggregates

`schedule_day_get`: `{ "date": "YYYY-MM-DD" }`

`schedule_week_get`: `{ "scopeKey": "YYYY-Www" }`

`schedule_month_get`: `{ "scopeKey": "YYYY-MM" }`

`schedule_year_get`: `{ "scopeKey": "YYYY" }`

## Weekly View Control

Agents can fully control the weekly review surface with existing goal, reflection, and aggregate tools:

- Set weekly goals with `schedule_goal_create` using `scope: "weekly"` and a weekly scope key such as `2026-W29`.
- Edit, complete, reopen, and delete weekly goals with the standard goal tools.
- Write weekly reflection with `schedule_reflection_set` using `scope: "weekly"`.
- Read the weekly aggregate with `schedule_week_get`.
- Build the week daily comparison by combining `schedule_week_get` for events/todos and seven `schedule_day_get` calls for daily goals.

The daily comparison table should count daily goals from each day only. Weekly goals describe the whole week and should remain separate.

## MCP Behavior Requirements

- Always return the parsed CLI `data` on success.
- Preserve CLI validation and conflict errors for the caller.
- Do not hide schedule conflicts.
- Do not infer event times. If no fixed start/end time is present, create a todo instead of an event.
- Prefer explicit completion tools over generic update calls when toggling completion.
