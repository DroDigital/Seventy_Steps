/**
 * What gathers in the air, on the water or over the sky as one of a horror's blows winds up, besides its element's own matter (2026-12-22,
 * Phase 16d: docs/CREATURE_REVIEWS.md §64 and §65, "re-stage"; and an ally's, §87). By move, in its frames; the tale's own word stands beside each. None in the demo,
 * which has none of them. `render/blowAir.ts` draws the streams, `render/eclipse.ts` the dark. Data only: no Three.js.
 */

import type { Vec3 } from './tuning';

/** Matter drawn in to the caster from round about it, turning as it comes. */
export interface BlowStream {
  frames: readonly [number, number]; // of the move: it thickens from the first and is let go at the last
  per: number; // of its things a frame of the move, at its thickest
  ring: readonly [number, number]; // metres from the middle of its body: where they come from, and how near they come
  up: readonly [number, number]; // metres over the ground
  rise: number; // metres a second they climb as they come
  turn: number; // of a turn they go round it on the way
  life: readonly [number, number]; // seconds
  size: readonly [number, number]; // metres
  grow: number; // times that, at the end
  rgb: Vec3;
  end: Vec3;
  alpha: number;
  shape: 'wisp' | 'puff';
  glow: boolean;
  light?: { strength: number; reach: number }; // a light kept up under it while they come
  left?: number; // where the move takes it away: how many are left standing where it was, and how many it comes out of
}

export const BLOW_STREAMS: Readonly<Record<string, BlowStream>> = __DEMO__
  ? {}
  : {
      // "weird lights were seen over the lake", "strange lights on the water" ("The Doom That Came to Sarnath"): they come in to him beneath it as it is drawn
      bokrug_doom: { frames: [2, 86], per: 1.7, ring: [12.5, 2.4], up: [0.12, 0.5], rise: 0, turn: 0.16, life: [1.1, 1.7], size: [0.5, 1.05], grow: 0.5, rgb: [0.62, 1, 0.74], end: [0.14, 0.5, 0.34], alpha: 0.9, shape: 'wisp', glow: true, light: { strength: 0.9, reach: 6 } },
      // "In cloud-ships the gods are wont to travel", "casting pale vapours over the slopes" ("The Other Gods"): it gathers at the hem until it is gone, and comes down out of it
      greatones_cloud: { frames: [2, 31], per: 1.8, ring: [2.3, 0.7], up: [0.05, 0.9], rise: 0.9, turn: 0.4, life: [0.5, 0.9], size: [0.7, 1.3], grow: 1.7, rgb: [0.6, 0.62, 0.7], end: [0.4, 0.42, 0.51], alpha: 0.42, shape: 'puff', glow: false, left: 20 },
      // "whose cavern-temple with its pillar of flame lies not far from the gates of the waking world" (The Dream-Quest): the pillar's fire comes in about the two priests, stands as high as they do, and they are not there; and they are, elsewhere, as it goes down (an ally's blow, not a horror's)
      nasht_step: { frames: [2, 24], per: 2.6, ring: [1.5, 0.3], up: [0.02, 0.35], rise: 2.6, turn: 0.3, life: [0.35, 0.6], size: [0.3, 0.6], grow: 0.5, rgb: [1, 0.72, 0.34], end: [0.62, 0.16, 0.05], alpha: 0.8, shape: 'wisp', glow: true, light: { strength: 0.8, reach: 6 }, left: 26 },
    };

/** The dark that comes over the moon and the sky for a blow, and holds until the last of what it called down has fallen. */
export interface BlowEclipse {
  from: number; // the frame it begins on
  in: number; // seconds it takes to be whole
  out: number; // and to pass
  moon: number; // the share it takes of the moon's disc,
  light: number; // of her light on the ground,
  ambient: number; // of the night's own,
  sky: number; // and of the sky's colours (the stars it leaves)
}

export const BLOW_ECLIPSES: Readonly<Record<string, BlowEclipse>> = __DEMO__
  ? {}
  : {
      // "upon the moon hath sunk an eclipse foretold in no books of men or of earth's gods" ("The Other Gods")
      greatones_stars: { from: 3, in: 0.6, out: 1.5, moon: 0.94, light: 0.7, ambient: 0.32, sky: 0.52 },
    };
