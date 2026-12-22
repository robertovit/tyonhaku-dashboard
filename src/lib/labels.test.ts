import { describe, expect, it } from "vitest";
import { dayDiff, deadlineIso } from "./dates";
import { milestoneProgress } from "./game";
import {
  appsText,
  compareTodos,
  CONTINUOUS_SORT_DAYS,
  deadlineBadge,
  deadlineLabel,
  inquiryMessage,
  savedText,
  sentLabel,
  waitLabel,
} from "./labels";

const today = "2026-11-27";
const label = (end: string) => {
  const deadline = deadlineIso({ d: today, end });
  return deadlineLabel(end, deadline, deadline ? dayDiff(today, deadline) : null);
};

describe("deadline and waiting texts", () => {
  it("says how long a saved ad stays open", () => {
    expect(label("30.11.")).toEqual({ text: "Haku päättyy 3 pv päästä", date: "30.11.", tone: "urgent" });
    expect(label("29.11.")).toMatchObject({ text: "Haku päättyy 2 pv päästä", tone: "urgent" });
    expect(label("9.12.")).toMatchObject({ text: "Haku päättyy 12 pv päästä", tone: "soon" });
    expect(label("28.11.")).toMatchObject({ text: "Haku päättyy huomenna", tone: "last" });
    expect(label("27.11.")).toMatchObject({ text: "Haku päättyy tänään", tone: "last" });
  });
  it("tells an ended search and one without a date apart", () => {
    expect(label("20.11.")).toEqual({ text: "Haku päättyi 20.11.", date: "", tone: "past" });
    expect(label("jatkuva haku")).toEqual({ text: "Jatkuva haku", date: "", tone: "none" });
    expect(label("heti kun sopiva löytyy")).toEqual({
      text: "Määräaika: heti kun sopiva löytyy",
      date: "",
      tone: "none",
    });
    expect(label("3.12.2026")).toMatchObject({ text: "Haku päättyy 6 pv päästä", date: "3.12." });
    expect(label("")).toEqual({ text: "Jatkuva haku", date: "", tone: "none" });
  });
  it("puts the days left in the saved place's day box", () => {
    const badge = (end: string) => {
      const deadline = deadlineIso({ d: today, end });
      return deadlineBadge(end, deadline, deadline ? dayDiff(today, deadline) : null);
    };
    expect(badge("30.11.")).toEqual({ big: "3", unit: "pv", tone: "urgent", when: "Haku päättyy ma 30.11." });
    expect(badge("9.12.")).toEqual({ big: "12", unit: "pv", tone: "soon", when: "Haku päättyy ke 9.12." });
    expect(badge("29.11.")).toMatchObject({ big: "2", unit: "pv", tone: "urgent" });
    expect(badge("28.11.")).toEqual({ big: "!", unit: "1 pv", tone: "last", when: "Haku päättyy huomenna 28.11." });
    expect(badge("27.11.")).toEqual({ big: "!", unit: "tänään", tone: "last", when: "Haku päättyy tänään" });
    expect(badge("20.11.")).toEqual({ big: "✕", unit: "päättyi", tone: "past", when: "Haku päättyi 20.11." });
    expect(badge("Jatkuva haku")).toEqual({ big: "∞", unit: "jatkuva", tone: "none", when: "Jatkuva haku" });
    expect(badge("")).toEqual({ big: "∞", unit: "jatkuva", tone: "none", when: "Jatkuva haku" });
    expect(deadlineBadge("", null, null, true)).toEqual({
      big: "∞",
      unit: "avoin",
      tone: "none",
      when: "Avoin hakemus",
    });
    expect(badge("pian")).toMatchObject({ big: "–", when: "Määräaika: pian" });
  });
  it("counts the wait in days", () => {
    expect(waitLabel(47)).toBe("Odottanut 47 pv");
  });
});

describe("order of saved places", () => {
  const item = (id: string, end: string, d = "2026-11-01") => {
    const deadline = deadlineIso({ d, end });
    return { id, app: { d, end }, deadline, daysLeft: deadline ? dayDiff(today, deadline) : null };
  };
  const order = (...xs: ReturnType<typeof item>[]) => [...xs].sort(compareTodos).map((x) => x.id);
  it("puts ended searches on top, then a continuous search with a place ending in a week", () => {
    expect(CONTINUOUS_SORT_DAYS).toBe(7);
    expect(
      order(
        item("ended", "20.11."),
        item("endedEarlier", "10.11."),
        item("later", "9.12."),
        item("words", "heti"),
        item("open", "jatkuva haku"),
        item("week", "4.12."),
        item("six", "3.12."),
        item("soon", "30.11."),
        item("eight", "5.12."),
      ),
    ).toEqual(["endedEarlier", "ended", "soon", "six", "week", "open", "eight", "later", "words"]);
  });
  it("treats an empty deadline as continuous and keeps the one saved first on top", () => {
    expect(
      order(item("new", "", "2026-11-20"), item("old", "Jatkuva haku", "2026-10-02"), item("eight", "5.12.")),
    ).toEqual(["old", "new", "eight"]);
  });
});

describe("application milestone progress", () => {
  it("shows the next milestone, or the last one once all are reached", () => {
    expect(milestoneProgress(0)).toMatchObject({ milestone: { id: "first", required: 1 }, done: false });
    expect(milestoneProgress(23)).toMatchObject({ milestone: { id: "quarter", required: 25 }, total: 23, done: false });
    expect(milestoneProgress(25)).toMatchObject({ milestone: { id: "fifty", name: "Puolisataa" }, done: false });
    expect(milestoneProgress(61)).toMatchObject({ milestone: { id: "hundred", required: 100 }, done: false });
    expect(milestoneProgress(150)).toMatchObject({ milestone: { id: "twohundred", required: 200 }, done: false });
    expect(milestoneProgress(205)).toMatchObject({ milestone: { id: "twohundred" }, total: 205, done: true });
  });
});

describe("log and status texts", () => {
  it("formats the send date and counts", () => {
    expect(sentLabel("2026-11-03")).toBe("Haettu 3.11.");
    expect(appsText(1)).toBe("1 hakemus");
    expect(appsText(12)).toBe("12 hakemusta");
    expect(savedText(1)).toBe("1 tallennettu paikka");
    expect(savedText(3)).toBe("3 tallennettua paikkaa");
  });
});

describe("inquiryMessage", () => {
  it("names the role and the send day", () => {
    expect(inquiryMessage({ role: "Data Engineer", d: "2026-10-20" })).toBe(
      "Hei,\n\nLähetin 20.10. hakemuksen tehtävään Data Engineer. Onko haku jo edennyt, ja milloin päätöksiä on " +
        "odotettavissa? Olen edelleen kiinnostunut tehtävästä.\n\nYstävällisin terveisin",
    );
    expect(inquiryMessage({ role: " ", d: "2026-10-20" })).toContain("Lähetin 20.10. hakemuksen teille.");
  });
});
