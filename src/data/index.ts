import { EXERCISES } from "./exercises";
import { LOWER_DISORDERS } from "./disorders-lower";
import { POSTURAL_DISORDERS } from "./disorders-postural";
import { SPINE_HIP_DISORDERS } from "./disorders-spine-hip";
import { UPPER_DISORDERS } from "./disorders-upper";
import type { DisorderSpec } from "./constants";

/** Every disorder in the Physio3D dataset. Add new textbook conditions to one of the disorder files. */
export const ALL_DISORDERS: DisorderSpec[] = [
  ...UPPER_DISORDERS,
  ...SPINE_HIP_DISORDERS,
  ...LOWER_DISORDERS,
  ...POSTURAL_DISORDERS,
];

export { EXERCISES };
