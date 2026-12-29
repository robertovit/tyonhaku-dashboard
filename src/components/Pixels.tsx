// Small pixel art drawn from rows of palette digits ("." is empty), at one SVG unit per pixel.
// Fixed palettes (shields, post items) look the same in both themes; the menu icons use currentColor.

export function pixelRects(rows: readonly string[], palette: readonly string[], x = 0, y = 0) {
  return rows.flatMap((row, j) =>
    [...row].map((c, i) =>
      c === "." ? null : <rect key={`${i},${j}`} x={x + i} y={y + j} width={1} height={1} fill={palette[+c]} />,
    ),
  );
}

export function Sprite({
  rows,
  palette,
  className,
}: {
  rows: readonly string[];
  palette: readonly string[];
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${rows[0].length} ${rows.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {pixelRects(rows, palette)}
    </svg>
  );
}

// Menu and list icons, 9×9, one color.
const ICONS = {
  calendar: [
    ".0.....0.",
    "000000000",
    "000000000",
    "0.......0",
    "0.0.0.0.0",
    "0.......0",
    "0.0.0.0.0",
    "0.......0",
    "000000000",
  ],
  shield: [
    "000000000",
    "000000000",
    "00.....00",
    "00.....00",
    "00.....00",
    ".00...00.",
    ".00...00.",
    "..00.00..",
    "...000...",
  ],
  list: [
    ".........",
    "00.000000",
    ".........",
    ".........",
    "00.000000",
    ".........",
    ".........",
    "00.000000",
    ".........",
  ],
  bars: [
    "......00.",
    "......00.",
    "...00.00.",
    "...00.00.",
    "00.00.00.",
    "00.00.00.",
    "00.00.00.",
    "00.00.00.",
    "000000000",
  ],
  clock: [
    "..00000..",
    ".0.....0.",
    "0...0...0",
    "0...0...0",
    "0...000.0",
    "0.......0",
    "0.......0",
    ".0.....0.",
    "..00000..",
  ],
  mail: ["000000000", "00.....00", "0.0...0.0", "0..0.0..0", "0...0...0", "0.......0", "000000000"],
  lock: ["..000..", ".0...0.", ".0...0.", "0000000", "000.000", "000.000", "0000000"],
  check: ["......0", ".....00", "0...00.", "00.00..", ".000...", "..0...."],
  pencil: [".....00", "....000", "...000.", "..000..", ".000...", "0.0....", "00....."],
  trash: [
    "...000...",
    "000000000",
    ".........",
    ".0000000.",
    ".0.0.0.0.",
    ".0.0.0.0.",
    ".0.0.0.0.",
    ".0.0.0.0.",
    ".0000000.",
  ],
  gear: [
    "....000....",
    ".00.000.00.",
    ".000000000.",
    "..000.000..",
    "0000...0000",
    "000.....000",
    "0000...0000",
    "..000.000..",
    ".000000000.",
    ".00.000.00.",
    "....000....",
  ],
  download: [
    "....0....",
    "....0....",
    "..0.0.0..",
    "...000...",
    "....0....",
    ".........",
    "0.......0",
    "0.......0",
    "000000000",
  ],
  upload: [
    "....0....",
    "...000...",
    "..0.0.0..",
    "....0....",
    "....0....",
    ".........",
    "0.......0",
    "0.......0",
    "000000000",
  ],
  exit: [
    "00000....",
    "0........",
    "0.....0..",
    "0......0.",
    "0..000000",
    "0......0.",
    "0.....0..",
    "0........",
    "00000....",
  ],
  // day box glyphs (Tallennetut paikat): drawn at 2 px a pixel beside the pixel-font numbers
  bang: ["00", "00", "00", "00", "..", "00", "00"],
  infinity: [".00...00.", "0..0.0..0", "0...0...0", "0..0.0..0", ".00...00."],
  cross: ["00...00", "000.000", ".00000.", "..000..", ".00000.", "000.000", "00...00"],
  plus: ["...0...", "...0...", "...0...", "0000000", "...0...", "...0...", "...0..."],
  // application statuses beside mail and cross (Hakuloki): an interview, an offer
  speech: ["000000000", "0.......0", "0.0.0.0.0", "0.......0", "000000000", "..00.....", "..0......"],
  star: [
    "....0....",
    "....0....",
    "...000...",
    "000000000",
    ".0000000.",
    "..00000..",
    "..00000..",
    ".00...00.",
    ".0.....0.",
  ],
  search: [
    "..000....",
    ".0...0...",
    "0.....0..",
    "0.....0..",
    "0.....0..",
    ".0...0...",
    "..000.0..",
    ".......0.",
    "........0",
  ],
  // arrowheads: only on controls that open content below them
  right: ["0....", "00...", ".00..", "..00.", "...00", "..00.", ".00..", "00...", "0...."],
  down: ["0.......0", "00.....00", ".00...00.", "..00.00..", "...000...", "....0...."],
} as const;
export type IconName = keyof typeof ICONS;

export function PixelIcon({ name }: { name: IconName }) {
  return <Sprite className={`pxicon pxicon-${name}`} rows={ICONS[name]} palette={["currentColor"]} />;
}

// 3×5 digits, like the version number in the corner of a game's title screen.
const TINY: Record<string, string[]> = {
  "0": ["000", "0.0", "0.0", "0.0", "000"],
  "1": [".0.", "00.", ".0.", ".0.", "000"],
  "2": ["000", "..0", "000", "0..", "000"],
  "3": ["000", "..0", ".00", "..0", "000"],
  "4": ["0.0", "0.0", "000", "..0", "..0"],
  "5": ["000", "0..", "000", "..0", "000"],
  "6": ["000", "0..", "000", "0.0", "000"],
  "7": ["000", "..0", "..0", ".0.", ".0."],
  "8": ["000", "0.0", "000", "0.0", "000"],
  "9": ["000", "0.0", "000", "..0", "000"],
  v: ["...", "...", "0.0", "0.0", ".0."],
  ".": [".", ".", ".", ".", "0"],
  " ": ["...", "...", "...", "...", "..."],
};
const STAMP_PX = 2;

/** The build time ("29.12. klo 07.50") as "v. 29.12. 07.50" in 3×5 pixel digits, two screen pixels each. */
export function BuildStamp({ at, commit }: { at: string; commit: string }) {
  const text = [...`v. ${at.replace(" klo", "")}`];
  const rows = [0, 1, 2, 3, 4].map((y) => text.map((c) => (TINY[c] ?? TINY[" "])[y]).join("."));
  return (
    <span
      className="stamp"
      role="img"
      aria-label={`Päivitetty ${at}`}
      title={`Päivitetty ${at}, versio ${commit}`}
      style={{ width: rows[0].length * STAMP_PX }}
    >
      <Sprite rows={rows} palette={["currentColor"]} />
    </span>
  );
}
