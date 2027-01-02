/**
 * The coat above the belt on his body (2026-12-31): where the nodes of coatTop.ts lie on his model, how his waist and his ribs carry them, and what the vertex stage needs to lay the wool by them
 * (`LOOSE_COAT`, shaders/looseCoat.ts): for each point of the coat, and of the strap and the brass that lie on it, where on the cloth it is and how much of the cloth's going it takes, and for each
 * node how far it has gone and how the cloth leans there. A point is moved before its bones carry it, as a morph is: so what is sewn stays sewn to the hair, and what lies on the wool goes with it.
 */

import * as THREE from 'three';
import { createTop, settleTop, stepTop, TOP_COLUMNS, TOP_NODES, TOP_ROWS, type CoatTop, type TopFrame } from './coatTop';
import type { CreatureModel, ModelLod } from './models/modelFormat';

/** The file's parts (tools/player/body/build.py `PIECES`): the coat above the belt; the strap, and the brass on it. */
const COAT = 1, STRAP = 13, BRASS = 16;
const MIDDLE = 0.05; // metres his middle lies before his spine
const FACE = 0.165; // metres from it to the cloth, where the model has none to measure by (under his arms)
/** Bones whose points are no part of it: his arms and shoulders, and the scarf. */
const APART = /^(arm|elbow|hand|upper|forearm|shoulder|scarf|head)/;

/** How far round him a point is (0 to 1, from his back), and how far up the cloth's rows (0 to 1). */
function spot(x: number, y: number, z: number): [round: number, up: number] {
  const last = TOP_ROWS.length - 1;
  let row = 0;
  while (row < last - 1 && y > TOP_ROWS[row + 1]) row++;
  const up = THREE.MathUtils.clamp((y - TOP_ROWS[row]) / (TOP_ROWS[row + 1] - TOP_ROWS[row]), 0, 1);
  return [(Math.atan2(-x, -(z - MIDDLE)) / (2 * Math.PI) + 1) % 1, (row + up) / last];
}

/** What the lantern lies on, his left side's (lanternBulk.ts `pressIn`: how each lies there): the coat below the belt, its face and its bound hem, and its lining; and under those his breeches, which are blown out with air and give way with the wool, or a thigh flung up in a lunge would stand through it. */
const SKIRT: Readonly<Record<number, number>> = { 8: 1, 12: 1, 10: 0.5, 3: 0.25, 4: 0.25 };

/** For each point of a level: round, up, and how much of the cloth's going it takes; and whether the lantern lies on it. In 65535ths. */
export function looseOf(model: CreatureModel, level: ModelLod): Uint16Array {
  const out = new Uint16Array(4 * level.verts);
  const apart = model.bones.map((b) => APART.test(b.name));
  for (let v = 0; v < level.verts; v++) {
    const part = level.part[v], y = level.pos[3 * v + 1];
    out[4 * v + 3] = Math.round((SKIRT[part] ?? 0) * 65535);
    if ((part !== COAT && part !== STRAP && part !== BRASS) || y <= TOP_ROWS[0]) continue;
    let other = 0;
    if (part === COAT) for (let k = 4 * v; k < 4 * v + 4; k++) if (apart[level.bones[k]]) other += level.weights[k] / 255;
    const takes = 1 - THREE.MathUtils.smoothstep(other, 0.05, 0.6);
    const [round, up] = spot(level.pos[3 * v], y, level.pos[3 * v + 2]);
    out.set([round * 65535, up * 65535, takes * 65535], 4 * v);
  }
  return out;
}

