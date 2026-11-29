// Text search in Hakuloki: employer and role, case and accents ignored ("tyo" finds "Työ").

/** Lowercase without accents. */
export const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Every word of the query appears in the employer or the role. An empty query matches everything. */
export function matchesQuery(a: { org: string; role: string }, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = fold(`${a.org} ${a.role}`);
  return words.every((w) => text.includes(w));
}

/** The log's rows: the search, then the status filter, the latest first. */
export function logRows<T extends { org: string; role: string; status: string; d: string }>(
  apps: T[],
  filter: string,
  query: string,
): T[] {
  return apps
    .filter((a) => matchesQuery(a, query) && (filter === "all" || a.status === filter))
    .sort((a, b) => b.d.localeCompare(a.d));
}
