// Client-safe shared constants and types for the Physio3D dataset.
// Source framework: Kisner & Colby, "Therapeutic Exercise: Foundations and Techniques"
// (tissue-healing phases, FITT principles, PRE/AAROM/AROM/PROM progressions).

export const REGIONS = [
  "Cervical",
  "Thoracic",
  "Lumbar Spine",
  "Shoulder Complex",
  "Elbow/Forearm",
  "Wrist/Hand",
  "Hip/Pelvis",
  "Knee",
  "Ankle/Foot",
] as const;

export const CATEGORIES = ["Clinical & Orthopedic", "Postural & Alignment"] as const;

export const STAGES = [
  { key: "acute", label: "Acute", phase: "Protection & Inflammation Control" },
  { key: "subacute", label: "Sub-Acute", phase: "Controlled Motion & Tissue Healing" },
  { key: "chronic", label: "Chronic", phase: "Return-to-Function & Recurrence Prevention" },
] as const;

export const WEEKS = ["1", "2", "3", "4+"] as const;

export const EXERCISE_KINDS = [
  "ROM",
  "Stretch",
  "Isometric",
  "Strength",
  "Motor Control",
  "Balance",
  "Functional",
  "Neural Glide",
  "Postural",
  "Breathing",
] as const;

export const BASE_POSTURES = ["standing", "sitting", "supine", "prone", "sidelying", "quadruped"] as const;

export const JOINTS = [
  "pelvis",
  "trunk",
  "neck",
  "shoulderL",
  "shoulderR",
  "elbowL",
  "elbowR",
  "wristL",
  "wristR",
  "hipL",
  "hipR",
  "kneeL",
  "kneeR",
  "ankleL",
  "ankleR",
] as const;

export type StageKey = (typeof STAGES)[number]["key"];
export type WeekKey = (typeof WEEKS)[number];
export type JointName = (typeof JOINTS)[number];
export type BasePosture = (typeof BASE_POSTURES)[number];

/** Joint angles in degrees: [flex/ext (x), rotation (y), abd/add or lateral flex (z)] */
export type PosePoint = Partial<Record<JointName, [number, number, number]>>;

export type DoseItem = {
  slug: string;
  sets: number;
  reps: number;
  hold: string;
  type: string;
};

export type StageSpec = {
  goals: string;
  rationale: string;
  progression: string;
  red: string[];
  contra: string[];
  ex: DoseItem[];
  adv: DoseItem[];
};

export type DisorderSpec = {
  slug: string;
  clinicalName: string;
  laymanName: string;
  aliases: string[];
  symptoms: string[];
  category: string;
  region: string;
  description: string;
  textbookRef: string;
  stages: Record<StageKey, StageSpec>;
};

export type ExerciseSpec = {
  slug: string;
  name: string;
  region: string;
  kind: string;
  purpose: string;
  instructions: string[];
  cues: string[];
  basePosture: BasePosture;
  plane: "sagittal" | "frontal" | "transverse" | "multi";
  joint: string;
  poses: PosePoint[];
  poseNotes: string;
  yt: string;
  ytTitle: string;
};

/** Compact dose helper used by the disorder dataset. */
export const E = (slug: string, sets: number, reps: number, hold: string, type: string): DoseItem => ({
  slug,
  sets,
  reps,
  hold,
  type,
});

/** Builds a YouTube search URL for a curated clinical query (opens real demonstrations). */
export const ytUrl = (query: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
