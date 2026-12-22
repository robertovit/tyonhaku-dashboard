// Game layer: XP, levels, streaks and badges are all derived from the applications; nothing extra is stored.
// Outcome XP counts each stage an application has reached (lib/history.ts), so a rejection after an interview
// keeps the interview, and a stage recorded twice still counts once.
import { weekKey, weekLabel } from "./dates";
import { asOf, hadInterview, hadOffer, hadRejection, recordStatus } from "./history";
import { wentQuiet } from "./lanterns";
import { weeklySeries } from "./stats";
import type { Application, StageEvent, Status } from "./model";
import { newlyUnlockedPost, unlockedTitle, type PostItem } from "./post";
import { newPetStep, type PetStep } from "./pets";
import { activeMonths, newlyUnlockedScene, type Scene } from "./scenes";
import { newlyUnlockedShield, type Shield } from "./shields";

export const XP_RULES = {
  application: 10,
  tailoredCv: 5,
  coverLetter: 3,
  rejectionHandled: 3,
  inquiry: 2,
  interview: 50,
  offer: 200,
  fullWeek: 20,
};

const LEVELS: [number, string][] = [
  [0, "Ilmoitusten selaaja"],
  [100, "Hakemusten kirjoittaja"],
  [250, "Hakemuskone"],
  [450, "Haastatteluun valmis"],
  [700, "Rekrytoijien tuttu"],
  [1000, "Neuvottelija"],
  [1400, "Työnhaun mestari"],
];
const LEGEND_STEP = 500;

export interface Level {
  n: number;
  name: string;
  from: number;
  to: number;
}
export function levelFor(xp: number): Level {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1][0]) i++;
  const last = LEVELS[LEVELS.length - 1][0];
  if (i === LEVELS.length - 1 && xp >= last + LEGEND_STEP) {
    const extra = Math.floor((xp - last) / LEGEND_STEP);
    return {
      n: i + 1 + extra,
      name: `Työnhaun legenda ${extra}`,
      from: last + extra * LEGEND_STEP,
      to: last + (extra + 1) * LEGEND_STEP,
    };
  }
  return {
    n: i + 1,
    name: LEVELS[i][1],
    from: LEVELS[i][0],
    to: i + 1 < LEVELS.length ? LEVELS[i + 1][0] : last + LEGEND_STEP,
  };
}

/** Avatar item unlocked at each level (8 = every level from 8 up). */
export const AVATAR_ITEMS: Record<number, string> = {
  1: "suurennuslasi",
  2: "kynä korvan takana",
  3: "läppäri",
  4: "puku ja solmio",
  5: "nimikyltti kaulanauhassa",
  6: "silmälasit",
  7: "kruunu",
  8: "kultainen hohde",
};
export const avatarItem = (level: number) => AVATAR_ITEMS[Math.min(Math.max(level, 1), 8)];

export interface WeekStats {
  met: number; // weeks where the goal was reached
  best: number; // longest run of such weeks
  current: number; // current run; the unfinished current week does not break it
  thisWeek: number;
}
export function weekStats(apps: Application[], goal: number, today: string): WeekStats {
  const weeks = weeklySeries(apps, today);
  let best = 0;
  let run = 0;
  weeks.forEach((w) => {
    run = w.count >= goal ? run + 1 : 0;
    best = Math.max(best, run);
  });
  let current = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (weeks[i].count >= goal) current++;
    else if (weeks[i].isNow) continue;
    else break;
  }
  return {
    met: weeks.filter((w) => w.count >= goal).length,
    best,
    current,
    thisWeek: weeks.find((w) => w.isNow)?.count ?? 0,
  };
}

export interface GameState {
  total: number;
  /** Sent applications with a CV version recorded ("Räätälöity CV"). */
  tailored: number;
  /** Distinct Monday–Sunday weeks with at least one sent application (any goal, pauses allowed). */
  activeWeeks: number;
  /** Distinct calendar months with at least one sent application (lib/scenes.ts). */
  activeMonths: number;
  /** Days on which something was done for the search (lib/pets.ts), and the latest of them ("" = none). */
  activeDays: number;
  lastActive: string;
  /** Monday of the latest such week, "" with no applications. */
  lastWeek: string;
  letters: number;
  /** Applications where the applicant asked how the search is going ("Kysyin tilannetta"). */
  asked: number;
  no: number;
  /** Applications that went six weeks without an answer, also if one came later (lib/lanterns.ts). */
  quiet: number;
  interviews: number;
  offers: number;
  top: number;
  maxN: number;
  maxDay: number;
  orgs: number;
  weeks: WeekStats;
  xp: number;
  level: Level;
  badges: string[];
}

