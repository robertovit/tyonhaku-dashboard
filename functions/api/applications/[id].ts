import type { ApplicationDoc } from "../../../src/lib/model";
import { DUPLICATE_MSG } from "../../../src/lib/store";
import { cleanDoc, getDoc, readJson, sameAdId, upsert, validId } from "../../_lib/db";
import { fail, json, type Env } from "../../_lib/env";

/** Fields added after schema 1, kept from the stored document when an older app leaves them out. */
const KEEP_IF_MISSING: (keyof ApplicationDoc)[] = ["events", "links", "interviewAt", "asked"];

const idOf = (p: string | string[]) => (Array.isArray(p) ? p[0] : p);

/** Replace (set) one application. */
export const onRequestPut: PagesFunction<Env> = async ({ request, env, params }) => {
  const id = idOf(params.id);
  if (!validId(id)) return fail("Virheellinen tunniste.", 400);
  const body = await readJson(request);
  // An installed app from before a field existed sends the document without it: keep the stored value, so a save
  // from an old cached version does not drop an interview already recorded (schema 1: `events`) or a second
  // link (schema 2: `links`).
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const missing = KEEP_IF_MISSING.filter((k) => !(k in body));
    const cur = missing.length ? await getDoc(env.DB, id) : null;
    if (cur) for (const k of missing) if (k in cur) (body as Record<string, unknown>)[k] = cur[k];
  }
  const doc = cleanDoc(body);
  if (!doc) return fail("Virheellinen hakemus.", 400);
  // A new card for an ad that is stored already (also one just saved from another device) is refused, unless the
  // owner chose to keep it separate. D1 runs writes one at a time, so the second of two near-simultaneous adds
  // sees the first.
  if (doc.url && new URL(request.url).searchParams.get("separate") !== "1" && !(await getDoc(env.DB, id))) {
    const existing = await sameAdId(env.DB, doc.url);
    if (existing) return json({ error: DUPLICATE_MSG, existing }, 409);
  }
  await upsert(env.DB, id, doc).run();
  return json({ id, doc });
};

/** Merge fields into one application. */
export const onRequestPatch: PagesFunction<Env> = async ({ request, env, params }) => {
  const id = idOf(params.id);
  if (!validId(id)) return fail("Virheellinen tunniste.", 400);
  const patch = await readJson(request);
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) return fail("Virheellinen muutos.", 400);
  const cur = await getDoc(env.DB, id);
  if (!cur) return fail("Hakemusta ei löytynyt.", 404);
  const doc = cleanDoc({ ...cur, ...patch })!;
  await upsert(env.DB, id, doc).run();
  return json({ id, doc });
};

export const onRequestDelete: PagesFunction<Env> = async ({ env, params }) => {
  const id = idOf(params.id);
  if (!validId(id)) return fail("Virheellinen tunniste.", 400);
  await env.DB.prepare("DELETE FROM applications WHERE id = ?1").bind(id).run();
  return new Response(null, { status: 204 });
};
