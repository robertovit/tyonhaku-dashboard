import { useEffect, useMemo, useRef, useState } from "react";
import { fmtDate } from "../lib/dates";
import { gameState, statusGain, XP_RULES } from "../lib/game";
import { applyDefaults, withTicks } from "../lib/choices";
import { recordStatus } from "../lib/history";
import { SAVED_AS, sentLabel } from "../lib/labels";
import { isStage, normalize, STATUS, toDoc, type Application, type ApplicationDoc, type Status } from "../lib/model";
import { UserFacingError } from "../lib/store";
import { Timeline } from "./History";
import { InterviewField } from "./InterviewField";
import { PixelIcon } from "./Pixels";

/** Saves a whole document; `label` names the save in the XP message ("Hylkäys kirjattu"). */
export type SaveDoc = (id: string, doc: ApplicationDoc, label: string) => Promise<void>;

/**
 * A short modal dialog: shown while `open`, closed by the caller's `finish` (saved or not). Escape and the close
 * button count as cancel. Focus goes back to the control that opened it when the dialog closes.
 */
function useQuickDialog(open: boolean, onCancel: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const active = useRef(false);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      active.current = true;
      d.showModal();
      first.current?.focus();
    } else if (!open && d.open) {
      active.current = false;
      d.close();
    }
  }, [open]);
  /** Closes the dialog right away (before the list re-renders), so focus can be moved after it. */
  const close = () => {
    active.current = false;
    ref.current?.close();
  };
  const props = {
    ref,
    onClose: () => {
      if (!active.current) return;
      active.current = false;
      onCancel();
    },
  };
  return { props, close, first };
}

function Head({ title, name, onCancel }: { title: string; name: string; onCancel: () => void }) {
  return (
    <div className="dlg-head">
      <h2 id="quickTitle">{title}</h2>
      <span className="sub quick-name">{name}</span>
      <button type="button" className="btn x" aria-label="Sulje" onClick={onCancel}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>
    </div>
  );
}

const appName = (a: Application) => (a.role ? `${a.role} · ${a.org}` : a.org);
const STATUS_CHOICES: Status[] = ["int", "offer", "no", "wait"];

export interface StatusTarget {
  app: Application;
  /** The status to start from, e.g. "no" for "Kirjaa hylkäys". */
  preset?: Status;
  /** Opened to move the interview ("Siirrä"): focus goes to its day. */
  interview?: boolean;
}

/**
 * "Päivitä tila": the application's name, the new status, the day the news came and Tallenna. Saves through the
 * same history path as the edit dialog (recordStatus), so an interview stays in the history when a rejection
 * comes later. Resolves `onDone` with the saved status, or null when cancelled.
 */
export function StatusDialog({
  target,
  today,
  apps,
  goal,
  onSave,
  onDone,
  onMore,
}: {
  target: StatusTarget | null;
  today: string;
  apps: Application[];
  goal: number;
  onSave: SaveDoc;
  onDone: (saved: Status | null) => void;
  /** Opens the full edit dialog with the choices made here. */
  onMore: (app: Application, status: Status, eventDate: string) => void;
}) {
  const { props, close, first } = useQuickDialog(!!target, () => onDone(null));
  const cancel = () => {
    close();
    onDone(null);
  };
  return (
    <dialog {...props} className="frame dlg quick" aria-labelledby="quickTitle">
      {target && (
        <StatusForm
          key={target.app.id}
          target={target}
          today={today}
          apps={apps}
          goal={goal}
          first={first}
          onCancel={cancel}
          onSave={onSave}
          onSaved={(s) => {
            close();
            onDone(s);
          }}
          onMore={(s, d) => {
            close();
            onDone(null);
            onMore(target.app, s, d);
          }}
        />
      )}
    </dialog>
  );
}

