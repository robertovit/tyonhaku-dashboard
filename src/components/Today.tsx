import { useCallback, useEffect, useId, useRef, useState } from "react";
import { fmtDate } from "../lib/dates";
import { avatarItem, statusGain, XP_RULES, type GameState } from "../lib/game";
import { deadlineBadge, inquiryMessage, LONG_WAIT_DAYS, QUIET_DAYS, URGENT_DAYS, waitLabel } from "../lib/labels";
import { interviewLabel, interviewLeaf, type UpcomingInterview } from "../lib/interviews";
import type { Application } from "../lib/model";
import type { Lantern } from "../lib/lanterns";
import type { Scene } from "../lib/scenes";
import { petSleeps, petStage, type Pet } from "../lib/pets";
import type { PostItem } from "../lib/post";
import type { Shield } from "../lib/shields";
import type { Followup } from "../lib/stats";
import { Avatar } from "./Avatar";
import { PetNow } from "./Pet";
import { SceneBanner } from "./Scene";
import { PixelIcon, type IconName } from "./Pixels";

/** Day box symbols drawn as pixel icons, so they match the pixel-font numbers. */
const GLYPHS: Record<string, IconName> = { "!": "bang", "✕": "cross", "∞": "infinity" };

export { URGENT_DAYS };

/**
 * Character sheet, kept small: the avatar (a button to Varusteet; the worn items show on it), "Hakija LVL 5" with the
 * envelope and the number of sent applications beside the level, the
 * XP meter to the next level (these in front of the chosen background, like a profile banner) and this week's applications against the goal, which the pencil changes in place.
 */
export function PlayerPanel({
  game,
  goal,
  canWrite,
  onGoal,
  shield,
  post,
  lantern,
  scene,
  pet,
  today,
  onShields,
}: {
  game: GameState;
  goal: number;
  canWrite: boolean;
  onGoal: (n: number) => Promise<void>;
  shield: Shield | undefined;
  post: PostItem | undefined;
  lantern: Lantern | undefined;
  scene: Scene | undefined;
  pet: Pet | undefined;
  today: string;
  onShields: () => void;
}) {
  const L = game.level;
  const pct = Math.min(100, ((game.xp - L.from) / (L.to - L.from)) * 100);
  const prevLevel = useRef(L.n);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (L.n > prevLevel.current) setBump(Date.now());
    prevLevel.current = L.n;
  }, [L.n]);
  const missing = L.to - game.xp;
  const sent = game.weeks.thisWeek;
  const worn = [avatarItem(L.n), shield?.name, post?.name, lantern?.name, scene?.name]
    .filter(Boolean)
    .join(", ")
    .toLowerCase();
  return (
    <section className="frame player" aria-labelledby="playerH">
      <div className={`player-top${scene ? " on-scene" : ""}`}>
        {scene && <SceneBanner id={scene.id} />}
        <button
          type="button"
          className={`av-box${bump ? " up" : ""}`}
          key={bump}
          aria-label={`Hahmo tasolla ${L.n}: ${worn}. Avaa varusteet`}
          title="Varusteet"
          onClick={onShields}
        >
          <Avatar level={L.n} shield={shield?.id} post={post?.id} lantern={lantern?.id} onScene={!!scene} />
        </button>
        <div className="player-main">
          <h2 id="playerH" className="player-title">
            Hakija{" "}
            <span className="player-stats">
              <span className="lvl">LVL {L.n}</span>
              <span className="player-sent pix" title="Hakemuksia yhteensä">
                <PixelIcon name="mail" />
                <span className="sr-only">Hakemuksia yhteensä</span> {game.total}
              </span>
            </span>
          </h2>
          <div className="xpbar-wrap">
            <div
              className="xpbar"
              role="progressbar"
              aria-label={`Taso ${L.n}, ${L.name}, ${game.xp} XP`}
              aria-valuemin={L.from}
              aria-valuemax={L.to}
              aria-valuenow={game.xp}
              aria-valuetext={`${missing} XP tasolle ${L.n + 1}`}
            >
              <XpBar pct={pct} />
            </div>
            {pet && <PetSpot pet={pet} days={game.activeDays} lastDay={game.lastActive} today={today} />}
          </div>
          <span className="xp-text pix">
            {missing} XP tasolle {L.n + 1}
          </span>
        </div>
      </div>
      <WeekGoal sent={sent} goal={goal} canWrite={canWrite} onGoal={onGoal} />
    </section>
  );
}

