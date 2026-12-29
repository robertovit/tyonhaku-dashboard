import { useEffect, useRef, useState } from "react";
import { dayDiff, fmtDate, waitingSince } from "../lib/dates";
import { xpForApp } from "../lib/game";
import { interviewLabel } from "../lib/interviews";
import { waitLabel } from "../lib/labels";
import { STATUS, type Application, type Status } from "../lib/model";
import { logRows, matchesQuery } from "../lib/search";
import { countBy, FOLLOWUP_DAYS } from "../lib/stats";
import { ActivityCalendar, type Span } from "./ActivityCalendar";
import { Timeline } from "./History";
import { PixelIcon, type IconName } from "./Pixels";

type Filter = "all" | Status;
/** Rows before "Näytä kaikki". */
export const ROWS_SHOWN = 5;
const STATUS_ICON: Record<Status, IconName> = {
  todo: "calendar",
  wait: "mail",
  int: "speech",
  offer: "star",
  no: "cross",
};
/** The filter's own names: "Hakemus lähetetty" is too long for the row of icons. */
const filterName = (f: Filter) => (f === "all" ? "Kaikki" : f === "wait" ? "Lähetetty" : STATUS[f].label);

const load = (): Filter => {
  try {
    return (localStorage.getItem("th-filter") as Filter) || "all";
  } catch {
    return "all";
  }
};

/**
 * The Hakuloki view, one panel: the activity calendar, a row of status icons with the search, and the applications as
 * rows that open in place. A day or a week picked in the calendar limits the rows (a chip removes it); a status or a
 * search dims the calendar's days without a hit, so both always show the same applications.
 */
