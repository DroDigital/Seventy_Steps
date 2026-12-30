/**
 * The cap one of the six loses on the North Wharf (2026-12-29; docs/IN_YOUR_CARE.md 4.3): struck from his head, on the planks before him, in his hand, knocked on his thigh, and on his
 * head again. While his clip `hybrid_hat` runs the model's own is drawn in (its morph `bare`), and this one, cut out of the same model with the colours it has there, is where the
 * clip's head and its right hand have it. Nothing but the clip is asked, so it cannot be anywhere the hand is not. The drawn-in cap keeps the colours of its cloth, so what is under
 * one is laid over it: the skull, grey, coarse and uneven, with "some sparse yellow hairs that straggled and curled in irregular patches" [soi]. Render only, read-only on the simulation.
 */

import * as THREE from 'three';
import { CARE_FOES } from '../../data/careFoes';
import { CARE_HATS } from '../../data/careMotion';
import type { Entity } from '../../core/ecs';
import { hash2 } from '../../core/rng';
import type { Game } from '../../systems/components';
import { put, lootSkeleton } from '../lootKit';
import type { Figure } from '../figures';
import { loadedModel } from '../models/modelLoad';
import type { CreatureModel } from '../models/modelFormat';
import { morphNames, morphOffsets } from '../models/modelMorphs';
import { boneMatrices, createPose, createScratch, sampleClip } from '../models/modelPose';

const ASSET = 'innsmouth_hybrid';
const MOVE = CARE_FOES.hat.move;
const DRAWN_IN = 0.012; // metres the morph moves whatever is of the cap

