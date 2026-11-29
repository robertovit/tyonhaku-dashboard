import { describe, expect, it } from "vitest";
import { adKey, findSameAd, findSimilar, titleSimilarity } from "./dupes";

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

describe("the same job on another site (a suggestion)", () => {
  const today = "2026-11-28";
  const card = (
    o: Partial<{
      id: string;
      org: string;
      role: string;
      url: string;
      links: string[];
      end: string;
      status: string;
      d: string;
    }>,
  ) => ({
    id: "old",
    org: "Esimerkki Oy",
    role: "Data-analyytikko (määräaikainen)",
    url: "https://ura.esimerkki.fi/avoimet/data-analyytikko",
    links: [] as string[],
    end: "",
    status: "todo",
    d: "2026-11-20",
    ...o,
  });
  const draft = (o: Partial<{ org: string; role: string; url: string; end: string; d: string }> = {}) => ({
    org: "Esimerkki Group",
    role: "Data-analyytikko",
    url: "https://www.linkedin.com/jobs/view/4012345678",
    end: "",
    d: today,
    ...o,
  });

  it("suggests the employer's own ad for the LinkedIn one", () => {
    const s = findSimilar([card({})], draft(), today);
    expect(s).toMatchObject({ app: { id: "old" }, strength: "likely" });
    expect(s!.reason).toBe("Sama työnantaja ja sama tehtävänimike, eri sivusto");
  });
  it("is weak for two ads with the same title and different numbers on one site", () => {
    const old = card({
      role: "Asiakaspalvelija",
      url: "https://duunitori.fi/tyopaikat/tyo/asiakaspalvelija-1111111",
      end: "20.12.2026",
    });
    const s = findSimilar(
      [old],
      draft({
        role: "Asiakaspalvelija",
        url: "https://duunitori.fi/tyopaikat/tyo/asiakaspalvelija-2222222",
        end: "15.1.2027",
        org: "Esimerkki Oy",
      }),
      today,
    );
    expect(s).toMatchObject({ strength: "weak" });
    expect(s!.reason).toMatch(/eri ilmoitusnumero, eri määräaika/);
  });
  it("is weak for a job applied to long ago (re-posted)", () => {
    expect(findSimilar([card({ status: "no", d: "2026-05-01" })], draft(), today)).toMatchObject({ strength: "weak" });
  });
  it("needs the same employer and a close title", () => {
    expect(findSimilar([card({ org: "Muu Oy" })], draft(), today)).toBeNull();
    expect(findSimilar([card({ role: "Myyntipäällikkö" })], draft(), today)).toBeNull();
    expect(findSimilar([card({})], draft({ role: "" }), today)).toBeNull();
  });
  it("matches the same ad through a card's second link", () => {
    const old = card({ links: ["https://www.linkedin.com/jobs/view/4012345678"] });
    expect(findSameAd([old], "https://fi.linkedin.com/jobs/view/4012345678/?trk=x")!.app.id).toBe("old");
  });
  it("compares titles without notes like (m/f) or määräaikainen", () => {
    expect(titleSimilarity("Data-analyytikko (m/f)", "Data-analyytikko, määräaikainen")).toBe(1);
    expect(titleSimilarity("Junior Data Analyst", "Data Analyst")).toBeCloseTo(2 / 3);
  });
});
