import { addDays, format, startOfISOWeek } from "date-fns";
import { CalendarPlus, ChevronLeft, ChevronRight, Goal, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Dialog, EmptyState, Input } from "../components/ui";
import { useI18n } from "../i18n";

const timeLabels = ["07:00", "09:00", "11:00", "13:00", "15:00", "17:00"];

export function WeekPage() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { formatDate, t } = useI18n();
  const today = useMemo(() => new Date(), []);
  const weekStart = useMemo(() => startOfISOWeek(today), [today]);
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(weekStart, index);
        return {
          key: format(date, "yyyy-MM-dd"),
          name: formatDate(date, { weekday: "short" }),
          date: formatDate(date, { month: "short", day: "numeric" }),
          isToday: format(date, "yyyy-MM-dd") === format(today, "yyyy-MM-dd"),
          isWeekend: index >= 5
        };
      }),
    [formatDate, today, weekStart]
  );
  const weekRange = `${formatDate(weekStart, { month: "short", day: "numeric" })} - ${formatDate(
    addDays(weekStart, 6),
    { month: "short", day: "numeric", year: "numeric" }
  )}`;

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("week.kicker")}</p>
          <h1 className="page-title">{weekRange}</h1>
          <p className="page-description">{t("week.description")}</p>
        </div>
        <div className="topbar-actions">
          <Button variant="secondary" icon={<ChevronLeft size={16} />} aria-label={t("week.previous")} />
          <Button variant="secondary" icon={<CalendarPlus size={16} />}>
            {t("common.today")}
          </Button>
          <Button variant="secondary" icon={<ChevronRight size={16} />} aria-label={t("week.next")} />
          <Button icon={<Plus size={16} />} onClick={() => setDialogOpen(true)}>
            {t("common.add")}
          </Button>
        </div>
      </header>

      <div className="workspace-grid">
        <section className="calendar-scroll" aria-label={t("week.calendarLabel")}>
          <div className="calendar-board">
            <div className="calendar-head">
              <div className="calendar-time">{t("week.time")}</div>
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
                          <strong>{t("week.sampleEvent")}</strong>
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
            <h2>{t("week.focus")}</h2>
            <Goal size={18} />
          </div>
          <ul className="status-list">
            <li className="status-row">
              <span className="status-dot" />
              <span>{t("week.goalOne")}</span>
              <span className="muted">{t("week.goalOneMeta")}</span>
            </li>
            <li className="status-row">
              <span className="status-dot status-dot--amber" />
              <span>{t("week.goalTwo")}</span>
              <span className="muted">{t("common.open")}</span>
            </li>
          </ul>
          <EmptyState title={t("week.emptyTitle")} description={t("week.emptyDescription")} />
        </aside>
      </div>

      <Dialog
        open={dialogOpen}
        title={t("week.quickAddTitle")}
        description={t("week.quickAddDescription")}
        closeLabel={t("common.close")}
        onClose={() => setDialogOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => setDialogOpen(false)}>{t("common.createDraft")}</Button>
          </>
        }
      >
        <div className="two-column-grid">
          <Input label={t("common.title")} placeholder={t("week.titlePlaceholder")} />
          <Input label={t("common.date")} type="date" defaultValue={format(today, "yyyy-MM-dd")} />
          <Input label={t("common.start")} type="time" defaultValue="09:00" />
          <Input label={t("common.end")} type="time" defaultValue="10:00" />
        </div>
      </Dialog>
    </div>
  );
}
