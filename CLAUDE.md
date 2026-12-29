# Työnhaku-dashboard

Personal job-search tracker with gamification. UI text is Finnish. An installable PWA on Cloudflare Pages,
with Pages Functions + D1 as the backend and Cloudflare Access in front. Usable on the phone; on Android the
installed app is in the share menu. On a computer, a bookmarklet does the same (`lib/bookmarklet.ts`: it opens
`/?title=…&url=…` with the page title, or the selected text; installed by dragging the link from the footer gear's
"Lisää ilmoituksia tietokoneelta", hidden on a phone). A LinkedIn search page with `currentJobId` becomes the ad's
`/jobs/view/<id>/` without a title (`parseShare`), so the server looks the ad up. (It started as a claude.ai artifact; that version has been removed.)
A public demo with invented data runs on GitHub Pages (https://robertovit.github.io/tyonhaku-dashboard/).

Stack: React 19 + TypeScript + Vite, charts with visx (D3 scales/shapes), Vitest, ESLint, Prettier,
`vite-plugin-pwa`, Cloudflare Pages Functions (`functions/`) with D1, `jose` for the Access token check.

## Commands (run in the repo root)

- `npm run dev` – local dev server with an in-memory backend (`src/dev/memory.ts`, invented data from `fixtures.ts`)
- `npm run check` – typecheck (app + functions) + lint + tests (CI runs this and both builds)
- `npm run build` – the web app → `dist/` (PWA manifest, service worker, icons). Cloudflare Pages builds this on push to main.
- `npm run build:demo` – the public demo → `dist-demo/` (base `/tyonhaku-dashboard/`, no service worker).
  On push to main, `.github/workflows/ci.yml` publishes it to GitHub Pages after the checks pass.
  CI skips changes that touch only Markdown or `docs/`; Cloudflare Pages has the same exclusion in its
  build watch paths (set in the Pages dashboard).
- `npm run serve:web` – full stack locally after `npm run build`: `wrangler pages dev` with a local D1.
  Put `DEV_NO_AUTH=1` in `.dev.vars` (gitignored) to skip the Access check; it only works on localhost.
- `npm run icons` – regenerates `public/icons/` from the pixel character (needs Playwright installed globally)

## Backends

`src/lib/store.ts` defines what the UI uses (`ApplicationStore`, `Assistant`, `Downloads`, optional `restore`).
`src/lib/backend.ts` picks the implementation:

- `src/lib/web.ts` (the build): fetches `/api`, optimistic writes with rollback, reloads when the app
  becomes visible. An expired Access session shows "Kirjaudu uudelleen", which opens `/api/session`
  (never served by the service worker) so Access can show its login. "Kirjaudu ulos" in the footer's gear menu goes to
  `/cdn-cgi/access/logout` (`Backend.logoutUrl`). `src/lib/updates.ts` reloads the installed app once a new
  service worker has taken over (not while a dialog is open); the footer shows the build time.
- `src/lib/memory.ts` – data in the browser, used by the two below (optionally kept in localStorage).
  - `src/dev/memory.ts` (`npm run dev`): the fixture in memory, plus a fake assistant so the dialog's fill box
    can be worked on.
  - `src/demo/demo.ts` (`--mode demo`): the fixture moved to the current week (`src/demo/seed.ts`) plus a few
    items around today, kept in the visitor's localStorage (`tyonhaku-demo-v2`). Five fixture rejections are still
    waiting in the demo, so it starts at 9 rejections and one quick rejection opens the third shield. Three fixture
    CV versions are left out, so Räätälöijä shows 3 / 5; the first saved place has a CV version, so marking it applied
    takes it to 4 / 5. `Backend.demo` makes the UI show the demo banner
    with "Palauta esimerkkidata"; there is no backup import or sign-out.
    Both are dynamic imports behind build-time constants, so the production build contains neither.
    Components never touch `fetch` directly.

## API (`functions/`)

- `api/_middleware.ts` – Access check (`_lib/auth.ts`: JWT signature, `aud`, allowed email) and table creation
  (`_lib/db.ts`, `CREATE TABLE IF NOT EXISTS`, so no migration step).
- `api/applications` – `GET` list, `POST` import a backup `{goal?, days?, items: [{id, doc}]}` (upsert, one batch);
  `api/applications/:id` – `PUT` set, `PATCH` merge, `DELETE`; `api/settings/goal` – `GET`, `PUT`.
- `api/ad-title?url=` → `{title, role, org, reason}` for a job ad shared as a bare link (the LinkedIn app shares
  only the URL). For LinkedIn it first reads the guest posting page `/jobs-guest/jobs/api/jobPosting/<id>`
  (role and employer separately), then the ad page's title; one retry on 429 (from Cloudflare LinkedIn mostly
  answers 429, so the dialog suggests sharing the employer's own ad page via "Hae työpaikkaa" instead).
  Any public https page is allowed (`publicHttpsUrl` in `_lib/adTitle.ts`): the endpoint is owner-only behind
  Access, and IP addresses, local names and the app's own host are refused, also on redirects (no SSRF).
  On failure `reason` (Finnish) is shown in the add dialog (`EditTarget.notice`). Duunitori blocks server
  requests, but browsers share its title anyway.
- The client splits titles into role and employer with `splitAdTitle()` (`src/lib/share.ts`): on employers' own
  sites the title part found in the ad's address is the employer, and on recruiting platforms (Workday,
  Teamtailor, Lever, Greenhouse, …) `orgFromUrl()` reads the employer from the address when the title has none.
  `parseShare` drops tracking parameters (utm_*).
  When the split still goes wrong, "Vaihda päikseen" in the edit dialog swaps the two fields (`swapNames` in `lib/choices.ts`).
