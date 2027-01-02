/**
 * A foe struck only where its body is (the author's order of 2026-12-07): a creature whose model has a baked hurt shape
 * (data/hurt, written by tools/creatures/hurt_bake.mjs) is met by a blade, a bolt, a bullet or a mark on the ground only where
 * one of its parts' capsules stands in the pose its move's clip gives it at the actor's frame. The picture's own rules choose the
 * clip and the frame (render/models/modelPlayer.ts): a move's clip is the move's name, or the one its maker says it borrows; a
 * blow's clip runs through its strike markers; a reaction with no clip plays the stagger. Out of a move the body is its standing,
 * walking or running shape (each where it mostly is through its loop: the simulation knows how fast a body goes, never where in its stride it
 * is), and a colossus stooped is its stoop's. What the picture alone adds (a flinch, a swinging chain, the blend between two
 * clips, a horror's speech) is not followed. Every part takes the same blow. A body with no shape, or one that keeps its capsule
 * (data/hurt/policy.ts), answers null and is struck as before. Movement, the lock and the camera never read this, but for a colossus with a model (stance.ts): its legs push, and one striking at it turns to its nearest part.
 * Pure: no Three.js; the same in the browser and in a test, whether the sprite or the model is drawn.
 */

import type { Entity } from '../core/ecs';
import { segSegDist2, type V3 } from '../core/geom';
import { HURT_DATA } from '../data/hurt';
import { LOW_LYING } from '../data/hurt/policy';
import { staged } from '../data/modelStages';
import { capsulesAt, hurtFrame, readShape, type HurtClip, type HurtShape } from '../data/hurt/shape';
import { SIM } from '../data/tuning';
import { moveDef } from './actions';
import { hoverOf, type Body, type Game } from './components';
import { drawnPose } from './drawnPose';
import { actBegins } from './fightPhase';
import { stooped } from './hurt';
import { standsAt, turnApart } from './placed';
import { roomOf } from './squeeze';
import { pressCaps } from './squeezeLimbs';

const shapes = new Map<string, HurtShape | null>();

/** The baked shape of a model, by its file's name, whatever a blade finds of it; null for none. */
function bakedShape(asset: string | undefined): HurtShape | null {
  if (!asset) return null;
  let s = shapes.get(asset);
  if (s === undefined) {
    const d = HURT_DATA[asset];
    shapes.set(asset, (s = d?.caps.length ? readShape(d) : null));
  }
  return s;
}

/** The baked shape of a model that a blade finds; null for none, or for one that keeps its capsule. */
export const hurtShape = (asset: string | undefined): HurtShape | null => (asset && HURT_DATA[asset]?.keep ? null : bakedShape(asset));

/** The shape a body is struck by; null for one struck as before (a colossus with a model too: stance.ts lets the investigator in among its legs). */
export function shapeOf(body: Body | undefined): HurtShape | null {
  return hurtShape(body?.hurt);
}

/** The shape a body holds the investigator off with (solidPose.ts): the one it is struck by, and that of the Unnamable too, which is struck as its capsule but met where it is drawn. */
export const solidShapeOf = (body: Body | undefined): HurtShape | null => bakedShape(body?.hurt);

const REACTIONS = new Set(['stagger', 'guardBreak', 'parried', 'burst']); // (`burst`: Cthulhu, run down by the Alert: systems/signatures/cthulhu.ts)
const inBlow = (move: string | null | undefined): boolean => !!move && move !== 'death' && move !== 'evade' && !REACTIONS.has(move);

