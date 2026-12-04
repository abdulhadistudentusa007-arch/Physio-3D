"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CATEGORIES, REGIONS, STAGES, WEEKS, type StageKey, type WeekKey } from "@/data/constants";

type PreviewExercise = {
  slug: string;
  name: string;
  sets: number;
  reps: string;
  hold: string;
  type: string;
  frequency: string;
  intensity: string;
};

type Item = {
  id: number;
  slug: string;
  clinicalName: string;
  laymanName: string;
  aliases: string[];
  symptoms: string[];
  category: string;
  region: string;
  description: string;
  stage: StageKey;
  week: WeekKey;
  focus: string;
  preview: PreviewExercise[];
};

const SUGGESTIONS = [
  "pain while sitting",
  "upper arm pain",
  "morning heel pain",
  "tech neck",
  "frozen shoulder",
  "numb hand at night",
  "sway back",
  "knee pain on stairs",
  "side lying hip pain",
  "lower back arch",
];

const STAGE_TONE: Record<StageKey, string> = {
  acute: "bg-rose-500/15 text-rose-200 ring-rose-400/40",
  subacute: "bg-amber-500/15 text-amber-200 ring-amber-400/40",
  chronic: "bg-violet-500/15 text-violet-200 ring-violet-400/40",
};

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; hint?: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-xl border border-slate-700 bg-slate-900 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            value === o.value ? "bg-cyan-400 text-slate-950 shadow" : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          {o.label}
          {o.hint ? <span className="ml-1 hidden text-[10px] opacity-70 md:inline">{o.hint}</span> : null}
        </button>
      ))}
    </div>
  );
}

