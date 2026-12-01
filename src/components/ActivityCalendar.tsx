import { useEffect, useMemo, useRef, useState } from "react";
import {
  activityEvents,
  activityWeeks,
  dayName,
  eventsOn,
  eventsText,
  focusDay,
  moveDay,
  pageOf,
  rangeLabel,
  type ActivityEvent,
  type ActivityKind,
} from "../lib/activity";
import { addDays, deadlineIso, finDate, fmtDate, longDate } from "../lib/dates";
import { xpForApp } from "../lib/game";
import { deadlineLabel } from "../lib/labels";
import { STATUS, type Application } from "../lib/model";
import { PHONE, useMedia } from "../hooks/useMedia";
import { Timeline } from "./History";

const KIND_NAME: Record<ActivityKind, string> = {
  saved: "Paikka tallennettu",
  sent: "Hakemus lähetetty",
  stage: "Vastaus kirjattu",
};
const KIND_SHORT: Record<ActivityKind, string> = { saved: "tallennettu", sent: "lähetetty", stage: "vastaus" };
const HEAD_DAYS = ["ma", "ti", "ke", "to", "pe", "la", "su"];
const KEYS_HELP =
  "Päivät viikoittain, uusin viikko ylimpänä. Nuolinäppäimet vaihtavat päivää ja viikkoa, Home ja End siirtävät viikon alkuun ja loppuun, Page Up ja Page Down jakson kerrallaan.";

/** "pe 27.11." */
const shortDay = (iso: string) => `${longDate(iso).split(" ")[0]} ${fmtDate(iso)}`;

/** "Haku päättyy 11.12.", "Haku päättyi 3.11.", "Jatkuva haku" or "Ei määräaikaa". */
function deadlineText(a: Application, today: string) {
  const iso = deadlineIso(a);
  if (!iso) return deadlineLabel(a.end, null, null).text;
  return `${iso < today ? "Haku päättyi" : "Haku päättyy"} ${fmtDate(iso)}`;
}

/** The deadline as a fact on the card: "13.12.2026", "Jatkuva haku" or "Ei määräaikaa". */
function deadlineFact(a: Application) {
  const iso = deadlineIso(a);
  return iso ? finDate(iso) : deadlineLabel(a.end, null, null).text;
}

/** The line under an event: the deadline of a saved place, whether a sent one has an answer, the answer's send date. */
function eventDetail(e: ActivityEvent, today: string) {
  const a = e.app;
  if (e.kind === "saved") return deadlineText(a, today);
  if (e.kind === "sent") {
    const last = a.events.at(-1);
    if (!last) return "Ei vastausta vielä";
    return last.d ? `Vastaus kirjattu ${fmtDate(last.d)}` : "Vastaus kirjattu";
  }
  return `Hakemus lähetetty ${fmtDate(a.d)} · ${STATUS[e.stage!].label}`;
}

/**
 * Hakuloki's activity calendar: one row per week (the newest on top), a square per day with the number of events,
 * and the week's sent applications against the goal. A day shows its events; an event opens the application's
 * card, and "Takaisin" returns to the same day. It always shows everything: the log's search and filter only
 * touch the list.
 */