/** Which clip of its shape a body is in now, and at which of the clip's frames. */
export function hurtPose(g: Game, e: Entity, s: HurtShape): { clip: HurtClip; name: string; frame: number } {
  const c = g.ecs.c;
  const a = c.actor.get(e);
  const def = a ? moveDef(a) : undefined;
  const fight = c.fight.get(e);
  const swap = (fight && s.swaps?.[fight.phase]) ?? s.swap;
  const acting = fight && fight.phase > 0 && swap !== undefined && fight.phasedAt !== undefined && fight.frames - actBegins(fight) < swap; // (2026-12-13) its `phase` act still under way: struck as the picture has it, in the phase before, till the act's `swap`
  const stage = fight ? fight.phase - (acting ? 1 : 0) : 0; // (2026-12-12) its fight's phase: a model with clips for a later one is struck as they pose it (data/modelStages.ts)
  const find = (name: string): HurtClip | undefined => staged((n) => s.clips.get(n), name, stage);
  const at = (name: string, frame = 0): { clip: HurtClip; name: string; frame: number } | undefined => {
    const clip = find(name);
    return clip && { clip, name, frame };
  };
  const standing = (): { clip: HurtClip; name: string; frame: number } => {
    const tr = c.transform.get(e);
    const speed = tr ? Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz : 0;
    const gait = a?.move === 'evade' || speed > s.gait[1] ? at('run') ?? at('walk') : speed > s.gait[0] ? at('walk') : undefined;
    if (hoverOf(c.brain.get(e)) > 0 && find('fly')) return at('fly')!; // (2026-12-11) a body that flies where it is (the Mi-Go on Yuggoth) is drawn in its `fly` loop, whatever its speed
    return gait ?? at('idle') ?? { clip: s.clips.values().next().value!, name: '', frame: 0 };
  };
  if (a?.move !== 'death' && find('stoop') && stooped(g, e)) return at('stoop')!;
  if (!a || a.move === null || !def || a.move === 'evade') return standing();
  const name = find(a.move) ? a.move : s.borrows[a.move] ?? (REACTIONS.has(a.move) ? 'stagger' : '');
  const clip = find(name);
  if (!clip) return standing();
  return { clip, name, frame: inBlow(a.move) ? hurtFrame(clip, a.frame, def.frames, def.hit?.window) : (a.frame / Math.max(1, def.frames)) * clip.frames };
}

interface Posed { caps: Float32Array; n: number; frame: number; felt: number; clip: HurtClip | null; at: number; x: number; y: number; z: number; yaw: number; risen?: number; scale: number; top: number }
const posed = new WeakMap<Body, Posed>();

/**
 * Its parts' capsules in the world now, seven floats each (two ends and a radius), and how many; null for a body with no shape.
 * The array is the body's own: read it before the body is asked again. `frame`: the step its pose is of, where it is the body as it is drawn.
 */
export function partsNow(g: Game, e: Entity): Posed | null {
  const body = g.ecs.c.body.get(e);
  const s = shapeOf(body);
  const tr = g.ecs.c.transform.get(e);
  if (!body || !s || !tr) return null;
  const scale = body.height / s.height;
  const y0 = tr.pos.y + hoverOf(g.ecs.c.brain.get(e)); // (2026-12-08) a hovering body's parts stand where it is drawn (render/creatureViews.ts), not on the ground under it
  let p = posed.get(body);
  if (!p || p.n !== s.radius.length) posed.set(body, (p = { caps: new Float32Array(s.radius.length * 7), n: s.radius.length, frame: -1, felt: 0, clip: null, at: -1, x: 0, y: 0, z: 0, yaw: 0, scale: 0, top: 0 }));
  const seen = drawnPose(g, body, p.n);
  if (seen) { // (2027-01-01) a great adversary near him is struck where it is drawn, as it holds him off where it is drawn (solid.ts): by its clip alone a blade went by the arm he stood against
    const faces = body.post ?? tr.yaw;
    if (p.clip === null && p.frame === seen.frame && p.x === tr.pos.x && p.y === y0 && p.z === tr.pos.z && p.yaw === faces) return p;
    p.caps.set(seen.pose);
    p.top = stand(p.caps, p.n, tr.pos.x, y0, tr.pos.z, faces, scale);
    p.clip = null;
    p.frame = seen.frame;
    p.x = tr.pos.x;
    p.y = y0;
    p.z = tr.pos.z;
    p.yaw = faces;
    return p;
  }
  const { clip, frame } = hurtPose(g, e, s);
  const { x: x0, z: z0, yaw } = standsAt(body, tr); // (2026-12-14) a body held at its post is struck where it is drawn: at its post's yaw (its head's turn to its facing is the picture's alone); (2026-12-28) one walked round on its corners, as it stands on them
  const risen = body.placed?.risen; // (2026-12-28) and what of it is part of the floor, or came up through it, where that is (placed.ts)
  const room = roomOf(body); // (2026-12-22) the walls about a body with no bones in it (squeeze.ts)
  const felt = room?.felt ?? 0;
  if (p.clip === clip && p.at === frame && p.felt === felt && p.x === x0 && p.y === y0 && p.z === z0 && p.yaw === yaw && p.risen === risen && p.scale === scale) return p;
  capsulesAt(s, clip, frame, p.caps);
  if (room) pressCaps(s, body.squeeze!, p.caps, room, inBlow(g.ecs.c.actor.get(e)?.move), scale);
  if (body.placed) turnApart(body, s, p.caps, yaw);
  p.top = stand(p.caps, p.n, x0, y0, z0, yaw, scale);
  p.clip = clip;
  p.at = frame;
  p.felt = felt;
  p.x = x0;
  p.y = y0;
  p.z = z0;
  p.yaw = yaw;
  p.risen = risen;
  p.scale = scale;
  return p;
}

