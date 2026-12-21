// The Hakuloki activity calendar: the applications sent on each day, derived from their send dates (nothing is stored).
import { addDays, dayDiff, finDate, fmtDate, weekday, weekKey, weekLabel, weekStart } from "./dates";
import { fold } from "./search";
import type { Application } from "./model";

const byName = (x: string, y: string) => fold(x).localeCompare(fold(y), "fi");

/** The applications sent on `day`, by employer, then role. Saved places (`todo`) are not sent yet. */
export function sentOn(apps: Application[], day: string): Application[] {
  return apps
    .filter((a) => a.status !== "todo" && a.d === day)
    .sort((x, y) => byName(x.org, y.org) || byName(x.role, y.role));
}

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

/** `count` weeks, the newest first. Page 0 ends with this week; page 1 is the `count` weeks before it, and so on. */
export function activityWeeks(
  apps: Application[],
  today: string,
  goal: number,
  count: number,
  page: number,
): ActivityWeek[] {
  const perDay = new Map<string, number>();
  apps.forEach((a) => {
    if (a.status !== "todo") perDay.set(a.d, (perDay.get(a.d) ?? 0) + 1);
  });
  const now = weekKey(today);
  const top = addDays(now, -7 * count * page);
  return Array.from({ length: count }, (_, i) => {
    const key = addDays(top, -7 * i);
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

/** The page that shows `day` (0 = the page with this week). */
export const pageOf = (day: string, today: string, count: number) =>
  Math.max(0, Math.floor(dayDiff(weekKey(day), weekKey(today)) / 7 / count));

/** "vko 34–49 · 17.8.–6.12.2026" for weeks listed newest first. */
export function rangeLabel(weeks: ActivityWeek[], today: string): string {
  if (!weeks.length) return "";
  const first = weeks[weeks.length - 1].key;
  const last = addDays(weeks[0].key, 6);
  const from = first.slice(0, 4) === last.slice(0, 4) ? fmtDate(first) : finDate(first);
  return `${weekLabel(first, today)}–${weekLabel(weeks[0].key, today).slice(4)} · ${from}–${finDate(last)}`;
}

/**
 * The day that is in the Tab order: the selected one when it is on the page, else today, else the page's newest
 * day that is not in the future.
 */
export function focusDay(weeks: ActivityWeek[], sel: string, today: string): string {
  const days = weeks.flatMap((w) => w.days).filter((d) => !d.future);
  if (days.some((d) => d.iso === sel)) return sel;
  if (days.some((d) => d.iso === today)) return today;
  return days.reduce((a, d) => (d.iso > a ? d.iso : a), days[0]?.iso ?? today);
}

/**
 * The day a key moves the selection to (null for other keys): ← → a day, ↑ a newer week, ↓ an older week,
 * Home the week's Monday, End its Sunday, PageUp/PageDown a page. Never past today.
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
