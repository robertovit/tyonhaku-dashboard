// The ready-made choices of the edit dialog's "Lisätiedot": attachments and the way of applying. They are still
// stored as plain text ("CV, saatekirje"), so older documents and anything typed by hand keep working.

import { classifyType, type JobType } from "./model";

/** The type when "Avoin hakemus" is switched off: guessed from the names, but never an open application again. */
export function closedType(org: string, role: string): JobType {
  const t = classifyType(org, role);
  return t === "open" ? "expert" : t;
}

/** Employer and role the other way round (a shared ad's title can be split wrong). A CV named after the employer
 *  follows the new name. */
export const swapNames = <T extends { org: string; role: string; cv: string }>(p: T): T => ({
  ...p,
  org: p.role,
  role: p.org,
  cv: p.cv.trim() && p.cv.trim() === p.org.trim() ? p.role.trim() : p.cv,
});

/** Attachments offered as toggles: the stored word and the chip's text. */
export const ATTACHMENTS = [
  { key: "CV", label: "CV" },
  { key: "saatekirje", label: "Saatekirje" },
  { key: "tutkintotodistus", label: "Tutkintotodistus" },
  { key: "työtodistukset", label: "Työtodistukset" },
  { key: "portfolio", label: "Portfolio" },
] as const;

/** Ways of applying offered as one choice; anything else is typed under "Muu". */
export const HOW_OPTIONS = ["Nettilomake", "Sähköposti", "LinkedIn", "Duunitori"] as const;

const SEP = /\s*(?:[,;+&]|\sja\s)\s*/i;

/** The attachments text split into the offered ones (in their own order) and the rest, as typed. */
export function readAtt(att: string): { picked: string[]; other: string } {
  const picked = new Set<string>();
  const other: string[] = [];
  for (const part of att.split(SEP).map((s) => s.trim())) {
    if (!part) continue;
    const known = ATTACHMENTS.find((x) => x.key.toLowerCase() === part.toLowerCase());
    if (known) picked.add(known.key);
    else other.push(part);
  }
  return { picked: ATTACHMENTS.map((x) => x.key).filter((k) => picked.has(k)), other: other.join(", ") };
}

/** Back into one text: the offered ones first, then the rest ("CV, saatekirje, kuvat"). */
export const writeAtt = (picked: readonly string[], other: string) =>
  [...ATTACHMENTS.map((x) => x.key).filter((k) => picked.includes(k)), other.trim()].filter(Boolean).join(", ");

/** The offered way of applying that the text is, if any ("sähköposti" is Sähköposti). */
export const howOption = (how: string) => HOW_OPTIONS.find((o) => o.toLowerCase() === how.trim().toLowerCase());

interface Details {
  cv: string;
  att: string;
}
/**
 * "Merkitse haetuksi" ticks the two details that earn XP (a cover letter, a tailored CV) as they were in the last
 * sent application, unless the saved card has them already. The owner unticks what was different this time.
 */
export function applyDefaults(app: Details, sent: (Details & { d: string; updatedAt: string })[]) {
  const last = sent.reduce<(typeof sent)[number] | undefined>(
    (b, a) => (!b || a.d > b.d || (a.d === b.d && a.updatedAt > b.updatedAt) ? a : b),
    undefined,
  );
  return {
    letter: /saatekirje/i.test(app.att) || (!!last && /saatekirje/i.test(last.att)),
    cv: !!app.cv.trim() || (!!last && !!last.cv.trim()),
  };
}

/**
 * The card's attachments and CV version with the two ticks applied: a cover letter goes in beside the CV, and a
 * tailored CV is named after the employer unless the card names it already.
 */
export function withTicks(app: Details & { org: string }, letter: boolean, cv: boolean): Details {
  const r = readAtt(app.att);
  const picked = letter
    ? [...(app.att.trim() ? r.picked : ["CV"]), "saatekirje"]
    : r.picked.filter((k) => k !== "saatekirje");
  return { att: writeAtt(picked, r.other), cv: cv ? app.cv.trim() || app.org.trim() : "" };
}