/** The pet standing on the XP bar. A tap pets it: it hops, unless it is asleep. */
function PetSpot({ pet, days, lastDay, today }: { pet: Pet; days: number; lastDay: string; today: string }) {
  const [hops, setHops] = useState(0);
  const asleep = petSleeps(lastDay, today);
  const stage = pet.stages[petStage(pet, days)].name.toLowerCase();
  return (
    <button
      type="button"
      className="pet-spot"
      aria-label={`${pet.name}, ${stage}${asleep ? ", nukkuu" : ""}. Silitä`}
      onClick={() => !asleep && setHops((n) => n + 1)}
    >
      <span key={hops} className={hops ? "hop" : undefined}>
        <PetNow pet={pet} days={days} lastDay={lastDay} today={today} />
      </span>
    </button>
  );
}

// The XP bar on the avatar's pixel grid: a frame with stepped corners, a star, then slanted blocks that fill
// left to right (the block being filled is cut at the exact share). Units are pixels of the drawing.
const XP_W = 121;
const XP_H = 13;
const SEGS = 8;
const SEG = { x0: 12, w: 11, gap: 2, slant: 3, top: 3, mid: 7, bottom: 10 };
const STAR = ["...0...", "..000..", "0000000", ".00000.", "..000..", ".00.00.", ".0...0."];
const FRAME_PX: [number, number, number, number][] = [
  [3, 0, XP_W - 6, 1],
  [3, XP_H - 1, XP_W - 6, 1],
  [0, 3, 1, XP_H - 6],
  [XP_W - 1, 3, 1, XP_H - 6],
  ...[1, XP_W - 2].flatMap((x) => [
    [x, 2, 1, 1] as [number, number, number, number],
    [x, XP_H - 3, 1, 1] as [number, number, number, number],
  ]),
  ...[2, XP_W - 3].flatMap((x) => [
    [x, 1, 1, 1] as [number, number, number, number],
    [x, XP_H - 2, 1, 1] as [number, number, number, number],
  ]),
];
const pts = (p: [number, number][]) => p.map(([x, y]) => `${x},${y}`).join(" ");

function XpBar({ pct }: { pct: number }) {
  const clip = useId();
  const { x0, w, gap, slant, top, mid, bottom } = SEG;
  const filled = (pct / 100) * SEGS;
  const full = Math.floor(filled);
  const at = (y: number) => (slant * (bottom - y)) / (bottom - top);
  return (
    <svg viewBox={`0 0 ${XP_W} ${XP_H}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      <g className="xp-well">
        <rect x={3} y={1} width={XP_W - 6} height={XP_H - 2} />
        <rect x={1} y={3} width={XP_W - 2} height={XP_H - 6} />
        <rect x={2} y={2} width={XP_W - 4} height={XP_H - 4} />
      </g>
      <g className="xp-frame">
        {FRAME_PX.map(([x, y, rw, rh], i) => (
          <rect key={i} x={x} y={y} width={rw} height={rh} />
        ))}
      </g>
      <g className="xp-star">
        {STAR.flatMap((row, y) =>
          [...row].map((c, x) =>
            c === "0" ? <rect key={`${x}-${y}`} x={3 + x} y={3 + y} width={1} height={1} /> : null,
          ),
        )}
      </g>
      {full < SEGS && filled > full && (
        <clipPath id={clip}>
          <rect x={x0 + full * (w + gap)} y={0} width={(filled - full) * (w + slant)} height={XP_H} />
        </clipPath>
      )}
      {Array.from({ length: SEGS }, (_, i) => {
        const bx = x0 + i * (w + gap);
        const o = at(mid);
        const upper = pts([
          [bx + slant, top],
          [bx + w + slant, top],
          [bx + w + o, mid],
          [bx + o, mid],
        ]);
        const lower = pts([
          [bx + o, mid],
          [bx + w + o, mid],
          [bx + w, bottom],
          [bx, bottom],
        ]);
        const fill = (
          <>
            <polygon className="xp-on" points={upper} />
            <polygon className="xp-shade" points={lower} />
          </>
        );
        return (
          <g key={i}>
            {i >= full && (
              <polygon
                className="xp-off"
                points={pts([
                  [bx + slant, top],
                  [bx + w + slant, top],
                  [bx + w, bottom],
                  [bx, bottom],
                ])}
              />
            )}
            {i < full ? fill : i === full && filled > full ? <g clipPath={`url(#${clip})`}>{fill}</g> : null}
          </g>
        );
      })}
    </svg>
  );
}