export type BaseState = Omit<GameState, "badges" | "xp" | "level">;
/**
 * A badge is earned when `count` reaches `required`. The same count is the progress shown in Varusteet, so what the
 * panel says and what unlocks can never disagree.
 */
export interface Badge {
  id: string;
  icon: string;
  name: string;
  how: string;
  count: (g: BaseState) => number;
  required: number;
  /** Shown as progress ("3 / 5 hakemusta, joissa on CV-versio"); left out where a running count would mislead. */
  unit?: (n: number) => string;
  /** The next step while locked, given how many are still missing. */
  next?: (left: number) => string;
  /** An extra line for the details, e.g. the latest week that counted. */
  note?: (g: BaseState, today: string) => string;
}
export const isEarned = (b: Badge, g: BaseState) => b.count(g) >= b.required;
/** How far along a badge is: `have` is capped at `need`; `count` is the full running count. */
export function badgeProgress(b: Badge, g: BaseState) {
  const count = b.count(g);
  return {
    count,
    have: Math.min(count, b.required),
    need: b.required,
    left: Math.max(0, b.required - count),
    done: count >= b.required,
  };
}
const n1 = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "1 hakuviikko" / "3 hakuviikkoa" */
export const weeksText = (n: number) => n1(n, "hakuviikko", "hakuviikkoa");
/**
 * Application count milestones (sent applications, each once). Each opens a post item (lib/post.ts), shown in
 * Varusteet as the post series.
 */
export const APP_MILESTONES = [
  { id: "first", required: 1, name: "Ensimmäinen hakemus", how: "Lähetä ensimmäinen hakemus" },
  { id: "ten", required: 10, name: "Kymmenen hakemusta", how: "Lähetä 10 hakemusta" },
  { id: "quarter", required: 25, name: "25 hakemusta", how: "Lähetä 25 hakemusta" },
  { id: "fifty", required: 50, name: "Puolisataa", how: "Lähetä 50 hakemusta" },
  { id: "hundred", required: 100, name: "Sata hakemusta", how: "Lähetä 100 hakemusta" },
  { id: "twohundred", required: 200, name: "Kaksisataa hakemusta", how: "Lähetä 200 hakemusta" },
] as const;
export type Milestone = (typeof APP_MILESTONES)[number];

export const BADGES: Badge[] = [
  ...APP_MILESTONES.map((m): Badge => ({
    id: m.id,
    icon: String(m.required),
    name: m.name,
    how: m.how,
    count: (g) => g.total,
    required: m.required,
  })),
  {
    id: "tailor",
    icon: "CV",
    name: "Räätälöijä",
    how: "Kirjaa CV-versio viiteen lähetettyyn hakemukseen",
    // what is measured: sent applications with the CV version field filled in (the same as the +5 XP part)
    count: (g) => g.tailored,
    required: 5,
    unit: (n) => n1(n, "hakemus, jossa on CV-versio", "hakemusta, joissa on CV-versio"),
    next: (left) =>
      `Vielä ${left}. Lisää räätälöidyn CV:n nimi hakemukseen kohtaan Lisätiedot → CV-versio. Tallennettuun paikkaan kirjattu versio lasketaan, kun merkitset paikan haetuksi.`,
  },
  {
    id: "pace",
    icon: "4vk",
    name: "Oma tahti",
    how: "Lähetä vähintään yksi hakemus neljällä eri viikolla. Viikkojen ei tarvitse olla peräkkäin",
    count: (g) => g.activeWeeks,
    required: 4,
    unit: weeksText,
    next: (left) => `Vielä ${weeksText(left)}. Yksikin hakemus viikossa riittää, eikä tauko nollaa kertynyttä.`,
    note: (g, today) =>
      !g.lastWeek
        ? ""
        : g.lastWeek === weekKey(today)
          ? "Viimeisin hakuviikko on tämä viikko."
          : `Viimeisin hakuviikko ${weekLabel(g.lastWeek, today)}.`,
  },
  {
    id: "week",
    icon: "✓",
    name: "Tavoite täynnä",
    how: "Täytä viikkotavoite kerran",
    count: (g) => g.weeks.met,
    required: 1,
  },
  {
    id: "streak3",
    icon: "3vk",
    name: "Kolmen viikon putki",
    how: "Täytä viikkotavoite 3 viikkoa peräkkäin",
    count: (g) => g.weeks.best,
    required: 3,
    unit: (n) => n1(n, "viikko putkeen", "viikkoa putkeen"),
    next: (left) =>
      `Vielä ${left} ${left === 1 ? "viikko" : "viikkoa"} putkeen. Putki lasketaan viikoista, joilla tavoite täyttyy.`,
  },
  {
    id: "variety",
    icon: "10+",
    name: "Laaja verkko",
    how: "Hae 10 eri työnantajalle",
    count: (g) => g.orgs,
    required: 10,
    unit: (n) => n1(n, "eri työnantaja", "eri työnantajaa"),
    next: (left) => `Vielä ${left} uutta työnantajaa.`,
  },
  {
    id: "burst",
    icon: "×10",
    name: "Kymmenen yhdessä päivässä",
    how: "Lähetä 10 hakemusta samana päivänä",
    count: (g) => g.maxDay,
    required: 10,
  },
  {
    id: "bigwater",
    icon: "500",
    name: "Isoja vesiä",
    how: "Hae paikkaa, jossa on yli 500 hakijaa",
    count: (g) => g.maxN,
    required: 500,
  },
  {
    id: "persist",
    icon: "∞",
    name: "Sinnikäs",
    how: "Käsittele 10 ei-valintaa ja jatka hakemista",
    count: (g) => g.no,
    required: 10,
  },
  {
    id: "interview",
    icon: "H",
    name: "Ensimmäinen haastattelu",
    how: "Pääse haastatteluun",
    count: (g) => g.interviews,
    required: 1,
  },
  {
    id: "top",
    icon: "#1",
    name: "Paras hakija",
    how: "Sijoitu hakijoista ensimmäiseksi",
    count: (g) => g.top,
    required: 1,
  },
  { id: "offer", icon: "€", name: "Tarjous", how: "Saa työtarjous", count: (g) => g.offers, required: 1 },
];

