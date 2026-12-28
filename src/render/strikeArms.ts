/**
 * The arms of Mother Hydra's children (2026-12-07; marked ground with the look `arms`, data/moves.ts): where a mark bursts, a long webbed
 * arm breaks the water, flails there a moment and goes under again. No bodies: the tale shows the swimmers as "bobbing heads and flailing
 * arms", their "long paws ... webbed", "greyish-green ... though they had white bellies". One low-poly arm, drawn rigid. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Game } from '../systems/components';
import type { Rgb } from './palette';
import { casting } from './moonShadow';
import { createWorldMaterial } from './worldMaterial';

export const ARMS = {
  pool: 12,
  each: 3, // arms to a burst, stood round it at `ring` of its radius: her children are of a man's size, the burst is not
  ring: 0.45,
  times: [0.18, 0.8, 0.45] as const, // seconds: it breaks the water, flails, goes under
  length: [1.5, 0.2] as const, // metres: its least, and what each metre of the mark's radius adds
  flail: [0.5, 9, 0.35] as const, // radians it swings, how fast (radians a second), and how far it leans toward its prey
  hide: [0.3, 0.4, 0.33] as Rgb, // "predominant colour was a greyish-green"
  belly: [0.78, 0.8, 0.74] as Rgb, // "white bellies": the arm's underside and the palm
} as const;

const [EMERGE, HOLD, SINK] = ARMS.times;
export const armsLifespan = EMERGE + HOLD + SINK;
const smooth = (x: number): number => x * x * (3 - 2 * x);
/** How far out of the water it is (0 under, 1 whole) `age` seconds after it broke through. */
export const armUpAt = (age: number): number => (age < 0 ? 0 : age < EMERGE ? smooth(age / EMERGE) : age < EMERGE + HOLD ? 1 : 1 - smooth(Math.min(1, (age - EMERGE - HOLD) / SINK)));

/** `geo` placed and painted: the hide above, the belly's white where it faces -z (the palm's side). */
function piece(geo: THREE.BufferGeometry, at: readonly [number, number, number], rot: readonly [number, number, number] = [0, 0, 0], pale = false): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  g.computeVertexNormals();
  const [n, colours] = [g.getAttribute('normal'), new Float32Array(g.getAttribute('position').count * 3)];
  for (let i = 0; i < n.count; i++) colours.set(pale || n.getZ(i) < -0.45 ? ARMS.belly : ARMS.hide, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

/** An arm one unit long standing on the origin: the forearm, the wrist, a broad palm and four long fingers with the web between them. */
export function armGeometry(): THREE.BufferGeometry {
  const parts = [
    piece(new THREE.CylinderGeometry(0.085, 0.13, 0.62, 6), [0, 0.31, 0]),
    piece(new THREE.SphereGeometry(0.1, 6, 4), [0, 0.63, 0]),
    piece(new THREE.BoxGeometry(0.26, 0.2, 0.07), [0, 0.74, 0]),
  ];
  const tips: [number, number][] = [];
  for (let f = 0; f < 4; f++) {
    const a = (f - 1.5) * 0.3; // the fingers spread
    const [x, y] = [Math.sin(a) * 0.14, 0.82 + Math.cos(a) * 0.1];
    parts.push(piece(new THREE.CylinderGeometry(0.014, 0.03, 0.24, 4), [x + Math.sin(a) * 0.04, y, 0], [0, 0, -a]));
    tips.push([x + Math.sin(a) * 0.14, y + Math.cos(a) * 0.1]);
  }
  for (let f = 0; f < 3; f++) { // the web: a thin sheet from the palm to between each pair of tips, seen from both sides
    const [[ax, ay], [bx, by]] = [tips[f]!, tips[f + 1]!];
    const web = new THREE.BufferGeometry();
    const [px, qx] = [(f - 1.5) * 0.085, (f - 0.5) * 0.085];
    web.setAttribute('position', new THREE.Float32BufferAttribute([px, 0.82, 0, qx, 0.82, 0, ax * 0.9, ay * 0.97, 0, qx, 0.82, 0, bx * 0.9, by * 0.97, 0, ax * 0.9, ay * 0.97, 0, qx, 0.82, 0, px, 0.82, 0, ax * 0.9, ay * 0.97, 0, bx * 0.9, by * 0.97, 0, qx, 0.82, 0, ax * 0.9, ay * 0.97, 0], 3));
    web.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(24).fill(0), 2));
    parts.push(piece(web, [0, 0, 0], [0, 0, 0], true));
  }
  return mergeGeometries(parts)!;
}

interface Arm { x: number; y: number; z: number; yaw: number; born: number; length: number; seed: number; mesh: THREE.Mesh }

export interface StrikeArms {
  update(time: number): void;
}

export function createStrikeArms(scene: THREE.Scene, g: Game): StrikeArms {
  let geometry: THREE.BufferGeometry | undefined; // made when the first rises, not as the world loads
  let material: THREE.ShaderMaterial | undefined;
  const meshes: THREE.Mesh[] = [];
  const live: Arm[] = [];
  const meshFor = (): THREE.Mesh | undefined => {
    const idle = meshes.find((m) => !m.visible);
    if (idle || meshes.length >= ARMS.pool) return idle;
    geometry ??= armGeometry();
    material ??= createWorldMaterial({ texture: 'hide', uvScale: [1, 1], vertexColors: true, seed: 11 });
    material.side = THREE.DoubleSide;
    const m = casting(new THREE.Mesh(geometry, material));
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    meshes.push(m);
    return m;
  };

  g.events.on('Erupted', ({ at, radius, look }) => {
    if (look !== 'arms') return;
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    const turn = Math.random() * Math.PI * 2;
    for (let k = 0; k < ARMS.each; k++) {
      const mesh = meshFor();
      if (!mesh) return;
      const b = turn + (k / ARMS.each) * Math.PI * 2;
      const [x, z] = [at.x + Math.sin(b) * radius * ARMS.ring, at.z + Math.cos(b) * radius * ARMS.ring];
      mesh.visible = true;
      live.push({ x, y: at.y, z, yaw: (me ? Math.atan2(me.x - x, me.z - z) : b) + Math.PI, born: NaN, length: ARMS.length[0] + radius * ARMS.length[1], seed: Math.random() * 10, mesh });
    }
  });

  return {
    update(time) {
      for (let i = live.length - 1; i >= 0; i--) {
        const a = live[i]!;
        if (Number.isNaN(a.born)) a.born = time;
        const age = time - a.born;
        if (age > armsLifespan) {
          a.mesh.visible = false;
          live.splice(i, 1);
          continue;
        }
        const up = armUpAt(age);
        const [swing, rate, lean] = ARMS.flail;
        a.mesh.position.set(a.x, a.y - a.length * (1 - up), a.z);
        a.mesh.scale.setScalar(a.length);
        a.mesh.rotation.set(-lean - Math.sin(age * rate * 0.7 + a.seed) * swing * 0.5, a.yaw, Math.sin(age * rate + a.seed) * swing, 'YXZ'); // the palm toward its prey, clawing at the air
      }
    },
  };
}