/** "1 / 3 hakemusta tällä viikolla"; the pencil turns the goal into a number field until it is saved or Esc. */
function WeekGoal({
  sent,
  goal,
  canWrite,
  onGoal,
}: {
  sent: number;
  goal: number;
  canWrite: boolean;
  onGoal: (n: number) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(String(goal));
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const penRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  useEffect(() => {
    if (editing) inputRef.current?.select();
    else if (refocus.current) penRef.current?.focus();
    refocus.current = false;
  }, [editing]);
  const close = () => {
    refocus.current = true;
    setEditing(false);
  };
  const v = Math.round(Number(draft));
  const valid = draft !== "" && v >= 1 && v <= 50;
  const save = async () => {
    if (!valid) return;
    if (v === goal) return close();
    setSaving(true);
    try {
      await onGoal(v);
      close();
    } finally {
      setSaving(false);
    }
  };
  if (editing)
    return (
      <form
        className="player-foot goalin"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label htmlFor="goalInput">Tavoite / vko</label>
        <input
          id="goalInput"
          ref={inputRef}
          type="number"
          min={1}
          max={50}
          inputMode="numeric"
          value={draft}
          aria-invalid={!valid || undefined}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && (e.preventDefault(), close())}
        />
        <button type="submit" className="linkbtn" disabled={saving || !valid}>
          {saving ? "Tallennetaan…" : "Tallenna"}
        </button>
        <button type="button" className="linkbtn" disabled={saving} onClick={close}>
          Peru
        </button>
      </form>
    );
  return (
    <p className="player-foot">
      <span>
        <b className="pix">
          {sent} / {goal}
        </b>{" "}
        {goal === 1 ? "hakemus" : "hakemusta"} tällä viikolla
      </span>
      {canWrite && (
        <button
          type="button"
          ref={penRef}
          className="icon-btn"
          aria-label={`Muuta viikkotavoitetta (nyt ${goal})`}
          title="Muuta viikkotavoitetta"
          onClick={() => {
            setDraft(String(goal));
            setEditing(true);
          }}
        >
          <PixelIcon name="pencil" />
        </button>
      )}
    </p>
  );
}

/** How many follow-ups the Seurattavat haut list shows before "Näytä kaikki". */
export const QUESTS_SHOWN = 3;

/**
 * Focus after a quick action that can take a row off a list: once the saved row has left, focus moves to the row
 * that took its place (or the one before, or the heading when the list is empty). Rows carry `data-row`. When
 * nothing was saved, focus stays where it is (a dialog gives it back to the button that opened it).
 */