/**
 * What Varusteet collects: effort badges, the preparation and steady pace first. The shields (lib/shields.ts) take
 * the place of "persist". Badges that reward one day's volume or other applicants' numbers (burst, bigwater) and
 * outcome badges (interview, top, offer) are only shown under "Aiemmat merkit" once earned, and opening one later is
 * not announced; a new interview or offer shows as XP and in the application's history instead. All of them stay
 * in GameState.badges.
 */
const ARCHIVED = ["burst", "bigwater", "interview", "top", "offer"];
export const COLLECTION_BADGES = BADGES.filter((b) => b.id !== "persist" && !ARCHIVED.includes(b.id));
export const ARCHIVED_BADGES = BADGES.filter((b) => ARCHIVED.includes(b.id));
/** The collection without the application count milestones (shown as the post series). */
export const EFFORT_BADGES = COLLECTION_BADGES.filter((b) => !APP_MILESTONES.some((m) => m.id === b.id));

/**
 * The application milestone to show: the next one with how far along it is, or the last one once all are reached.
 */
export function milestoneProgress(total: number): { milestone: Milestone; total: number; done: boolean } {
  const next = APP_MILESTONES.find((m) => total < m.required);
  return next
    ? { milestone: next, total, done: false }
    : { milestone: APP_MILESTONES[APP_MILESTONES.length - 1], total, done: true };
}

/** `days`: the active days (lib/pets.ts), which also count saved places and so do not come from `apps`. */
export function gameState(apps: Application[], goal: number, today: string, days: string[] = []): GameState {
  const perDay = new Map<string, number>();
  apps.forEach((a) => perDay.set(a.d, (perDay.get(a.d) ?? 0) + 1));
  const base = {
    total: apps.length,
    tailored: apps.filter((a) => a.cv.trim()).length,
    letters: apps.filter((a) => /saatekirje/i.test(a.att)).length,
    asked: apps.filter((a) => a.asked).length,
    no: apps.filter(hadRejection).length,
    quiet: apps.filter((a) => wentQuiet(a, today)).length,
    interviews: apps.filter(hadInterview).length,
    offers: apps.filter(hadOffer).length,
    top: apps.filter((a) => a.top).length,
    maxN: Math.max(0, ...apps.map((a) => a.n ?? 0)),
    maxDay: Math.max(0, ...perDay.values()),
    orgs: new Set(apps.map((a) => a.org.trim().toLowerCase())).size,
    weeks: weekStats(apps, goal, today),
    ...activity(apps),
    activeMonths: activeMonths(apps),
    activeDays: days.length,
    lastActive: days.at(-1) ?? "",
  };
  const r = XP_RULES;
  const xp =
    base.total * r.application +
    base.tailored * r.tailoredCv +
    base.letters * r.coverLetter +
    base.asked * r.inquiry +
    base.no * r.rejectionHandled +
    base.interviews * r.interview +
    base.offers * r.offer +
    base.weeks.met * r.fullWeek;
  return { ...base, xp, level: levelFor(xp), badges: BADGES.filter((b) => isEarned(b, base)).map((b) => b.id) };
}

