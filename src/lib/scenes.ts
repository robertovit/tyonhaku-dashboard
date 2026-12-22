// Backgrounds behind the character, earned from the calendar months with at least one sent application
// (GameState.activeMonths: pauses allowed, nothing resets). Like the rest of the game they are derived from the
// applications and give no XP of their own. Which one is shown is a per-browser choice (hooks/useGear.ts), stored by `id`.

export const SCENES = [
  { id: "cellar", name: "Kellarikomero", required: 1 },
  { id: "library", name: "Kirjasto", required: 2 },
  { id: "train", name: "Yöjuna", required: 3 },
  { id: "cottage", name: "Mökin terassi", required: 5 },
  { id: "fell", name: "Revontulet", required: 8 },
  { id: "station", name: "Avaruusasema", required: 12 },
] as const;

export type Scene = (typeof SCENES)[number];
export type SceneId = Scene["id"];

/** Distinct calendar months ("2026-12") among the send dates. */
export const activeMonths = (sent: readonly { d: string }[]) => new Set(sent.map((a) => a.d.slice(0, 7))).size;

/** "1 hakukuukausi", "3 hakukuukautta" */
export const monthsText = (n: number) => `${n} ${n === 1 ? "hakukuukausi" : "hakukuukautta"}`;

/** The highest background that `after` months reach and `before` did not, if any. */
export function newlyUnlockedScene(before: number, after: number): Scene | undefined {
  return SCENES.filter((s) => before < s.required && after >= s.required).at(-1);
}

/** The next background to reach with `months`, or undefined once all are earned. */
export const nextScene = (months: number): Scene | undefined => SCENES.find((s) => months < s.required);

/** The chosen background, if it is a real one and still earned. */
export function equippedScene(id: string | null, months: number): Scene | undefined {
  return SCENES.find((s) => s.id === id && months >= s.required);
}
