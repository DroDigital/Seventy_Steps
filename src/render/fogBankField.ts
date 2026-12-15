/**
 * 2026-12-15: the mist's formations on the CPU (shaders/fogBanks.ts, line for line, without the nearest metres' fade
 * or what bodies part): how deep in a bank, or in the ceiling, a point stands. volumetricFog.ts reads it at the
 * investigator for MIST.bank (eyes shine out of a bank as out of the low mist: creatureGlow.ts), and the tests read
 * the share of the land under banks. Pure but for the noise lattice it shares with the shader (mistNoise.ts).
 */

import { MIST_SIZE, mistValues } from './mistNoise';
import { FORMATION } from '../data/fogBanks';

/** What the shader is given: uBank, uDeck, uBankDrift, the low mist's ground (uFog.z), its drift (uFogDrift.xy, which the billows ride) and its clock (uFogDrift.z). */
export interface BankField {
  bank: readonly [density: number, top: number, level: number, inverseSpan: number];
  deck: readonly [density: number, base: number, depth: number, level: number];
  drift: readonly [x: number, z: number, time: number];
  ground: number;
  clock: number;
  rolls?: readonly [x: number, z: number]; // how far the billows have travelled: the low mist's drift times FORMATION.drift, the banks' own share of the wind (none: at rest)
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const wrap = (i: number): number => ((i % MIST_SIZE) + MIST_SIZE) % MIST_SIZE;

/** The shader's fogNoise: the lattice read through hardware's trilinear filter at a smoothed coordinate. */
export function mistNoiseAt(x: number, y: number, z: number): number {
  const v = mistValues();
  const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  const [sx, sy, sz] = [x - fx, y - fy, z - fz].map((f) => f * f * (3 - 2 * f));
  let sum = 0;
  for (let k = 0; k < 8; k++) {
    const [ox, oy, oz] = [k & 1, (k >> 1) & 1, (k >> 2) & 1];
    const w = (ox ? sx : 1 - sx) * (oy ? sy : 1 - sy) * (oz ? sz : 1 - sz);
    sum += w * v[wrap(fx + ox) + MIST_SIZE * (wrap(fy + oy) + MIST_SIZE * wrap(fz + oz))];
  }
  return sum / 255;
}

/** The banks' noise level for a share of the land under them (BankDef.cover): what the shader's uBank.z is. */
export const coverLevel = (cover: number): number => 0.72 - 0.4 * Math.min(1, Math.max(0, cover));

/** The formations' density at (x, y, z): the banks' and the ceiling's together. */
export function formationAt(f: BankField, x: number, y: number, z: number): number {
  const [bd, btop, blevel, inv] = f.bank;
  const [dd, dbase, ddepth, dlevel] = f.deck;
  if (bd <= 0 && dd <= 0) return 0;
  const up = Math.max(y - f.ground, 0);
  const [wx, wz] = [x - f.drift[0], z - f.drift[1]];
  const [s0, s1] = [wx * inv, wz * inv];
  const time = f.drift[2];
  const warp0 = mistNoiseAt(s0 * 0.5, s1 * 0.5, time) - 0.5;
  const warp1 = mistNoiseAt(s1 * 0.5 + 5.3, s0 * 0.5 + 5.3, time + 3.7) - 0.5;
  const [w0, w1] = [s0 + warp0 * 1.7, s1 + warp1 * 1.7];
  const [rx, rz] = [x - (f.rolls?.[0] ?? 0), z - (f.rolls?.[1] ?? 0)];
  const billow = mistNoiseAt(rx * 0.09 + warp0 * 2, up * 0.11 - f.clock * FORMATION.rise, rz * 0.09 + warp1 * 2);
  let d = 0;
  if (bd > 0) {
    const cover = mistNoiseAt(w0, w1, time * 1.5 + 11);
    const mask = smooth(blevel - 0.06, blevel + 0.12, cover);
    if (mask > 0) {
      const top = btop * (0.3 + 0.7 * smooth(blevel, blevel + 0.28, cover));
      const edge = up + (billow - 0.5) * top * 0.7;
      d += bd * mask * (1 - smooth(top * 0.55, top, edge)) * (0.3 + 1.4 * smooth(0.22, 0.82, billow));
    }
  }
  if (dd > 0) {
    const h = y - dbase + (billow - 0.5) * ddepth * 0.8;
    const band = smooth(0, ddepth * 0.3, h) * (1 - smooth(ddepth * 0.55, ddepth, h));
    if (band > 0) d += dd * band * smooth(dlevel - 0.05, dlevel + 0.1, mistNoiseAt(w0 * 1.6 + 23, w1 * 1.6 + 23, time * 2 + 7));
  }
  return d;
}
