/**
 * What was sculpted among the plants (2027-01-01; data/stands.ts; docs/FLORA.md, "What was sculpted"): one batch to each of its three drawings, whoever placed it: the plantings their croziers and sea-lilies
 * (render/planting/), a chunk's plan its crags and logs (render/worldScene.ts). It wears the Studio's own picture in the world's own material, so the moon, the lamps, the lantern, its shadow, the snow, the wet
 * and the mist lie on it as on the stone beside it. Each is read from its file when the first of it is placed, and is there when it has come.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { isStand, STANDING, standDef, type StandDef, type StandId } from '../../data/stands';
import { MATERIAL } from '../../data/fxTuning';
import type { Prop } from '../../world/props';
import { casting } from '../moonShadow';
import { createWorldMaterial } from '../worldMaterial';
import { windAttribute } from '../windKit';
import type { ModelLod } from '../models/modelFormat';
import { loadSculpts, sculptOf } from '../wonders/sculpts';
import { capAt } from './clearings';
import { wayPose } from './ways';

/** One of them, where it stands. */
export interface Stood {
  readonly id: StandId;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tall: number;
  readonly yaw: number;
  /** How it leans with the ground: the way the ground faces there, or nothing. */
  readonly up?: readonly [number, number, number];
  /** 0..1, its own: how light it is, how it takes the wind. */
  readonly seed: number;
}

export interface Stands {
  /** What stands of one owner (a chunk, a tile of a planting), in place of what stood of it before; none takes it away. */
  set(owner: string, of: readonly Stood[]): void;
  update(eye: V3, lens?: THREE.Camera): void;
  /** Where the nearest of each stands, for the photographs. */
  places(id: StandId): readonly V3[];
  dispose(): void;
}

/** Of a chunk's props, those that were sculpted, as they stand, and the rest. */
export function standsOf(props: readonly Prop[]): [sculpted: Stood[], others: readonly Prop[]] {
  const sculpted: Stood[] = [];
  const others = props.filter((p) => {
    if (!isStand(p.form)) return true;
    const def = standDef(p.form);
    sculpted.push({ id: p.form, x: p.x, y: p.y - 0.05 * p.h, z: p.z, tall: p.h / (def.solid?.h ?? 1), yaw: p.yaw, seed: (p.seed % 1000) / 1000 });
    return false;
  });
  return [sculpted, others];
}

const ROOM = 48; // how many a batch begins with room for
const LEVELS = 3;

/** One drawing of one: what the world's material asks of a geometry. */
function geometryOf(l: Pick<ModelLod, 'pos' | 'nrm' | 'uv' | 'ao' | 'bones' | 'index'>, sway: number): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const n = l.pos.length / 3;
  geo.setAttribute('position', new THREE.BufferAttribute(l.pos, 3));
  const normal = new Float32Array(n * 3), colour = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = l.nrm[i * 4 + k]! / 127;
    colour.fill(0.34 + 0.66 * (l.ao[i]! / 255), i * 3, i * 3 + 3); // (its folds and its underside dark)
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colour, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2, true));
  if (sway) {
    const lean = new Float32Array(n), wind = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      const give = l.bones[i * 4]! / 255;
      lean[i] = give * sway;
      wind[i * 4 + 1] = Math.round(give * 90);
    }
    geo.setAttribute('aSway', new THREE.BufferAttribute(lean, 1));
    geo.setAttribute('aWind', windAttribute(wind));
  }
  geo.setIndex(new THREE.BufferAttribute(l.index, 1));
  geo.computeBoundingSphere();
  return geo;
}

interface Kind {
  readonly of: Stood[];
  readonly level: number[]; // the drawing each was last seen in
  meshes: THREE.InstancedMesh[] | null;
}

