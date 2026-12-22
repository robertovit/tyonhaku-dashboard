import { describe, expect, it } from "vitest";
import { parseBackup, toBackup } from "./backup";
import { celebrationFor, gameState } from "./game";
import { memoryBackend } from "./memory";
import { normalize, toDoc, type Application } from "./model";
import { activeDays, daysOf, daysText, equippedPet, newPetStep, nextPetStep, PETS, petSleeps, petStage } from "./pets";

const today = "2026-12-22";
const card = (id: string, x: Record<string, unknown>) => normalize(id, { schema: 5, org: "Yritys", ...x }, today);
const [crow, fox] = PETS;

describe("active days", () => {
  it("come from saving, sending, asking and dated answers, each day once", () => {
    const a = card("a", {
      d: "2026-12-03",
      createdAt: "2026-12-01T10:00:00Z",
      status: "no",
      asked: "2026-12-15",
      events: [
        { status: "int", d: "" },
        { status: "no", d: "2026-12-20" },
      ],
    });
    expect(daysOf(a).sort()).toEqual(["2026-12-01", "2026-12-03", "2026-12-15", "2026-12-20"]);
    const b = card("b", { d: "2026-12-03", createdAt: "2026-12-03T10:00:00Z", status: "todo" });
    expect(activeDays([a, b], ["2026-11-01"], today)).toHaveLength(5);
  });
  it("read a timestamp as the Finnish day, and leave out unreadable and future ones", () => {
    expect(daysOf({ createdAt: "2026-12-01T22:30:00Z" })).toEqual(["2026-12-02"]);
    expect(daysOf({ createdAt: "eilen", d: "" })).toEqual([]);
    expect(activeDays([card("a", { d: "2027-01-05" })], ["2026-12-22", "2026-12-23"], today)).toEqual(["2026-12-22"]);
  });
});

describe("pets", () => {
  it("grow at the approved days", () => {
    expect(PETS.map((p) => p.stages.map((s) => s.at))).toEqual([
      [1, 3, 7],
      [12, 18, 25],
      [35, 45, 60],
    ]);
    expect([0, 1, 2, 3, 6, 7, 99].map((n) => petStage(crow, n))).toEqual([-1, 0, 0, 1, 1, 2, 2]);
    expect(nextPetStep(7)?.stage.goal).toBe("ketunkolo");
    expect(nextPetStep(60)).toBeUndefined();
    expect(newPetStep(11, 12)?.pet.id).toBe("fox");
    expect(newPetStep(12, 13)).toBeUndefined();
    expect(equippedPet("fox", 11)).toBeUndefined();
    expect(equippedPet("fox", 12)).toBe(fox);
    expect([daysText(1), daysText(2)]).toEqual(["1 aktiivinen päivä", "2 aktiivista päivää"]);
  });
  it("sleep after a quiet week", () => {
    expect(petSleeps("2026-12-16", today)).toBe(false);
    expect(petSleeps("2026-12-15", today)).toBe(true);
    expect(petSleeps("", today)).toBe(false);
  });
  it("are announced when a save opens a stage, also a saved place without XP", () => {
    const g = (n: number) =>
      gameState(
        [],
        5,
        today,
        Array.from({ length: n }, (_, i) => `2026-11-${10 + i}`),
      );
    expect(celebrationFor(g(2), g(3), "Ilmoitus tallennettu")).toMatchObject({
      title: "Variksen muna kuoriutui",
      text: "Ilmoitus tallennettu",
    });
    expect(celebrationFor(g(3), g(4), "Ilmoitus tallennettu")).toBeNull();
  });
});

describe("growth never goes back", () => {
  it("keeps the days of a changed or deleted card in the store and the backup", async () => {
    const { store, restore } = memoryBackend({ seed: () => [] });
    let seen: { apps: Application[]; days: string[] } = { apps: [], days: [] };
    const settle = () => new Promise((r) => setTimeout(r, 50));
    store!.subscribe({ onApps: (apps, _, days) => (seen = { apps, days }), onGoal() {}, onError() {} });
    await store!.save("a", toDoc(card("a", { d: "2026-12-01", status: "todo" })));
    await store!.update("a", { status: "wait", d: "2026-12-04" });
    await store!.remove("a");
    await settle();
    expect(seen.apps).toEqual([]);
    expect(activeDays(seen.apps, seen.days, today)).toEqual(["2026-12-01", "2026-12-04"]);
    const b = parseBackup(toBackup([], 5, "", ["2026-10-01"]), today);
    await restore!(b);
    await settle();
    expect(seen.days).toContain("2026-10-01");
    expect(parseBackup(JSON.stringify({ format: "tyonhaku-backup", items: [] }), today).days).toEqual([]);
  });
});
