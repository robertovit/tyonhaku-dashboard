// The next interview of an application (`interviewAt`): the Today list and its texts.
import { addDays, fmtDate, weekday } from "./dates";
import type { Application } from "./model";

const WEEKDAYS = ["ma", "ti", "ke", "to", "pe", "la", "su"];

/** The day and the time ("" when not known) of an `interviewAt`. */
export const splitAt = (at: string) => ({ date: at.slice(0, 10), time: at.slice(11, 16) });
/** Day and time back into one value; no day = no interview. */
export const joinAt = (date: string, time: string) => (date ? (time ? `${date}T${time}` : date) : "");

/** "13.00" */
const clock = (time: string) => (time ? ` klo ${+time.slice(0, 2)}.${time.slice(3, 5)}` : "");

/** "tänään klo 13.00", "huomenna klo 9.30", "ke 3.12. klo 10.00" or, once it has passed, "oli ke 3.12.". */
export function interviewLabel(at: string, today: string): string {
  const { date, time } = splitAt(at);
  if (date < today) return `oli ${WEEKDAYS[weekday(date)]} ${fmtDate(date)}`;
  const day =
    date === today ? "tänään" : date === addDays(today, 1) ? "huomenna" : `${WEEKDAYS[weekday(date)]} ${fmtDate(date)}`;
  return `${day}${clock(time)}`;
}
/**
 * The calendar leaf of a Today row: the weekday on top ("MA", "TÄNÄÄN", or "OLI" once passed), the day ("7.12.")
 * and the time beside it ("klo 10.00", "" when only the day is known).
 */
export function interviewLeaf(at: string, today: string): { top: string; day: string; time: string } {
  const { date, time } = splitAt(at);
  const top = date < today ? "OLI" : date === today ? "TÄNÄÄN" : WEEKDAYS[weekday(date)].toUpperCase();
  return { top, day: fmtDate(date), time: clock(time).trim() };
}
/** For the CSV: "3.12.2026 klo 10.00". */
export function interviewText(at: string): string {
  if (!at) return "";
  const { date, time } = splitAt(at);
  return `${+date.slice(8, 10)}.${+date.slice(5, 7)}.${date.slice(0, 4)}${clock(time)}`;
}

export interface UpcomingInterview {
  app: Application;
  at: string;
  /** The day has passed: the row asks how it went. */
  past: boolean;
}
/**
 * Interviews to show on Today: applications at the interview stage with a time recorded, soonest first. One stays
 * until the end of its day; after that it asks how it went until the status changes or the time is cleared.
 */
export function upcomingInterviews(apps: Application[], today: string): UpcomingInterview[] {
  return apps
    .filter((a) => a.status === "int" && a.interviewAt)
    .map((app) => ({ app, at: app.interviewAt, past: app.interviewAt.slice(0, 10) < today }))
    .sort((x, y) => Number(y.past) - Number(x.past) || x.at.localeCompare(y.at));
}
