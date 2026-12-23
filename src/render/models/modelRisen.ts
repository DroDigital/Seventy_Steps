/**
 * An arm of a body's own come up out of its marked ground (2026-12-22, Phase 17a: the star-spawn's `spawn_reach`, "one arm thins and pours
 * down between the stones, to come up under your feet"). Where a mark with the look `tentacle` bursts and its creature is drawn as its
 * model, what comes up is that model's own arm in its own skin, thinned as it went down, every other part drawn away at its joint as a
 * severed piece's is (shaders/skin.ts): thrust up out of the paving between the spot and its body, it leans over and closes round the
 * spot in a coil, its suckers inward, on whoever stands there or on nothing, and is drawn down again. Which arm, how tall, how wide and
 * for how long: data/creatureFx.ts RISEN_ARMS. Cthulhu's are not his but his spawn's, six to a mark (2026-12-23, `of`, `many`). Every other horror's marked ground sends up the deep's dark tentacle (render/strikeTentacles.ts).
 * Read-only on the simulation. No Three.js.
 */

import type { Entity } from '../../core/ecs';
import { RISEN_ARMS, type RisenArm } from '../../data/creatureFx';
import type { Game } from '../../systems/components';
import { creatureOf } from '../../systems/creatures';
import { getEntity } from '../../data/registry';
import { SKIN_HEADER, SKIN_PARTS } from '../shaders/skin';
import type { CreatureModel } from './modelFormat';
import { loadedModel } from './modelLoad';
import { createScratch, skinTexels, type PoseScratch } from './modelPose';
import { MODEL_STEPS } from './modelSteps';

/** How it closes (the shape of the motion; its size and its life are the creature's, RISEN_ARMS). */
export const RISEN = {
  lean: 1.05, // radians it leans over from the upright, past its first third
  end: 0.4, // how much closer its end curls than the rest, a share
  trail: 1, // how far its end lags its root, against the time it takes to come up
  neck: [0.55, 0.7 / 2.4] as const, // its girth where the stones pinch it, and over how much of its height above them it swells out again
};

/** The arm of its own that body `id` sends up, if it is drawn as its model and has one (or another's, whose model is there to be drawn). */
export function risesItself(g: Game, id: Entity): RisenArm | undefined {
  const arm = MODEL_STEPS.own.has(id) ? RISEN_ARMS[creatureOf(g, id)?.id ?? ''] : undefined;
  return arm?.of && !loadedModel(getEntity(arm.of)?.model?.asset ?? '') ? undefined : arm;
}

export const risenLife = (arm: RisenArm): number => arm.life[0] + arm.life[1] + arm.life[2];
const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };

/** How much of it stands above the stones (0..1) `age` seconds after it broke them: out at a burst, with the blow, and drawn down softly. */
export function risenUp(arm: RisenArm, age: number): number {
  const [up, held, down] = arm.life;
  if (age < up) return 1 - (1 - Math.max(0, age) / up) ** 2;
  return 1 - smooth((age - up - held) / down);
}

type V = [number, number, number];
const cross = (a: readonly number[], b: readonly number[]): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The turn (a quaternion into `q[o..o+3]`) that carries the way `t0` and the back `b0` onto `t` and `b`, each pair at right angles, of unit length. */
export function turnFrame(t0: V, b0: V, t: V, b: V, q: Float32Array, o: number): void {
  const [c0, c] = [cross(t0, b0), cross(t, b)];
  const m = (r: number, k: number): number => t[r] * t0[k] + b[r] * b0[k] + c[r] * c0[k];
  const [x, y, z] = [m(0, 0), m(1, 1), m(2, 2)];
  const w = 1 + x + y + z;
  let out: [number, number, number, number]; // (from its greatest term, so nothing is divided by next to nothing)
  if (w > 1) out = [m(2, 1) - m(1, 2), m(0, 2) - m(2, 0), m(1, 0) - m(0, 1), w];
  else if (x >= y && x >= z) out = [1 + x - y - z, m(0, 1) + m(1, 0), m(0, 2) + m(2, 0), m(2, 1) - m(1, 2)];
  else if (y >= z) out = [m(0, 1) + m(1, 0), 1 + y - x - z, m(1, 2) + m(2, 1), m(0, 2) - m(2, 0)];
  else out = [m(0, 2) + m(2, 0), m(1, 2) + m(2, 1), 1 + z - x - y, m(1, 0) - m(0, 1)];
  const n = 1 / Math.hypot(...out);
  for (let k = 0; k < 4; k++) q[o + k] = out[k] * n;
}

