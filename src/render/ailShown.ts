/**
 * How far each of the five afflictions is seen to have a body (2026-12-29; data/ailLook.ts `AIL_EASE`): it comes over it, stands while it holds and leaves it
 * again, each at its own pace. It is what the gauge is and nothing else (2027-01-02, asked): next to nothing while little is in it, swelling to the whole as it fills, and then as much as is
 * left of what holds, so that there is no step where it takes hold, a fire sinks with every roll, and a dose of Reagent lets all of it fade. Reckoned once a picture for all who carry any (`stepAils`), and read by whatever draws them: the creatures' rows (models/modelViews.ts), the figures
 * (render/figureAils.ts) and what falls and rises about them (render/ailFx.ts). Render only, read-only on the simulation. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { AFFLICTION_IDS, type AfflictionId } from '../data/afflictions';
import { AIL_EASE, AIL_SWELL } from '../data/ailLook';
import { forceOf, fullOf, type Ailment } from '../systems/afflictions';
import type { Game } from '../systems/components';
import { GORE_SETTING } from './blood';
import { SKIN_AIL } from './shaders/skinRow';

/** What of each is to be seen, and how much of each has gone since it was last asked for (`goneOf`). */
export type AilShares = Record<AfflictionId, number> & { going: Record<AfflictionId, number> };

const none = (): Record<AfflictionId, number> => ({ bleed: 0, poison: 0, burn: 0, frost: 0, delirium: 0 });

const shown = new Map<Entity, AilShares>();
let last = NaN;

const LEAST = 0.004; // less than this of it is none

/** What is to be seen of `kind` on one who carries `a`: as much as its gauge, which holds `full`, has in it, or as is left of it while it holds, whichever is more. */
export function ailTarget(a: Ailment | undefined, kind: AfflictionId, full: number): number {
  const held = a?.held[kind];
  return Math.max(held ? forceOf(kind, held) : 0, Math.min(1, (a?.load[kind] ?? 0) / full) ** AIL_SWELL);
}

/** What was seen, `dt` seconds on, of what goes after `to`. */
function nearer(was: number, to: number, kind: AfflictionId, dt: number): number {
  const now = was + (to - was) * (1 - Math.exp(-dt * (to > was ? AIL_EASE[kind].comes : AIL_EASE[kind].goes)));
  if (Math.abs(to - now) < LEAST) return to;
  return now;
}

/** Brings them all up to `time` (render seconds): once a picture, before anything is drawn. */
export function stepAils(g: Game, time: number): void {
  const dt = Number.isNaN(last) ? 0 : Math.min(0.1, Math.max(0, time - last));
  last = time;
  const { ail } = g.ecs.c;
  for (const id of ail.keys()) if (!shown.has(id)) shown.set(id, { ...none(), going: none() });
  for (const [id, s] of shown) {
    const a = ail.get(id);
    let most = 0;
    for (const kind of AFFLICTION_IDS) {
      const was = s[kind];
      s[kind] = nearer(was, ailTarget(a, kind, a ? fullOf(g, id, kind) : 1), kind, dt);
      if (s[kind] < was) s.going[kind] += was - s[kind];
      most = Math.max(most, s[kind]);
    }
    if (!a && most <= 0) shown.delete(id);
  }
}

/** What of each is to be seen on `id` now: undefined for one who is whole. */
export const ailsOn = (id: Entity): Readonly<AilShares> | undefined => shown.get(id);

/** How much of `kind` has gone from `id` since this was last asked: what smokes, steams or drips from them by it. */
export function goneOf(id: Entity, kind: AfflictionId): number {
  const s = shown.get(id);
  const gone = s?.going[kind] ?? 0;
  if (gone) s!.going[kind] = 0;
  return gone;
}

/** Those on whom any is to be seen. */
export const ailing = (): Iterable<Entity> => shown.keys();

/** Forgets them all (a new world, the tests). */
export function clearAils(): void {
  shown.clear();
  last = NaN;
}

/** What ailed a body goes from what is left of it, each at its own pace (a row kept of one that has fallen, of a limb that came off: models/modelFallen.ts, modelPieces.ts): the fire burns out, the rime thaws. */
export function fadeAils(row: Float32Array, dt: number, from = SKIN_AIL * 4): void {
  AFFLICTION_IDS.forEach((kind, i) => {
    const at = from + i;
    if (row[at]! > 0) row[at] = nearer(row[at]!, 0, kind, dt);
  });
}

/** How much of a wound's blood is to be seen on skin and cloth: none with Gore off, though the gauge fills all the same. */
export const bloodSeen = (bleed = 0): number => (GORE_SETTING.on ? bleed : 0);

/** What ails `id` now, kept for a part of it that it leaves behind (models/modelHusk.ts). */
export function ailsKept(id: Entity): Float32Array {
  const kept = new Float32Array(8);
  layAils(id, kept, -SKIN_AIL * 4);
  return kept;
}

/** Written into a creature's row, for the skin to draw (shaders/ailed.ts). */
export function layAils(id: Entity, rows: Float32Array, o: number): void {
  const at = o + SKIN_AIL * 4;
  const s = shown.get(id);
  rows[at] = bloodSeen(s?.bleed);
  rows[at + 1] = s?.poison ?? 0;
  rows[at + 2] = s?.burn ?? 0;
  rows[at + 3] = s?.frost ?? 0;
  rows[at + 4] = s?.delirium ?? 0;
  rows[at + 5] = rows[at + 6] = rows[at + 7] = 0;
}
