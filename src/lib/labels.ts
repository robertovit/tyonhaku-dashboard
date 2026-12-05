// Texts for the Today lists: a saved ad's deadline (calendar) and how long a sent application has waited (clock).
import { fmtDate, shortDate } from "./dates";
import type { Status } from "./model";

/** Days left before a saved ad's deadline counts as urgent (shown on the Tänään badge). */
export const URGENT_DAYS = 3;

export type DeadlineTone = "past" | "urgent" | "soon" | "none";

/**
 * "Haku päättyy 3 pv päästä", "… tänään", "… huomenna", "Haku päättyi 3.11." or, without a readable date, the
 * ad's own wording ("jatkuva haku") or "Ei määräaikaa". `date` is the day itself where one is known.
 */
export function deadlineLabel(
  end: string,
  deadline: string | null,
  daysLeft: number | null,
): { text: string; date: string; tone: DeadlineTone } {
  if (deadline == null || daysLeft == null) {
    const own = end.trim();
    if (/jatkuva/i.test(own)) return { text: "Jatkuva haku", date: "", tone: "none" };
    return { text: own ? `Määräaika: ${own}` : "Ei määräaikaa", date: "", tone: "none" };
  }
  const date = fmtDate(deadline);
  if (daysLeft < 0) return { text: `Haku päättyi ${date}`, date: "", tone: "past" };
  const tone = daysLeft <= URGENT_DAYS ? "urgent" : "soon";
  if (daysLeft === 0) return { text: "Haku päättyy tänään", date, tone };
  if (daysLeft === 1) return { text: "Haku päättyy huomenna", date, tone };
  return { text: `Haku päättyy ${daysLeft} pv päästä`, date, tone };
}

/**
 * The day box of a saved place: days left in big type ("3" over "pv"), "0 tänään", "! päättyi", "∞ jatkuva" or
 * "– ei pvm"; `when` is the row's own text ("Haku päättyy ti 8.12."), which also names the box to a screen reader.
 */
export function deadlineBadge(
  end: string,
  deadline: string | null,
  daysLeft: number | null,
): { big: string; unit: string; tone: DeadlineTone; when: string } {
  if (deadline == null || daysLeft == null) {
    const { text } = deadlineLabel(end, deadline, daysLeft);
    return /jatkuva/i.test(end)
      ? { big: "∞", unit: "jatkuva", tone: "none", when: text }
      : { big: "–", unit: "ei pvm", tone: "none", when: text };
  }
  if (daysLeft < 0) return { big: "!", unit: "päättyi", tone: "past", when: `Haku päättyi ${fmtDate(deadline)}` };
  const tone = daysLeft <= URGENT_DAYS ? "urgent" : "soon";
  if (daysLeft === 0) return { big: "0", unit: "tänään", tone, when: "Haku päättyy tänään" };
  if (daysLeft === 1) return { big: "1", unit: "pv", tone, when: `Haku päättyy huomenna ${fmtDate(deadline)}` };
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
