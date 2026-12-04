import type { DoseItem, StageKey, StageSpec, WeekKey } from "@/data/constants";

/**
 * Week-by-week progression engine (Kisner & Colby F-I-T-T overload principles).
 * Each stage's base dose is progressed across Week 1, Week 2, Week 3 and Week 4+.
 * Week 4+ adds the advanced exercises (stage "adv" list) and the discharge criteria.
 */

type WeekMeta = {
  focus: string;
  rationale: string;
  freq: string;
  intensity: string;
  setsAdd: number;
  repsAdd: number;
  criteria: string;
};

const STAGE_WEEKS: Record<StageKey, Record<WeekKey, WeekMeta>> = {
  acute: {
    "1": {
      focus: "Pain modulation, oedema control & joint protection",
      rationale: "Low-load, pain-free movement reduces nociceptive sensitisation and maintains joint nutrition without stressing healing tissue (acute inflammatory phase).",
      freq: "2×/day (≤10 min)",
      intensity: "Pain ≤2/10 · pain-free range · no overpressure",
      setsAdd: 0,
      repsAdd: 0,
      criteria: "Pain ≤3/10 during and after exercise for 3 consecutive days, with no increase in night pain or swelling.",
    },
    "2": {
      focus: "Restore pain-free PROM & gentle isometrics",
      rationale: "Gentle PROM preserves extensibility while tissue remains in the early proliferative phase.",
      freq: "2–3×/day",
      intensity: "Pain ≤3/10 during · settles within 24 h",
      setsAdd: 0,
      repsAdd: 2,
      criteria: "Next-day symptoms return to baseline and PROM or isometric tolerance increases by ≥10%.",
    },
    "3": {
      focus: "Submaximal isometrics & early AAROM",
      rationale: "Isometric contraction produces analgesia via descending inhibition and maintains muscle activation without tendon or capsule shear.",
      freq: "2×/day",
      intensity: "Isometrics at 50–70% effort · AAROM pain ≤3/10",
      setsAdd: 1,
      repsAdd: 2,
      criteria: "Isometric holds completed at 50% effort with pain ≤3/10 for three days and no swelling increase.",
    },
    "4+": {
      focus: "Transition to sub-acute active movement",
      rationale: "Controlled AAROM begins to load collagen along lines of stress, preparing tissue for active motion.",
      freq: "1–2×/day",
      intensity: "Pain ≤3/10 · full pain-free AAROM",
      setsAdd: 1,
      repsAdd: 4,
      criteria: "",
    },
  },
  subacute: {
    "1": {
      focus: "Restore AAROM & gentle stretching",
      rationale: "Assisted movement guides healing-matrix alignment along lines of stress while avoiding re-injury.",
      freq: "1–2×/day",
      intensity: "Pain ≤3/10 · AAROM within available range",
      setsAdd: 0,
      repsAdd: 0,
      criteria: "Pain ≤3/10 during exercise and ≤2/10 the next morning for three days.",
    },
    "2": {
      focus: "Full AROM & gentle stretch progression",
      rationale: "Active movement drives collagen remodelling and limits adhesion formation (Davis' law of soft-tissue adaptation).",
      freq: "1–2×/day",
      intensity: "Pain ≤4/10 · AROM to pain-free end range",
      setsAdd: 0,
      repsAdd: 2,
      criteria: "AROM improves by ≥10% and there is no pain flare lasting more than 24 h.",
    },
    "3": {
      focus: "Early neuromuscular control & light resistance",
      rationale: "Light resistance increases motor-unit recruitment and begins tendon/muscle load tolerance in the remodelling phase.",
      freq: "1×/day + 3×/week resistance",
      intensity: "Light band or 20–30% effort · RPE 3–4",
      setsAdd: 1,
      repsAdd: 2,
      criteria: "Resisted exercise is tolerated with pain ≤3/10 and no next-day flare.",
    },
    "4+": {
      focus: "Submaximal progressive loading",
      rationale: "Submaximal progressive loading stimulates collagen synthesis while keeping tissue stress below the injury threshold.",
      freq: "1–2×/day",
      intensity: "Moderate band or dumbbell · RPE 5–6 · pain ≤3/10",
      setsAdd: 1,
      repsAdd: 4,
      criteria: "",
    },
  },
  chronic: {
    "1": {
      focus: "Neuromuscular re-education & base strength",
      rationale: "Neuromuscular re-education restores timing and co-contraction, reducing abnormal joint load.",
      freq: "3–5×/week",
      intensity: "RPE 5–6 · ~40–50% 1RM · pain ≤2/10",
      setsAdd: 0,
      repsAdd: 0,
      criteria: "All sets completed with good form and pain rise ≤1 point for two consecutive weeks.",
    },
    "2": {
      focus: "Progressive resistive exercise (PRE)",
      rationale: "PRE follows the overload principle (F-I-T-T): progressive intensity increases muscle force and tendon stiffness.",
      freq: "3–4×/week",
      intensity: "RPE 6 · ~50–60% 1RM",
      setsAdd: 0,
      repsAdd: 2,
      criteria: "Target reps are completed with at least 2 reps in reserve.",
    },
    "3": {
      focus: "Endurance & proprioception",
      rationale: "Endurance and proprioceptive training address sustained postural demands and reduce recurrence risk.",
      freq: "3–4×/week + daily balance",
      intensity: "RPE 7 · ~60–70% 1RM · balance with perturbation",
      setsAdd: 1,
      repsAdd: 2,
      criteria: "Strength is ≥80% of the uninvolved side and the endurance target is met.",
    },
    "4+": {
      focus: "Return-to-function & recurrence prevention",
      rationale: "Functional and task-specific retraining transfers strength to daily or sport demands; self-management prevents relapse.",
      freq: "3×/week maintenance + task practice",
      intensity: "RPE 7–8 · 70–80% 1RM · functional or sport-specific",
      setsAdd: 1,
      repsAdd: 4,
      criteria: "",
    },
  },
};

