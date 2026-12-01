import { describe, expect, it } from "vitest";
import {
  activityEvents,
  activityWeeks,
  dayName,
  eventsOn,
  eventsText,
  focusDay,
  moveDay,
  pageOf,
  rangeLabel,
} from "./activity";
import { weekKey } from "./dates";
import { normalize, type Application, type Status } from "./model";
import { weeklySeries } from "./stats";

const today = "2026-11-27"; // a Friday, week 48
const app = (
  id: string,
  d: string,
  status: Status = "wait",
  extra: Record<string, unknown> = {},
  org = `Työnantaja ${id}`,
): Application => normalize(id, { schema: 4, d, org, role: "Analyytikko", status, ...extra }, today);

describe("activity events", () => {
  it("shows a saved place on the day it was saved, not as sent", () => {
    const { events } = activityEvents([app("s", "2026-11-20", "todo")]);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ d: "2026-11-20", kind: "saved" });
  });
  it("shows the send date and each stage on its own day", () => {
    const a = app("a", "2026-11-03", "int", { events: [{ status: "int", d: "2026-11-27" }] });
    const { events } = activityEvents([a]);
    expect(events.map((e) => [e.d, e.kind, e.stage])).toEqual([
      ["2026-11-03", "sent", undefined],
      ["2026-11-27", "stage", "int"],
    ]);
  });
  it("leaves out a stage without a day and counts it", () => {
    const a = app("a", "2026-11-03", "no", { events: [{ status: "no", d: "" }] });
    const { events, undated } = activityEvents([a]);
    expect(events.map((e) => e.kind)).toEqual(["sent"]);
    expect(undated).toBe(1);
  });
  it("orders a day: saved, sent, answers; by employer within each", () => {
    const day = "2026-11-27";
    const list = [
      app("r", "2026-11-02", "int", { events: [{ status: "int", d: day }] }, "Revontuli Insight"),
      app("v", day, "todo", {}, "Studio Virta"),
      app("t", day, "wait", {}, "Tammi Data"),
      app("s", day, "wait", {}, "Saaristo Software"),
    ];
    const on = eventsOn(activityEvents(list).events, day);
    expect(on.map((e) => [e.kind, e.app.org])).toEqual([
      ["saved", "Studio Virta"],
      ["sent", "Saaristo Software"],
      ["sent", "Tammi Data"],
      ["stage", "Revontuli Insight"],
    ]);
  });
});

describe("activity weeks", () => {
  const list = [
    app("a", "2026-11-23"),
    app("b", "2026-11-25", "no", { events: [{ status: "no", d: "2026-11-26" }] }),
    app("c", "2026-11-26"),
    app("s", "2026-11-24", "todo"),
    app("old", "2026-09-30"),
  ];
  const { events } = activityEvents(list);

  it("lists the newest week first, Monday to Sunday, with the days to come marked", () => {
    const weeks = activityWeeks(events, list, today, 5, 4, 0);
    expect(weeks.map((w) => w.key)).toEqual(["2026-11-23", "2026-11-16", "2026-11-09", "2026-11-02"]);
    const now = weeks[0];
    expect(now).toMatchObject({ label: "vko 48", isNow: true });
    expect(weeks[1].isNow).toBe(false);
    expect(now.days.map((d) => d.iso)).toEqual([
      "2026-11-23",
      "2026-11-24",
      "2026-11-25",
      "2026-11-26",
      "2026-11-27",
      "2026-11-28",
      "2026-11-29",
    ]);
    expect(now.days.map((d) => d.total)).toEqual([1, 1, 1, 2, 0, 0, 0]);
    expect(now.days.map((d) => d.future)).toEqual([false, false, false, false, false, true, true]);
    expect(now.days.filter((d) => d.isToday).map((d) => d.iso)).toEqual([today]);
  });
  it("counts the week's sent applications like the weekly series, without saved places", () => {
    const sent = list.filter((a) => a.status !== "todo");
    const series = weeklySeries(sent, today);
    const weeks = activityWeeks(events, list, today, 5, 16, 0);
    for (const w of weeks) expect(w.sent, w.key).toBe(series.find((s) => s.key === w.key)?.count ?? 0);
    expect(weeks[0].sent).toBe(3);
  });
  it("marks the goal met by the goal given", () => {
    expect(activityWeeks(events, list, today, 5, 1, 0)[0].met).toBe(false);
    expect(activityWeeks(events, list, today, 3, 1, 0)[0].met).toBe(true);
  });
  it("starts page 1 exactly `count` weeks earlier", () => {
    const p0 = activityWeeks(events, list, today, 5, 8, 0);
    const p1 = activityWeeks(events, list, today, 5, 8, 1);
    expect(p1[0].key).toBe(weekKey("2026-09-28"));
    expect(p1[0].key).toBe(
      new Date(Date.parse(`${p0.at(-1)!.key}T12:00:00Z`) - 7 * 864e5).toISOString().slice(0, 10),
    );
    expect(p1.every((w) => !w.isNow)).toBe(true);
    expect(p1.flatMap((w) => w.days).some((d) => d.total > 0)).toBe(true); // 30.9.
  });
  it("keeps 31.12.2026 and 2.1.2027 on one row, week 53", () => {
    const end = [app("x", "2026-12-31"), app("y", "2027-01-02")];
    const w = activityWeeks(activityEvents(end).events, end, "2027-01-02", 5, 1, 0)[0];
    expect(w).toMatchObject({ key: "2026-12-28", label: "vko 53", sent: 2, isNow: true });
    expect(w.days.filter((d) => d.total).map((d) => d.iso)).toEqual(["2026-12-31", "2027-01-02"]);
  });
});

