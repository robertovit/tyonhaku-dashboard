import { useEffect, useState } from "react";
import { lanternNews, type Lantern } from "../lib/lanterns";

const KEY = `tyonhaku:lanterns-seen:${import.meta.env.MODE}`;

/**
 * Calls `show` once for a lantern opened since this browser last looked. `ready` is false while the data is not
 * confirmed, or while a dialog or another message is up; the news then waits. Returns the lantern just announced.
 */
export function useLanternNews(quiet: number, ready: boolean, show: (l: Lantern) => void): Lantern | undefined {
  const [fresh, setFresh] = useState<Lantern>();
  useEffect(() => {
    if (!ready) return;
    try {
      const raw = localStorage.getItem(KEY);
      const { seen, lantern } = lanternNews(raw === null ? null : Number(raw) || 0, quiet);
      if (String(seen) !== raw) localStorage.setItem(KEY, String(seen));
      if (!lantern) return;
      setFresh(lantern);
      show(lantern);
    } catch {
      /* blocked storage: what was seen is not known, so nothing is announced */
    }
  }, [quiet, ready, show]);
  return fresh;
}
