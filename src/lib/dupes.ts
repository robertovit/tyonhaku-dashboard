// The same job ad saved twice: a key for an ad's link, so a second card for it can be caught before it is saved.
import { cleanUrl } from "./share";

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
export function findSameAd<T extends { id: string; url: string; status: string; d: string }>(
  apps: T[],
  url: string,
  exceptId = "",
): SameAd<T> | null {
  const k = adKey(url);
  if (!k) return null;
  const hits = apps.filter((a) => a.id !== exceptId && a.url && adKey(a.url)?.key === k.key);
  hits.sort((x, y) => Number(y.status === "todo") - Number(x.status === "todo") || y.d.localeCompare(x.d));
  return hits.length ? { app: hits[0], reason: k.reason } : null;
}
