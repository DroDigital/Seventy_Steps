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

/**
 * By model: the parts of a great adversary that are no body to be met, though they are drawn, and why (2027-01-02; docs/BOSS_SOLID.md). The line: what he could be lost to sight behind,
 * or what closes about its wearer, is its body, cloth or not: a gown, a mantle, a robe's train, a veil as broad as he is. What is narrower than his arm and hangs by one end, or has no
 * substance, goes by him and he by it: he is not walled off by a ribbon. Every other part's skin that he could meet has a capsule (tools/creatures/body_fit.mjs), and
 * tests/bossSkin.test.ts holds them all to it.
 */
export const LOOSE: Readonly<Record<string, { parts: readonly string[]; why: string }>> = __DEMO__ ? {} : {
  great_ones: { parts: ['sash', 'hair', 'halo'], why: 'a girdle\'s two ends, locks that stream behind her, and a ring of gold over his head: her gown and her mantle are her body' },
  ancient_ones: { parts: ['nimbus'], why: 'a ring of light about each head' },
  zann_window_thing: { parts: ['pages', 'bow'], why: 'sheets of music that the night wind blows about the room, and a fiddler\'s bow' },
  yog_sothoth: { parts: ['echo', 'ring'], why: 'the light his globes leave where they were, and the rim of the gate' },
  hastur: { parts: ['sign'], why: 'the Yellow Sign, which is light' },
  azathoth: { parts: ['whirl'], why: 'the hollow in the middle of him: a dark with stars in it' },
  bokrug: { parts: ['weed'], why: 'strands of weed that hang wet on him' },
  haunter_of_the_dark: { parts: ['eye', 'eye2', 'eye3'], why: 'a light in the dark of it, close over its mass' },
  shunned_house_entity: { parts: ['eyes', 'eyes2', 'eyes3', 'nitre'], why: 'lights in the vapour, and the stain it lies on' },
};

/**
 * By model, and why: a body that lies low before one and rises behind. A blow is brought down to a short body's top, and this one's top
 * is far over the part it passes: so a blow that would go over all of it comes down to the knee (systems/combat.ts `bladeGap`).
 */
export const LOW_LYING: Readonly<Record<string, string>> = __DEMO__ ? {} : { // (none in the demo, which has no bhole)
  dhole: 'its raised end stands 3.9 m up, and what lies before the investigator is the ring it rises out of: 1 m tall at its foot, 0.9 in front, falling to the thin end round its tail side (2026-12-22, Phase 16b)',
};

/** Clips the simulation never plays a body through: the picture lays them over whatever plays, or steps them by its own clock. */
export const PICTURE_CLIPS: readonly string[] = ['turn', 'hurt_front', 'hurt_back', 'hurt_left', 'hurt_right', 'speak'];

/** Clips kept as one pose, where the body mostly is through the loop (each number's middle value): the simulation knows that a body stands, walks, runs or stoops, never where in the cycle it is. */
export const MEAN_CLIPS: readonly string[] = ['idle', 'walk', 'run', 'stoop', 'fly']; // (`fly`, 2026-12-11: a body flying where it is, render/models/modelPlayer.ts)
