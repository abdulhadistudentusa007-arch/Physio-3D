import { count } from "drizzle-orm";
import { db } from "@/db";
import { disorders, disorderStages, protocolWeeks, exercises } from "@/db/schema";
import { ALL_DISORDERS, EXERCISES } from "@/data";
import { STAGES, ytUrl, type DisorderSpec } from "@/data/constants";
import { buildWeeks } from "@/lib/protocol";

let seedPromise: Promise<void> | null = null;

/** Seeds the database once (idempotent). Re-seeds automatically when the dataset size changes. */
export function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

const disorderSearchText = (d: DisorderSpec) =>
  [d.clinicalName, d.laymanName, ...d.aliases, ...d.symptoms, d.region, d.category]
    .join(" | ")
    .toLowerCase();

const exerciseSearchText = (e: (typeof EXERCISES)[number]) =>
  [e.name, e.region, e.kind, e.purpose, e.joint, ...e.cues].join(" | ").toLowerCase();

function validateSlugs() {
  const known = new Set(EXERCISES.map((e) => e.slug));
  const missing = new Set<string>();
  for (const d of ALL_DISORDERS) {
    for (const stage of STAGES) {
      const spec = d.stages[stage.key];
      for (const item of [...spec.ex, ...spec.adv]) {
        if (!known.has(item.slug)) missing.add(`${d.slug}:${item.slug}`);
      }
    }
  }
  if (missing.size > 0) {
    throw new Error(`Unknown exercise slugs in dataset: ${[...missing].join(", ")}`);
  }
}

async function seed() {
  const [{ value: dCount }] = await db.select({ value: count() }).from(disorders);
  const [{ value: eCount }] = await db.select({ value: count() }).from(exercises);
  if (Number(dCount) === ALL_DISORDERS.length && Number(eCount) === EXERCISES.length) return;

  validateSlugs();

  await db.transaction(async (tx) => {
    await tx.delete(protocolWeeks);
    await tx.delete(disorderStages);
    await tx.delete(disorders);
    await tx.delete(exercises);

    await tx.insert(exercises).values(
      EXERCISES.map((e) => ({
        slug: e.slug,
        name: e.name,
        region: e.region,
        kind: e.kind,
        purpose: e.purpose,
        instructions: e.instructions,
        cues: e.cues,
        basePosture: e.basePosture,
        plane: e.plane,
        joint: e.joint,
        poses: e.poses,
        poseNotes: e.poseNotes,
        youtubeUrl: ytUrl(e.yt),
        youtubeTitle: e.ytTitle,
        searchText: exerciseSearchText(e),
      })),
    );

    for (const d of ALL_DISORDERS) {
      const [row] = await tx
        .insert(disorders)
        .values({
          slug: d.slug,
          clinicalName: d.clinicalName,
          laymanName: d.laymanName,
          aliases: d.aliases,
          symptoms: d.symptoms,
          category: d.category,
          region: d.region,
          description: d.description,
          textbookRef: d.textbookRef,
          searchText: disorderSearchText(d),
        })
        .returning({ id: disorders.id });

      for (const stage of STAGES) {
        const spec = d.stages[stage.key];
        await tx.insert(disorderStages).values({
          disorderId: row.id,
          stage: stage.key,
          goals: spec.goals,
          rationale: spec.rationale,
          progressionNote: spec.progression,
          redFlags: spec.red,
          contraindications: spec.contra,
        });

        const weeks = buildWeeks(stage.key, spec);
        await tx.insert(protocolWeeks).values(
          weeks.map((w) => ({
            disorderId: row.id,
            stage: stage.key,
            week: w.week,
            focus: w.focus,
            rationale: w.rationale,
            progressionCriteria: w.progressionCriteria,
            redFlags: spec.red,
            exercises: w.exercises,
          })),
        );
      }
    }
  });
}
