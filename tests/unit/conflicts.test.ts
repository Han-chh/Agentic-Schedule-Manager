import { describe, expect, it } from "vitest";
import { findConflictingEvent } from "../../packages/domain/src/services/conflicts";
import type { ScheduleEventRecord } from "../../packages/shared/src/types";

const baseEvent: ScheduleEventRecord = {
  id: "evt_1",
  title: "A",
  date: "2026-07-14",
  startMinute: 9 * 60,
  endMinute: 10 * 60,
  description: null,
  categoryId: null,
  location: null,
  color: null,
  status: "PLANNED",
  createdAt: "2026-07-14T00:00:00.000Z",
  updatedAt: "2026-07-14T00:00:00.000Z"
};

describe("conflict detection", () => {
  it("detects full overlap", () => {
    expect(findConflictingEvent([baseEvent], 8 * 60, 11 * 60)?.id).toBe("evt_1");
  });

  it("detects left and right partial overlap", () => {
    expect(findConflictingEvent([baseEvent], 8 * 60 + 30, 9 * 60 + 30)?.id).toBe("evt_1");
    expect(findConflictingEvent([baseEvent], 9 * 60 + 30, 10 * 60 + 30)?.id).toBe("evt_1");
  });

  it("allows adjacent events", () => {
    expect(findConflictingEvent([baseEvent], 10 * 60, 11 * 60)).toBeNull();
  });

  it("ignores the event being updated", () => {
    expect(findConflictingEvent([baseEvent], 9 * 60, 10 * 60, "evt_1")).toBeNull();
  });
});
