import { describe, expect, it } from "vitest";
import { onRequestDelete, onRequestPatch, onRequestPut } from "../api/applications/[id]";
import { SCHEMA } from "../../src/lib/model";
import type { Env } from "./env";

/** Just enough of D1 for the single-application handlers: a map of id → doc JSON. */
function fakeDb(rows = new Map<string, string>()) {
  const days = new Set<string>();
  const prepare = (sql: string) => ({
    all: async () => ({ results: [...rows].map(([id, doc]) => ({ id, doc })) }),
    bind: (...args: unknown[]) => ({
      first: async () =>
        sql.startsWith("SELECT") && rows.has(args[0] as string) ? { doc: rows.get(args[0] as string) } : null,
      run: async () => {
        if (sql.includes("active_days")) (JSON.parse(args[0] as string) as string[]).forEach((d) => days.add(d));
        else if (sql.startsWith("DELETE")) rows.delete(args[0] as string);
        else if (sql.startsWith("INSERT")) rows.set(args[0] as string, args[1] as string);
        return {};
      },
    }),
  });
  const batch = async (stmts: { run(): Promise<unknown> }[]) => {
    for (const s of stmts) await s.run();
  };
  return { rows, days, db: { prepare, batch } as unknown as D1Database };
}
const call = (handler: typeof onRequestPut, db: D1Database, body: unknown, id = "a1", query = "") =>
  handler({
    request: new Request(`https://x/api/applications/${id}${query}`, { method: "PUT", body: JSON.stringify(body) }),
    env: { DB: db } as Env,
    params: { id },
  } as never);
const stored = (rows: Map<string, string>) => JSON.parse(rows.get("a1")!);

describe("applications API and the history", () => {
  const withHistory = {
    schema: 2,
    d: "2026-11-03",
    org: "Esimerkki Oy",
    status: "int",
    events: [{ status: "int", d: "2026-11-15" }],
  };

  it("stores the history sent by the app", async () => {
    const { rows, db } = fakeDb();
    await call(onRequestPut, db, {
      ...withHistory,
      status: "no",
      events: [...withHistory.events, { status: "no", d: "2026-11-20" }],
    });
    expect(stored(rows).events).toEqual([
      { status: "int", d: "2026-11-15" },
      { status: "no", d: "2026-11-20" },
    ]);
  });

  it("keeps the stored history when an older installed app saves without it", async () => {
    const { rows, db } = fakeDb(new Map([["a1", JSON.stringify(withHistory)]]));
    const oldClientDoc = { schema: 1, d: withHistory.d, org: withHistory.org, status: "no" }; // no `events`
    await call(onRequestPut, db, oldClientDoc);
    expect(stored(rows)).toMatchObject({
      schema: SCHEMA,
      status: "no",
      events: [
        { status: "int", d: "2026-11-15" },
        { status: "no", d: "" },
      ],
    });
  });

  it("a quick status patch merges into the stored history", async () => {
    const { rows, db } = fakeDb(new Map([["a1", JSON.stringify(withHistory)]]));
    await call(onRequestPatch, db, {
      status: "no",
      events: [...withHistory.events, { status: "no", d: "2026-11-20" }],
    });
    expect(stored(rows).events).toHaveLength(2);
    // an old app's patch without history still keeps the interview
    await call(onRequestPatch, db, { status: "no" });
    expect(stored(rows).events.map((e: { status: string }) => e.status)).toEqual(["int", "no"]);
  });

  it("derives the history of an old document on its next save", async () => {
    const { rows, db } = fakeDb();
    await call(onRequestPut, db, { schema: 1, d: "2026-08-01", org: "Vanha Oy", status: "no" });
    expect(stored(rows).events).toEqual([{ status: "no", d: "" }]);
  });
});

