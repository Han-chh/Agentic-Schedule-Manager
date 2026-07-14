import { isSameDayRangeConflict } from "../../../shared/src/date/time";
import type { ScheduleEventRecord } from "../../../shared/src/types";

export function findConflictingEvent(
  events: ScheduleEventRecord[],
  nextStart: number,
  nextEnd: number,
  excludedEventId?: string
): ScheduleEventRecord | null {
  for (const event of events) {
    if (excludedEventId && event.id === excludedEventId) {
      continue;
    }

    if (isSameDayRangeConflict(event.startMinute, event.endMinute, nextStart, nextEnd)) {
      return event;
    }
  }

  return null;
}
