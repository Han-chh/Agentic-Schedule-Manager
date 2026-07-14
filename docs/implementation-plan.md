# Implementation Plan

## Delivery Strategy

Build in strict phases to keep shared domain rules ahead of UI complexity. The first pass prioritizes correctness, CRUD coverage, and automation. Drag/resize enhancements come only after event creation/editing is stable.

## Phase Breakdown

### Phase 0

- author design docs
- record assumptions and risks
- initialize changelog/progress tracking

Acceptance:

- all design docs exist and cover required areas

### Phase 1

- initialize workspace and package manager structure
- configure TypeScript, linting, formatting, testing, env handling
- scaffold web/server/cli apps and shared packages
- implement loopback-bound health endpoint and dev orchestration

Acceptance:

- `npm install`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm run test` succeed

### Phase 2

- define Drizzle schema and migrations
- implement repositories and core domain services
- implement time/date/scope utilities and conflict service
- write unit tests

Acceptance:

- domain tests cover overlap edge cases and scope key rules

### Phase 3

- implement REST endpoints and error translation
- add aggregate endpoints
- add integration tests and export endpoint

Acceptance:

- API CRUD and conflict behavior verified with tests

### Phase 4

- implement CLI command tree and JSON output
- align exit codes
- add CLI integration tests

Acceptance:

- CLI can create/query/update/delete core entities and aggregate views

### Phase 5

- add import/export/backup and idempotency records
- cover dry-run, atomic, continue-on-error

Acceptance:

- import tests validate rollback, partial success, duplicate external IDs

### Phase 6

- establish design system, app shell, navigation, feedback components

Acceptance:

- routes and base responsive layout are usable

### Phase 7

- implement weekly calendar CRUD flow
- add event geometry logic, conflict error UI, todo strip
- add drag/resize after click-edit flow is stable

Acceptance:

- weekly scenario in browser works end to end

### Phase 8

- implement daily detail workspace and reflection autosave

Acceptance:

- daily goals/reflection persist and reload correctly

### Phase 9

- implement weekly/monthly/yearly review pages and stats

Acceptance:

- cross-year ISO week scenarios are correct

### Phase 10

- expand E2E, accessibility, performance, docs, user/agent guides

Acceptance:

- final scenarios from requirements are reproducible

## Commit Strategy

- one commit per phase or smaller coherent slices when a phase is large
- changelog and `docs/progress.md` updated at each phase boundary
