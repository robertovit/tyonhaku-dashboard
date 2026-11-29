// The same job ad saved twice: a key for an ad's link, so a second card for it can be caught before it is saved.
import { dayDiff, deadlineIso } from "./dates";
import { fold } from "./search";
import { cleanUrl, squash } from "./share";

/** What identifies an ad: the service's own ad number where it has one, else the cleaned link. */
export interface AdKey {
  key: string;
  /** Why two links count as the same ad, for the panel ("Sama LinkedIn-ilmoitus (nro 123)"). */
  reason: string;
}

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
/** The last path segment of a general search or careers page: such a page is not one ad. */
const LIST_PAGE =
  /^(jobs|careers?|ura|urat|tyopaikat|avoimet-tyopaikat|rekrytointi|open-positions|positions|vacancies|search|haku)$/i;

const byId = (site: string, label: string, id: string): AdKey => ({
  key: `${site}:${id.toLowerCase()}`,
  reason: id.length <= 12 ? `Sama ${label}-ilmoitus (nro ${id})` : `Sama ${label}-ilmoitus`,
});

/**
 * The key of the ad behind a link, or null when the link is no single ad (a search page, a site's front page,
 * not a link). Tracking parameters never matter; parameters that name the ad do.
 */
export function adKey(raw: string): AdKey | null {
  let u: URL;
  try {
    u = new URL(cleanUrl(raw.trim()));
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const path = u.pathname.replace(/\/+$/, "");
  const q = u.searchParams;

  if (/(^|\.)linkedin\.com$/.test(host)) {
    const id = path.match(/\/jobs\/view\/(?:[^/]*-)?(\d+)$/)?.[1] ?? q.get("currentJobId");
    return id && /^\d+$/.test(id) ? byId("linkedin", "LinkedIn", id) : null;
  }
  if (host === "duunitori.fi") {
    const id = path.match(/^\/tyopaikat\/tyo\/.*?-?(\d{5,})$/)?.[1];
    return id ? byId("duunitori", "Duunitori", id) : null;
  }
  if (host.endsWith("oikotie.fi") && /tyopaik/.test(host + path)) {
    const id = path.match(/\/(\d{5,})$/)?.[1];
    return id ? byId("oikotie", "Oikotie", id) : null;
  }
  if (host.endsWith("tyomarkkinatori.fi")) {
    const id = path.match(UUID)?.[0];
    return id ? byId("tmt", "Työmarkkinatori", id) : null;
  }
  const gh = q.get("gh_jid") ?? (/greenhouse\.io$/.test(host) ? path.match(/\/jobs\/(\d+)$/)?.[1] : null);
  if (gh && /^\d+$/.test(gh)) return byId("greenhouse", "Greenhouse", gh);
  if (host === "jobs.lever.co") {
    const id = path.match(UUID)?.[0];
    return id ? byId("lever", "Lever", id) : null;
  }
  if (host.endsWith("myworkdayjobs.com")) {
    const id = path.match(/_([A-Za-z]*-?\d[\w-]*)$/)?.[1];
    if (id) return { key: `${host}:${id.toLowerCase()}`, reason: `Sama ilmoitus (${id})` };
  }
  // Teamtailor and many careers sites: /jobs/1234567-rooli
  const jobs = path.match(/\/jobs\/(\d{4,})(?:-[^/]*)?$/)?.[1];
  if (jobs) return { key: `${host}:jobs:${jobs}`, reason: `Sama ilmoitus osoitteessa ${host} (nro ${jobs})` };

  const segments = path.split("/").filter(Boolean);
  if (!segments.length || (segments.length <= 2 && LIST_PAGE.test(segments.at(-1)!))) return null;
  const params = [...q.entries()].sort(([a], [b]) => a.localeCompare(b));
  const query = params.length ? `?${new URLSearchParams(params).toString()}` : "";
  return { key: `${host}${path}${query}`, reason: "Sama ilmoituslinkki" };
}

/** A stored card whose link is the same ad as `url`. */
export interface SameAd<T> {
  app: T;
  reason: string;
}
/**
 * The stored card (saved place or sent application, any status) with the same ad as `url`; a saved place first,
 * then the latest. Null when the link names no single ad.
 */
export function findSameAd<T extends { id: string; url: string; links?: string[]; status: string; d: string }>(
  apps: T[],
  url: string,
  exceptId = "",
): SameAd<T> | null {
  const k = adKey(url);
  if (!k) return null;
  const hits = apps.filter((a) => a.id !== exceptId && linksOf(a).some((u) => adKey(u)?.key === k.key));
  hits.sort((x, y) => Number(y.status === "todo") - Number(x.status === "todo") || y.d.localeCompare(x.d));
  return hits.length ? { app: hits[0], reason: k.reason } : null;
}

/** The card's links: the main one and the ones added for the same ad. */
const linksOf = (a: { url: string; links?: string[] }) => [a.url, ...(a.links ?? [])].filter(Boolean);

/** The site a link is on, for "eri sivusto": the host without www (fi.linkedin.com = linkedin.com). */
export function siteOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^(www|fi|en)\./, "");
  } catch {
    return "";
  }
}