/** What they wear, those that yield to the wind and those that stand: two programs in all. What their shadows are drawn with is another again, for each has a tint of its own (`standAhead`). */
export const standMaterial = (sway: boolean, coat = 0.35, sheen: NonNullable<StandDef['sheen']> = 'bark'): THREE.ShaderMaterial => {
  const [strength, power, own] = MATERIAL.gloss[sheen] ?? [0, 1, 0];
  return createWorldMaterial({ texture: 'cloth', neutralCloth: true, sculpted: true, gloss: [strength, power, Math.max(own, 0.7)], /* (in its own colour: where the land is wet a smooth swelling shone like brass) */ instanced: true, vertexColors: true, sway, coat, nearFade: true });
};

/** So many of one drawing in one batch: each with its place and its tint, and a shadow in every map. */
function batchOf(geo: THREE.BufferGeometry, material: THREE.Material, room: number): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, material, room);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false; // (each is looked at by itself: `update`)
  mesh.count = 0;
  return casting(mesh);
}

/**
 * A batch of them before any has been read, for what asks for their programs ahead of the menu (render/kindsAhead.ts): made as theirs are made, so that it wears and throws just what they do. (2027-01-02:
 * their shadows had been asked for without the tint, and the first cabbage by the Gardner place stopped the picture while its own were made.)
 */
export function standAhead(sway: boolean): THREE.InstancedMesh {
  const point = { pos: new Float32Array(9), nrm: new Int8Array(12), uv: new Uint16Array(6), ao: new Uint8Array(3), bones: new Uint8Array(12), index: new Uint16Array([0, 1, 2]) };
  return batchOf(geometryOf(point, sway ? 1 : 0), standMaterial(sway), 1);
}

const at = new THREE.Matrix4(), turn = new THREE.Quaternion(), lie = new THREE.Quaternion(), where = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color(), face = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

