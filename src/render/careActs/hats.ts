/**
 * The cap one of the six loses on the North Wharf (2026-12-29; docs/IN_YOUR_CARE.md 4.3): struck from his head, on the planks before him, in his hand, knocked on his thigh, and on his
 * head again. While his clip `hybrid_hat` runs the model's own is drawn in (its morph `bare`), and this one, cut out of the same model with the colours it has there, is where the
 * clip's head and its right hand have it. Nothing but the clip is asked, so it cannot be anywhere the hand is not. Render only, read-only on the simulation.
 */

import * as THREE from 'three';
import { CARE_FOES } from '../../data/careFoes';
import { CARE_HATS } from '../../data/careMotion';
import type { Entity } from '../../core/ecs';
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

/** Where that cap is at each frame of the clip, in his own frame, from where it is on the resting body; null while his own is on his head. */
export function capWay(model: CreatureModel): (frame: number) => THREE.Matrix4 | null {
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
      return bone('handR', frame).multiply(m).multiply(back);
    }
    const [from, to] = [laid(head(off)), laid(floor)];
    const u = Math.min(1, (frame - off) / (down - off));
    const p = from.p.lerp(to.p, u);
    p.y = from.p.y + (to.p.y - from.p.y) * (u < 1 ? u * u * 1.35 - 0.35 * u : 1); // thrown up a little, and down
    const settles = frame > down ? 0.16 * Math.exp(-(frame - down) / 5) * Math.sin((frame - down) * 0.9) : 0;
    const q = from.q.slerp(to.q, smooth(u)).multiply(spin.setFromAxisAngle(new THREE.Vector3(0.8, 0, 0.6), u < 1 ? 2 * Math.PI * u : settles));
    return new THREE.Matrix4().compose(p, q, one).multiply(back);
  };
}

export interface CareHats {
  update(alpha: number): void;
}

export function createCareHats(scene: THREE.Scene, g: Game): CareHats {
  const caps = new Map<Entity, Figure>();
  let form: THREE.BufferGeometry | undefined;
  let way: ((frame: number) => THREE.Matrix4 | null) | undefined;

  const cap = (): Figure => {
    const f = lootSkeleton();
    put(f, f.root, form!, 'cloth');
    f.root.matrixAutoUpdate = false;
    scene.add(f.root);
    return f;
  };
  const drop = (id: Entity): void => {
    scene.remove(caps.get(id)!.root);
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
        form ??= capForm(model);
        way ??= capWay(model);
        const at = way(actor.frame + alpha);
        let f = caps.get(id);
        if (!f && at) caps.set(id, (f = cap()));
        if (!f) continue;
        f.root.visible = !!at;
        if (!at) continue;
        const [x, y, z] = [tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha];
        f.root.matrix.makeRotationY(tr.yaw).setPosition(x, y, z).multiply(at);
        f.root.matrixWorldNeedsUpdate = true;
      }
    },
  };
}
