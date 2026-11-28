import { describe, expect, it } from "vitest";
import { deadlineFromAd, deadlineIso, finDate, localIso, longDate, readDeadline, waitingSince } from "./dates";

describe("deadline picker values", () => {
  it("stores a picked day with its year and shows it with the weekday", () => {
    expect(finDate("2027-01-31")).toBe("31.1.2027");
    expect(longDate("2027-01-31")).toBe("su 31.1.2027");
  });
  it("reads every stored form", () => {
    expect(readDeadline("", "2026-11-28")).toEqual({ kind: "none" });
    expect(readDeadline("  ", "2026-11-28")).toEqual({ kind: "none" });
    expect(readDeadline("jatkuva haku", "2026-11-28")).toEqual({ kind: "open" });
    expect(readDeadline("Jatkuva", "2026-11-28")).toEqual({ kind: "open" });
    expect(readDeadline("31.1.2027", "2026-11-28")).toEqual({ kind: "date", iso: "2027-01-31" });
    expect(readDeadline("23.12.", "2026-11-28")).toEqual({ kind: "date", iso: "2026-12-23" });
    expect(readDeadline("30.11. klo 16", "2026-11-28")).toEqual({ kind: "date", iso: "2026-11-30" });
    expect(readDeadline("heti", "2026-11-28")).toEqual({ kind: "text", text: "heti" });
  });
  it("gives an ad's day without a year the right year at the turn of the year", () => {
    expect(deadlineFromAd("5.1.", "2026-12-20")).toBe("5.1.2027");
    expect(deadlineFromAd("31.12.", "2026-12-28")).toBe("31.12.2026");
    expect(deadlineFromAd("2.1.", "2026-12-31")).toBe("2.1.2027");
    expect(deadlineFromAd("10.1.", "2027-01-03")).toBe("10.1.2027");
    expect(deadlineFromAd("jatkuva haku", "2026-12-28")).toBe("jatkuva haku");
    expect(deadlineFromAd("pian", "2026-12-28")).toBe("");
  });
  it("keeps the deadline and the wait working with the stored form", () => {
    const a = { d: "2026-12-28", end: "8.1.2027" };
    expect(deadlineIso(a)).toBe("2027-01-08");
    expect(waitingSince(a)).toBe("2027-01-08");
    // the year written out wins over the half-year rule
    expect(deadlineIso({ d: "2026-12-28", end: "8.1.2026" })).toBe("2026-01-08");
  });
});

describe("today", () => {
  it("is the local day, also just after midnight", () => {
    expect(localIso(new Date(2027, 0, 1, 0, 30))).toBe("2027-01-01");
    expect(localIso(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });
});
