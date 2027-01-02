/**
 * What casts, told apart by whether it stands or moves (2026-12-30, asked: "the investigator exhibits anomalous shadow artifacts"). A lamp's map is
 * drawn afresh every few frames (render/lampShadows.ts), which is true of a wall and false of whoever walks: a body a hand's breadth on
 * from where its shadow was drawn stands in that shadow, and lit and dark came and went on it with every frame. So what stands is kept in those
 * maps, and what moves is laid over them each frame. Nothing says of itself which it is: a door is a wall till it is opened, a sign swings, a barrel is
 * broken. It is seen here, by whether it lies where it lay. Render only.
 */

import * as THREE from 'three';
import { CASTER_MOTION } from '../data/fxTuning';
import { LAMP_CASTER, LANTERN_CASTER } from './casterScene';

/** Where a thing is, as a ball about it; `r` Infinity: anywhere. */
export interface Ball {
  x: number;
  y: number;
  z: number;
  r: number;
}

export interface SortedCasters {
  /** What the kept maps are drawn of. */
  readonly still: THREE.Scene;
  /** What is laid over them, and where each thing in it is. */
  readonly moving: THREE.Scene;
  readonly balls: readonly Ball[];
  /** Where a thing stood that began to move this frame: the kept maps have it there still. */
  readonly left: readonly Ball[];
}

/** One mesh as it was when last looked at. */
interface Lie {
  mesh: THREE.Mesh;
  at: Float32Array; // its place: as it was drawn into the kept maps while it stands, as it was last frame while it moves
  points: number; // how often its points have been written
  crowd: number; // and its instances' places
}
interface Known {
  lies: Lie[];
  quiet: number; // frames it has lain still since it moved (Infinity: it has not)
}

const { slack, settle, both } = CASTER_MOTION;
const scenes = (name: string): THREE.Scene => {
  const s = new THREE.Scene();
  s.name = name;
  s.matrixWorldAutoUpdate = false; // (its things stand where their own scene has them)
  return s;
};
const ball = new THREE.Sphere();

const [world, one] = [new THREE.Matrix4(), new THREE.Matrix4()];
const middle = new THREE.Vector3();
const ANYWHERE: Ball = { x: 0, y: 0, z: 0, r: Infinity };

/** Where a mesh is, laid as `at` has it. */
function ballOf(mesh: THREE.Mesh, at: ArrayLike<number> = mesh.matrixWorld.elements): Ball {
  const geo = mesh.geometry;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  world.fromArray(at);
  const crowd = mesh as THREE.InstancedMesh;
  if (!crowd.isInstancedMesh) {
    if (!mesh.frustumCulled) return ANYWHERE; // (its points are written as it goes, or laid by its shader: its ball is not to be trusted)
    ball.copy(geo.boundingSphere!).applyMatrix4(world);
    return { x: ball.center.x, y: ball.center.y, z: ball.center.z, r: ball.radius };
  }
  if (crowd.count > CASTER_MOTION.crowd) return ANYWHERE;
  middle.set(0, 0, 0);
  for (let i = 0; i < crowd.count; i++) {
    crowd.getMatrixAt(i, one);
    middle.add(ball.center.setFromMatrixPosition(one.premultiply(world)));
  }
  middle.divideScalar(crowd.count);
  let r = 0;
  for (let i = 0; i < crowd.count; i++) {
    crowd.getMatrixAt(i, one);
    ball.copy(geo.boundingSphere!).applyMatrix4(one.premultiply(world));
    r = Math.max(r, ball.center.distanceTo(middle) + ball.radius);
  }
  return { x: middle.x, y: middle.y, z: middle.z, r };
}

const pointsOf = (m: THREE.Mesh): number => (m.geometry.attributes.position as THREE.BufferAttribute | undefined)?.version ?? 0;
const crowdOf = (m: THREE.Mesh): number => ((m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).instanceMatrix.version * 4096 + (m as THREE.InstancedMesh).count : 0);

/** Whether a mesh is elsewhere than `was` says, by more than `slack` metres at its rim. */
function stirred(l: Lie): boolean {
  const e = l.mesh.matrixWorld.elements;
  if (pointsOf(l.mesh) !== l.points || crowdOf(l.mesh) !== l.crowd) return true;
  const w = l.at;
  if (Math.abs(e[12]! - w[12]!) + Math.abs(e[13]! - w[13]!) + Math.abs(e[14]! - w[14]!) > slack) return true;
  let turned = 0;
  for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) turned = Math.max(turned, Math.abs(e[i]! - w[i]!));
  if (turned === 0) return false;
  const geo = l.mesh.geometry;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  return turned * (geo.boundingSphere!.radius + geo.boundingSphere!.center.length()) > slack;
}

function write(l: Lie): void {
  l.at.set(l.mesh.matrixWorld.elements);
  l.points = pointsOf(l.mesh);
  l.crowd = crowdOf(l.mesh);
}

const FLAMES = (1 << LANTERN_CASTER) | (1 << LAMP_CASTER);
const meshes: THREE.Mesh[] = [];
function gather(o: THREE.Object3D): void {
  if (!o.visible) return;
  if (o.layers.mask & FLAMES && (o as THREE.Mesh).isMesh && (o as THREE.InstancedMesh).count !== 0) meshes.push(o as THREE.Mesh);
  for (const c of o.children) gather(c);
}

export function createCasterMotion(): (casters: THREE.Scene) => SortedCasters {
  const known = new WeakMap<THREE.Object3D, Known>();
  const [still, moving] = [scenes('still-casters'), scenes('moving-casters')];
  const [balls, left]: [Ball[], Ball[]] = [[], []];
  return (casters) => {
    still.children.length = moving.children.length = balls.length = left.length = 0;
    still.onBeforeRender = casters.onBeforeRender; // (the long meshes are cut to what each lens can see: render/streamCulling.ts. None of them moves)
    for (const o of casters.children) {
      meshes.length = 0;
      gather(o);
      if (!meshes.length) continue;
      let k = known.get(o);
      if (!k || k.lies.length !== meshes.length) { // (new, or made otherwise: as it lies now)
        k = { lies: meshes.map((mesh) => ({ mesh, at: new Float32Array(16), points: 0, crowd: 0 })), quiet: k?.quiet ?? Infinity };
        k.lies.forEach(write);
        known.set(o, k);
      }
      let moved = false;
      for (const [i, l] of k.lies.entries()) {
        if (l.mesh !== meshes[i]) l.mesh = meshes[i]!;
        moved = stirred(l) || moved;
      }
      if (moved) {
        if (k.quiet >= settle) for (const l of k.lies) left.push(ballOf(l.mesh, l.at));
        k.quiet = 0;
        k.lies.forEach(write);
      } else k.quiet++;
      if (k.quiet >= settle) still.children.push(o);
      if (k.quiet < settle + both) { // (it is laid over the maps till each of them has it as it lies)
        moving.children.push(o);
        for (const l of k.lies) balls.push(ballOf(l.mesh));
      }
    }
    return { still, moving, balls, left };
  };
}
