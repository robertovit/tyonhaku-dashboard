import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { weekKey, weekLabel } from "../lib/dates";
import {
  ARCHIVED_BADGES,
  avatarItem,
  badgeProgress,
  EFFORT_BADGES,
  milestoneProgress,
  type Badge,
  type GameState,
} from "../lib/game";
import { LANTERNS, nextLantern, quietText, type Lantern, type LanternId } from "../lib/lanterns";
import { daysText, nextPetStep, petStage, PETS, type Pet, type PetId } from "../lib/pets";
import { POST_ITEMS, sentText, type PostItem, type PostItemId } from "../lib/post";
import { monthsText, nextScene, SCENES, type Scene, type SceneId } from "../lib/scenes";
import { nextShield, rejectionsText, SHIELDS, type Shield, type ShieldId } from "../lib/shields";
import { Avatar } from "./Avatar";
import { LanternIcon } from "./Lantern";
import { PetNow, PetSprite } from "./Pet";
import { PixelIcon } from "./Pixels";
import { PostIcon } from "./Post";
import { SceneBanner, SceneIcon } from "./Scene";
import { ShieldIcon } from "./Shield";

/** "Ansaittu vko 37", "Ansaittu vko 53/2026" (another year) or "Ansaittu tällä viikolla". */
const earnedText = (week: string | undefined, today: string) =>
  !week ? "Ansaittu" : week === weekKey(today) ? "Ansaittu tällä viikolla" : `Ansaittu ${weekLabel(week, today)}`;

/**
 * Varusteet: five gear slots that work the same way, the shields (from recorded rejections), the post series
 * (from sent applications), the lanterns (from applications left without an answer) and the backgrounds (from months
 * with a sent application), and the pet (from active days, growing in stages). Pick an item to preview it on the character, confirm with the button on its card; a
 * locked one can be previewed too and shows how far it is. Then the other effort badges and, folded away, the
 * earlier badges.
 */
