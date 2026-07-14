# Risk Register

## High Risks

### Transaction-safe conflict enforcement

- Risk: overlapping event writes could slip through under near-simultaneous requests.
- Mitigation: use write transactions with immediate lock acquisition and integration tests for concurrent writes.

### Date/time drift

- Risk: naive `Date` handling can shift dates across UTC boundaries.
- Mitigation: store local date strings and minute offsets, isolate parsing/formatting utilities, avoid serializing business dates as JS `Date` objects where unnecessary.

### UI complexity from drag/resize

- Risk: advanced calendar interactions can consume large effort and destabilize CRUD.
- Mitigation: implement click-based create/edit first, then layer drag/resize with server revalidation.

### Import idempotency ambiguity

- Risk: duplicated automation input could create repeated records or confusing partial state.
- Mitigation: define `externalId` rules clearly, record ImportBatch + ImportRecord, and expose deterministic reports.

## Medium Risks

### Scope aggregation correctness

- Risk: ISO week boundaries across years are easy to mis-handle.
- Mitigation: centralize scope-key utilities and test year-end transitions.

### Narrow-screen weekly layout

- Risk: seven-day calendar may become unusable on small screens.
- Mitigation: use horizontal scrolling with sticky headers and preserve daily detail usability.

### Autosave expectations

- Risk: reflection autosave can cause unclear saved state.
- Mitigation: show save status and retain explicit save semantics internally even if autosave drives the UI.

## Low Risks

### Visual polish vs delivery speed

- Risk: strong UI direction could slow feature completion.
- Mitigation: define tokens and reusable components early in Phase 6.

### Schema evolution

- Risk: future recurring events or collaboration could require substantial schema changes.
- Mitigation: keep domain services scoped and avoid embedding v1 assumptions into unrelated interfaces.

## Deferred Extension Directions

- recurring events
- cloud sync
- auth and multi-user tenancy
- calendar integration adapters
- AI-assisted scheduling suggestions
