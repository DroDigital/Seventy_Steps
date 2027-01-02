/**
 * How deep the investigator's lantern stands in his coat, and how it goes from picture to picture (2026-12-31; docs/LANTERN.md "On his coat"): measured on what is drawn, the points of
 * the lantern's own brass against the faces of the coat's own skin as his bones and its cloth have them, in the running simulation, whatever he does. For tests/lanternCoat.test.ts.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { vi } from 'vitest';
import type { InputFrame } from '../src/core/input';
import { emptyInput } from '../src/core/input';
import { SIM } from '../src/data/tuning';
import { armedMoves, type WeaponId } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import { bonesNow } from '../src/render/figureBones';
import { loadFigureModels } from '../src/render/figureModels';
import { skinPoint } from '../src/render/figureSkinMath';
import type { Figure } from '../src/render/figures';
import { HANGS, pressIn } from '../src/render/lanternBulk';
import { parseLantern, setLanternModel, type LanternModel } from '../src/render/lanternModel';
import { startMove } from '../src/systems/actions';
import { stepGame } from '../src/systems/game';
import { place, scriptedGame } from './helpers';

/** His body, his companion's and the lantern, read as the game reads them. */
export async function dressed(): Promise<void> {
  vi.stubGlobal('fetch', async () => new Response(Uint8Array.from(readFileSync('public/people/investigator.s7m')).buffer));
  try {
    const [model] = await Promise.all([parseLantern(Uint8Array.from(readFileSync('public/lantern/lantern.s7m')).buffer), loadFigureModels(['investigator'])]);
    setLanternModel(model);
  } finally {
    vi.unstubAllGlobals();
  }
}

/** The file's parts (tools/player/body/build.py `PIECES`): the coat above the belt, its two skirts with their bound hems, and the breeches under them. */
const CLOTH = new Set([1, 3, 4, 7, 8, 10, 11, 12]), GLOVE = 6;

export interface Gauge {
  /** Metres: how deep the coat, as it is drawn, stands in the lantern; nothing where it hangs clear. */
  deep(): number;
  /** Whether a fold of it hangs on the lantern's far side, so that it is out of sight in the coat. */
  hidden(): boolean;
  /** Metres from it to the nearest of the coat. */
  near(): number;
  /** Metres: how deep his left glove stands in it, or the sleeve above that. */
  hand(): number;
  /** Where the coat is deepest in it: metres down the lantern, from its middle toward his left and ahead; and the coat's own part there. */
  where(): string;
}

interface Skinned { faces: number[]; part: number[]; points: { p: [number, number, number]; index: number[]; weight: number[]; lies: number }[]; xyz: Float32Array }

/** The lantern's own solid, brass and glass: how wide it is and how deep, by the centimetre down from its pivot. */
function solid(model: LanternModel): { wide: Float32Array; deep: Float32Array } {
  const [wide, deep] = [new Float32Array(37), new Float32Array(37)];
  for (const g of [model.parts.metal, model.glass.globe, model.glass.font]) {
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const down = -pos.getY(i) * 100;
      for (const k of [Math.floor(down), Math.ceil(down)]) {
        if (k < 5 || k > 36) continue; // (from the shoulders of its bail: its chain is a thread)
        wide[k] = Math.max(wide[k], Math.abs(pos.getX(i)));
        deep[k] = Math.max(deep[k], Math.abs(pos.getZ(i)));
      }
    }
  }
  return { wide, deep };
}

