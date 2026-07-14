# CLI Verification

The CLI interface is verified by `tests/integration/cli.test.ts`.

## Coverage Checklist

- Event create/list/get/update/delete.
- Event complete/reopen/cancel.
- Todo create/list/get/update/delete.
- Todo complete/reopen.
- Goal create/list/get/update/delete.
- Goal complete/reopen.
- Daily, weekly, monthly, and yearly goals.
- Reflection set/get/clear.
- Day, week, month, and year aggregate reads.
- JSON envelopes for agent-safe parsing.

## Manual Verification Command

Run:

```bash
npm run test -- tests/integration/cli.test.ts
```

The test named `covers the agent planning workflow through CLI commands` exercises all agent-required planning operations through the CLI against an isolated temporary SQLite database.

## Agent Semantics Verified

The verification workflow records a fixed-time event separately from a flexible todo and writes a reflection that describes the distinction. Agents should preserve this model:

- Events are for tasks that must occur at a specific time.
- Todos are for flexible tasks that can be completed at any time.
- Goals are outcomes for day/week/month/year scopes.
- Reflections are review notes for day/week/month/year scopes.

