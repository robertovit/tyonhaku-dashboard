// The Hakuloki activity calendar: the applications sent on each day, derived from their send dates (nothing is stored).
import { addDays, dayDiff, finDate, weekday, weekKey, weekLabel, weekStart } from "./dates";
import type { Application } from "./model";

export interface ActivityDay {
  iso: string;
  /** Applications sent on the day. */
  total: number;
  future: boolean;
  isToday: boolean;
}
export interface ActivityWeek {
  /** The week's Monday (`weekKey`). */
  key: string;
  /** "vko 48", or "vko 53/2026" outside this ISO year. */
  label: string;
  /** Monday to Sunday. */
  days: ActivityDay[];
  /** Applications sent this week, counted like `weeklySeries` (saved places are not sent). */
  sent: number;
  met: boolean;
  isNow: boolean;
}

/** `count` weeks, the newest (this week) first. */
export function activityWeeks(apps: Application[], today: string, goal: number, count: number): ActivityWeek[] {
  const perDay = new Map<string, number>();
  apps.forEach((a) => {
    if (a.status !== "todo") perDay.set(a.d, (perDay.get(a.d) ?? 0) + 1);
  });
  const now = weekKey(today);
  return Array.from({ length: count }, (_, i) => {
    const key = addDays(now, -7 * i);
    const days = Array.from({ length: 7 }, (_, j) => {
      const iso = addDays(key, j);
      return { iso, total: perDay.get(iso) ?? 0, future: iso > today, isToday: iso === today };
    });
    const sent = days.reduce((n, d) => n + d.total, 0);
    return {
      key,
      label: weekLabel(key, today),
      days,
      sent,
      met: sent >= goal,
      isNow: key === now,
    };
  });
}

/** How many weeks a calendar needs to reach back to `day` (1 = this week alone). */
export const weeksTo = (day: string, today: string) => dayDiff(weekKey(day), weekKey(today)) / 7 + 1;

/**
 * The day that is in the Tab order: the selected one when it is shown, else today, else the newest
 * day that is not in the future.
 */
export function focusDay(weeks: ActivityWeek[], sel: string, today: string): string {
  const days = weeks.flatMap((w) => w.days).filter((d) => !d.future);
  if (days.some((d) => d.iso === sel)) return sel;
  if (days.some((d) => d.iso === today)) return today;
  return days.reduce((a, d) => (d.iso > a ? d.iso : a), days[0]?.iso ?? today);
}

/**
 * The day a key moves the focus to (null for other keys): ← → a day, ↑ a newer week, ↓ an older week,
 * Home the week's Monday, End its Sunday, PageUp/PageDown `count` weeks. Never past today.
 */
export function moveDay(sel: string, key: string, today: string, count: number): string | null {
  const to =
    key === "ArrowLeft"
      ? addDays(sel, -1)
      : key === "ArrowRight"
        ? addDays(sel, 1)
        : key === "ArrowUp"
          ? addDays(sel, 7)
          : key === "ArrowDown"
            ? addDays(sel, -7)
            : key === "Home"
              ? weekStart(sel)
              : key === "End"
                ? addDays(weekStart(sel), 6)
                : key === "PageUp"
                  ? addDays(sel, 7 * count)
                  : key === "PageDown"
                    ? addDays(sel, -7 * count)
                    : null;
  return to == null ? null : to > today ? today : to;
}

const DAY_NAMES = ["maanantai", "tiistai", "keskiviikko", "torstai", "perjantai", "lauantai", "sunnuntai"];
/** "perjantai 27.11.2026" */
export const dayName = (iso: string) => `${DAY_NAMES[weekday(iso)]} ${finDate(iso)}`;
