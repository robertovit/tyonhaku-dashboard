// The backgrounds' pixel art (lib/scenes.ts): a wide banner behind the whole profile part of the Tänään card. It is
// WIDTH×HEIGHT pixels, each about half of the avatar's, so the character stands out in front of a finer picture. The
// banner shows it from its bottom left corner at a fixed scale: a phone sees about the first 110–130 columns and the
// lowest 45 rows, a wide screen most of it. So each scene has its main sight (FOCUS) to the right of the name, where a
// phone shows it too, and more to see further right. Kept dark, since the text is on top of it. The floor starts at
// row FLOOR, where the character stands. Colors are fixed like the avatar's.
import type { SceneId } from "../lib/scenes";

type R = [x: number, y: number, w: number, h: number, fill: string, opacity?: number];
const WIDTH = 340;
const HEIGHT = 60;
const FLOOR = 50;
/** CSS pixels per scene pixel. */
const SCALE = 3;
/** The part shown as the small picture in Varusteet. */
const FOCUS = "76 14 49 42";

/** A fixed sequence of "random" numbers, so a scene looks the same every time. */
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const disc = (cx: number, cy: number, r: number, fill: string, opacity?: number): R[] =>
  Array.from({ length: 2 * r + 1 }, (_, i) => {
    const w = Math.round(Math.sqrt((r + 0.3) ** 2 - (i - r) ** 2));
    return [cx - w, cy - r + i, 2 * w + 1, 1, fill, opacity];
  });
const stars = (seed: number, n: number, bottom: number): R[] => {
  const r = random(seed);
  return Array.from({ length: n }, () => [
    Math.floor(r() * WIDTH),
    Math.floor(r() * bottom),
    1,
    1,
    "#e8eeff",
    0.35 + r() * 0.5,
  ]);
};
/** A spruce with its top at (x, y), down to the row `base`. */
const spruce = (x: number, y: number, base: number, fill: string, snow?: string): R[] =>
  Array.from({ length: base - y }, (_, i) => {
    const w = Math.floor((i % 5) / 1.6) + Math.floor(i / 5);
    return [x - w, y + i, 2 * w + 1, 1, snow && i % 5 === 0 ? snow : fill];
  });