/**
 * Stands `n` capsules, posed in the body's own frame, in the world where the body is; answers the top of them. This and `nearestPart` run for every
 * part of every body several times a frame: they make no object or array for a part (2026-12-30: that was a third of all the time a fight took).
 */
export function stand(caps: Float32Array, n: number, atX: number, atY: number, atZ: number, yaw: number, scale: number): number {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  let top = -Infinity;
  for (let o = 0; o < n * 7; o += 7) {
    for (let k = o; k <= o + 3; k += 3) {
      const x = caps[k] * scale;
      const y = caps[k + 1] * scale;
      const z = caps[k + 2] * scale;
      caps[k] = atX + x * cos + z * sin;
      caps[k + 1] = atY + y;
      caps[k + 2] = atZ - x * sin + z * cos;
    }
    caps[o + 6] *= scale;
    top = Math.max(top, caps[o + 1] + caps[o + 6], caps[o + 4] + caps[o + 6]);
  }
  return top;
}

const [P, Q] = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }];

/**
 * How far the line from `a` to `b` passes from the nearest part's skin (0: it touches one); null for a body with no shape. A line
 * that passes further than `reach` from all the body could ever be is answered by that distance, not measured part by part.
 */
export function partsGap(g: Game, e: Entity, a: V3, b: V3, reach = 0): number | null {
  const body = g.ecs.c.body.get(e);
  const s = shapeOf(body);
  const tr = g.ecs.c.transform.get(e);
  if (!body || !s || !tr) return null;
  const at = { x: tr.pos.x, y: tr.pos.y + hoverOf(g.ecs.c.brain.get(e)), z: tr.pos.z };
  const far = Math.sqrt(segSegDist2(a, b, at, at)) - s.reach * (body.height / s.height);
  if (far > reach + 0.05) return far;
  const p = partsNow(g, e)!;
  let gap = Infinity;
  for (let i = 0; i < p.n && gap > 0; i++) {
    const o = i * 7;
    P.x = p.caps[o]; P.y = p.caps[o + 1]; P.z = p.caps[o + 2];
    Q.x = p.caps[o + 3]; Q.y = p.caps[o + 4]; Q.z = p.caps[o + 5];
    gap = Math.min(gap, Math.max(0, Math.sqrt(segSegDist2(a, b, P, Q)) - p.caps[o + 6]));
  }
  return gap;
}

