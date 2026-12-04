import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

/**
 * Physio3D relational schema.
 *
 * disorders          -> one row per clinical or postural condition (clinical + layman names)
 * disorder_stages    -> Acute / Sub-Acute / Chronic guidance per disorder
 * protocol_weeks     -> Week 1 / Week 2 / Week 3 / Week 4+ FITT protocol per disorder + stage
 * exercises          -> shared therapeutic exercise library with 3D pose keyframes + YouTube links
 */

export const disorders = pgTable(
  "disorders",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    clinicalName: text("clinical_name").notNull(),
    laymanName: text("layman_name").notNull(),
    aliases: jsonb("aliases").$type<string[]>().notNull().default([]),
    symptoms: jsonb("symptoms").$type<string[]>().notNull().default([]),
    category: text("category").notNull(), // "Clinical & Orthopedic" | "Postural & Alignment"
    region: text("region").notNull(), // Cervical | Thoracic | Lumbar Spine | Shoulder Complex | ...
    description: text("description").notNull(),
    textbookRef: text("textbook_ref").notNull(),
    searchText: text("search_text").notNull().default(""),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("disorders_slug_uidx").on(t.slug),
    index("disorders_category_idx").on(t.category),
    index("disorders_region_idx").on(t.region),
  ],
);

export const disorderStages = pgTable(
  "disorder_stages",
  {
    id: serial("id").primaryKey(),
    disorderId: integer("disorder_id")
      .notNull()
      .references(() => disorders.id, { onDelete: "cascade" }),
    stage: text("stage").notNull(), // acute | subacute | chronic
    goals: text("goals").notNull(),
    rationale: text("rationale").notNull(),
    progressionNote: text("progression_note").notNull(),
    redFlags: jsonb("red_flags").$type<string[]>().notNull().default([]),
    contraindications: jsonb("contraindications").$type<string[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("disorder_stage_uidx").on(t.disorderId, t.stage)],
);

export type WeekExercise = {
  exerciseSlug: string;
  sets: number;
  reps: string;
  hold: string;
  frequency: string;
  type: string;
  intensity: string;
};

export const protocolWeeks = pgTable(
  "protocol_weeks",
  {
    id: serial("id").primaryKey(),
    disorderId: integer("disorder_id")
      .notNull()
      .references(() => disorders.id, { onDelete: "cascade" }),
    stage: text("stage").notNull(),
    week: text("week").notNull(), // "1" | "2" | "3" | "4+"
    focus: text("focus").notNull(),
    rationale: text("rationale").notNull(),
    progressionCriteria: text("progression_criteria").notNull(),
    redFlags: jsonb("red_flags").$type<string[]>().notNull().default([]),
    exercises: jsonb("exercises").$type<WeekExercise[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("protocol_week_uidx").on(t.disorderId, t.stage, t.week)],
);

export type PosePoint = Partial<
  Record<
    | "pelvis"
    | "trunk"
    | "neck"
    | "shoulderL"
    | "shoulderR"
    | "elbowL"
    | "elbowR"
    | "hipL"
    | "hipR"
    | "kneeL"
    | "kneeR"
    | "ankleL"
    | "ankleR"
    | "wristL"
    | "wristR",
    [number, number, number]
  >
>;

export const exercises = pgTable(
  "exercises",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    region: text("region").notNull(),
    kind: text("kind").notNull(), // ROM | Stretch | Isometric | Strength | Motor Control | Balance | Endurance | Postural | Breathing | Neural Glide
    purpose: text("purpose").notNull(),
    instructions: jsonb("instructions").$type<string[]>().notNull().default([]),
    cues: jsonb("cues").$type<string[]>().notNull().default([]),
    basePosture: text("base_posture").notNull(), // standing | sitting | supine | prone | sidelying | quadruped
    plane: text("plane").notNull(), // sagittal | frontal | transverse | multi
    joint: text("joint").notNull(),
    poses: jsonb("poses").$type<PosePoint[]>().notNull().default([]),
    poseNotes: text("pose_notes").notNull().default(""),
    youtubeUrl: text("youtube_url").notNull(),
    youtubeTitle: text("youtube_title").notNull(),
    searchText: text("search_text").notNull().default(""),
  },
  (t) => [uniqueIndex("exercises_slug_uidx").on(t.slug), index("exercises_region_idx").on(t.region)],
);

export type Disorder = typeof disorders.$inferSelect;
export type DisorderStage = typeof disorderStages.$inferSelect;
export type ProtocolWeek = typeof protocolWeeks.$inferSelect;
export type Exercise = typeof exercises.$inferSelect;
