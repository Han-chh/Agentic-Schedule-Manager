# Data Model

## Time and Scope Rules

- User timezone stored in `app_settings.timezone`.
- Event/todo date uses local `YYYY-MM-DD`.
- Event times stored as integer minutes from midnight: `startMinute`, `endMinute`.
- `createdAt` and `updatedAt` use ISO timestamp strings.
- Events may not cross midnight in v1.
- DST behavior: date and minute values are interpreted in the configured local timezone; ambiguous civil times are accepted as entered and rendered back consistently.

## Entities

## ScheduleEvent

- `id`
- `title`
- `date`
- `startMinute`
- `endMinute`
- `description`
- `categoryId`
- `location`
- `color`
- `status` (`PLANNED`, `DONE`, `CANCELLED`)
- `createdAt`
- `updatedAt`

Relations:

- many-to-many `tags`

Constraints:

- `startMinute < endMinute`
- unique conflict rule enforced transactionally per date
- index on `(date, startMinute, endMinute)`

## Todo

- `id`
- `title`
- `date`
- `description`
- `priority` (`LOW`, `MEDIUM`, `HIGH`)
- `dueMinute` nullable
- `status` (`OPEN`, `DONE`)
- `sortOrder`
- `categoryId`
- `createdAt`
- `updatedAt`

Relations:

- many-to-many `tags`

Indexes:

- `(date, status, sortOrder)`

## Goal

- `id`
- `scopeType` (`DAILY`, `WEEKLY`, `MONTHLY`, `YEARLY`)
- `scopeKey`
- `title`
- `description`
- `status` (`OPEN`, `DONE`)
- `sortOrder`
- `createdAt`
- `updatedAt`

Indexes:

- `(scopeType, scopeKey, sortOrder)`

Rationale:

- One table reduces duplicated logic and keeps CLI/API uniform.

## Reflection

- `id`
- `scopeType`
- `scopeKey`
- `content`
- `createdAt`
- `updatedAt`

Constraints:

- unique `(scopeType, scopeKey)`

## Category

- `id`
- `name`
- `color`
- `createdAt`
- `updatedAt`

Constraints:

- unique `name`

## Tag

- `id`
- `name`
- `color`
- `createdAt`
- `updatedAt`

Constraints:

- unique `name`

## EventTag / TodoTag

- join tables linking tags to events and todos.

## ImportBatch

- `id`
- `source`
- `externalBatchId` nullable
- `mode` (`DRY_RUN`, `ATOMIC`, `CONTINUE_ON_ERROR`)
- `status` (`PENDING`, `SUCCEEDED`, `PARTIAL`, `FAILED`)
- `summaryJson`
- `createdAt`
- `completedAt`

## ImportRecord

- `id`
- `batchId`
- `entityType`
- `externalId`
- `entityId` nullable
- `status`
- `errorCode` nullable
- `errorMessage` nullable

Constraints:

- unique `(entityType, externalId)` for idempotent import records when the record maps to a created entity

## AppSetting

- `id`
- `timezone`
- `weekStartsOn` default Monday
- `timeGridStartMinute`
- `timeGridEndMinute`
- `timeSlotIntervalMinute`
- `locale`
- `allowLanAccess`
- `createdAt`
- `updatedAt`

## Scope Key Rules

- Daily: `YYYY-MM-DD`
- Weekly: `RRRR-WII` using ISO week-year + two-digit ISO week number, for example `2026-W29`
- Monthly: `YYYY-MM`
- Yearly: `YYYY`

## Aggregation Views

- Day aggregate: events, todos, goals, reflection, completion counts.
- Week aggregate: 7 daily summaries, week goals, week reflection, event/todo totals.
- Month aggregate: grouped daily counts, goals, reflection, completion rate.
- Year aggregate: grouped monthly counts, goals, reflection, completion rate.