describe("calendar navigation", () => {
  it("moves by day, week, page and the week's ends, never past today", () => {
    expect(moveDay("2026-11-25", "ArrowLeft", today, 16)).toBe("2026-11-24");
    expect(moveDay("2026-11-25", "ArrowRight", today, 16)).toBe("2026-11-26");
    expect(moveDay("2026-11-25", "ArrowDown", today, 16)).toBe("2026-11-18");
    expect(moveDay("2026-11-18", "ArrowUp", today, 16)).toBe("2026-11-25");
    expect(moveDay("2026-11-25", "ArrowUp", today, 16)).toBe(today);
    expect(moveDay(today, "ArrowRight", today, 16)).toBe(today);
    expect(moveDay("2026-11-25", "Home", today, 16)).toBe("2026-11-23");
    expect(moveDay("2026-11-18", "End", today, 16)).toBe("2026-11-22");
    expect(moveDay("2026-11-25", "End", today, 16)).toBe(today);
    expect(moveDay("2026-11-25", "PageDown", today, 8)).toBe("2026-09-30");
    expect(moveDay("2026-09-30", "PageUp", today, 8)).toBe("2026-11-25");
    expect(moveDay("2026-11-25", "Enter", today, 8)).toBeNull();
  });
  it("finds the page of a day", () => {
    expect(pageOf(today, today, 8)).toBe(0);
    expect(pageOf("2026-10-05", today, 8)).toBe(0); // week 41, the 8th week back
    expect(pageOf("2026-10-04", today, 8)).toBe(1);
  });
  it("keeps one day in the Tab order: the selected, else today, else the newest past day", () => {
    const p0 = activityWeeks([], [], today, 5, 2, 0);
    const p1 = activityWeeks([], [], today, 5, 2, 1);
    expect(focusDay(p0, "2026-11-20", today)).toBe("2026-11-20");
    expect(focusDay(p0, "2026-01-01", today)).toBe(today);
    expect(focusDay(p1, today, today)).toBe("2026-11-15");
  });
  it("names the range, the day and the count", () => {
    const w = activityWeeks([], [], "2026-12-06", 5, 16, 0);
    expect(rangeLabel(w, "2026-12-06")).toBe("vko 34–49 · 17.8.–6.12.2026");
    const turn = activityWeeks([], [], "2027-01-10", 5, 3, 0);
    expect(rangeLabel(turn, "2027-01-10")).toBe("vko 52/2026–1 · 21.12.2026–10.1.2027");
    expect(dayName(today)).toBe("perjantai 27.11.2026");
    expect([eventsText(1), eventsText(3)]).toEqual(["1 tapahtuma", "3 tapahtumaa"]);
  });
});