/** Oma tahti: the weeks with a sent application, from the send dates alone (the weekly goal plays no part). */
function activity(apps: Application[]) {
  const weeks = [...new Set(apps.map((a) => weekKey(a.d)))].sort();
  return { activeWeeks: weeks.length, lastWeek: weeks.at(-1) ?? "" };
}

export interface XpPart {
  label: string;
  xp: number;
}
/** What one application is worth on its own (weekly bonuses come on top). Matches the sums in gameState(). */
type XpInput = Pick<Application, "cv" | "att" | "status"> & { events?: StageEvent[]; asked?: string };
export function xpParts(a: XpInput): XpPart[] {
  const r = XP_RULES;
  if (a.status === "todo") return [];
  const parts: XpPart[] = [{ label: "Hakemus", xp: r.application }];
  if (a.cv.trim()) parts.push({ label: "Räätälöity CV", xp: r.tailoredCv });
  if (/saatekirje/i.test(a.att)) parts.push({ label: "Saatekirje", xp: r.coverLetter });
  if (a.asked) parts.push({ label: "Kysyin tilannetta", xp: r.inquiry });
  if (hadRejection(a)) parts.push({ label: "Ei-valinta käsitelty", xp: r.rejectionHandled });
  if (hadInterview(a)) parts.push({ label: "Haastattelu", xp: r.interview });
  if (hadOffer(a)) parts.push({ label: "Tarjous", xp: r.offer });
  return parts;
}
export const xpForApp = (a: XpInput) => xpParts(a).reduce((s, p) => s + p.xp, 0);
/** What setting `status` adds to the stages an application has already reached (0 for one reached before). */
export const statusGain = (a: Pick<Application, "cv" | "att" | "events">, status: Status) =>
  xpForApp({ ...a, status, events: recordStatus(a.events, status, "") }) - xpForApp({ ...a, status: "wait" });
export const avgXpPerApp = (apps: Application[]) =>
  apps.length ? apps.reduce((s, a) => s + xpForApp(a), 0) / apps.length : XP_RULES.application;

/**
 * The week (its Monday, see weekKey) in which each earned badge was first reached, found by replaying the
 * applications day by day. A dated stage counts from its own day; an undated one (older data) from the
 * application's date. Shown with weekLabel().
 */
export function badgeWeeks(apps: Application[], goal: number, today: string): Record<string, string> {
  const out: Record<string, string> = {};
  const days = [...new Set(apps.flatMap((a) => [a.d, ...a.events.map((e) => e.d).filter((d) => d && d <= today)]))];
  for (const d of days.sort()) {
    const g = gameState(
      apps.filter((a) => a.d <= d).map((a) => asOf(a, d)),
      goal,
      d,
    );
    g.badges.forEach((id) => (out[id] ??= weekKey(d)));
  }
  gameState(apps, goal, today).badges.forEach((id) => (out[id] ??= weekKey(today)));
  return out;
}

export interface Celebration {
  title: string;
  text: string;
  confetti: 0 | 90 | 160;
  /** New badges of the active collection. */
  newBadges: string[];
  /** A shield this save unlocked. */
  shield?: Shield;
  /** A post item this save unlocked (more sent applications). */
  post?: PostItem;
  /** A background this save unlocked (a new month); the title names it when no shield or post item opened. */
  scene?: Scene;
  /** The pet stage this save reached; the title names it when nothing else opened. */
  pet?: PetStep;
}
/**
 * What to celebrate after a save changed the game state; null when nothing was gained. `saved` names what was
 * saved ("Merkitty haetuksi"), so the XP that came true reads with it.
 */
