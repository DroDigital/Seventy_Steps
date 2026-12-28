/**
 * The pedestals that come up through the floor (2026-12-24, Phase 20c; marked ground with the look `pedestal`, data/moves.ts): where a mark of the
 * Ancient Ones' bursts, one six-sided stone of their line stands up out of the floor, its sides cut with worn signs in no script, and goes
 * back down into it. "gigantic hieroglyphed pedestals more hexagonal than otherwise" (Through the Gates of the Silver Key). Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Game } from '../systems/components';
import type { Rgb } from './palette';
import { casting } from './moonShadow';
import { createWorldMaterial } from './worldMaterial';

export const PEDESTALS = {
  pool: 14,
  times: [0.16, 0.85, 0.7] as const, // seconds: it is up, it stands, it goes back
  wide: 0.86, // of its mark's radius, corner to middle
  tall: [1.3, 0.75] as const, // metres: its least, and what each metre of the mark's radius adds
  stone: [0.46, 0.53, 0.5] as Rgb, // (greenish black, as the one that is fought: the rock's own picture darkens it by half again)
  sign: [0.05, 0.07, 0.07] as Rgb,
  worn: [0.68, 0.74, 0.7] as Rgb, // its edges and its top, where it is worn
} as const;

const [RISE, STAND, SINK] = PEDESTALS.times;
export const pedestalLifespan = RISE + STAND + SINK;
/** How far out of the floor it is (0 under, 1 whole) `age` seconds after its mark burst: up in a blow, a hair too far, and slowly down. */
export function pedestalUpAt(age: number): number {
  if (age <= 0) return 0;
  if (age < RISE) return 1.05 * (1 - (1 - age / RISE) ** 3);
  if (age < RISE + STAND) return 1 + 0.05 * Math.exp(-(age - RISE) * 14);
  const t = Math.min(1, (age - RISE - STAND) / SINK);
  return 1 - t * t * (3 - 2 * t);
}

/** `geo` in one colour, or in its own by height (`edge`: the rows at its top and foot are worn). */
function dyed(geo: THREE.BufferGeometry, c: Rgb, edge?: Rgb): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.getAttribute('position');
  const colours = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) colours.set(edge && pos.getY(i) > 0.93 ? edge : c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return g;
}

/** A stone one unit high and one from its middle to its corners, standing on the origin: the shaft, a worn lip, and three rows of signs on each side. */
export function pedestalGeometry(): THREE.BufferGeometry {
  const parts = [
    dyed(new THREE.CylinderGeometry(0.9, 0.97, 0.9, 6, 3).translate(0, 0.45, 0), PEDESTALS.stone, PEDESTALS.worn),
    dyed(new THREE.CylinderGeometry(0.96, 1, 0.1, 6, 1).translate(0, 0.95, 0), PEDESTALS.stone, PEDESTALS.worn),
  ];
  const sign = (side: number, row: number, col: number, k: number): void => { // two or three strokes, never the same twice
    for (let s = 0; s < 2 + (k % 2); s++) {
      const [long, turn] = [0.13 + 0.05 * ((k * 7 + s * 3) % 3), (((k * 5 + s * 4) % 7) / 7) * Math.PI];
      const g = new THREE.PlaneGeometry(0.042, long).rotateZ(turn);
      g.translate((col - 1) * 0.27 + 0.05 * (((k + s * 2) % 3) - 1), 0, 0);
      g.rotateX(-0.067); // (the sides lean in as they go up)
      g.translate(0, 0.2 + row * 0.24, 0.822 - 0.062 * (0.2 + row * 0.24) + 0.012); // (just off the side, whose middle is nearer than its corners)
      parts.push(dyed(g.rotateY((side + 0.5) * (Math.PI / 3)), PEDESTALS.sign));
    }
  };
  for (let side = 0; side < 6; side++) for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) if ((side * 5 + row * 3 + col * 7) % 5) sign(side, row, col, side * 9 + row * 3 + col);
  return mergeGeometries(parts)!;
}

interface Stone { x: number; y: number; z: number; tall: number; born: number; mesh: THREE.Mesh }

export interface StrikePedestals {
  update(time: number): void;
}

export function createStrikePedestals(scene: THREE.Scene, g: Game): StrikePedestals {
  let geometry: THREE.BufferGeometry | undefined; // made when the first rises, not as the world loads
  let material: THREE.ShaderMaterial | undefined;
  const meshes: THREE.Mesh[] = [];
  const live: Stone[] = [];
  const meshFor = (): THREE.Mesh | undefined => {
    const idle = meshes.find((m) => !m.visible);
    if (idle || meshes.length >= PEDESTALS.pool) return idle;
    geometry ??= pedestalGeometry();
    material ??= createWorldMaterial({ texture: 'rock', uvScale: [2, 1], vertexColors: true, seed: 23 });
    const m = casting(new THREE.Mesh(geometry, material));
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    meshes.push(m);
    return m;
  };

  g.events.on('Erupted', ({ at, radius, look }) => {
    if (look !== 'pedestal') return;
    const mesh = meshFor();
    if (!mesh) return;
    const tall = PEDESTALS.tall[0] + radius * PEDESTALS.tall[1] + Math.random() * 0.4;
    mesh.visible = true;
    mesh.scale.set(radius * PEDESTALS.wide, tall, radius * PEDESTALS.wide);
    mesh.rotation.y = Math.random() * Math.PI;
    live.push({ x: at.x, y: at.y, z: at.z, tall, born: NaN, mesh });
  });

  return {
    update(time) {
      for (let i = live.length - 1; i >= 0; i--) {
        const s = live[i]!;
        if (Number.isNaN(s.born)) s.born = time;
        const age = time - s.born;
        if (age > pedestalLifespan) {
          s.mesh.visible = false;
          live.splice(i, 1);
          continue;
        }
        s.mesh.position.set(s.x, s.y - s.tall * (1.02 - pedestalUpAt(age)), s.z);
      }
    },
  };
}