/** Measures one figure as it is posed now (`f.root` placed, its cloth and its lantern worked). */
export function gauge(f: Figure): Gauge {
  const skin = f.skin!, g = skin.mesh.geometry;
  const [pos, idx, wgt, loose, index] = [g.getAttribute('position'), g.getAttribute('aSkinIndex'), g.getAttribute('aSkinWeight'), g.getAttribute('aLoose'), g.getIndex()!];
  const [q, m, back, outward] = [new THREE.Vector3(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];
  const body = solid(f.lamp!.model);
  const hangs = new Float32Array(HANGS);
  /** Some faces of his skin. */
  function of(which: (v: number) => boolean): Skinned {
    const s: Skinned = { faces: [], part: [], points: [], xyz: new Float32Array() };
    const used = new Map<number, number>();
    for (let i = 0; i < index.count; i += 3) {
      const t = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      if (!t.every(which)) continue;
      s.part.push(skin.own[t[0]]);
      for (const v of t) {
        if (!used.has(v)) {
          used.set(v, s.points.length);
          s.points.push({ p: [pos.getX(v), pos.getY(v), pos.getZ(v)], index: [idx.getX(v), idx.getY(v), idx.getZ(v), idx.getW(v)], weight: [wgt.getX(v), wgt.getY(v), wgt.getZ(v), wgt.getW(v)], lies: loose.getW(v) });
        }
        s.faces.push(used.get(v)!);
      }
    }
    s.xyz = new Float32Array(3 * s.points.length);
    return s;
  }
  // the coat about his left side, from the belt down; and his left glove, with the sleeve a forearm up from it
  const skirt = of((v) => CLOTH.has(skin.own[v]) && pos.getX(v) > -0.02 && pos.getX(v) < 0.34 && pos.getY(v) < 1.13);
  let glove = 0;
  const palm = new THREE.Vector3();
  for (let v = 0; v < skin.own.length; v++) if (skin.own[v] === GLOVE) (palm.add(q.fromBufferAttribute(pos, v)), glove++);
  palm.divideScalar(glove);
  const arm = of((v) => skin.own[v] === GLOVE || (skin.own[v] === 1 && pos.getX(v) > 0.34 && q.fromBufferAttribute(pos, v).distanceTo(palm) < 0.32));
  const found = { deep: 0, near: Infinity, hidden: false, where: '' };
  /** Those faces against the lantern: each corner, each side's middle and the middle of each. */
  function against({ faces, part, points, xyz }: Skinned, bones: Float32Array, pressed: boolean): typeof found {
    Object.assign(found, { deep: 0, near: Infinity, hidden: false, where: '' });
    points.forEach((p, i) => {
      const { at } = skinPoint(bones, p.index, p.weight, p.p);
      if (pressed) pressIn(hangs, at, p.lies);
      q.set(...at).applyMatrix4(m).toArray(xyz, 3 * i);
    });
    const covers = [0.12, 0.2, 0.28, 0.33].map(() => 0); // folds the lantern's middle would have to go out through
    for (let i = 0; i < faces.length; i += 3) {
      const [a, b, d] = [3 * faces[i], 3 * faces[i + 1], 3 * faces[i + 2]];
      for (const [u, v, w] of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [1 / 3, 1 / 3, 1 / 3]]) {
        const [x, y, z] = [0, 1, 2].map((k) => xyz[a + k] * u + xyz[b + k] * v + xyz[d + k] * w);
        const k = Math.round(-y * 100);
        const [wide, thick] = [body.wide[k] ?? 0, body.deep[k] ?? 0];
        if (!wide) continue;
        const from = Math.hypot(x / wide, z / Math.max(thick, 0.012));
        const off = (from - 1) * Math.min(Math.hypot(x, z) / (from || 1), wide);
        found.near = Math.min(found.near, Math.max(0, off));
        if (from < 1 && -off > found.deep) {
          found.deep = -off;
          found.where = `${(-y).toFixed(2)} down, ${x.toFixed(3)} by ${z.toFixed(3)}, part ${part[i / 3]}`;
        }
      }
      ([0.12, 0.2, 0.28, 0.33]).forEach((down, k) => { // does a way straight out from its middle go through this face?
        const e1 = [0, 1, 2].map((n) => xyz[b + n] - xyz[a + n]), e2 = [0, 1, 2].map((n) => xyz[d + n] - xyz[a + n]);
        const [ox, oy, oz] = [outward.x, outward.y, outward.z];
        const h = [oy * e2[2] - oz * e2[1], oz * e2[0] - ox * e2[2], ox * e2[1] - oy * e2[0]];
        const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
        if (Math.abs(det) < 1e-12) return;
        const s = [-xyz[a], -down - xyz[a + 1], -xyz[a + 2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det;
        if (u < 0 || u > 1) return;
        const r = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], v = (ox * r[0] + oy * r[1] + oz * r[2]) / det;
        if (v < 0 || u + v > 1) return;
        const t = (e2[0] * r[0] + e2[1] * r[1] + e2[2] * r[2]) / det;
        if (t > 0 && t < 0.25) covers[k]++;
      });
    }
    found.hidden = covers.some((n) => n > 0);
    return found;
  }
  let [deep, near, hand, hidden, where] = [0, Infinity, 0, false, ''];
  let known = '';
  function measure(): void {
    const bones = bonesNow(skin);
    f.lantern!.updateWorldMatrix(true, true);
    m.copy(f.lamp!.turned.matrixWorld).invert().multiply(f.root.matrixWorld); // from his own frame into that of what turns on its chain
    const now = `${m.elements.join()}|${bones[8]}`;
    if (now === known) return;
    known = now;
    back.copy(f.lamp!.turned.matrixWorld).invert().multiply(f.lantern!.matrixWorld);
    outward.set(1, 0, 0).transformDirection(back);
    ({ deep, near, hidden, where } = against(skirt, bones, !!skin.hangs?.(hangs)));
    hand = against(arm, bones, false).deep;
  }
  return { deep: () => (measure(), deep), hidden: () => (measure(), hidden), near: () => (measure(), near), hand: () => (measure(), hand), where: () => (measure(), where) };
}

export type Doing = (i: number, input: InputFrame) => InputFrame;
export const WAYS = {
  stands: (_i, n) => n,
  walks: (_i, n) => ({ ...n, moveY: 0.45 }),
  runs: (_i, n) => ({ ...n, moveY: 1 }),
  sprints: (_i, n) => ({ ...n, moveY: 1, held: { ...n.held, dodge: true } }),
  circles: (_i, n) => ({ ...n, moveY: 1, lookX: 0.05 }),
  circlesBack: (_i, n) => ({ ...n, moveY: 1, lookX: -0.05 }),
  zigzags: (i, n) => ({ ...n, moveX: Math.floor(i / 24) % 2 ? 1 : -1, moveY: 0.2 }),
  startsAndStops: (i, n) => ({ ...n, moveY: Math.floor(i / 40) % 2 ? 1 : 0 }),
  sprintsAndStops: (i, n) => (i % 100 < 55 ? { ...n, moveY: 1, held: { ...n.held, dodge: true } } : n),
} satisfies Record<string, Doing>;

export interface Seen {
  /** Metres it stands in his coat, and in his hand or his sleeve (NaN in a picture that was not measured); and, from its pivot, where its foot is in the world. */
  deep: number;
  hidden: boolean;
  hand: number;
  where: string;
  foot: THREE.Vector3;
  /** The same as his hips have it: his left, up, ahead. */
  hangs: THREE.Vector3;
  /** He was put back across the arena since the last picture: a journey, not a swing. */
  moved: boolean;
}

/** The game itself with him alone in the arena, drawn at `hz` pictures a second: runs what is asked and says what was seen in each picture. */
export function stage(weapon: WeaponId = 'cane', hz = 60) {
  const { g, player, dummy, deepOne } = scriptedGame();
  for (const id of [dummy, deepOne]) place(g, id, 300, 300, 0);
  for (const id of [...g.ecs.c.model.keys()]) if (id !== player) g.ecs.c.model.delete(id);
  g.ecs.c.health.get(player)!.immortal = true;
  const a = g.ecs.c.actor.get(player)!;
  a.moves = armedMoves(weapon);
  g.player.weapon = weapon;
  place(g, player, 0, 0, 0);
  const views = createActorViews(new THREE.Scene(), g);
  let [ticks, drawn] = [0, 0];
  let meter: Gauge | undefined;
  const figure = (): Figure => new Map(views.figures()).get(player)!;
  let moved = false;
  function see(measured = true): Seen {
    const f = figure();
    meter ??= gauge(f);
    f.root.updateMatrixWorld(true);
    const foot = f.lantern!.localToWorld(new THREE.Vector3(0, -0.34, 0)).sub(f.lantern!.getWorldPosition(new THREE.Vector3()));
    const hangs = foot.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -f.root.rotation.y);
    const seen = { deep: measured ? meter.deep() : NaN, hidden: measured && meter.hidden(), hand: measured ? meter.hand() : NaN, where: measured ? meter.where() : '', foot, hangs, moved };
    moved = false;
    return seen;
  }
  /** `seconds` of `doing`; measured in every `every`-th picture. */
  function play(seconds: number, doing: Doing = WAYS.stands, every = 1): Seen[] {
    const seen: Seen[] = [];
    const until = drawn / hz + seconds;
    let i = 0;
    for (let n = 0; (drawn + 1) / hz <= until + 1e-9; n++) {
      drawn++;
      const time = drawn / hz;
      while ((ticks + 1) / SIM.hz <= time + 1e-9) {
        ticks++;
        const at = g.ecs.c.transform.get(player)!;
        const far = Math.hypot(at.pos.x, at.pos.z) > 9 && at.pos.x * Math.sin(at.yaw) + at.pos.z * Math.cos(at.yaw) > 0;
        if (far) { // (never into the arena's wall: back across it)
          for (const p of [at.pos, at.prev]) [p.x, p.z] = [p.x - 14 * Math.sin(at.yaw), p.z - 14 * Math.cos(at.yaw)];
          moved = true;
        }
        stepGame(g, doing(i++, emptyInput()));
      }
      views.update((time - ticks / SIM.hz) * SIM.hz, time);
      seen.push(see(n % every === 0));
    }
    return seen;
  }
  /** One of his moves, from its first frame to its last and a little after. */
  function acts(move: string, after = 0.4, every = 1): Seen[] {
    a.dir = { x: 0, z: 1 };
    startMove(a, move);
    return play(a.moves[move].frames / SIM.hz + after, WAYS.stands, every);
  }
  return { g, player, actor: a, views, figure, play, acts };
}
