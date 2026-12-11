/**
 * Which creatures with a model keep the simulation's one capsule as what a blow may strike (systems/combat.ts `capsuleGap2`), and
 * why: a body that is not solid, or never seen, has no parts for a blade to find, and its sheet (docs/creature_models/<id>.md)
 * decided what steel does to it. Every other model's parts are baked (tools/creatures/hurt_bake.mjs) and struck where they are.
 * A model named here is still hashed by the bake, so a rebuilt one is seen. Pure data.
 */

/** By plan: every model of that plan keeps the capsule. */
export const CAPSULE_PLANS: Readonly<Record<string, string>> = {
  form: 'bodiless: ribbons of light, vapour or veil that stand where the capsule stands and part along a blade (its sheet: "struck as any sprite")',
  swarm: "many small bodies that fill the swarm's capsule, placed by the picture alone: the capsule is the simulation's",
};

/** By model: this one keeps the capsule whatever its plan. */
export const CAPSULE_MODELS: Readonly<Record<string, string>> = {
  the_unnamable: 'never seen whole: a part shows only as it strikes, and what stands there otherwise is a shimmer the capsule stands for',
};

/** Clips the simulation never plays a body through: the picture lays them over whatever plays, or steps them by its own clock. */
export const PICTURE_CLIPS: readonly string[] = ['turn', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right', 'speak'];

/** Clips kept as one pose, where the body mostly is through the loop (each number's middle value): the simulation knows that a body stands, walks, runs or stoops, never where in the cycle it is. */
export const MEAN_CLIPS: readonly string[] = ['idle', 'walk', 'run', 'stoop', 'fly']; // (`fly`, 2026-12-11: a body flying where it is, render/models/modelPlayer.ts)