function StatusForm({
  target,
  today,
  apps,
  goal,
  first,
  onCancel,
  onSave,
  onSaved,
  onMore,
}: {
  target: StatusTarget;
  today: string;
  apps: Application[];
  goal: number;
  first: React.RefObject<HTMLInputElement | null>;
  onCancel: () => void;
  onSave: SaveDoc;
  onSaved: (s: Status) => void;
  onMore: (s: Status, eventDate: string) => void;
}) {
  const { app } = target;
  const [status, setStatus] = useState<Status>(target.preset ?? app.status);
  const [day, setDay] = useState(today);
  const [n, setN] = useState(app.n != null ? String(app.n) : "");
  const [nPlus, setNPlus] = useState(app.nPlus);
  const [note, setNote] = useState(app.note);
  const [interviewAt, setInterviewAt] = useState(app.interviewAt);
  const interviewRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!target.interview) return;
    const t = setTimeout(() => interviewRef.current?.focus(), 0); // after the dialog has focused its first control
    return () => clearTimeout(t);
  }, [target.interview]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const events = recordStatus(app.events, status, day);
  const adds = isStage(status) && !app.events.some((e) => e.status === status) ? status : null;
  const already = !adds && isStage(status) && status !== app.status;
  const nValue = n.trim() === "" ? null : Math.round(Number(n));
  const moved = interviewAt !== app.interviewAt;
  const details = nValue !== app.n || (nValue != null && nPlus !== app.nPlus) || note.trim() !== app.note || moved;
  const statusChanged = status !== app.status;
  const changed = statusChanged || details;
  const gain = useMemo(() => {
    const next = normalize(app.id, { ...toDoc({ ...app, status, events }) }, today);
    const others = apps.filter((a) => a.id !== app.id);
    return gameState([...others, next], goal, today).xp - gameState(apps, goal, today).xp;
    // events follow from status and day
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [app, apps, goal, today, status, day]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!changed) return;
    if (nValue != null && !(nValue >= 0)) return setError("Hakijoiden määrän pitää olla luku.");
    if (adds && day && day < app.d) return setError(`Päivä on ennen hakupäivää ${fmtDate(app.d)}. Tarkista päivä.`);
    if (adds && day > today) return setError("Päivä on tulevaisuudessa. Valitse päivä, jolloin sait tiedon.");
    setSaving(true);
    setError("");
    try {
      const doc = toDoc({
        ...app,
        status,
        events,
        n: nValue,
        nPlus,
        note: note.trim(),
        interviewAt,
        updatedAt: new Date().toISOString(),
      });
      const onlyMoved = moved && nValue === app.n && note.trim() === app.note && nPlus === app.nPlus;
      const label = statusChanged
        ? SAVED_AS[status]
        : onlyMoved
          ? !interviewAt
            ? "Haastattelu peruttu"
            : app.interviewAt
              ? "Haastattelu siirretty"
              : "Haastattelun aika tallennettu"
          : "Muutokset tallennettu";
      await onSave(app.id, doc, label);
      onSaved(status);
    } catch (err) {
      setError(err instanceof UserFacingError ? err.message : "Tallennus epäonnistui. Yritä uudelleen.");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <Head
        title={target.interview ? "Haastattelun ajankohta" : "Päivitä tila"}
        name={appName(app)}
        onCancel={onCancel}
      />
      <div className="quick-body">
        <p className="sub quick-now">
          Nyt: {STATUS[app.status].label} · {sentLabel(app.d)}
        </p>
        <fieldset className="status">
          <legend>Uusi tila</legend>
          <div className="scards">
            {STATUS_CHOICES.map((k) => {
              const g = statusGain(app, k);
              return (
                <label key={k} className="scard">
                  <input
                    ref={status === k ? first : undefined}
                    type="radio"
                    name="quick-status"
                    value={k}
                    checked={status === k}
                    onChange={() => {
                      setStatus(k);
                      setError("");
                    }}
                  />
                  <i className="dot" style={{ background: STATUS[k].color }} />
                  <span className="lab">
                    {STATUS[k].label}
                    {k === app.status && <span className="sub"> · nyt</span>}
                  </span>
                  {g > 0 && <span className="xp">+{g}</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
        {adds && (
          <div className="field s">
            <label htmlFor="q-day">{STATUS[adds].label}: päivä, jolloin sait tiedon</label>
            <input
              id="q-day"
              type="date"
              min={app.d}
              max={today}
              value={day}
              onChange={(e) => {
                setDay(e.target.value);
                setError("");
              }}
            />
          </div>
        )}
        {already && (
          <p className="hint">{STATUS[status].label} on jo historiassa, joten siitä ei tule pisteitä uudelleen.</p>
        )}
        {status === "int" && (
          <InterviewField id="q-int" value={interviewAt} min={app.d} onChange={setInterviewAt} dateRef={interviewRef} />
        )}
        <ApplicantsBox
          status={status}
          n={n}
          nPlus={nPlus}
          note={note}
          onN={(v) => {
            setN(v);
            setError("");
          }}
          onNPlus={setNPlus}
          onNote={setNote}
        />
        <section className="history" aria-label="Tapahtumat tallennuksen jälkeen">
          <h3>TAPAHTUMAT</h3>
          <Timeline app={{ d: app.d, status, events }} fresh={adds} rail />
        </section>
        <button type="button" className="linkbtn quick-more" onClick={() => onMore(status, day)}>
          Muokkaa muita tietoja
        </button>
      </div>
      {error && (
        <p className="ferr" role="alert">
          {error}
        </p>
      )}
      <div className="factions">
        <div className="right">
          <button type="button" className="btn" onClick={onCancel}>
            Peruuta
          </button>
          <button type="submit" className="btn primary" disabled={saving || !changed}>
            {saving ? "Tallennetaan…" : gain > 0 ? `Tallenna · +${gain} XP` : "Tallenna"}
          </button>
        </div>
      </div>
    </form>
  );
}

/**
 * "Hakijamäärä ja palaute": closed by default, so a status is still saved with one tap. The summary says what is
 * there, or asks for the number when an outcome came without one. A placing goes in the note ("nro 2"), where
 * "nro 1" marks the best placing.
 */
function ApplicantsBox({
  status,
  n,
  nPlus,
  note,
  onN,
  onNPlus,
  onNote,
}: {
  status: Status;
  n: string;
  nPlus: boolean;
  note: string;
  onN: (v: string) => void;
  onNPlus: (v: boolean) => void;
  onNote: (v: string) => void;
}) {
  const has = [n.trim() && `Hakijoita ${n.trim()}${nPlus ? "+" : ""}`, note.trim() && "palaute kirjattu"].filter(
    Boolean,
  );
  const summary = has.length ? has.join(" · ") : isStage(status) ? "Kerrottiinko hakijamäärä?" : "Vapaaehtoinen";
  return (
    <details className="more-fields applicants">
      <summary>
        <PixelIcon name="right" />
        <PixelIcon name="down" />
        Hakijamäärä ja palaute
        <span className="sub">{summary}</span>
      </summary>
      <div className="fgrid">
        <div className="field s">
          <label htmlFor="q-n">Hakijoiden määrä</label>
          <input
            id="q-n"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="ei ilmoitettu"
            value={n}
            onChange={(e) => onN(e.target.value)}
          />
        </div>
        <label className="check field auto">
          <input type="checkbox" checked={nPlus} onChange={(e) => onNPlus(e.target.checked)} />
          <span>
            Vähintään <span className="sr">(esim. 500+)</span>
            <span aria-hidden="true">(500+)</span>
          </span>
        </label>
        <div className="field full">
          <label htmlFor="q-note">Palaute ja lisätieto</label>
          <input
            id="q-note"
            type="text"
            placeholder="esim. sijoitus nro 2, palaute"
            value={note}
            onChange={(e) => onNote(e.target.value)}
          />
        </div>
      </div>
    </details>
  );
}

/**
 * "Merkitse haetuksi" for a saved ad: the place, the send date (today unless changed), the two details that earn XP
 * (a cover letter, a tailored CV named after the employer), ticked as in the last sent application, and one button
 * that shows the XP. The rest of the application (how, other attachments) opens in the full dialog.
 */
export function ApplyDialog({
  app,
  sent,
  goal,
  today,
  onSave,
  onDone,
  onMore,
}: {
  app: Application | null;
  /** The sent applications: the ticks follow the last one, and the XP is counted with them. */
  sent: Application[];
  goal: number;
  today: string;
  onSave: SaveDoc;
  onDone: (saved: boolean) => void;
  onMore: (app: Application, d: string, details: { cv: string; att: string }) => void;
}) {
  const { props, close, first } = useQuickDialog(!!app, () => onDone(false));
  const cancel = () => {
    close();
    onDone(false);
  };
  return (
    <dialog {...props} className="frame dlg quick" aria-labelledby="quickTitle">
      {app && (
        <ApplyForm
          key={app.id}
          app={app}
          sent={sent}
          goal={goal}
          today={today}
          first={first}
          onCancel={cancel}
          onSave={onSave}
          onSaved={() => {
            close();
            onDone(true);
          }}
          onMore={(d, details) => {
            close();
            onDone(false);
            onMore(app, d, details);
          }}
        />
      )}
    </dialog>
  );
}

function ApplyForm({
  app,
  sent,
  goal,
  today,
  first,
  onCancel,
  onSave,
  onSaved,
  onMore,
}: {
  app: Application;
  sent: Application[];
  goal: number;
  today: string;
  first: React.RefObject<HTMLInputElement | null>;
  onCancel: () => void;
  onSave: SaveDoc;
  onSaved: () => void;
  onMore: (d: string, details: { cv: string; att: string }) => void;
}) {
  const [d, setD] = useState(today);
  const [start] = useState(() => applyDefaults(app, sent));
  const [letter, setLetter] = useState(start.letter);
  const [cv, setCv] = useState(start.cv);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const details = withTicks(app, letter, cv);
  const own = /saatekirje/i.test(app.att) || !!app.cv.trim();
  const before = useMemo(() => gameState(sent, goal, today).xp, [sent, goal, today]);
  const gain =
    gameState([...sent, { ...app, ...details, status: "wait", d: d || today, events: [] }], goal, today).xp - before;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return setError("Valitse lähetyspäivä.");
    if (d > today) return setError("Lähetyspäivä on tulevaisuudessa. Valitse päivä, jolloin lähetit hakemuksen.");
    setSaving(true);
    setError("");
    try {
      const doc = toDoc({ ...app, ...details, status: "wait", d, events: [], updatedAt: new Date().toISOString() });
      await onSave(app.id, doc, "Merkitty haetuksi");
      onSaved();
    } catch (err) {
      setError(err instanceof UserFacingError ? err.message : "Tallennus epäonnistui. Yritä uudelleen.");
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit} noValidate>
      <Head title="Merkitse haetuksi" name={appName(app)} onCancel={onCancel} />
      <div className="quick-body">
        <div className="field s">
          <label htmlFor="q-sent">Lähetyspäivä</label>
          <input
            ref={first}
            id="q-sent"
            type="date"
            max={today}
            value={d}
            onChange={(e) => {
              setD(e.target.value);
              setError("");
            }}
          />
        </div>
        <fieldset className="ticks">
          <legend className="lbl">Hakemukseen kuului</legend>
          <label className="tick">
            <input type="checkbox" checked={letter} onChange={(e) => setLetter(e.target.checked)} />
            <span className="tick-what">Saatekirje</span>
            <span className={`xp-tag${letter ? " on" : ""}`}>+{XP_RULES.coverLetter} XP</span>
          </label>
          <label className="tick">
            <input type="checkbox" checked={cv} onChange={(e) => setCv(e.target.checked)} />
            <span className="tick-what">
              Räätälöity CV
              <small>{cv ? `CV-versio: ${details.cv}` : "Yleis-CV"}</small>
            </span>
            <span className={`xp-tag${cv ? " on" : ""}`}>+{XP_RULES.tailoredCv} XP</span>
          </label>
          {!own && (start.letter || start.cv) && (
            <p className="hint">Valittu kuten edellisessä hakemuksessasi. Poista rasti, jos tällä kertaa oli toisin.</p>
          )}
        </fieldset>
        <p className="hint">Hakemus siirtyy hakulokiin tilaan Hakemus lähetetty.</p>
        <button type="button" className="linkbtn quick-more" onClick={() => onMore(d, details)}>
          Lisää muut tiedot (hakutapa, liitteet, hakijamäärä)
        </button>
      </div>
      {error && (
        <p className="ferr" role="alert">
          {error}
        </p>
      )}
      <div className="factions">
        <div className="right">
          <button type="button" className="btn" onClick={onCancel}>
            Peruuta
          </button>
          <button type="submit" className="btn primary" disabled={saving}>
            {saving ? "Tallennetaan…" : `Merkitse haetuksi · +${gain} XP`}
          </button>
        </div>
      </div>
    </form>
  );
}
