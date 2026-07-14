import { addDays, format, startOfISOWeek } from "date-fns";
import { CalendarPlus, ChevronLeft, ChevronRight, Goal, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Dialog, EmptyState, Input } from "../components/ui";

const timeLabels = ["07:00", "09:00", "11:00", "13:00", "15:00", "17:00"];

export function WeekPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const today = useMemo(() => new Date(), []);
  const weekStart = useMemo(() => startOfISOWeek(today), [today]);
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(weekStart, index);
        return {
          key: format(date, "yyyy-MM-dd"),
          name: format(date, "EEE"),
          date: format(date, "MMM d"),
          isToday: format(date, "yyyy-MM-dd") === format(today, "yyyy-MM-dd"),
          isWeekend: index >= 5
        };
      }),
    [today, weekStart]
  );

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">Weekly calendar</p>
          <h1 className="page-title">
            {format(weekStart, "MMM d")} - {format(addDays(weekStart, 6), "MMM d, yyyy")}
          </h1>
          <p className="page-description">
            Schedule grid, daily todo lanes, and weekly goals share one visual system.
          </p>
        </div>
        <div className="topbar-actions">
          <Button variant="secondary" icon={<ChevronLeft size={16} />} aria-label="Previous week" />
          <Button variant="secondary" icon={<CalendarPlus size={16} />}>
            This week
          </Button>
          <Button variant="secondary" icon={<ChevronRight size={16} />} aria-label="Next week" />
          <Button icon={<Plus size={16} />} onClick={() => setDialogOpen(true)}>
            Add
          </Button>
        </div>
      </header>

      <div className="workspace-grid">
        <section className="calendar-scroll" aria-label="Week calendar skeleton">
          <div className="calendar-board">
            <div className="calendar-head">
              <div className="calendar-time">Time</div>
              {days.map((day) => (
                <div
                  key={day.key}
                  className={`calendar-cell ${day.isToday ? "day-today" : ""} ${
                    day.isWeekend ? "day-weekend" : ""
                  }`}
                >
                  <div className="day-head">
                    <span className="day-name">{day.name}</span>
                    <span className="day-date">{day.date}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="calendar-grid">
              {timeLabels.map((time) => (
                <div className="time-row" key={time}>
                  <div className="calendar-time time-slot">{time}</div>
                  {days.map((day, index) => (
                    <div key={`${day.key}-${time}`} className="calendar-cell time-slot">
                      {time === "09:00" && index === 1 ? (
                        <div className="timeline-card">
                          <strong>Design system review</strong>
                          <span className="muted">09:00-10:00</span>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="surface-band">
          <div className="section-heading">
            <h2>Week focus</h2>
            <Goal size={18} />
          </div>
          <ul className="status-list">
            <li className="status-row">
              <span className="status-dot" />
              <span>Build shared UI foundations</span>
              <span className="muted">Phase 6</span>
            </li>
            <li className="status-row">
              <span className="status-dot status-dot--amber" />
              <span>Keep calendar routes consistent</span>
              <span className="muted">Open</span>
            </li>
          </ul>
          <EmptyState
            title="No live week data yet"
            description="Phase 7 will connect this shell to events, todos, and conflict-aware editing."
          />
        </aside>
      </div>

      <Dialog
        open={dialogOpen}
        title="Quick add"
        description="The Phase 6 dialog establishes the interaction surface for later forms."
        onClose={() => setDialogOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setDialogOpen(false)}>Create draft</Button>
          </>
        }
      >
        <div className="two-column-grid">
          <Input label="Title" placeholder="Focus block" />
          <Input label="Date" type="date" defaultValue={format(today, "yyyy-MM-dd")} />
          <Input label="Start" type="time" defaultValue="09:00" />
          <Input label="End" type="time" defaultValue="10:00" />
        </div>
      </Dialog>
    </div>
  );
}