export function GearView({
  game,
  fresh,
  freshShield,
  freshPost,
  freshLantern,
  freshScene,
  freshPet,
  weeks,
  today,
  shield,
  post,
  lantern,
  scene,
  pet,
  onShield,
  onPost,
  onLantern,
  onScene,
  onPet,
}: {
  game: GameState;
  fresh: string[];
  freshShield: ShieldId | undefined;
  freshPost: PostItemId | undefined;
  freshLantern: LanternId | undefined;
  freshScene: SceneId | undefined;
  freshPet: PetId | undefined;
  /** The week (its Monday) each earned badge was reached, from badgeWeeks(). */
  weeks: Record<string, string>;
  today: string;
  shield: Shield | undefined;
  post: PostItem | undefined;
  lantern: Lantern | undefined;
  scene: Scene | undefined;
  pet: Pet | undefined;
  onShield: (id: ShieldId | null) => void;
  onPost: (id: PostItemId | null) => void;
  onLantern: (id: LanternId | null) => void;
  onScene: (id: SceneId | null) => void;
  onPet: (id: PetId | null) => void;
}) {
  const L = game.level.n;
  const next = nextShield(game.no);
  const nextLight = nextLantern(game.quiet);
  const nextBack = nextScene(game.activeMonths);
  const nextPet = nextPetStep(game.activeDays);
  const petOf = (id: PetId) => PETS.find((p) => p.id === id)!;
  const stageOf = (p: Pet) => petStage(p, game.activeDays);
  const { milestone, total, done } = milestoneProgress(game.total);
  return (
    <>
      <Armory
        slot="shield"
        title="Kilvet"
        sub={
          next
            ? `Seuraavaksi ${next.name} · ${game.no} / ${rejectionsText(next.required)}`
            : `Kaikki ansaittu · ${rejectionsText(game.no)} kirjattu`
        }
        items={SHIELDS}
        count={game.no}
        worn={shield}
        fresh={freshShield}
        onEquip={onShield}
        art={(id) => <ShieldIcon id={id} />}
        avatar={(id) => <Avatar level={L} shield={id} post={post?.id} lantern={lantern?.id} />}
        need={rejectionsText}
        earnedAs={() => "Ansaittu"}
        level={L}
        meter={
          next && (
            <SlotMeter label={`Seuraava kilpi: ${rejectionsText(next.required)}`} have={game.no} need={next.required} />
          )
        }
      />
      <Armory
        slot="post"
        title="Postisarja"
        sub={
          done
            ? `Kaikki ansaittu · ${sentText(total)} lähetetty`
            : `Seuraavaksi ${POST_ITEMS.find((p) => p.milestone === milestone.id)!.name} · ${total} / ${sentText(milestone.required)}`
        }
        items={POST_ITEMS}
        count={game.total}
        worn={post}
        fresh={freshPost}
        onEquip={onPost}
        art={(id) => <PostIcon id={id} />}
        avatar={(id) => <Avatar level={L} shield={shield?.id} post={id} lantern={lantern?.id} />}
        need={(n) => sentText(n)}
        earnedAs={(it) => earnedText(weeks[(it as PostItem).milestone], today)}
        level={L}
        meter={
          !done && (
            <SlotMeter
              label={`Seuraava postiesine: ${sentText(milestone.required)}`}
              have={total}
              need={milestone.required}
            />
          )
        }
      />
      <Armory
        slot="lantern"
        title="Lyhdyt"
        sub={
          nextLight
            ? `Seuraavaksi ${nextLight.name} · ${game.quiet} / ${quietText(nextLight.required)}`
            : `Kaikki ansaittu · ${quietText(game.quiet)}`
        }
        items={LANTERNS}
        count={game.quiet}
        worn={lantern}
        fresh={freshLantern}
        onEquip={onLantern}
        art={(id) => <LanternIcon id={id} />}
        avatar={(id) => <Avatar level={L} shield={shield?.id} post={post?.id} lantern={id} />}
        need={quietText}
        earnedAs={() => "Ansaittu"}
        level={L}
        meter={
          nextLight && (
            <SlotMeter
              label={`Seuraava lyhty: ${quietText(nextLight.required)}`}
              have={game.quiet}
              need={nextLight.required}
            />
          )
        }
      />
      <Armory
        slot="scene"
        title="Taustat"
        sub={
          nextBack
            ? `Seuraavaksi ${nextBack.name} · ${game.activeMonths} / ${monthsText(nextBack.required)}`
            : `Kaikki ansaittu · ${monthsText(game.activeMonths)}`
        }
        items={SCENES}
        count={game.activeMonths}
        worn={scene}
        fresh={freshScene}
        onEquip={onScene}
        art={(id) => <SceneIcon id={id} />}
        avatar={(id) => (
          <>
            {id && <SceneBanner id={id} />}
            <Avatar level={L} shield={shield?.id} post={post?.id} lantern={lantern?.id} onScene={!!id} />
          </>
        )}
        need={monthsText}
        earnedAs={() => "Ansaittu"}
        level={L}
        meter={
          nextBack && (
            <SlotMeter
              label={`Seuraava tausta: ${monthsText(nextBack.required)}`}
              have={game.activeMonths}
              need={nextBack.required}
            />
          )
        }
      />
      <Armory
        slot="pet"
        title="Lemmikki"
        sub={
          nextPet
            ? `Seuraavaksi ${nextPet.stage.goal} · ${game.activeDays} / ${daysText(nextPet.stage.at)}`
            : `Kaikki täysikasvuisia · ${daysText(game.activeDays)}`
        }
        items={PETS}
        count={game.activeDays}
        worn={pet}
        fresh={freshPet}
        onEquip={onPet}
        art={(id) => <PetSprite id={id} stage={Math.max(0, stageOf(petOf(id)))} />}
        avatar={(id) =>
          id && (
            <span className={stageOf(petOf(id)) < 0 ? "pet-unknown" : undefined}>
              <PetNow pet={petOf(id)} days={game.activeDays} lastDay={game.lastActive} today={today} />
            </span>
          )
        }
        need={daysText}
        earnedAs={(p) => p.stages[stageOf(p)].name}
        level={L}
        meter={
          nextPet && (
            <SlotMeter
              label={`Seuraavaksi ${nextPet.stage.goal}: ${daysText(nextPet.stage.at)}`}
              have={game.activeDays}
              need={nextPet.stage.at}
            />
          )
        }
      />
      <BadgesPanel game={game} weeks={weeks} today={today} fresh={fresh} />
    </>
  );
}

