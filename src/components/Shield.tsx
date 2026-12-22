import type { ShieldId } from "../lib/shields";
import { pixelRects } from "./Pixels";
import { boxesOf } from "./Scene";

// 7×9 pixel shields drawn at the avatar's own pixel size, so the one worn sits on the character's pixel grid.
// Colors are fixed like the avatar's. Digits index the palette, "." is empty.
const SPRITES: Record<ShieldId, { palette: string[]; rows: string[] }> = {
  // Worn grey iron: chipped top corner, a dent in the right edge, a crack and rust, a crooked point.
  dented: {
    palette: ["#5e4136", "#8e8a80", "#bdb7a9", "#a0603f", "#2e2420"],
    rows: ["00000..", "022140.", "0214110", "021410.", "0114310", ".01340.", ".0130..", "..00...", "..0...."],
  },
  // Round wooden shield with a blue-grey patch stitched on.
  patched: {
    palette: ["#4a3318", "#9b6b38", "#cf9b5c", "#6b4723", "#6f9aa3", "#e9e3c9"],
    rows: ["..000..", ".02320.", "0223120", "0444520", "0444320", "0444510", ".02310.", "..010..", "...0..."],
  },
  // Crenellated top, gold rim and boss on teal steel.
  reinforced: {
    palette: ["#1b2b2d", "#3e7377", "#62a8a3", "#d8b655", "#f6dd95", "#9fd3c9"],
    rows: ["3.333.3", "3333333", "3122213", "3125213", "3224223", ".31213.", ".31213.", "..333..", "...3..."],
  },
  // Polished oval mirror in a silver frame, a bright glint across the glass.
  mirror: {
    palette: ["#39424d", "#aeb9c4", "#7fb2d0", "#b9dff0", "#ffffff"],
    rows: ["..000..", ".01110.", "0123310", "0133420", "0134320", "0143220", "0123210", ".01110.", "..000.."],
  },
  // Dark green wood with a light spruce on it.
  spruce: {
    palette: ["#8a5a32", "#2f5a3a", "#c8f169", "#8a5a32", "#4f8a4f"],
    rows: ["0000000", "0442440", "0412140", "0122210", "0112110", "0222220", ".01310.", "..030..", "...0..."],
  },
  // Overlapping red dragon scales with a horned top.
  scale: {
    palette: ["#5c1d24", "#8f2f35", "#d1574a", "#f0a35e"],
    rows: ["3.....3", "0300030", "0212120", "0121210", "0212120", "0121210", ".02120.", "..010..", "...0..."],
  },
  // Night sky with green and violet northern lights and a star.
  aurora: {
    palette: ["#7d8fc9", "#1a2148", "#5fe0a0", "#a77be0", "#ffffff"],
    rows: [".00000.", "0111410", "0211120", "0321230", "0132310", "0113110", ".04110.", "..010..", "...0..."],
  },
  // Winged gold with a red gem in the middle.
  golden: {
    palette: ["#7a5312", "#d9a526", "#f8dc6a", "#d6364a", "#fff6c8"],
    rows: ["0..0..0", "2002002", "0241120", "0213120", "0233310", "0113110", ".02110.", "..010..", "...0..."],
  },
};

/** The pixels the worn shield covers, for the edge drawn against a background. */
export const shieldBoxes = (id: ShieldId, x: number, y: number) => boxesOf(SPRITES[id].rows, x, y);

export function ShieldPixels({ id, x = 0, y = 0 }: { id: ShieldId; x?: number; y?: number }) {
  const { palette, rows } = SPRITES[id];
  return pixelRects(rows, palette, x, y);
}

export function ShieldIcon({ id }: { id: ShieldId }) {
  return (
    <svg viewBox="0 0 7 9" shapeRendering="crispEdges" aria-hidden="true">
      <ShieldPixels id={id} />
    </svg>
  );
}