- Every stored document goes through the app's own `normalize()` + `toDoc()`, so the server and client agree.
- D1 tables: `applications(id, doc JSON, updated_at)`, `settings(key, value JSON)`, `active_days(d)` (days kept from
  changed and deleted cards, see Pets; returned as `days` by `GET api/applications`).
- Settings live in the Pages dashboard, never in the repo: binding `DB`, variables `ACCESS_TEAM_DOMAIN`,
  `ACCESS_AUD`, `ALLOWED_EMAIL`. Without them the API answers 500 (fails closed).
- Setup steps for the owner: `docs/KAYTTOONOTTO.md`.

## Structure

- `src/lib/` – pure logic, no React: `model.ts` (Application type, `normalize`, `toDoc`), `dates.ts`
  (`parseFinDate`, `deadlineIso`, `waitingSince`), `stats.ts`, `game.ts`, `csv.ts`, `backup.ts` (JSON backup),
  `share.ts` (`parseShare` for the Android share target), `adPrompt.ts` (prompt for the planned Claude fill)
- `src/components/` – UI; `src/components/charts/` – visx charts
- `src/styles/app.css` – design tokens and styles; colors always via tokens (status colors are `--st-<status>`)

## Look (Havu)

A dark JRPG menu: framed panels (`.frame`), DotGothic16 for headings and numbers (`.pix`),
M PLUS Rounded 1c for body text, lime accent. Dark is the designed theme; the light theme is derived from it.
The designs are on the owner's Design canvas (kept outside the repo).
Views are switched from the command menu (`CommandMenu` in `Tabs.tsx`: Tänään, Varusteet, Hakuloki, Tilastot with
pixel icons from `Pixels.tsx`, then "+ Lisää hakemus"), which becomes a bottom bar under 720 px (`PHONE` in
`hooks/useMedia.ts`). The open tab is marked by background, color and `aria-selected`; arrowheads (▶▼ and the pixel
`right`/`down` chevrons) only mark controls that open content below them. Calendar = deadline, clock = waiting time.
The open view is in the URL hash (`#varusteet`; `useView` pushes history entries and follows back/forward).
There is no top bar (the page's h1 is visually hidden). Tänään: a small character card (the avatar is a button to
Varusteet, its worn items say the rest; "Hakija LVL 4" with the pixel envelope and the number of sent applications
(`GameState.total`) beside the level; the
pixel XP bar `XpBar` with "243 XP tasolle 5", and at the right end of that row the week's goal as envelopes (`WeekGauge`): one per application, lime
once sent, "+4" beyond the goal, and one envelope with "3/8" when the goal is over `ENVELOPES` (3). A tap opens a small box
with "6 / 2 hakemusta tällä viikolla" and − / + for the goal (`useGoalDraft`: shown at once, a burst of taps saved once).
Meeting the goal gives a few pixel sparks once the save is through and the dialog closed (`settled`), then a twinkle every
6 s for the rest of the week;
the streak is in Tilastot's Viikot subtitle), "Tulevat haastattelut" (only once there is one; three first, then
"Näytä kaikki"; a row is a calendar leaf from `interviewLeaf` ("MA" / "TÄNÄÄN" in lime / a dashed "OLI" over "7.12."),
the employer and, on a phone, "klo 10.00 · role" under it, on a wide screen the time on the right; it opens "Siirrä"
or "Päivitä tila", "Peru" and "Muokkaa"),
"Tallennetut paikat" (three
first, then "Näytä kaikki"; `compareTodos` in `lib/labels.ts`: ended searches first (the longest ended on top, so it
gets marked applied or deleted), open deadlines soonest first, a continuous search as if it ended in
`CONTINUOUS_SORT_DAYS` (7), then a deadline in unreadable words; a row is the day box from `deadlineBadge` ("3 pv",
lime within `URGENT_DAYS`; "! 1 pv" / "! tänään" in `--alert` amber within `LAST_DAYS`; a red cross "päättyi"; the !, ✕ and ∞ are pixel icons (`GLYPHS` in Today.tsx) and every day box is in the pixel font;
"∞ jatkuva", "∞ avoin" for an open application; "– ei pvm" for unreadable words), employer and role, the deadline on a wide screen, and opens like the follow-ups with the links as
framed buttons on the left ("Ilmoitus ↗", "2. linkki ↗"), "Merkitse haetuksi", "Muokkaa" and a red pixel trash can at the
right edge, pressed twice like in the edit dialog (it grows to "Vahvista poisto" in place of "Muokkaa", so nothing moves);
on a phone the links fill one row and the actions the next) and "Seurattavat haut" (no subtitle; the longest wait first, three first; the same row with a warm day box of days waited,
filled from `LONG_WAIT_DAYS` (42), grey from `QUIET_DAYS` (90: an answer is unlikely; the grey box alone says so, with no date
beside it and the reason only as a tooltip and in the row's accessible name; closed one at a time with
"Kirjaa hylkäys" as the main action), and on a wide screen "Haettu 20.10." / "Haku päättyi 19.10."; a row opens
"Kysyin tilannetta" (+2 XP once; sets `asked` to today and `snoozeUntil` two weeks on), "Muistuta 2 viikon päästä",
"Kirjaa hylkäys", "Muokkaa", and "Viestipohja kyselyyn", a message to copy from `inquiryMessage()` in `lib/labels.ts`;
with nothing due the panel is hidden). The footer (`Footer.tsx`) is icons only, since the owner wants as little text as
possible here: on Tänään a pixel clock with the number of reminders set for later (a tap lists the days and employers),
in every view the gear with the backups, the CSV download, the bookmarklet help and "Kirjaudu ulos", and centered under them the build time
as dim 3×5 pixel digits ("v. 29.12. 07.50", `BuildStamp`), which the owner checks to know which version is running.
Both boxes open upwards, or down when the page is short (`usePopup`). Problems (a failed load or save) show in the notice at the top. Varusteet (`Gear.tsx`): five gear slots that work the same way (`Armory`: the character preview, then
radio cards; the slot's one button, "Ota käyttöön" or "Poista käytöstä", slides to the picked card (`useSlidingButton`),
which grows into the gaps around it so nothing else moves; no texts explaining what is picked. The owner wants any
later collection to work the same way, so reuse `Armory`), the shields, the post series, the lanterns, the backgrounds and the pet, then other badges (`BadgesPanel`: locked tiles show "3/5", the
picked badge its condition, progress meter and next step; it opens on a badge just earned, else the first locked
one with progress) and "Aiemmat merkit". Tilastot has the weekly chart. Hakuloki (`LogView.tsx`) is one panel with as little text as possible: the activity
calendar, a row of status icons with the search, and the applications as rows (side by side on a wide screen, one above
the other under 1040 px). Icons: envelope sent, speech bubble interview, star offer, cross rejected (`STATUS_ICON`).
A row is the status icon, employer and role, and on the right the send date alone ("28.12.", no weekday: the owner wants
minimal dates), shown once for the applications of one day; it opens to the timeline, XP and facts, "Päivitä tila", the
ad links and a pencil for editing. Five rows first (`ROWS_SHOWN`), then "Näytä kaikki 35". Only the picked status shows
its name. The magnifier at the end of the icon row opens the search field under it (`lib/search.ts`: employer and role,
case and accents ignored; the icons then count the hits). The calendar (`ActivityCalendar.tsx`, `lib/activity.ts`): a row
per Monday–Sunday week, newest on top (4 weeks on a phone, 8 on a wide screen, the arrow opens as many more), a square
per day with the number of applications sent (by send date only: answers are not shown, nor saved places, which are not
applied for yet) and the week's sent applications against the goal (counted like `weeklySeries`). The numbers always
count every sent application. Pressing a day or a week number limits the list to it (`Span`; again, or the chip "28.12.
✕", removes it), and a status or a search dims the days without a listed application. Roving tabindex over the days
with arrows, Home/End and PageUp/PageDown, never past today. The CSV download (always everything) is in the footer's gear.
Short dialogs (`QuickDialogs.tsx`): "Päivitä tila" (new status + the day the news came, saved through
`recordStatus` like the edit dialog, and a closed "Hakijamäärä ja palaute" for `n`/`nPlus`/`note`, which alone also
saves; a placing goes in the note, "nro 1" marks the best) and "Merkitse haetuksi" (the send date and two ticks, "Saatekirje
+3 XP" and "Räätälöity CV +5 XP", ticked as in the last sent application unless the card has its own (`applyDefaults`,
`withTicks` in `lib/choices.ts`: the letter goes in beside "CV", the CV version is the employer's name); the button shows
the XP the save brings, weekly bonus included; "Lisää muut tiedot" carries the ticks into the edit dialog). App opens them as promises, so the
list that opened one can move focus after a save. Every save goes through `confirmed()` in App: a label to `arm()`
(`lib/labels.ts`: "Ilmoitus tallennettu", "Hakemus kirjattu", "Muutokset tallennettu", `SAVED_AS` for status
updates, "Paikka poistettu"), then `done(ok)` when the write settles. The toast reads "Merkitty haetuksi · +33 XP",
or the label alone when nothing was gained. The edit dialog keeps the extra fields under "Lisätiedot" (opened automatically for a
stored application, a field with an error or one filled by the assistant). CV-versio, Liitteet and Hakutapa there are
ready-made choices (`ChoiceFields.tsx`, `lib/choices.ts`): the CV is the employer's name (it follows a corrected name),
"Yleis-CV" (empty) or "Muu nimi…"; attachments are toggles (CV, saatekirje, tutkintotodistus, työtodistukset, portfolio)
plus "Muu…"; the way of applying is one of four or "Muu…". All are still stored as the same text ("CV, saatekirje"),
so typed older values open under "Muu…". Beside the CV and the attachments an XP tag ("+5 XP", "saatekirje +3 XP")
turns lime once earned, and the summary counts "XP-kohdat 1 / 2" (not for a saved place). On a phone dialogs are full screen with
a sticky save row; `main.tsx` keeps `--vvh` at the visible height above the keyboard.
The avatar is a 16×16 pixel character (`Avatar.tsx`) that gains an item per level and can wear an earned shield
(left arm), carry an earned post item (right hand, `Post.tsx`) and an earned lantern (`Lantern.tsx`: on a staff
beside the head, above the shield, with a halo that grows by lantern, so all three show at once); the app icons are drawn from it.
An earned background (`Scene.tsx`) is a banner behind the whole profile part of the Tänään card, from edge to
edge of the frame (`.player-top.on-scene`, `SceneBanner`; not inside the avatar's box, which the owner found too
cramped). The scenes are 340×60 pixels at a fixed 3 CSS px, shown from the bottom left, with the main sight (`FOCUS`, also the
card picture in Varusteet) right of the name so a phone shows it. In front of it the character has no box but a dark
half-pixel edge (`SceneEdge`) and a brighter lantern halo, and the text keeps the dark theme's colors with a dark edge. In
Varusteet only the Taustat preview shows it, as the same banner above the cards. The level shows
as "LVL 4"; a level-up toast names the new item.

## Data model

`applications/<id>` holds `ApplicationDoc` (see `model.ts`); the goal is `{weekly}`.
Every document carries `schema` (currently 5). When adding fields: bump `SCHEMA`, give the field a default in
`normalize()` so old documents keep working, add it to `toDoc()`, and to `KEEP_IF_MISSING` in
`functions/api/applications/[id].ts` so a save from an older installed app keeps it.
Second links (schema 3): `links` holds more links to the same ad (the employer's page beside a LinkedIn ad), shown as
"2. linkki" and in the CSV column "Muut linkit".
Interview time (schema 4): `interviewAt` is the next interview as local wall time "YYYY-MM-DDTHH:MM" (or a day
alone), one per application; the day the invitation came stays the `int` event. Set in "Päivitä tila" / the edit
dialog when the status is Haastattelu (`InterviewField`). Today's "Tulevat haastattelut" (`lib/interviews.ts`,
status `int` with a time, soonest first) has "Siirrä" (the status dialog focused on the time), "Peru" (confirmed;
clears the time, keeps status and history) and "Muokkaa". A passed one stays until its day ends, then asks "miten meni?" with
"Päivitä tila". CSV column "Haastattelu".
Inquiry (schema 5): `asked` is the day the applicant last asked the employer how the search is going ("" = never;
not kept for `todo`). It shows in the timeline as "Kysyin tilannetta" (before the stages dated after it), is corrected
or removed under "Korjaa historiaa", and is the CSV column "Kysytty".
The deadline `end` stays text: the picker ("Haku päättyy": a day or "Jatkuva haku"; an empty deadline means
continuous too, so there is no separate "no date"; "Avoin hakemus" beside it switches the type `open`, the same choice as
"Tehtävätyyppi", and is never on together with "Jatkuva haku"; the field is always in view, not under "Lisätiedot") stores a day with its
year ("31.1.2027"); older values ("31.10.", "30.11. klo 16") are read with `readDeadline`/`parseFinDate` and kept as
typed until changed. `todayIso()` is the device's local day (not UTC).
Statuses: `todo` (haettava: a saved ad, not applied yet), `wait` (hakemus lähetetty), `no` (ei valittu),
`int` (haastattelu), `offer` (tarjous). For `todo`, `d` is the day it was saved; "Merkitse haetuksi" sets
`status: wait` and `d` to today.
History (schema 2): `events` lists the stages reached after sending (`int`, `offer`, `no`), each once, as
`{status, d}`; `d` of the application stays the send date and `""` means the day is not known. `normalize()` gives
a schema 1 document one undated event for its current status (an old rejection says nothing about an interview)
and always keeps the current status in the history. `lib/history.ts`: `recordStatus` is what every status update
saves (edit dialog with its day field, the Today quick rejection); taking a stage out (`withoutStage`) is the
deliberate correction under "Korjaa historiaa" in the dialog. An opened log row shows the timeline. The server's
`PUT` keeps the stored `events` (and later fields) when an older installed app sends a document without them.
Same ad twice (`lib/dupes.ts`): `adKey(url)` is the service's ad number where there is one (LinkedIn, Duunitori,
Oikotie, Työmarkkinatori, Greenhouse, Lever, Workday, `/jobs/<nro>` sites), else the link without tracking parameters
(`cleanUrl`, also applied when a card is saved); search and careers pages have no key. A new card in the edit dialog
shows "Tämä ilmoitus on jo tallessa" (`findSameAd` over saved places and sent applications) and is not saved: "Avaa
aiempi", "Merkitse haetuksi" for a saved place, or "Haen uudelleen: tallenna erillisenä" for a sent one. The server's
`PUT` of a new id refuses the same ad with 409 `{existing}` unless `?separate=1` (so does the memory store), which
covers two devices adding it at once; `web.ts` throws `DuplicateAdError` and reloads. Editing a stored card is never
checked; two devices editing one card: the last save wins (no conflict check yet). Without a link match,
`findSimilar` (same employer by `squash`, titles alike by words without "(m/f)"/"määräaikainen") shows "Mahdollisesti
sama paikka", never blocking: "Avaa aiempi" opens the stored card and offers the new link for its `links`
("Lisää linkki tälle kortille"), "Tallenna erillisenä" saves. The same site with another ad number, another deadline
or an application sent over 90 days ago make it a lighter "Samanniminen paikka samalta työnantajalta".
`App.tsx` splits the list: saved ads go to the Tallennetut paikat panel and everything else (game, stats, log,
follow-ups) only sees sent applications. Open applications (`type: "open"`) are excluded from follow-up reminders
and lanterns. The type is guessed from the title of a new card (`classifyType`: "avoin hakemus" inflected, "open
application", …) until set by hand under Lisätiedot → Tehtävätyyppi; a stored type is never changed by itself. A
continuous search is something else: a real opening without a deadline.

## Game rules

XP, levels, streaks and badges are derived from the applications in `game.ts` – nothing extra is stored.
Weeks are Monday–Sunday ISO weeks keyed by their Monday (`weekKey` in `dates.ts`, so 31.12.2026 and 2.1.2027 share
week 53 of 2026); `weekLabel` shows "vko 53", with the year when it is not this year's. A badge is earned when its
`count` reaches `required`, and `badgeProgress` gives the same count to the UI (`unit`/`next` only where a running
count helps). Badges give no XP. Oma tahti (`pace`) counts distinct weeks with a sent application
(`GameState.activeWeeks`, from the send dates only, any goal, pauses allowed), 4 to earn. Räätälöijä counts sent
applications with a CV version recorded (the same as the +5 XP part). "Kysyin tilannetta" gives +2 XP per application
(`GameState.asked`, `XP_RULES.inquiry`), counted from its own day.
`xpParts`/`xpForApp` give one application's XP (0 for `todo`); `badgeWeeks` replays the applications to date each badge (the week's Monday)
(a dated stage from its own day). Outcome XP, badges and the funnel count the stages reached (`hadInterview`, …),
so a rejection after an interview keeps the interview (10 → 60 → 63); an offer counts as an interview too. The
outcome counts and the log show the current status. `statusGain` is the forecast in the dialog and the Today panel.
Rewards effort, not outcomes (a handled rejection also gives XP). Tests in `src/lib/logic.test.ts` pin the
known values of the fixture (380 XP, level 3, 11 badges, 3 follow-ups); `badges.test.ts` covers weeks, the turn
of the year and Oma tahti; update them deliberately when rules change.

