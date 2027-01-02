/**
 * In which order what lies flat on the ground is drawn, each over the one before (2026-12-28; docs/DECISIONS.md). All of it is drawn among the
 * solid things, after the floor itself (0) and under the marks of coming blows (1), for those have to be read. Three draws whatever is named
 * `transparent` after every solid thing, and the marks are drawn among the solid: what was so named lay over them, and a pool left a quarter of a
 * mark to be seen, scorched ground less than half. A blending of one's own works all the same with `transparent: false`, which leaves out only the
 * plain one. Render only.
 */
export const LAYERS = {
  print: 0.4, // what a tread pressed into it (render/creatureTracks.ts), and dried blood (render/bloodPools.ts)...
  pool: 0.5, // what a blow spilt (render/spatPools.ts)...
  poolDepth: 0.6, // ...and its depth, once every pool is there
  shadow: 0.65, // the soft round under a body (render/shadows.ts)
  burnt: 0.7, // ground a fire burns or has burnt (render/burntGround.ts)...
  burning: 0.75, // ...and what of it is alight, tagged as a flame
  mark: 1, // the marks of coming blows (render/decals.ts)
} as const;
