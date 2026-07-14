const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(value: string): number {
  const match = TIME_PATTERN.exec(value);
  if (!match) {
    throw new Error(`Invalid time value: ${value}`);
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  if (!Number.isInteger(totalMinutes) || totalMinutes < 0 || totalMinutes > 24 * 60) {
    throw new Error(`Invalid minute value: ${totalMinutes}`);
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function ensureMinuteRange(startMinute: number, endMinute: number): void {
  if (!Number.isInteger(startMinute) || !Number.isInteger(endMinute)) {
    throw new Error("Minute values must be integers.");
  }

  if (startMinute < 0 || endMinute > 24 * 60) {
    throw new Error("Minute values must stay within the same local day.");
  }

  if (startMinute >= endMinute) {
    throw new Error("Event start time must be earlier than end time.");
  }
}

export function isSameDayRangeConflict(
  existingStart: number,
  existingEnd: number,
  nextStart: number,
  nextEnd: number
): boolean {
  return existingStart < nextEnd && existingEnd > nextStart;
}