// Kellarikomero: a stone wall, barred windows with moonlight, bulbs, shelves of jam, barrels and a crate
const cellar = (): R[] => {
  const b: R[] = [[0, 0, WIDTH, HEIGHT, "#37332f"]];
  const r = random(7);
  for (let j = 0; j < 13; j++) {
    b.push([0, j * 4 + 1, WIDTH, 1, "#2c2927"]);
    for (let x = (j % 2) * 5 - 1; x < WIDTH; x += 10) {
      b.push([x, j * 4 - 2, 1, 3, "#2c2927"]);
      if (r() < 0.35) b.push([x + 1, j * 4 - 2, 9, 3, r() < 0.5 ? "#403b36" : "#312e2b"]);
    }
  }
  const shelf = (x: number, y: number, jars: string[]) => {
    const w = jars.length * 5 + 2;
    b.push([x, y, w, 1, "#7d5a38"], [x, y + 1, w, 1, "#4a3422"]);
    b.push([x + 2, y + 2, 1, 3, "#4a3422"], [x + w - 3, y + 2, 1, 3, "#4a3422"]);
    jars.forEach((c, i) => {
      const jx = x + 2 + i * 5;
      b.push([jx, y - 5, 3, 5, c], [jx, y - 6, 3, 1, "#b5ac98"], [jx, y - 4, 1, 3, "#ffffff", 0.22]);
    });
  };
  for (const x of [88, 246]) {
    b.push([x, 17, 18, 14, "#221f1d"], [x + 1, 18, 16, 12, "#2c4770"], ...disc(x + 11, 22, 2, "#dfe6ff"));
    b.push([x + 5, 18, 1, 12, "#221f1d"], [x + 12, 18, 1, 12, "#221f1d"], [x + 1, 24, 16, 1, "#221f1d"]);
    b.push([x - 1, 31, 20, 1, "#5b544d"]);
    for (let i = 0; i < 18; i++) b.push([x - 1 - (i >> 1), 32 + i, 16, 1, "#8fa8d0", 0.1 - i * 0.004]);
  }
  for (const x of [118, 214]) {
    b.push(
      [x, 0, 1, 18, "#1d1b1a"],
      [x - 1, 18, 3, 1, "#8e8a80"],
      [x - 1, 19, 3, 3, "#f8dc6a"],
      [x, 22, 1, 1, "#f8dc6a"],
    );
    b.push(...disc(x, 20, 6, "#f8dc6a", 0.1), ...disc(x, 20, 12, "#f8dc6a", 0.06));
  }
  shelf(132, 24, ["#8a3a34", "#a5732f", "#66743a", "#8a3a34", "#734060"]);
  shelf(132, 38, ["#a5732f", "#734060", "#8a3a34", "#66743a"]);
  shelf(282, 26, ["#66743a", "#8a3a34", "#a5732f", "#734060"]);
  shelf(4, 22, ["#8a3a34", "#a5732f", "#66743a"]);
  b.push([0, FLOOR, WIDTH, 10, "#4d4136"], [0, FLOOR, WIDTH, 1, "#262220"]);
  for (let x = 12; x < WIDTH; x += 37) b.push([x, 53 + (x % 4), 14, 1, "#40362d"]);
  for (const x of [176, 194]) {
    b.push([x, 38, 14, 15, "#6b4a2c"], [x + 1, 37, 12, 1, "#7d5a38"], [x + 1, 53, 12, 1, "#3a291b"]);
    b.push(
      [x, 41, 14, 1, "#8e8a80"],
      [x, 49, 14, 1, "#8e8a80"],
      [x + 4, 38, 1, 15, "#57391f"],
      [x + 9, 38, 1, 15, "#57391f"],
    );
  }
  b.push([286, 41, 18, 12, "#7d5a38"], [287, 42, 16, 10, "#5b4027"], [286, 46, 18, 1, "#7d5a38"]);
  return b;
};
// Kirjasto: tall shelves, arched windows with a lamp below them, and a long rug
const library = (): R[] => {
  const b: R[] = [[0, 0, WIDTH, HEIGHT, "#231712"]];
  const r = random(21);
  const covers = ["#6a332c", "#30505a", "#7a5d2d", "#3d5437", "#52395a", "#857857"];
  for (let y = 1; y < FLOOR; y += 12) {
    for (let x = 0; x < WIDTH;) {
      const [w, h, c] = [2 + Math.floor(r() * 2), 7 + Math.floor(r() * 3), covers[Math.floor(r() * 6)]];
      if (r() < 0.88) b.push([x, y + 11 - h, w - (r() < 0.3 ? 1 : 0), h, c], [x, y + 13 - h, 1, 1, "#d8c998", 0.5]);
      x += w;
    }
    b.push([0, y + 11, WIDTH, 1, "#5d3d26"]);
  }
  for (let x = -6; x < WIDTH; x += 42) b.push([x, 0, 2, FLOOR, "#5d3d26"], [x + 2, 0, 1, FLOOR, "#3a2518"]);
  for (const x of [82, 208, 292]) {
    b.push([x - 4, 0, 36, FLOOR, "#26342f"], [x - 4, 0, 1, FLOOR, "#5d3d26"], [x + 31, 0, 1, FLOOR, "#5d3d26"]);
    // the arched window: a night sky behind a cross of bars
    const arch = (left: number, top: number, wide: number, high: number, fill: string) => {
      for (let i = 0; i < high; i++) {
        const cut = [5, 3, 2, 1, 1][i] ?? 0;
        b.push([left + cut, top + i, wide - 2 * cut, 1, fill]);
      }
    };
    arch(x + 2, 11, 24, 26, "#6d472c");
    arch(x + 3, 12, 22, 25, "#22355c");
    b.push(
      [x + 2, 37, 24, 1, "#6d472c"],
      ...disc(x + 19, 21, 3, "#e8e4cf"),
      [x + 6, 20, 1, 1, "#dfe6ff"],
      [x + 9, 27, 1, 1, "#dfe6ff"],
    );
    b.push([x + 13, 12, 1, 25, "#6d472c"], [x + 3, 25, 22, 1, "#6d472c"]);
    // a desk with a green-shaded lamp and an open book
    b.push([x - 1, 44, 30, 2, "#7d5232"], [x + 1, 46, 2, 5, "#5d3d26"], [x + 25, 46, 2, 5, "#5d3d26"]);
    b.push(
      [x + 4, 39, 6, 2, "#4f8a4f"],
      [x + 5, 41, 4, 1, "#f8dc6a"],
      [x + 6, 42, 1, 2, "#b8902a"],
      [x + 14, 43, 7, 1, "#d8d0b8"],
    );
    b.push(...disc(x + 7, 42, 7, "#f8dc6a", 0.12));
  }
  b.push([0, FLOOR, WIDTH, 10, "#44301f"], [0, FLOOR, WIDTH, 1, "#1d120c"], [0, 53, WIDTH, 5, "#5d2a2e"]);
  b.push([0, 53, WIDTH, 1, "#8a6a30"], [0, 57, WIDTH, 1, "#8a6a30"]);
  return b;
};
// Yöjuna: wide windows on a moonlit forest, curtains and the berths below
const train = (): R[] => {
  const b: R[] = [[0, 0, WIDTH, HEIGHT, "#1b2947"], [0, 24, WIDTH, 18, "#243556"], ...stars(5, 90, 28)];
  b.push(
    ...disc(98, 21, 5, "#f0ead0"),
    ...disc(98, 21, 9, "#f0ead0", 0.1),
    [95, 19, 2, 1, "#cfc7a4"],
    [99, 23, 2, 2, "#cfc7a4"],
  );
  const r = random(3);
  for (let x = 0; x < WIDTH; x++)
    b.push([x, 33 - Math.round(3 * Math.sin(x / 19) + 2 * Math.sin(x / 7)), 1, 12, "#1a2a3c"]);
  for (let x = 2; x < WIDTH; x += 5 + Math.floor(r() * 5))
    b.push(...spruce(x, 26 + Math.floor(r() * 9), 42, "#0f1c1d"));
  b.push(
    [238, 34, 9, 6, "#1b1412"],
    [237, 33, 11, 1, "#2c211d"],
    [240, 36, 2, 2, "#f8dc6a"],
    [244, 36, 2, 2, "#f8dc6a"],
  );
  b.push([0, 0, WIDTH, 12, "#43363a"], [0, 11, WIDTH, 1, "#8a6a30"]);
  for (let x = -22; x < WIDTH; x += 84) {
    b.push([x, 0, 12, 42, "#43363a"], [x - 1, 12, 1, 30, "#241b1e"], [x + 12, 12, 1, 30, "#241b1e"]);
    for (const [cx, w] of [
      [x + 13, 5],
      [x - 6, 5],
    ]) {
      b.push(
        [cx, 12, w, 27, "#6a2f34"],
        [cx + 1, 12, 1, 27, "#542429"],
        [cx + 3, 12, 1, 27, "#542429"],
        [cx, 34, w, 1, "#8a6a30"],
      );
    }
    b.push([x + 5, 18, 2, 4, "#f8dc6a"], [x + 5, 22, 2, 1, "#8a6a30"], ...disc(x + 6, 20, 5, "#f8dc6a", 0.1));
  }
  b.push([0, 40, WIDTH, 1, "#8a6a30"], [0, 41, WIDTH, 9, "#542429"], [0, 41, WIDTH, 1, "#7a3a40"]);
  for (let x = 20; x < WIDTH; x += 42) b.push([x, 42, 1, 8, "#3d1a1e"]);
  b.push([0, FLOOR, WIDTH, 10, "#4c3e42"], [0, FLOOR, WIDTH, 1, "#241b1e"], [0, 55, WIDTH, 1, "#413539"]);
  return b;
};
// Mökin terassi: a late sunset over the lake, birches, the railing, and a red cabin on the far shore
const cottage = (): R[] => {
  const b: R[] = [];
  ["#332f56", "#3f3560", "#523c68", "#6b456a", "#874f64", "#a05c59"].forEach((c, i) =>
    b.push([0, i ? 9 + i * 4 : 0, WIDTH, i ? 4 : 13, c]),
  );
  b.push(...disc(98, 27, 6, "#f6c860"), ...disc(98, 27, 10, "#f6c860", 0.16), ...disc(98, 27, 16, "#f6c860", 0.08));
  for (const [x, y, w] of [
    [60, 16, 22],
    [66, 17, 24],
    [112, 20, 26],
    [170, 15, 34],
    [178, 16, 30],
    [262, 19, 28],
    [306, 14, 20],
  ])
    b.push([x, y, w, 1, "#c07a6a", 0.55]);
  for (let x = 0; x < WIDTH; x++) {
    const h = 3 + Math.round(2 * Math.sin(x / 23) + Math.sin(x / 3.1) + Math.sin(x / 1.3));
    b.push([x, 33 - h, 1, h + 1, "#262f3a"]);
  }
  b.push([0, 33, WIDTH, 17, "#35426a"], [0, 33, WIDTH, 1, "#6b5a78"]);
  for (const [x, y, w] of [
    [92, 34, 13],
    [95, 36, 7],
    [90, 38, 12],
    [96, 40, 5],
    [93, 43, 9],
  ])
    b.push([x, y, w, 1, "#e0a050"]);
  const r = random(11);
  for (let i = 0; i < 60; i++)
    b.push([Math.floor(r() * WIDTH), 35 + Math.floor(r() * 9), 4 + Math.floor(r() * 6), 1, "#4c5b88", 0.7]);
  b.push(
    [224, 26, 16, 7, "#7a2f2c"],
    [222, 25, 20, 1, "#2a2426"],
    [224, 23, 16, 2, "#2a2426"],
    [227, 28, 3, 3, "#f8dc6a"],
    [234, 28, 3, 3, "#f8dc6a"],
  );
  b.push(
    [236, 20, 2, 3, "#2a2426"],
    [227, 35, 3, 1, "#d8b050"],
    [234, 35, 3, 1, "#d8b050"],
    [246, 32, 14, 1, "#5b4027"],
  );
  for (const x of [118, 188, 304]) {
    b.push([x, 0, 3, FLOOR, "#b9b5a6"]);
    for (const [dx, y] of [
      [0, 15],
      [1, 21],
      [0, 27],
      [1, 34],
      [0, 41],
      [1, 46],
    ])
      b.push([x + dx, y, 2, 1, "#3a3634"]);
    for (let i = 0; i < 34; i++) {
      const [dx, y] = [Math.floor(r() * 26) - 12, 6 + Math.floor(r() * 13)];
      b.push([x + dx, y, 3, 2, i % 3 ? "#35503a" : "#4c6b42"]);
    }
  }
  b.push([0, 42, WIDTH, 1, "#8a6242"], [0, 43, WIDTH, 1, "#5b4027"]);
  for (let x = 4; x < WIDTH; x += 9) b.push([x, 44, 1, 6, "#5b4027"]);
  b.push(
    [0, FLOOR, WIDTH, 10, "#5e412c"],
    [0, FLOOR, WIDTH, 1, "#7d5839"],
    [0, 54, WIDTH, 1, "#493122"],
    [0, 58, WIDTH, 1, "#493122"],
  );
  return b;
};
// Revontulet: green and violet northern lights over snowy fells, and a hut with a light on
const fell = (): R[] => {
  const b: R[] = [[0, 0, WIDTH, HEIGHT, "#111935"], [0, 24, WIDTH, 26, "#182345"], ...stars(9, 120, 34)];
  for (let x = 0; x < WIDTH; x++) {
    const y = Math.round(18 + 4 * Math.sin(x / 13) + 3 * Math.sin(x / 5.7));
    const h = 11 + Math.round(3 * Math.sin(x / 3.1) + 2 * Math.sin(x / 9));
    b.push([x, y - 4, 1, 4, "#8a68c8", 0.22], [x, y, 1, 2, "#7ff0b4", 0.7], [x, y + 2, 1, h - 4, "#4fc994", 0.4]);
    b.push([x, y + h - 2, 1, 4, "#8a68c8", 0.3]);
  }
  for (let x = 0; x < WIDTH; x++) {
    const peak = (at: number, high: number, wide: number) => high * Math.exp(-(((x - at) / wide) ** 2));
    const y = Math.round(44 - peak(100, 11, 19) - peak(20, 6, 20) - peak(190, 9, 34) - peak(290, 13, 26));
    b.push([x, y, 1, FLOOR - y, "#4a5b88"], [x, y, 1, 2, "#a9badf"]);
    if (x % 5 === 0) b.push([x, y + 4, 2, 1, "#3d4c76"]);
  }
  for (const [x, y] of [
    [74, 38],
    [80, 35],
    [121, 36],
    [128, 39],
    [160, 36],
    [168, 33],
    [262, 36],
    [270, 38],
    [326, 34],
  ])
    b.push(...spruce(x, y, 51, "#1a302f", "#8fa2cc"));
  b.push(
    [222, 41, 16, 9, "#3a2a22"],
    [220, 39, 20, 2, "#c3d0ec"],
    [223, 37, 14, 2, "#c3d0ec"],
    [226, 43, 4, 3, "#f8dc6a"],
    ...disc(228, 45, 6, "#f8dc6a", 0.12),
  );
  b.push(
    [233, 43, 3, 7, "#241a16"],
    [234, 32, 2, 5, "#3a2a22"],
    [235, 29, 2, 2, "#c3d0ec", 0.4],
    [237, 26, 2, 2, "#c3d0ec", 0.25],
  );
  b.push([0, FLOOR, WIDTH, 10, "#6b7ca6"], [0, FLOOR, WIDTH, 1, "#a9badf"]);
  for (let x = 9; x < WIDTH; x += 31) b.push([x, 53 + (x % 4), 14, 1, "#5c6c95"]);
  return b;
};
// Avaruusasema: round windows with a ringed planet and the Earth, control panels and a grated floor
const station = (): R[] => {
  const b: R[] = [
    [0, 0, WIDTH, HEIGHT, "#343c4e"],
    [0, 0, WIDTH, 12, "#272d3c"],
    [0, 12, WIDTH, 1, "#4c576c"],
  ];
  for (let x = 34; x < WIDTH; x += 44)
    b.push([x, 13, 1, 37, "#2a3141"], [x + 2, 16, 1, 1, "#566279"], [x + 2, 46, 1, 1, "#566279"]);
  b.push([0, 38, WIDTH, 1, "#2a3141"], [0, 39, WIDTH, 1, "#414b5f"]);
  const port = (cx: number, r: number) => {
    b.push(...disc(cx, 25, r + 2, "#7a869c"), ...disc(cx, 25, r + 1, "#4c576c"), ...disc(cx, 25, r, "#0a0e1c"));
    const s = random(cx);
    for (let i = 0; i < r * 2; i++) {
      const [dx, dy] = [Math.floor((s() - 0.5) * 1.3 * r), Math.floor((s() - 0.5) * 1.3 * r)];
      b.push([cx + dx, 25 + dy, 1, 1, "#ffffff", 0.8]);
    }
  };
  port(98, 10);
  b.push(
    ...disc(98, 26, 5, "#b5703f"),
    [94, 24, 9, 1, "#d99a5c"],
    [93, 27, 11, 1, "#8f5230"],
    [89, 26, 19, 1, "#e8c547"],
    [94, 25, 9, 1, "#c98350"],
  );
  port(206, 11);
  b.push(
    ...disc(206, 28, 6, "#2f6a9c"),
    [201, 26, 5, 2, "#6fa583"],
    [205, 29, 6, 2, "#6fa583"],
    [203, 22, 5, 1, "#d5ecf5"],
    [207, 32, 3, 1, "#d5ecf5"],
  );
  port(306, 9);
  b.push(...disc(309, 22, 3, "#c9ccd6"), [308, 21, 1, 1, "#9aa0b0"], [310, 23, 1, 1, "#9aa0b0"]);
  for (const x of [4, 130, 244]) {
    b.push([x, 17, 34, 17, "#1b2130"], [x + 2, 19, 18, 10, "#1b4d4a"]);
    for (let i = 0; i < 18; i++) b.push([x + 2 + i, 24 - Math.round(3 * Math.sin(i / 2)), 1, 1, "#5cc9a4"]);
    for (let i = 0; i < 4; i++) b.push([x + 22, 19 + i * 3, 4 + ((i * 5) % 7), 1, "#7fb2d0"]);
    ["#b34b40", "#c9a83c", "#5cc9a4", "#7fb2d0", "#c9a83c", "#b34b40"].forEach((c, i) =>
      b.push([x + 3 + i * 5, 31, 2, 1, c]),
    );
  }
  for (const x of [62, 174, 276])
    b.push([x, 41, 18, 6, "#2a3141"], [x + 2, 43, 14, 1, "#c9a83c", 0.7], [x + 2, 45, 14, 1, "#414b5f"]);
  b.push([0, FLOOR, WIDTH, 10, "#272d3c"], [0, FLOOR, WIDTH, 1, "#7a869c"]);
  for (let x = 2; x < WIDTH; x += 6) b.push([x, 53, 3, 1, "#1b2130"], [x + 3, 56, 3, 1, "#1b2130"]);
  return b;
};

