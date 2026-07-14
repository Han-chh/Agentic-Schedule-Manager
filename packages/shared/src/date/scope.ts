import {
  endOfISOWeek,
  endOfMonth,
  endOfYear,
  format,
  getISOWeek,
  getISOWeekYear,
  parseISO,
  startOfISOWeek,
  startOfMonth,
  startOfYear
} from "date-fns";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEEK_PATTERN = /^\d{4}-W\d{2}$/;
const MONTH_PATTERN = /^\d{4}-\d{2}$/;
const YEAR_PATTERN = /^\d{4}$/;

export type ScopeType = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

export function assertDateKey(value: string): string {
  if (!DATE_PATTERN.test(value)) {
    throw new Error(`Invalid date key: ${value}`);
  }

  return value;
}

export function getIsoWeekKey(dateKey: string): string {
  const date = parseISO(assertDateKey(dateKey));
  return `${getISOWeekYear(date)}-W${String(getISOWeek(date)).padStart(2, "0")}`;
}

export function getMonthKey(dateKey: string): string {
  const date = parseISO(assertDateKey(dateKey));
  return format(date, "yyyy-MM");
}

export function getYearKey(dateKey: string): string {
  const date = parseISO(assertDateKey(dateKey));
  return format(date, "yyyy");
}

export function assertScopeKey(scopeType: ScopeType, scopeKey: string): string {
  const patterns: Record<ScopeType, RegExp> = {
    DAILY: DATE_PATTERN,
    WEEKLY: WEEK_PATTERN,
    MONTHLY: MONTH_PATTERN,
    YEARLY: YEAR_PATTERN
  };

  if (!patterns[scopeType].test(scopeKey)) {
    throw new Error(`Invalid ${scopeType} scope key: ${scopeKey}`);
  }

  return scopeKey;
}

export function getWeekDateRange(weekKey: string): { start: string; end: string } {
  assertScopeKey("WEEKLY", weekKey);
  const [yearPart, weekPart] = weekKey.split("-W");
  const year = Number(yearPart);
  const week = Number(weekPart);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const week1Monday = startOfISOWeek(jan4);
  const currentWeekStart = new Date(week1Monday);
  currentWeekStart.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
  const currentWeekEnd = endOfISOWeek(currentWeekStart);

  return {
    start: format(currentWeekStart, "yyyy-MM-dd"),
    end: format(currentWeekEnd, "yyyy-MM-dd")
  };
}

export function getMonthDateRange(monthKey: string): { start: string; end: string } {
  assertScopeKey("MONTHLY", monthKey);
  const date = parseISO(`${monthKey}-01`);
  return {
    start: format(startOfMonth(date), "yyyy-MM-dd"),
    end: format(endOfMonth(date), "yyyy-MM-dd")
  };
}

export function getYearDateRange(yearKey: string): { start: string; end: string } {
  assertScopeKey("YEARLY", yearKey);
  const date = parseISO(`${yearKey}-01-01`);
  return {
    start: format(startOfYear(date), "yyyy-MM-dd"),
    end: format(endOfYear(date), "yyyy-MM-dd")
  };
}
