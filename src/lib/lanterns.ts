// Lanterns earned from silence: sent applications that went LONG_WAIT_DAYS without an answer. Like the shields they
// are derived from the applications (GameState.quiet) and give no XP of their own. Which one the avatar carries is a
// per-browser choice (hooks/useGear.ts), stored by `id`.
import { dayDiff, waitingSince } from "./dates";
import { LONG_WAIT_DAYS } from "./labels";
import type { Application } from "./model";

export const LANTERNS = [
  { id: "match", name: "Tulitikku", required: 1 },
  { id: "candle", name: "Kynttilä", required: 3 },
  { id: "fireflies", name: "Tulikärpäspurkki", required: 7 },
  { id: "storm", name: "Myrskylyhty", required: 15 },
  { id: "moon", name: "Kuulyhty", required: 30 },
  { id: "lighthouse", name: "Majakka", required: 50 },
] as const;

export type Lantern = (typeof LANTERNS)[number];
export type LanternId = Lantern["id"];

/**
 * Whether an application went LONG_WAIT_DAYS without an answer, counted like Seurattavat haut (from the deadline,
 * or from sending). A later answer does not undo it: the wait is measured to the first answer. An answer whose day
 * is not known says nothing about the wait, so it does not count; neither do open applications, rarely answered.
 */
export function wentQuiet(a: Pick<Application, "d" | "end" | "status" | "type" | "events">, today: string): boolean {
  if (a.status === "todo" || a.type === "open" || a.events.some((e) => !e.d)) return false;
  const until = a.events.reduce((min, e) => (e.d < min ? e.d : min), today);
  return dayDiff(waitingSince(a), until) >= LONG_WAIT_DAYS;
}

/** "1 hakemus 6 viikkoa ilman vastausta", "3 hakemusta 6 viikkoa ilman vastausta" */
export const quietText = (n: number) =>
  `${n} ${n === 1 ? "hakemus" : "hakemusta"} ${LONG_WAIT_DAYS / 7} viikkoa ilman vastausta`;

/** The next lantern to reach with `quiet` applications, or undefined once all are earned. */
export const nextLantern = (quiet: number): Lantern | undefined => LANTERNS.find((l) => quiet < l.required);

/** The chosen lantern, if it is a real one and still earned. */
export function equippedLantern(id: string | null, quiet: number): Lantern | undefined {
  return LANTERNS.find((l) => l.id === id && quiet >= l.required);
}

/**
 * A lantern can open by time passing alone, so it is announced when the app sees it rather than after a save.
 * `seen` is the highest count this browser has seen (null on its first visit, which announces nothing).
 */
export function lanternNews(seen: number | null, quiet: number): { seen: number; lantern?: Lantern } {
  if (seen === null) return { seen: quiet };
  return {
    seen: Math.max(seen, quiet),
    lantern: LANTERNS.filter((l) => seen < l.required && quiet >= l.required).at(-1),
  };
}
