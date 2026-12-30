/**
 * How the world comes apart between two places, and together again (2026-12-28; docs/VEIL.md), in numbers. A journey has its way: what it closes
 * on, what becomes of the picture's pixels once they have let go, and how long it takes. render/shaders/passage.ts draws by them.
 */

import { LOOKS } from './looks';

/** Across the land, through a gate, into death, down into the dream; and over an edge or into the sea, which is a death too, but one that is fallen into (2026-12-30). */
export type WayId = 'travel' | 'gate' | 'death' | 'dream' | 'fall';

export interface PassageLook {
  /** What draws what has let go: 0 the eye behind the sky, by threads; 1 the gate's mouth; 2 nothing: it sinks as snow does; 3 nothing: we sink, and it goes by us. */
  readonly pull: 0 | 1 | 2 | 3;
  /** Metres from the heart at which half of the way is gone. */
  readonly near: number;
  /** Of the way (0..1): how long the sky takes to open; when the horizon begins to go. */
  readonly sky: number;
  readonly land: number;
  /** How far the dark runs ahead in tendrils (of the way), and how much longer a light holds on. */
  readonly ink: number;
  readonly lights: number;
  /** Seconds a pixel is on its way, at the most; and in how many it would be wholly where it is drawn to. */
  readonly life: number;
  readonly flight: number;
  /** How far the threads are wound about where they go (radians), and how many there are. */
  readonly twist: number;
  readonly threads: number;
  /** Seconds before a pixel lets go in which it takes fire. */
  readonly heat: number;
}

/** The world comes apart. */
export const CLOSES: Record<WayId, PassageLook> = {
  travel: { pull: 0, near: 4, sky: 0.36, land: 0.13, ink: 0.13, lights: 0.2, life: 0.5, flight: 0.62, twist: 1.5, threads: 110, heat: 0.24 },
  gate: { pull: 1, near: 3.2, sky: 0.3, land: 0.1, ink: 0.12, lights: 0.16, life: 0.5, flight: 0.6, twist: 2.6, threads: 90, heat: 0.24 },
  death: { pull: 2, near: 5, sky: 0.42, land: 0.1, ink: 0.16, lights: 0.24, life: 0.95, flight: 1.2, twist: 0, threads: 0, heat: 0.36 },
  dream: { pull: 3, near: 3.4, sky: 0.9, land: 0.05, ink: 0.16, lights: 0.18, life: 0.7, flight: 0.9, twist: 0, threads: 0, heat: 0.26 },
  fall: { pull: 3, near: 3, sky: 0.4, land: 0.02, ink: 0.2, lights: 0.16, life: 0.55, flight: 0.7, twist: 0, threads: 0, heat: 0.22 },
};

/** And together, about the lantern. */
export const OPENS: PassageLook = { pull: 0, near: 4.6, sky: 0.34, land: 0.16, ink: 0.13, lights: -0.3, life: 0.34, flight: 0.34, twist: 0.9, threads: 110, heat: 0.34 };
/**
 * ...but for the land beyond a gate, which is seen by then, and has been since before the step in (2026-12-30; asked of the walk up to one: "the portals should still have the cool lookthrough effect and your
 * bright starburst covers the cool effect"): that sets where it is seen, out over the ground from whoever has come, and what lets go at its edge is a fleck there and flies across nothing.
 */
export const OPENS_BEYOND: PassageLook = { ...OPENS, life: 0.1, heat: 0.3 };

/** The light that a journey through a gate into `region` lies in (0..1 a channel): that realm's lamps, with something of its first accent, and dark in no colour. */
export const gateLight = (region = ''): readonly [number, number, number] => {
  const { grade, accents } = LOOKS[region] ?? LOOKS.hub;
  const at = (k: 0 | 1 | 2): number => Math.min(1, grade[3][k] * 0.7 + accents[0][k] * 0.3 + 0.08);
  return [at(0), at(1), at(2)];
};

/** Under a roof nothing is far off, and there is no sky to open first: the way is laid out over what there is. */
export const underRoof = (look: PassageLook): PassageLook => ({ ...look, near: look.near * 0.4, land: 0.02, ink: look.ink * 0.8 });

/** Seconds the world takes to come apart, but for the last pixels' flight; a gate's is as long as the walk into it, and a fall's as what is left of it (ui/journeys.ts). 'title': out of the world altogether, into the title's water. */
export const CLOSES_IN: Record<WayId | 'title', number> = { travel: 0.9, gate: 0.7, death: 1.2, dream: 1.5, fall: 0.6, title: 1 };
/** Seconds the world takes to come together about the lantern. */
export const OPENS_IN = 1.1;
/** Seconds after the deep's end has begun (render/deep/between.ts: its lights turn back, or we go through the gate) that the world begins to come over it. */
export const OPENS_AFTER: Record<WayId | 'title', number> = { travel: 0.18, title: 0.2, death: 0.2, dream: 0.32, fall: 0.2, gate: 0.56 };
/** Seconds before nothing of the world stands that the first of the seventy lights sets out behind what is left of it. */
export const LIGHTS_BEFORE = 0.24;
/**
 * Seconds in which there is only the water, and the lantern going down through it, once nothing of the world stands: a death on the ground has UNMADE over the world as that goes, but who falls is gone before
 * it is said, so it stands over the water, and neither the sign nor a name comes before it has had its time (ui/journeys.ts `UNMADE_MS`) and is going.
 */
export const LULL: Record<WayId | 'title', number> = { travel: 0, gate: 0, death: 0, dream: 0, title: 0, fall: 3.1 };
/** Seconds after it (and after that lull) that the place's name begins to come: once the lantern's flame, on its way to the sign's root, is past where that stands, and a gate has gone on before us and is no longer in its light. */
export const NAME_AFTER: Record<WayId, number> = { travel: 0.08, gate: 0.5, death: 0.42, dream: 0.1, fall: 0.3 };
/** The part of the last pixels' flight that is still seen once nothing of the world stands: the jump is made after it, for that may hold the page. */
export const LAST_FLIGHT = 0.6;
/** A journey that comes to nothing (a fight takes hold on the way into a gate) goes back the way it came, so many times as fast, from wherever it is by then. */
export const TURNS_BACK = 1.7;
