import { useEffect, useMemo, useRef, useState } from "react";
import { activityWeeks, dayName, focusDay, moveDay, weeksTo } from "../lib/activity";
import { addDays, fmtDate } from "../lib/dates";
import { appsText } from "../lib/labels";
import type { Application } from "../lib/model";
import { PHONE, useMedia } from "../hooks/useMedia";
import { PixelIcon } from "./Pixels";

const HEAD_DAYS = ["ma", "ti", "ke", "to", "pe", "la", "su"];
const KEYS_HELP =
  "Lähetetyt hakemukset päivittäin, uusin viikko ylimpänä. Nuolinäppäimet vaihtavat päivää ja viikkoa, Home ja End siirtävät viikon alkuun ja loppuun, Enter rajaa listan päivään.";

/** The days picked in the calendar: one day ("28.12.") or a week ("Vko 53"). */
export interface Span {
  from: string;
  to: string;
  label: string;
}

/**
 * Hakuloki's activity calendar: one row per week (the newest on top), a square per day with the number of
 * applications sent, and the week's total against the goal. The numbers always count every sent application. A press
 * on a day with applications or on a week number limits the list to it, and a second press removes that. `match` dims
 * the days that have none of the listed applications.
 */
export function ActivityCalendar({
  apps,
  today,
  goal,
  span,
  onSpan,
  match,
}: {
  /** Sent applications. */
  apps: Application[];
  today: string;
  goal: number;
  span: Span | null;
  onSpan: (s: Span | null) => void;
  /** The list's status filter and search; null when neither is on. */
  match: ((a: Application) => boolean) | null;
}) {
  const step = useMedia(PHONE) ? 4 : 8;
  /** Older weeks opened with the arrow. */
  const [extra, setExtra] = useState(0);
  /** The day in the Tab order. */
  const [cursor, setCursor] = useState(today);
  const rootRef = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    rootRef.current?.querySelector<HTMLElement>(`[data-day="${focusNext.current}"]`)?.focus();
    focusNext.current = null;
  });

  const count = step + extra;
  const weeks = useMemo(() => activityWeeks(apps, today, goal, count), [apps, today, goal, count]);
  /** Every week from the first application on. */
  const total = useMemo(
    () =>
      weeksTo(
        apps.reduce((m, a) => (a.d && a.d < m ? a.d : m), today),
        today,
      ),
    [apps, today],
  );
  const matched = match && new Set(apps.filter(match).map((a) => a.d));
  const tabDay = focusDay(weeks, cursor, today);

  const isOn = (from: string, to: string) => span?.from === from && span.to === to;
  const pick = (from: string, to: string, label: string) => onSpan(isOn(from, to) ? null : { from, to, label });
  const onKey = (e: React.KeyboardEvent) => {
    const from = (e.target as HTMLElement).dataset.day;
    const to = from && moveDay(from, e.key, today, step);
    if (!to) return;
    e.preventDefault();
    const need = weeksTo(to, today);
    if (need > Math.max(total, step)) return; // before the first application
    if (need > count) setExtra(need - step);
    setCursor(to);
    focusNext.current = to;
  };

  return (
    <div className="act" ref={rootRef}>
      <div className="act-row act-head" aria-hidden="true">
        <span className="act-wk">vko</span>
        {HEAD_DAYS.map((d) => (
          <span key={d} className="act-hd">
            {d}
          </span>
        ))}
        <span className="act-goal">
          <PixelIcon name="mail" />
        </span>
      </div>
      <div role="group" aria-label={KEYS_HELP} onKeyDown={onKey}>
        {weeks.map((w) => {
          const end = addDays(w.key, 6);
          const on = isOn(w.key, end);
          const name = w.label.replace("vko", "Vko");
          return (
            <div
              key={w.key}
              role="group"
              className={`act-row${on ? " sel" : ""}`}
              aria-label={`${name}: lähetetty ${w.sent} / ${goal}`}
            >
              <button
                type="button"
                className={`act-wk pix${w.isNow ? " now" : ""}`}
                aria-label={`${name}, ${appsText(w.sent)}`}
                aria-pressed={on}
                title={`${fmtDate(w.key)}–${fmtDate(end)}`}
                disabled={!w.sent}
                onClick={() => pick(w.key, end, name)}
              >
                {name.slice(4).split("/")[0]}
              </button>
              {w.days.map((d) => {
                const off = matched && d.total > 0 && !matched.has(d.iso);
                return (
                  <button
                    type="button"
                    key={d.iso}
                    className={`act-day${d.isToday ? " today" : ""}${d.future ? " future" : ""}${off ? " off" : ""}`}
                    data-day={d.iso}
                    data-level={Math.min(d.total, 2)}
                    aria-pressed={isOn(d.iso, d.iso)}
                    aria-label={[dayName(d.iso), appsText(d.total), d.isToday && "tänään"].filter(Boolean).join(", ")}
                    aria-disabled={!d.total || undefined}
                    tabIndex={d.iso === tabDay ? 0 : -1}
                    disabled={d.future}
                    onClick={() => {
                      setCursor(d.iso);
                      if (d.total) pick(d.iso, d.iso, fmtDate(d.iso));
                    }}
                  >
                    <span className="act-sq pix">{d.total || ""}</span>
                  </button>
                );
              })}
              <span className={`act-goal pix${w.met ? " met" : ""}`} aria-hidden="true">
                {w.sent}/{goal}
              </span>
            </div>
          );
        })}
      </div>
      {(count < total || extra > 0) && (
        <div className="act-more">
          {count < total && (
            <button
              type="button"
              className="foot-btn"
              aria-label="Näytä aiempia viikkoja"
              title="Näytä aiempia viikkoja"
              onClick={() => setExtra(extra + step)}
            >
              <PixelIcon name="down" />
            </button>
          )}
          {extra > 0 && (
            <button
              type="button"
              className="foot-btn up"
              aria-label="Näytä vähemmän viikkoja"
              title="Näytä vähemmän viikkoja"
              onClick={() => setExtra(0)}
            >
              <PixelIcon name="down" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
