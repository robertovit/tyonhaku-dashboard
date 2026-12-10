import { useId, useRef, useState } from "react";
import { ATTACHMENTS, HOW_OPTIONS, howOption, readAtt, writeAtt } from "../lib/choices";

/** "+5 XP" beside a field: grey until the field earns it, then lime with a check. */
export function XpTag({ on, text }: { on: boolean; text: string }) {
  return (
    <span className={`xp-tag${on ? " on" : ""}`}>
      {on && <span aria-hidden="true">✓ </span>}
      {text}
      <span className="vh">{on ? " (saatu)" : " (ei vielä)"}</span>
    </span>
  );
}

function Chip({
  on,
  onClick,
  disabled,
  children,
}: {
  on: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button type="button" className="btn chip" aria-pressed={on} disabled={disabled} onClick={onClick}>
      {on && <span aria-hidden="true">✓ </span>}
      {children}
    </button>
  );
}

function Head({ id, label, xp }: { id: string; label: string; xp?: React.ReactNode }) {
  return (
    <div className="choice-head">
      <span className="lbl" id={id}>
        {label}
      </span>
      {xp}
    </div>
  );
}

const focusSoon = (ref: React.RefObject<HTMLInputElement | null>) => setTimeout(() => ref.current?.focus(), 0);

/**
 * CV-versio: the employer's name (what the owner usually calls a tailored CV), "Yleis-CV" (left empty) or another
 * name typed. A tailored CV earns XP (`xp`, left out for a saved place, which earns nothing yet).
 */
export function CvChoice({
  value,
  org,
  xp,
  className,
  onChange,
}: {
  value: string;
  org: string;
  xp?: number;
  className: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [pick, setPick] = useState<"gen" | "custom" | null>(null);
  const v = value.trim();
  const o = org.trim();
  const mode = pick === "custom" ? "custom" : v ? (o && v === o ? "org" : "custom") : pick;
  return (
    <div className={`${className} choice`} role="group" aria-labelledby={id}>
      <Head id={id} label="CV-versio" xp={xp != null && <XpTag on={!!v} text={`+${xp} XP`} />} />
      <div className="chips">
        <Chip
          on={mode === "org"}
          disabled={!o}
          onClick={() => {
            setPick(null);
            onChange(mode === "org" ? "" : o);
          }}
        >
          {o || "Työnantajan nimi"}
        </Chip>
        <Chip
          on={mode === "gen"}
          onClick={() => {
            setPick(mode === "gen" ? null : "gen");
            onChange("");
          }}
        >
          Yleis-CV
        </Chip>
        <Chip
          on={mode === "custom"}
          onClick={() => {
            if (mode === "custom") {
              setPick(null);
              onChange("");
            } else {
              setPick("custom");
              onChange("");
              focusSoon(input);
            }
          }}
        >
          Muu nimi…
        </Chip>
      </div>
      {mode === "custom" && (
        <input
          ref={input}
          id="f-cv"
          type="text"
          aria-label="CV-version nimi"
          placeholder="esim. CV_Data_2026"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {mode === "gen" && xp != null && <span className="hint">Yleis-CV ei tuo räätälöinnin XP:tä.</span>}
    </div>
  );
}

/** Liitteet: toggles for the usual attachments and "+ Muu" for anything else; the cover letter earns XP. */
export function AttachmentChoice({
  value,
  xp,
  className,
  onChange,
}: {
  value: string;
  xp?: number;
  className: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const read = readAtt(value);
  /** The "Muu" text as typed (separators and all); null until it is edited. */
  const [other, setOther] = useState<string | null>(null);
  const otherText = other ?? read.other;
  const showOther = other !== null || read.other !== "";
  const toggle = (k: string) =>
    onChange(writeAtt(read.picked.includes(k) ? read.picked.filter((x) => x !== k) : [...read.picked, k], otherText));
  return (
    <div className={`${className} choice`} role="group" aria-labelledby={id}>
      <Head
        id={id}
        label="Liitteet"
        xp={xp != null && <XpTag on={/saatekirje/i.test(value)} text={`saatekirje +${xp} XP`} />}
      />
      <div className="chips">
        {ATTACHMENTS.map((a) => (
          <Chip key={a.key} on={read.picked.includes(a.key)} onClick={() => toggle(a.key)}>
            {a.label}
          </Chip>
        ))}
        <Chip
          on={showOther}
          onClick={() => {
            if (showOther) {
              setOther(null);
              onChange(writeAtt(read.picked, ""));
            } else {
              setOther("");
              focusSoon(input);
            }
          }}
        >
          Muu…
        </Chip>
      </div>
      {showOther && (
        <input
          ref={input}
          id="f-att"
          type="text"
          aria-label="Muut liitteet"
          placeholder="esim. kuvat, näytetyö"
          value={otherText}
          onChange={(e) => {
            setOther(e.target.value);
            onChange(writeAtt(read.picked, e.target.value));
          }}
        />
      )}
    </div>
  );
}

/** Hakutapa: one of the usual ways, or another typed under "Muu". */
export function HowChoice({
  value,
  className,
  onChange,
}: {
  value: string;
  className: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [custom, setCustom] = useState(false);
  const known = custom ? undefined : howOption(value);
  const isCustom = custom || (!known && value.trim() !== "");
  return (
    <div className={`${className} choice`} role="group" aria-labelledby={id}>
      <Head id={id} label="Hakutapa" />
      <div className="chips">
        {HOW_OPTIONS.map((o) => (
          <Chip
            key={o}
            on={known === o}
            onClick={() => {
              setCustom(false);
              onChange(known === o ? "" : o);
            }}
          >
            {o}
          </Chip>
        ))}
        <Chip
          on={isCustom}
          onClick={() => {
            if (isCustom) {
              setCustom(false);
              onChange("");
            } else {
              setCustom(true);
              onChange("");
              focusSoon(input);
            }
          }}
        >
          Muu…
        </Chip>
      </div>
      {isCustom && (
        <input
          ref={input}
          id="f-how"
          type="text"
          aria-label="Muu hakutapa"
          placeholder="esim. rekrytointipalvelu"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
