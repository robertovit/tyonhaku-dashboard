import { describe, expect, it } from "vitest";
import { applyDefaults, closedType, howOption, readAtt, swapNames, withTicks, writeAtt } from "./choices";
import { xpForApp } from "./game";

describe("open application switched off", () => {
  it("guesses the type from the names but never an open application", () => {
    expect(closedType("Esimerkki Oy", "Avoin hakemus")).toBe("expert");
    expect(closedType("Esimerkki Oy", "Kesätyöntekijä")).toBe("trainee");
    expect(closedType("Esimerkki Oy", "Analyytikko")).toBe("expert");
  });
});

describe("attachment choices", () => {
  it("reads the stored text into toggles and the rest", () => {
    expect(readAtt("")).toEqual({ picked: [], other: "" });
    expect(readAtt("CV, saatekirje")).toEqual({ picked: ["CV", "saatekirje"], other: "" });
    expect(readAtt("saatekirje ja cv")).toEqual({ picked: ["CV", "saatekirje"], other: "" });
    expect(readAtt("CV + Saatekirje; kuvat, näytetyö")).toEqual({
      picked: ["CV", "saatekirje"],
      other: "kuvat, näytetyö",
    });
  });
  it("writes the toggles first, in their own order, then the rest", () => {
    expect(writeAtt(["saatekirje", "CV"], "")).toBe("CV, saatekirje");
    expect(writeAtt(["portfolio"], " kuvat ")).toBe("portfolio, kuvat");
    expect(writeAtt([], "")).toBe("");
  });
  it("keeps the cover letter XP that the text earns", () => {
    const app = { cv: "", status: "wait" as const, att: writeAtt(["CV", "saatekirje"], "") };
    expect(xpForApp(app)).toBe(13);
  });
  it("knows the offered ways of applying whatever their case", () => {
    expect(howOption("sähköposti")).toBe("Sähköposti");
    expect(howOption(" Nettilomake ")).toBe("Nettilomake");
    expect(howOption("Lomake")).toBeUndefined();
  });
});

describe("marking a saved place applied", () => {
  const sent = (d: string, cv: string, att: string, updatedAt = "2026-12-01T10:00:00Z") => ({ d, cv, att, updatedAt });
  const blank = { cv: "", att: "", org: "Kuusikko Data Oy" };
  it("ticks what the last sent application had", () => {
    const list = [sent("2026-12-01", "", "CV"), sent("2026-12-08", "Revontuli Insight", "CV, saatekirje")];
    expect(applyDefaults(blank, list)).toEqual({ letter: true, cv: true });
    expect(applyDefaults(blank, [...list, sent("2026-12-09", "", "CV")])).toEqual({ letter: false, cv: false });
    // the same day: the one saved last
    expect(applyDefaults(blank, [...list, sent("2026-12-08", "", "CV", "2026-12-08T12:00:00Z")])).toEqual({
      letter: false,
      cv: false,
    });
  });
  it("starts unticked with nothing sent, and keeps what the card has", () => {
    expect(applyDefaults(blank, [])).toEqual({ letter: false, cv: false });
    expect(applyDefaults({ cv: "CV_Data", att: "saatekirje" }, [])).toEqual({ letter: true, cv: true });
  });
  it("names the CV after the employer and puts the letter beside the CV", () => {
    expect(withTicks(blank, true, true)).toEqual({ att: "CV, saatekirje", cv: "Kuusikko Data Oy" });
    expect(withTicks(blank, false, false)).toEqual({ att: "", cv: "" });
    expect(withTicks({ ...blank, cv: "CV_Data", att: "CV, saatekirje, portfolio" }, false, true)).toEqual({
      att: "CV, portfolio",
      cv: "CV_Data",
    });
  });
});

describe("swapNames", () => {
  it("swaps employer and role, and a CV named after the employer follows", () => {
    expect(swapNames({ org: "Trainee", role: "Konepaja", cv: "Trainee " })).toEqual({
      org: "Konepaja",
      role: "Trainee",
      cv: "Konepaja",
    });
  });
  it("leaves another CV name and an empty one alone", () => {
    expect(swapNames({ org: "Trainee", role: "Konepaja", cv: "Data-CV" }).cv).toBe("Data-CV");
    expect(swapNames({ org: "Trainee", role: "", cv: "" })).toEqual({ org: "", role: "Trainee", cv: "" });
  });
});
