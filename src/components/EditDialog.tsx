import { useEffect, useMemo, useRef, useState } from "react";
import { CONTINUOUS, deadlineFromAd, finDate, fmtDate, longDate, readDeadline, weekKey } from "../lib/dates";
import { closedType, swapNames } from "../lib/choices";
import { gameState, statusGain, XP_RULES, xpParts } from "../lib/game";
import { recordStatus } from "../lib/history";
import { editSavedLabel, sentLabel } from "../lib/labels";
import {
  classifyType,
  isStage,
  newId,
  normalize,
  STATUS,
  toDoc,
  TYPES,
  SCHEMA,
  type Application,
  type ApplicationDoc,
  type JobType,
  type Stage,
  type StageEvent,
  type Status,
} from "../lib/model";
import { findSameAd, findSimilar, siteOf, type SameAd, type Similar } from "../lib/dupes";
import { cleanUrl } from "../lib/share";
import { DuplicateAdError, UserFacingError, type AdFields, type Assistant } from "../lib/store";
import { AttachmentChoice, CvChoice, HowChoice } from "./ChoiceFields";
import { HistoryBox } from "./History";
import { InterviewField } from "./InterviewField";
import { PixelIcon } from "./Pixels";

interface Draft {
  status: Status;
  n: string;
  nPlus: boolean;
  note: string;
  org: string;
  role: string;
  d: string;
  end: string;
  type: JobType;
  how: string;
  att: string;
  cv: string;
  url: string;
  links: string[];
  interviewAt: string;
  /** Day of the last inquiry ("Kysyin tilannetta"); shown and corrected in the history. */
  asked: string;
  /** The history as it will be saved (corrections included), without the stage the new status adds. */
  events: StageEvent[];
  /** Day of the stage the new status adds ("" = not known). Kept apart from `d`, the send date. */
  eventDate: string;
}
type AdField = "org" | "role" | "end" | "how" | "att" | "url" | "n";
const LABELS: Record<string, string> = {
  org: "työnantaja",
  role: "tehtävä",
  end: "määräaika",
  how: "hakutapa",
  att: "liitteet",
  url: "linkki",
  n: "hakijamäärä",
  type: "tyyppi",
};

/** Fields under "Lisätiedot": the day a saved place was saved, then the details of the application. */
const moreKeys = (status: Status) => [...(status === "todo" ? ["d"] : []), "type", "cv", "att", "how", "n", "note"];

const fromApp = (a: Application | null, today: string): Draft =>
  a
    ? { ...a, n: a.n != null ? String(a.n) : "", eventDate: today }
    : {
        status: "wait",
        n: "",
        nPlus: false,
        note: "",
        org: "",
        role: "",
        d: today,
        end: "",
        type: "trainee",
        how: "",
        att: "",
        cv: "",
        url: "",
        links: [],
        interviewAt: "",
        asked: "",
        events: [],
        eventDate: today,
      };
/** The stage this save would add, if the chosen status has not been reached before. */
const newStage = (draft: Draft): Stage | null =>
  isStage(draft.status) && !draft.events.some((e) => e.status === draft.status) ? draft.status : null;

function buildDoc(draft: Draft, app: Application | null, now: string): ApplicationDoc {
  const n = draft.n.trim() === "" ? null : Math.round(Number(draft.n));
  return toDoc({
    schema: SCHEMA,
    d: draft.d,
    org: draft.org.trim(),
    role: draft.role.trim(),
    // an open application is not a continuous search: only a day (or the ad's own words) is kept beside it
    end: draft.type === "open" && readDeadline(draft.end, draft.d).kind === "open" ? "" : draft.end.trim(),
    how: draft.how.trim(),
    att: draft.att.trim(),
    cv: draft.cv.trim(),
    note: draft.note.trim(),
    url: cleanUrl(draft.url.trim()),
    links: draft.links,
    interviewAt: draft.status === "todo" ? "" : draft.interviewAt,
    asked: draft.status === "todo" ? "" : draft.asked,
    status: draft.status,
    type: draft.type,
    n: n != null && n >= 0 ? n : null,
    nPlus: draft.nPlus,
    createdAt: app?.createdAt || now,
    updatedAt: now,
    snoozeUntil: app?.snoozeUntil ?? "",
    events: recordStatus(draft.events, draft.status, draft.eventDate),
  });
}

export interface EditTarget {
  app: Application | null; // null = new application
  /** Fields to start from, e.g. a shared ad or "mark as applied" on a saved one. */
  prefill?: Partial<Pick<Draft, "status" | "d" | "url" | "role" | "org" | "eventDate" | "cv" | "att">>;
  /** A note shown at the top of the dialog, e.g. why a shared ad's details could not be read. */
  notice?: string;
  /** A link to the same ad from another site, offered to be added to this stored card ("Avaa aiempi"). */
  addLink?: string;
}

