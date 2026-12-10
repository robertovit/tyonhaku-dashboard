import { describe, expect, it } from "vitest";
import { interviewLabel, interviewLeaf, interviewText, joinAt, splitAt, upcomingInterviews } from "./interviews";
import { normalize, SCHEMA, toDoc } from "./model";

const today = "2026-11-28"; // a Saturday
const app = (id: string, status: string, interviewAt: string) =>
  normalize(id, { d: "2026-11-01", org: `Työnantaja ${id}`, status, interviewAt }, today);

describe("interview time", () => {
  it("is stored as a local day and time, or a day alone", () => {
    expect(joinAt("2026-12-03", "10:00")).toBe("2026-12-03T10:00");
    expect(joinAt("2026-12-03", "")).toBe("2026-12-03");
    expect(joinAt("", "10:00")).toBe("");
    expect(splitAt("2026-12-03T09:30")).toEqual({ date: "2026-12-03", time: "09:30" });
    expect(splitAt("2026-12-03")).toEqual({ date: "2026-12-03", time: "" });
  });
  it("reads in Finnish", () => {
    expect(interviewLabel("2026-11-28T13:00", today)).toBe("tänään klo 13.00");
    expect(interviewLabel("2026-11-29T09:30", today)).toBe("huomenna klo 9.30");
    expect(interviewLabel("2026-12-03T10:00", today)).toBe("to 3.12. klo 10.00");
    expect(interviewLabel("2026-12-03", today)).toBe("to 3.12.");
    expect(interviewLabel("2026-11-26T10:00", today)).toBe("oli to 26.11.");
    expect(interviewText("2026-12-03T10:00")).toBe("3.12.2026 klo 10.00");
  });
  it("makes the calendar leaf of a Today row", () => {
    expect(interviewLeaf("2026-12-03T10:00", today)).toEqual({ top: "TO", day: "3.12.", time: "klo 10.00" });
    expect(interviewLeaf("2026-11-28T13:00", today)).toEqual({ top: "TÄNÄÄN", day: "28.11.", time: "klo 13.00" });
    expect(interviewLeaf("2026-11-30", today)).toEqual({ top: "MA", day: "30.11.", time: "" });
    expect(interviewLeaf("2026-11-26T10:00", today)).toEqual({ top: "OLI", day: "26.11.", time: "klo 10.00" });
  });
  it("lists interviews at the interview stage, the passed ones first (they ask how it went), then the soonest", () => {
    const list = upcomingInterviews(
      [
        app("later", "int", "2026-12-10T10:00"),
        app("soon", "int", "2026-11-29T09:00"),
        app("passed", "int", "2026-11-25T14:00"),
        app("today", "int", "2026-11-28T08:00"), // earlier today: stays until the day ends
        app("rejected", "no", "2026-12-01T10:00"), // the status changed: gone
        app("none", "int", ""),
      ],
      today,
    );
    expect(list.map((x) => [x.app.id, x.past])).toEqual([
      ["passed", true],
      ["today", false],
      ["soon", false],
      ["later", false],
    ]);
  });
  it("is a schema 4 field with a safe default for older documents", () => {
    const old = normalize("a", { schema: 3, d: "2026-11-01", org: "X", status: "int" }, today);
    expect(old.interviewAt).toBe("");
    expect(normalize("b", { org: "X", status: "int", interviewAt: "huomenna" }, today).interviewAt).toBe("");
    expect(normalize("c", { org: "X", status: "todo", interviewAt: "2026-12-01" }, today).interviewAt).toBe("");
    expect(toDoc(app("d", "int", "2026-12-03T10:00"))).toMatchObject({
      schema: SCHEMA,
      interviewAt: "2026-12-03T10:00",
    });
  });
});
