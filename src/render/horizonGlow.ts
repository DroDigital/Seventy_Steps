/**
 * The far horizon's life (round 80; render/far/farLights.ts draws it, data/horizonLife.ts holds its numbers). A far town was a silhouette with a few
 * windows lit, the same at every hour, and the sky above it as empty as anywhere: now the lit windows of a town glow over its roofs, the glow
 * strongest in the gloaming and faint by the waning hour as the windows go out, deeper where the sky is closed in. And a lamp that turns stands
 * on Devil Reef, on Kingsport Head and at the North Point: its pilot light seen always, a flash as the beam comes round to the eye, and the shaft of it standing
 * out to one side as it passes. Pure.
 */

import { BEAM, DOME, LAMPS, type LampDef } from '../data/horizonLife';
import { windowShare } from '../systems/clock';
import type { Weather } from '../systems/weather';

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The lamps that stand on a far body of a region. */
export const lampsOn = (region: string, body: string): readonly LampDef[] => LAMPS.filter((l) => l.region === region && l.body === body);

/** How much of the glow the hour leaves: all of it while the windows are lit, `DOME.night` of it by the last hour. */
export const nightGlow = (phase: number): number => DOME.night + (1 - DOME.night) * windowShare(phase);

/** How much a closed sky (`rain`, `storm`, `gale`) lies over the world, 0..1: the glow lies on the cloud. */
export function overcastOf(w: Pick<Weather, 'kind' | 'amount'> | undefined): number {
  return w && (w.kind === 'rain' || w.kind === 'storm' || w.kind === 'gale') ? Math.min(1, Math.max(0, w.amount)) : 0;
}

/**
 * The strength of a town's glow, 0 and up (about 0.6 at the most): by how strong its lights are (`dome`) and how many are still
 * lit at `phase` of the night, how far it is (`dist`, metres: the air takes some, and a town close by is seen as itself), the sky's `overcast`,
 * and a slow swell of the many lamps (`time`, `seed`).
 */
export function domeStrength(dome: number, seed: number, dist: number, phase: number, overcast = 0, time = 0): number {
  const near = smooth(DOME.near[0], DOME.near[1], dist);
  const air = 1 / (1 + dist / DOME.half);
  const breath = 1 + DOME.breath.amount * Math.sin(time * DOME.breath.speed * 2 * Math.PI + seed * 1.7);
  return DOME.strength * dome * nightGlow(phase) * near * air * (1 + DOME.overcast * Math.min(1, Math.max(0, overcast))) * breath;
}

export interface Beam {
  flash: number; // 0..1: the beam is coming round to the eye
  sweep: number; // -1..1: which side its shaft stands out to, and how far (a shaft turning toward or away from the eye is a short one)
  shaft: number; // 0..1: how bright the shaft is (brightest as it comes round)
}

/** Where a lamp's beam is at `time`: it turns once a `period`, at the eye when `phase` of the turn is a whole one. */
export function beamAt(lamp: Pick<LampDef, 'period' | 'phase'>, time: number): Beam {
  const turn = (time / lamp.period + lamp.phase) * 2 * Math.PI;
  const toward = Math.cos(turn);
  return { flash: Math.max(0, toward) ** BEAM.turn, sweep: Math.sin(turn), shaft: 0.3 + 0.7 * Math.max(0, toward) };
}
