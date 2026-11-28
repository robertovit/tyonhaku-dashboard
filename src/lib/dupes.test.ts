import { describe, expect, it } from "vitest";
import { adKey, findSameAd } from "./dupes";

const key = (u: string) => adKey(u)?.key ?? null;

describe("ad key", () => {
  it("ignores tracking parameters but keeps the ones that name the ad", () => {
    const a = "https://duunitori.fi/tyopaikat/tyo/analyytikko-esimerkki-oy-1234567?utm_source=x";
    const b = "https://www.duunitori.fi/tyopaikat/tyo/analyytikko-esimerkki-oy-1234567/?utm_campaign=y#hae";
    expect(key(a)).toBe("duunitori:1234567");
    expect(key(b)).toBe(key(a));
    expect(adKey(a)!.reason).toBe("Sama Duunitori-ilmoitus (nro 1234567)");
    expect(key("https://ura.example.fi/paikka?id=7&utm_medium=email")).toBe(key("https://ura.example.fi/paikka?id=7"));
    expect(key("https://ura.example.fi/paikka?id=7")).not.toBe(key("https://ura.example.fi/paikka?id=8"));
  });
  it("uses the service's ad number where there is one", () => {
    const li = "linkedin:4012345678";
    expect(key("https://www.linkedin.com/jobs/view/4012345678/?trk=abc&refId=1&trackingId=x")).toBe(li);
    expect(key("https://fi.linkedin.com/jobs/view/data-analyytikko-at-esimerkki-4012345678")).toBe(li);
    expect(key("https://www.linkedin.com/jobs/collections/recommended/?currentJobId=4012345678")).toBe(li);
    // the slug of an edited ad changes, the number does not
    expect(key("https://duunitori.fi/tyopaikat/tyo/uusi-otsikko-1234567")).toBe("duunitori:1234567");
    expect(key("https://tyopaikat.oikotie.fi/tyopaikka/analyytikko-helsinki/1876543")).toBe("oikotie:1876543");
    expect(
      key("https://tyomarkkinatori.fi/henkiloasiakkaat/avoimet-tyopaikat/0f8b3c2e-1d2a-4b5c-9d8e-7f6a5b4c3d2e/x"),
    ).toBe("tmt:0f8b3c2e-1d2a-4b5c-9d8e-7f6a5b4c3d2e");
    expect(key("https://boards.greenhouse.io/esimerkki/jobs/5551234")).toBe("greenhouse:5551234");
    expect(key("https://ura.esimerkki.fi/avoimet?gh_jid=5551234")).toBe("greenhouse:5551234");
    expect(key("https://jobs.lever.co/esimerkki/0f8b3c2e-1d2a-4b5c-9d8e-7f6a5b4c3d2e/apply")).toBe(
      "lever:0f8b3c2e-1d2a-4b5c-9d8e-7f6a5b4c3d2e",
    );
    expect(
      key("https://esimerkki.wd3.myworkdayjobs.com/fi-FI/Ura/job/Helsinki/Analyytikko_R-10442?source=LinkedIn"),
    ).toBe("esimerkki.wd3.myworkdayjobs.com:r-10442");
    expect(key("https://esimerkki.teamtailor.com/jobs/6123456-data-analyytikko")).toBe(
      key("https://esimerkki.teamtailor.com/jobs/6123456-data-analyst"),
    );
  });
  it("tells a search or careers page from a single ad", () => {
    expect(key("https://www.linkedin.com/jobs/search/?keywords=analyytikko")).toBeNull();
    expect(key("https://duunitori.fi/tyopaikat?haku=analyytikko")).toBeNull();
    expect(key("https://esimerkki.fi/")).toBeNull();
    expect(key("https://esimerkki.fi/ura")).toBeNull();
    expect(key("https://esimerkki.fi/en/careers/")).toBeNull();
    expect(key("ei linkki")).toBeNull();
    expect(key("")).toBeNull();
  });
});

describe("finding the earlier card", () => {
  const card = (id: string, url: string, status: string, d: string) => ({ id, url, status, d });
  it("finds a saved place or a sent application with the same ad, a saved place first", () => {
    const apps = [
      card("old", "https://duunitori.fi/tyopaikat/tyo/a-1234567?utm_source=x", "no", "2026-05-01"),
      card("todo", "https://duunitori.fi/tyopaikat/tyo/a-1234567", "todo", "2026-11-03"),
      card("other", "https://duunitori.fi/tyopaikat/tyo/a-7654321", "todo", "2026-11-04"),
    ];
    expect(findSameAd(apps, "https://duunitori.fi/tyopaikat/tyo/a-1234567?utm_campaign=y")).toMatchObject({
      app: { id: "todo" },
      reason: "Sama Duunitori-ilmoitus (nro 1234567)",
    });
    expect(findSameAd(apps.slice(0, 1), "https://duunitori.fi/tyopaikat/tyo/a-1234567")!.app.id).toBe("old");
    expect(findSameAd(apps, "https://duunitori.fi/tyopaikat/tyo/a-1234567", "todo")!.app.id).toBe("old");
  });
  it("does not match two ads with the same title but different numbers", () => {
    const apps = [
      card("a", "https://duunitori.fi/tyopaikat/tyo/asiakaspalvelija-esimerkki-oy-1111111", "todo", "2026-11-01"),
    ];
    expect(findSameAd(apps, "https://duunitori.fi/tyopaikat/tyo/asiakaspalvelija-esimerkki-oy-2222222")).toBeNull();
  });
  it("never matches through a search page", () => {
    const apps = [card("a", "https://esimerkki.fi/ura", "todo", "2026-11-01")];
    expect(findSameAd(apps, "https://esimerkki.fi/ura")).toBeNull();
  });
});