export const STAGE_FOCUS: Record<StageKey, string> = {
  acute: "Protection & Inflammation Control",
  subacute: "Controlled Motion & Tissue Healing",
  chronic: "Return-to-Function & Recurrence Prevention",
};

export type BuiltWeek = {
  week: WeekKey;
  focus: string;
  rationale: string;
  progressionCriteria: string;
  exercises: {
    exerciseSlug: string;
    sets: number;
    reps: string;
    hold: string;
    frequency: string;
    type: string;
    intensity: string;
  }[];
};

const WEEK_KEYS: WeekKey[] = ["1", "2", "3", "4+"];

function toExercise(item: DoseItem, meta: WeekMeta, week: WeekKey) {
  const repsBase = item.reps + meta.repsAdd;
  const repsText = week === "1" ? `${item.reps}` : `${repsBase}`;
  return {
    exerciseSlug: item.slug,
    sets: item.sets + meta.setsAdd,
    reps: repsText,
    hold: item.hold,
    frequency: meta.freq,
    type: item.type,
    intensity: meta.intensity,
  };
}

/** Builds Week 1, Week 2, Week 3, and Week 4+ for one disorder stage. */
export function buildWeeks(stage: StageKey, spec: StageSpec): BuiltWeek[] {
  return WEEK_KEYS.map((week) => {
    const meta = STAGE_WEEKS[stage][week];
    const base = week === "4+" ? [...spec.ex, ...spec.adv] : spec.ex;
    const progressionCriteria =
      week === "4+"
        ? `Discharge / advance criteria: ${spec.progression}`
        : `${meta.criteria} Stage progression: ${spec.progression}`;
    return {
      week,
      focus: meta.focus,
      rationale: `${spec.rationale} ${meta.rationale}`,
      progressionCriteria,
      exercises: base.map((item) => toExercise(item, meta, week)),
    };
  });
}

export function stageWeekMeta(stage: StageKey, week: WeekKey) {
  return STAGE_WEEKS[stage][week];
}