/** How far along the slot's next item is. */
function SlotMeter({ label, have, need }: { label: string; have: number; need: number }) {
  return (
    <div
      className="meter ms-meter"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={need}
      aria-valuenow={have}
    >
      <i style={{ width: `${Math.min(100, (have / need) * 100)}%` }} />
    </div>
  );
}

type Item = { id: string; name: string; required: number };

/**
 * Keeps the slot's one button on the picked card and slides it there from the previous one. The button lies over
 * the grid, so moving it never changes the layout. `on` is false for a locked item (no button).
 */
function useSlidingButton(pickedId: string, on: boolean) {
  const grid = useRef<HTMLFieldSetElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const shownOn = useRef<string | null>(null);
  useLayoutEffect(() => {
    const g = grid.current;
    const b = button.current;
    if (!g || !b) return;
    if (!on) {
      shownOn.current = null;
      return;
    }
    const place = () => {
      const card = g.querySelector<HTMLElement>(".shield-card:has(input:checked)");
      if (!card) return;
      // a card across the whole row (the last pet on a phone) keeps the button in its middle
      const w = Math.min(card.offsetWidth - 12, 240);
      b.style.width = `${w}px`;
      b.style.transform = `translate(${card.offsetLeft + (card.offsetWidth - w) / 2}px, ${card.offsetTop + card.offsetHeight - 45}px)`;
    };
    // where it is now, also in the middle of a slide
    const from = getComputedStyle(b).transform;
    b.getAnimations().forEach((a) => a.cancel());
    place();
    const moved = shownOn.current !== null && shownOn.current !== pickedId;
    shownOn.current = pickedId;
    if (moved && !matchMedia("(prefers-reduced-motion: reduce)").matches)
      b.animate([{ transform: from }, { transform: b.style.transform }], {
        duration: 260,
        easing: "cubic-bezier(0.3, 1.2, 0.5, 1)",
      });
    const ro = new ResizeObserver(place);
    ro.observe(g);
    return () => ro.disconnect();
  }, [pickedId, on]);
  return { grid, button };
}

/**
 * One gear slot, and the pattern for any later collection: the character preview (a background as the banner it is on
 * Tänään, above the cards), then the items as radio cards.
 * The picked card grows into the gaps around it and carries the slot's one button, "Ota käyttöön" or "Poista
 * käytöstä" depending on whether that item is worn; the worn one shows a check and "Käytössä", a locked one a
 * lock and its progress. The choice is stored by the item's id, never its name.
 */
