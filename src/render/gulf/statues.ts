/**
 * The sculptures of the Stairs of Slumber drawn (2027-01-02; statuesPlan.ts says where each stands; shaders/carved.ts): a batch to each drawing of each, nearest first. Those that hang in the gulf turn in it,
 * slowly, and the faces on the keystones go with their stones. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SLUMBER } from '../../data/tuning';
import type { DungeonLayout } from '../../world/dungeonKit';
import { CARVED_FRAG, CARVED_VERT } from '../shaders/carved';
import { sculptGeometry, sculptOf, type SculptId } from '../wonders/sculpts';
import { movedPoint } from '../motion';
import type { TextureKind } from '../textures';
import { createTexture, worldUniforms } from '../worldMaterial';
import { brightOf } from './grain';
import { block, type Gallery } from './gallery';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';
import { statuesPlan, type Statue } from './statuesPlan';

const FAR = [6, 17] as const; // times its own height off at which the next drawing of it does
const UNCUT = 1e6;
/** The stair's stone at one lightness, and how far each of what is cut out of it is drawn to its colour: those that came of a browner stone than what they are let into looked like flesh beside it (2027-01-02). */
const STONE_OF = [1.0, 0.97, 1.07] as const;
const STONY: Partial<Record<SculptId, number>> = { hypnos_head: 0.72, stair_titan: 0.4, great_hand: 0.4, dreamer_king: 0.4, dreamer_lady: 0.4, dreamer_clerk: 0.4, lamp_sleeper: 0.5, lamp_bearer: 0.35, temple_front: 0.25, gate_oaks: 0.35 };

/** What each is cut of, in the world's own picture of it, the metres of a tile (the steps' are two) and how deep its grain is; nothing: bronze, and a bed. */
type Cut = readonly [kind: TextureKind, metres: number, deep: number];
export const OF_STONE: Cut = ['rock', 2, 0.02];
export const GRAIN: Partial<Record<SculptId, Cut | null>> = { gate_oaks: ['bark', 2.6, 0.014], sleep_censer: null, adrift_bed: null, adrift_fourposter: null, hypnos_head: ['rock', 1.2, 0.01], dreamer_king: ['rock', 1.2, 0.008], dreamer_lady: ['rock', 1.2, 0.008], dreamer_clerk: ['rock', 1.2, 0.008], lamp_bearer: ['rock', 1.2, 0.008], lamp_sleeper: ['rock', 1.2, 0.008] };

interface Kind {
  id: SculptId;
  of: { s: Statue; level: number }[];
  /** Half of its breadth and height, about which it is looked for in the picture. */
  tall: number;
  meshes: THREE.InstancedMesh[] | null;
}

const [matrix, turn, tip, where, size, eulers] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Euler()];
const NO_SIZE = new THREE.Matrix4().makeScale(0, 0, 0); // (what is drawn of a sculpture for the card to have it before it is seen)
const [frustum, seen, ball] = [new THREE.Frustum(), new THREE.Matrix4(), new THREE.Sphere()];

/** Where one of them is now. */
export function statueAt(s: Statue, time: number, walked: readonly number[], into: THREE.Matrix4): THREE.Matrix4 {
  where.set(s.x, s.y, s.z);
  eulers.set(0, s.yaw, 0, 'YXZ');
  const m = s.moves;
  if (m?.as === 'adrift') {
    const t = time * 0.06 + m.seed * 30;
    where.add(size.set(1.6 * Math.sin(t * 0.9), 1.3 * Math.sin(t * 1.3 + 2), 1.6 * Math.cos(t * 0.7)));
    eulers.set(0.24 * Math.sin(t * 0.8 + 1), s.yaw + time * (0.02 + 0.02 * m.seed) * (m.seed > 0.5 ? 1 : -1), 0.28 * Math.sin(t * 0.63 + 4), 'YXZ');
  } else if (m?.as === 'stone') { // as shaders/gallery.ts has its stone go
    const k = (n: number): number => { const v = m.of.seed * n; return v - Math.floor(v); };
    const L = Math.min(1, Math.max(0, ((walked[m.hall] ?? 0) - m.of.from) / m.of.takes));
    const go = L * L * (3 - 2 * L);
    where.add(size.set((k(13) - 0.5) * 0.9 * go * m.of.reach, (0.85 + (k(31.7) - 0.45) * 0.8) * go * m.of.reach * 0.6, (k(53.9) - 0.5) * 0.9 * go * m.of.reach));
    const t = time * 0.1 * go;
    const side = s.twin?.[0] ?? 1; // (two back to back turn as one)
    eulers.set(side * (go * (k(17.3) - 0.3) * 1.5 + 0.2 * Math.sin(t)), s.yaw + go * (k(7) - 0.5) * 2 + t, side * go * (k(3) - 0.5) * 1.6, 'YXZ');
  }
  turn.setFromEuler(eulers);
  if (s.twin) where.add(size.set(0, 0, s.twin[1]).applyQuaternion(turn));
  if (m?.as === 'swings') {
    const [x, y, z] = movedPoint([s.x, s.y, s.z], m.by, time);
    where.set(x, y, z);
    const a = m.by.axis!;
    turn.premultiply(tip.setFromAxisAngle(size.set(a[0], a[1], a[2]), (m.by.swing ?? 0) * Math.sin((m.by.rate ?? 1.2) * time + (m.by.phase ?? 0))));
  }
  return into.compose(where, turn, size.set(...s.size));
}

