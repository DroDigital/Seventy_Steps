/**
 * How far each of the five afflictions is seen to have a body (2026-12-29; data/ailLook.ts `AIL_EASE`): it comes over it, stands while it holds and leaves it
 * again, each at its own pace, and shows a little already while it is only loading, so that the rime creeping over a foe says how near it is. Reckoned
 * once a picture for all who carry any (`stepAils`), and read by whatever draws them: the creatures' rows (models/modelViews.ts), the figures
 * (render/figureAils.ts) and what falls and rises about them (render/ailFx.ts). Render only, read-only on the simulation. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { AFFLICTION_IDS, type AfflictionId } from '../data/afflictions';
import { AIL_EASE } from '../data/ailLook';
import { fullOf, type Ailment } from '../systems/afflictions';
import type { Game } from '../systems/components';
import { SKIN_AIL } from './shaders/skinRow';

export type AilShares = Record<AfflictionId, number>;

const shown = new Map<Entity, AilShares>();
let last = NaN;

/** What is to be seen of `kind` on one who carries `a`: 1 while it holds (going in its last half second), and a hint of it while its gauge, which holds `full`, fills. */
export function ailTarget(a: Ailment | undefined, kind: AfflictionId, full: number): number {
  const held = a?.held[kind];
  if (held && held.left > 0) return Math.min(1, 0.4 + held.left / 50);
  return AIL_EASE[kind].hint * Math.min(1, (a?.load[kind] ?? 0) / full);
}

/** Brings them all up to `time` (render seconds): once a picture, before anything is drawn. */
export function stepAils(g: Game, time: number): void {
  const dt = Number.isNaN(last) ? 0 : Math.min(0.1, Math.max(0, time - last));
  last = time;
  const { ail } = g.ecs.c;
  for (const id of ail.keys()) if (!shown.has(id)) shown.set(id, { bleed: 0, poison: 0, burn: 0, frost: 0, delirium: 0 });
  for (const [id, s] of shown) {
    const a = ail.get(id);
    let most = 0;
    for (const kind of AFFLICTION_IDS) {
      const to = ailTarget(a, kind, a ? fullOf(g, id, kind) : 1);
      const by = (to > s[kind] ? AIL_EASE[kind].comes : AIL_EASE[kind].goes) * dt;
      s[kind] += Math.max(-by, Math.min(by, to - s[kind]));
      most = Math.max(most, s[kind]);
    }
    if (!a && most <= 0) shown.delete(id);
  }
}

/** What of each is to be seen on `id` now: undefined for one who is whole. */
export const ailsOn = (id: Entity): Readonly<AilShares> | undefined => shown.get(id);

/** Those on whom any is to be seen. */
export const ailing = (): Iterable<Entity> => shown.keys();

/** Forgets them all (a new world, the tests). */
export function clearAils(): void {
  shown.clear();
  last = NaN;
}

/** What ailed a body goes from it as it lies, each at its own pace (a row kept of one that has fallen: models/modelFallen.ts): the fire burns out, the rime thaws. */
export function fadeAils(row: Float32Array, dt: number): void {
  AFFLICTION_IDS.forEach((kind, i) => {
    const at = SKIN_AIL * 4 + i;
    if (row[at]! > 0) row[at] = Math.max(0, row[at]! - AIL_EASE[kind].goes * dt);
  });
}

/** Written into a creature's row, for the skin to draw (shaders/ailed.ts). */
export function layAils(id: Entity, rows: Float32Array, o: number): void {
  const at = o + SKIN_AIL * 4;
  const s = shown.get(id);
  rows[at] = s?.bleed ?? 0;
  rows[at + 1] = s?.poison ?? 0;
  rows[at + 2] = s?.burn ?? 0;
  rows[at + 3] = s?.frost ?? 0;
  rows[at + 4] = s?.delirium ?? 0;
  rows[at + 5] = rows[at + 6] = rows[at + 7] = 0;
}