export function celebrationFor(before: GameState, after: GameState, saved = ""): Celebration | null {
  const gained = after.xp - before.xp;
  const shield = newlyUnlockedShield(before.no, after.no);
  const post = shield ? undefined : newlyUnlockedPost(before.total, after.total);
  const scene = newlyUnlockedScene(before.activeMonths, after.activeMonths);
  const pet = newPetStep(before.activeDays, after.activeDays);
  const newBadges = COLLECTION_BADGES.filter((b) => after.badges.includes(b.id) && !before.badges.includes(b.id));
  if (gained <= 0 && !shield && !post && !scene && !pet && !newBadges.length) return null;
  // A badge can open without XP (a send date corrected into another week): then the badge is the title.
  const badgeOnly = gained <= 0 && !shield && !post && !scene && !pet ? newBadges[0] : undefined;
  const lines: string[] = [];
  let big = false;
  const sceneText = scene ? `Uusi tausta: ${scene.name}` : "";
  if (scene) {
    if (shield || post) lines.push(sceneText);
    big = true;
  }
  if (pet) {
    if (shield || post || scene) lines.push(pet.stage.news);
    big = true;
  }
  if (after.level.n > before.level.n) {
    lines.push(`Taso ${after.level.n}: ${after.level.name}! Uusi varuste: ${avatarItem(after.level.n)}`);
    big = true;
  }
  // the milestone behind a new post item is said by the item's own title
  newBadges.forEach((b) => {
    if (b.id !== post?.milestone && b !== badgeOnly) lines.push(`Uusi saavutus: ${b.name}`);
    big = true;
  });
  if (after.weeks.met > before.weeks.met) {
    lines.push("Viikkotavoite täynnä!");
    big = true;
  }
  const interview = after.interviews > before.interviews;
  if (interview) {
    lines.push("Haastattelu! Hienoa työtä.");
    big = true;
  }
  // A rejection is met calmly: no confetti, whatever else the same save brought.
  const rejection = after.no > before.no;
  if (rejection && !big && !shield) lines.push("Ei-valinta käsitelty. Jokainen haku vie eteenpäin.");
  const xp = gained > 0 ? `+${gained} XP` : "";
  return {
    title: shield
      ? `${shield.name} avattu`
      : post
        ? unlockedTitle(post)
        : scene
          ? sceneText
          : pet
            ? pet.stage.news
            : badgeOnly
              ? `Uusi merkki: ${badgeOnly.name}`
              : [saved, xp].filter(Boolean).join(" · "),
    text: (shield || post || scene || pet || badgeOnly ? [saved, xp, ...lines] : lines).filter(Boolean).join(" · "),
    confetti: rejection || !big ? 0 : interview || after.level.n > before.level.n ? 160 : 90,
    newBadges: newBadges.map((b) => b.id),
    shield,
    post,
    scene,
    pet,
  };
}

export const ARM_WINDOW_MS = 8000;
/**
 * Celebrates only changes the viewer caused: arm() right before a save and done() when it settles. Once the server
 * has accepted the save (done(true)) and the confirmed game state (no write pending) has arrived, in either order,
 * it is compared with the confirmed state from before the save. A failed save (done(false)) shows nothing; earlier
 * data seen on the first load is never celebrated. A labelled save that gained nothing gets the label alone.
 */
export function celebrationWatch(now: () => number = Date.now) {
  let prev: GameState | null = null;
  // the save in progress: the confirmed state when it started, and what is known of it so far
  let armed = false;
  let armedAt = 0;
  let saved = "";
  let base: GameState | null = null;
  let ok = false;
  let after: GameState | null = null;
  const fire = (): Celebration | null => {
    if (!armed || !ok || !after) return null;
    const fresh = now() - armedAt <= ARM_WINDOW_MS;
    const [b, a, label] = [base, after, saved];
    armed = false;
    if (!fresh || !b) return null;
    // a save that gains nothing still says that it was saved
    return celebrationFor(b, a, label) ?? (label ? { title: label, text: "", confetti: 0, newBadges: [] } : null);
  };
  return {
    /** Call right before a save; `label` names it in the message, e.g. "Merkitty haetuksi". */
    arm(label = "") {
      armed = true;
      armedAt = now();
      saved = label;
      base = prev;
      ok = false;
      after = null;
    },
    /** Call when the save's promise settles: true once the server accepted it, false when it failed. */
    done(accepted: boolean): Celebration | null {
      if (!accepted) {
        armed = false;
        return null;
      }
      ok = true;
      return fire();
    },
    see(game: GameState, pending: boolean): Celebration | null {
      if (pending) return null;
      prev = game;
      if (!armed || game === base) return null; // the same state again, not the save's result
      after = game;
      return fire();
    },
  };
}