function useRefocus(ids: string[], onMoved?: () => void) {
  const listRef = useRef<HTMLUListElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const [pending, setPending] = useState<{ id: string; order: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!pending || ids.includes(pending.id)) return;
    setPending(null);
    const row = (id: string) => listRef.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"]`);
    const i = pending.order.indexOf(pending.id);
    const next = [...pending.order.slice(i + 1), ...pending.order.slice(0, i).reverse()].map(row).find(Boolean);
    onMoved?.();
    (next ?? headRef.current)?.focus();
  }, [pending, ids, onMoved]);
  const run = async (id: string, act: () => Promise<boolean>) => {
    const order = ids;
    setBusy(true);
    const saved = await act();
    setBusy(false);
    if (saved) setPending({ id, order });
  };
  return { listRef, headRef, run, busy };
}

/**
 * Follow-ups: applications with no answer for three weeks, the longest wait first, three at a time. A row is the day
 * box (days waited, filled from six weeks, grey from three months), employer and role, and on a wide screen where the
 * wait counts from; it opens its details and actions right under it, like Tallennetut paikat. The main action is
 * "Kysyin tilannetta" (records the day, returns the row in two weeks, with a message to copy); from three months it is
 * "Kirjaa hylkäys", which opens the short status dialog with the rejection chosen, so the day it came can be set.
 */
