"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Disorder, DisorderStage, Exercise, ProtocolWeek, WeekExercise } from "@/db/schema";
import { STAGES, WEEKS, type StageKey, type WeekKey } from "@/data/constants";
import Mannequin3D from "@/components/Mannequin3D";

export type DisorderDetailData = {
  disorder: Omit<Disorder, "createdAt">;
  stages: DisorderStage[];
  weeks: ProtocolWeek[];
  exercises: Exercise[];
  related: { slug: string; clinicalName: string; laymanName: string; category: string }[];
};

const STAGE_ACCENT: Record<StageKey, string> = {
  acute: "border-rose-400 text-rose-200 bg-rose-500/10",
  subacute: "border-amber-400 text-amber-200 bg-amber-500/10",
  chronic: "border-violet-400 text-violet-200 bg-violet-500/10",
};

const WEEK_LABEL: Record<WeekKey, string> = { "1": "Week 1", "2": "Week 2", "3": "Week 3", "4+": "Week 4+" };

export default function DisorderDetailClient({ detail }: { detail: DisorderDetailData }) {
  const { disorder, stages, weeks, exercises, related } = detail;
  const [stage, setStage] = useState<StageKey>("acute");
  const [week, setWeek] = useState<WeekKey>("1");
  const [selected, setSelected] = useState<string | null>(null);
  const [openDetail, setOpenDetail] = useState<string | null>(null);

  const exById = useMemo(() => new Map(exercises.map((e) => [e.slug, e])), [exercises]);
  const stageRow = stages.find((s) => s.stage === stage);
  const weekRow = weeks.find((w) => w.stage === stage && w.week === week);
  const weekExercises: WeekExercise[] = weekRow?.exercises ?? [];
  const activeSlug = selected && weekExercises.some((e) => e.exerciseSlug === selected) ? selected : weekExercises[0]?.exerciseSlug;
  const activeExercise = activeSlug ? exById.get(activeSlug) : undefined;
  const clinical = disorder.category.startsWith("Clinical");
  const stageMeta = STAGES.find((s) => s.key === stage);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <nav className="text-xs text-slate-400">
        <Link href="/" className="hover:text-cyan-300">
          Physio3D
        </Link>
        <span className="mx-2">/</span>
        <span>{disorder.category}</span>
        <span className="mx-2">/</span>
        <span className="text-slate-200">{disorder.clinicalName}</span>
      </nav>

      {/* HEADER */}
      <header className="mt-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-slate-950 p-6 md:p-8">
        <div className="flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
              clinical ? "bg-sky-500/15 text-sky-200 ring-sky-400/40" : "bg-emerald-500/15 text-emerald-200 ring-emerald-400/40"
            }`}
          >
            {disorder.category}
          </span>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-200">Region: {disorder.region}</span>
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white md:text-4xl">{disorder.clinicalName}</h1>
        <p className="mt-1 text-lg font-medium text-amber-300">Everyday term: {disorder.laymanName}</p>
        <p className="mt-4 max-w-4xl text-slate-300">{disorder.description}</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Also known as</p>
            <p className="mt-1 text-sm text-slate-200">{disorder.aliases.join(" · ")}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Typical triggers &amp; symptoms</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {disorder.symptoms.map((s) => (
                <li key={s} className="rounded-full border border-slate-700 px-2.5 py-0.5 text-xs text-slate-200">
                  “{s}”
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500">Source framework: {disorder.textbookRef}</p>
      </header>

      {/* STAGE TABS */}
      <section className="mt-8">
        <div className="grid gap-3 md:grid-cols-3">
          {STAGES.map((s) => {
            const active = stage === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setStage(s.key as StageKey)}
                className={`rounded-2xl border p-4 text-left transition ${
                  active ? STAGE_ACCENT[s.key as StageKey] : "border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600"
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Stage</p>
                <p className="text-lg font-semibold">{s.label}</p>
                <p className="text-xs opacity-80">{s.phase}</p>
              </button>
            );
          })}
        </div>

        {stageRow ? (
          <div className="mt-4 grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 md:grid-cols-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">Goals of {stageMeta?.label} phase</p>
              <p className="mt-1 text-sm text-slate-200">{stageRow.goals}</p>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">Biomechanical rationale</p>
              <p className="mt-1 text-sm text-slate-300">{stageRow.rationale}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Progression to next stage</p>
              <p className="mt-1 text-sm text-slate-200">{stageRow.progressionNote}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">Red flags — stop &amp; refer</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-300">
                    {stageRow.redFlags.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Contraindications</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-300">
                    {stageRow.contraindications.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </section>

      {/* WEEK TABS */}
      <section className="mt-8">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Weekly progression · {stageMeta?.label}</p>
        <div className="flex flex-wrap gap-2">
          {WEEKS.map((w) => {
            const wr = weeks.find((x) => x.stage === stage && x.week === w);
            const active = week === w;
            return (
              <button
                key={w}
                type="button"
                onClick={() => setWeek(w as WeekKey)}
                className={`min-w-[120px] rounded-xl border px-4 py-2.5 text-left transition ${
                  active ? "border-cyan-400 bg-cyan-400/15 text-white" : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500"
                }`}
              >
                <p className="text-sm font-semibold">{WEEK_LABEL[w as WeekKey]}</p>
                <p className="line-clamp-1 text-[11px] text-slate-400">{wr?.focus}</p>
              </button>
            );
          })}
        </div>

        {weekRow ? (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5 md:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">Focus</p>
              <p className="mt-1 text-lg font-semibold text-white">{weekRow.focus}</p>
              <p className="mt-3 text-sm text-slate-300">{weekRow.rationale}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-950 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">FITT — frequency</p>
                  <p className="mt-1 text-sm text-slate-100">{weekExercises[0]?.frequency ?? "—"}</p>
                </div>
                <div className="rounded-xl bg-slate-950 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">FITT — intensity</p>
                  <p className="mt-1 text-sm text-slate-100">{weekExercises[0]?.intensity ?? "—"}</p>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Progression criteria</p>
              <p className="mt-2 text-sm text-slate-200">{weekRow.progressionCriteria}</p>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-rose-300">Red flags this week</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-300">
                {weekRow.redFlags.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </section>

      {/* VIEWER + EXERCISES */}
      <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          {activeExercise ? (
            <Mannequin3D
              exercise={{
                name: activeExercise.name,
                basePosture: activeExercise.basePosture,
                plane: activeExercise.plane,
                joint: activeExercise.joint,
                poseNotes: activeExercise.poseNotes,
                poses: activeExercise.poses,
              }}
            />
          ) : (
            <div className="rounded-2xl border border-slate-800 p-8 text-slate-400">No exercises in this week.</div>
          )}
        </div>

        <div>
          <div className="flex items-end justify-between">
            <h2 className="text-xl font-semibold text-white">
              {WEEK_LABEL[week]} exercises <span className="text-sm font-normal text-slate-400">({weekExercises.length})</span>
            </h2>
          </div>
          <div className="mt-4 space-y-4">
            {weekExercises.map((we) => {
              const ex = exById.get(we.exerciseSlug);
              if (!ex) return null;
              const isActive = ex.slug === activeSlug;
              const open = openDetail === ex.slug;
              return (
                <article
                  key={`${stage}-${week}-${ex.slug}`}
                  className={`rounded-2xl border p-5 transition ${
                    isActive ? "border-cyan-400 bg-cyan-400/5 shadow-lg shadow-cyan-900/20" : "border-slate-800 bg-slate-900"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">{ex.kind}</span>
                      <h3 className="mt-2 text-base font-semibold text-white">{ex.name}</h3>
                      <p className="text-xs text-slate-400">{ex.purpose}</p>
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded-lg bg-slate-950 p-2">
                      <dt className="text-slate-500">Sets × Reps</dt>
                      <dd className="font-semibold text-slate-100">
                        {we.sets} × {we.reps}
                      </dd>
                    </div>
                    <div className="rounded-lg bg-slate-950 p-2">
                      <dt className="text-slate-500">Hold</dt>
                      <dd className="font-semibold text-slate-100">{we.hold}</dd>
                    </div>
                    <div className="rounded-lg bg-slate-950 p-2">
                      <dt className="text-slate-500">Type</dt>
                      <dd className="font-semibold text-slate-100">{we.type}</dd>
                    </div>
                    <div className="rounded-lg bg-slate-950 p-2">
                      <dt className="text-slate-500">Frequency</dt>
                      <dd className="font-semibold text-slate-100">{we.frequency}</dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-xs text-slate-400">
                    <span className="text-slate-500">Intensity:</span> {we.intensity}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelected(ex.slug)}
                      className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                        isActive ? "bg-cyan-400 text-slate-950" : "border border-cyan-400/60 text-cyan-200 hover:bg-cyan-400/10"
                      }`}
                    >
                      {isActive ? "◉ Showing in 3D" : "▶ View 3D demo"}
                    </button>
                    <a
                      href={ex.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-rose-400/60 px-3 py-1.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/10"
                    >
                      ▶ YouTube: {ex.youtubeTitle}
                    </a>
                    <button
                      type="button"
                      onClick={() => setOpenDetail(open ? null : ex.slug)}
                      className="rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:text-white"
                    >
                      {open ? "Hide cues ▲" : "Instructions & cues ▼"}
                    </button>
                  </div>

                  {open ? (
                    <div className="mt-4 grid gap-4 rounded-xl bg-slate-950/70 p-4 sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">How to perform</p>
                        <ol className="mt-1 list-decimal space-y-1 pl-4 text-sm text-slate-200">
                          {ex.instructions.map((i) => (
                            <li key={i}>{i}</li>
                          ))}
                        </ol>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Clinical cues</p>
                        <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-200">
                          {ex.cues.map((c) => (
                            <li key={c}>{c}</li>
                          ))}
                        </ul>
                      </div>
                      <p className="text-xs text-slate-400 sm:col-span-2">
                        Progression within this week: {weekRow?.progressionCriteria}
                      </p>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          {related.length > 0 ? (
            <div className="mt-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Related conditions in {disorder.region}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {related.map((r) => (
                  <Link
                    key={r.slug}
                    href={`/disorders/${r.slug}`}
                    className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:border-cyan-400 hover:text-cyan-200"
                  >
                    {r.clinicalName} <span className="text-amber-300">· {r.laymanName}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
