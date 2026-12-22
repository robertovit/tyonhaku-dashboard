// The backgrounds' pixel art (lib/scenes.ts): 40×40 pixels, half the avatar's pixel size, so the character stands out
// in front of a finer picture. Kept dark and calm behind the character; the details are in the corners and along the
// edges, where the head, lantern, shield and post item leave room. Colors are fixed like the avatar's.
import type { SceneId } from "../lib/scenes";

type R = [x: number, y: number, w: number, h: number, fill: string, opacity?: number];
const SIZE = 40;

/** A fixed sequence of "random" numbers, so a scene looks the same every time. */
const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Kellarikomero: stone wall, a barred window with moonlight, a bulb and shelves of jam
const cellar = (): R[] => {
  const b: R[] = [[0, 0, 40, 40, "#3b3734"]],
    r = random(7);
  for (let j = 0; j < 9; j++) {
    b.push([0, j * 4 + 3, 40, 1, "#2d2a28"]);
    for (let x = (j % 2) * 4 - 1; x < 40; x += 8) {
      b.push([x, j * 4, 1, 3, "#2d2a28"]);
      if (r() < 0.35) b.push([x + 1, j * 4, 7, 3, r() < 0.5 ? "#443f3a" : "#34302e"]);
    }
  }
  b.push(
    [3, 6, 9, 8, "#24211f"],
    [4, 7, 7, 6, "#33507a"],
    [8, 8, 2, 2, "#dfe6ff"],
    [6, 7, 1, 6, "#24211f"],
    [4, 10, 7, 1, "#24211f"],
    [3, 14, 9, 1, "#57504a"],
  );
  b.push([4, 16, 6, 2, "#8fa8d0", 0.12], [3, 18, 6, 3, "#8fa8d0", 0.09], [2, 21, 6, 4, "#8fa8d0", 0.06]);
  for (const [y, cs] of [
    [13, ["#a8433c", "#c98a35", "#7c8f3c"]],
    [22, ["#8a4a6a", "#a8433c", "#c98a35"]],
  ] as const) {
    b.push(
      [30, y, 10, 1, "#7d5a38"],
      [30, y + 1, 10, 1, "#4a3422"],
      [31, y + 2, 1, 2, "#4a3422"],
      [38, y + 2, 1, 2, "#4a3422"],
    );
    cs.forEach((c, i) =>
      b.push(
        [31 + i * 3, y - 4, 2, 4, c],
        [31 + i * 3, y - 5, 2, 1, "#cfc6b2"],
        [31 + i * 3, y - 3, 1, 2, "#ffffff", 0.25],
      ),
    );
  }
  b.push(
    [24, 0, 1, 4, "#1d1b1a"],
    [23, 4, 3, 1, "#8e8a80"],
    [23, 5, 3, 3, "#f8dc6a"],
    [24, 8, 1, 1, "#f8dc6a"],
    [21, 3, 7, 7, "#f8dc6a", 0.1],
    [18, 0, 13, 13, "#f8dc6a", 0.07],
  );
  b.push([0, 34, 40, 6, "#57493b"], [0, 34, 40, 1, "#2a2522"], [6, 36, 9, 1, "#463a2f"], [25, 37, 11, 1, "#463a2f"]);
  return b;
};
// Kirjasto: tall shelves on both sides, a reading lamp's green shade, a rug
const library = (): R[] => {
  const b: R[] = [
      [0, 0, 40, 40, "#2c3a35"],
      [0, 0, 40, 3, "#4a3021"],
    ],
    r = random(21),
    cs = ["#8c3f36", "#3f6470", "#a8803a", "#4f6b45", "#6a4a6b", "#b0a07c"];
  for (let x = 14; x < 28; x += 4) b.push([x, 3, 1, 30, "#273430"]);
  for (const x0 of [0, 29]) {
    b.push([x0, 2, 11, 32, "#231712"]);
    for (let k = 0; k < 4; k++) {
      const y = 2 + k * 8;
      let x = x0 + 1;
      while (x < x0 + 10) {
        const w = Math.min(r() < 0.45 ? 2 : 1, x0 + 10 - x),
          h = 4 + Math.floor(r() * 3),
          c = cs[Math.floor(r() * 6)];
        if (r() < 0.9) {
          b.push([x, y + 7 - h, w, h, c]);
          if (w > 1) b.push([x, y + 8 - h, w, 1, "#e8d9a8", 0.45]);
        }
        x += w;
      }
      b.push([x0, y + 7, 11, 1, "#6d472c"]);
    }
    b.push([x0, 2, 1, 32, "#6d472c"], [x0 + 10, 2, 1, 32, "#6d472c"]);
  }
  b.push([19, 3, 2, 1, "#b8902a"], [17, 4, 6, 2, "#4f8a4f"], [18, 6, 4, 1, "#f8dc6a"], [14, 7, 12, 9, "#f8dc6a", 0.09]);
  b.push([0, 34, 40, 6, "#4d3323"], [0, 34, 40, 1, "#2a1a12"], [4, 36, 32, 4, "#6d2f33"], [4, 36, 32, 1, "#a8803a"]);
  return b;
};
// Yöjuna: a wide window on a moonlit forest, a luggage rack and a berth
const train = (): R[] => {
  const b: R[] = [
    [0, 0, 40, 40, "#4a3a3a"],
    [0, 0, 40, 2, "#33282a"],
    [0, 2, 40, 1, "#a8803a"],
  ];
  b.push([1, 5, 38, 22, "#2a2022"], [2, 6, 36, 20, "#1d2c4c"], [2, 16, 36, 10, "#26385a"]);
  [
    [5, 8],
    [9, 12],
    [27, 7],
    [37, 10],
    [14, 7],
    [30, 14],
  ].forEach(([x, y]) => b.push([x, y, 1, 1, "#dfe6ff", 0.8]));
  b.push([33, 8, 3, 5, "#f0ead0"], [32, 9, 5, 3, "#f0ead0"], [33, 9, 1, 1, "#cfc7a4"], [35, 11, 1, 1, "#cfc7a4"]);
  [
    [2, 18],
    [6, 15],
    [10, 19],
    [14, 17],
    [26, 18],
    [30, 16],
    [35, 18],
  ].forEach(([x, y]) => {
    for (let i = 0; y + i < 26; i++) {
      const w = Math.min(3, Math.ceil((i + 1) / 3));
      b.push([Math.max(2, x + 1 - w + 1), y + i, Math.min(38, x + w + 1) - Math.max(2, x + 2 - w), 1, "#12201f"]);
    }
  });
  b.push(
    [2, 24, 36, 2, "#0f1a1a"],
    [20, 5, 1, 22, "#2a2022"],
    [2, 6, 2, 18, "#7a3438"],
    [4, 6, 1, 14, "#5d272c"],
    [37, 6, 1, 18, "#7a3438"],
  );
  b.push(
    [0, 27, 40, 1, "#a8803a"],
    [0, 28, 40, 7, "#5d272c"],
    [0, 28, 40, 1, "#8a4044"],
    [9, 29, 1, 6, "#451c21"],
    [30, 29, 1, 6, "#451c21"],
    [0, 35, 40, 5, "#57464a"],
    [0, 35, 40, 1, "#2a2022"],
  );
  return b;
};
// Mökin terassi: a late sunset over the lake, a birch and the railing
const cottage = (): R[] => {
  const b: R[] = [];
  ["#3a3560", "#54406b", "#754a6c", "#985962", "#b56e55"].forEach((c, i) => b.push([0, i * 4, 40, 4, c]));
  b.push([32, 14, 5, 5, "#f6c860"], [31, 15, 7, 4, "#f6c860"], [29, 12, 11, 8, "#f6c860", 0.18]);
  for (let x = 0; x < 40; x++) {
    const h = [2, 3, 2, 4, 3, 2, 3, 4, 2, 3][(x * 7) % 10];
    b.push([x, 19 - h + 1, 1, h, "#29333f"]);
  }
  b.push([0, 20, 40, 14, "#3d4a6e"], [0, 20, 40, 1, "#6b5a78"]);
  [
    [31, 21, 7],
    [33, 23, 4],
    [30, 25, 6],
    [33, 27, 3],
  ].forEach(([x, y, w]) => b.push([x, y, w, 1, "#f0b45c"]));
  [
    [3, 23, 6],
    [12, 25, 5],
    [24, 24, 4],
    [5, 27, 4],
  ].forEach(([x, y, w]) => b.push([x, y, w, 1, "#55658c"]));
  b.push(
    [3, 0, 2, 31, "#c9c5b6"],
    [4, 4, 1, 1, "#3a3634"],
    [3, 10, 1, 1, "#3a3634"],
    [4, 17, 1, 1, "#3a3634"],
    [3, 24, 1, 1, "#3a3634"],
  );
  [
    [0, 0, 9, 3],
    [1, 3, 3, 2],
    [6, 3, 5, 2],
    [0, 6, 2, 2],
    [7, 6, 2, 1],
    [9, 1, 3, 1],
  ].forEach(([x, y, w, h]) => b.push([x, y, w, h, "#3f5c3c"]));
  [
    [1, 1, 2, 1],
    [7, 2, 2, 1],
    [8, 4, 1, 1],
  ].forEach(([x, y, w, h]) => b.push([x, y, w, h, "#5b7d4a"]));
  b.push([0, 28, 40, 1, "#8a6242"]);
  for (let x = 1; x < 40; x += 6) b.push([x, 29, 1, 5, "#6b4a32"]);
  b.push([0, 34, 40, 6, "#6b4a32"], [0, 34, 40, 1, "#8a6242"], [0, 37, 40, 1, "#523724"]);
  return b;
};
// Revontulet: green and violet northern lights over a snowy fell
const fell = (): R[] => {
  const b: R[] = [
    [0, 0, 40, 40, "#141c3a"],
    [0, 14, 40, 14, "#1b274a"],
  ];
  [
    [2, 2],
    [8, 9],
    [13, 3],
    [37, 2],
    [35, 17],
    [29, 1],
    [1, 15],
    [21, 2],
    [33, 6],
  ].forEach(([x, y]) => b.push([x, y, 1, 1, "#e8eeff", 0.85]));
  for (let x = 0; x < 40; x++) {
    const y = Math.round(6 + 3 * Math.sin(x / 5) + 2 * Math.sin(x / 2.3)),
      h = 8 + Math.round(2 * Math.sin(x / 1.7));
    b.push(
      [x, y, 1, 2, "#7ff0b4", 0.75],
      [x, y + 2, 1, h - 3, "#4fc994", 0.42],
      [x, y + h - 1, 1, 4, "#8a68c8", 0.34],
      [x, Math.max(0, y - 3), 1, 3, "#8a68c8", 0.2],
    );
  }
  for (let x = 0; x < 40; x++) {
    const y = Math.round(25 - 5 * Math.exp(-(((x - 34) / 7) ** 2)) - 4 * Math.exp(-(((x - 5) / 8) ** 2)));
    b.push([x, y, 1, 34 - y, "#5d6f9c"], [x, y, 1, 1, "#b9c8ea"]);
    if (x % 3 == 0) b.push([x, y + 3, 1, 2, "#4b5a84"]);
  }
  [
    [1, 24],
    [37, 25],
  ].forEach(([x, y]) => {
    for (let i = 0; i < 9; i++) b.push([x - (i >> 2), y + i, 1 + 2 * (i >> 2), 1, i % 3 ? "#1f3a36" : "#a9badf"]);
  });
  b.push([0, 33, 40, 7, "#8193bd"], [0, 33, 40, 1, "#a9badf"], [6, 36, 8, 1, "#7082ac"], [25, 37, 9, 1, "#7082ac"]);
  return b;
};
// Avaruusasema: a round window with a planet, a control panel and a grated floor
const station = (): R[] => {
  const b: R[] = [
    [0, 0, 40, 40, "#3a4356"],
    [0, 0, 40, 3, "#2a3142"],
    [0, 3, 40, 1, "#566279"],
  ];
  for (const x of [12, 27]) b.push([x, 4, 1, 30, "#2f3748"]);
  b.push([0, 20, 40, 1, "#2f3748"]);
  const disc = (cx: number, cy: number, r: number, c: string) => {
    for (let y = -r; y <= r; y++) {
      const w = Math.round(Math.sqrt((r + 0.3) ** 2 - y * y));
      for (let x = -w; x <= w; x++) b.push([cx + x, cy + y, 1, 1, c]);
    }
  };
  disc(33, 11, 8, "#8793a8");
  disc(33, 11, 6, "#0c1020");
  [
    [29, 8],
    [31, 6],
    [37, 9],
    [36, 15],
  ].forEach(([x, y]) => b.push([x, y, 1, 1, "#ffffff", 0.9]));
  disc(33, 13, 3, "#3f7fb0");
  b.push(
    [31, 12, 3, 1, "#8fc7a0"],
    [33, 14, 3, 1, "#8fc7a0"],
    [32, 10, 2, 1, "#d5ecf5"],
    [29, 13, 9, 1, "#e8c547", 0.8],
  );
  b.push(
    [1, 5, 10, 9, "#1d2331"],
    [2, 6, 8, 4, "#1f5a56"],
    [2, 8, 2, 1, "#6fe0b8"],
    [4, 7, 1, 1, "#6fe0b8"],
    [5, 8, 2, 1, "#6fe0b8"],
    [7, 6, 1, 2, "#6fe0b8"],
    [8, 8, 2, 1, "#6fe0b8"],
  );
  ["#d1574a", "#e8c547", "#6fe0b8", "#7fb2d0"].forEach((c, i) => b.push([2 + i * 2, 12, 1, 1, c]));
  b.push(
    [1, 23, 10, 1, "#566279"],
    [1, 25, 10, 1, "#566279"],
    [30, 23, 9, 8, "#2f3748"],
    [31, 24, 7, 1, "#e8c547", 0.7],
  );
  b.push([0, 34, 40, 6, "#2a3142"], [0, 34, 40, 1, "#8793a8"]);
  for (let x = 2; x < 40; x += 4) b.push([x, 36, 2, 1, "#1d2331"], [x, 38, 2, 1, "#1d2331"]);
  return b;
};

