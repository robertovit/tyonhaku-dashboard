import { useCallback, useEffect, useState } from "react";
import { celebrationWatch, type Celebration, type GameState } from "../lib/game";

/**
 * Celebrates saves the viewer made (see celebrationWatch): call arm() right before a save and done() when it
 * settles. Every accepted labelled save gets one message.
 */
export function useCelebration(game: GameState | null, pending: boolean) {
  const [watch] = useState(() => celebrationWatch());
  const [current, setCurrent] = useState<(Celebration & { key: number }) | null>(null);
  const show = useCallback((c: Celebration | null) => {
    if (c) setCurrent({ ...c, key: Date.now() });
  }, []);

  useEffect(() => {
    if (game) show(watch.see(game, pending));
  }, [watch, game, pending, show]);

  const done = useCallback((ok: boolean) => show(watch.done(ok)), [watch, show]);
  return { arm: watch.arm, done, celebration: current };
}