/** An arm as its model has it at rest: its bones from the root, and of each its length, the way it lies and its back (the side the suckers are not on: uppermost at rest). */
interface Limb { bones: readonly number[]; lengths: number[]; ways: V[]; backs: V[]; whole: number }
const limbs = new WeakMap<CreatureModel, Map<number, Limb>>();
function limbOf(model: CreatureModel, part: number): Limb {
  let of = limbs.get(model);
  if (!of) limbs.set(model, (of = new Map()));
  let limb = of.get(part);
  if (!limb) {
    const { name, bones } = model.parts[part];
    const tip = model.anchors.find((n) => n.name === `${name}_tip`)?.at;
    const [lengths, ways, backs]: [number[], V[], V[]] = [[], [], []];
    bones.forEach((b, i) => {
      const a = model.bones[b].at;
      const to = i + 1 < bones.length ? model.bones[bones[i + 1]].at : tip;
      const d: V = to ? [to[0] - a[0], to[1] - a[1], to[2] - a[2]] : ways[i - 1];
      const l = Math.hypot(...d);
      const t: V = [d[0] / l, d[1] / l, d[2] / l];
      const up = Math.sqrt(Math.max(1e-6, 1 - t[1] * t[1]));
      lengths.push(to ? l : lengths[i - 1]);
      ways.push(t);
      backs.push([(-t[1] * t[0]) / up, (1 - t[1] * t[1]) / up, (-t[1] * t[2]) / up]);
    });
    of.set(part, (limb = { bones, lengths, ways, backs, whole: lengths.reduce((s, l) => s + l, 0) }));
  }
  return limb;
}

/**
 * Lays `part` of `model` as it stands `age` seconds after it broke the stones, closing round the spot (x, y, z), its root on the side
 * `toward` faces (radians) and its coil going round by `way` (1 or -1), into `s`; every other bone goes with its root, under the stones.
 * `scale`: its body's.
 */
export function poseRisen(model: CreatureModel, part: number, arm: RisenArm, age: number, at: { x: number; y: number; z: number }, toward: number, way: number, scale: number, s: PoseScratch): void {
  const limb = limbOf(model, part);
  const [up, held, down] = arm.life;
  const tall = arm.tall * scale;
  let along = tall * risenUp(arm, age) - limb.whole * arm.thin * scale; // how far up its line each joint is, from its root's: below nothing, under the stones
  const p: V = [at.x + Math.sin(toward) * arm.beside * scale, at.y + Math.min(0, along), at.z + Math.cos(toward) * arm.beside * scale];
  let round = toward + way * (Math.PI / 2); // the way it leans: at first past the spot, not at it
  limb.bones.forEach((b, i) => {
    const step = limb.lengths[i] * arm.thin * scale;
    const from = Math.max(0, along) / tall;
    const lag = age - from * RISEN.trail * up;
    const loose = smooth((lag - up - held) / down); // (it opens again as it goes)
    const lean = RISEN.lean * smooth(from * 3) * smooth((lag - up * 0.3) / (up + held * 0.2)) * (1 - 0.7 * loose);
    const shut = smooth((lag - up * 0.5) / (held * 0.6)) * (1 - loose);
    const wide = (arm.open + (arm.beside - arm.open) * shut) * (1 - RISEN.end * from * shut) * scale;
    const turn = (way * Math.sin(lean) * step) / wide; // (round the spot: on a curve that wide, as far as it goes along the ground)
    const [sl, cl, sy, cy] = [Math.sin(lean), Math.cos(lean), Math.sin(round + turn / 2), Math.cos(round + turn / 2)];
    const t: V = [sl * sy, cl, sl * cy];
    turnFrame(limb.ways[i], limb.backs[i], t, [-way * cy, 0, way * sy], s.wq, b * 4); // (its back outward, its suckers to the spot)
    s.wp.set(p, b * 3);
    s.ws.fill(arm.thin * (RISEN.neck[0] + (1 - RISEN.neck[0]) * smooth(along / (RISEN.neck[1] * tall))), b * 3, b * 3 + 3);
    along += step;
    round += turn;
    for (let k = 0; k < 3; k++) p[k] += t[k] * step;
  });
  const root = limb.bones[0];
  const [qx, qy, qz, qw] = s.wq.subarray(root * 4, root * 4 + 4);
  const o = model.bones[root].at;
  model.bones.forEach((bone, b) => { // the rest goes with its root, and is drawn away
    if (limb.bones.includes(b)) return;
    s.wq.set([qx, qy, qz, qw], b * 4);
    const [dx, dy, dz] = [(bone.at[0] - o[0]) * scale, (bone.at[1] - o[1]) * scale, (bone.at[2] - o[2]) * scale];
    const c = cross([qx, qy, qz], [dx, dy, dz]);
    const e = cross([qx, qy, qz], [c[0] + qw * dx, c[1] + qw * dy, c[2] + qw * dz]);
    s.wp.set([s.wp[root * 3] + dx + 2 * e[0], s.wp[root * 3 + 1] + dy + 2 * e[1], s.wp[root * 3 + 2] + dz + 2 * e[2]], b * 3);
    s.ws.fill(s.ws[root * 3], b * 3, b * 3 + 3);
  });
}

