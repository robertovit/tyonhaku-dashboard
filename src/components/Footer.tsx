import { useId, useRef, useState } from "react";
import { PHONE, useMedia } from "../hooks/useMedia";
import { usePopup } from "../hooks/usePopup";
import { fmtDate } from "../lib/dates";
import type { Application } from "../lib/model";
import type { Followup } from "../lib/stats";
import { BookmarkletHelp } from "./Bookmarklet";
import { BuildStamp, PixelIcon } from "./Pixels";

/**
 * The end of every view, icons only: on Tänään the clock with the number of reminders set for later, the gear with the
 * rarely needed actions, and under them the build time in tiny pixel digits (tells which version the phone runs).
 */
export function AppFooter({
  reminders,
  onReminder,
  onCsv,
  onExport,
  onImport,
  canAdd,
  logoutUrl,
}: {
  /** Follow-ups put off to a later day; empty outside Tänään. */
  reminders: Followup[];
  onReminder: (a: Application) => void;
  /** CSV download of everything stored. */
  onCsv: (() => void) | null;
  onExport: (() => void) | null;
  onImport: ((file: File) => void) | null;
  canAdd: boolean;
  logoutUrl: string | undefined;
}) {
  const phone = useMedia(PHONE);
  const [help, setHelp] = useState(false);
  const bookmarklet = canAdd && !phone; // the phone has the share menu
  return (
    <footer>
      {reminders.length > 0 && <Reminders items={reminders} onPick={onReminder} />}
      {(onCsv || onExport || onImport || bookmarklet || logoutUrl) && (
        <GearMenu
          onCsv={onCsv}
          onExport={onExport}
          onImport={onImport}
          onHelp={bookmarklet ? () => setHelp(!help) : null}
          logoutUrl={logoutUrl}
        />
      )}
      {bookmarklet && help && <BookmarkletHelp />}
      <BuildStamp at={import.meta.env.VITE_BUILT_AT} commit={import.meta.env.VITE_COMMIT} />
    </footer>
  );
}

/** "🕒 3": reminders that are not due yet. A tap lists the days and employers; one opens the application. */
function Reminders({ items, onPick }: { items: Followup[]; onPick: (a: Application) => void }) {
  const { open, toggle, place, close, wrapRef, btnRef } = usePopup();
  const id = useId();
  const sorted = [...items].sort((x, y) => x.app.snoozeUntil.localeCompare(y.app.snoozeUntil));
  return (
    <div className="pop-wrap" ref={wrapRef}>
      <button
        type="button"
        ref={btnRef}
        className="foot-btn reminders pix"
        aria-label={`${items.length} ${items.length === 1 ? "muistutus" : "muistutusta"} myöhemmin`}
        title="Muistutukset"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={toggle}
      >
        <PixelIcon name="clock" />
        {items.length}
      </button>
      {open && (
        <div
          className={`pop${place.below ? " below" : ""}`}
          style={place.style}
          id={id}
          role="group"
          aria-label="Muistutukset"
        >
          <h2>Muistutukset</h2>
          <ul>
            {sorted.map(({ app }) => (
              <li key={app.id}>
                <button
                  type="button"
                  className="pop-item"
                  onClick={() => {
                    close();
                    onPick(app);
                  }}
                >
                  <span className="pop-date pix">{fmtDate(app.snoozeUntil)}</span>
                  {app.org}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function GearMenu({
  onCsv,
  onExport,
  onImport,
  onHelp,
  logoutUrl,
}: {
  onCsv: (() => void) | null;
  onExport: (() => void) | null;
  onImport: ((file: File) => void) | null;
  onHelp: (() => void) | null;
  logoutUrl: string | undefined;
}) {
  const { open, toggle, place, close, wrapRef, btnRef } = usePopup();
  const fileRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const run = (act: () => void) => () => {
    close();
    act();
  };
  return (
    <div className="pop-wrap end" ref={wrapRef}>
      <button
        type="button"
        ref={btnRef}
        className="foot-btn"
        aria-label="Varmuuskopiot ja muut toiminnot"
        title="Varmuuskopiot ja muut toiminnot"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={toggle}
      >
        <PixelIcon name="gear" />
      </button>
      {onImport && (
        // outside the menu: the menu is closed by the time a file has been chosen
        <input
          ref={fileRef}
          type="file"
          hidden
          accept="application/json,.json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImport(file);
            e.target.value = "";
          }}
        />
      )}
      {open && (
        <div
          className={`pop${place.below ? " below" : ""}`}
          style={place.style}
          id={id}
          role="group"
          aria-label="Toiminnot"
        >
          {onExport && (
            <button type="button" className="pop-item" onClick={run(onExport)}>
              <PixelIcon name="download" />
              Lataa varmuuskopio
            </button>
          )}
          {onImport && (
            <button type="button" className="pop-item" onClick={run(() => fileRef.current?.click())}>
              <PixelIcon name="upload" />
              Tuo varmuuskopio
            </button>
          )}
          {onCsv && (
            <button type="button" className="pop-item" onClick={run(onCsv)}>
              <PixelIcon name="list" />
              Lataa CSV
            </button>
          )}
          {onHelp && (
            <button type="button" className="pop-item" onClick={run(onHelp)}>
              <PixelIcon name="plus" />
              Lisää ilmoituksia tietokoneelta
            </button>
          )}
          {logoutUrl && (
            <a className="pop-item" href={logoutUrl}>
              <PixelIcon name="exit" />
              Kirjaudu ulos
            </a>
          )}
        </div>
      )}
    </div>
  );
}