const DRAW: Record<SceneId, () => R[]> = { cellar, library, train, cottage, fell, station };

/** Paints the rectangles on a grid and gathers it into one path per color, which keeps the page light. */
function paint(rects: R[]) {
  const grid = Array.from({ length: SIZE }, () => Array<number[]>(SIZE).fill([0, 0, 0]));
  for (const [x0, y0, w, h, fill, opacity = 1] of rects) {
    const rgb = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16));
    for (let y = Math.max(0, y0); y < Math.min(SIZE, y0 + h); y++)
      for (let x = Math.max(0, x0); x < Math.min(SIZE, x0 + w); x++)
        grid[y][x] = rgb.map((c, i) => Math.round(c * opacity + grid[y][x][i] * (1 - opacity)));
  }
  // the floor goes on below the box, for the level-up jump
  for (let i = 0; i < 6; i++) grid.push(grid[SIZE - 1]);
  const paths = new Map<string, string>();
  grid.forEach((row, y) => {
    const colors = row.map((c) => `rgb(${c.join()})`);
    for (let x = 0, end = 0; x < SIZE; x = end) {
      while (end < SIZE && colors[end] === colors[x]) end++;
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

/** The scene behind the avatar, filling its box. */
export const SceneBack = ({ id }: { id: SceneId }) => (
  <g transform="translate(-2 -3) scale(0.5)">
    <Pixels id={id} />
  </g>
);

/** The scene's picture in Varusteet. */
export const SceneIcon = ({ id }: { id: SceneId }) => (
  <svg
    className="scene"
    viewBox="0 3 40 34"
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
