import { describe, expect, it } from "vitest";
import {
  assertScopeKey,
  getIsoWeekKey,
  getMonthKey,
  getWeekDateRange,
  getYearKey
} from "../../packages/shared/src/date/scope";

describe("scope utilities", () => {
  it("builds ISO week keys across year boundaries", () => {
    expect(getIsoWeekKey("2025-12-31")).toBe("2026-W01");
  });

  it("derives month and year keys", () => {
    expect(getMonthKey("2026-07-14")).toBe("2026-07");
    expect(getYearKey("2026-07-14")).toBe("2026");
  });

  it("validates scope keys", () => {
    expect(assertScopeKey("WEEKLY", "2026-W29")).toBe("2026-W29");
    expect(() => assertScopeKey("MONTHLY", "2026-W29")).toThrow();
  });

  it("returns week date ranges", () => {
    expect(getWeekDateRange("2026-W29")).toEqual({
      start: "2026-07-13",
      end: "2026-07-19"
    });
  });
});
