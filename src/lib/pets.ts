// The pet beside the character, grown by the active days of the job search: days on which a place was saved, an
// application sent, an answer dated or the employer asked how the search is going. Several things on one day are one
// day. Like the rest of the game it gives no XP. The days come from the applications; the ones a deleted or changed
// card would take with it are kept by the store (`kept`), so a pet never shrinks. After a quiet week it sleeps, and
// wakes on the next active day. Which pet is shown is a per-browser choice (hooks/useGear.ts), stored by `id`.
import { dayDiff } from "./dates";
import type { ApplicationDoc } from "./model";

export interface PetStage {
  /** Active days needed. */
  at: number;
  /** The stage's name on the card. */
  name: string;
  /** What it is called as the next goal. */
  goal: string;
  /** The message when it is reached. */
  news: string;
}

const stages = (...s: [at: number, name: string, goal: string, news: string][]): PetStage[] =>
  s.map(([at, name, goal, news]) => ({ at, name, goal, news }));

const DEFS = [
  {
    id: "crow",
    name: "Varis",
    stages: stages(
      [1, "Muna", "variksen muna", "Löysit variksen munan"],
      [3, "Poikanen", "variksen poikanen", "Variksen muna kuoriutui"],
      [7, "Täysikasvuinen", "täysikasvuinen varis", "Varis on täysikasvuinen"],
    ),
  },
  {
    id: "fox",
    name: "Kettu",
    stages: stages(
      [12, "Kolo", "ketunkolo", "Löysit ketunkolon"],
      [18, "Pentu", "ketunpentu", "Kolosta kurkisti ketunpentu"],
      [25, "Täysikasvuinen", "täysikasvuinen kettu", "Kettu on täysikasvuinen"],
    ),
  },
  {
    id: "dragon",
    name: "Lohikäärme",
    stages: stages(
      [35, "Muna", "lohikäärmeen muna", "Löysit lohikäärmeen munan"],
      [45, "Poikanen", "lohikäärmeen poikanen", "Lohikäärmeen muna kuoriutui"],
      [60, "Täysikasvuinen", "täysikasvuinen lohikäärme", "Lohikäärme on täysikasvuinen"],
    ),
  },
] as const;

export type PetId = (typeof DEFS)[number]["id"];
export interface Pet {
  id: PetId;
  name: string;
  required: number;
  stages: PetStage[];
}
export const PETS: Pet[] = DEFS.map((p) => ({ ...p, required: p.stages[0].at }));

/** Days without anything done before the pet falls asleep. */
export const SLEEP_DAYS = 7;

const helsinki = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Helsinki",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
/** The Finnish calendar day of a timestamp, the same on the server (UTC) and in the browser; "" when unreadable. */
function dayOf(timestamp: string): string {
  const t = Date.parse(timestamp);
  return Number.isNaN(t) ? "" : helsinki.format(t);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const isDay = (d: unknown): d is string => typeof d === "string" && DAY.test(d);

/** The active days one card tells of. An answer without a known day tells of none. */
export function daysOf(a: Partial<Pick<ApplicationDoc, "d" | "createdAt" | "events" | "asked">>): string[] {
  const days = [a.d, dayOf(a.createdAt ?? ""), a.asked, ...(a.events ?? []).map((e) => e.d)];
  return [...new Set(days.filter(isDay))];
}

/** Every active day up to today, oldest first: from the cards (saved places too) and the days kept from earlier ones. */
export const activeDays = (apps: Parameters<typeof daysOf>[0][], kept: readonly string[], today: string): string[] =>
  [...new Set([...kept, ...apps.flatMap(daysOf)])].filter((d) => d <= today).sort();

/** The index of the stage a pet has reached with `days` active days, -1 before the first. */
export const petStage = (pet: Pet, days: number) => pet.stages.filter((s) => days >= s.at).length - 1;

const ALL = PETS.flatMap((pet) => pet.stages.map((stage, index) => ({ pet, stage, index })));
export type PetStep = (typeof ALL)[number];

/** The next stage of any pet, or undefined once all are grown. */
export const nextPetStep = (days: number): PetStep | undefined => ALL.find((s) => days < s.stage.at);

/** The highest stage that `after` days reach and `before` did not, if any. */
export const newPetStep = (before: number, after: number): PetStep | undefined =>
  ALL.filter((s) => before < s.stage.at && after >= s.stage.at).at(-1);

/** The chosen pet, if it is a real one and found already. */
export const equippedPet = (id: string | null, days: number): Pet | undefined =>
  PETS.find((p) => p.id === id && days >= p.required);

export const petSleeps = (lastDay: string, today: string) => !!lastDay && dayDiff(lastDay, today) >= SLEEP_DAYS;

/** "1 aktiivinen päivä", "12 aktiivista päivää" */
export const daysText = (n: number) => `${n} ${n === 1 ? "aktiivinen päivä" : "aktiivista päivää"}`;
