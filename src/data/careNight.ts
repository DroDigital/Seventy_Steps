/**
 * Zadok Allen's night on the North Wharf by the clock (2026-12-29; docs/IN_YOUR_CARE.md 4.3; systems/careNight.ts): who comes, by what way, and how
 * long it is quiet in between. His words, and who the six are, stand in careFolk/zadok.ts. Seconds, metres, and places of the world as they lie
 * about the wharf (its land's edge is at x 1024, its middle at z 858, and the sea is toward +x). Data only.
 */

import type { XZ } from '../core/geom';

export const WHARF = {
  edge: 1024,
  middle: 858,
  planks: 1024.5, // from here on the sea is on both sides...
  half: 1.7, // ...and so far from the middle, and out, a foot still stands well (systems/careEdge.ts)
  end: 1046.2,
  shore: { x: 1027, z: 858 }, // the shore end of the planks
  /** He lies beside the bollard's line, his feet to the sea. */
  lies: { x: 1042.8, z: 858.95, yaw: Math.PI / 2 },
  head: -0.85, // metres from his middle to his ear, along x
  /** The bollard at the head of it (world/piers.ts), which he has his arms round in his minute; he lies beyond it then, and looks back to the land. */
  bollard: { x: 1044.6, z: 859.45 },
  hangs: 0.45, // metres off it
  lamp: { x: 1045.95, z: 856.35 }, // the harbour lamp (world/piers.ts)
  over: { x: 1047.8, z: 859.2 }, // where the water is
  heels: 1.15, // metres from him to where somebody stands who has him by the feet
  pulls: [0.33, 0.95], // ...each of the two from his own side of him, radians off his line, toward the open planks: the bollard is on the other side
  beside: { x: 0.74, z: -0.8 }, // ...and to where one stands who bends over him: by his shins, his left ankle before that one's right hand (data/careMotion.ts CARE_TAKES)
  bystanders: [{ x: 1031.4, z: 857.2 }, { x: 1030.2, z: 858.9 }, { x: 1028.8, z: 857.5 }, { x: 1027.6, z: 859 }, { x: 1026.4, z: 857.4 }] as readonly XZ[], // where the others wait with their hats on
  /** From the town to the planks: where they are first, out of anybody's sight, and the points of their way. */
  town: [{ x: 1000, z: 850 }, { x: 1000, z: 866 }, { x: 998, z: 858 }, { x: 990, z: 868 }, { x: 990, z: 848 }] as readonly XZ[],
  way: [{ x: 1008, z: 858 }, { x: 1019, z: 858 }] as readonly XZ[],
  /** ...and back on to them for one who has been knocked off: along the sand to where the wharf meets the land. */
  round: [{ x: 1021.4, z: 6 }, { x: 1021.4, z: 0 }] as readonly XZ[], // (z: off the middle, on the side he fell to)
  below: 0.7, // metres under the planks from which on he is not on them
  /** ...and up out of the water: where the third is seen first, where he comes to the planks, and where he stands on them. */
  swims: [{ x: 1059, z: 862 }, { x: 1047.5, z: 857.4 }, { x: 1045.4, z: 857.4 }] as readonly [XZ, XZ, XZ],
} as const;

export const CARE_NIGHT = {
  comes: 5, // metres at which he speaks to whoever comes to him
  lies: 5, // seconds from his lying down until he is asleep
  water: 12, // seconds in which there is only the water
  civil: 1.35, // m/s: the civil man
  walksIn: 5, // seconds past that in which there was no moment to find him standing there: then he is seen to come
  hatOn: 2.4, // seconds in which he puts his hat on
  cleared: 13, // metres he has to be off before the one in the apron sets out from the town
  breath: 6, // seconds after the one in the apron
  quiet: 10, // seconds in which one thinks that it is over
  quietSaid: 3.5, // ...and the second of it in which it is said that there is nobody on the planks
  tide: 6, // seconds in which the tide turns
  lampAt: 4, // seconds after the third has come up, at the latest, when the lamp goes out
  lampOut: 1.1, // seconds it takes
  breathes: 4.65, // seconds a breath of his takes, asleep (render/careActs/zadok.ts breathes at the same pace)
  awake: 7, // seconds he sits up, woken
  freed: 3.2, // seconds he lies there holding on, after they have let go
  helped: 6, // ...and in his place again, after he was helped back
  rises: 2.8, // seconds he needs to get up from where they had let go of him
  back: 0.9, // m/s, on his way back to it
  swimmer: 9, // seconds after the two by the planks have set out
  swims: 1.5, // m/s in the water
  low: 1.35, // metres his feet are under the water's face as he swims
  climbs: 1.7, // seconds it takes to come up over the end
  steel: 1.1, // metres from his ear within which a blade that is swung wakes him
  hauled: 0.7, // m/s
  heels: 2.5, // seconds at the most until they have him by the heels
  slides: 1.6, // seconds in which he is gone over the edge
  sea: 11.5, // seconds in which one looks at the sea...
  seaward: [-0.5, -0.25, 0, 0.25, 0.5].flatMap((off) => [off, Math.PI + off]), // ...off either side of the planks (yaw): where neither the sleeper nor the man at the shore end is in the picture
  seaLens: 2.2, // metres the lens stands behind him by then (render/careSea.ts)
  seaTurn: 1.5, // rad/s: he turns to it
  meekHp: 2, // the two from the fire station: one blow is enough
} as const;
