// The lanterns' pixel art (lib/lanterns.ts): a 12-pixel-wide picture for Varusteet and a small one the avatar carries
// on a staff beside its head, above the shield, on the avatar's own pixel grid. Colors are fixed like the avatar's.
import type { LanternId } from "../lib/lanterns";
import { pixelRects, Sprite } from "./Pixels";
import { boxesOf } from "./Scene";

const OUTLINE = "#2e2420";
const FLAME = "#e08a2e";
const GLOW = "#f8dc6a";

interface Art {
  palette: string[];
  rows: string[];
  /** On the avatar: 3×7 pixels at its top left corner. */
  held: string[];
  staff: string;
  light: string;
  /** How far the light reaches (1–6): further with each lantern. */
  reach: number;
}

const ART: Record<LanternId, Art> = {
  // Tulitikku (1): a burning match; the staff is a long matchstick
  match: {
    palette: [OUTLINE, "#cf9b5c", FLAME, GLOW, "#c0453a", "#fff6c8"],
    rows: [
      ".....2......",
      "....22......",
      "....232.....",
      "...2332.....",
      "...23532....",
      "...23532....",
      "....242.....",
      "....040.....",
      "....010.....",
      "....010.....",
      "....010.....",
      "....000.....",
    ],
    held: [".2.", "232", ".3.", ".4.", ".1.", ".1.", ".1."],
    staff: "#cf9b5c",
    light: FLAME,
    reach: 1,
  },
  // Kynttilä (3): a candle on a brass holder
  candle: {
    palette: [OUTLINE, "#efe4c8", FLAME, GLOW, "#b8902a", "#cdbf9a"],
    rows: [
      ".....2......",
      "....232.....",
      "....232.....",
      ".....0......",
      "...01110....",
      "...01150....",
      "...01110....",
      "...01510....",
      "...01110.00.",
      ".000000000.0",
      ".0444444400.",
      "..0000000...",
    ],
    held: [".2.", ".3.", ".1.", ".1.", ".5.", "444", ".4."],
    staff: "#8e5a32",
    light: FLAME,
    reach: 2,
  },
  // Tulikärpäspurkki (7): a jar of fireflies
  fireflies: {
    palette: [OUTLINE, "#2f5b54", "#4f8a4f", "#e2ff7a", "#a9a498"],
    rows: [
      "...000000...",
      "...044440...",
      "..00000000..",
      ".0111111110.",
      ".0131111110.",
      ".0111113110.",
      ".0113111110.",
      ".0111111310.",
      ".0131111110.",
      ".0111311110.",
      ".0222222220.",
      "..00000000..",
    ],
    held: ["...", "444", "131", "113", "311", "222", ".4."],
    staff: "#8e5a32",
    light: "#c8f169",
    reach: 3,
  },
  // Myrskylyhty (15): a storm lantern
  storm: {
    palette: [OUTLINE, "#5a4a22", FLAME, GLOW, "#62a8a3"],
    rows: [
      "....0000....",
      "...0....0...",
      "..0.0000.0..",
      "..00444400..",
      "...044440...",
      "..00111100..",
      "..01123110..",
      "..01233210..",
      "..01122110..",
      "..00444400..",
      ".0444444440.",
      ".0000000000.",
    ],
    held: [".4.", "4.4", "444", "232", "333", "444", ".4."],
    staff: "#8e5a32",
    light: GLOW,
    reach: 4,
  },
  // Kuulyhty (30): a crescent moon
  moon: {
    palette: ["#59668f", "#f7f1cf", "#d6cc9a", "#27305a"],
    rows: [
      ".....0......",
      "....000.....",
      "..00111300..",
      ".0111333330.",
      ".0113333130.",
      "011133333330",
      "011233133330",
      ".0111333330.",
      ".0211133310.",
      "..02111110..",
      "...000000...",
      "............",
    ],
    held: [".0.", ".11", "11.", "11.", "21.", ".11", ".0."],
    staff: "#8d97b8",
    light: "#dfe6ff",
    reach: 5,
  },
  // Majakka (50): a lighthouse with its beams
  lighthouse: {
    palette: [OUTLINE, "#eef0e8", FLAME, GLOW, "#c8433a", "#fff6c8"],
    rows: [
      ".....00.....",
      "....0440....",
      "33.033330.33",
      "33.035530.33",
      "...000000...",
      "....0110....",
      "....0440....",
      "....0110....",
      "...044440...",
      "...011110...",
      "..04444440..",
      ".0000000000.",
    ],
    held: [".4.", "353", "444", "111", "444", "111", "444"],
    staff: "#8e8a80",
    light: GLOW,
    reach: 6,
  },
};

/** The staff and the light around the lantern, drawn behind the character; `bright` in front of a background. */
export function LanternBack({ id, bright = false }: { id: LanternId; bright?: boolean }) {
  const { light, reach, staff } = ART[id];
  const halo = [];
  // three stepped discs around the flame at (1, 2); they may reach outside the avatar's own box
  for (const [r, opacity] of [
    [reach * 0.8 + 3.4, 0.07],
    [reach * 0.6 + 2.4, 0.09],
    [reach * 0.3 + 1.7, 0.13],
  ])
    for (let y = -3; y <= 2 + r; y++) {
      const w = Math.round(Math.sqrt(Math.max(0, r ** 2 - (y - 2) ** 2)));
      if (w)
        halo.push(
          <rect
            key={`${r},${y}`}
            x={1 - w}
            y={y}
            width={2 * w + 1}
            height={1}
            fill={light}
            opacity={bright ? opacity * 2 : opacity}
          />,
        );
    }
  return (
    <>
      <g className="lantern-glow">{halo}</g>
      <rect x={1} y={7} width={1} height={9} fill={staff} />
    </>
  );
}

/** The pixels the lantern and its staff cover, for the edge drawn against a background. */
export const lanternBoxes = (id: LanternId) => [...boxesOf(ART[id].held, 0, 0), [1, 7, 1, 9] as const];

/** The lantern itself and its light on the character's hair and cheek. */
export function LanternPixels({ id }: { id: LanternId }) {
  const { palette, held, light } = ART[id];
  return (
    <>
      <rect x={3} y={2} width={1} height={4} fill={light} opacity={0.3} />
      <rect x={4} y={4} width={1} height={5} fill={light} opacity={0.3} />
      {pixelRects(held, palette)}
    </>
  );
}

/** The lantern's picture in Varusteet. */
export function LanternIcon({ id }: { id: LanternId }) {
  const { palette, rows } = ART[id];
  return <Sprite className="ms-sprite" rows={rows} palette={palette} />;
}
