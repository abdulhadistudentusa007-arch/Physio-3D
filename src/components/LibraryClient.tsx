"use client";

import { useEffect, useMemo, useState } from "react";
import { EXERCISE_KINDS, REGIONS, type PosePoint } from "@/data/constants";
import Mannequin3D from "@/components/Mannequin3D";

type LibraryExercise = {
  id: number;
  slug: string;
  name: string;
  region: string;
  kind: string;
  purpose: string;
  instructions: string[];
  cues: string[];
  basePosture: string;
  plane: string;
  joint: string;
  poseNotes: string;
  poses: PosePoint[];
  youtubeUrl: string;
  youtubeTitle: string;
};

export default function LibraryClient() {
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("");
  const [kind, setKind] = useState("");
  const [items, setItems] = useState<LibraryExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (region) params.set("region", region);
    if (kind) params.set("kind", kind);
    const t = setTimeout(() => {
      setLoading(true);
      fetch(`/api/exercises?${params.toString()}`, { signal: ctrl.signal })
        .then((r) => {
          if (!r.ok) throw new Error("Request failed");
          return r.json() as Promise<{ items: LibraryExercise[] }>;
        })
        .then((d) => {
          setItems(d.items);
          setError(null);
        })
        .catch((e: unknown) => {
          if (e instanceof DOMException && e.name === "AbortError") return;
          setError("Could not load the exercise library.");
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoading(false);
        });
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, region, kind]);

  const active = useMemo(() => {
    if (items.length === 0) return undefined;
    return items.find((i) => i.slug === selected) ?? items[0];
  }, [items, selected]);

  return (
    <div className="mx-auto max-w-7xl px-6 py-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">3D exercise library</p>
      <h1 className="mt-2 text-3xl font-bold text-white md:text-4xl">Interactive exercise & posture demonstrations</h1>
      <p className="mt-2 max-w-3xl text-slate-300">
        Every exercise is shown on a 3D mannequin with joint-angle readouts. Rotate 360°, zoom, pause and step through keyframes, and
        open the matching YouTube demonstration.
      </p>

      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_200px_200px]">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search exercises (e.g. “shoulder”, “posture”, “balance”)…"
          className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
        />
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="">All body regions</option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="">All exercise types</option>
          {EXERCISE_KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </div>

      {error ? <p className="mt-6 rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-rose-200">{error}</p> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="max-h-[78vh] space-y-2 overflow-y-auto pr-2">
          <p className="text-xs text-slate-400">{loading ? "Loading…" : `${items.length} exercises & postures`}</p>
          {items.map((ex) => {
            const isActive = active?.slug === ex.slug;
            return (
              <button
                key={ex.slug}
                type="button"
                onClick={() => setSelected(ex.slug)}
                className={`w-full rounded-xl border p-3 text-left transition ${
                  isActive ? "border-cyan-400 bg-cyan-400/10" : "border-slate-800 bg-slate-900 hover:border-slate-600"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">{ex.region}</span>
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] text-cyan-300">{ex.kind}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-white">{ex.name}</p>
                <p className="line-clamp-1 text-xs text-slate-400">{ex.joint}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:sticky lg:top-20 lg:self-start">
          {active ? (
            <div className="space-y-4">
              <Mannequin3D
                exercise={{
                  name: active.name,
                  basePosture: active.basePosture,
                  plane: active.plane,
                  joint: active.joint,
                  poseNotes: active.poseNotes,
                  poses: active.poses,
                }}
              />
              <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
                <h2 className="text-lg font-semibold text-white">{active.name}</h2>
                <p className="mt-1 text-sm text-slate-300">{active.purpose}</p>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-cyan-300">How to perform</p>
                    <ol className="mt-1 list-decimal space-y-1 pl-4 text-sm text-slate-200">
                      {active.instructions.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Clinical cues</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-200">
                      {active.cues.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
                <a
                  href={active.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex items-center gap-2 rounded-lg border border-rose-400/60 px-4 py-2 text-sm font-semibold text-rose-200 hover:bg-rose-500/10"
                >
                  ▶ Watch demonstration: {active.youtubeTitle}
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-slate-400">No exercises match.</div>
          )}
        </div>
      </div>
    </div>
  );
}