export function createStands(scene: THREE.Object3D, read: (ids: readonly StandId[]) => Promise<void> = loadSculpts): Stands {
  const owners = new Map<string, readonly Stood[]>();
  const kinds = new Map<StandId, Kind>();
  const asked = new Set<StandId>();
  const frustum = new THREE.Frustum(), seen = new THREE.Matrix4(), ball = new THREE.Sphere();
  let changed = false;

  function gather(): void {
    changed = false;
    for (const k of kinds.values()) {
      k.of.length = 0;
      k.level.length = 0;
    }
    for (const list of owners.values()) for (const s of list) {
      let k = kinds.get(s.id);
      if (!k) kinds.set(s.id, (k = { of: [], level: [], meshes: null }));
      k.of.push(s);
      k.level.push(-1);
      if (!asked.has(s.id)) {
        asked.add(s.id);
        void read([s.id]);
      }
    }
  }

  function meshesOf(id: StandId, k: Kind): THREE.InstancedMesh[] | null {
    const sculpt = k.meshes ? null : sculptOf(id);
    if (!sculpt) return k.meshes;
    const def = standDef(id);
    const material = standMaterial(!!def.sway, def.coat, def.sheen);
    material.uniforms.uMap!.value = sculpt.skin;
    (material.uniforms.uUvScale!.value as THREE.Vector2).set(1, 1);
    material.name = `stand:${id}`;
    k.meshes = sculpt.lods.slice(0, LEVELS).map((l) => batch(geometryOf(l, def.sway ?? 0), material, ROOM));
    return k.meshes;
  }

  function batch(geo: THREE.BufferGeometry, material: THREE.Material, room: number): THREE.InstancedMesh {
    const mesh = batchOf(geo, material, room);
    scene.add(mesh);
    return mesh;
  }

  /** More of them than it has room for: a batch twice as long in its place. */
  function roomier(k: Kind, l: number, need: number): THREE.InstancedMesh {
    const old = k.meshes![l]!;
    scene.remove(old);
    const mesh = batch(old.geometry, old.material as THREE.Material, Math.max(need, old.instanceMatrix.count * 2));
    (mesh.instanceMatrix.array as Float32Array).set(old.instanceMatrix.array); // (this frame it draws what the other did, and from the next on all of them)
    (mesh.instanceColor!.array as Float32Array).set(old.instanceColor!.array);
    old.dispose();
    return (k.meshes![l] = mesh);
  }

  function place(s: Stood, high: number, grown: number, mesh: THREE.InstancedMesh, i: number): void {
    const def = standDef(s.id);
    const way = wayPose(def.realm, s.x, s.z, s.yaw, s.seed, !def.solid);
    turn.setFromAxisAngle(UP, way ? way.yaw : s.yaw);
    if (way?.lean) turn.premultiply(lie.setFromAxisAngle(face.set(way.z, 0, -way.x), way.lean));
    if (s.up) turn.premultiply(lie.setFromUnitVectors(UP, face.set(s.up[0], s.up[1], s.up[2])));
    const scale = (s.tall / high) * grown;
    const low = def.solid ? 1 : Math.min(1, capAt(s.x, s.z) / s.tall); // (what yields goes down about a fight with the growth it stands in)
    at.compose(where.set(s.x, s.y - (def.deep ?? 0) * scale, s.z), turn, size.set(scale * (way?.wide ?? 1), scale * Math.max(0.06, low) * (way?.tall ?? 1), scale * (way?.wide ?? 1)));
    mesh.setMatrixAt(i, at);
    const light = 0.86 + 0.28 * ((s.seed * 7.13) % 1);
    const [r, g, b] = def.tone ?? [1, 1, 1];
    mesh.setColorAt(i, tint.setRGB(light * r, light * g * (0.98 + 0.04 * s.seed), light * b * (1.02 - 0.06 * s.seed)));
  }

  return {
    set(owner, of) {
      if (of.length) owners.set(owner, of);
      else if (!owners.delete(owner)) return;
      changed = true;
    },
    update(eye, lens) {
      if (changed) gather();
      if (lens) frustum.setFromProjectionMatrix(seen.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse));
      for (const [id, k] of kinds) {
        const meshes = meshesOf(id, k);
        if (!meshes) continue;
        const def = standDef(id);
        const counts = meshes.map(() => 0);
        k.of.forEach((s, n) => {
          const far = Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z);
          const reach = Math.min(STANDING.most, Math.max(STANDING.least, s.tall * (def.reach ?? STANDING.reach)));
          if (far > reach) return void (k.level[n] = -1);
          ball.center.set(s.x, s.y + s.tall / 2, s.z);
          ball.radius = s.tall * 1.1;
          if (lens && far > STANDING.least && !frustum.intersectsSphere(ball)) return; // (near, it is kept though it is not looked at: its shadow may be)
          const d = far / s.tall, was = k.level[n]!;
          let l = d < STANDING.near ? 0 : d < STANDING.mid ? 1 : 2;
          if (was >= 0 && was !== l) { // (on the line between two drawings it keeps the one it has)
            const line = Math.min(was, l) === 0 ? STANDING.near : STANDING.mid;
            if (Math.abs(was - l) === 1 && Math.abs(d / line - 1) < STANDING.hold) l = was;
          }
          k.level[n] = l;
          l = Math.min(l, meshes.length - 1);
          const mesh = counts[l]! < meshes[l]!.instanceMatrix.count ? meshes[l]! : null;
          if (!mesh) return void counts[l]!++; // (there is more room in a moment, below)
          place(s, def.high, 1 - Math.max(0, far / reach - STANDING.fade) / (1 - STANDING.fade), mesh, counts[l]!++);
        });
        counts.forEach((c, l) => {
          const room = meshes[l]!.instanceMatrix.count;
          const mesh = c > room ? roomier(k, l, c) : meshes[l]!;
          mesh.count = Math.min(c, room); // (those it had no room for are set down in the next frame)
          mesh.visible = mesh.count > 0;
          mesh.instanceMatrix.needsUpdate = true;
          mesh.instanceColor!.needsUpdate = true;
        });
      }
    },
    places: (id) => [...owners.values()].flat().filter((s) => s.id === id),
    dispose() {
      for (const k of kinds.values()) for (const m of k.meshes ?? []) {
        scene.remove(m);
        m.geometry.dispose();
        m.dispose();
      }
      kinds.clear();
      owners.clear();
    },
  };
}
