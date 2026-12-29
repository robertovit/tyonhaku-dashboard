import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { PHONE } from "./useMedia";

/** The phone's menu bar covers this much of the bottom of the screen. */
const PHONE_BAR = 100;
/** Room enough for the box above its button. */
const ROOM = 320;

/** A small box opened from its own button, above it, or below when there is too little room (a short page): closes on a press outside or Escape, which gives focus back to the button. */
export function usePopup() {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<{ below: boolean; style: CSSProperties }>({ below: false, style: {} });
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  /** Closes with focus on the button, so a dialog opened next gives focus back to it. */
  const close = useCallback(() => {
    setOpen(false);
    btnRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [open, close]);
  const toggle = () => {
    const box = btnRef.current?.getBoundingClientRect();
    if (box && !open) {
      const above = box.top;
      const under = innerHeight - box.bottom - (matchMedia(PHONE).matches ? PHONE_BAR : 0);
      const below = above < ROOM && under > above;
      setPlace({ below, style: { maxHeight: Math.max(120, (below ? under : above) - 12) } });
    }
    setOpen(!open);
  };
  return { open, toggle, place, close, wrapRef, btnRef };
}