export function QuestPanel({
  due,
  snoozed,
  canWrite,
  onReject,
  onSnooze,
  onAsk,
  onEdit,
}: {
  due: Followup[];
  snoozed: Followup[];
  canWrite: boolean;
  /** Resolve to whether something was saved. */
  onReject: (a: Application) => Promise<boolean>;
  onSnooze: (a: Application) => Promise<boolean>;
  onAsk: (a: Application) => Promise<boolean>;
  onEdit: (a: Application) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [tplId, setTplId] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const ids = due.map((f) => f.app.id);
  const closeRow = useCallback(() => setOpenId(null), []);
  const { listRef, headRef, run, busy } = useRefocus(ids, closeRow);
  const shown = all ? due : due.slice(0, QUESTS_SHOWN);
  // A rejection already in the history earns nothing again.
  const gain = (a: Application) => statusGain(a, "no");
  const when = (f: Followup) => `${f.since === f.app.d ? "Haettu" : "Haku päättyi"} ${fmtDate(f.since)}`;
  return (
    <section className="frame" aria-labelledby="questH">
      <div className="ph">
        <h2 id="questH" ref={headRef} tabIndex={-1}>
          Seurattavat haut
        </h2>
        {due.length > 0 && (
          <span className="count" aria-label={`${due.length} seurattavaa`}>
            {due.length}
          </span>
        )}
      </div>
      {due.length === 0 ? (
        <p className="sub">Ei seurattavia. Kaikki odottavat haut on käyty läpi.</p>
      ) : (
        <ul className="q-list" ref={listRef}>
          {shown.map((f) => {
            const open = f.app.id === openId;
            const panel = `q-${f.app.id}`;
            const quiet = f.days >= QUIET_DAYS;
            const box = quiet ? " quiet" : f.days >= LONG_WAIT_DAYS ? " long" : "";
            // a grey box says it all: no date or note beside it, only the screen reader hears why
            const notes = f.app.asked ? [`kysyit tilannetta ${fmtDate(f.app.asked)}`] : [];
            return (
              <li key={f.app.id} className={open ? "open" : undefined}>
                <button
                  type="button"
                  className="q-item box-row"
                  data-row={f.app.id}
                  aria-expanded={open}
                  aria-controls={panel}
                  onClick={() => {
                    setOpenId(open ? null : f.app.id);
                    setTplId(null);
                  }}
                >
                  <span
                    className={`day-box wait${box}`}
                    aria-hidden="true"
                    title={quiet ? "Ei vastausta yli 3 kuukauteen" : undefined}
                  >
                    <b className="pix">{f.days}</b>
                    <small>pv</small>
                  </span>
                  <span className="what">
                    <b>{f.app.org}</b>
                    {f.app.role && (
                      <span className="role">
                        <span className="sep"> · </span>
                        {f.app.role}
                      </span>
                    )}
                  </span>
                  <span className="box-when none">
                    {!quiet && when(f)}
                    <span className="vh">
                      {!quiet && " · "}
                      {waitLabel(f.days).toLowerCase()}
                      {quiet && " · ei vastausta yli 3 kuukauteen"}
                    </span>
                  </span>
                  <PixelIcon name={open ? "down" : "right"} />
                </button>
                {open && (
                  <div className="q-detail box-detail" id={panel} role="group" aria-label={`Toiminnot: ${f.app.org}`}>
                    <span className="sub">
                      <span className="box-date" aria-hidden="true">
                        {waitLabel(f.days)}
                        {!quiet && ` · ${when(f).toLowerCase()}`}
                        {(notes.length > 0 || f.app.url) && " · "}
                      </span>
                      {notes.map((n, i) => (
                        <span key={n}>
                          {i > 0 && " · "}
                          {n}
                        </span>
                      ))}
                      {notes.length > 0 && f.app.url && " · "}
                      {f.app.url && (
                        <a href={f.app.url} target="_blank" rel="noopener">
                          ilmoitus ↗
                        </a>
                      )}
                    </span>
                    {canWrite ? (
                      <div className="q-actions">
                        <button
                          type="button"
                          className={quiet ? "btn" : "btn sel"}
                          disabled={busy}
                          onClick={() => void run(f.app.id, () => onAsk(f.app))}
                        >
                          Kysyin tilannetta {!f.app.asked && <span className="xp">+{XP_RULES.inquiry} XP</span>}
                        </button>
                        <button
                          type="button"
                          className="btn"
                          disabled={busy}
                          onClick={() => void run(f.app.id, () => onSnooze(f.app))}
                        >
                          Muistuta 2 viikon päästä
                        </button>
                        <button
                          type="button"
                          className={quiet ? "btn sel" : "btn"}
                          disabled={busy}
                          onClick={() => void run(f.app.id, () => onReject(f.app))}
                        >
                          Kirjaa hylkäys {gain(f.app) > 0 && <span className="xp">+{gain(f.app)} XP</span>}
                        </button>
                        <button type="button" className="btn" onClick={() => onEdit(f.app)}>
                          Muokkaa
                        </button>
                      </div>
                    ) : (
                      <span className="sub">Vain luku</span>
                    )}
                    <InquiryTemplate
                      app={f.app}
                      open={tplId === f.app.id}
                      onToggle={() => setTplId(tplId === f.app.id ? null : f.app.id)}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {due.length > QUESTS_SHOWN && (
        <button
          type="button"
          className="btn more"
          aria-expanded={all}
          onClick={() => {
            if (all && !due.slice(0, QUESTS_SHOWN).some((f) => f.app.id === openId)) setOpenId(null);
            setAll(!all);
          }}
        >
          {all ? "▲ Näytä vähemmän" : `▼ Näytä kaikki (${due.length})`}
        </button>
      )}
      {snoozed.length > 0 && (
        <p className="snoozed">
          Muistutus myöhemmin: {snoozed.map(({ app }) => `${app.org} (${fmtDate(app.snoozeUntil)})`).join(", ")}
        </p>
      )}
    </section>
  );
}

/** "Viestipohja kyselyyn": a message to copy for asking how the search is going. */
function InquiryTemplate({ app, open, onToggle }: { app: Application; open: boolean; onToggle: () => void }) {
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const id = useId();
  const text = inquiryMessage(app);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(""), 2500);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <div className="inquiry">
      <button type="button" className="linkbtn" aria-expanded={open} aria-controls={id} onClick={onToggle}>
        {open ? "▲ Piilota viestipohja" : "▼ Viestipohja kyselyyn"}
      </button>
      {open && (
        <div className="inquiry-box" id={id}>
          <p>{text}</p>
          <div className="inquiry-copy">
            <button
              type="button"
              className="btn sm"
              onClick={() =>
                navigator.clipboard?.writeText(text).then(
                  () => setCopied("ok"),
                  () => setCopied("fail"),
                ) ?? setCopied("fail")
              }
            >
              Kopioi viesti
            </button>
            <span role="status" className="sub">
              {copied === "ok" ? "Kopioitu" : copied === "fail" ? "Kopiointi ei onnistunut. Valitse teksti itse." : ""}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export interface TodoItem {
  app: Application;
  deadline: string | null;
  daysLeft: number | null;
}
/** How many interviews Tulevat haastattelut shows before "Näytä kaikki". */
export const INTERVIEWS_SHOWN = 3;

/**
 * Tulevat haastattelut: applications at the interview stage with a time, soonest first, three at a time. A row is a
 * calendar leaf (weekday and day, lime today), employer, and the time with the role (on a wide screen the role beside
 * the employer and the time on the right); it opens like the other Today lists. "Siirrä" opens the time in the short
 * status dialog; "Peru" (confirmed) clears the time and keeps the status and history, since the invitation came. A
 * passed interview stays at the top with a dashed "OLI" leaf and asks how it went ("Päivitä tila").
 */
export function InterviewPanel({
  items,
  today,
  canWrite,
  onMove,
  onCancel,
  onStatus,
  onEdit,
}: {
  items: UpcomingInterview[];
  today: string;
  canWrite: boolean;
  /** Resolve to whether something was saved. */
  onMove: (a: Application) => Promise<boolean>;
  onCancel: (a: Application) => Promise<boolean>;
  onStatus: (a: Application) => Promise<boolean>;
  onEdit: (a: Application) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const closeRow = useCallback(() => setOpenId(null), []);
  const { listRef, headRef, run, busy } = useRefocus(
    items.map((x) => x.app.id),
    closeRow,
  );
  const [confirm, setConfirm] = useState<string | null>(null);
  const [seen, setSeen] = useState(items.length > 0);
  if (items.length && !seen) setSeen(true);
  if (!seen) return null;
  const shown = all ? items : items.slice(0, INTERVIEWS_SHOWN);
  return (
    <section className="frame" aria-labelledby="intH">
      <div className="ph">
        <h2 id="intH" ref={headRef} tabIndex={-1}>
          Tulevat haastattelut
        </h2>
        {items.length > 0 && (
          <span className="count" aria-label={`${items.length} ${items.length === 1 ? "haastattelu" : "haastattelua"}`}>
            {items.length}
          </span>
        )}
      </div>
      {!items.length && <p className="sub">Ei tulevia haastatteluja.</p>}
      <ul className="q-list interviews" ref={listRef}>
        {shown.map(({ app: a, at, past }) => {
          const open = a.id === openId;
          const panel = `i-${a.id}`;
          const leaf = interviewLeaf(at, today);
          const isToday = !past && at.slice(0, 10) === today;
          const tone = past ? " past" : isToday ? " urgent" : "";
          // visible on a wide screen; the phone shows the time on the second line instead
          const when = past ? `Oli ${interviewLabel(at, today).slice(4)} · miten meni?` : leaf.time;
          const second = past ? "Miten meni?" : [leaf.time, a.role].filter(Boolean).join(" · ");
          return (
            <li key={a.id} className={open ? "open" : undefined}>
              <button
                type="button"
                className="q-item box-row"
                data-row={a.id}
                aria-expanded={open}
                aria-controls={panel}
                onClick={() => {
                  setOpenId(open ? null : a.id);
                  setConfirm(null);
                }}
              >
                <span className={`day-box leaf${tone}`} aria-hidden="true">
                  <small>{leaf.top}</small>
                  <b className="pix">{leaf.day}</b>
                </span>
                <span className="what">
                  <b>{a.org}</b>
                  {a.role && (
                    <span className="role int-wide">
                      <span className="sep"> · </span>
                      {a.role}
                    </span>
                  )}
                  {second && (
                    <span className={`role int-narrow${tone}`} aria-hidden="true">
                      {second}
                    </span>
                  )}
                  {a.role && <span className="vh int-narrow-name">, {a.role}</span>}
                </span>
                <span className={`box-when${tone}`}>
                  <span aria-hidden="true">{when}</span>
                  <span className="vh">
                    {" "}
                    · haastattelu {interviewLabel(at, today)}
                    {past && ", miten meni?"}
                  </span>
                </span>
                <PixelIcon name={open ? "down" : "right"} />
              </button>
              {open && (
                <div className="q-detail box-detail" id={panel} role="group" aria-label={`Toiminnot: ${a.org}`}>
                  {a.url && (
                    <span className="sub">
                      <a href={a.url} target="_blank" rel="noopener">
                        ilmoitus ↗
                      </a>
                    </span>
                  )}
                  {canWrite ? (
                    <div className="q-actions">
                      {past ? (
                        <button
                          type="button"
                          className="btn sel"
                          disabled={busy}
                          onClick={() => void run(a.id, () => onStatus(a))}
                        >
                          Päivitä tila
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn sel"
                          disabled={busy}
                          onClick={() => void run(a.id, () => onMove(a))}
                        >
                          Siirrä
                        </button>
                      )}
                      <button
                        type="button"
                        className={`btn${confirm === a.id ? " danger confirm" : ""}`}
                        disabled={busy}
                        onClick={() => {
                          if (confirm !== a.id) return setConfirm(a.id);
                          setConfirm(null);
                          void run(a.id, () => onCancel(a));
                        }}
                        onBlur={() => setConfirm((c) => (c === a.id ? null : c))}
                      >
                        {confirm === a.id ? "Vahvista peruutus" : past ? "Poista listalta" : "Peru"}
                      </button>
                      <button type="button" className="btn" onClick={() => onEdit(a)}>
                        Muokkaa
                      </button>
                    </div>
                  ) : (
                    <span className="sub">Vain luku</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {items.length > INTERVIEWS_SHOWN && (
        <button
          type="button"
          className="btn more"
          aria-expanded={all}
          onClick={() => {
            if (all && !items.slice(0, INTERVIEWS_SHOWN).some((x) => x.app.id === openId)) setOpenId(null);
            setAll(!all);
          }}
        >
          {all ? "▲ Näytä vähemmän" : `▼ Näytä kaikki (${items.length})`}
        </button>
      )}
    </section>
  );
}

/** How many saved places Tallennetut paikat shows before "Näytä kaikki". */
export const TODOS_SHOWN = 3;

/**
 * Saved places not applied for yet, soonest deadline first, three at a time: marking one applied lifts the next into
 * view. A row is the day box (days left), employer and role, and on a wide screen the deadline; it opens like the
 * follow-ups, with the links as framed buttons on the left and "Merkitse haetuksi" / "Muokkaa" / a red trash can (pressed
 * twice: it grows to "Vahvista poisto" over its neighbor, so nothing moves) on the right. The XP shows after the save.
 */
export function TodoPanel({
  items,
  canWrite,
  onApply,
  onEdit,
  onDelete,
}: {
  items: TodoItem[];
  canWrite: boolean;
  /** Resolves to whether the place was marked as applied. */
  onApply: (a: Application) => Promise<boolean>;
  onEdit: (a: Application) => void;
  /** Resolves to whether the place was deleted. */
  onDelete: (a: Application) => Promise<boolean>;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  /** The row whose "Poista" was pressed once: the second press deletes, like in the edit dialog. */
  const [confirm, setConfirm] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const closeRow = useCallback(() => setOpenId(null), []);
  const { listRef, headRef, run, busy } = useRefocus(
    items.map((t) => t.app.id),
    closeRow,
  );
  // Shown once there has been something to show, so focus has a place when the last one is marked applied.
  const [seen, setSeen] = useState(items.length > 0);
  if (items.length && !seen) setSeen(true);
  if (!seen) return null;
  const shown = all ? items : items.slice(0, TODOS_SHOWN);
  return (
    <section className="frame" aria-labelledby="todoH">
      <div className="ph">
        <h2 id="todoH" ref={headRef} tabIndex={-1}>
          Tallennetut paikat
        </h2>
        {items.length > 0 && (
          <span className="count" aria-label={`${items.length} tallennettua`}>
            {items.length}
          </span>
        )}
      </div>
      {!items.length && <p className="sub">Ei tallennettuja paikkoja. Kaikki on haettu.</p>}
      <ul className="q-list saved-list" ref={listRef}>
        {shown.map((t) => {
          const { app } = t;
          const open = app.id === openId;
          const panel = `t-${app.id}`;
          const badge = deadlineBadge(app.end, t.deadline, t.daysLeft, app.type === "open");
          return (
            <li key={app.id} className={open ? "open" : undefined}>
              <button
                type="button"
                className="q-item box-row"
                data-row={app.id}
                aria-expanded={open}
                aria-controls={panel}
                onClick={() => setOpenId(open ? null : app.id)}
              >
                <span className={`day-box ${badge.tone}`} aria-hidden="true">
                  {GLYPHS[badge.big] ? <PixelIcon name={GLYPHS[badge.big]} /> : <b className="pix">{badge.big}</b>}
                  <small>{badge.unit}</small>
                </span>
                <span className="what">
                  <b>{app.org}</b>
                  {app.role && (
                    <span className="role">
                      <span className="sep"> · </span>
                      {app.role}
                    </span>
                  )}
                </span>
                <span className={`box-when ${badge.tone}`}>{badge.when}</span>
                <PixelIcon name={open ? "down" : "right"} />
              </button>
              {open && (
                <div className="q-detail box-detail" id={panel} role="group" aria-label={`Toiminnot: ${app.org}`}>
                  <span className="sub box-date" aria-hidden="true">
                    {badge.when}
                  </span>
                  {(app.url || app.links.length > 0) && (
                    <span className="q-links">
                      {app.url && (
                        <a className="btn" href={app.url} target="_blank" rel="noopener">
                          Ilmoitus ↗
                        </a>
                      )}
                      {app.links.map((l, i) => (
                        <a key={l} className="btn" href={l} target="_blank" rel="noopener">
                          {i + 2}. linkki ↗
                        </a>
                      ))}
                    </span>
                  )}
                  {canWrite ? (
                    <div className="q-actions todo-actions">
                      <button
                        type="button"
                        className="btn sel"
                        disabled={busy}
                        onClick={() => void run(app.id, () => onApply(app))}
                      >
                        Merkitse haetuksi
                      </button>
                      <button type="button" className="btn" onClick={() => onEdit(app)}>
                        Muokkaa
                      </button>
                      <span className="end trash">
                        <button
                          type="button"
                          className={`btn danger${confirm === app.id ? " confirm" : ""}`}
                          aria-label={confirm === app.id ? undefined : "Poista"}
                          title={confirm === app.id ? undefined : "Poista"}
                          disabled={busy}
                          onClick={() => {
                            if (confirm !== app.id) return setConfirm(app.id);
                            setConfirm(null);
                            void run(app.id, () => onDelete(app));
                          }}
                          onBlur={() => setConfirm((c) => (c === app.id ? null : c))}
                        >
                          {confirm === app.id ? "Vahvista poisto" : <PixelIcon name="trash" />}
                        </button>
                      </span>
                    </div>
                  ) : (
                    <span className="sub">Vain luku</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {items.length > TODOS_SHOWN && (
        <button
          type="button"
          className="btn more"
          aria-expanded={all}
          onClick={() => {
            if (all && !items.slice(0, TODOS_SHOWN).some((t) => t.app.id === openId)) setOpenId(null);
            setAll(!all);
          }}
        >
          {all ? "▲ Näytä vähemmän" : `▼ Näytä kaikki (${items.length})`}
        </button>
      )}
    </section>
  );
}