function Armory<T extends Item>({
  slot,
  title,
  sub,
  items,
  count,
  worn,
  fresh,
  onEquip,
  art,
  avatar,
  need,
  earnedAs,
  level,
  meter,
}: {
  slot: "shield" | "post" | "lantern" | "scene" | "pet";
  title: string;
  sub: string;
  items: readonly T[];
  count: number;
  worn: T | undefined;
  fresh: T["id"] | undefined;
  onEquip: (id: T["id"] | null) => void;
  art: (id: T["id"]) => ReactNode;
  avatar: (id: T["id"] | undefined) => ReactNode;
  need: (n: number) => string;
  earnedAs: (item: T) => string;
  level: number;
  meter?: ReactNode;
}) {
  const earned = items.filter((s) => count >= s.required);
  const [previewId, setPreviewId] = useState<T["id"]>(() => fresh ?? worn?.id ?? earned.at(-1)?.id ?? items[0].id);
  const [said, setSaid] = useState("");
  // just taken off: the character goes without it until another item is picked or worn
  const [takenOff, setTakenOff] = useState(false);
  const preview = items.find((s) => s.id === previewId)!;
  const open = count >= preview.required;
  const isWorn = worn?.id === preview.id;
  const h = `${slot}H`;
  // a pet is not worn: its preview is the pet itself, also when it is not with the character
  const bare = takenOff && !worn && slot !== "pet";
  const { grid, button } = useSlidingButton(previewId, open);
  return (
    <section className="frame" aria-labelledby={h}>
      <div className="ph">
        <h2 id={h} tabIndex={-1}>
          {title}
        </h2>
        <span className="sub">{sub}</span>
      </div>
      {meter}
      <div className={`armory${slot === "scene" ? " banner" : ""}`}>
        <div
          className="av-box"
          role="img"
          aria-label={
            slot === "pet"
              ? `Esikatselu: ${preview.name.toLowerCase()}${open ? `, ${earnedAs(preview).toLowerCase()}` : ", ei vielä löytynyt"}`
              : `Esikatselu: hahmo tasolla ${level}, ${avatarItem(level)}${bare ? "" : `, ${preview.name.toLowerCase()}`}`
          }
        >
          {avatar(bare ? undefined : preview.id)}
        </div>
        <fieldset
          ref={grid}
          className={`shield-cards${slot === "shield" ? "" : " wide-cards"}${slot === "pet" ? " pet-cards" : ""}`}
        >
          <legend className="sr">Valitse esikatseltava: {title.toLowerCase()}</legend>
          {items.map((s) => {
            const itemOpen = count >= s.required;
            const itemWorn = worn?.id === s.id;
            return (
              <label
                key={s.id}
                className={`shield-card${itemOpen ? "" : " locked"}${itemWorn ? " worn" : ""}${s.id === fresh ? " new" : ""}`}
              >
                <input
                  type="radio"
                  name={`${slot}-preview`}
                  value={s.id}
                  checked={s.id === previewId}
                  onChange={() => {
                    setPreviewId(s.id);
                    setSaid("");
                    setTakenOff(false);
                  }}
                />
                <span
                  className={
                    slot === "shield" ? "shield-art" : `shield-art ms-art${slot === "scene" ? " scene-art" : ""}`
                  }
                >
                  {art(s.id)}
                  <span className="ms-goal pix">{s.required}</span>
                </span>
                <span className="name">{s.name}</span>
                <span className="state">
                  {itemWorn ? (
                    <>
                      <PixelIcon name="check" /> Käytössä
                    </>
                  ) : itemOpen ? (
                    earnedAs(s)
                  ) : (
                    <>
                      <PixelIcon name="lock" />
                      <span aria-hidden="true">
                        {count} / {s.required}
                      </span>
                      <span className="sr">
                        Lukittu, {count} / {need(s.required)}
                      </span>
                    </>
                  )}
                </span>
              </label>
            );
          })}
          <button
            ref={button}
            type="button"
            className={`btn gear-act${isWorn ? "" : " primary"}`}
            hidden={!open}
            onClick={() => {
              onEquip(isWorn ? null : preview.id);
              setTakenOff(isWorn);
              setSaid(`${preview.name} ${isWorn ? "poistettu käytöstä" : "otettu käyttöön"}.`);
            }}
          >
            {isWorn ? "Poista käytöstä" : "Ota käyttöön"}
          </button>
        </fieldset>
        <p className="sr" aria-live="polite">
          {said}
        </p>
      </div>
    </section>
  );
}

/**
 * The other effort badges, then the earlier badges folded away. Pick one to see what it asks for, how far along it
 * is (the same count that unlocks it, badgeProgress) and the next step. Opens on a badge just earned, else the first
 * locked one with progress to show, else the latest earned.
 */
