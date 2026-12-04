/**
 * Smart search: matches clinical names, layman terms, aliases, symptoms, body regions,
 * and daily-activity triggers (e.g. "pain while sitting", "upper arm pain", "morning heel pain").
 * Each query token is expanded through synonyms; every token must match somewhere in the text.
 */

const STOPWORDS = new Set([
  "pain", "my", "the", "and", "in", "on", "of", "when", "while", "with", "a", "an", "to",
  "from", "at", "is", "it", "i", "after", "during", "for", "have", "has", "why", "how",
]);

const SYNONYMS: Record<string, string[]> = {
  arm: ["upper arm", "shoulder", "elbow", "hand", "sciatica", "radiculopathy"],
  shoulder: ["shoulder complex", "rotator", "glenohumeral", "impingement", "frozen"],
  neck: ["cervical", "tech neck", "text neck", "head", "radiculopathy"],
  back: ["lumbar", "spine", "thoracic", "sway", "disc"],
  lower: ["lumbar", "hip", "pelvis", "crossed"],
  upper: ["thoracic", "cervical", "shoulder", "crossed"],
  sitting: ["desk", "seated", "office", "computer", "car", "prolonged sitting", "sitting pain"],
  sit: ["sitting", "desk", "seated"],
  desk: ["sitting", "office", "computer", "screen"],
  standing: ["prolonged standing", "walking", "posture", "stand"],
  stand: ["standing", "posture"],
  walking: ["gait", "walk", "standing", "walking strain"],
  walk: ["walking", "gait"],
  sleep: ["side lying", "night", "lying on side", "bed", "side-lying"],
  night: ["sleep", "nocturnal", "waking"],
  lying: ["side lying", "sleep", "bed", "side-lying"],
  morning: ["stiffness", "first steps", "heel", "stiff"],
  heel: ["plantar fascia", "plantar fasciitis", "plantar fasciopathy", "calcaneus", "morning heel"],
  foot: ["ankle", "plantar", "arch"],
  ankle: ["sprain", "foot", "rolled", "twisted"],
  knee: ["patella", "patellofemoral", "meniscus", "ACL", "MCL", "replacement"],
  kneecap: ["patellofemoral", "knee"],
  hip: ["pelvis", "gluteal", "pelvic", "trochanter", "arthroplasty"],
  pelvis: ["pelvic", "hip", "sway", "tilt"],
  wrist: ["hand", "carpal", "grip"],
  hand: ["wrist", "finger", "grip", "carpal", "rheumatoid"],
  finger: ["hand", "carpal"],
  grip: ["hand", "wrist", "putty"],
  numb: ["numbness", "tingling", "paraesthesia", "nerve", "carpal"],
  numbness: ["numb", "tingling", "nerve"],
  tingling: ["numb", "nerve", "radiculopathy", "carpal"],
  tennis: ["lateral epicondylitis", "elbow", "tennis elbow"],
  golf: ["medial epicondylitis", "elbow", "golfer"],
  elbow: ["epicondylitis", "tennis", "golf"],
  frozen: ["adhesive capsulitis", "shoulder stiff"],
  stiff: ["stiffness", "adhesive", "osteoarthritis", "frozen"],
  stiffness: ["stiff", "rheumatoid", "arthritis", "morning"],
  posture: ["postural", "alignment", "slouch", "crossed", "round"],
  slouch: ["kyphosis", "round shoulders", "posture", "slouching"],
  round: ["kyphosis", "shoulders", "posture"],
  tech: ["forward head", "text neck", "upper crossed"],
  forward: ["forward head", "kyphosis", "round"],
  arch: ["lordosis", "hyperlordosis", "lower crossed", "swayback", "sway"],
  lordosis: ["arch", "hyperlordosis", "flat back"],
  flat: ["flat back", "hypolordosis"],
  sway: ["swayback", "lordosis", "pelvis"],
  knock: ["genu valgum", "valgus", "knee"],
  bow: ["genu varum", "varus", "outer knee"],
  valgus: ["knock knees", "genu valgum"],
  varus: ["bow legs", "genu varum"],
  twist: ["sprain", "ligament", "ankle"],
  sprain: ["ligament", "rolled ankle", "ankle", "knee"],
  bone: ["osteoporosis", "fracture", "brittle"],
  brittle: ["osteoporosis", "bone"],
  replacement: ["arthroplasty", "TKA", "THA", "surgery"],
  surgery: ["post-operative", "arthroplasty", "reconstruction", "replacement"],
  arthritis: ["osteoarthritis", "rheumatoid", "wear and tear", "joint"],
  wear: ["osteoarthritis", "arthritis"],
  tear: ["meniscus", "ligament", "tendon", "cartilage", "torn"],
  torn: ["tear", "meniscus", "ligament", "ACL"],
  scoliosis: ["curve", "curved", "spine curve", "rib"],
  curved: ["scoliosis", "spine curve"],
  sciatica: ["radiculopathy", "leg pain", "nerve"],
  leg: ["sciatica", "lower limb", "knee", "hip"],
  disc: ["herniation", "slipped disc", "bulging", "prolapse"],
  slipped: ["spondylolisthesis", "herniation", "disc", "vertebra"],
  slip: ["spondylolisthesis", "herniation"],
  tendon: ["tendinopathy", "tendinitis", "rotator"],
  rotator: ["cuff", "tendinopathy", "impingement"],
  impingement: ["pinched", "painful arc", "subacromial"],
  pinched: ["impingement", "radiculopathy", "nerve"],
  rheumatoid: ["arthritis", "inflammatory", "hand"],
  inflammatory: ["rheumatoid", "arthritis"],
  steps: ["stairs", "knee", "patellofemoral"],
  stairs: ["knee", "patellofemoral", "step"],
  running: ["runner", "patellofemoral", "plantar"],
  runner: ["patellofemoral", "running"],
  lifting: ["lumbar", "disc", "shoulder"],
  reaching: ["shoulder", "overhead", "frozen"],
  overhead: ["shoulder", "impingement"],
  cervical: ["neck", "radiculopathy"],
  thoracic: ["thoracic", "kyphosis", "upper back"],
  lumbar: ["low back", "lower back", "disc", "sciatica"],
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s'-]/g, " ").replace(/\s+/g, " ").trim();

export function tokenize(q: string): string[] {
  return norm(q)
    .split(" ")
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

/** Returns true when the haystack satisfies every token (with synonym expansion). */
export function matchesQuery(haystack: string, q: string): boolean {
  const query = norm(q);
  if (!query) return true;
  const hay = norm(haystack);
  if (hay.includes(query)) return true;
  const tokens = tokenize(q);
  if (tokens.length === 0) return hay.includes(query);
  return tokens.every((token) => {
    if (hay.includes(token)) return true;
    const syn = SYNONYMS[token] ?? [];
    return syn.some((s) => hay.includes(norm(s)));
  });
}

/** Score for ordering results: exact phrase > all tokens direct > synonym-only. */
export function matchScore(haystack: string, q: string): number {
  const query = norm(q);
  if (!query) return 0;
  const hay = norm(haystack);
  if (hay.includes(query)) return 3;
  const tokens = tokenize(q);
  let direct = 0;
  for (const t of tokens) if (hay.includes(t)) direct += 1;
  return direct * 2 + (tokens.length ? 1 : 0);
}