interface Owner { model: CreatureModel; skin: string; scale: number; head: Float32Array }
interface Rising { by: Entity; arm: RisenArm; name: string; x: number; y: number; z: number; toward: number; way: number; after: number; born: number }

export interface RisenArms {
  /** How body `id`, creature `cid`, is drawn now: its row's first four texels (its tone, how far it is there to be seen), for an arm of it that comes up; or how the creature is whose arms it sends up. */
  own(id: Entity, cid: string, model: CreatureModel, skin: string, scale: number, head: Float32Array): void;
  /** Draws each arm that is up into a row `put` gives (null: none left); how many it drew. */
  draw(time: number, put: (model: CreatureModel, skin: string, x: number, y: number, z: number) => { rows: Float32Array; o: number } | null): number;
  forget(live: ReadonlySet<Entity>): void;
}

export function createRisenArms(g: Game): RisenArms {
  const owners = new Map<Entity, Owner>();
  const live: Rising[] = [];
  let scratch: PoseScratch | undefined;
  g.events.on('Erupted', ({ at, by, look }) => {
    const arm = look === 'tentacle' ? risesItself(g, by) : undefined;
    const me = g.ecs.c.transform.get(by)?.pos;
    if (!arm || !me) return;
    const [toward, way, many] = [Math.atan2(me.x - at.x, me.z - at.z), Math.random() < 0.5 ? 1 : -1, arm.many ?? 1];
    for (let k = 0; k < many; k++) { // (all that come up to one mark go round it the one way, so none crosses another)
      const name = many > 1 ? arm.parts[k % arm.parts.length] : arm.parts.find((p) => !live.some((r) => r.by === by && r.name === p)) ?? arm.parts[0]; // (one that is not up already)
      live.push({ by, arm, name, x: at.x, y: at.y, z: at.z, toward: toward + (k * 2 * Math.PI) / many, way, after: k * (arm.after ?? 0), born: NaN });
    }
  });
  return {
    own(id, cid, model, skin, scale, head) {
      if (!(cid in RISEN_ARMS)) return;
      const o = owners.get(id);
      if (o) Object.assign(o, { model, skin, scale }).head.set(head);
      else owners.set(id, { model, skin, scale, head: head.slice() });
    },
    draw(time, put) {
      let n = 0;
      for (let i = live.length - 1; i >= 0; i--) {
        const r = live[i];
        if (Number.isNaN(r.born)) r.born = time + r.after;
        const [o, age] = [owners.get(r.by), time - r.born];
        const part = o ? o.model.parts.findIndex((p) => p.name === r.name) : -1;
        if (!o || part < 0 || age >= risenLife(r.arm)) {
          live.splice(i, 1);
          continue;
        }
        if (age < 0) continue; // (its turn has not come)
        const row = put(o.model, o.skin, r.x, r.y, r.z);
        if (!row) continue;
        if (!scratch || scratch.wq.length !== o.model.bones.length * 4) scratch = createScratch(o.model.bones.length);
        poseRisen(o.model, part, r.arm, age, r, r.toward, r.way, o.scale, scratch);
        row.rows.set(o.head, row.o);
        row.rows[row.o] = 0; // (no blow's flash on it)
        row.rows[row.o + 9] = row.rows[row.o + 13] = r.y;
        row.rows[row.o + 12] = r.x;
        row.rows[row.o + 14] = r.z;
        row.rows.fill(0, row.o + 16, row.o + SKIN_HEADER * 4); // no wound, no morph
        o.model.parts.forEach((_, p) => (row.rows[row.o + SKIN_PARTS.at * 4 + p] = p === part ? 0 : part + 1)); // every other part at its joint
        skinTexels(o.model, scratch, { x: r.x, y: r.y, z: r.z, yaw: 0, scale: o.scale }, row.rows, row.o + SKIN_HEADER * 4);
        n++;
      }
      return n;
    },
    forget(alive) {
      for (const id of owners.keys()) if (!alive.has(id)) owners.delete(id);
    },
  };
}
