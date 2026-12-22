import { describe, expect, it } from "vitest";
import { celebrationFor, gameState } from "./game";
import { recordStatus } from "./history";
import { equippedLantern, lanternNews, nextLantern, quietText, wentQuiet } from "./lanterns";
import { normalize, toDoc, type Status } from "./model";

const today = "2026-12-22"; // 42 days after 2026-11-10
const app = (o: Record<string, unknown> = {}) =>
  normalize("a", { schema: 5, d: "2026-11-10", org: "Yritys Oy", role: "Analyytikko", status: "wait", ...o }, today);
const answered = (d: string, status: Status = "no") => app({ d: "2026-10-01", status, events: [{ status, d }] });

describe("lanterns", () => {
  it("counts an application on the 42nd day without an answer", () => {
    expect(wentQuiet(app(), today)).toBe(true);
    expect(wentQuiet(app({ d: "2026-11-11" }), today)).toBe(false);
  });
  it("counts from the deadline when it is later, and from sending in a continuous search", () => {
    expect(wentQuiet(app({ d: "2026-10-01", end: "11.11." }), today)).toBe(false);
    expect(wentQuiet(app({ d: "2026-10-01", end: "10.11." }), today)).toBe(true);
    expect(wentQuiet(app({ end: "jatkuva haku" }), today)).toBe(true);
  });
  it("leaves out open applications and saved places", () => {
    expect(wentQuiet(app({ role: "Avoin hakemus" }), today)).toBe(false);
    expect(wentQuiet(app({ status: "todo" }), today)).toBe(false);
  });
  it("keeps an application whose answer came later, but not one answered in time", () => {
    expect(wentQuiet(answered("2026-11-12"), today)).toBe(true); // 42 days
    expect(wentQuiet(answered("2026-11-11"), today)).toBe(false);
    expect(wentQuiet(answered("2026-11-20", "int"), today)).toBe(true);
    // set back to waiting: the first answer still ends the wait
    expect(wentQuiet({ ...answered("2026-10-20"), status: "wait" }, today)).toBe(false);
  });
  it("does not guess when the answer's day is not known", () => {
    expect(wentQuiet(answered(""), today)).toBe(false);
  });
  it("does not lose a lantern, or give XP for it, when the answer is recorded", () => {
    const a = app();
    const no = normalize("a", { ...toDoc(a), status: "no", events: recordStatus(a.events, "no", today) }, today);
    const [before, after] = [gameState([a], 9, today), gameState([no], 9, today)];
    expect([before.quiet, after.quiet]).toEqual([1, 1]);
    expect(before.xp).toBe(10);
    expect(celebrationFor(before, after)?.title).toBe("Kolhiintunut kilpi avattu");
  });
  it("names the next lantern and carries only earned, known ones", () => {
    expect(nextLantern(0)?.id).toBe("match");
    expect(nextLantern(7)?.id).toBe("storm");
    expect(nextLantern(50)).toBeUndefined();
    expect(equippedLantern("candle", 3)?.name).toBe("Kynttilä");
    expect(equippedLantern("candle", 2)).toBeUndefined();
    expect(equippedLantern("nope", 99)).toBeUndefined();
    expect(quietText(1)).toBe("1 hakemus 6 viikkoa ilman vastausta");
  });
  it("announces a new lantern once, and nothing on a browser's first visit", () => {
    expect(lanternNews(null, 8)).toEqual({ seen: 8 });
    expect(lanternNews(2, 3)).toMatchObject({ seen: 3, lantern: { id: "candle" } });
    expect(lanternNews(3, 3).lantern).toBeUndefined();
    expect(lanternNews(0, 9).lantern?.id).toBe("fireflies"); // the highest of several
    // a correction takes one away and it comes back: not announced again
    expect(lanternNews(3, 2)).toEqual({ seen: 3, lantern: undefined });
  });
});
