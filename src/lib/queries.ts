import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { disorders, disorderStages, protocolWeeks, exercises } from "@/db/schema";
import { ensureSeeded } from "@/lib/seed";
import { matchesQuery, matchScore } from "@/lib/search";
import type { StageKey, WeekKey } from "@/data/constants";

export type DisorderFilters = {
  q?: string;
  category?: string;
  region?: string;
  stage?: StageKey;
  week?: WeekKey;
};

/** Lists disorders with smart search + category/region filters, and a preview of the selected stage/week plan. */
export async function listDisorders(f: DisorderFilters) {
  await ensureSeeded();
  const stage: StageKey = f.stage ?? "acute";
  const week: WeekKey = f.week ?? "1";

  const conds = [];
  if (f.category) conds.push(eq(disorders.category, f.category));
  if (f.region) conds.push(eq(disorders.region, f.region));

  const rows = await db
    .select()
    .from(disorders)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(disorders.clinicalName));

  const weekRows = await db
    .select()
    .from(protocolWeeks)
    .where(and(eq(protocolWeeks.stage, stage), eq(protocolWeeks.week, week)));
  const weekByDisorder = new Map(weekRows.map((w) => [w.disorderId, w]));

  const exRows = await db.select({ slug: exercises.slug, name: exercises.name, region: exercises.region }).from(exercises);
  const exName = new Map(exRows.map((e) => [e.slug, e.name]));

  const matched = rows
    .filter((d) => !f.q || matchesQuery(d.searchText, f.q))
    .map((d) => ({ d, score: f.q ? matchScore(d.searchText, f.q) : 0 }))
    .sort((a, b) => b.score - a.score || a.d.clinicalName.localeCompare(b.d.clinicalName));

  return matched.map(({ d }) => {
    const w = weekByDisorder.get(d.id);
    return {
      id: d.id,
      slug: d.slug,
      clinicalName: d.clinicalName,
      laymanName: d.laymanName,
      aliases: d.aliases,
      symptoms: d.symptoms,
      category: d.category,
      region: d.region,
      description: d.description,
      stage,
      week,
      focus: w?.focus ?? "",
      preview: (w?.exercises ?? []).map((e) => ({
        slug: e.exerciseSlug,
        name: exName.get(e.exerciseSlug) ?? e.exerciseSlug,
        sets: e.sets,
        reps: e.reps,
        hold: e.hold,
        type: e.type,
        frequency: e.frequency,
        intensity: e.intensity,
      })),
    };
  });
}

/** Full disorder detail: stages, all 12 weekly protocols, exercises used, and same-region related conditions. */
export async function getDisorderDetail(slug: string) {
  await ensureSeeded();
  const [d] = await db.select().from(disorders).where(eq(disorders.slug, slug)).limit(1);
  if (!d) return null;

  const stages = await db.select().from(disorderStages).where(eq(disorderStages.disorderId, d.id));
  const weeks = await db.select().from(protocolWeeks).where(eq(protocolWeeks.disorderId, d.id));

  const slugs = new Set<string>();
  for (const w of weeks) for (const e of w.exercises) slugs.add(e.exerciseSlug);
  const exRows = slugs.size
    ? await db.select().from(exercises).where(inArray(exercises.slug, [...slugs]))
    : [];

  const related = await db
    .select({ slug: disorders.slug, clinicalName: disorders.clinicalName, laymanName: disorders.laymanName, category: disorders.category })
    .from(disorders)
    .where(and(eq(disorders.region, d.region)))
    .orderBy(asc(disorders.clinicalName));

  return {
    disorder: d,
    stages,
    weeks,
    exercises: exRows,
    related: related.filter((r) => r.slug !== d.slug),
  };
}

/** Exercise library with optional region / kind filters and smart search. */
export async function listExercises(f: { q?: string; region?: string; kind?: string }) {
  await ensureSeeded();
  const conds = [];
  if (f.region) conds.push(eq(exercises.region, f.region));
  if (f.kind) conds.push(eq(exercises.kind, f.kind));
  const rows = await db
    .select()
    .from(exercises)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(exercises.name));
  return rows.filter((e) => !f.q || matchesQuery(e.searchText, f.q));
}