describe("fields an older app does not know", () => {
  it("keeps the stored second links when an app from before them saves", async () => {
    const doc = { schema: 3, d: "2026-11-03", org: "Esimerkki Oy", status: "todo", url: "https://a.example/1" };
    const { rows, db } = fakeDb(new Map([["a1", JSON.stringify({ ...doc, links: ["https://b.example/1"] })]]));
    await call(onRequestPut, db, { ...doc, schema: 2, status: "wait" }); // no `links`
    expect(stored(rows)).toMatchObject({ status: "wait", links: ["https://b.example/1"] });
    await call(onRequestPut, db, { ...doc, links: [] }); // removed on purpose by a current app
    expect(stored(rows).links).toEqual([]);
  });
  it("keeps the stored interview time when an app from before it saves", async () => {
    const doc = { schema: 4, d: "2026-11-03", org: "Esimerkki Oy", status: "int", interviewAt: "2026-12-03T10:00" };
    const { rows, db } = fakeDb(new Map([["a1", JSON.stringify(doc)]]));
    const older: Record<string, unknown> = { ...doc, schema: 3, note: "kutsu tuli" };
    delete older.interviewAt;
    await call(onRequestPut, db, older);
    expect(stored(rows)).toMatchObject({ note: "kutsu tuli", interviewAt: "2026-12-03T10:00" });
  });
  it("keeps the stored inquiry day when an app from before it saves", async () => {
    const doc = { schema: 5, d: "2026-10-03", org: "Esimerkki Oy", status: "wait", asked: "2026-11-20" };
    const { rows, db } = fakeDb(new Map([["a1", JSON.stringify(doc)]]));
    const older: Record<string, unknown> = { ...doc, schema: 4, note: "soitin" };
    delete older.asked;
    await call(onRequestPut, db, older);
    expect(stored(rows)).toMatchObject({ note: "soitin", asked: "2026-11-20" });
  });
});

describe("the same ad twice", () => {
  const ad = (url: string) => ({ schema: 2, d: "2026-11-28", org: "Esimerkki Oy", status: "todo", url });
  const first = "https://duunitori.fi/tyopaikat/tyo/analyytikko-esimerkki-oy-1234567?utm_source=x";
  const again = "https://duunitori.fi/tyopaikat/tyo/analyytikko-esimerkki-oy-1234567?utm_campaign=y";

  it("refuses a new card for an ad that is stored already, naming the stored card", async () => {
    const { rows, db } = fakeDb(new Map([["a1", JSON.stringify(ad(first))]]));
    const r = await call(onRequestPut, db, ad(again), "b2");
    expect(r.status).toBe(409);
    expect(await r.json()).toMatchObject({ existing: "a1" });
    expect(rows.has("b2")).toBe(false);
  });
  it("stores it when the owner keeps it separate, and never blocks editing the stored card", async () => {
    const { rows, db } = fakeDb(new Map([["a1", JSON.stringify(ad(first))]]));
    expect((await call(onRequestPut, db, ad(again), "b2", "?separate=1")).status).toBe(200);
    expect(rows.has("b2")).toBe(true);
    expect((await call(onRequestPut, db, { ...ad(first), note: "muokattu" }, "a1")).status).toBe(200);
  });
  it("lets the second of two near-simultaneous adds see the first", async () => {
    const { db } = fakeDb();
    expect((await call(onRequestPut, db, ad(first), "phone")).status).toBe(200);
    expect((await call(onRequestPut, db, ad(again), "laptop")).status).toBe(409);
  });
  it("does not match through a search page", async () => {
    const { db } = fakeDb(new Map([["a1", JSON.stringify(ad("https://duunitori.fi/tyopaikat?haku=x"))]]));
    expect((await call(onRequestPut, db, ad("https://duunitori.fi/tyopaikat?haku=x"), "b2")).status).toBe(200);
  });
});

describe("active days", () => {
  it("are kept from a card that is changed or deleted", async () => {
    const doc = { schema: 5, d: "2026-12-01", org: "Esimerkki Oy", status: "todo" };
    const { rows, days, db } = fakeDb(new Map([["a1", JSON.stringify(doc)]]));
    await call(onRequestPatch, db, { status: "wait", d: "2026-12-04" });
    expect([...days]).toEqual(["2026-12-01"]);
    await call(onRequestPut, db, { ...doc, status: "wait", d: "2026-12-05" });
    await call(onRequestDelete, db, null);
    expect(rows.size).toBe(0);
    expect([...days]).toEqual(["2026-12-01", "2026-12-04", "2026-12-05"]);
  });
});
