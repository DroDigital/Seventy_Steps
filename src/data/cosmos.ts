/**
 * What hangs in the sky of each dimension of the Outer Dark (round 73; render/shaders/skyCosmos.ts, eased in as the investigator crosses a gate: render/sky.ts). The Outer
 * Gods are gone out of the earth and the dream, each into a dimension of its own, and each dimension's sky is its god's: a gold moon over a sea of cloud and an aurora the
 * colour of the Other Gods' light, a wood whose limbs close over the stars with eyes in them, a hung roof of glass and quartz where time has stopped, a pipe's black mouth
 * and the ringing strings wound out of it, a cluster of iridescent globes, and over the court at the centre a black hole with a ring of white fire. The numbers are strengths
 * (0 is none); the sky's older numbers (the moon, the stars, the cloud) are in `SKY.regions`, and what every sky has a form by (the cloud's kinds, the moon's face, the aurora's colours) in data/skies.ts. Data only.
 */

import type { Vec3 } from './tuning';

export interface Cosmos {
  nebula: number; // gas, in two colours behind the stars
  nebA: Vec3;
  nebB: Vec3;
  canopy: number; // black limbs closing over the sky, and eyes in them
  lattice: number; // a roof of glass panes and the long spires of quartz that hang from it
  staff: number; // a pipe's black mouth, and ribbons of ringing strings wound out of it with notes on them
  orbs: number; // iridescent globes
  hole: number; // the great black centre and its ring of fire
  still: number; // how stopped time is: 1 freezes the sky's clock (the stars do not twinkle, the cloud does not drift)
}

const NONE: Cosmos = { nebula: 0, nebA: [0, 0, 0], nebB: [0, 0, 0], canopy: 0, lattice: 0, staff: 0, orbs: 0, hole: 0, still: 0 };

const COSMOS: Readonly<Record<string, Partial<Cosmos>>> = {
  beyond: { nebula: 0.24, nebA: [0.16, 0.18, 0.46], nebB: [0.28, 0.32, 0.56] },
  cloud_summit: { nebula: 0.4, nebA: [0.5, 0.38, 0.2], nebB: [0.2, 0.3, 0.4] },
  black_wood: { nebula: 0.5, nebA: [0.4, 0.07, 0.07], nebB: [0.24, 0.07, 0.05], canopy: 1 },
  pale_lattice: { nebula: 0.35, nebA: [0.55, 0.5, 0.68], nebB: [0.7, 0.7, 0.8], lattice: 1, still: 0.97 },
  piping_dark: { nebula: 0.45, nebA: [0.3, 0.38, 0.12], nebB: [0.16, 0.2, 0.1], staff: 1 },
  spheres: { nebula: 0.42, nebA: [0.1, 0.36, 0.42], nebB: [0.44, 0.46, 0.58], orbs: 1 },
  court_centre: { nebula: 0.6, nebA: [0.6, 0.12, 0.15], nebB: [0.16, 0.18, 0.38], hole: 1 },
};

/** The cosmic strengths of a region's sky (none where the sky is the earth's or the dream's). */
export const cosmosOf = (region: string | null): Cosmos => ({ ...NONE, ...(region ? COSMOS[region] : undefined) });
