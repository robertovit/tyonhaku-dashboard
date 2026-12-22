import { describe, expect, it } from "vitest";
import { celebrationFor, gameState } from "./game";
import { normalize } from "./model";
import { activeMonths, equippedScene, monthsText, newlyUnlockedScene, nextScene, SCENES } from "./scenes";

const today = "2027-01-15";
const sent = (d: string) => normalize(d, { schema: 5, d, org: `Yritys ${d}`, status: "wait" }, today);
const g = (days: string[]) => gameState(days.map(sent), 99, today);

describe("backgrounds", () => {
  it("open at 1, 2, 3, 5, 8 and 12 months", () => {
    expect(SCENES.map((s) => s.required)).toEqual([1, 2, 3, 5, 8, 12]);
  });
  it("count each calendar month with a sent application once, over pauses and the turn of the year", () => {
    expect(g([]).activeMonths).toBe(0);
    expect(g(["2026-10-01", "2026-10-31"]).activeMonths).toBe(1);
    expect(g(["2026-10-31", "2026-11-01"]).activeMonths).toBe(2);
    expect(g(["2026-01-05", "2026-10-01", "2027-01-05"]).activeMonths).toBe(3);
    expect(activeMonths([{ d: "2026-10-01" }, { d: "2026-10-02" }])).toBe(1);
  });
  it("announce the one a save opens, without extra XP", () => {
    const [before, after] = [g(["2026-11-03"]), g(["2026-11-03", "2026-12-01"])];
    const c = celebrationFor(before, after, "Merkitty haetuksi")!;
    expect(c.scene?.id).toBe("library");
    expect(c.title).toBe("Uusi tausta: Kirjasto");
    expect(c.text).toBe("Merkitty haetuksi · +10 XP");
    expect(celebrationFor(after, g(["2026-11-03", "2026-12-01", "2026-12-02"]))?.scene).toBeUndefined();
  });
  it("name the background in the text when the same save opens a post item", () => {
    const c = celebrationFor(g([]), g(["2026-12-01"]))!;
    expect(c.title).toBe("Kirjekuori avattu");
    expect(c.scene?.id).toBe("cellar");
    expect(c.text).toContain("Uusi tausta: Kellarikomero");
  });
  it("open also from a send date corrected into another month, which brings no XP", () => {
    const c = celebrationFor(
      g(["2026-11-02", "2026-11-30"]),
      g(["2026-11-02", "2026-12-01"]),
      "Muutokset tallennettu",
    )!;
    expect(c).toMatchObject({ title: "Uusi tausta: Kirjasto", text: "Muutokset tallennettu" });
  });
  it("show only earned, known ones", () => {
    expect(nextScene(0)?.id).toBe("cellar");
    expect(nextScene(5)?.id).toBe("fell");
    expect(nextScene(12)).toBeUndefined();
    expect(newlyUnlockedScene(3, 4)).toBeUndefined();
    expect(equippedScene("cottage", 5)?.name).toBe("Mökin terassi");
    expect(equippedScene("cottage", 4)).toBeUndefined();
    expect(equippedScene("nope", 99)).toBeUndefined();
    expect([monthsText(1), monthsText(8)]).toEqual(["1 hakukuukausi", "8 hakukuukautta"]);
  });
});