interface Laid {
  /** Each node where it was cut, and the three ways there: out, round, up. */
  at: THREE.Vector3[];
  ways: THREE.Matrix4[];
  /** What carries each: bones of the file, and how much of it each does. */
  on: { bone: number; by: number }[][];
  strapped: number[];
  sewn: number[]; // how far it is in an armhole
}
const kept = new WeakMap<CreatureModel, Laid>();
/** ...worked out once for a body (exported for whoever has it worked out before it is wanted). */
export function laidOn(model: CreatureModel): Laid {
  const old = kept.get(model);
  if (old) return old;
  const [level] = model.lods, bone = (name: string): number => model.bones.findIndex((b) => b.name === name);
  const arms = model.bones.map((b) => APART.test(b.name)), far = model.bones.map((b) => /^(elbow|forearm|hand|scarf|head)/.test(b.name));
  const l: Laid = { at: [], ways: [], on: [], strapped: [], sewn: [] };
  const p = new THREE.Vector3();
  const own = Array.from({ length: level.verts }, (_, v) => v).filter((v) => (level.part[v] === COAT || level.part[v] === STRAP) && level.pos[3 * v + 1] > 1.13);
  for (let i = 0; i < TOP_NODES; i++) {
    const turn = (2 * Math.PI * (i % TOP_COLUMNS)) / TOP_COLUMNS, y = TOP_ROWS[Math.floor(i / TOP_COLUMNS)];
    const out = new THREE.Vector3(-Math.sin(turn), 0, -Math.cos(turn)), round = new THREE.Vector3(-Math.cos(turn), 0, Math.sin(turn));
    const by = new Map<number, number>();
    let [reach, strap, all] = [0, 1, 0];
    for (const v of own) {
      const high = Math.abs(level.pos[3 * v + 1] - y);
      if (high > 0.045) continue;
      p.set(level.pos[3 * v], 0, level.pos[3 * v + 2] - MIDDLE);
      const [ahead, aside] = [p.dot(out), Math.abs(p.dot(round))];
      if (ahead < 0.05 || ahead > 0.23 || aside > 0.05) continue;
      if (level.part[v] === STRAP) {
        if (high < 0.02) strap = Math.min(strap, aside);
        continue;
      }
      if (high < 0.025 && aside < 0.025) reach = Math.max(reach, ahead);
      const near = (1 - high / 0.045) * (1 - aside / 0.05);
      for (let k = 4 * v; k < 4 * v + 4; k++) {
        if (!level.weights[k] || far[level.bones[k]]) continue;
        const share = (near * level.weights[k]) / 255;
        by.set(level.bones[k], (by.get(level.bones[k]) ?? 0) + share);
        all += share;
      }
    }
    if (!all) { // (nothing of it here to go by)
      const ribs = THREE.MathUtils.smoothstep(y, 1.2, 1.34);
      by.set(bone('chest'), ribs).set(bone('torso'), 1 - ribs);
      all = 1;
    }
    l.at.push(out.clone().multiplyScalar(reach || FACE).add(p.set(0, y, MIDDLE)));
    l.ways.push(new THREE.Matrix4().makeBasis(out, round, new THREE.Vector3(0, 1, 0)));
    const on = [...by].filter(([, w]) => w / all > 0.01), whole = on.reduce((n, [, w]) => n + w, 0);
    l.on.push(on.map(([b, w]) => ({ bone: b, by: w / whole }))); // (whole again without the least of them: what is lacking would pull it toward the middle of the world)
    l.strapped.push(1 - THREE.MathUtils.smoothstep(strap, 0.015, 0.05));
    l.sewn.push(THREE.MathUtils.smoothstep([...by].reduce((n, [b, w]) => n + (arms[b] ? w / all : 0), 0), 0.03, 0.4)); // (the wool about an armhole goes with the arm, and is no measure of him)
  }
  kept.set(model, l);
  return l;
}

/** The texels a node takes: how far it has gone in the bind's own axes; the turn of the cloth there (an axis, as long as the angle); and how high it is folded each way. */
export const TOP_TEXELS = 3;

export interface CoatTopRig {
  live: boolean;
  step(dt: number): void;
  wait(): void;
  drop(): void;
  /** Each node's texels into `out`, from `from` on. Whether any has changed. */
  write(out: Float32Array, from: number): boolean;
  cloth: CoatTop;
  /** Where his body has the cut of it. */
  frame: TopFrame;
}

const [a, b, c, d] = Array.from({ length: 4 }, () => new THREE.Vector3());
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();

