/** A great adversary as the game draws it, its own life laid over its clips (docs/BOSS_MOTION.md), for tests: played a tick at a time, its joints solved after each. */

import { motionOf } from '../src/data/motion/bossMotion';
import type { Motion } from '../src/data/motion/motionTypes';
import { assetsOf } from '../src/data/modelAssets';
import { ENTITIES } from '../src/data/registry';
import type { Wound } from '../src/render/models/life/hurt';
import { createLife } from '../src/render/models/life/modelLife';
import { regionsOf, type Region } from '../src/render/models/life/region';
import { rigOf, type Rig } from '../src/render/models/life/rig';
import { createStand, placeOn, solveStand } from '../src/render/models/life/stand';
import type { CreatureModel } from '../src/render/models/modelFormat';
import { createModelPlayer, type ModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { tidied } from '../src/render/models/skinStray';
import { modelOf } from './modelRig';

/** Every model file a great adversary is drawn as, in any of its forms and phases. */
export const ADVERSARIES: readonly string[] = [...new Set(ENTITIES.filter((d) => d.bossScript || d.bossVariant).flatMap((d) => assetsOf(d)))].sort();

export interface Tick { p: Float32Array; q: Float32Array; feet: number[][]; place: readonly [x: number, z: number, yaw: number] } // every joint's place, metres from between its feet, and how it is turned, as its body faces; the soles, over the ground; and where on the ground it is, and which way it faces

export interface Living {
  model: CreatureModel;
  motion: Motion;
  rig: Rig;
  regions: readonly Region[];
  player: ModelPlayer;
  /** So many ticks of it, `each` saying what is otherwise about each: where its joints are after each of them. */
  play(ticks: number, each?: (k: number) => Partial<PlayInput>): Tick[];
}

const TICK = 1 / 60;

const loaded = new Map<string, CreatureModel>();

/** The model `id` as the game has it once it is loaded: its skin put right, and the foot of a mass given its lobes (skinStray.ts, skinSole.ts). */
export function loadedOf(id: string): CreatureModel {
  let model = loaded.get(id);
  if (!model) loaded.set(id, (model = tidied(modelOf(id))));
  return model;
}

export function living(id: string, life = true, seed = 0.3, motion: Motion = motionOf(id)!): Living {
  const model = loadedOf(id);
  const rig = rigOf(model, motion);
  const player = createModelPlayer(model, life ? createLife(model, motion, model.height, seed) : undefined);
  const n = model.bones.length;
  const stand = createStand(n);
  const at = new Float32Array(3);
  const hangs = new Set([...model.chains.flatMap((c) => [...c.bones]), ...model.drapes.flatMap((d) => d.columns.flat())]);
  let time = 1;
  let [x, z, yaw] = [0, 0, 0];
  return {
    model, motion, rig, player, regions: regionsOf(model, rig, hangs),
    play(ticks, each) {
      const out: Tick[] = [];
      for (let k = 0; k < ticks; k++) {
        time += TICK;
        const told: PlayInput = {
          time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, moved: { left: 0, ahead: 0 }, turned: 0, seed, stage: 0,
          quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height }, ...each?.(k),
        };
        const { left, ahead } = told.moved ?? { left: 0, ahead: 0 };
        [x, z] = [x + left * Math.cos(yaw) + ahead * Math.sin(yaw), z + ahead * Math.cos(yaw) - left * Math.sin(yaw)];
        yaw += told.turned;
        const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
        const pose = player.update({ ...told, travelled: told.moved ? Math.hypot(told.moved.left, told.moved.ahead) : 0 });
        solveStand(model, pose, stand);
        const feet = rig.legs.map((leg) => {
          placeOn(model, stand, leg.point.bone, leg.point.at, at, 0);
          return [at[0] * c + at[2] * s + x, at[1], at[2] * c - at[0] * s + z];
        });
        out.push({ p: stand.p.slice(), q: stand.q.slice(), feet, place: [x, z, yaw] });
      }
      return out;
    },
  };
}

/** How far bone `b` is between two ticks, of its height. */
export function apart(model: CreatureModel, a: Tick, c: Tick, b: number): number {
  const o = b * 3;
  return Math.hypot(a.p[o] - c.p[o], a.p[o + 1] - c.p[o + 1], a.p[o + 2] - c.p[o + 2]) / model.height;
}

/** A plain blow of the investigator's on bone `bone`, as it was last drawn, from `from` (the way from it to who strikes: x its left, z ahead). */
export function blowOn(l: Living, tick: Tick, bone: number, from: readonly [number, number] = [0, 1], heavy = false): Wound {
  const o = bone * 3;
  const [x, z] = from;
  const part = l.model.parts.find((p) => p.capsules.some((c) => c[0] === bone));
  const out = [x, 0, z] as const;
  const way = [0.62 * z - 0.38 * x, 0, -0.62 * x - 0.38 * z] as const; // (a slash: partly the way the blade goes, partly straight in)
  const n = Math.hypot(way[0], way[2]);
  const skin = 0.03 * l.model.height;
  return {
    part: part?.name ?? '', bone, at: [tick.p[o] + x * skin, tick.p[o + 1], tick.p[o + 2] + z * skin], out, way: [way[0] / n, 0, way[2] / n],
    weight: heavy ? 0.75 : 0.37, heavy, kill: false, kind: 'cut',
  };
}

/** How bone `b` turned against what bears it from one tick to the next: a vector of degrees. */
function turned(model: CreatureModel, a: Tick, c: Tick, b: number): [number, number, number] {
  const own = (t: Tick): [number, number, number, number] => {
    const { q } = t;
    const [o, u] = [b * 4, Math.max(0, model.bones[b].parent) * 4];
    const [px, py, pz, pw] = model.bones[b].parent < 0 ? [0, 0, 0, 1] : [-q[u], -q[u + 1], -q[u + 2], q[u + 3]];
    const [x, y, z, w] = [q[o], q[o + 1], q[o + 2], q[o + 3]];
    return [pw * x + px * w + py * z - pz * y, pw * y - px * z + py * w + pz * x, pw * z + px * y - py * x + pz * w, pw * w - px * x - py * y - pz * z];
  };
  const [ax, ay, az, aw] = own(a);
  const [x, y, z, w] = own(c);
  const v = [-w * ax + x * aw - y * az + z * ay, -w * ay + x * az + y * aw - z * ax, -w * az - x * ay + y * ax + z * aw] as const;
  const s = Math.hypot(...v);
  const k = s > 1e-9 ? (360 * Math.atan2(s, Math.abs(w * aw + x * ax + y * ay + z * az)) * Math.sign(w * aw + x * ax + y * ay + z * az || 1)) / (Math.PI * s) : 0;
  return [v[0] * k, v[1] * k, v[2] * k];
}

/** The most that how fast any of `bones` turns changes from one tick to the next, degrees a frame each frame, and where. */
export function sharpest(l: Living, ticks: readonly Tick[], bones: readonly number[]): { much: number; bone: string; at: number } {
  let worst = { much: 0, bone: '', at: 0 };
  for (const b of bones) {
    let was: [number, number, number] | null = null;
    for (let k = 1; k < ticks.length; k++) {
      const now = turned(l.model, ticks[k - 1], ticks[k], b);
      const much = was ? Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2]) : 0;
      if (much > worst.much) worst = { much, bone: l.model.bones[b].name, at: k };
      was = now;
    }
  }
  return worst;
}