export default function ExplorerClient() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [category, setCategory] = useState("");
  const [region, setRegion] = useState("");
  const [stage, setStage] = useState<StageKey>("acute");
  const [week, setWeek] = useState<WeekKey>("1");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const ctrl = new AbortController();
    const params = new URLSearchParams();
    if (debouncedQ) params.set("q", debouncedQ);
    if (category) params.set("category", category);
    if (region) params.set("region", region);
    params.set("stage", stage);
    params.set("week", week);
    fetch(`/api/disorders?${params.toString()}`, { signal: ctrl.signal })
      .then((r) => {
        if (!r.ok) throw new Error("Request failed");
        return r.json() as Promise<{ count: number; items: Item[] }>;
      })
      .then((d) => {
        setItems(d.items);
        setError(null);
      })
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError("Could not load conditions. Please refresh the page.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [debouncedQ, category, region, stage, week]);

  const clinicalCount = items.filter((i) => i.category === CATEGORIES[0]).length;
  const posturalCount = items.filter((i) => i.category === CATEGORIES[1]).length;
  const stageLabel = STAGES.find((s) => s.key === stage)?.label ?? "Acute";

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950/50">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-10 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 py-14">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">Physiotherapy & Rehabilitation</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight text-white md:text-6xl">
            Physio<span className="text-cyan-400">3D</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300 md:text-lg">
            A 3D rehabilitation atlas built on <em>Kisner &amp; Colby&apos;s Therapeutic Exercise</em>. Find your condition by
            clinical name or everyday words, then follow Week 1 → Week 4+ protocols with interactive 3D demonstrations.
          </p>

          <div className="mt-8 max-w-3xl">
            <label htmlFor="smart-search" className="sr-only">
              Smart search
            </label>
            <div className="flex items-center gap-3 rounded-2xl border border-slate-600 bg-slate-950/80 px-5 py-4 shadow-2xl shadow-cyan-900/20 focus-within:border-cyan-400">
              <span className="text-xl text-cyan-300" aria-hidden>
                ⌕
              </span>
              <input
                id="smart-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder='Try "pain while sitting", "upper arm pain", "morning heel pain", "tech neck"…'
                className="w-full bg-transparent text-base text-white placeholder:text-slate-500 focus:outline-none md:text-lg"
              />
              {q ? (
                <button type="button" onClick={() => setQ("")} className="text-sm text-slate-400 hover:text-white">
                  Clear
                </button>
              ) : null}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setQ(s)}
                  className="rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1 text-xs text-slate-300 hover:border-cyan-400 hover:text-cyan-200"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* FILTERS */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Category</p>
              <Segmented
                value={category}
                onChange={setCategory}
                options={[
                  { value: "", label: "All" },
                  { value: CATEGORIES[0], label: "Clinical & Orthopedic" },
                  { value: CATEGORIES[1], label: "Postural & Alignment" },
                ]}
              />
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Clinical stage &amp; week</p>
              <div className="flex flex-wrap gap-2">
                <Segmented
                  value={stage}
                  onChange={setStage}
                  options={STAGES.map((s) => ({ value: s.key as StageKey, label: s.label, hint: "" }))}
                />
                <Segmented
                  value={week}
                  onChange={setWeek}
                  options={WEEKS.map((w) => ({ value: w as WeekKey, label: `Week ${w}` }))}
                />
              </div>
            </div>
          </div>
          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Body region</p>
            <div className="flex flex-wrap gap-2">
              {["", ...REGIONS].map((r) => (
                <button
                  key={r || "all"}
                  type="button"
                  onClick={() => setRegion(r)}
                  className={`rounded-full px-3 py-1.5 text-sm transition ${
                    region === r
                      ? "bg-emerald-400 font-semibold text-slate-950"
                      : "border border-slate-700 bg-slate-950 text-slate-300 hover:border-emerald-400 hover:text-emerald-200"
                  }`}
                >
                  {r || "All regions"}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            Stage guidance: <span className="text-rose-300">Acute</span> = protection &amp; inflammation control ·{" "}
            <span className="text-amber-300">Sub-Acute</span> = controlled motion &amp; tissue healing ·{" "}
            <span className="text-violet-300">Chronic</span> = return-to-function &amp; prevention
          </p>
        </section>

        {/* RESULTS HEADER */}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-white">
              {loading ? "Searching…" : `${items.length} condition${items.length === 1 ? "" : "s"}`}
            </h2>
            <p className="text-sm text-slate-400">
              {clinicalCount} clinical &amp; orthopedic · {posturalCount} postural &amp; alignment · showing {stageLabel} · Week {week}
            </p>
          </div>
          <Link href="/library" className="rounded-lg border border-cyan-400/50 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-cyan-400/10">
            Open 3D exercise library →
          </Link>
        </div>

        {error ? <p className="mt-6 rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-rose-200">{error}</p> : null}

        {!loading && items.length === 0 && !error ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-700 p-10 text-center">
            <p className="text-lg text-slate-200">No conditions match &ldquo;{q}&rdquo;.</p>
            <p className="mt-2 text-sm text-slate-400">Try a body region (e.g. “shoulder”), an activity (“sitting”), or a layman term (“tennis elbow”).</p>
          </div>
        ) : null}

        {/* RESULTS GRID */}
        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const clinical = item.category === CATEGORIES[0];
            return (
              <Link
                key={item.slug}
                href={`/disorders/${item.slug}`}
                className="group flex flex-col rounded-2xl border border-slate-800 bg-slate-900 p-5 transition hover:-translate-y-0.5 hover:border-cyan-400/60 hover:shadow-xl hover:shadow-cyan-900/20"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                      clinical ? "bg-sky-500/15 text-sky-200 ring-sky-400/40" : "bg-emerald-500/15 text-emerald-200 ring-emerald-400/40"
                    }`}
                  >
                    {clinical ? "Clinical & Orthopedic" : "Postural & Alignment"}
                  </span>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">{item.region}</span>
                </div>
                <h3 className="mt-3 text-lg font-semibold leading-snug text-white group-hover:text-cyan-200">{item.clinicalName}</h3>
                <p className="mt-1 text-sm font-medium text-amber-300">{item.laymanName}</p>
                <p className="mt-3 line-clamp-3 text-sm text-slate-400">{item.description}</p>

                <div className="mt-4 rounded-xl bg-slate-950/70 p-3">
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${STAGE_TONE[item.stage]}`}>
                      {STAGES.find((s) => s.key === item.stage)?.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-200">Week {item.week}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{item.focus}</p>
                  <ul className="mt-2 space-y-1">
                    {item.preview.slice(0, 3).map((p) => (
                      <li key={p.slug} className="flex justify-between gap-2 text-xs">
                        <span className="truncate text-slate-200">{p.name}</span>
                        <span className="shrink-0 text-cyan-300">
                          {p.sets}×{p.reps}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-auto flex items-center justify-between pt-4 text-sm">
                  <span className="truncate text-xs text-slate-500">
                    {item.symptoms[0] ? `e.g. “${item.symptoms[0]}”` : ""}
                  </span>
                  <span className="shrink-0 font-semibold text-cyan-300 group-hover:translate-x-0.5 transition">Open 3D protocol →</span>
                </div>
              </Link>
            );
          })}
        </div>

        {loading && items.length === 0 ? <p className="mt-10 text-center text-slate-400">Loading the Physio3D dataset…</p> : null}
      </div>
    </div>
  );
}
