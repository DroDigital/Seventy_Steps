/**
 * How far each of the five afflictions is seen to have a body (2026-12-29; data/ailLook.ts `AIL_EASE`): it comes over it, stands while it holds and leaves it
 * again, each at its own pace. It is what the gauge is and nothing else (2027-01-02, asked): next to nothing while little is in it, swelling to the whole as it fills, and then as much as is
 * left of what holds, so that there is no step where it takes hold, a fire sinks with every roll, and a dose of Reagent lets all of it fade. Reckoned once a picture for all who carry any (`stepAils`), and read by whatever draws them: the creatures' rows (models/modelViews.ts), the figures
 * (render/figureAils.ts) and what falls and rises about them (render/ailFx.ts). Render only, read-only on the simulation. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { AFFLICTION_IDS, AILING, type AfflictionId } from '../data/afflictions';
import { AIL_BODY, AIL_EASE, AIL_SWELL } from '../data/ailLook';
import { forceOf, fullOf, type Ailment } from '../systems/afflictions';
import type { Game } from '../systems/components';
import { inRain, inWater } from '../systems/wet';
import { GORE_SETTING } from './blood';
import { SKIN_AIL } from './shaders/skinRow';

/** What a body in the hold of one does by it, from picture to picture (render/ails/). */
export interface AilBody {
  lag: [x: number, z: number]; // which way what hangs or burns on it is left behind, and how far, of its own length
  leap: number; // how much farther its fire leaps than it burns: as it catches
  beat: number; // the beat of its heart: 1 as it strikes, and dying away
  swell: number; // how full its boils are, from one hurt of the poison to the next
  cold: [x: number, z: number]; // which way the cold came from
  twitch: number; // how far a twitch has it, -1..1
}

/** What of each is to be seen, how much of each has gone since it was last asked for (`goneOf`), and what the body does by them. */
export type AilShares = Record<AfflictionId, number> & {
  going: Record<AfflictionId, number>;
  body: AilBody;
  dead: [charred: number, frozen: number]; // how much of the fire or the frost it died in stays on what is left of it
};

const none = (): Record<AfflictionId, number> => ({ bleed: 0, poison: 0, burn: 0, frost: 0, delirium: 0 });
const atRest = (): AilBody => ({ lag: [0, 0], leap: 0, beat: 0, swell: 0, cold: [0, 0], twitch: 0 });
/** What is remembered of each from one picture to the next. */
interface Since {
  x: number; z: number; // where it stood
  caught: number; // seconds since fire took hold of it
  burning: boolean;
  heart: number; // the beats of its heart since it began to bleed
  next: number; // seconds to its next twitch...
  from: number; // ...and how long the one that has it has lasted
  way: number; // and to which side
}
const sinces = new Map<Entity, Since>();

const shown = new Map<Entity, AilShares>();
let last = NaN;

/** What a body keeps of what it died in, in the order of `AilShares.dead`: it is charred for good, and lies frozen through. */
const STAYS: readonly AfflictionId[] = ['burn', 'frost'];

const LEAST = 0.004; // less than this of it is none
const share = (n: number): number => n - Math.floor(n);

/** What is to be seen of `kind` on one who carries `a`: as much as its gauge, which holds `full`, has in it, or as is left of it while it holds, whichever is more. */
export function ailTarget(a: Ailment | undefined, kind: AfflictionId, full: number): number {
  const held = a?.held[kind];
  return Math.max(held ? forceOf(kind, held) : 0, Math.min(1, (a?.load[kind] ?? 0) / full) ** AIL_SWELL);
}

/** What was seen, `dt` seconds on, of what goes after `to`; `lies`: on one who has died, where nothing puts it out. */
function nearer(was: number, to: number, kind: AfflictionId, dt: number, lies = false): number {
  const { comes, goes, lies: slow = goes } = AIL_EASE[kind];
  const now = was + (to - was) * (1 - Math.exp(-dt * (to > was ? comes : lies ? slow : goes)));
  if (Math.abs(to - now) < LEAST) return to;
  return now;
}