export function EditDialog({
  target,
  today,
  apps,
  all,
  goal,
  assistant,
  onSave,
  onDelete,
  onClose,
  onOpenOther,
  onApplyOther,
}: {
  target: EditTarget | null;
  today: string;
  /** Sent applications (the XP preview). */
  apps: Application[];
  /** Every stored card, saved places too: where the same ad is looked for. */
  all: Application[];
  goal: number;
  assistant: Assistant | null;
  /** `label` names the save in the message ("Ilmoitus tallennettu"). */
  onSave: (id: string, doc: ApplicationDoc, label: string, opts?: { separate?: boolean }) => Promise<void>;
  onDelete: (app: Application) => Promise<void>;
  onClose: () => void;
  /** Opens a stored card in this dialog instead of the new one, offering `addLink` for it. */
  onOpenOther: (app: Application, addLink?: string) => void;
  /** Closes this dialog and marks a stored saved place as applied. */
  onApplyOther: (app: Application) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Draft>(() => fromApp(null, today));
  const [filled, setFilled] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [armedDelete, setArmedDelete] = useState(false);
  const [typeTouched, setTypeTouched] = useState(false);
  /** "Lisätiedot" open: always when editing a stored application, for a new one only when needed. */
  const [more, setMore] = useState(false);
  /** Counts the cards shown, so the choice fields start afresh for each. */
  const [round, setRound] = useState(0);
  const firstField = useRef<HTMLInputElement>(null);
  const nField = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** The owner keeps a new card for an ad that is stored already (applying again to a re-posted ad). */
  const [separate, setSeparate] = useState(false);
  /** The server refused the new card: the same ad was stored meanwhile (perhaps from another device). */
  const [refusedFor, setRefusedFor] = useState("");
  /** The new card being saved: the optimistic write puts it in `all` before the dialog closes, and it is not a
   * second copy of itself ("Tämä ilmoitus on jo tallessa" flashed on every new save). */
  const [savingId, setSavingId] = useState("");
  const shown = useRef<EditTarget | null>(null);
  const app = target?.app ?? null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // a new target, also while open ("Avaa aiempi" moves the dialog to the stored card)
    if (target && target !== shown.current) {
      shown.current = target;
      const draft = { ...fromApp(target.app, today), ...target.prefill };
      // A new entry with a prefilled employer or role (a shared ad) gets its type from them, as when typing.
      if (!target.app && (target.prefill?.org || target.prefill?.role))
        draft.type = classifyType(draft.org, draft.role);
      setDraft(draft);
      setRound((r) => r + 1);
      setFilled(new Set());
      setError("");
      setArmedDelete(false);
      setSeparate(false);
      setRefusedFor("");
      setSavingId("");
      setTypeTouched(!!target.app);
      // open for a stored application, and for "Lisää muut tiedot" when marking a saved place as applied
      setMore(!!target.app && (target.app.status !== "todo" || target.prefill?.status === "wait"));
      if (!d.open) d.showModal();
      setTimeout(
        () =>
          (target.app && target.app.status !== "todo" && target.prefill?.status !== "wait"
            ? nField.current
            : firstField.current
          )?.focus(),
        0,
      );
    } else if (!target) {
      shown.current = null;
      if (d.open) d.close();
    }
  }, [target, today]);

  // A new card whose link is an ad stored already: shown before a second card is saved.
  const others = useMemo(() => (savingId ? all.filter((a) => a.id !== savingId) : all), [all, savingId]);
  const same = useMemo(() => {
    if (app) return null;
    const found = findSameAd(others, draft.url);
    if (found) return found;
    const other = refusedFor ? others.find((a) => a.id === refusedFor) : undefined;
    return other ? { app: other, reason: "Sama ilmoitus tallennettiin juuri toisella laitteella" } : null;
  }, [app, others, draft.url, refusedFor]);
  const blocked = !!same && !separate;
  // Not the same link, but maybe the same job (employer and title): a suggestion that never blocks the save.
  const similar = useMemo(
    () => (app || same ? null : findSimilar(others, draft, today)),
    // the draft's other fields do not matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [app, same, others, draft.org, draft.role, draft.url, draft.end, draft.d, today],
  );
  const offerLink =
    app && target?.addLink && target.addLink !== draft.url && !draft.links.includes(target.addLink)
      ? target.addLink
      : "";

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((p) => {
      const next = { ...p, [k]: v };
      // a CV named after the employer follows a corrected name
      if (k === "org" && p.cv.trim() && p.cv.trim() === p.org.trim()) next.cv = String(v).trim();
      if (!app && !typeTouched && (k === "org" || k === "role")) next.type = classifyType(next.org, next.role);
      return next;
    });
    setFilled((f) => {
      if (!f.has(k)) return f;
      const n = new Set(f);
      n.delete(k);
      return n;
    });
  };

  const swap = () => {
    setDraft((p) => {
      const next = swapNames(p);
      if (!app && !typeTouched) next.type = classifyType(next.org, next.role);
      return next;
    });
    // the fill marks move with the texts
    setFilled((f) => new Set([...f].map((k) => (k === "org" ? "role" : k === "role" ? "org" : k))));
  };

  /** The owner's own choice of type, which the guess from the names no longer changes. */
  const chooseType = (type: JobType) => {
    setTypeTouched(true);
    set("type", type);
  };

  const applyAd = (r: AdFields) => {
    const got: string[] = [];
    const next = { ...draft };
    const put = (k: AdField, v: string) => {
      if (!v || (app && String(next[k]).trim() !== "")) return;
      next[k] = v;
      got.push(k);
    };
    put("org", r.org);
    put("role", r.role);
    put("end", deadlineFromAd(r.end, next.d));
    put("how", r.how);
    put("att", r.att);
    put("url", /^https?:\/\/\S+$/.test(r.url) ? r.url : "");
    put("n", r.n != null ? String(r.n) : "");
    if (r.type in TYPES && !typeTouched) {
      next.type = r.type as JobType;
      got.push("type");
      setTypeTouched(true);
    }
    setDraft(next);
    setFilled(new Set(got));
    if (got.some((k) => moreKeys(next.status).includes(k))) setMore(true);
    return got.map((k) => LABELS[k]);
  };

  /** Shows the error and takes focus to the field, opening "Lisätiedot" when the field is in it. */
  const fail = (msg: string, field: string) => {
    setError(msg);
    if (moreKeys(draft.status).includes(field)) setMore(true);
    setTimeout(() => document.getElementById(`f-${field}`)?.focus(), 0);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const org = draft.org.trim();
    if (!org) return fail("Kirjoita työnantajan nimi.", "org");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.d))
      return fail(
        draft.status === "todo" ? "Valitse päivä, jolloin otit ilmoituksen talteen." : "Valitse hakupäivä.",
        "d",
      );
    const n = draft.n.trim() === "" ? null : Math.round(Number(draft.n));
    if (n != null && !(n >= 0)) return fail("Hakijoiden määrän pitää olla luku.", "n");
    const url = draft.url.trim();
    if (url && !/^https?:\/\//.test(url)) return fail("Linkin pitää alkaa https://", "url");
    if (blocked) {
      setError(
        same.app.status === "todo"
          ? "Ilmoitus on jo tallennetuissa paikoissa. Avaa aiempi kortti tai merkitse se haetuksi."
          : "Ilmoitus on jo hakulokissa. Avaa aiempi kortti tai tallenna uusi haku erillisenä.",
      );
      panelRef.current?.focus();
      return;
    }
    const events = recordStatus(draft.events, draft.status, draft.eventDate);
    const early = events.find((e) => e.d && e.d < draft.d);
    if (early)
      return setError(`${STATUS[early.status].label} ${fmtDate(early.d)} on ennen hakupäivää. Tarkista päivät.`);
    const doc = buildDoc(draft, app, new Date().toISOString());
    const id = app?.id ?? newId(draft.d, doc.org, doc.role);
    setSaving(true);
    setError("");
    if (!app) setSavingId(id);
    try {
      await onSave(id, doc, editSavedLabel(app, doc.status), { separate });
      onClose();
    } catch (err) {
      setSavingId("");
      if (err instanceof DuplicateAdError) {
        setRefusedFor(err.existing);
        setError("");
        setTimeout(() => panelRef.current?.focus(), 0);
        return;
      }
      setError(err instanceof UserFacingError ? err.message : "Tallennus epäonnistui. Yritä uudelleen.");
    } finally {
      setSaving(false);
    }
  };

  const del = async () => {
    if (!app) return;
    if (!armedDelete) return setArmedDelete(true);
    try {
      await onDelete(app);
      onClose();
    } catch (err) {
      setError(err instanceof UserFacingError ? err.message : "Poisto epäonnistui. Yritä uudelleen.");
    }
  };

  const title =
    app?.status === "todo" && draft.status !== "todo"
      ? "Merkitse haetuksi"
      : app
        ? "Muokkaa hakemusta"
        : draft.status === "todo"
          ? "Uusi tallennettu paikka"
          : "Uusi hakemus";
  const f = (k: string, size = "") => `field${size ? ` ${size}` : ""}${filled.has(k) ? " filled" : ""}`;
  // The deadline with "Jatkuva haku" and "Avoin hakemus" is always in view, and the send date for an application.
  const todo = draft.status === "todo";
  const sentField = (
    <div className="field s" key="d">
      <label htmlFor="f-d">{todo ? "Otettu talteen" : "Haettu"}</label>
      <input id="f-d" type="date" value={draft.d} onChange={(e) => set("d", e.target.value)} />
    </div>
  );
  const endField = (
    <DeadlineField
      className={f("end", "full")}
      end={draft.end}
      ref0={draft.d}
      openApp={draft.type === "open"}
      onChange={(v) => set("end", v)}
      onOpenApp={(on) =>
        chooseType(on ? "open" : app && app.type !== "open" ? app.type : closedType(draft.org, draft.role))
      }
    />
  );
  const moreFilled = moreKeys(draft.status).filter(
    (k) => k !== "type" && k !== "d" && String(draft[k as keyof Draft]).trim(),
  ).length;
  // the two details that earn XP: a tailored CV and a cover letter
  const xpFields = xpParts(draft).filter((p) => p.label === "Räätälöity CV" || p.label === "Saatekirje").length;
  // The stage this save adds to the history; or a hint when the chosen stage is there already.
  const adds = newStage(draft);
  const already = !adds && isStage(draft.status) && app?.status !== draft.status;
  return (
    <dialog ref={ref} className="frame dlg" aria-labelledby="dlgTitle" onClose={onClose} onCancel={onClose}>
      {target && (
        <form onSubmit={submit} noValidate>
          <div className="dlg-head">
            <h2 id="dlgTitle">{title}</h2>
            <span className="sub">
              {app
                ? `${app.org}${app.role ? ` · ${app.role}` : ""}`
                : target.prefill
                  ? "Jaettu ilmoitus talteen"
                  : "Uusi tehtävä kirjaan"}
            </span>
            <button type="button" className="btn x" aria-label="Sulje" onClick={onClose}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>
          <div className="dlg-body">
            <div className="dlg-main">
              {target.notice && (
                <p className="dlg-notice" role="status">
                  {target.notice}
                </p>
              )}
              {same && (
                <SameAdPanel
                  ref={panelRef}
                  match={same}
                  separate={separate}
                  onSeparate={(v) => {
                    setSeparate(v);
                    setError("");
                  }}
                  onOpen={() => onOpenOther(same.app)}
                  onApply={() => onApplyOther(same.app)}
                />
              )}
              {similar && (
                <SimilarPanel
                  match={similar}
                  onOpen={() => onOpenOther(similar.app, draft.url ? cleanUrl(draft.url.trim()) : "")}
                />
              )}
              {offerLink && (
                <div className="same-ad quiet" role="group" aria-label="Uusi linkki">
                  <span>
                    Uusi linkki samaan paikkaan: <b>{siteOf(offerLink) || offerLink}</b>
                  </span>
                  <button
                    type="button"
                    className="btn sel sm"
                    onClick={() => setDraft((p) => ({ ...p, links: [...p.links, offerLink] }))}
                  >
                    Lisää linkki tälle kortille
                  </button>
                </div>
              )}
              {assistant && (
                <AiFill key={app?.id ?? "new"} assistant={assistant} openByDefault={!app} onResult={applyAd} />
              )}
              <div className="fgrid">
                <div className={f("org")}>
                  <label htmlFor="f-org">Työnantaja</label>
                  <input
                    ref={firstField}
                    id="f-org"
                    type="text"
                    autoComplete="off"
                    value={draft.org}
                    onChange={(e) => set("org", e.target.value)}
                  />
                </div>
                <div className={`${f("role")} with-swap`}>
                  <label htmlFor="f-role">Tehtävä</label>
                  <input
                    id="f-role"
                    type="text"
                    autoComplete="off"
                    value={draft.role}
                    onChange={(e) => set("role", e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn swap"
                    title="Vaihda työnantaja ja tehtävä päikseen"
                    disabled={!draft.org.trim() && !draft.role.trim()}
                    onClick={swap}
                  >
                    Vaihda päikseen
                  </button>
                </div>
                <div className={f("url", "full")}>
                  <label htmlFor="f-url">Ilmoituksen linkki</label>
                  <input
                    id="f-url"
                    type="url"
                    inputMode="url"
                    placeholder="https://"
                    value={draft.url}
                    onChange={(e) => set("url", e.target.value)}
                  />
                  {draft.links.length > 0 && (
                    <ul className="more-links" aria-label="Muut linkit samaan ilmoitukseen">
                      {draft.links.map((l) => (
                        <li key={l}>
                          <a href={l} target="_blank" rel="noopener">
                            {siteOf(l) || l} ↗
                          </a>
                          <button
                            type="button"
                            className="linkbtn"
                            aria-label={`Poista linkki ${siteOf(l) || l}`}
                            onClick={() => setDraft((p) => ({ ...p, links: p.links.filter((x) => x !== l) }))}
                          >
                            Poista
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {!todo && sentField}
                {endField}
              </div>
              <fieldset className="status">
                <legend>Tila</legend>
                <div className="scards">
                  {(["todo", "wait", "no", "int", "offer"] as Status[]).map((k) => {
                    const gain = statusGain(draft, k);
                    return (
                      <label key={k} className="scard">
                        <input
                          type="radio"
                          name="status"
                          value={k}
                          checked={draft.status === k}
                          onChange={() => set("status", k)}
                        />
                        <i className="dot" style={{ background: STATUS[k].color }} />
                        <span className="lab">{STATUS[k].label}</span>
                        {gain > 0 && <span className="xp">+{gain}</span>}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {adds && (
                <div className="fgrid">
                  <div className="field s">
                    <label htmlFor="f-ed">{STATUS[adds].label}: päivä</label>
                    <input
                      id="f-ed"
                      type="date"
                      value={draft.eventDate}
                      onChange={(e) => set("eventDate", e.target.value)}
                    />
                  </div>
                  <span className="hint field">
                    Kirjataan hakemuksen historiaan. Valitse päivä, jolloin sait tiedon, jos se ei ollut tänään.
                  </span>
                </div>
              )}
              {draft.status === "int" && (
                <InterviewField
                  id="f-int"
                  value={draft.interviewAt}
                  min={draft.d}
                  onChange={(v) => set("interviewAt", v)}
                />
              )}
              {already && (
                <p className="hint">
                  {STATUS[draft.status].label} on jo historiassa, joten siitä ei tule pisteitä uudelleen. Jos aiempi
                  merkintä oli virhe, korjaa se historiasta.
                </p>
              )}
              {app && app.status !== "todo" && (
                <HistoryBox draft={draft} onFix={(fix) => setDraft((p) => ({ ...p, ...fix }))} />
              )}
              <details
                className="more-fields"
                open={more}
                onToggle={(e) => setMore((e.target as HTMLDetailsElement).open)}
              >
                <summary>
                  <PixelIcon name="right" />
                  <PixelIcon name="down" />
                  Lisätiedot
                  <span className="sub">
                    {moreFilled ? `${moreFilled} täytetty` : "CV-versio, liitteet, hakutapa, hakijamäärä ja palaute"}
                    {!todo && ` · XP-kohdat ${xpFields} / 2`}
                  </span>
                </summary>
                <h3 className="group-h">Lähetys</h3>
                <div className="fgrid">
                  <CvChoice
                    key={`cv${round}`}
                    className={f("cv", "full")}
                    value={draft.cv}
                    org={draft.org}
                    xp={todo ? undefined : XP_RULES.tailoredCv}
                    onChange={(v) => set("cv", v)}
                  />
                  <AttachmentChoice
                    key={`att${round}`}
                    className={f("att", "full")}
                    value={draft.att}
                    xp={todo ? undefined : XP_RULES.coverLetter}
                    onChange={(v) => set("att", v)}
                  />
                  <HowChoice
                    key={`how${round}`}
                    className={f("how", "full")}
                    value={draft.how}
                    onChange={(v) => set("how", v)}
                  />
                  {todo && sentField}
                  <div className={f("type", "m")}>
                    <label htmlFor="f-type">Tehtävätyyppi</label>
                    <select id="f-type" value={draft.type} onChange={(e) => chooseType(e.target.value as JobType)}>
                      {(Object.keys(TYPES) as JobType[]).map((k) => (
                        <option key={k} value={k}>
                          {TYPES[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <h3 className="group-h">Hakijamäärä ja palaute</h3>
                <div className="fgrid">
                  <div className={f("n", "s")}>
                    <label htmlFor="f-n">Hakijoiden määrä</label>
                    <input
                      ref={nField}
                      id="f-n"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      placeholder="ei ilmoitettu"
                      value={draft.n}
                      onChange={(e) => set("n", e.target.value)}
                    />
                  </div>
                  <label className="check field auto">
                    <input type="checkbox" checked={draft.nPlus} onChange={(e) => set("nPlus", e.target.checked)} />
                    <span>
                      Vähintään <span className="sr">(esim. 500+)</span>
                      <span aria-hidden="true">(500+)</span>
                    </span>
                  </label>
                  <div className="field" style={{ flexGrow: 3 }}>
                    <label htmlFor="f-note">Palaute ja lisätieto</label>
                    <input
                      id="f-note"
                      type="text"
                      placeholder="esim. sijoitus nro 2, palaute"
                      value={draft.note}
                      onChange={(e) => set("note", e.target.value)}
                    />
                  </div>
                </div>
              </details>
            </div>
            <Reward draft={draft} app={app} apps={apps} goal={goal} today={today} />
          </div>
          {error && (
            <p className="ferr" role="alert">
              {error}
            </p>
          )}
          <div className="factions">
            {app && (
              <button type="button" className={`btn danger${armedDelete ? " confirm" : ""}`} onClick={() => void del()}>
                {armedDelete ? "Vahvista poisto" : "Poista"}
              </button>
            )}
            <div className="right">
              <button type="button" className="btn" onClick={onClose}>
                Peruuta
              </button>
              <SaveButton saving={saving} draft={draft} app={app} apps={apps} goal={goal} today={today} />
            </div>
          </div>
        </form>
      )}
    </dialog>
  );
}

/**
 * "Haku päättyy": a calendar day or "Jatkuva haku", which is also what an empty deadline means (an ad without a
 * date), so a new card starts as continuous and the chip takes a day away. "Avoin hakemus" beside it is the type
 * `open` (the same choice as "Tehtävätyyppi"): an on/off chip, never on together with "Jatkuva haku". A day is stored with its
 * year ("31.1.2027"). An older value is shown as read and kept as typed until it is changed, so "30.11. klo 16"
 * keeps its time; words the app cannot read ("heti") are shown as they are.
 */
function DeadlineField({
  className,
  end,
  ref0,
  openApp,
  onChange,
  onOpenApp,
}: {
  className: string;
  end: string;
  /** The day the deadline's year is read from (saved or sent), for a value without one. */
  ref0: string;
  /** The type is "Avoin hakemus". */
  openApp: boolean;
  onChange: (end: string) => void;
  onOpenApp: (on: boolean) => void;
}) {
  const v = readDeadline(end, ref0);
  const continuous = v.kind === "open" && !openApp;
  const note =
    v.kind === "open" && openApp
      ? "Ei vastaa tiettyyn ilmoitukseen, joten hakuaikaa ei tarvita."
      : v.kind === "date"
        ? longDate(v.iso)
        : v.kind === "open"
          ? "Haku on auki toistaiseksi. Valitse päivä, jos ilmoitus kertoo määräajan."
          : `Ilmoituksessa: ${v.text}. Valitse päivä, jos se tiedetään.`;
  return (
    <div className={`${className} deadline-field`}>
      <label htmlFor="f-end">Haku päättyy</label>
      <div className="deadline-row">
        <input
          id="f-end"
          type="date"
          aria-describedby="f-end-note"
          value={v.kind === "date" ? v.iso : ""}
          onChange={(e) => onChange(e.target.value ? finDate(e.target.value) : "")}
        />
        <div className="deadline-kind">
          <button
            type="button"
            className="chip"
            aria-pressed={continuous}
            onClick={() => {
              if (continuous) return;
              onChange(CONTINUOUS);
              if (openApp) onOpenApp(false);
            }}
          >
            Jatkuva haku
          </button>
          <button type="button" className="chip" aria-pressed={openApp} onClick={() => onOpenApp(!openApp)}>
            Avoin hakemus
          </button>
        </div>
      </div>
      <div className="deadline-note">
        <span className="hint" id="f-end-note">
          {note}
        </span>
      </div>
    </div>
  );
}

/**
 * "Tämä ilmoitus on jo tallessa": the stored card with its status, its day and why it matched. A saved place is
 * opened or marked applied; for a sent application a new card can still be kept separate (applying again).
 */
function SameAdPanel({
  ref,
  match,
  separate,
  onSeparate,
  onOpen,
  onApply,
}: {
  ref: React.Ref<HTMLDivElement>;
  match: SameAd<Application>;
  separate: boolean;
  onSeparate: (v: boolean) => void;
  onOpen: () => void;
  onApply: () => void;
}) {
  const a = match.app;
  const todo = a.status === "todo";
  if (separate)
    return (
      <div className="same-ad quiet" ref={ref} tabIndex={-1} role="status">
        <span>Tallennetaan uutena hakuna, aiempi kortti säilyy ennallaan.</span>
        <button type="button" className="linkbtn" onClick={() => onSeparate(false)}>
          Peru
        </button>
      </div>
    );
  return (
    <div className="same-ad" ref={ref} tabIndex={-1} role="group" aria-labelledby="sameH">
      <h3 id="sameH">Tämä ilmoitus on jo tallessa</h3>
      <p className="same-card">
        <b>{a.org}</b>
        {a.role && <span>· {a.role}</span>}
        <span className="same-meta">
          <i className="dot" style={{ background: STATUS[a.status].color }} />
          {STATUS[a.status].label} · {todo ? `Tallennettu ${fmtDate(a.d)}` : sentLabel(a.d)}
        </span>
      </p>
      <p className="sub">{match.reason}.</p>
      <div className="same-actions">
        <button type="button" className="btn sel" onClick={onOpen}>
          Avaa aiempi
        </button>
        {todo ? (
          <button type="button" className="btn" onClick={onApply}>
            Merkitse haetuksi
          </button>
        ) : (
          <button type="button" className="linkbtn" onClick={() => onSeparate(true)}>
            Haen uudelleen: tallenna erillisenä
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * "Mahdollisesti sama paikka": the same employer and a close title, but not the same link. Never blocks: "Avaa
 * aiempi" opens the stored card (with the new link offered for it), "Tallenna erillisenä" saves this one (a submit
 * button of the form). A weak
 * match (signs of a separate job) puts the separate save first.
 */
function SimilarPanel({ match, onOpen }: { match: Similar<Application>; onOpen: () => void }) {
  const a = match.app;
  const weak = match.strength === "weak";
  const open = (
    <button type="button" className={weak ? "btn" : "btn sel"} onClick={onOpen} key="open">
      Avaa aiempi
    </button>
  );
  const separate = (
    <button type="submit" className={weak ? "btn sel" : "btn"} key="sep">
      Tallenna erillisenä
    </button>
  );
  return (
    <div className={`same-ad${weak ? " weak" : ""}`} role="group" aria-labelledby="similarH">
      <h3 id="similarH">{weak ? "Samanniminen paikka samalta työnantajalta" : "Mahdollisesti sama paikka"}</h3>
      <p className="same-card">
        <b>{a.org}</b>
        {a.role && <span>· {a.role}</span>}
        <span className="same-meta">
          <i className="dot" style={{ background: STATUS[a.status].color }} />
          {STATUS[a.status].label} · {a.status === "todo" ? `Tallennettu ${fmtDate(a.d)}` : sentLabel(a.d)}
        </span>
      </p>
      <p className="sub">{match.reason}.</p>
      <div className="same-actions">{weak ? [separate, open] : [open, separate]}</div>
    </div>
  );
}

interface PreviewProps {
  draft: Draft;
  app: Application | null;
  apps: Application[];
  goal: number;
  today: string;
}
/** Game state before and after saving the draft, to show what the save is worth. */
function usePreview({ draft, app, apps, goal, today }: PreviewProps) {
  return useMemo(() => {
    const id = app?.id ?? "__draft__";
    const next = normalize(id, { ...buildDoc(draft, app, "") }, today);
    const others = apps.filter((a) => a.id !== id);
    const before = gameState(apps, goal, today);
    const after = gameState(next.status === "todo" ? others : [...others, next], goal, today);
    return { next, before, after, gain: after.xp - before.xp };
  }, [draft, app, apps, goal, today]);
}

function SaveButton({ saving, ...p }: PreviewProps & { saving: boolean }) {
  const { gain } = usePreview(p);
  return (
    <button type="submit" className="btn primary" disabled={saving}>
      {saving ? "Tallennetaan…" : gain > 0 ? `Tallenna · +${gain} XP` : "Tallenna"}
    </button>
  );
}

/** PALKKIO: what this application is worth, the XP bar before → after and the weekly goal. */
function Reward(p: PreviewProps) {
  const { next, before, after, gain } = usePreview(p);
  const L = before.level;
  const span = L.to - L.from;
  const basePct = Math.min(100, ((before.xp - L.from) / span) * 100);
  const gainPct = Math.max(0, Math.min(100 - basePct, (gain / span) * 100));
  const parts = xpParts(next);
  const weekBonus = after.weeks.met - before.weeks.met;
  const isNew = !p.app || p.app.status === "todo";
  const todo = next.status === "todo";
  const thisWeek = isNew && !todo && weekKey(next.d) === weekKey(p.today);
  const w = before.weeks;
  const segs = Math.min(p.goal, 10);
  const left = p.goal - w.thisWeek - 1;
  const hint = todo
    ? "Tallennettu paikka ei vielä tuo XP:tä. Se tulee, kun merkitset hakemuksen haetuksi."
    : !thisWeek
      ? null
      : left > 0
        ? `Vielä ${left} ${left === 1 ? "hakemus" : "hakemusta"}, niin viikkotavoite täyttyy (+20 XP).`
        : left === 0
          ? `Tämä hakemus täyttää viikkotavoitteen${w.current ? ` ja jatkaa putken ${w.current + 1} viikkoon` : ""}.`
          : "Viikkotavoite on jo täynnä. Hyvä tahti!";
  return (
    <aside className="reward" aria-labelledby="rewardH">
      <h3 id="rewardH">PALKKIO</h3>
      <div className="reward-grid">
        {parts.map((x) => (
          <span key={x.label} style={{ display: "contents" }}>
            <span>{x.label}</span>
            <span className="xp">+{x.xp}</span>
          </span>
        ))}
        {weekBonus > 0 && (
          <>
            <span>Viikkotavoite täynnä</span>
            <span className="xp">+{weekBonus * 20}</span>
          </>
        )}
      </div>
      <div className="divider" style={{ margin: 0 }} />
      <div className="reward-total" aria-live="polite">
        <span>{isNew ? "Yhteensä" : "Muutos"}</span>
        <span className="v">
          {gain >= 0 ? "+" : "−"}
          {Math.abs(gain)} XP
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className="k">
          XP {before.xp} → {after.xp}
          {after.level.n > L.n && <span className="accent"> · TASO {after.level.n}!</span>}
        </span>
        <div className="meter" aria-hidden="true">
          <i style={{ width: `${basePct}%` }} />
          <i className="gain" style={{ width: `${gainPct}%` }} />
        </div>
      </div>
      {thisWeek && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span className="k">
            VKO {w.thisWeek} → {w.thisWeek + 1} / {p.goal}
          </span>
          <div className="segs fluid int" aria-hidden="true">
            {Array.from({ length: segs }, (_, i) => (
              <i key={i} className={i < w.thisWeek ? "on" : i === w.thisWeek ? "next" : undefined} />
            ))}
          </div>
        </div>
      )}
      {hint && <span className="hint">{hint}</span>}
    </aside>
  );
}

function AiFill({
  assistant,
  openByDefault,
  onResult,
}: {
  assistant: Assistant;
  openByDefault: boolean;
  onResult: (r: AdFields) => string[];
}) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ msg: string; err?: boolean }>({ msg: "" });
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(openByDefault);
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);
  if (hidden) return status.msg ? <p className="ai-status err">{status.msg}</p> : null;

  const run = async () => {
    if (!text.trim() && !file) return setStatus({ msg: "Liitä ensin ilmoituksen teksti tai kuvakaappaus.", err: true });
    ctl.current = new AbortController();
    setBusy(true);
    setStatus({ msg: "Claude lukee ilmoitusta…" });
    try {
      const got = onResult(await assistant.fillFromAd(text, file, ctl.current.signal));
      setStatus(
        got.length
          ? { msg: `Täytettiin ${got.length} kenttää: ${got.join(", ")}. Tarkista tiedot ennen tallennusta.` }
          : { msg: "Ilmoituksesta ei löytynyt uusia tietoja.", err: true },
      );
      if (got.length) setOpen(false);
    } catch (e) {
      const err =
        e instanceof UserFacingError
          ? e
          : new UserFacingError("Ilmoituksen lukeminen epäonnistui. Yritä uudelleen.", "");
      setStatus(err.message ? { msg: err.message, err: true } : { msg: "" });
      if (err.fatal) setHidden(true);
    } finally {
      setBusy(false);
      ctl.current = null;
    }
  };

  return (
    <>
      <details className="ai" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
        <summary>
          LIITÄ ILMOITUS <span>· Claude täyttää kentät puolestasi</span>
        </summary>
        <textarea
          aria-label="Työpaikkailmoituksen teksti"
          rows={3}
          placeholder="Liitä työpaikkailmoituksen teksti tähän. Claude poimii siitä työnantajan, tehtävän, määräajan ja muut tiedot."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="ai-row">
          <button type="button" className="btn sel" disabled={busy} onClick={() => void run()}>
            {busy ? "Luetaan…" : "Täytä kentät"}
          </button>
          {busy && (
            <button type="button" className="btn" onClick={() => ctl.current?.abort()}>
              Pysäytä
            </button>
          )}
          {assistant.imageTypes.length > 0 && (
            <label className="btn filebtn">
              {file ? `Kuva: ${file.name}` : "Lataa ilmoitus kuvana"}
              <input
                type="file"
                accept={assistant.imageTypes.join(",")}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </div>
      </details>
      {status.msg && (
        <p className={`ai-status${status.err ? " err" : ""}`} role="status">
          {status.msg}
        </p>
      )}
    </>
  );
}
