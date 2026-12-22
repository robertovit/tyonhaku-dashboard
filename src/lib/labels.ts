// Texts for the Today lists: a saved ad's deadline (calendar) and how long a sent application has waited (clock).
import { fmtDate, shortDate } from "./dates";
import type { Status } from "./model";

/** Days left before a saved ad's deadline counts as urgent (shown on the Tänään badge). */
export const URGENT_DAYS = 3;

/**
 * Tallennetut paikat sorts a continuous search (or one without a date) as if it ended this many days from now:
 * such ads often ask to apply soon, so it stays near the top, below the places that truly end sooner.
 */
export const CONTINUOUS_SORT_DAYS = 7;

/** A saved place in Tallennetut paikat: its deadline day and the days left (both null without a readable day). */
export interface TodoOrderItem {
  app: { d: string; end: string };
  deadline: string | null;
  daysLeft: number | null;
}

/** Where a saved place sorts: by days left (continuous at `CONTINUOUS_SORT_DAYS`), unreadable text, then ended. */
const todoSortKey = ({ app, daysLeft }: TodoOrderItem): [number, number] => {
  if (daysLeft != null) return daysLeft < 0 ? [-1, 0] : [0, daysLeft];
  const t = app.end.trim();
  return !t || /jatkuva/i.test(t) ? [0, CONTINUOUS_SORT_DAYS + 0.5] : [1, 0];
};

/**
 * The order of Tallennetut paikat (the panel shows three): ended searches first, the longest ended on top, so one
 * is marked applied or deleted instead of being forgotten; then open deadlines soonest first, a continuous search as
 * if it ended in `CONTINUOUS_SORT_DAYS` (after a place that really ends that day), and deadlines given as words;
 * ties go to the place saved first.
 */
export function compareTodos(x: TodoOrderItem, y: TodoOrderItem): number {
  const [xr, xd] = todoSortKey(x);
  const [yr, yd] = todoSortKey(y);
  return xr - yr || xd - yd || (x.deadline ?? "").localeCompare(y.deadline ?? "") || x.app.d.localeCompare(y.app.d);
}

/** Days left from which a saved place's day box turns to the alert color with "!" (today and tomorrow). */
export const LAST_DAYS = 1;

/** `last`: ends today or tomorrow; `urgent`: within `URGENT_DAYS`; `past`: ended, still waiting to be handled. */
export type DeadlineTone = "past" | "last" | "urgent" | "soon" | "none";

const toneFor = (daysLeft: number): DeadlineTone =>
  daysLeft <= LAST_DAYS ? "last" : daysLeft <= URGENT_DAYS ? "urgent" : "soon";

/**
 * "Haku päättyy 3 pv päästä", "… tänään", "… huomenna", "Haku päättyi 3.11." or, without a readable date,
 * "Jatkuva haku" (also for an empty deadline) or the ad's own wording ("Määräaika: heti"). `date` is the day itself where one is known.
 */
export function deadlineLabel(
  end: string,
  deadline: string | null,
  daysLeft: number | null,
): { text: string; date: string; tone: DeadlineTone } {
  if (deadline == null || daysLeft == null) {
    const own = end.trim();
    if (!own || /jatkuva/i.test(own)) return { text: "Jatkuva haku", date: "", tone: "none" };
    return { text: `Määräaika: ${own}`, date: "", tone: "none" };
  }
  const date = fmtDate(deadline);
  if (daysLeft < 0) return { text: `Haku päättyi ${date}`, date: "", tone: "past" };
  const tone = toneFor(daysLeft);
  if (daysLeft === 0) return { text: "Haku päättyy tänään", date, tone };
  if (daysLeft === 1) return { text: "Haku päättyy huomenna", date, tone };
  return { text: `Haku päättyy ${daysLeft} pv päästä`, date, tone };
}