/** What the body of `id` does by what it has, `dt` seconds on. */
function moves(g: Game, id: Entity, s: AilShares, a: Ailment | undefined, dt: number): void {
  const t = g.ecs.c.transform.get(id);
  const b = s.body;
  let was = sinces.get(id);
  if (!was) {
    sinces.set(id, (was = { x: t?.pos.x ?? 0, z: t?.pos.z ?? 0, caught: 9, burning: false, heart: 0, next: share(id * 0.618) + 0.4, from: 9, way: 1 }));
    const by = a?.held.frost?.by ?? (id === g.player.id ? undefined : g.player.id);
    const from = by === undefined ? undefined : g.ecs.c.transform.get(by)?.pos;
    const [x, z] = from && t ? [from.x - t.pos.x, from.z - t.pos.z] : [Math.sin(id * 2.4 + 0.9), Math.cos(id * 2.4 + 0.9)];
    const far = Math.hypot(x, z) || 1;
    b.cold = [x / far, z / far];
  }
  if (dt <= 0) return;
  const { trails, leap, heart, twitch } = AIL_BODY;
  if (t) { // (the bodies of the sixtieth of a second they are in: a picture between two of them shows none of it)
    const [vx, vz] = [(t.pos.x - was.x) / dt, (t.pos.z - was.z) / dt];
    const fast = Math.hypot(vx, vz);
    const k = fast > trails.jump ? 0 : Math.min(trails.most, fast * trails.per) / Math.max(fast, 1e-4); // (one set down elsewhere has not run there)
    const ease = 1 - Math.exp(-dt * trails.ease);
    b.lag[0] += (-vx * k - b.lag[0]) * ease;
    b.lag[1] += (-vz * k - b.lag[1]) * ease;
    [was.x, was.z] = [t.pos.x, t.pos.z];
  }
  const burning = (a?.held.burn?.left ?? 0) > 0;
  was.caught = burning && !was.burning ? 0 : was.caught + dt;
  was.burning = burning;
  b.leap = leap.most * Math.min(1, was.caught / leap.comes) * Math.exp(-Math.max(0, was.caught - leap.comes) / leap.goes);
  was.heart = s.bleed > 0 ? (was.heart + dt * (heart.slow + (heart.fast - heart.slow) * s.bleed)) % 1000 : 0;
  b.beat = s.bleed > 0 ? Math.exp(-share(was.heart) * heart.dies) : 0;
  const h = a?.held.poison;
  b.swell = h ? 1 - h.beat / AILING.beat : Math.max(0, b.swell - dt * 2);
  was.from += dt;
  was.next -= dt * s.delirium;
  if (was.next <= 0 && s.delirium > 0) {
    was.from = 0;
    was.way = share(g.frame * 0.377 + id * 0.618) < 0.5 ? -1 : 1;
    was.next = twitch.every[0] + (twitch.every[1] - twitch.every[0]) * share(g.frame * 0.618 + id * 0.377);
  }
  b.twitch = was.from < twitch.lasts ? was.way * s.delirium * Math.sin((Math.PI * was.from) / twitch.lasts) : 0;
}

/** Brings them all up to `time` (render seconds): once a picture, before anything is drawn. */
export function stepAils(g: Game, time: number): void {
  const dt = Number.isNaN(last) ? 0 : Math.min(0.1, Math.max(0, time - last));
  last = time;
  const { ail, actor } = g.ecs.c;
  for (const id of ail.keys()) if (!shown.has(id)) shown.set(id, { ...none(), going: none(), body: atRest(), dead: [0, 0] });
  for (const [id, s] of shown) {
    const a = ail.get(id);
    const dies = actor.get(id)?.move === 'death';
    const lies = dies && !inRain(g, id) && !inWater(g, id);
    let most = 0;
    for (const kind of AFFLICTION_IDS) {
      const was = s[kind];
      s[kind] = nearer(was, ailTarget(a, kind, a ? fullOf(g, id, kind) : 1), kind, dt, lies);
      if (s[kind] < was) s.going[kind] += was - s[kind];
      const stays = STAYS.indexOf(kind);
      if (stays >= 0) s.dead[stays] = dies ? Math.max(s.dead[stays]!, was) : 0;
      most = Math.max(most, s[kind]);
    }
    if (!a && most <= 0 && !(dies && s.dead[0] + s.dead[1] > 0)) {
      shown.delete(id);
      sinces.delete(id);
    } else moves(g, id, s, a, dt);
  }
}

/** What of each is to be seen on `id` now: undefined for one who is whole. */
export const ailsOn = (id: Entity): Readonly<AilShares> | undefined => shown.get(id);

/** The beats of the heart of `id` since it began to bleed, if it bleeds: what is seen of it on the body, on the lens and in the gauge is one heart's. */
export const heartOf = (id: Entity): number | undefined => ((shown.get(id)?.bleed ?? 0) > 0 ? sinces.get(id)?.heart : undefined);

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
  sinces.clear();
  last = NaN;
}

/** What ailed a body goes from what is left of it, each at its own pace, and what it died in leaves it charred or frozen through (a row kept of one that has fallen, of a limb that came off: models/modelFallen.ts, modelPieces.ts): the fire burns out, the rime thaws. */
export function fadeAils(row: Float32Array, dt: number, from = SKIN_AIL * 4): void {
  AFFLICTION_IDS.forEach((kind, i) => {
    const at = from + i;
    if (row[at]! <= 0) return;
    const was = row[at]!;
    row[at] = nearer(was, 0, kind, dt, true);
    const stays = STAYS.indexOf(kind);
    if (stays >= 0) row[from + DEAD + stays] = Math.max(row[from + DEAD + stays]!, was);
  });
}

/** How much of a wound's blood is to be seen on skin and cloth: none with Gore off, though the gauge fills all the same. */
export const bloodSeen = (bleed = 0): number => (GORE_SETTING.on ? bleed : 0);

/** How many numbers a row has of what ails it, and from which of them on it says what it died in. */
export const AIL_FLOATS = 16;
const DEAD = 5;

/** What ails `id` now, kept for a part of it that it leaves behind (models/modelHusk.ts). */
export function ailsKept(id: Entity): Float32Array {
  const kept = new Float32Array(AIL_FLOATS);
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
  rows[at + DEAD] = s?.dead[0] ?? 0;
  rows[at + DEAD + 1] = s?.dead[1] ?? 0;
  const b = s?.body;
  rows[at + 7] = b?.swell ?? 0;
  rows[at + 8] = b?.lag[0] ?? 0;
  rows[at + 9] = b?.lag[1] ?? 0;
  rows[at + 10] = b?.leap ?? 0;
  rows[at + 11] = b?.beat ?? 0;
  rows[at + 12] = b?.cold[0] ?? 0;
  rows[at + 13] = b?.cold[1] ?? 0;
  rows[at + 14] = b?.twitch ?? 0;
  rows[at + 15] = 0;
}
