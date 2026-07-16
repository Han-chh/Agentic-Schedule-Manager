# API Design

## General Rules

- Base path: `/api`
- Content type: `application/json`
- Validation errors return `400`
- Conflict errors return `409`
- Missing resources return `404`
- Internal errors return `500` with sanitized messages

## Response Envelope

Success:

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

Failure:

```json
{
  "success": false,
  "data": null,
  "error": {
    "code": "SCHEDULE_CONFLICT",
    "message": "The requested event overlaps an existing event.",
    "details": {
      "conflictingEventId": "evt_123"
    }
  }
}
```

## Endpoints

### Health

- `GET /api/health`
  - returns server/app/db status

### Events

- `GET /api/events?date=YYYY-MM-DD`
- `GET /api/events/:id`
- `POST /api/events`
- `PATCH /api/events/:id`
- `DELETE /api/events/:id`

Create/update payload:

- `title`
- `date`
- `start`
- `end`
- `description?`
- `categoryId?`
- `tagIds?`
- `color?`
- `location?`
- `status?`

### Todos

- `GET /api/todos?date=YYYY-MM-DD&sortBy=createdAt|priority|status`
- `GET /api/todos/:id`
- `POST /api/todos`
- `PATCH /api/todos/:id`
- `POST /api/todos/:id/complete`
- `DELETE /api/todos/:id`

### Goals

- `GET /api/goals?scopeType=DAILY&scopeKey=2026-07-14`
- `POST /api/goals`
- `PATCH /api/goals/:id`
- `DELETE /api/goals/:id`

### Reflections

- `GET /api/reflections/:scopeType/:scopeKey`
- `PUT /api/reflections/:scopeType/:scopeKey`
- `DELETE /api/reflections/:scopeType/:scopeKey`

### Aggregates

- `GET /api/day/:date`
- `GET /api/week/:weekKey`
- `GET /api/month/:monthKey`
- `GET /api/year/:year`

### Import/Export

- `POST /api/import`
- `GET /api/export`
- `POST /api/backup`

### Settings

- `GET /api/settings`
- `PATCH /api/settings`

### Software Updates

- `GET /api/updates/check`
- `GET /api/updates/status`
- `POST /api/updates/apply`

Update installation requires a clean `main` branch that can fast-forward to `origin/main`. The workflow creates SQLite and JSON backups before pulling, installing dependencies, building, and running pending database migrations.

### Categories and Tags

- `GET /api/categories`
- `POST /api/categories`
- `GET /api/tags`
- `POST /api/tags`

## Pagination and Filtering

- v1 event/todo lists support date filters instead of broad pagination-heavy listing.
- Month/year aggregates are bounded by scope key.
- Import/export endpoints are file-sized for local use and remain synchronous in v1.

## Error Codes

- `VALIDATION_ERROR`
- `NOT_FOUND`
- `SCHEDULE_CONFLICT`
- `DUPLICATE_REFLECTION`
- `IMPORT_PARTIAL_FAILURE`
- `IDEMPOTENT_REPLAY`
- `INTERNAL_ERROR`

## Phase 3 Implementation Status

Implemented in the current codebase:

- health, events, todos, goals, reflections
- day/week/month/year aggregates
- settings
- categories and tags
- export
- import with dry-run, atomic, continue-on-error, source, and externalId idempotency
- backup

Deferred:

- generated OpenAPI JSON
