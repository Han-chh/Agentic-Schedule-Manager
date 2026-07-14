# Testing Strategy

## Test Pyramid

- Unit tests for pure logic and schema validation
- Integration tests for repositories, transactions, and API routes
- Component tests for critical rendering and form behavior
- End-to-end tests for user and CLI workflows

## Unit Test Coverage

- date parsing/formatting
- ISO week calculation and scope key generation
- minute conversion utilities
- overlap detection edge cases
- event update self-exclusion logic
- scope validation schemas
- import payload validation
- exit code mapping
- unique reflection rule helpers

## Integration Tests

- SQLite-backed repository CRUD
- event conflict behavior under transaction
- todo/goal/reflection CRUD
- day/week/month/year aggregates
- import atomic rollback and partial success
- export payload structure
- settings persistence

## Frontend Component Tests

- week generation
- today and selected-day styling states
- event positioning and minimum height
- conflict error rendering
- todo completion toggle
- goal editing
- reflection autosave feedback

## End-to-End Coverage

1. start app and open weekly view
2. create event
3. attempt conflicting event and verify rejection
4. create adjacent non-conflicting event
5. create and complete todo
6. open day page
7. add daily goals
8. save daily reflection
9. create weekly goal and weekly reflection
10. import data via CLI
11. refresh UI and verify imported data
12. delete task
13. restart services and verify persistence

## Tooling

- Vitest for unit/integration/component
- Testing Library for React
- Playwright for E2E
- dedicated temporary SQLite files per test suite

## Data Handling

- no tests use production data
- fixtures live under `tests/fixtures`
- tests clean up temporary databases

## Quality Gates Per Phase

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- targeted Playwright suite for UI phases