/** Whether it lies low before one and rises behind (data/hurt/policy.ts `LOW_LYING`): its top says nothing of what a blow passes over. */
export function liesLow(g: Game, e: Entity): boolean {
  const asset = g.ecs.c.body.get(e)?.hurt;
  return asset !== undefined && LOW_LYING[asset] !== undefined;
}

/** The top of its body as it is posed now (the world's y); null for a body with no shape. */
export function partsTop(g: Game, e: Entity): number | null {
  return partsNow(g, e)?.top ?? null;
}

/**
 * What lies on the ground (a pool, a mark, a blast's ring) meets a body where a part of it stands over the place: how far `at` is,
 * across the ground, from the nearest part within `tall` metres above or below it. Null for a body with no shape.
 */
export function partsGapXZ(g: Game, e: Entity, at: V3, tall: number): number | null {
  const p = partsNow(g, e);
  if (!p) return null;
  let gap = Infinity;
  for (let i = 0; i < p.n && gap > 0; i++) {
    const o = i * 7;
    const r = p.caps[o + 6];
    if (Math.min(p.caps[o + 1], p.caps[o + 4]) - r > at.y + tall || Math.max(p.caps[o + 1], p.caps[o + 4]) + r < at.y - tall) continue;
    const [dx, dz] = [p.caps[o + 3] - p.caps[o], p.caps[o + 5] - p.caps[o + 2]];
    const span = dx * dx + dz * dz;
    const t = span > 1e-9 ? Math.min(1, Math.max(0, ((at.x - p.caps[o]) * dx + (at.z - p.caps[o + 2]) * dz) / span)) : 0;
    gap = Math.min(gap, Math.max(0, Math.hypot(at.x - p.caps[o] - dx * t, at.z - p.caps[o + 2] - dz * t) - r));
  }
  return gap;
}

/** The point of its parts' lines nearest `at`, and how far `at` is from their skin there (0: inside); null for a body with no shape. */
export function nearestPart(g: Game, e: Entity, at: V3): { x: number; y: number; z: number; gap: number } | null {
  const p = partsNow(g, e);
  if (!p) return null;
  const caps = p.caps;
  const best = { x: 0, y: 0, z: 0, gap: Infinity };
  for (let o = 0; o < p.n * 7 && best.gap > 0; o += 7) {
    const ax = caps[o];
    const ay = caps[o + 1];
    const az = caps[o + 2];
    const dx = caps[o + 3] - ax;
    const dy = caps[o + 4] - ay;
    const dz = caps[o + 5] - az;
    const span = dx * dx + dy * dy + dz * dz;
    const t = span > 1e-9 ? Math.min(1, Math.max(0, ((at.x - ax) * dx + (at.y - ay) * dy + (at.z - az) * dz) / span)) : 0;
    const x = ax + dx * t;
    const y = ay + dy * t;
    const z = az + dz * t;
    const near = best.gap + caps[o + 6];
    if ((at.x - x) ** 2 + (at.y - y) ** 2 + (at.z - z) ** 2 > near * near * (1 + 1e-9)) continue; // (no nearer than the nearest yet: most of them, told without the root)
    const gap = Math.max(0, Math.hypot(at.x - x, at.y - y, at.z - z) - caps[o + 6]);
    if (!(gap < best.gap)) continue;
    best.x = x;
    best.y = y;
    best.z = z;
    best.gap = gap;
  }
  return best;
}

/** Whether a disc of `radius` on the ground at `at` meets the body: by its parts where it has them, else by the old rule (its place within the disc and half its own breadth, and within `tall` of its height). */
export function onGround(g: Game, e: Entity, at: V3, radius: number, tall: number): boolean {
  const gap = partsGapXZ(g, e, at, tall);
  if (gap !== null) return gap <= radius;
  const p = g.ecs.c.transform.get(e)!.pos;
  return Math.hypot(p.x - at.x, p.z - at.z) <= radius + (g.ecs.c.body.get(e)?.radius ?? 0.4) * 0.5 && Math.abs(p.y - at.y) <= tall;
}
