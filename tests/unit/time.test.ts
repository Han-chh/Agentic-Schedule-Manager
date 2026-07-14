import { describe, expect, it } from "vitest";
import {
  ensureMinuteRange,
  formatMinutesToTime,
  isSameDayRangeConflict,
  parseTimeToMinutes
} from "../../packages/shared/src/date/time";

describe("time utilities", () => {
  it("parses time strings into minute offsets", () => {
    expect(parseTimeToMinutes("09:15")).toBe(555);
  });

  it("formats minute offsets back into time strings", () => {
    expect(formatMinutesToTime(555)).toBe("09:15");
  });

  it("rejects invalid minute ranges", () => {
    expect(() => ensureMinuteRange(100, 100)).toThrow();
    expect(() => ensureMinuteRange(-10, 20)).toThrow();
  });

  it("detects overlap while allowing touching boundaries", () => {
    expect(isSameDayRangeConflict(9 * 60, 10 * 60, 9 * 60 + 30, 10 * 60 + 30)).toBe(true);
    expect(isSameDayRangeConflict(9 * 60, 10 * 60, 10 * 60, 11 * 60)).toBe(false);
  });
});
