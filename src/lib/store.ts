// The app talks to its data only through these interfaces. Implementations: lib/web.ts (own server,
// Cloudflare Pages Functions + D1) and lib/memory.ts (in the browser: `npm run dev` and the public demo);
// lib/backend.ts picks one.
import type { Backup } from "./backup";
import type { Application, ApplicationDoc } from "./model";

export interface StoreListener {
  /** `days` = active days kept from cards since changed or deleted (lib/pets.ts). */
  onApps(apps: Application[], pending: boolean, days: string[]): void;
  onGoal(weekly: number | null): void;
  onError(message: string): void;
}

export interface ApplicationStore {
  /** False for read-only viewers; null when the platform did not say (try, and handle a refused write). */
  readonly canWrite: boolean | null;
  subscribe(listener: StoreListener): () => void;
  /** Stores a document. A new card whose link is an ad already stored is refused with DuplicateAdError, unless
   *  `separate` (the owner chose to keep it as a card of its own). */
  save(id: string, doc: ApplicationDoc, opts?: { separate?: boolean }): Promise<void>;
  update(id: string, patch: Partial<ApplicationDoc>): Promise<void>;
  remove(id: string): Promise<void>;
  setGoal(weekly: number): Promise<void>;
}

/** Fields the assistant can read from a job ad. Empty string / null = not in the ad. */
export interface AdFields {
  org: string;
  role: string;
  end: string;
  type: string;
  how: string;
  att: string;
  url: string;
  n: number | null;
}
export interface Assistant {
  readonly imageTypes: string[]; // empty when screenshots cannot be sent
  fillFromAd(text: string, image: File | null, signal: AbortSignal): Promise<AdFields>;
}

/** What the server found about a shared link: a page title, or role and employer when the site gives them
 *  separately; `reason` (Finnish, for the owner) says why there is nothing. */
export interface AdTitle {
  title: string;
  role: string;
  org: string;
  reason: string;
}

export interface Downloads {
  save(filename: string, data: string): Promise<void>;
}

/** A failure the UI can show as is. `fatal` = hide the feature for the rest of the visit. */
export class UserFacingError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly fatal = false,
  ) {
    super(message);
  }
}

/** A new card was refused because the same ad is stored already (perhaps just now from another device). */
export class DuplicateAdError extends UserFacingError {
  constructor(
    message: string,
    readonly existing: string,
  ) {
    super(message, "duplicate");
  }
}
export const DUPLICATE_MSG = "Sama ilmoitus on jo tallessa.";

export interface Backend {
  store: ApplicationStore | null;
  assistant: Assistant | null;
  downloads: Downloads | null;
  /** Writes a backup into the store (upsert by id); null when the backend cannot import. */
  restore?: ((b: Backup) => Promise<void>) | null;
  /** Why there is no store, for the status line. */
  reason?: string;
  /** Where "Kirjaudu ulos" leads; absent when the backend has no sign-in of its own. */
  logoutUrl?: string;
  /** The page title of a job ad shared as a bare link (never throws). Absent without a server. */
  adTitle?: (url: string) => Promise<AdTitle>;
  /** Set in the public demo: the UI shows the demo banner, and `reset` brings back the example data. */
  demo?: { reset(): Promise<void> };
}
