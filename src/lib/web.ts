// Own backend: Cloudflare Pages Functions under /api with a D1 database, behind Cloudflare Access.
// Writes are optimistic: the list updates at once and rolls back if the server refuses.
import type { Backup } from "./backup";
import { todayIso } from "./dates";
import { normalize, type ApplicationDoc } from "./model";
import { daysOf } from "./pets";
import {
  DUPLICATE_MSG,
  DuplicateAdError,
  UserFacingError,
  type AdTitle,
  type ApplicationStore,
  type Backend,
  type Downloads,
  type StoreListener,
} from "./store";

type Fetch = typeof fetch;
/** Where to send the browser to log in again: an /api URL the service worker never answers from its cache. */
export const LOGIN_URL = "/api/session";
/** Cloudflare Access ends the session here (never served by the service worker). */
export const LOGOUT_URL = "/cdn-cgi/access/logout";

export const AUTH_MSG = "Kirjautuminen on vanhentunut. Kirjaudu uudelleen.";

async function call<T>(f: Fetch, path: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await f(`/api${path}`, {
      ...init,
      headers: init?.body ? { "content-type": "application/json" } : undefined,
      credentials: "same-origin",
      redirect: "manual",
    });
  } catch {
    throw new UserFacingError("Ei yhteyttä palvelimeen. Tarkista verkkoyhteys ja yritä uudelleen.", "network");
  }
  // Cloudflare Access answers an expired session with a redirect to its login page.
  if (r.type === "opaqueredirect" || r.status === 401 || r.status === 403 || (r.status >= 300 && r.status < 400))
    throw new UserFacingError(AUTH_MSG, "auth", true);
  if (!r.ok) {
    let msg = "";
    let existing = "";
    try {
      const body = (await r.json()) as { error?: string; existing?: unknown };
      msg = body.error ?? "";
      existing = typeof body.existing === "string" ? body.existing : "";
    } catch {
      /* not JSON */
    }
    if (r.status === 409 && existing) throw new DuplicateAdError(msg || DUPLICATE_MSG, existing);
    throw new UserFacingError(msg || "Palvelin ei vastannut oikein. Yritä uudelleen.", `http_${r.status}`);
  }
  return (r.status === 204 ? undefined : await r.json()) as T;
}

export function webStore(f: Fetch = (...a) => fetch(...a)): ApplicationStore & { restore(b: Backup): Promise<void> } {
  const docs = new Map<string, ApplicationDoc>();
  const listeners = new Set<StoreListener>();
  let days = new Set<string>(); // kept active days, as the server keeps them
  let pending = 0;
  let goal: number | null = null;
  let loaded = false;

  const emit = () => {
    if (!loaded) return;
    const today = todayIso();
    const list = [...docs].map(([id, d]) => normalize(id, { ...d }, today));
    listeners.forEach((l) => l.onApps(list, pending > 0, [...days]));
  };
  const fail = (e: unknown) => {
    const msg = e instanceof UserFacingError ? e.message : "Hakemuksia ei voitu ladata.";
    listeners.forEach((l) => l.onError(msg));
  };
  const load = async () => {
    if (pending) return; // a write is on its way; its own result updates the list
    try {
      const [{ items, days: kept }, g] = await Promise.all([
        call<{ items: { id: string; doc: ApplicationDoc }[]; days?: string[] }>(f, "/applications"),
        call<{ weekly: number | null }>(f, "/settings/goal"),
      ]);
      if (pending) return;
      docs.clear();
      items.forEach((it) => docs.set(it.id, it.doc));
      days = new Set(kept);
      goal = g.weekly;
      loaded = true;
      emit();
      listeners.forEach((l) => l.onGoal(goal));
    } catch (e) {
      fail(e);
    }
  };
  /** Applies `local` at once, sends `remote`, and puts the old state back if it fails. */
  const write = async (id: string, local: ApplicationDoc | null, remote: () => Promise<unknown>) => {
    const before = docs.get(id);
    if (before) daysOf(before).forEach((d) => days.add(d)); // still true if the write fails
    if (local) docs.set(id, local);
    else docs.delete(id);
    pending++;
    emit();
    try {
      await remote();
    } catch (e) {
      if (before) docs.set(id, before);
      else docs.delete(id);
      throw e;
    } finally {
      pending--;
      emit();
    }
  };
  const onVisible = () => document.visibilityState === "visible" && void load();

  return {
    canWrite: true,
    subscribe(l) {
      listeners.add(l);
      if (listeners.size === 1) {
        void load();
        if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
      } else if (loaded) {
        emit();
        l.onGoal(goal);
      }
      return () => {
        listeners.delete(l);
        if (!listeners.size && typeof document !== "undefined")
          document.removeEventListener("visibilitychange", onVisible);
      };
    },
    save: (id, doc, opts) =>
      write(id, doc, () =>
        call(f, `/applications/${encodeURIComponent(id)}${opts?.separate ? "?separate=1" : ""}`, {
          method: "PUT",
          body: JSON.stringify(doc),
        }),
      ).catch((e) => {
        // the card that is already there may have come from another device: fetch it for the dialog
        if (e instanceof DuplicateAdError) void load();
        throw e;
      }),
    update: (id, patch) => {
      const cur = docs.get(id);
      return write(id, cur ? { ...cur, ...patch } : null, () =>
        call(f, `/applications/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) }),
      );
    },
    remove: (id) => write(id, null, () => call(f, `/applications/${encodeURIComponent(id)}`, { method: "DELETE" })),
    async setGoal(weekly) {
      await call(f, "/settings/goal", { method: "PUT", body: JSON.stringify({ weekly }) });
      goal = weekly;
      listeners.forEach((l) => l.onGoal(goal));
    },
    async restore(b) {
      await call(f, "/applications", { method: "POST", body: JSON.stringify(b) });
      await load();
    },
  };
}

export const blobDownloads: Downloads = {
  async save(filename, data) {
    const type = filename.endsWith(".json") ? "application/json" : "text/csv;charset=utf-8";
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = Object.assign(document.createElement("a"), { href: url, download: filename });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  },
};

/** Asks the server what it can find about a shared link (functions/api/ad-title.ts). Never throws. */
export async function adTitle(url: string, f: Fetch = (...a) => fetch(...a)): Promise<AdTitle> {
  try {
    const r = await call<Record<string, unknown>>(f, `/ad-title?url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(11000),
    });
    const s = (v: unknown) => (typeof v === "string" ? v : "");
    const found = { title: s(r.title), role: s(r.role), org: s(r.org) };
    return { ...found, reason: found.title || found.role ? "" : s(r.reason) };
  } catch (e) {
    return {
      title: "",
      role: "",
      org: "",
      reason: e instanceof UserFacingError ? e.message : "palvelin ei vastannut ajoissa",
    };
  }
}

export async function connect(): Promise<Backend> {
  const store = webStore();
  // Claude fill needs an API key on the server; until then the add dialog is filled by hand.
  return {
    store,
    assistant: null,
    downloads: blobDownloads,
    restore: (b) => store.restore(b),
    logoutUrl: LOGOUT_URL,
    adTitle: (url) => adTitle(url),
  };
}
