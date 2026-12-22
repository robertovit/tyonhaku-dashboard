/** `todo` = saved ad, not applied yet: it earns no XP and stays out of the statistics until applied. */
export type Status = "offer" | "int" | "wait" | "no" | "todo";
export type JobType = "trainee" | "expert" | "open";
/** Outcomes reached after sending; each one is recorded once in `events` (see lib/history.ts). */
export type Stage = "int" | "offer" | "no";
export const STAGES: Stage[] = ["int", "offer", "no"];
export const isStage = (s: string): s is Stage => (STAGES as string[]).includes(s);

/** A stage reached on day `d` (YYYY-MM-DD; "" = not known, e.g. data from before the history existed). */
export interface StageEvent {
  status: Stage;
  d: string;
}

/** Current shape of a stored application document. Bump SCHEMA and extend normalize() when fields change. */
export const SCHEMA = 5;

export interface ApplicationDoc {
  schema: number;
  d: string; // applied, YYYY-MM-DD
  end: string; // deadline: "31.1.2027" from the picker, "jatkuva haku", "" (none), or older text like "31.10."
  org: string;
  role: string;
  how: string;
  att: string;
  cv: string;
  note: string;
  url: string;
  /** More links to the same ad, e.g. the employer's own page beside a LinkedIn ad (schema 3). */
  links: string[];
  status: Status;
  type: JobType;
  n: number | null; // number of applicants, when announced
  nPlus: boolean; // "500+"
  createdAt: string;
  updatedAt: string;
  snoozeUntil: string; // YYYY-MM-DD, hides the follow-up reminder until then
  events: StageEvent[]; // stages reached after sending (interview, offer, rejection); `d` above stays the send date
  /** The next interview, local wall time "YYYY-MM-DDTHH:MM" or a day "YYYY-MM-DD"; "" = none (schema 4). */
  interviewAt: string;
  /** The day the applicant last asked the employer how the search is going (YYYY-MM-DD); "" = never (schema 5). */
  asked: string;
}

export interface Application extends ApplicationDoc {
  id: string;
  top: boolean; // note says the applicant ranked first ("nro 1")
}

export const STATUS: Record<Status, { label: string; color: string }> = {
  offer: { label: "Tarjous", color: "var(--st-offer)" },
  int: { label: "Haastattelu", color: "var(--st-int)" },
  wait: { label: "Hakemus lähetetty", color: "var(--st-wait)" },
  no: { label: "Ei valittu", color: "var(--st-no)" },
  todo: { label: "Tallennettu paikka", color: "var(--st-todo)" },
};
/** Outcomes of sent applications, in display order (`todo` is not an outcome). */
export const STATUS_ORDER: Status[] = ["offer", "int", "wait", "no"];

export const TYPES: Record<JobType, string> = {
  trainee: "Trainee / harjoittelu",
  expert: "Asiantuntija / muu",
  open: "Avoin hakemus",
};

// "Avoin hakemus" as ads and applicants write it, also inflected and in English or Swedish. Not a continuous search:
// that is a real opening without a deadline.
const OPEN_APPLICATION =
  /avoi(n|met|mia|nta|men) (työ)?hak(e?mu|u\b)|spontaani\w* hakemu|\b(open|spontaneous|unsolicited|speculative) (job )?applications?\b|(öppen|spontan) ?ansök/;

export function classifyType(org: string, role: string): JobType {
  const s = `${org} ${role}`.toLowerCase();
  if (OPEN_APPLICATION.test(s)) return "open";
  if (/trainee|harjoittel|kesätyö|summer/.test(s)) return "trainee";
  return "expert";
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HTTP = /^https?:\/\//;
const INTERVIEW_AT = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/;
/** Extra links: web addresses only, each once, never the main link again. */
function cleanLinks(raw: unknown, url: string): string[] {
  const out: string[] = [];
  for (const v of Array.isArray(raw) ? (raw as unknown[]) : [])
    if (typeof v === "string" && HTTP.test(v.trim()) && v.trim() !== url && !out.includes(v.trim())) out.push(v.trim());
  return out.slice(0, 10);
}
const str = (v: unknown) => (typeof v === "string" ? v : "");

/**
 * The stored history, cleaned: one event per stage, none for a saved ad. A document from before the history
 * (schema 1) gets one event for its current status with an unknown date; nothing earlier is guessed, so an old
 * rejection does not say whether there was an interview. The current status is always in the history.
 */
function cleanEvents(raw: unknown, status: Status): StageEvent[] {
  if (status === "todo") return [];
  const out: StageEvent[] = [];
  for (const e of Array.isArray(raw) ? (raw as unknown[]) : []) {
    const s = str((e as { status?: unknown } | null)?.status);
    if (!isStage(s) || out.some((x) => x.status === s)) continue;
    const d = str((e as { d?: unknown }).d);
    out.push({ status: s, d: ISO_DATE.test(d) ? d : "" });
  }
  if (isStage(status) && !out.some((x) => x.status === status)) out.push({ status, d: "" });
  return out;
}

/** Turns any stored document (old or partial) into a complete Application. */
export function normalize(id: string, raw: Record<string, unknown> | undefined, today: string): Application {
  const x = raw ?? {};
  const status = str(x.status) as Status;
  const type = str(x.type) as JobType;
  const n = typeof x.n === "number" && Number.isFinite(x.n) ? x.n : null;
  const note = str(x.note);
  const url = str(x.url);
  const st: Status = status in STATUS ? status : "wait";
  return {
    id,
    schema: typeof x.schema === "number" ? x.schema : SCHEMA,
    d: ISO_DATE.test(str(x.d)) ? str(x.d) : today,
    end: str(x.end),
    org: str(x.org) || "(nimetön)",
    role: str(x.role),
    how: str(x.how),
    att: str(x.att),
    cv: str(x.cv),
    note,
    url: HTTP.test(url) ? url : "",
    links: cleanLinks(x.links, url),
    status: st,
    type: type in TYPES ? type : classifyType(str(x.org), str(x.role)),
    n,
    nPlus: !!x.nPlus,
    createdAt: str(x.createdAt),
    updatedAt: str(x.updatedAt),
    snoozeUntil: ISO_DATE.test(str(x.snoozeUntil)) ? str(x.snoozeUntil) : "",
    events: cleanEvents(x.events, st),
    interviewAt: st !== "todo" && INTERVIEW_AT.test(str(x.interviewAt)) ? str(x.interviewAt) : "",
    asked: st !== "todo" && ISO_DATE.test(str(x.asked)) ? str(x.asked) : "",
    top: /n(r|ro)\.? ?1\b/i.test(note),
  };
}

/** The stored part of an application (drops derived fields). */
export function toDoc(a: Application | ApplicationDoc): ApplicationDoc {
  return {
    schema: SCHEMA,
    d: a.d,
    end: a.end,
    org: a.org,
    role: a.role,
    how: a.how,
    att: a.att,
    cv: a.cv,
    note: a.note,
    url: a.url,
    links: [...a.links],
    status: a.status,
    type: a.type,
    n: a.n,
    nPlus: a.n != null && a.nPlus,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    snoozeUntil: a.snoozeUntil,
    events: a.events.map((e) => ({ status: e.status, d: e.d })),
    interviewAt: a.interviewAt,
    asked: a.asked,
  };
}

export function slug(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[äå]/g, "a")
      .replace(/ö/g, "o")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "hakemus"
  );
}
export const newId = (d: string, org: string, role: string) =>
  `${d}-${slug(`${org} ${role}`)}-${Math.random().toString(36).slice(2, 6)}`;