const DRAW: Record<SceneId, () => R[]> = { cellar, library, train, cottage, fell, station };

/** Paints the rectangles on a grid and gathers it into one path per color, which keeps the page light. */
function paint(rects: R[]) {
  const grid = Array.from({ length: HEIGHT }, () => Array<number[]>(WIDTH).fill([0, 0, 0]));
  for (const [x0, y0, w, h, fill, opacity = 1] of rects) {
    const rgb = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16));
    for (let y = Math.max(0, y0); y < Math.min(HEIGHT, y0 + h); y++)
      for (let x = Math.max(0, x0); x < Math.min(WIDTH, x0 + w); x++)
        grid[y][x] = rgb.map((c, i) => Math.round(c * opacity + grid[y][x][i] * (1 - opacity)));
  }
  const paths = new Map<string, string>();
  grid.forEach((row, y) => {
    const colors = row.map((c) => `rgb(${c.join()})`);
    for (let x = 0, end = 0; x < WIDTH; x = end) {
      while (end < WIDTH && colors[end] === colors[x]) end++;
      paths.set(colors[x], `${paths.get(colors[x]) ?? ""}M${x} ${y}h${end - x}v1h${x - end}z`);
    }
  });
  return [...paths];
}

const painted = new Map<SceneId, [string, string][]>();
function Pixels({ id }: { id: SceneId }) {
  if (!painted.has(id)) painted.set(id, paint(DRAW[id]()));
  return painted.get(id)!.map(([fill, d]) => <path key={fill} fill={fill} d={d} />);
}

