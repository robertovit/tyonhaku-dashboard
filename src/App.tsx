import { useCallback, useEffect, useMemo, useState } from "react";
import { InterviewPanel, PlayerPanel, QuestPanel, TodoPanel, type TodoItem } from "./components/Today";
import { GearView } from "./components/Gear";
import { StatsView } from "./components/Stats";
import { LogTable } from "./components/LogTable";
import { BookmarkletHelp } from "./components/Bookmarklet";
import { EditDialog, type EditTarget } from "./components/EditDialog";
import { ApplyDialog, StatusDialog, type StatusTarget } from "./components/QuickDialogs";
import { Confetti, Toast } from "./components/Effects";
import { CommandMenu, useView } from "./components/Tabs";
import { useBackend } from "./hooks/useBackend";
import { useCelebration } from "./hooks/useCelebration";
import { useGear } from "./hooks/useGear";
import { useLanternNews } from "./hooks/useLanternNews";
import { useToast, type Unlock } from "./hooks/useToast";
import { addDays, dayDiff, deadlineIso, fmtDate, todayIso } from "./lib/dates";
import { badgeWeeks, gameState } from "./lib/game";
import { upcomingInterviews } from "./lib/interviews";
import { quietText, type Lantern } from "./lib/lanterns";
import { activeDays } from "./lib/pets";
import { appsText, compareTodos, deletedLabel, savedText } from "./lib/labels";
import { followups, presentStatuses, SNOOZE_DAYS, weeklySeries } from "./lib/stats";
import type { Application, ApplicationDoc, Status } from "./lib/model";
import { toCsv } from "./lib/csv";
import { parseBackup, toBackup } from "./lib/backup";
import { parseShare, splitAdTitle } from "./lib/share";
import { UserFacingError } from "./lib/store";
import { AUTH_MSG, LOGIN_URL } from "./lib/web";

/** Saved places: an open deadline 0, no date 1, an ended deadline 2. */
const REPO_URL = "https://github.com/robertovit/tyonhaku-dashboard";