/** The model's cap by itself, as it sits on the head of the resting body: its own triangles, coloured by its own page. */
export function capForm(model: CreatureModel): THREE.BufferGeometry {
  const lod = model.lods[0]!;
  const drawn = morphOffsets(model, 0)[morphNames(model).indexOf('bare')]!;
  const page = model.pages[0]!;
  const of = (v: number): boolean => Math.hypot(drawn[v * 3]!, drawn[v * 3 + 1]!, drawn[v * 3 + 2]!) > DRAWN_IN;
  const [position, normal, color, uv]: number[][] = [[], [], [], []];
  for (let i = 0; i < lod.index.length; i += 3) {
    const tri = [lod.index[i]!, lod.index[i + 1]!, lod.index[i + 2]!];
    if (!tri.every(of)) continue;
    for (const v of tri) {
      const [x, y] = [0, 1].map((k) => Math.min(page.size - 1, Math.floor((lod.uv[v * 2 + k]! / 65535) * page.size))) as [number, number];
      const o = (y * page.size + x) * 4;
      for (let k = 0; k < 3; k++) {
        position.push(lod.pos[v * 3 + k]!);
        normal.push(lod.nrm[v * 4 + k]! / 127);
        color.push(Math.min(1, (page.rgba[o + k]! / 255) * 1.9)); // (the cloth's grain that is laid over it takes near half)
      }
      uv.push(lod.uv[v * 2]! / 65535, lod.uv[v * 2 + 1]! / 65535);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

/** The skull the morph draws the cap in upon (tools/creatures/creatures/innsmouth_hybrid.py `_bare`), and how much of it was under the cap. */
const SKULL = { middle: [0, 1.702, -0.022], half: [0.116, 0.112, 0.128], over: 1.035, down: 1.62, round: 28, rows: 10 } as const;
const HAIR = { patches: 7, each: 11, long: 0.045, wide: 0.0035, color: [0.6, 0.52, 0.3] } as const;

/** What the cap was on: his skull, in the grey of his own cheeks, and the hair on it. */
export function skullForm(model: CreatureModel): THREE.BufferGeometry {
  const lod = model.lods[0]!;
  const page = model.pages[0]!;
  const head = model.bones.findIndex((b) => b.name === 'head');
  /** What colour his head is between two heights, before him or behind, off his own page. */
  const colorOf = (low: number, high: number, from: number, to: number): number[] => {
    const sum = [0, 0, 0];
    let found = 0;
    for (let v = 0; v < lod.verts; v++) {
      const [y, z] = [lod.pos[v * 3 + 1]!, lod.pos[v * 3 + 2]!];
      if (lod.bones[v * 4] !== head || z < from || z > to || y < low || y > high) continue;
      const [px, py] = [0, 1].map((k) => Math.min(page.size - 1, Math.floor((lod.uv[v * 2 + k]! / 65535) * page.size))) as [number, number];
      for (let k = 0; k < 3; k++) sum[k]! += page.rgba[(py * page.size + px) * 4 + k]! / 255;
      found++;
    }
    return sum.map((c) => (c / Math.max(1, found)) * 1.9); // (as the cap's own above)
  };
  const grey = colorOf(1.6, 1.68, 0.06, 1); // his cheeks
  const hair = colorOf(1.62, 1.7, -1, -0.08); // and what grows on the back of his head
  const [position, normal, color, uv]: number[][] = [[], [], [], []];
  const { middle, half } = SKULL;
  /** A point of the skull, `up` 0 at its crown to 1 at its rim, `round` radians about it. */
  const at = (up: number, round: number, off = 0): THREE.Vector3 => {
    const a = up * SKULL.down;
    const uneven = SKULL.over + off + 0.022 * (1 - up) * Math.sin(3 * round + 1.3) * Math.sin(5 * a) + 0.012 * Math.sin(7 * round + 9 * a) * Math.sin(2.4 * a);
    return new THREE.Vector3(middle[0] + half[0] * uneven * Math.sin(a) * Math.sin(round), middle[1] + half[1] * uneven * Math.cos(a), middle[2] + half[2] * uneven * Math.sin(a) * Math.cos(round));
  };
  const out = (p: THREE.Vector3): THREE.Vector3 => new THREE.Vector3((p.x - middle[0]) / half[0] ** 2, (p.y - middle[1]) / half[1] ** 2, (p.z - middle[2]) / half[2] ** 2).normalize();
  const add = (p: THREE.Vector3, c: readonly number[]): void => {
    position.push(p.x, p.y, p.z);
    normal.push(...out(p).toArray());
    color.push(...c.map((x) => Math.min(1, x)));
    uv.push(p.x * 4 + 0.5, p.z * 4 + 0.5);
  };
  const blotched = (row: number, i: number): number[] => {
    const h = hash2(row, i % SKULL.round, 41);
    const behind = Math.abs(((i % SKULL.round) / SKULL.round) * 2 - 1) < 0.66; // (0: at the back; 1: on his brow)
    const grown = behind ? smooth((row / SKULL.rows - 0.5 - 0.35 * (hash2(i % SKULL.round, 3, 49) - 0.3)) / 0.22) : 0;
    return grey.map((c, k) => (c * (0.78 + 0.34 * h) * (h > 0.86 && k ? 0.8 : 1)) * (1 - grown) + hair[k]! * (0.8 + 0.4 * h) * grown); // (peeling, here and there)
  };
  for (let row = 0; row < SKULL.rows; row++) {
    for (let i = 0; i < SKULL.round; i++) {
      const corner = (dr: number, di: number): void => add(at((row + dr) / SKULL.rows, ((i + di) / SKULL.round) * 2 * Math.PI), blotched(row + dr, row + dr === 0 ? 0 : i + di));
      for (const [dr, di] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) corner(dr, di);
    }
  }
  for (let n = 0; n < HAIR.patches; n++) {
    const [up, round] = [0.3 + 0.62 * hash2(n, 1, 42), 0.75 + 5 * hash2(n, 2, 42)]; // (none of them on his brow)
    for (let i = 0; i < HAIR.each; i++) {
      const [u, a] = [up + 0.2 * (hash2(n, i, 43) - 0.5), round + 0.7 * (hash2(n, i, 44) - 0.5)];
      const long = HAIR.long * (0.5 + hash2(n, i, 45));
      const bend = 0.9 * (hash2(n, i, 46) - 0.5);
      const [root, mid, end] = [at(u, a), at(u + long * 3.4, a + bend * 0.5, 0.06), at(Math.min(1.12, u + long * 6), a + bend, 0.03 + 0.09 * hash2(n, i, 47))];
      const side = new THREE.Vector3().crossVectors(mid.clone().sub(root), out(mid)).setLength(HAIR.wide);
      const c = hair.map((x, k) => (0.45 * x + 0.55 * HAIR.color[k]!) * (0.75 + 0.5 * hash2(n, i, 48)));
      for (const p of [root.clone().sub(side), mid.clone().sub(side), mid.clone().add(side), root.clone().sub(side), mid.clone().add(side), root.clone().add(side), mid.clone().sub(side), end, mid.clone().add(side)]) add(p, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

const [one, spin] = [new THREE.Vector3(1, 1, 1), new THREE.Quaternion()];
interface Laid {
  p: THREE.Vector3;
  q: THREE.Quaternion;
}
const laid = (m: THREE.Matrix4): Laid => {
  const out = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  m.decompose(out.p, out.q, new THREE.Vector3());
  return out;
};
const smooth = (u: number): number => ((v) => v * v * (3 - 2 * v))(Math.min(1, Math.max(0, u)));

/** Where the cap that is off is, and where the head it is off. */
export interface CapWay {
  cap: THREE.Matrix4;
  head: THREE.Matrix4;
}

/** Where that cap is at each frame of the clip, in his own frame, from where it is on the resting body, and his head with it; null while his own is on it. */
export function capWay(model: CreatureModel): (frame: number) => CapWay | null {
  const clip = model.clips.get(MOVE);
  if (!clip) return () => null;
  const names = model.bones.map((b) => b.name);
  const [pose, scratch, rows] = [createPose(names.length), createScratch(names.length), new Float32Array(names.length * 12)];
  const bone = (name: string, frame: number): THREE.Matrix4 => {
    sampleClip(clip, frame, pose);
    boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, rows, 0);
    const m = rows.subarray(names.indexOf(name) * 12);
    return new THREE.Matrix4().set(m[0]!, m[1]!, m[2]!, m[3]!, m[4]!, m[5]!, m[6]!, m[7]!, m[8]!, m[9]!, m[10]!, m[11]!, 0, 0, 0, 1);
  };
  const cap = capForm(model);
  cap.computeBoundingBox();
  const middle = cap.boundingBox!.getCenter(new THREE.Vector3());
  const low = cap.boundingBox!.min.y;
  cap.dispose();
  const about = new THREE.Matrix4().makeTranslation(middle.x, middle.y, middle.z);
  const back = about.clone().invert();
  const { lies, off, down, picks, on } = CARE_HATS;
  // On the planks: level, its peak round to one side, its rim on the boards.
  const floor = new THREE.Matrix4().compose(new THREE.Vector3(lies[0], middle.y - low - 0.004, lies[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, 0.7, 0.06, 'YXZ')), one);
  const head = (frame: number): THREE.Matrix4 => bone('head', frame).multiply(about);
  const inHand = laid(bone('handR', picks).invert().multiply(floor)); // as he has taken it up...
  const onHead = laid(bone('handR', on).invert().multiply(head(on))); // ...and as he sets it on
  return (frame) => {
    if (frame < off || frame >= on) return null;
    if (frame >= picks) {
      const u = smooth((frame - picks) / (on - 10 - picks));
      const m = new THREE.Matrix4().compose(inHand.p.clone().lerp(onHead.p, u), inHand.q.clone().slerp(onHead.q, u), one);
      return { cap: bone('handR', frame).multiply(m).multiply(back), head: bone('head', frame) };
    }
    const [from, to] = [laid(head(off)), laid(floor)];
    const u = Math.min(1, (frame - off) / (down - off));
    const p = from.p.lerp(to.p, u);
    p.y = from.p.y + (to.p.y - from.p.y) * (u < 1 ? u * u * 1.35 - 0.35 * u : 1); // thrown up a little, and down
    const settles = frame > down ? 0.16 * Math.exp(-(frame - down) / 5) * Math.sin((frame - down) * 0.9) : 0;
    const q = from.q.slerp(to.q, smooth(u)).multiply(spin.setFromAxisAngle(new THREE.Vector3(0.8, 0, 0.6), u < 1 ? 2 * Math.PI * u : settles));
    return { cap: new THREE.Matrix4().compose(p, q, one).multiply(back), head: bone('head', frame) };
  };
}

export interface CareHats {
  update(alpha: number): void;
}

export function createCareHats(scene: THREE.Scene, g: Game): CareHats {
  const caps = new Map<Entity, { cap: Figure; head: Figure }>();
  let form: { cap: THREE.BufferGeometry; head: THREE.BufferGeometry } | undefined;
  let way: ((frame: number) => CapWay | null) | undefined;

  const lay = (what: 'cap' | 'head'): Figure => {
    const f = lootSkeleton();
    put(f, f.root, form![what], 'cloth');
    f.root.matrixAutoUpdate = false;
    scene.add(f.root);
    return f;
  };
  const drop = (id: Entity): void => {
    const { cap, head } = caps.get(id)!;
    scene.remove(cap.root, head.root);
    caps.delete(id);
  };

  return {
    update(alpha) {
      for (const id of caps.keys()) if (g.ecs.c.actor.get(id)?.move !== MOVE) drop(id);
      if (!g.care) return;
      for (const [id, actor] of g.ecs.c.actor) {
        if (actor.move !== MOVE) continue;
        const tr = g.ecs.c.transform.get(id);
        const model = loadedModel(ASSET);
        if (!tr || !model) continue;
        form ??= { cap: capForm(model), head: skullForm(model) };
        way ??= capWay(model);
        const at = way(actor.frame + alpha);
        let both = caps.get(id);
        if (!both && at) caps.set(id, (both = { cap: lay('cap'), head: lay('head') }));
        if (!both) continue;
        both.cap.root.visible = both.head.root.visible = !!at;
        if (!at) continue;
        const [x, y, z] = [tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha];
        for (const what of ['cap', 'head'] as const) {
          const { root } = both[what];
          root.matrix.makeRotationY(tr.yaw).setPosition(x, y, z).multiply(at[what]);
          root.matrixWorldNeedsUpdate = true;
        }
      }
    },
  };
}