/** Notes in a title that do not tell two jobs apart: "(m/f)", "määräaikainen", parentheses. */
const TITLE_NOISE =
  /\b(m\/[fnw]|[fnw]\/m|h\/m|määräaikainen|maaraaikainen|vakituinen|osa-aikainen|kokoaikainen|full[- ]time|part[- ]time|temporary|fixed[- ]term)\b/g;
const titleWords = (role: string) =>
  new Set(
    fold(role)
      .replace(TITLE_NOISE, " ")
      .replace(/\(.*?\)/g, " ")
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1),
  );
/** How alike two job titles are: shared words / all words (Jaccard). */
export function titleSimilarity(a: string, b: string): number {
  const x = titleWords(a);
  const y = titleWords(b);
  if (!x.size || !y.size) return 0;
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / (x.size + y.size - shared);
}
/** The same employer: equal names without the company form, or one contains the other ("Esimerkki Group"). */
export function sameOrg(a: string, b: string): boolean {
  const x = squash(a);
  const y = squash(b);
  if (!x || !y) return false;
  return x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x)));
}

export interface Similar<T> {
  app: T;
  /** "likely": probably the same job on another site; "weak": the same title, but signs of a separate job. */
  strength: "likely" | "weak";
  reason: string;
}
type Card = {
  id: string;
  org: string;
  role: string;
  url: string;
  links?: string[];
  end: string;
  status: string;
  d: string;
};

/**
 * A stored card that may be the same job as the new one, by employer and title (no exact link match): a
 * suggestion, never a block. The same site with another ad number, another deadline or an application sent over 90
 * days ago point to a separate (or re-posted) job and make it "weak".
 */
export function findSimilar<T extends Card>(
  apps: T[],
  draft: { org: string; role: string; url: string; end: string; d: string },
  today: string,
): Similar<T> | null {
  if (!draft.org.trim() || !draft.role.trim()) return null;
  const newKey = adKey(draft.url);
  const newSite = siteOf(draft.url);
  const newEnd = deadlineIso(draft);
  const found: (Similar<T> & { score: number })[] = [];
  for (const a of apps) {
    if (!sameOrg(a.org, draft.org)) continue;
    const sim = titleSimilarity(a.role, draft.role);
    if (sim < 0.6) continue;
    const otherAd = linksOf(a).some((u) => {
      const k = adKey(u);
      return !!newKey && !!k && siteOf(u) === newSite && k.key !== newKey.key;
    });
    const end = deadlineIso(a);
    const otherEnd = !!end && !!newEnd && end !== newEnd;
    const sentLongAgo = a.status !== "todo" && dayDiff(a.d, today) > 90;
    const weak = otherAd || otherEnd || sentLongAgo;
    const apart = [
      otherAd && "eri ilmoitusnumero",
      otherEnd && "eri määräaika",
      sentLongAgo && "aiempi haku yli 3 kk sitten",
    ]
      .filter(Boolean)
      .join(", ");
    const sites = linksOf(a).map(siteOf);
    const reason = weak
      ? `Samalta työnantajalta on jo samanniminen paikka. Luultavasti eri ilmoitus (${apart})`
      : `Sama työnantaja ja ${sim === 1 ? "sama" : "lähes sama"} tehtävänimike` +
        (newSite && sites.length && !sites.includes(newSite) ? ", eri sivusto" : "") +
        (end && end === newEnd ? ", sama määräaika" : "");
    const recent = Math.abs(dayDiff(a.d, draft.d)) <= 60 ? 1 : 0;
    found.push({ app: a, strength: weak ? "weak" : "likely", reason, score: (weak ? 0 : 10) + sim + recent });
  }
  found.sort((x, y) => y.score - x.score || y.app.d.localeCompare(x.app.d));
  if (!found.length) return null;
  const { app, strength, reason } = found[0];
  return { app, strength, reason };
}
