/** What several of the secrets' scenes set alike: standing stones, candles, the litter of what was eaten, a fence, a tree that has died. Pure: no Three.js. */

import type { Glow } from '../../data/arenaSets';
import type { Vec3 } from '../../data/tuning';
import type { SceneKit, SceneOpt } from '../sceneKit';

export { arch, column, hall, onMound, paving, row } from '../monuments/common';

const MENHIRS = ['nt_menhir_a', 'nt_menhir_c', 'nt_menhir_d', 'nt_menhir_b'] as const;
const DEAD = ['gt_dead_3', 'gt_dead_4', 'gt_dead_5', 'gt_dead_6', 'gt_dead_8', 'gt_dead_9'] as const;

/** A standing stone, its broad side toward `face`: the `i`th of a circle, no two next to each other alike. */
export const menhir = (k: SceneKit, a: number, c: number, i: number, o: SceneOpt = {}): void => {
  const id = MENHIRS[i % MENHIRS.length]!;
  k.put(id, a, c, { round: true, s: 0.8 + ((i * 7) % 5) * 0.06, ...o });
};

/** A tree long dead. */
export const deadTree = (k: SceneKit, a: number, c: number, i: number, o: SceneOpt = {}): void => void k.put(DEAD[i % DEAD.length]!, a, c, { round: true, keep: 0.6, face: i * 77, ...o });

/** Clusters of candles about a point, lit: the first of every three of them lights what is by it, the rest are seen to burn. `black`: of black wax. */
export function candles(k: SceneKit, a: number, c: number, r: number, n: number, o: { arc?: readonly [number, number]; hue?: SceneOpt['hue']; y?: number; black?: boolean } = {}): void {
  k.ring(n, r, (x, z, deg, i) => k.put('sc_candles', x, z, { v: (i % 3 === 0 ? 0 : 2) + (o.black ? 1 : 0), s: 0.95 + (i % 3) * 0.15, face: deg * 3, ...(o.hue && { hue: o.hue }), ...(o.y !== undefined && { y: o.y }) }), { at: [a, c], ...(o.arc && { arc: o.arc }) });
}

/** What was gnawed and let fall: loose bones and drifts of them, by chance. */
export function gnawed(k: SceneKit, n: number, near: number, far: number, tint?: Vec3): void {
  const o = tint ? { tint, keep: 0.6 } : {};
  k.strew(n, near, far, (a, c, i) => k.put(i % 4 === 0 ? 'sc_bone_drift' : i % 4 === 1 ? 'bn_leg' : i % 4 === 2 ? 'bn_ribcage' : 'bn_spine', a, c, { ...o, face: k.rng() * 360, walk: true }));
}

/** Loose stones, as many as `n`, half sunk. */
export function scree(k: SceneKit, n: number, near: number, far: number, o: SceneOpt = {}): void {
  k.strew(n, near, far, (a, c, i) => k.put(['st_rock_1', 'st_rock_3', 'nt_stone_flat', 'st_rock_5'][i % 4]!, a, c, { face: k.rng() * 360, s: 0.5 + k.rng() * 0.5, y: -0.18, round: true, ...o }), { gap: 0.8, apart: 1.8 });
}

/** Coloured light on a thing and the motes that go up from it. */
export const HUES: Readonly<Record<Glow, Vec3>> = { magenta: [1, 0.32, 0.72], purple: [0.72, 0.42, 1], green: [0.42, 1, 0.5] };