/**
 * The day box of a saved place: days left in big type ("3" over "pv"), "! tänään" and "! 1 pv" in the alert color,
 * "✕ päättyi" in red (drawn as a pixel cross), "∞ jatkuva" (also
 * for an empty deadline; "∞ avoin" for an open application) or "– ei pvm" (a deadline in words the app cannot read); `when` is the row's own text ("Haku päättyy ti 8.12."), which also names the box to a screen reader.
 */
export function deadlineBadge(
  end: string,
  deadline: string | null,
  daysLeft: number | null,
  openApp = false,
): { big: string; unit: string; tone: DeadlineTone; when: string } {
  if (deadline == null || daysLeft == null) {
    const { text } = deadlineLabel(end, deadline, daysLeft);
    const continuous = !end.trim() || /jatkuva/i.test(end);
    if (continuous && openApp) return { big: "∞", unit: "avoin", tone: "none", when: "Avoin hakemus" };
    return continuous
      ? { big: "∞", unit: "jatkuva", tone: "none", when: text }
      : { big: "–", unit: "ei pvm", tone: "none", when: text };
  }
  if (daysLeft < 0) return { big: "✕", unit: "päättyi", tone: "past", when: `Haku päättyi ${fmtDate(deadline)}` };
  const tone = toneFor(daysLeft);
  if (daysLeft === 0) return { big: "!", unit: "tänään", tone, when: "Haku päättyy tänään" };
  if (daysLeft === 1) return { big: "!", unit: "1 pv", tone, when: `Haku päättyy huomenna ${fmtDate(deadline)}` };
  return { big: String(daysLeft), unit: "pv", tone, when: `Haku päättyy ${shortDate(deadline)}` };
}

/** Waits this long get a filled day box in Seurattavat haut. */
export const LONG_WAIT_DAYS = 42;

/** Waits this long get a grey day box: an answer is unlikely, so the search can be closed (one at a time). */
export const QUIET_DAYS = 90;

/** "Odottanut 47 pv" */
export const waitLabel = (days: number) => `Odottanut ${days} pv`;

/** "Haettu 3.11." (the send date of an application) */
export const sentLabel = (d: string) => `Haettu ${fmtDate(d)}`;

/** What the save message calls a status update ("Hylkäys kirjattu · +3 XP"). */
export const SAVED_AS: Record<Status, string> = {
  no: "Hylkäys kirjattu",
  int: "Haastattelu kirjattu",
  offer: "Tarjous kirjattu",
  wait: "Tila päivitetty",
  todo: "Tila päivitetty",
};

/** The save message of the edit dialog: a new entry, a saved place sent, a status change or other edits. */
export function editSavedLabel(before: { status: Status } | null, status: Status): string {
  if (!before) return status === "todo" ? "Ilmoitus tallennettu" : "Hakemus kirjattu";
  if (before.status === "todo" && status !== "todo") return "Merkitty haetuksi";
  return before.status !== status ? SAVED_AS[status] : "Muutokset tallennettu";
}
/** The message after a delete. */
export const deletedLabel = (status: Status) => (status === "todo" ? "Paikka poistettu" : "Hakemus poistettu");

/** "1 hakemus" / "3 hakemusta" */
export const appsText = (n: number) => `${n} ${n === 1 ? "hakemus" : "hakemusta"}`;
/** "1 tallennettu paikka" / "3 tallennettua paikkaa" */
export const savedText = (n: number) => `${n} ${n === 1 ? "tallennettu paikka" : "tallennettua paikkaa"}`;

/** A short message for asking how a search is going ("Kysyin tilannetta" in Seurattavat haut). */
export function inquiryMessage(a: { role: string; d: string }): string {
  const what = a.role.trim() ? `hakemuksen tehtävään ${a.role.trim()}` : "hakemuksen teille";
  return [
    "Hei,",
    "",
    `Lähetin ${fmtDate(a.d)} ${what}. Onko haku jo edennyt, ja milloin päätöksiä on odotettavissa? Olen edelleen kiinnostunut tehtävästä.`,
    "",
    "Ystävällisin terveisin",
  ].join("\n");
}
