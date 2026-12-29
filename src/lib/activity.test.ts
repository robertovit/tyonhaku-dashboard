import { describe, expect, it } from "vitest";
import { activityWeeks, dayName, focusDay, moveDay, weeksTo } from "./activity";
import { normalize, type Application, type Status } from "./model";
import { weeklySeries } from "./stats";

const today = "2026-11-27"; // a Friday, week 48
const app = (id: string, d: string, status: Status = "wait", extra: Record<string, unknown> = {}): Application =>
  normalize(id, { schema: 4, d, org: `Työnantaja ${id}`, role: "Analyytikko", status, ...extra }, today);

describe("activity weeks", () => {
  const list = [
    app("a", "2026-11-23"),
    app("b", "2026-11-25", "no", { events: [{ status: "no", d: "2026-11-26" }] }),
    app("c", "2026-11-26"),
    app("s", "2026-11-24", "todo"),
    app("old", "2026-09-30"),
  ];

  it("lists the newest week first, Monday to Sunday, with the days to come marked", () => {
    const weeks = activityWeeks(list, today, 5, 4);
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
    expect(now.days.map((d) => d.total)).toEqual([1, 0, 1, 1, 0, 0, 0]); // the answer on 26.11. does not count
    expect(now.days.map((d) => d.future)).toEqual([false, false, false, false, false, true, true]);
    expect(now.days.filter((d) => d.isToday).map((d) => d.iso)).toEqual([today]);
  });
  it("counts the week's sent applications like the weekly series, without saved places", () => {
    const sent = list.filter((a) => a.status !== "todo");
    const series = weeklySeries(sent, today);
    const weeks = activityWeeks(list, today, 5, 16);
    for (const w of weeks) expect(w.sent, w.key).toBe(series.find((s) => s.key === w.key)?.count ?? 0);
    expect(weeks[0].sent).toBe(3);
  });
  it("marks the goal met by the goal given", () => {
    expect(activityWeeks(list, today, 5, 1)[0].met).toBe(false);
    expect(activityWeeks(list, today, 3, 1)[0].met).toBe(true);
  });
  it("keeps 31.12.2026 and 2.1.2027 on one row, week 53", () => {
    const end = [app("x", "2026-12-31"), app("y", "2027-01-02")];
    const w = activityWeeks(end, "2027-01-02", 5, 1)[0];
    expect(w).toMatchObject({ key: "2026-12-28", label: "vko 53", sent: 2, isNow: true });
    expect(w.days.filter((d) => d.total).map((d) => d.iso)).toEqual(["2026-12-31", "2027-01-02"]);
  });
});

describe("calendar navigation", () => {
  it("moves by day, week, several weeks and the week's ends, never past today", () => {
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
  it("counts the weeks back to a day", () => {
    expect(weeksTo(today, today)).toBe(1);
    expect(weeksTo("2026-11-23", today)).toBe(1);
    expect(weeksTo("2026-11-22", today)).toBe(2);
    expect(weeksTo("2026-12-31", "2027-01-05")).toBe(2); // over the turn of the year
  });
  it("keeps one day in the Tab order: the selected when shown, else today", () => {
    const weeks = activityWeeks([], today, 5, 2);
    expect(focusDay(weeks, "2026-11-20", today)).toBe("2026-11-20");
    expect(focusDay(weeks, "2026-01-01", today)).toBe(today);
  });
  it("names the day", () => {
    expect(dayName(today)).toBe("perjantai 27.11.2026");
  });
});