export function ActivityCalendar({
  all,
  today,
  goal,
  canWrite,
  onStatus,
  onEdit,
  onApply,
}: {
  all: Application[];
  today: string;
  goal: number;
  canWrite: boolean;
  onStatus: (a: Application) => void;
  onEdit: (a: Application) => void;
  /** "Merkitse haetuksi" for a saved place. */
  onApply: (a: Application) => void;
}) {
  const phone = useMedia(PHONE);
  const count = phone ? 8 : 16;
  const [sel, setSel] = useState(today);
  const [page, setPage] = useState(0);
  const [cardId, setCardId] = useState<string | null>(null);
  // a different number of weeks (phone ↔ desktop) keeps the selected day on screen
  const [lastCount, setLastCount] = useState(count);
  if (count !== lastCount) {
    setLastCount(count);
    setPage(pageOf(sel, today, count));
  }
  const rootRef = useRef<HTMLDivElement>(null);
  /** What takes focus after the next render: a day ("2026-11-27") or the card's heading ("card"). */
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    const to = focusNext.current;
    if (!to) return;
    focusNext.current = null;
    const el =
      to === "card"
        ? rootRef.current?.querySelector<HTMLElement>(".act-card h3")
        : rootRef.current?.querySelector<HTMLElement>(`[data-day="${to}"]`);
    el?.focus();
  });

  const { events, undated } = useMemo(() => activityEvents(all), [all]);
  const weeks = useMemo(
    () => activityWeeks(events, all, today, goal, count, page),
    [events, all, today, goal, count, page],
  );
  const tabDay = focusDay(weeks, sel, today);
  const dayEvents = eventsOn(events, sel);
  const card = cardId ? all.find((a) => a.id === cardId) : undefined;

  const select = (iso: string, focus = false) => {
    setSel(iso);
    setPage(pageOf(iso, today, count));
    setCardId(null);
    if (focus) focusNext.current = iso;
  };
  const onKey = (e: React.KeyboardEvent) => {
    const from = (e.target as HTMLElement).dataset.day;
    if (!from) return;
    const to = moveDay(from, e.key, today, count);
    if (!to) return;
    e.preventDefault();
    select(to, true);
  };
  const openCard = (a: Application) => {
    setCardId(a.id);
    focusNext.current = "card";
  };
  const back = () => {
    setCardId(null);
    setPage(pageOf(sel, today, count));
    focusNext.current = sel;
  };

  const cardView = card && (
    <AppCard
      app={card}
      day={sel}
      canWrite={canWrite}
      onBack={back}
      onStatus={onStatus}
      onEdit={onEdit}
      onApply={onApply}
    />
  );
  if (phone && cardView)
    return (
      <div className="act" ref={rootRef}>
        {cardView}
      </div>
    );

  return (
    <div className="act" ref={rootRef}>
      <section className="act-cal" aria-labelledby="actH">
        <div className="act-bar">
          <h3 id="actH" className="sr">
            Aktiivisuus viikoittain
          </h3>
          <button
            type="button"
            className="btn sm act-nav"
            aria-label="Aiemmat viikot"
            onClick={() => setPage(page + 1)}
          >
            ‹
          </button>
          <span className="act-range pix" aria-live="polite">
            {rangeLabel(weeks, today)}
          </span>
          <button
            type="button"
            className="btn sm act-nav"
            aria-label="Uudemmat viikot"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            ›
          </button>
          <button type="button" className="btn sm act-today" onClick={() => select(today)}>
            Tänään
          </button>
        </div>
        <div className="act-grid">
          <div className="act-row act-head" aria-hidden="true">
            <span>viikko</span>
            {HEAD_DAYS.map((d) => (
              <span key={d} className="act-hd">
                {d}
              </span>
            ))}
            <span className="act-goal-h">{phone ? "lähet." : "lähetetty / tavoite"}</span>
          </div>
          <div role="group" aria-label={KEYS_HELP} onKeyDown={onKey}>
            {weeks.map((w) => {
              const total = w.days.reduce((s, d) => s + d.total, 0);
              const selected = w.days.some((d) => d.iso === sel);
              return (
                <div
                  key={w.key}
                  role="group"
                  className={`act-row${selected ? " sel" : ""}`}
                  aria-label={`Viikko ${w.label.slice(4)}: ${eventsText(total)}, lähetetty ${w.sent} / ${goal}`}
                >
                  <span className="act-wk" aria-hidden="true">
                    <span className="pix">
                      {w.label}
                      {w.isNow && !phone && <span className="act-now"> · nyt</span>}
                    </span>
                    {phone ? (
                      w.isNow && <small className="act-now">nyt</small>
                    ) : (
                      <small>
                        {fmtDate(w.key)}–{fmtDate(addDays(w.key, 6))}
                      </small>
                    )}
                  </span>
                  {w.days.map((d) => {
                    const on = d.iso === sel;
                    const label = [dayName(d.iso), eventsText(d.total), on && "valittu", d.isToday && "tänään"].filter(
                      Boolean,
                    );
                    return (
                      <button
                        type="button"
                        key={d.iso}
                        className={`act-day${d.isToday ? " today" : ""}${d.future ? " future" : ""}`}
                        data-day={d.iso}
                        data-level={d.total >= 2 ? 2 : d.total}
                        aria-pressed={on}
                        aria-label={label.join(", ")}
                        tabIndex={d.iso === tabDay ? 0 : -1}
                        disabled={d.future}
                        onClick={() => select(d.iso)}
                      >
                        <span className="act-sq pix">{d.total || ""}</span>
                      </button>
                    );
                  })}
                  <span className={`act-goal${w.met ? " met" : ""}`} aria-hidden="true">
                    {!phone && (
                      <i className="act-meter">
                        <b style={{ width: `${Math.min(goal ? w.sent / goal : 1, 1) * 100}%` }} />
                      </i>
                    )}
                    <span className="pix">
                      {w.sent}/{goal}
                      {w.met && !phone ? " ✓" : ""}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <ul className="act-legend" aria-label="Selite">
          <li>
            <i className="act-key" data-level="0" /> ei tapahtumia
          </li>
          <li>
            <i className="act-key pix" data-level="1">
              1
            </i>{" "}
            1
          </li>
          <li>
            <i className="act-key pix" data-level="2">
              2
            </i>{" "}
            2+ (luku ruudussa)
          </li>
          <li>
            <i className="act-key sel" data-level="0" /> valittu
          </li>
          <li>
            <i className="act-key today" data-level="0" /> tänään
          </li>
          <li className="act-legend-note">
            Luku = kaikki päivän tapahtumat. Palkki = lähetetyt hakemukset / viikkotavoite.
          </li>
        </ul>
        {undated > 0 && <p className="sub act-undated">{eventsText(undated)} ilman päivämäärää ei näy kalenterissa.</p>}
      </section>
      <div className="act-side">
        {cardView ?? <DayEvents day={sel} events={dayEvents} today={today} onOpen={openCard} />}
      </div>
    </div>
  );
}

function DayEvents({
  day,
  events,
  today,
  onOpen,
}: {
  day: string;
  events: ActivityEvent[];
  today: string;
  onOpen: (a: Application) => void;
}) {
  return (
    <section className="act-day-list" aria-labelledby="actDayH">
      <div className="act-day-head">
        <h3 id="actDayH" className="pix">
          {longDate(day).toUpperCase()}
        </h3>
        <span className={`act-count pix${events.length ? "" : " none"}`}>{eventsText(events.length)}</span>
      </div>
      {events.length ? (
        <>
          <ol className="act-events">
            {events.map((e, i) => (
              <li key={`${e.kind}-${e.stage ?? ""}-${e.app.id}`}>
                <button type="button" className="act-ev" onClick={() => onOpen(e.app)}>
                  <span className="act-n pix">{i + 1}</span>
                  <span className="act-ev-body">
                    <span className="act-kind">
                      <i className={`act-dot ${e.kind}`} />
                      {KIND_NAME[e.kind]}
                    </span>
                    <span className="act-name">
                      {e.app.role ? (
                        <>
                          <b>{e.app.role}</b> · {e.app.org}
                        </>
                      ) : (
                        <b>{e.app.org}</b>
                      )}
                    </span>
                    <span className="act-detail sub">{eventDetail(e, today)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <ul className="act-kinds" aria-label="Lajit">
            {(["saved", "sent", "stage"] as ActivityKind[]).map((k) => (
              <li key={k}>
                <i className={`act-dot ${k}`} /> {KIND_SHORT[k]}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="act-empty" role="status">
          <p>Ei tapahtumia tältä päivältä</p>
          <p className="sub">Valitse päivä, jossa on merkintä, tai vaihda jaksoa.</p>
        </div>
      )}
    </section>
  );
}

function AppCard({
  app: a,
  day,
  canWrite,
  onBack,
  onStatus,
  onEdit,
  onApply,
}: {
  app: Application;
  day: string;
  canWrite: boolean;
  onBack: () => void;
  onStatus: (a: Application) => void;
  onEdit: (a: Application) => void;
  onApply: (a: Application) => void;
}) {
  const saved = a.status === "todo";
  const facts: [string, string][] = saved
    ? [
        ["Tallennettu", finDate(a.d)],
        ["Haku päättyy", deadlineFact(a)],
      ]
    : [
        ["Haettu", finDate(a.d)],
        ["Haku päättyi", a.end || "–"],
        ["Hakutapa", a.how || "–"],
      ];
  return (
    <section className="act-card" aria-labelledby="actCardH">
      <button type="button" className="linkbtn act-back" onClick={onBack}>
        ‹ Takaisin: {shortDay(day)}
      </button>
      <p className="act-card-state">
        <span className="state">
          <i className="dot" style={{ background: STATUS[a.status].color }} />
          {STATUS[a.status].label}
        </span>
        {!saved && <span className="pix accent">+{xpForApp(a)} XP</span>}
      </p>
      <h3 id="actCardH" className="pix" tabIndex={-1}>
        {a.role || a.org}
      </h3>
      {a.role && <p className="act-card-org">{a.org}</p>}
      <dl className="act-facts">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <Timeline app={a} rail mark={day} />
      {canWrite && (
        <div className="act-card-actions">
          {saved ? (
            <button type="button" className="btn sm lime" onClick={() => onApply(a)}>
              Merkitse haetuksi
            </button>
          ) : (
            <button type="button" className="btn sm lime" onClick={() => onStatus(a)}>
              Päivitä tila
            </button>
          )}
          <button type="button" className="btn sm" onClick={() => onEdit(a)}>
            Muokkaa
          </button>
        </div>
      )}
    </section>
  );
}
