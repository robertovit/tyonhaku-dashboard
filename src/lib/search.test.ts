import { describe, expect, it } from "vitest";
import { fold, logRows, matchesQuery } from "./search";

const a = (org: string, role: string, status = "wait", d = "2026-11-01") => ({ org, role, status, d });

describe("log search", () => {
  it("ignores case and accents", () => {
    expect(fold("Työnantaja ÄÖ")).toBe("tyonantaja ao");
    expect(matchesQuery(a("Pikselipaja Studios", "QA Trainee"), "pikseli")).toBe(true);
    expect(matchesQuery(a("Kuusikko Data Oy", "Junior Data Analyst"), "ANALYST")).toBe(true);
    expect(matchesQuery(a("Esimerkki Oy", "Työnohjaaja"), "tyonohj")).toBe(true);
  });
  it("needs every word, in the employer or the role", () => {
    expect(matchesQuery(a("Kuusikko Data Oy", "Junior Data Analyst"), "kuusikko junior")).toBe(true);
    expect(matchesQuery(a("Kuusikko Data Oy", "Junior Data Analyst"), "kuusikko senior")).toBe(false);
    expect(matchesQuery(a("X", "Y"), "   ")).toBe(true);
  });
  it("works together with the status filter, the latest first", () => {
    const apps = [
      a("Esimerkki Oy", "Analyytikko", "no", "2026-10-01"),
      a("Esimerkki Oy", "Kehittäjä", "wait", "2026-11-01"),
      a("Muu Oy", "Analyytikko", "wait", "2026-11-05"),
    ];
    expect(logRows(apps, "all", "esimerkki").map((x) => x.role)).toEqual(["Kehittäjä", "Analyytikko"]);
    expect(logRows(apps, "wait", "analyytikko").map((x) => x.org)).toEqual(["Muu Oy"]);
    expect(logRows(apps, "int", "esimerkki")).toEqual([]);
    expect(logRows(apps, "all", "").length).toBe(3);
  });
});
