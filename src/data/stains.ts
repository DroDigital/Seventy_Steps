/**
 * The blood of what he strikes on the investigator himself (docs/IMPACT.md §3; render/stains.ts, shaders/figureStain.ts): it gathers on the
 * weapon with every blow and on his clothes with the near and heavy ones, dries, and is washed off by water he wades in, by rain, and by rest.
 */
export const STAINS = {
  weapon: { light: 0.22, heavy: 0.38, kill: 0.25 }, // the share of its whole blood one blow leaves on it, and what a killing one adds
  clothes: { light: 0.035, heavy: 0.07, kill: 0.1, reach: 2.6 }, // ...on his front, no farther than this from what he struck (metres)
  shot: { reach: 1.8, clothes: 0.06 }, // a shot throws some back at him from so near only
  along: 0.62, // the share of a weapon's length, from its point, that it can cover
  dries: 45, // seconds till it is dark and dull
  wade: 9, // seconds in the water that take all of it...
  rain: 150, // ...or of a full storm
  shed: 420, // ...and that a weapon takes to come nearly clean of itself: it is wiped as he goes
  height: [0.72, 1.62] as const, // metres from his boots between which his front takes it, at rest
} as const;