/** The scene as a banner: fills its (positioned) parent, always at the same scale. */
export const SceneBanner = ({ id }: { id: SceneId }) => (
  <span className="scene-banner" aria-hidden="true">
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} width={WIDTH * SCALE} height={HEIGHT * SCALE} shapeRendering="crispEdges">
      <Pixels id={id} />
    </svg>
  </span>
);

/** The scene's picture in Varusteet. */
export const SceneIcon = ({ id }: { id: SceneId }) => (
  <svg
    className="scene"
    viewBox={FOCUS}
    preserveAspectRatio="xMidYMid slice"
    shapeRendering="crispEdges"
    aria-hidden="true"
  >
    <Pixels id={id} />
  </svg>
);

type Box = readonly [x: number, y: number, w: number, h: number];

/** Pixel art rows as boxes, for the edge below. */
export const boxesOf = (rows: readonly string[], x: number, y: number): Box[] =>
  rows.flatMap((row, j) => [...row].flatMap((c, i): Box[] => (c === "." ? [] : [[x + i, y + j, 1, 1]])));

/** A dark half-pixel edge around the character and its items, so they stand out from any scene. */
export function SceneEdge({ boxes }: { boxes: Box[] }) {
  const filled = new Set<string>();
  for (const [x0, y0, w, h] of boxes)
    for (let y = y0 * 2; y < (y0 + h) * 2; y++) for (let x = x0 * 2; x < (x0 + w) * 2; x++) filled.add(`${x},${y}`);
  const edge = new Set<string>();
  for (const cell of filled) {
    const [x, y] = cell.split(",").map(Number);
    for (const next of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`])
      if (!filled.has(next)) edge.add(next);
  }
  const d = [...edge].map((cell) => `M${cell.replace(",", " ")}h1v1h-1z`).join("");
  return <path transform="scale(0.5)" fill="#0d110e" opacity={0.85} d={d} />;
}