export function LogView({
  apps,
  goal,
  present,
  today,
  canWrite,
  highlight,
  onEdit,
  onStatus,
}: {
  /** Sent applications. */
  apps: Application[];
  goal: number;
  present: Status[];
  today: string;
  canWrite: boolean;
  /** The application just saved. */
  highlight: string | null;
  onEdit: (a: Application) => void;
  /** Opens "Päivitä tila"; resolves to the saved status, or null when nothing was saved. */
  onStatus: (a: Application) => Promise<Status | null>;
}) {
  const [stored, setFilter] = useState<Filter>(load);
  const [span, setSpan] = useState<Span | null>(null);
  /** Text search over employer and role; null while the field is closed. Kept for this visit only. */
  const [query, setQuery] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const searchBtn = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filter: Filter = stored !== "all" && !present.includes(stored) ? "all" : stored;
  const text = query?.trim() ?? "";
  const inSpan = span ? apps.filter((a) => a.d >= span.from && a.d <= span.to) : apps;
  // the icons count the hits of the search and the picked days, so they show where the hits are
  const hits = inSpan.filter((a) => matchesQuery(a, text));
  const counts = countBy(hits);
  const rows = logRows(inSpan, filter, text);
  const shown = all || text ? rows : rows.slice(0, ROWS_SHOWN);
  const narrowed = filter !== "all" || text !== "";

  const choose = (f: Filter) => {
    setFilter(f);
    try {
      localStorage.setItem("th-filter", f);
    } catch {
      /* per-viewer convenience only */
    }
  };
  const searching = query !== null;
  // The field takes focus and its row goes to the top, so the hits show above a phone's keyboard.
  useEffect(() => {
    if (!searching) return;
    inputRef.current?.focus({ preventScroll: true });
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    barRef.current?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  }, [searching]);
  const closeSearch = () => {
    setQuery(null);
    searchBtn.current?.focus();
  };
  const reset = () => {
    choose("all");
    setSpan(null);
    setQuery(null);
    barRef.current?.querySelector("button")?.focus();
  };
  const statusFor = async (a: Application) => {
    const s = await onStatus(a);
    // the saved row left the list with its button: focus goes to the filter that hid it
    if (s && filter !== "all" && s !== filter)
      barRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  };

  return (
    <section className="frame log" aria-labelledby="logH">
      <div className="ph">
        <h2 id="logH">Hakuloki</h2>
      </div>
      <div className="log-body">
        <ActivityCalendar
          apps={apps}
          today={today}
          goal={goal}
          span={span}
          onSpan={setSpan}
          match={narrowed ? (a) => (filter === "all" || a.status === filter) && matchesQuery(a, text) : null}
        />
        <div className="log-list">
          <div className="log-bar" ref={barRef}>
            <div className="filters" role="group" aria-label="Suodata tilan mukaan">
              {(["all", ...present] as Filter[]).map((k) => {
                const on = filter === k;
                const n = k === "all" ? hits.length : (counts[k] ?? 0);
                return (
                  <button
                    type="button"
                    key={k}
                    className="chip"
                    aria-pressed={on}
                    aria-label={`${filterName(k)} ${n}`}
                    title={filterName(k)}
                    onClick={() => choose(k)}
                  >
                    {on ? (
                      <span className="chip-name">{filterName(k)}</span>
                    ) : k === "all" ? (
                      <span className="st-icon">
                        <PixelIcon name="list" />
                      </span>
                    ) : (
                      <StatusIcon status={k} />
                    )}
                    {(on || k !== "all") && <b>{n}</b>}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              ref={searchBtn}
              className="foot-btn"
              aria-label={searching ? "Sulje haku" : "Hae"}
              title={searching ? "Sulje haku" : "Hae"}
              aria-expanded={searching}
              onClick={() => (searching ? closeSearch() : setQuery(""))}
            >
              <PixelIcon name={searching ? "cross" : "search"} />
            </button>
          </div>
          {searching && (
            <input
              ref={inputRef}
              type="search"
              id="log-q"
              aria-label="Hae työnantajaa tai tehtävää"
              placeholder="Hae"
              enterKeyHint="search"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  closeSearch();
                } else if (e.key === "Enter") e.currentTarget.blur(); // closes the phone keyboard
              }}
            />
          )}
          {span && (
            <button
              type="button"
              className="chip log-span"
              aria-label={`Poista rajaus: ${span.label}`}
              onClick={() => {
                setSpan(null);
                barRef.current?.querySelector("button")?.focus();
              }}
            >
              <PixelIcon name="calendar" />
              <span className="pix">{span.label}</span>
              <PixelIcon name="cross" />
            </button>
          )}
          <p className="sr" role="status">
            {text && `${rows.length} osumaa`}
          </p>
          {!rows.length && (
            <div className="log-empty">
              <p>Ei osumia</p>
              {(narrowed || span) && (
                <button type="button" className="btn sm" onClick={reset}>
                  Näytä kaikki
                </button>
              )}
            </div>
          )}
          <ul className="q-list log-rows">
            {shown.map((a, i) => (
              <LogRow
                key={a.id}
                app={a}
                today={today}
                newDay={a.d !== shown[i - 1]?.d}
                open={a.id === openId}
                saved={a.id === highlight}
                canWrite={canWrite}
                onToggle={() => setOpenId(a.id === openId ? null : a.id)}
                onStatus={() => void statusFor(a)}
                onEdit={() => onEdit(a)}
              />
            ))}
          </ul>
          {!text && rows.length > ROWS_SHOWN && (
            <button type="button" className="btn more" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? "▲ Näytä vähemmän" : `▼ Näytä kaikki ${rows.length}`}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function StatusIcon({ status }: { status: Status }) {
  return (
    <span className="st-icon" style={{ color: STATUS[status].color }} title={STATUS[status].label}>
      <PixelIcon name={STATUS_ICON[status]} />
    </span>
  );
}

/**
 * One application: the status icon, employer and role, and the send date, shown once for the applications of one day.
 * It opens to the history, the facts worth knowing and the actions.
 */
function LogRow({
  app: a,
  today,
  newDay,
  open,
  saved,
  canWrite,
  onToggle,
  onStatus,
  onEdit,
}: {
  app: Application;
  today: string;
  /** The first row of its day: the others leave the date to it. */
  newDay: boolean;
  open: boolean;
  saved: boolean;
  canWrite: boolean;
  onToggle: () => void;
  onStatus: () => void;
  onEdit: () => void;
}) {
  const panel = `log-${a.id}`;
  const cls = [open && "open", !newDay && "same-day", saved && "just-saved"].filter(Boolean).join(" ");
  const days = a.status === "wait" && a.type !== "open" ? dayDiff(waitingSince(a), today) : 0;
  const facts = [
    a.status === "int" && a.interviewAt && `Haastattelu ${interviewLabel(a.interviewAt, today)}`,
    days >= FOLLOWUP_DAYS && waitLabel(days),
    a.n != null && `${a.n}${a.nPlus ? "+" : ""} hakijaa`,
    a.note,
  ].filter(Boolean);
  return (
    <li className={cls || undefined}>
      <button type="button" className="q-item log-row" aria-expanded={open} aria-controls={panel} onClick={onToggle}>
        <StatusIcon status={a.status} />
        <span className="sr">{STATUS[a.status].label}: </span>
        <span className="what">
          <b>{a.org}</b>
          {a.role && <span className="role">{a.role}</span>}
        </span>
        <span className={`pix log-date${a.d === today ? " now" : ""}`}>
          {newDay ? fmtDate(a.d) : <span className="sr">{fmtDate(a.d)}</span>}
        </span>
        <PixelIcon name={open ? "down" : "right"} />
      </button>
      {open && (
        <div className="log-detail" id={panel} role="group" aria-label={`Tiedot: ${a.org}`}>
          <Timeline app={a} rail />
          <p className="sub">
            <span className="pix accent">+{xpForApp(a)} XP</span>
            {facts.map((f) => ` · ${f}`)}
          </p>
          <div className="log-actions">
            {canWrite && (
              <button type="button" className="btn sel" onClick={onStatus}>
                Päivitä tila
              </button>
            )}
            {a.url && (
              <a className="btn" href={a.url} target="_blank" rel="noopener">
                Ilmoitus ↗
              </a>
            )}
            {a.links.map((l, i) => (
              <a key={l} className="btn" href={l} target="_blank" rel="noopener">
                {i + 2}. linkki ↗
              </a>
            ))}
            {canWrite && (
              <button type="button" className="btn" aria-label="Muokkaa" title="Muokkaa" onClick={onEdit}>
                <PixelIcon name="pencil" />
              </button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