Shields (`lib/shields.ts`): 1, 5, 10, 20, 35, 50, 75 and 100 rejections (`GameState.no`, each application once, a rejection after an
interview too) open eight shields that give no XP; `nextShield` gives the panel its subtitle and progress meter. There is no separate "closed without an answer" status yet, so a
search closed by hand as "Ei valittu" counts as well. The worn shield, post item, lantern and background are per-browser choices (`hooks/useGear.ts`,
localStorage `tyonhaku:shield:<mode>`, `tyonhaku:post:<mode>`, `tyonhaku:lantern:<mode>` and `tyonhaku:scene:<mode>`, storing the item's stable id, never its name);
sprites in `components/Shield.tsx` and `components/Post.tsx` are on the avatar's pixel grid.

Lanterns (`lib/lanterns.ts`): 1, 3, 7, 15, 30 and 50 applications that went `LONG_WAIT_DAYS` (6 weeks) without an answer
(`GameState.quiet`, `wentQuiet`), counted from `waitingSince` to the first answer or today. A later answer keeps the
lantern; an answer with an unknown day does not count; open applications (`type: "open"`) never do. No XP. One can open
by time alone, so it is not part of `celebrationFor`: `useLanternNews` compares with the highest count this browser has
seen (`tyonhaku:lanterns-seen:<mode>`) and shows a calm toast once no save, dialog or other message is up; a
browser's first visit announces nothing.

Backgrounds (`lib/scenes.ts`): 1, 2, 3, 5, 8 and 12 distinct calendar months with a sent application
(`GameState.activeMonths`, from the send dates like Oma tahti; pauses reset nothing, and time alone opens nothing) open
Kellarikomero, Kirjasto, Yöjuna, Mökin terassi, Revontulet and Avaruusasema. No XP. Opened by a save, so part of
`celebrationFor` ("Uusi tausta: Kirjasto"; when a shield or post item opens in the same save, that is the title and the
background is named in the text).

Pets (`lib/pets.ts`, sprites in `components/Pet.tsx`): crow, fox and dragon, three stages each (1/3/7, 12/18/25 and
35/45/60 active days). An active day (`daysOf`) is one with a saved place (`createdAt` as the Finnish day, or `d`), a sent
application, a dated answer or an inquiry; many on one day count once, undated answers never. Growth never goes back:
before a card is changed or deleted its days are kept (`keepDays` on the server, `keep` in the memory store, `days` in the
backup), so a corrected date keeps its old day too. After `SLEEP_DAYS` (7) without an active day the pet sleeps; it never
withers. No XP. Separate from the character's items: it stands on Today's XP bar (`PetSpot`, a tap makes it hop), chosen
with the same `Armory` (localStorage `tyonhaku:pet:<mode>`). A new stage is part of `celebrationFor`, also for a saved
place; only a pet's first stage offers "Ota käyttöön". `gameState` gets the days as its last argument.

Post series (`lib/post.ts`): the application milestones 1, 10, 25, 50, 100 and 200 (`APP_MILESTONES`, counted from
`GameState.total`, so each sent application counts once whatever its status later) open Kirjekuori, Lähettilaukku,
Postileimasin, Puolisataa-postilaatikko, Postikärry and Tavarafillari. Cosmetic, no XP. Derived, so old data has its
items at once; a save that crosses a milestone shows the unlock toast with "Ota käyttöön" (`Celebration.post`,
the cart's own title in `unlockedTitle`). The
Varusteet view shows the shields, the post series (the application milestones `APP_MILESTONES` with
`milestoneProgress`), the other effort badges (`EFFORT_BADGES`: Räätälöijä, Oma tahti, Tavoite täynnä, Kolmen viikon putki, Laaja
verkko; the shields replace "Sinnikäs") and earned badges under "Aiemmat merkit" (`ARCHIVED_BADGES`: Kymmenen
yhdessä päivässä, Isoja vesiä and the outcome badges; still earnable, shown only once earned, never announced); all
stay in `GameState.badges`. `celebrationWatch`
shows a message only once the server accepted the save (`done(true)`) and the confirmed state (no write pending)
has arrived, in either order, so a failed save and the first load celebrate nothing; a badge opened by a save with no XP (a send date corrected into another week) is the title
("Uusi merkki: Oma tahti"); a rejection never gets confetti, and a newly opened shield comes with "Ota käyttöön" in the toast.

## Later: Claude fill in the web app

Not built yet (the owner decided to wait). Plan: `functions/api/fill.ts` calls the Anthropic API with a Pages
secret `ANTHROPIC_API_KEY`, builds the prompt with `adPrompt()` and cleans the answer with `toAdFields()`
(`src/lib/adPrompt.ts`); add an `Assistant` in `web.ts` that posts the ad text (or image) to `/api/fill`. The dialog's fill box appears as soon as `assistant` is set.

## Later: push reminders for deadlines

Not built yet (the owner decided to wait). Scope: an optional phone notification once, the day before the deadline,
while the place is still in Tallennetut paikat; tapping it opens the place (`/?open=<id>#tanaan`). Findings:

- Pages Functions have no Cron Triggers. A small separate Worker with a daily cron (UTC) bound to the same D1 would
  do it (or the whole app moves to Workers with static assets).
- Web Push: VAPID keys as secrets (never in the repo); payload encryption (RFC 8291) and the VAPID JWT with
  WebCrypto, since Node's `web-push` does not run in Workers; push and notificationclick handlers added to the
  service worker (`workbox.importScripts`).
- Sending: each day the Worker reads the current data (`todo`, deadline tomorrow in Europe/Helsinki) and keeps a log
  `push_sent(app_id, deadline)`, so a changed deadline reminds once more and marking applied or deleting needs no
  scheduling of its own; a 404/410 from the push service removes the subscription.
- Permission only from a tap in Tallennetut paikat, never on load; iOS needs the app installed to the Home Screen
  (16.4+). Without permission, and in the demo (no service worker, no server), the Today deadline chip is the reminder.
- A lighter alternative: "Lisää kalenteriin" (.ics), which needs no server but cannot know the place was applied for.

## Conventions

- This repo is public. Keep real application data, real company names, account ids, emails and the
  Design canvas and app URLs out of it (the demo URL is public on purpose); fixtures and demo data use invented
  employers.
- Pass `today` into logic functions instead of reading the clock, so tests stay deterministic.
