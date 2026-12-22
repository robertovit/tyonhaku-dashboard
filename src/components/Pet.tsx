// The pets (lib/pets.ts) as pixel art, one sprite per growth stage and one asleep (an egg and the den have none).
// Each is centred on a 20×19 grid and stands on its bottom row. Letters are keys of COLORS, "." is empty.
import { petSleeps, petStage, type Pet, type PetId } from "../lib/pets";

const COLORS: Record<string, string> = {
  k: "#15181c",
  o: "#e08a2e",
  d: "#b9651f",
  w: "#f4ead6",
  e: "#10162e",
  n: "#2a1c1c",
  s: "#4d586e",
  S: "#75829c",
  a: "#aab2bd",
  A: "#d3d8de",
  b: "#d9a13c",
  c: "#8fc0b4",
  C: "#c3e2d6",
  q: "#547f78",
  m: "#6b4a32",
  M: "#8a6242",
  x: "#1c1512",
  y: "#f8dc6a",
  f: "#4f8a4f",
  g: "#4f9a5c",
  G: "#7cc474",
  l: "#efe6a4",
  r: "#c8433a",
  R: "#e8785c",
  h: "#f6dd95",
  v: "#8a3b52",
};

type Sprite = { awake: string[]; asleep?: string[] };
const SPRITES: Record<PetId, Sprite[]> = {
  crow: [
    {
      awake: [
        "...kkkk...",
        "..kCCcck..",
        ".kCCccqck.",
        ".kCcccccck",
        "kCcqccccck",
        "kccccccqck",
        "kcccqccccq",
        "kqcccccqck",
        ".kqccqcqk.",
        "..kqqqqk..",
        "...kkkk...",
      ],
    },
    {
      awake: [
        "....k.k.....",
        "...kskskk...",
        "..kssssssk..",
        ".kssessessk.",
        ".kssebbesSk.",
        ".ksssbbsssk.",
        "kssaaaaaassk",
        "ksaaAAAAaask",
        "ksaaAAAAaask",
        ".kaaaAAaaak.",
        "..kkaaaakk..",
        "....b..b....",
        "...bb.bb....",
      ],
      asleep: [
        "....k.k.....",
        "...kskskk...",
        "..kssssssk..",
        ".kssssssssk.",
        ".kskkbbkksk.",
        ".ksssbbsssk.",
        "kssaaaaaassk",
        "ksaaAAAAaask",
        "ksaaAAAAaask",
        ".kkaaaaaakk.",
        "...kkkkkk...",
      ],
    },
    {
      awake: [
        "....kkkkk...........",
        "...kSSsssk..........",
        "..kSseessskk........",
        "kkksseesssssk.......",
        "bbbbssssssssk.......",
        "kbbbksssssssk.......",
        ".kkkkkssssaaakk.....",
        "....kaaasaaassskk...",
        "....kaAAaaassssSsk..",
        "....kaAAAaasssssSskk",
        "....kaaAAAaassssssSk",
        ".....kaaAAAaassssssk",
        "......kkaaaaakkkssk.",
        "........kbkbk..kkk..",
        "........bb.bb.......",
      ],
      asleep: [
        ".....kkkkk..........",
        "....kSSsssk.........",
        "...kSssssssk........",
        "..kksskkssssk.......",
        ".kbbbssssssskk......",
        ".kkbbksssaaassskk...",
        "...kkaaaaaassssSsk..",
        "....kaAAaaasssssSskk",
        "....kaaAAAaassssssSk",
        ".....kaaAAAaassssssk",
        "......kkaaaaakkkssk.",
        "........kkkkk..kkk..",
      ],
    },
  ],
  fox: [
    {
      awake: [
        ".....ff...f.........",
        "...kkMMkkkMMkk......",
        "..kMMMMMMMMMMMkf....",
        ".kMMmkkkkkkmMMMk....",
        ".kMmkxxxxxxkmMMMk...",
        "kMMkxxxxxxxxkmMMk...",
        "kMmkxyyxxyyxkmMMMk..",
        "kMmkxxxxxxxxkmmMMk..",
        "kmmkxxxxxxxxkmmmMk..",
        "kkkkkkkkkkkkkkkkkk..",
      ],
    },
    {
      awake: [
        ".k.....k....",
        "kok...kok...",
        "kdokkkodk...",
        "koooooook...",
        "koeoooeok...",
        "kwwwnwwwk...",
        ".kwwwwwk.kk.",
        "..koook.kwwk",
        ".koowook.kwk",
        ".kowwwokkook",
        ".kowwwokook.",
        ".kokkkokkk..",
        ".kk...kk....",
      ],
      asleep: [
        ".k..k.kkk....",
        "kokkokoookk..",
        "kooooooooook.",
        "kkkokkkooooook",
        "kwwwwwkoowwwok",
        ".knwwkoowwwwk.",
        "..kkkkkkkkkk..",
      ],
    },
    {
      awake: [
        "..k......k..........",
        ".kok....kok.........",
        ".kdok..kodk.........",
        ".koooooooook........",
        "koooooooooook.......",
        "koeoooooooeok...kk..",
        "kwwooooooowwk..kwwk.",
        ".kwwwwnwwwwk..kwwwk.",
        "..kkwwwwwkk..koowwk.",
        "...koooook...kooook.",
        "..koowwwook.kooook..",
        "..kowwwwwok.koook...",
        "..kowwwwwokkoook....",
        "..kowwwwwokoook.....",
        "..kookwkookkkk......",
        "..kddk.kddk.........",
        "...kk...kk..........",
      ],
      asleep: [
        "..k...k..............",
        ".kok.kok.kkkkkk.....",
        ".kookkookooooookk...",
        ".koooooooooooooook..",
        "koooooooooooooooook.",
        "kokkookkokoooooooook",
        "kwooooowwkooookkkook",
        ".kwwnwwwkooookwwwwok",
        "..kkwwkkooookwwwwwk.",
        "....kkkkkkkkkkkkkk..",
      ],
    },
  ],
  dragon: [
    {
      awake: [
        "....kkkk....",
        "...kRRrrk...",
        "..kRRrvrrk..",
        ".kRrrrrrrrk.",
        ".kRvrryyrvk.",
        "kRrrrryyrrrk",
        "krrvrrrrrvrk",
        "krrrrrvrrrrk",
        "krvrrrrrrrvk",
        "krrryyrrvrrk",
        ".krryyrrrrk.",
        "..kvrrrvrk..",
        "...kkkkkk...",
      ],
    },
    {
      awake: [
        "...h.....h....",
        "...hk...kh....",
        "...kgggggk....",
        "..kGgggggGk...",
        "..kgegggegk...",
        "..kglllllgk...",
        "kk.klnlnlk.kk.",
        "krkkkllllkkkrk",
        "krrkgglllggkrrk",
        ".kkkgllllgkkk.",
        "..CkClCClCkC..",
        "..CCCCCCCCCC..",
        "..kCCCCCCCck..",
        "...kcCCCcck...",
        "....kkkkkk....",
      ],
      asleep: [
        "...h.....h....",
        "...hkkkkkh....",
        "..kGgggggGk...",
        "..kgggggggk...",
        "..kkkgggkkk...",
        "..kglllllgk...",
        "...klnlnlk....",
        "..CkClCClCkC..",
        "..CCCCCCCCCC..",
        "..kCCCCCCCck..",
        "...kcCCCcck...",
        "....kkkkkk....",
      ],
    },
    {
      awake: [
        ".....h......h.......",
        ".....hk....kh.......",
        "k....kggggggk....k..",
        "rk..kGggggggGk..kr..",
        "Rrk.kgeggggegk.krR..",
        "rRrkkgeggggegkkrRr..",
        "rrRrkgllllllgkrRrr..",
        "krrRkglnllnlgkRrrk..",
        ".krrrkllllllkrrrk...",
        "..krrkkggggkkrrk....",
        "...kkgglllllggkk....",
        "...kgggllllllggk..kr",
        "...kggkllllllkgkkrrk",
        "...kggkllllllkggkgk.",
        "...kgggkllllkgggggk.",
        "...khhhkkkkkkhhhkk..",
        "....kkk......kkk....",
      ],
      asleep: [
        "........kkk..kk.....",
        ".......krRrkkrrk....",
        "......krRrrRrrrk....",
        ".h..h.krrrkkkkkkk...",
        ".hkkhkkkkggggGGggk..",
        "kGggggkgggggggggggk.",
        "kggggggkggggggggggk.",
        "kkkgkkkgkgggggggggk.",
        "kllllllkggggkkkkggk.",
        "klnllnlkgggkggggggk.",
        ".kkkkkkkkkkkkkkrrk..",
        "...............kk...",
      ],
    },
  ],
};