export function coatTopRig(model: CreatureModel, bone: (name: string) => THREE.Object3D, bind: (name: string) => THREE.Matrix4): CoatTopRig {
  const laid = laidOn(model);
  const cloth = createTop(laid.at.flatMap((p) => p.toArray()), laid.strapped, laid.sewn);
  const frame: TopFrame = { at: new Float32Array(3 * TOP_NODES), axes: new Float32Array(9 * TOP_NODES), size: 1 };
  const used = [...new Set(laid.on.flatMap((on) => on.map((o) => o.bone)))];
  const carries = used.map((i) => ({ of: bone(model.bones[i].name), from: bind(model.bones[i].name).clone().invert(), now: new THREE.Matrix4(), turn: new THREE.Quaternion() }));
  const on = laid.on.map((list) => list.map((o) => ({ by: o.by, bone: carries[used.indexOf(o.bone)] })));

  /** Where his waist, his ribs and his shoulders have the cut now. */
  function measure(): void {
    for (const k of carries) k.now.multiplyMatrices(k.of.matrixWorld, k.from).decompose(a, k.turn, b);
    frame.size = b.x;
    for (let i = 0; i < TOP_NODES; i++) {
      a.set(0, 0, 0);
      let [x, y, z, w] = [0, 0, 0, 0];
      for (const o of on[i]) {
        a.addScaledVector(b.copy(laid.at[i]).applyMatrix4(o.bone.now), o.by);
        const t = o.bone.turn, by = t.x * x + t.y * y + t.z * z + t.w * w < 0 ? -o.by : o.by;
        x += t.x * by;
        y += t.y * by;
        z += t.z * by;
        w += t.w * by;
      }
      a.toArray(frame.at, 3 * i);
      const e = m.makeRotationFromQuaternion(q.set(x, y, z, w).normalize()).multiply(laid.ways[i]).elements;
      for (let n = 0; n < 3; n++) for (let k = 0; k < 3; k++) frame.axes[9 * i + 3 * n + k] = e[4 * n + k];
    }
  }

  const rig: CoatTopRig = {
    cloth,
    frame,
    live: false,
    step(dt) {
      measure();
      stepTop(cloth, frame, dt);
      rig.live = true;
    },
    wait: () => void (cloth.known = 0),
    drop() {
      measure();
      settleTop(cloth, frame);
      rig.live = true;
    },
    write(out, from) {
      if (!rig.live) {
        measure();
        settleTop(cloth, frame);
      }
      const { off } = cloth, last = TOP_ROWS.length - 1;
      let changed = false;
      const put = (at: number, v: THREE.Vector3): void => {
        for (let x = 0; x < 3; x++) {
          const to = Math.fround(v.getComponent(x));
          if (out[at + x] !== to) changed = true;
          out[at + x] = to;
        }
      };
      for (let i = 0; i < TOP_NODES; i++) {
        const row = Math.floor(i / TOP_COLUMNS), s = i % TOP_COLUMNS;
        laid.ways[i].extractBasis(a, b, c);
        const left = row * TOP_COLUMNS + ((s + 1) % TOP_COLUMNS), right = row * TOP_COLUMNS + ((s + TOP_COLUMNS - 1) % TOP_COLUMNS);
        const [under, over] = [row ? i - TOP_COLUMNS : i, row < last ? i + TOP_COLUMNS : i];
        const [round, up] = [(off[3 * left] - off[3 * right]) / laid.at[left].distanceTo(laid.at[right]), (off[3 * over] - off[3 * under]) / (TOP_ROWS[Math.min(last, row + 1)] - TOP_ROWS[Math.max(0, row - 1)])];
        d.copy(a).multiplyScalar(off[3 * i]).addScaledVector(b, off[3 * i + 1]).addScaledVector(c, off[3 * i + 2]);
        const to = from + 4 * TOP_TEXELS * i;
        put(to, d);
        put(to + 4, d.copy(b).multiplyScalar(-round).addScaledVector(c, -up).crossVectors(a, d)); // (it leans from where it stands out)
        for (let w = 0; w < 4; w++) {
          if (out[to + 8 + w] !== cloth.folds[4 * i + w]) changed = true;
          out[to + 8 + w] = cloth.folds[4 * i + w];
        }
      }
      return changed;
    },
  };
  return rig;
}
