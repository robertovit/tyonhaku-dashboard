import { cleanDoc, daysOf, isDay, keepDays, readJson, setGoal, upsert, validId } from "../../_lib/db";
import { fail, json, type Env } from "../../_lib/env";

const MAX_IMPORT = 2000;

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const [cards, days] = await Promise.all([
    env.DB.prepare("SELECT id, doc FROM applications").all<{ id: string; doc: string }>(),
    env.DB.prepare("SELECT d FROM active_days").all<{ d: string }>(),
  ]);
  return json({
    items: cards.results.map((r) => ({ id: r.id, doc: JSON.parse(r.doc) })),
    days: days.results.map((r) => r.d),
  });
};

/** Import a backup: { goal?, days?, items: [{ id, doc }] }, upserted by id in one transaction. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = (await readJson(request)) as { goal?: unknown; days?: unknown; items?: unknown } | undefined;
  if (!body || !Array.isArray(body.items)) return fail("Varmuuskopiosta puuttuu hakemuslista.", 400);
  if (body.items.length > MAX_IMPORT) return fail(`Enintään ${MAX_IMPORT} hakemusta kerralla.`, 400);
  // the days the backup kept, and those of the stored cards it may write over
  const { results } = await env.DB.prepare("SELECT doc FROM applications").all<{ doc: string }>();
  const days = Array.isArray(body.days) ? body.days.filter(isDay) : [];
  days.push(...results.flatMap((r) => daysOf(JSON.parse(r.doc))));
  const stmts: D1PreparedStatement[] = [keepDays(env.DB, [...new Set(days)])];
  for (const it of body.items as { id?: unknown; doc?: unknown }[]) {
    const doc = cleanDoc(it?.doc);
    if (!validId(it?.id) || !doc) return fail("Varmuuskopiossa on virheellinen hakemus.", 400);
    stmts.push(upsert(env.DB, it.id, doc));
  }
  const g = Number(body.goal);
  if (body.goal != null && g >= 1 && g <= 50) stmts.push(setGoal(env.DB, Math.round(g)));
  await env.DB.batch(stmts);
  return json({ imported: body.items.length });
};