/** A chain hanging `long` metres from where it is held, a link to every hand's breadth, each turned across the last. */
function chain(long: number): THREE.BufferGeometry {
  const link = 0.15, n = Math.ceil(long / link);
  const all: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) all.push(new THREE.TorusGeometry(0.045, 0.014, 4, 8).scale(0.8, 2, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(0, -(i + 0.5) * link, 0));
  const geo = mergeGeometries(all)!;
  geo.setAttribute('aAo', new THREE.Float32BufferAttribute(new Float32Array(geo.getAttribute('position').count).fill(0.8), 1));
  return geo;
}

export function createStatues(group: THREE.Object3D, shared: GulfUniforms, d: DungeonLayout, plan: GulfPlan, gallery: Gallery): { update(f: GulfFrame): void; readonly all: readonly Statue[] } {
  const all = statuesPlan(d, plan, gallery.plans);
  const kinds = new Map<SculptId, Kind>();
  for (const s of all) {
    let k = kinds.get(s.id);
    if (!k) kinds.set(s.id, (k = { id: s.id, of: [], tall: 1, meshes: null }));
    k.of.push({ s, level: -1 });
  }

  const dressed = (skin: THREE.Texture, stony = 0, cut: Cut | null = null): THREE.ShaderMaterial => new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, ...shared, uSkin: { value: skin }, uGrain: { value: createTexture(cut?.[0] ?? 'rock', 1) }, uGrainOf: { value: new THREE.Vector4(1 / (cut?.[1] ?? 2), 1 / brightOf(cut?.[0] ?? 'rock'), cut ? 0.8 : 0, cut?.[2] ?? 0) }, uStony: { value: new THREE.Vector4(...STONE_OF, stony) }, uFade: { value: 58 }, uFireTone: { value: new THREE.Vector3(1, 0.5, 0.2) } },
    vertexShader: CARVED_VERT, fragmentShader: CARVED_FRAG,
  });

  // the chains the censers swing on
  const bronze = new THREE.DataTexture(new Uint8Array([120, 88, 46, 255]), 1, 1);
  bronze.needsUpdate = true;
  const iron = dressed(bronze);
  const chains = all.flatMap((s) => {
    if (s.moves?.as !== 'swings') return [];
    const [px, py, pz] = s.moves.by.pivot;
    const geo = chain(py - s.y - SLUMBER.censers.tall * s.size[1]);
    geo.setAttribute('aFire', new THREE.InstancedBufferAttribute(new Float32Array([s.fire!.x, s.fire!.y, s.fire!.z, s.fire!.power]), 4));
    geo.setAttribute('aMore', new THREE.InstancedBufferAttribute(new Float32Array([1, 0, 0, UNCUT]), 4));
    const mesh = new THREE.InstancedMesh(geo, iron, 1);
    mesh.frustumCulled = false;
    group.add(mesh);
    return [{ mesh, by: s.moves.by, at: new THREE.Vector3(px, py, pz) }];
  });

  // the stone that is not cut yet, where a sculpture that holds a body off has not been read
  const standing = all.filter((s) => s.block);
  const grey = new THREE.DataTexture(new Uint8Array([122, 120, 126, 255]), 1, 1);
  grey.needsUpdate = true;
  const stone = block(0.03);
  const points = stone.getAttribute('position').count;
  stone.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(points * 2), 2));
  stone.setAttribute('aAo', new THREE.BufferAttribute(new Float32Array(points).fill(0.9), 1));
  stone.setAttribute('aFire', new THREE.InstancedBufferAttribute(new Float32Array(standing.length * 4), 4));
  stone.setAttribute('aMore', new THREE.InstancedBufferAttribute(new Float32Array(standing.flatMap(() => [1, 0, 0, UNCUT])), 4));
  const uncut = new THREE.InstancedMesh(stone, dressed(grey, 1, OF_STONE), standing.length);
  uncut.name = 'uncut';
  uncut.frustumCulled = false;
  uncut.visible = false;
  group.add(uncut);
  function leave(s: Statue): void {
    const [half, high, deep] = s.block!;
    eulers.set(0, s.yaw, 0, 'YXZ');
    uncut.setMatrixAt(uncut.count++, matrix.compose(where.set(s.x, s.y + high / 2, s.z), turn.setFromEuler(eulers), size.set(half * 2, high, deep * 2)));
    uncut.instanceMatrix.needsUpdate = true;
  }

  function make(k: Kind): THREE.InstancedMesh[] | null {
    const sculpt = k.meshes ? null : sculptOf(k.id);
    if (!sculpt) return k.meshes;
    const material = dressed(sculpt.skin, STONY[k.id] ?? 0, GRAIN[k.id] === undefined ? OF_STONE : GRAIN[k.id]);
    material.name = `carved:${k.id}`;
    k.meshes = sculpt.lods.slice(0, k.id.startsWith('adrift_') ? 2 : 3).map((l) => { // (a bed's posts are thin: the third of them has lost them)
      const geo = sculptGeometry(l);
      geo.computeBoundingSphere();
      k.tall = Math.max(k.tall, geo.boundingSphere!.radius);
      for (const name of ['aFire', 'aMore']) geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(k.of.length * 4), 4).setUsage(THREE.DynamicDrawUsage));
      const mesh = new THREE.InstancedMesh(geo, material, k.of.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      group.add(mesh);
      return mesh;
    });
    return k.meshes;
  }

  return {
    all,
    update({ eye, time, lens, wants }) {
      uncut.count = 0;
      for (const c of chains) {
        c.mesh.visible = wants(c.mesh) || c.at.distanceTo(eye) < 60;
        const a = c.by.axis!;
        turn.setFromAxisAngle(size.set(a[0], a[1], a[2]), (c.by.swing ?? 0) * Math.sin((c.by.rate ?? 1.2) * time + (c.by.phase ?? 0)));
        c.mesh.setMatrixAt(0, matrix.compose(c.at, turn, size.set(1, 1, 1)));
        c.mesh.instanceMatrix.needsUpdate = true;
      }
      frustum.setFromProjectionMatrix(seen.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse));
      for (const k of kinds.values()) {
        const meshes = make(k);
        if (!meshes) {
          for (const { s } of k.of) if (s.block) leave(s);
          continue;
        }
        const counts = meshes.map(() => 0);
        for (const o of k.of) {
          const { s } = o;
          const big = Math.max(...s.size.map(Math.abs)) * k.tall;
          const far = Math.hypot(s.x - eye.x, s.y + big * 0.7 - eye.y, s.z - eye.z);
          if (far > 34 + big * 14) continue;
          ball.center.set(s.x, s.y + big * 0.7, s.z);
          ball.radius = big * 1.5 + (s.moves ? 3 + (s.moves.as === 'stone' ? s.moves.of.reach : 0) : 0);
          if (!frustum.intersectsSphere(ball)) continue;
          const times = far / (big * 1.6);
          let l = times < FAR[0] ? 0 : times < FAR[1] ? 1 : 2;
          if (o.level >= 0 && Math.abs(o.level - l) === 1 && Math.abs(times / FAR[Math.min(o.level, l) as 0 | 1] - 1) < 0.1) l = o.level; // (on the line between two it keeps the one it has)
          o.level = l = Math.min(l, meshes.length - 1);
          const [mesh, i] = [meshes[l]!, counts[l]!++];
          mesh.setMatrixAt(i, statueAt(s, time, gallery.walked, matrix));
          const [fire, more] = [mesh.geometry.getAttribute('aFire') as THREE.InstancedBufferAttribute, mesh.geometry.getAttribute('aMore') as THREE.InstancedBufferAttribute];
          fire.setXYZW(i, s.fire?.x ?? 0, s.fire?.y ?? 0, s.fire?.z ?? 0, s.fire?.power ?? 0);
          more.setXYZW(i, s.lift, s.y, s.foot ?? 0, s.cut ?? UNCUT);
        }
        meshes.forEach((mesh, l) => {
          if (wants(mesh) && counts[l] === 0) mesh.setMatrixAt(counts[l]!++, NO_SIZE);
          mesh.count = counts[l]!;
          mesh.visible = mesh.count > 0;
          mesh.instanceMatrix.needsUpdate = true;
          for (const name of ['aFire', 'aMore']) (mesh.geometry.getAttribute(name) as THREE.InstancedBufferAttribute).needsUpdate = true;
        });
      }
      uncut.visible = uncut.count > 0;
    },
  };
}