function BadgesPanel({
  game,
  weeks,
  today,
  fresh,
}: {
  game: GameState;
  weeks: Record<string, string>;
  today: string;
  fresh: string[];
}) {
  const earned = EFFORT_BADGES.filter((b) => game.badges.includes(b.id));
  const archived = ARCHIVED_BADGES.filter((b) => game.badges.includes(b.id));
  const latest = [...earned].sort((a, b) => (weeks[b.id] ?? "").localeCompare(weeks[a.id] ?? ""))[0]?.id;
  const nextUp = EFFORT_BADGES.find((b) => b.unit && !game.badges.includes(b.id))?.id;
  const [picked, setPicked] = useState<string | null>(null);
  const selId =
    picked ?? fresh.find((id) => EFFORT_BADGES.some((b) => b.id === id)) ?? nextUp ?? latest ?? EFFORT_BADGES[0].id;
  const sel = EFFORT_BADGES.find((b) => b.id === selId) ?? EFFORT_BADGES[0];
  return (
    <section className="frame" aria-labelledby="badgesH">
      <div className="ph">
        <h2 id="badgesH">Merkit</h2>
        <span className="sub">
          {earned.length} / {EFFORT_BADGES.length} ansaittu muusta työnhausta
        </span>
      </div>
      <div className="items" role="group" aria-label="Merkit">
        {EFFORT_BADGES.map((b) => {
          const p = badgeProgress(b, game);
          const showProg = !p.done && b.unit;
          return (
            <button
              type="button"
              key={b.id}
              className={`item${p.done ? " on" : ""}${fresh.includes(b.id) ? " new" : ""}`}
              aria-pressed={b.id === sel.id}
              aria-label={`${b.name}, ${p.done ? "ansaittu" : `lukittu${showProg ? `, ${p.have} / ${p.need}` : ""}`}`}
              title={b.name}
              onClick={() => setPicked(b.id)}
            >
              <span aria-hidden="true">{b.icon}</span>
              {showProg && (
                <small className="prog" aria-hidden="true">
                  {p.have}/{p.need}
                </small>
              )}
            </button>
          );
        })}
      </div>
      <BadgeDetail badge={sel} game={game} week={weeks[sel.id]} today={today} isNew={fresh.includes(sel.id)} />
      <details className="earlier">
        <summary>
          Aiemmat merkit <span className="sub">({archived.length})</span>
        </summary>
        {archived.length ? (
          <ul>
            {archived.map((b) => (
              <li key={b.id}>
                <span className="item on" aria-hidden="true">
                  {b.icon}
                </span>
                <span className="name">{b.name}</span>
                <span className="sub">{earnedText(weeks[b.id], today)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sub">Ei vielä aiempia merkkejä.</p>
        )}
        <p className="sub">
          Näitä merkkejä ei enää kerätä. Ansaitut säilyvät täällä. Uudet haastattelut ja tarjoukset näkyvät XP:ssä ja
          hakemuksen historiassa.
        </p>
      </details>
    </section>
  );
}

/** The picked badge: name and state (icon and text, never color alone), the condition, progress and next step. */
function BadgeDetail({
  badge: b,
  game,
  week,
  today,
  isNew,
}: {
  badge: Badge;
  game: GameState;
  week: string | undefined;
  today: string;
  isNew: boolean;
}) {
  const p = badgeProgress(b, game);
  const note = b.note?.(game, today);
  return (
    <div className="item-detail" aria-live="polite">
      <span className={`name${p.done ? " on" : ""}`}>
        {isNew && <span className="new-chip pix">UUSI</span>}
        {b.name}
      </span>
      <span className={`when ${p.done ? "accent" : "sub"}`}>
        {p.done ? (
          <>
            <PixelIcon name="check" /> {earnedText(week, today)}
          </>
        ) : (
          <>
            <PixelIcon name="lock" /> Lukittu
          </>
        )}
      </span>
      <span>{b.how}.</span>
      {b.unit && (
        <>
          {!p.done && (
            <div
              className="meter badge-meter"
              role="progressbar"
              aria-label={`${b.name}: eteneminen`}
              aria-valuemin={0}
              aria-valuemax={p.need}
              aria-valuenow={p.have}
              aria-valuetext={`${p.have} / ${b.unit(p.need)}`}
            >
              <i style={{ width: `${(p.have / p.need) * 100}%` }} />
            </div>
          )}
          <span className="pix badge-count">{p.done ? b.unit(p.count) : `${p.have} / ${b.unit(p.need)}`}</span>
        </>
      )}
      {!p.done && b.next && <span className="badge-next">{b.next(p.left)}</span>}
      {note && <span className="sub">{note}</span>}
    </div>
  );
}
