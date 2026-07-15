# Agentic Schedule Manager Agent Skill

Use this skill when an agent needs to inspect or modify the user's Agentic Schedule Manager data through the repository CLI.

## Operating Rule

Run commands from the repository root:

```bash
npm run cli -- <command> --json
```

Parse the JSON envelope. A successful command returns `{ "success": true, "data": ... }`. Failed commands return `{ "success": false, "error": ... }` and use meaningful exit codes.

## Planning Model

- An event is for work that must happen at a specific time. It requires a date, start time, and end time.
- A todo is for flexible work that is attached to a date but can happen at any time.
- A goal is an outcome for a daily, weekly, monthly, or yearly scope.
- A reflection is free-form review text for a daily, weekly, monthly, or yearly scope.

Before creating anything, classify the user request:

- If the user gives a specific time window, create an event.
- If the user gives a task with no fixed time, create a todo.
- If the user describes an outcome or target, create a goal.
- If the user describes review notes, lessons, or retrospective text, write a reflection.

Do not convert flexible todos into events unless the user provides a fixed start and end time.

## Command Patterns

Events:

```bash
npm run cli -- event create --date 2026-07-14 --title "Doctor visit" --start 08:00 --end 09:00 --json
npm run cli -- event list --date 2026-07-14 --json
npm run cli -- event get --id evt_x --json
npm run cli -- event update --id evt_x --title "Doctor visit" --location "Clinic" --json
npm run cli -- event complete --id evt_x --json
npm run cli -- event reopen --id evt_x --json
npm run cli -- event cancel --id evt_x --json
npm run cli -- event delete --id evt_x --json
```

Todos:

```bash
npm run cli -- todo create --date 2026-07-14 --title "Buy batteries" --priority HIGH --json
npm run cli -- todo list --date 2026-07-14 --json
npm run cli -- todo get --id todo_x --json
npm run cli -- todo update --id todo_x --priority LOW --description "AA batteries" --json
npm run cli -- todo complete --id todo_x --json
npm run cli -- todo reopen --id todo_x --json
npm run cli -- todo delete --id todo_x --json
```

Goals:

```bash
npm run cli -- goal create --scope daily --scope-key 2026-07-14 --title "Finish daily plan" --json
npm run cli -- goal create --scope weekly --scope-key 2026-W29 --title "Ship calendar improvements" --json
npm run cli -- goal create --scope monthly --scope-key 2026-07 --title "Improve planning workflow" --json
npm run cli -- goal create --scope yearly --scope-key 2026 --title "Build a reliable planning system" --json
npm run cli -- goal list --scope daily --scope-key 2026-07-14 --json
npm run cli -- goal get --id goal_x --json
npm run cli -- goal update --id goal_x --description "Specific measurable outcome" --json
npm run cli -- goal complete --id goal_x --json
npm run cli -- goal reopen --id goal_x --json
npm run cli -- goal delete --id goal_x --json
```

Reflections:

```bash
npm run cli -- reflection set --scope daily --scope-key 2026-07-14 --content "Kept fixed-time work separate from flexible todos." --json
npm run cli -- reflection get --scope daily --scope-key 2026-07-14 --json
npm run cli -- reflection clear --scope daily --scope-key 2026-07-14 --json
```

Aggregate reads:

```bash
npm run cli -- day get --date 2026-07-14 --json
npm run cli -- week get --scope-key 2026-W29 --json
npm run cli -- month get --scope-key 2026-07 --json
npm run cli -- year get --scope-key 2026 --json
```

Weekly view control:

```bash
npm run cli -- goal create --scope weekly --scope-key 2026-W29 --title "Protect focused work" --json
npm run cli -- goal list --scope weekly --scope-key 2026-W29 --json
npm run cli -- reflection set --scope weekly --scope-key 2026-W29 --content "Weekly review notes." --json
npm run cli -- reflection get --scope weekly --scope-key 2026-W29 --json
```

For a weekly daily comparison, call `week get` for the week's events and todos, then call `day get` for each date in the week to retrieve daily goals. Weekly goals belong to the whole week and should not be counted as daily goals.

## Error Handling

- Exit code `2`: validation error. Ask for missing or corrected fields.
- Exit code `3`: not found. Refresh list/get data before retrying.
- Exit code `4`: schedule conflict. Events cannot overlap on the same date.
- Exit code `5`: import partial failure.

When event creation fails with a schedule conflict, do not silently convert the event into a todo. Ask the user whether to choose another time, update the existing event, or record it as a flexible todo.