const W = 20;
const H = 19;

/** One path per color, so a picture is a few elements instead of a couple of hundred. */
function paths(rows: string[], x0: number, y0: number): [string, string][] {
  const out = new Map<string, string>();
  rows.forEach((row, y) => {
    for (const m of row.matchAll(/([^.])\1*/g)) {
      const n = m[0].length;
      out.set(m[1], `${out.get(m[1]) ?? ""}M${x0 + m.index} ${y0 + y}h${n}v1h${-n}z`);
    }
  });
  return [...out];
}

export function PetSprite({ id, stage, asleep = false }: { id: PetId; stage: number; asleep?: boolean }) {
  const sprite = SPRITES[id][stage];
  const sleeping = asleep && sprite.asleep;
  const rows = sleeping || sprite.awake;
  const top = H - rows.length;
  const left = Math.floor((W - Math.max(...rows.map((r) => r.length))) / 2);
  return (
    <svg
      className={`pet${asleep ? " asleep" : ""}`}
      viewBox={`0 0 ${W} ${H}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g className="pet-body">
        {paths(rows, left, top).map(([key, d]) => (
          <path key={key} fill={COLORS[key]} d={d} />
        ))}
      </g>
      {sleeping && (
        <g transform={`translate(14 ${top - 4})`}>
          <path className="pet-z" d="M0 0h3v1h-3zM2 1h1v1h-1zM1 2h1v1h-1zM0 3h3v1h-3z" />
        </g>
      )}
    </svg>
  );
}

/** A pet as it is now: grown by the active days, asleep after a quiet week. Before its first stage a silhouette. */
export function PetNow({ pet, days, lastDay, today }: { pet: Pet; days: number; lastDay: string; today: string }) {
  return <PetSprite id={pet.id} stage={Math.max(0, petStage(pet, days))} asleep={petSleeps(lastDay, today)} />;
}