export default function App() {
  const { backend, apps, keptDays, pending, goal, error } = useBackend();
  const store = backend?.store ?? null;
  const canWrite = !!store && store.canWrite !== false;
  const today = todayIso();
  const [view, setView] = useView();
  // "Vaihda varusteita" opens Varusteet at the gear: the shields' heading takes focus once the view is shown.
  const [toShields, setToShields] = useState(false);
  useEffect(() => {
    if (!toShields || view !== "varusteet") return;
    setToShields(false);
    const h = document.getElementById("shieldH");
    h?.scrollIntoView({ block: "start" });
    h?.focus({ preventScroll: true });
  }, [toShields, view]);
  const openShields = () => {
    setView("varusteet");
    setToShields(true);
  };
  const [edit, setEdit] = useState<EditTarget | null>(null);
  // The short dialogs resolve a promise when they close, so the list that opened one can move focus.
  const [statusFor, setStatusFor] = useState<(StatusTarget & { done: (s: Status | null) => void }) | null>(null);
  const [applyFor, setApplyFor] = useState<{ app: Application; done: (saved: boolean) => void } | null>(null);
  const openStatus = (app: Application, preset?: Status, interview = false) =>
    new Promise<Status | null>((done) => setStatusFor({ app, preset, interview, done }));
  const openApply = (app: Application) => new Promise<boolean>((done) => setApplyFor({ app, done }));
  const [highlight, setHighlight] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const { toast, show } = useToast();

  // Saved ads (status "todo") are not applications yet: everything below the todo list sees only `list`.
  const all = useMemo(() => apps ?? [], [apps]);
  const list = useMemo(() => all.filter((a) => a.status !== "todo"), [all]);
  const todos = useMemo<TodoItem[]>(
    () =>
      all
        .filter((a) => a.status === "todo")
        .map((app) => {
          const deadline = deadlineIso(app);
          return { app, deadline, daysLeft: deadline ? dayDiff(today, deadline) : null };
        })
        // Soonest deadline on top, a continuous search as if it ended in a week, ended ones last: the panel shows three.
        .sort(compareTodos),
    [all, today],
  );
  const days = useMemo(() => activeDays(all, keptDays, today), [all, keptDays, today]);
  const game = useMemo(() => (apps ? gameState(list, goal, today, days) : null), [apps, list, goal, today, days]);
  const { arm, done, celebration } = useCelebration(game, pending);
  useEffect(() => {
    if (!celebration) return;
    const { title, text, shield, post, scene, pet } = celebration;
    const unlock: Unlock | undefined = shield
      ? { slot: "shield", item: shield }
      : post
        ? { slot: "post", item: post }
        : scene
          ? { slot: "scene", item: scene }
          : // a pet that only grew is worn already, or was left off on purpose
            pet?.index === 0
            ? { slot: "pet", item: pet.pet }
            : undefined;
    show(title, text, unlock);
  }, [celebration, show]);
  const { shield, post, lantern, scene, pet, equipShield, equipPost, equipLantern, equipScene, equipPet } = useGear(
    game?.no ?? 0,
    game?.total ?? 0,
    game?.quiet ?? 0,
    game?.activeMonths ?? 0,
    game?.activeDays ?? 0,
  );
  const showLantern = useCallback(
    (l: Lantern) => show(`${l.name} avattu`, `${quietText(l.required)}.`, { slot: "lantern", item: l }),
    [show],
  );
  const freshLantern = useLanternNews(
    game?.quiet ?? 0,
    !!game && !pending && !toast && !edit && !statusFor && !applyFor,
    showLantern,
  );

  const weeks = useMemo(() => weeklySeries(list, today), [list, today]);
  const fu = useMemo(() => followups(list, today), [list, today]);
  const interviews = useMemo(() => upcomingInterviews(list, today), [list, today]);
  const present = useMemo(() => presentStatuses(list), [list]);
  const earnedWeeks = useMemo(() => badgeWeeks(list, goal, today), [list, goal, today]);

  const flash = (id: string) => {
    setHighlight(id);
    setTimeout(() => setHighlight((h) => (h === id ? null : h)), 2500);
  };
  const guard = async (f: () => Promise<void>) => {
    try {
      await f();
    } catch (e) {
      setNotice(e instanceof UserFacingError ? e.message : "Tallennus epäonnistui. Yritä uudelleen.");
      throw e;
    }
  };
  /** Runs a write; the save message (with `label`, e.g. "Merkitty haetuksi") shows once the server accepted it. */
  const confirmed = async (label: string, write: () => Promise<void>) => {
    arm(label);
    try {
      await write();
    } catch (e) {
      done(false);
      throw e;
    }
    done(true);
  };
  const saveApp = async (id: string, doc: ApplicationDoc, label = "", opts?: { separate?: boolean }) => {
    await confirmed(label, () => store!.save(id, doc, opts));
    flash(id);
  };
  const removeApp = (a: Application) => confirmed(deletedLabel(a.status), () => store!.remove(a.id));
  /** A quick update from the Today lists; resolves to whether it was saved. */
  const patch = (a: Application, p: Partial<ApplicationDoc>, label = "") =>
    guard(async () => {
      await confirmed(label, () => store!.update(a.id, { ...p, updatedAt: new Date().toISOString() }));
      flash(a.id);
    }).then(
      () => true,
      () => false,
    );
  const download = async (name: string, data: string) => {
    if (!backend?.downloads) return;
    try {
      await backend.downloads.save(name, data);
    } catch (e) {
      if (e instanceof UserFacingError && e.message) show("Lataus ei onnistunut", e.message);
    }
  };
  const exportCsv = () => download(`tyonhaku-${today}.csv`, toCsv(all));
  const exportJson = () => download(`tyonhaku-${today}.json`, toBackup(all, goal, new Date().toISOString(), keptDays));
  const importJson = async (file: File) => {
    try {
      const b = parseBackup(await file.text(), today);
      await backend!.restore!(b);
      show(`Tuotiin ${b.items.length} hakemusta`, b.goal ? `Viikkotavoite ${b.goal}` : undefined);
    } catch (e) {
      show("Tuonti ei onnistunut", e instanceof Error ? e.message : "");
    }
  };

  // An ad shared to the installed app (Android share menu) opens the add dialog as a saved ad. The role and
  // employer come from the shared title; a bare link (the LinkedIn app) gets its page title from the server.
  const [shared, setShared] = useState(() => parseShare(location.search));
  const adTitle = backend?.adTitle;
  useEffect(() => {
    if (!shared || !canWrite) return;
    setShared(null);
    history.replaceState(null, "", location.pathname + location.hash);
    setView("tanaan");
    void (async () => {
      let found = { ...splitAdTitle(shared.title, shared.url), notice: "" };
      if (!shared.title && shared.url && adTitle) {
        show("Haetaan ilmoituksen tietoja…");
        const r = await adTitle(shared.url);
        if (r.role) found = { role: r.role, org: r.org, notice: "" };
        else if (r.title) found = { ...splitAdTitle(r.title, shared.url), notice: "" };
        else {
          // found already holds the employer from a recruiting platform's address, if any (splitAdTitle)
          found.notice =
            `Ilmoituksen tietoja ei saatu${r.reason ? ` (${r.reason})` : ""}. Linkki on tallessa, täytä muut kentät itse.` +
            (/linkedin\.com/i.test(shared.url)
              ? " Vinkki: avaa ilmoituksesta Hae työpaikkaa ja jaa se sivu, niin työnantaja ja tehtävä täyttyvät."
              : "");
        }
      }
      const { role, org, notice } = found;
      setEdit({ app: null, prefill: { status: "todo", d: today, url: shared.url, role, org }, notice });
    })();
  }, [shared, canWrite, today, setView, adTitle, show]);

  // status line
  let state = "loading";
  let statusText = "Ladataan hakemuksia…";
  if (backend && !store) [state, statusText] = ["snapshot", backend.reason ?? ""];
  else if (error) [state, statusText] = ["stale", error];
  else if (notice) [state, statusText] = ["stale", notice];
  else if (apps) {
    state = pending ? "loading" : "live";
    statusText = !apps.length
      ? canWrite
        ? "Tietokanta on tyhjä."
        : "Hakemuksia ei ole vielä kirjattu."
      : pending
        ? "Tallennetaan…"
        : `${appsText(list.length)}${todos.length ? `, ${savedText(todos.length)}` : ""} tallessa${canWrite ? "" : " · vain luku"}`;
  }

  const has = all.length > 0;
  const add = canWrite ? () => setEdit({ app: null }) : null;
  const csv =
    backend?.downloads && has
      ? {
          label: `Lataa CSV: kaikki ${appsText(list.length)}${todos.length ? ` + ${savedText(todos.length)}` : ""}`,
          run: () => void exportCsv(),
        }
      : null;
  const authLost = error === AUTH_MSG || notice === AUTH_MSG;

  return (
    <div className="wrap">
      <h1 className="sr-only">Työnhaku</h1>

      {backend?.demo && (
        <div className="frame notice demo-banner">
          <p>
            <strong>Demo:</strong> keksityt hakemukset, muutokset tallentuvat vain tähän selaimeen.
          </p>
          <p className="demo-actions">
            <button
              type="button"
              className="linkbtn"
              onClick={() =>
                void backend.demo!.reset().then(() => {
                  equipShield(null);
                  equipPost(null);
                  equipLantern(null);
                  equipScene(null);
                  equipPet(null);
                  show("Esimerkkidata palautettu", "Muutoksesi poistettiin.");
                })
              }
            >
              Palauta esimerkkidata
            </button>
            <a className="linkbtn" href={REPO_URL}>
              Lähdekoodi
            </a>
          </p>
        </div>
      )}

      {(state === "stale" || state === "snapshot") && statusText && (
        <p className="frame notice" role="status">
          {statusText}{" "}
          {authLost && (
            <a className="btn sel" href={LOGIN_URL}>
              Kirjaudu uudelleen
            </a>
          )}
        </p>
      )}

      <div className="layout">
        {has && <CommandMenu view={view} onChange={setView} total={list.length} onAdd={add} />}
        <main className="content">
          {!apps && <p className="sub">{statusText}</p>}
          {apps && !has && (
            <section className="frame empty">
              <h2>Ei vielä hakemuksia</h2>
              <p className="sub">
                {canWrite
                  ? "Kirjaa ensimmäinen hakemus, niin hahmosi, tilastot ja hakuloki täyttyvät."
                  : "Hakemuksia ei ole vielä kirjattu."}
              </p>
              {add && (
                <button type="button" className="btn primary" onClick={add}>
                  + Lisää hakemus
                </button>
              )}
            </section>
          )}
          {has && game && (
            <>
              <div
                className="view"
                id="view-tanaan"
                role="tabpanel"
                aria-labelledby="tab-tanaan"
                hidden={view !== "tanaan"}
              >
                <PlayerPanel
                  game={game}
                  goal={goal}
                  canWrite={canWrite}
                  onGoal={(n) => guard(() => store!.setGoal(n))}
                  settled={!pending && !edit && !statusFor && !applyFor}
                  shield={shield}
                  post={post}
                  lantern={lantern}
                  scene={scene}
                  pet={pet}
                  today={today}
                  onShields={openShields}
                />
                <InterviewPanel
                  items={interviews}
                  today={today}
                  canWrite={canWrite}
                  onMove={(a) => openStatus(a, "int", true).then((s) => s != null)}
                  onCancel={(a) =>
                    patch(
                      a,
                      { interviewAt: "" },
                      a.interviewAt.slice(0, 10) < today ? "Haastattelu poistettu listalta" : "Haastattelu peruttu",
                    )
                  }
                  onStatus={(a) => openStatus(a).then((s) => s != null)}
                  onEdit={(a) => setEdit({ app: a })}
                />
                <TodoPanel
                  items={todos}
                  canWrite={canWrite}
                  onApply={openApply}
                  onEdit={(a) => setEdit({ app: a })}
                  onDelete={(a) =>
                    guard(() => removeApp(a)).then(
                      () => true,
                      () => false,
                    )
                  }
                />
                <QuestPanel
                  due={fu.due}
                  snoozed={fu.snoozed}
                  canWrite={canWrite}
                  onReject={(a) => openStatus(a, "no").then((s) => s != null)}
                  onSnooze={(a) => {
                    const until = addDays(today, SNOOZE_DAYS);
                    return patch(a, { snoozeUntil: until }).then((saved) => {
                      if (saved) show("Muistutus asetettu", `${a.org} palaa seurattaviin ${fmtDate(until)}.`);
                      return saved;
                    });
                  }}
                  onAsk={(a) => patch(a, { asked: today, snoozeUntil: addDays(today, SNOOZE_DAYS) }, "Kysely kirjattu")}
                  onEdit={(a) => setEdit({ app: a })}
                />
              </div>
              <div
                className="view"
                id="view-varusteet"
                role="tabpanel"
                aria-labelledby="tab-varusteet"
                hidden={view !== "varusteet"}
              >
                {view === "varusteet" && (
                  <GearView
                    game={game}
                    fresh={celebration?.newBadges ?? []}
                    freshShield={celebration?.shield?.id}
                    freshPost={celebration?.post?.id}
                    freshLantern={freshLantern?.id}
                    freshScene={celebration?.scene?.id}
                    freshPet={celebration?.pet?.pet.id}
                    weeks={earnedWeeks}
                    today={today}
                    shield={shield}
                    post={post}
                    lantern={lantern}
                    scene={scene}
                    pet={pet}
                    onShield={equipShield}
                    onPost={equipPost}
                    onLantern={equipLantern}
                    onScene={equipScene}
                    onPet={equipPet}
                  />
                )}
              </div>
              <div
                className="view"
                id="view-tilastot"
                role="tabpanel"
                aria-labelledby="tab-tilastot"
                hidden={view !== "tilastot"}
              >
                {view === "tilastot" &&
                  (list.length ? (
                    <StatsView apps={list} present={present} weeks={weeks} goal={goal} streak={game.weeks} />
                  ) : (
                    <p className="frame sub">Tilastot näkyvät, kun ensimmäinen hakemus on lähetetty.</p>
                  ))}
              </div>
              <div className="view" id="view-loki" role="tabpanel" aria-labelledby="tab-loki" hidden={view !== "loki"}>
                <LogTable
                  apps={list}
                  goal={goal}
                  present={present}
                  today={today}
                  xp={game.xp}
                  canWrite={canWrite}
                  highlight={highlight}
                  onEdit={(a) => setEdit({ app: a })}
                  onStatus={(a) => openStatus(a)}
                  onCsv={csv}
                />
              </div>
            </>
          )}
          <footer>
            <span className="source" data-state={state}>
              {statusText}
            </span>
            {!backend?.demo && <span>Vain sinä voit muokata hakemuksia.</span>}
            <span className="version" title={`Versio ${import.meta.env.VITE_COMMIT}`}>
              Päivitetty {import.meta.env.VITE_BUILT_AT}
            </span>
            {backend?.downloads && has && (
              <button type="button" className="linkbtn" onClick={() => void exportJson()}>
                Lataa varmuuskopio (JSON)
              </button>
            )}
            {canWrite && backend?.restore && (
              <label className="linkbtn filebtn-inline">
                Tuo varmuuskopio
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void importJson(file);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
            {canWrite && <BookmarkletHelp />}
            {backend?.logoutUrl && (
              <a className="linkbtn" href={backend.logoutUrl}>
                Kirjaudu ulos
              </a>
            )}
          </footer>
        </main>
      </div>

      <EditDialog
        target={edit}
        today={today}
        apps={list}
        all={all}
        goal={goal}
        assistant={canWrite ? (backend?.assistant ?? null) : null}
        onSave={saveApp}
        onDelete={removeApp}
        onClose={() => setEdit(null)}
        onOpenOther={(a, addLink) => setEdit({ app: a, addLink })}
        onApplyOther={(a) => {
          setEdit(null);
          void openApply(a);
        }}
      />
      <StatusDialog
        target={statusFor}
        today={today}
        apps={list}
        goal={goal}
        onSave={saveApp}
        onDone={(s) => {
          statusFor?.done(s);
          setStatusFor(null);
        }}
        onMore={(app, status, eventDate) => setEdit({ app, prefill: { status, eventDate } })}
      />
      <ApplyDialog
        app={applyFor?.app ?? null}
        sent={list}
        goal={goal}
        today={today}
        onSave={saveApp}
        onDone={(saved) => {
          applyFor?.done(saved);
          setApplyFor(null);
        }}
        onMore={(app, d, details) => setEdit({ app, prefill: { status: "wait", d, ...details } })}
      />
      <Toast
        toast={toast}
        onEquip={(u) => {
          if (u.slot === "shield") equipShield(u.item.id);
          else if (u.slot === "post") equipPost(u.item.id);
          else if (u.slot === "lantern") equipLantern(u.item.id);
          else if (u.slot === "scene") equipScene(u.item.id);
          else equipPet(u.item.id);
          show(`${u.item.name} käytössä`, "Vaihda tai poista käytöstä Varusteissa.");
        }}
      />
      <Confetti burst={celebration?.key ?? 0} count={celebration?.confetti ?? 0} />
    </div>
  );
}
