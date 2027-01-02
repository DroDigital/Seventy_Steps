/**
 * What a blow leaves on the investigator (docs/IMPACT.md §4): his clothes torn and bloodied where an edge opened them, scuffed and dirtied where he was only crushed, till he rests at a Sign, dies
 * or washes in water. Settings › Accessibility › Gore governs it. Metres and seconds. Data only.
 */

export const STRUCK_WOUNDS = {
  most: 10, // on him at once: past it the oldest gives its place
  size: [0.036, 0.072] as const, // half how long a rent is, by the blow's weight; a crushing blow's mark is `broad` of that across
  broad: 1.25,
  through: 0.1, // metres outward of it that are marked with it: his coat over his breeches
  near: 0.045, // another blow within this of an old mark makes that one worse, not a second
  reach: 0.26, // a blow further from his skin than this marks nothing
  from: 0.05, // a blow of less weight marks nothing
  rents: [1, 3] as const, // side by side, by the weight: a claw's
  gap: 0.5, // between them, in rents' half lengths
  open: 0.085, // half as wide as this of their half length, at the middle
  /** The blood: how far it comes through the cloth in the end (in half lengths of the rent, light and heavy), how soon, how much further down than up, and how long till it is dry and brown. */
  soak: { far: [0.8, 1.7] as const, seconds: 5, run: 1.3, dry: 45 },
  blood: { fresh: [0.34, 0.04, 0.025] as const, dry: [0.17, 0.062, 0.04] as const },
  dirt: [0.27, 0.235, 0.18] as const, // what a crushing blow grinds into cloth
  bruise: [0.62, 0.44, 0.44] as const, // what it does to a face (never toward purple: an anomaly's)
  /** Where he is bare: his face, between his scarf and his hat, at rest (metres up, and before the middle of him; his eyes are at 1.737). */
  bare: { from: 1.63, to: 1.79, ahead: 0.035, size: 0.45, soak: 0.42, eyes: 0.046 }, // (a mark there is smaller and bleeds less, and lies this far below his eyes, never over them)
  /** Drops from an open wound: from what weight, for how long (light, heavy), the time between two as it begins and as it stops, a drop's size and that of the spot it leaves. */
  drip: { from: 0.12, seconds: [2.5, 11] as const, every: [0.16, 1.5] as const, size: [0.022, 0.04] as const, spot: [0.05, 0.13] as const },
  /** What a blow throws out of him there and then, times what it would out of a foe (data/gore.ts BURST): one that opens him, one that crushes him through his coat, and one that crushes his bare head. */
  burst: { cut: 0.75, crush: 0.25, head: 0.6 },
  /** In water over a wound the blood and the dirt go in this time; the rent stays till he has rested. */
  wash: 2.5,
} as const;
