/**
 * What grows on the tall man only (round 98): the investigator's figure, and out of the coat a mass of
 * tentacles, spare eyes and a mouth. They writhe. The investigator himself is not this. Render only.
 */

import * as THREE from 'three';
import type { Figure } from './figures';
import { opening, setOn, type Opening } from './finaleEyes';
import type { Rgb } from './palette';
import { createTubeGeometry } from './tentacleMesh';
import { createWorldMaterial } from './worldMaterial';

const STEPS = 40; // (9 by 5 until 2026-12-25: the films come close)
const SIDES = 10;
const FLESH: Rgb = [0.32, 0.07, 0.12];
const WET: Rgb = [0.62, 0.18, 0.28];

/** Which joint a limb is grown from, in the same order as `LIMBS`: it stays on the coat when he flinches. */
const JOINT = ['chest', 'chest', 'torso', 'torso', 'armR', 'armL', 'armR', 'armL', 'body', 'body', 'body', 'head', 'head', 'head'] as const;

/** Where a limb erupts, in the figure's space, which way it grows, and how long and thick it is. */
const LIMBS: readonly (readonly [number, number, number, number, number, number, number, number, number, number])[] = [
  [0, 1.32, -0.12, -0.35, 0.85, 0.55, 1.75, 0.055, 1.2, 1.3],
  [0.04, 1.26, -0.14, 0.42, 0.78, 0.55, 1.55, 0.048, 2.4, 1.1],
  [-0.1, 1.16, -0.12, -0.72, 0.5, 0.4, 1.4, 0.044, 3.1, 1.5],
  [0.12, 1.08, -0.1, 0.78, 0.38, 0.42, 1.25, 0.04, 4.2, 0.9],
  [-0.2, 1.47, 0, -0.9, 0.42, 0.28, 1.15, 0.04, 5.0, 1.4],
  [0.2, 1.47, 0, 0.88, 0.48, 0.22, 1.2, 0.038, 5.7, 1.2],
  [-0.2, 1.08, 0.04, -0.32, -0.12, 0.92, 0.9, 0.03, 6.3, 1.6],
  [0.2, 1.06, 0.03, 0.38, -0.18, 0.88, 0.95, 0.028, 7.1, 1.35],
  [-0.1, 0.7, -0.05, -0.28, -0.8, -0.35, 1.0, 0.036, 8.2, 1.0],
  [0.12, 0.68, -0.04, 0.22, -0.82, -0.3, 1.1, 0.038, 8.8, 0.85],
  [0, 0.76, 0.1, 0.08, -0.3, 0.9, 0.72, 0.026, 9.4, 1.7],
  [-0.06, 1.7, 0.08, -0.18, 0.5, 0.8, 0.55, 0.016, 10.1, 2.0],
  [0.07, 1.68, 0.09, 0.22, 0.38, 0.84, 0.5, 0.015, 10.6, 1.8],
  [0, 1.6, 0.12, 0.04, -0.12, 1, 0.45, 0.018, 11.2, 2.2],
];

/** The spare eyes: the joint each goes with, where it opens on the coat or the face, and its size. */
const EYES: readonly (readonly ['head' | 'chest' | 'torso', number, number, number])[] = [
  ['head', -0.047, 1.575, 0.014],
  ['head', 0.052, 1.59, 0.012],
  ['chest', -0.15, 1.4, 0.021],
  ['chest', 0.13, 1.37, 0.019],
  ['chest', 0.09, 1.46, 0.012],
  ['torso', 0.125, 1.24, 0.017],
];
const MAW = { x: -0.085, y: 1.325, r: 0.03 };
const RESTLESS = 0.8; // how often a second an eye looks elsewhere

/** A limb's UVs in metres, its skin the same on either side of the seam. */
function metres(tube: THREE.BufferGeometry, length: number, thick: number): void {
  const uv = tube.getAttribute('uv');
  for (let i = 0; i <= STEPS; i++) for (let j = 0; j < SIDES; j++) uv.setXY(i * SIDES + j, Math.abs((2 * j) / SIDES - 1) * thick * 3, (i / STEPS) * length);
}

interface Limb {
  mesh: THREE.Mesh;
  length: number;
  thick: number;
  seed: number;
  rate: number;
}

export interface Growth {
  writhe(time: number, grown: number): void;
}

const ease = (x: number): number => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** What it is made of: the world's own materials, or a film's (render/film/setCourt.ts), whose UVs count metres. */
export interface GrowthLook {
  flesh: THREE.ShaderMaterial;
  eye: THREE.ShaderMaterial;
  dark: number; // the share of its colour it has
}

/** Tentacles, spare eyes and a mouth, hung on the joints they break out of. `grown` is 0 shut in the coat, 1 out. */
export function attachGrowth(f: Figure, look?: GrowthLook): Growth {
  const flesh = look?.flesh ?? createWorldMaterial({ texture: 'flesh', uvScale: [1.2, 2.2], vertexColors: true, vary: 0.4, seed: 4, character: 'creature' });
  const eyeMat = look?.eye ?? createWorldMaterial({ texture: 'cloth', vertexColors: true, emissive: 0.3, character: 'creature' });
  const up = new THREE.Vector3(0, 1, 0);
  const dir = new THREE.Vector3();
  const at = new THREE.Vector3();
  const inv = new THREE.Matrix4();
  f.root.updateMatrixWorld(true);
  const pin = (joint: THREE.Object3D, x: number, y: number, z: number): THREE.Vector3 => at.set(x, y, z).applyMatrix4(inv.copy(joint.matrixWorld).invert());
  const limbs: Limb[] = LIMBS.map((spec, i) => {
    const [x, y, z, dx, dy, dz, length, thick, seed, rate] = spec;
    const joint = f[JOINT[i]] ?? f.torso;
    const anchor = new THREE.Group();
    anchor.position.copy(pin(joint, x, y, z));
    anchor.quaternion.setFromUnitVectors(up, dir.set(dx, dy, dz).normalize());
    const mesh = new THREE.Mesh(createTubeGeometry(STEPS, SIDES), flesh);
    mesh.frustumCulled = false;
    if (look) metres(mesh.geometry, length, thick);
    anchor.add(mesh);
    joint.add(anchor);
    return { mesh, length, thick, seed, rate };
  });
  const share = look ? look.dark * 1.5 : 1;
  const set = (o: Opening, joint: 'head' | 'chest' | 'torso', x: number, y: number): Opening => {
    if (!f.skin || !setOn(f.skin, o.root, joint, x, y)) (f[joint] ?? f.torso).add(o.root);
    return o;
  };
  const eyes = EYES.map(([joint, x, y, size], i) => set(opening(size, flesh, eyeMat, share, i * 1.7), joint, x, y));
  const maw = set(opening(MAW.r, flesh, eyeMat, share, 3, true), 'torso', MAW.x, MAW.y);

  const pose = (limb: Limb, time: number, out: number): void => {
    const dark = look?.dark ?? 1;
    const pos = limb.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    const col = limb.mesh.geometry.getAttribute('color') as THREE.BufferAttribute;
    const length = limb.length * out;
    for (let i = 0; i <= STEPS; i++) {
      const s = i / STEPS;
      const amp = 0.22 * s * limb.length * out;
      const wx = Math.sin(s * 6.2 - time * limb.rate + limb.seed) * amp;
      const wz = Math.cos(s * 4.1 - time * limb.rate * 0.75 + limb.seed * 1.7) * amp * 0.65;
      const curl = Math.pow(Math.max(0, (s - 0.72) / 0.28), 2) * 0.28 * length;
      const ring = 1 + 0.07 * Math.sin(s * limb.length * 90); // (it is ringed as a worm is)
      const rad = Math.max(0.003, limb.thick * Math.pow(1 - s, 0.8) * (0.4 + 0.6 * out) * ring);
      const band = dark * (0.62 + 0.24 * Math.sin(s * 28 + limb.seed) + 0.14 * Math.sin(s * 71 + limb.seed * 3));
      const wet = 0.65 * dark * s;
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const n = i * SIDES + j;
        pos.setXYZ(n, Math.cos(a) * rad + wx, s * length - curl, Math.sin(a) * rad + wz);
        col.setXYZ(n, FLESH[0] * band + WET[0] * wet, FLESH[1] * band + WET[1] * wet, FLESH[2] * band + WET[2] * wet);
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    limb.mesh.geometry.computeVertexNormals();
  };

  return {
    writhe(time, grown) {
      for (const limb of limbs) {
        const out = ease((grown - (limb.seed % 1) * 0.28) / 0.62);
        limb.mesh.visible = out > 0.02;
        if (limb.mesh.visible) pose(limb, time, out);
      }
      const out = look ? grown : 1; // (in the world he has them open from the first)
      eyes.forEach((eye, i) => {
        const woken = ease((out - 0.05 * i) / 0.3);
        const phase = (time * 0.31 + i * 0.37) % 1;
        const blink = phase > 0.94 ? Math.sin(((phase - 0.94) / 0.06) * Math.PI) : 0;
        const [step, on] = [Math.floor(time * RESTLESS + i * 0.61), (time * RESTLESS + i * 0.61) % 1];
        const glance = (n: number, k: number): number => Math.sin(n * 12.9898 + i * 78.233 + k * 37.7) * 0.34;
        const aim = (k: number): number => glance(step - 1, k) + (glance(step, k) - glance(step - 1, k)) * ease(on / 0.12);
        eye.root.scale.setScalar(Math.max(0.001, ease(out / 0.12)));
        eye.part(woken * (1 - blink), [aim(0), 0.5 * aim(1)]);
      });
      maw.root.scale.setScalar(Math.max(0.001, ease(out / 0.2)));
      maw.part((0.35 + 0.5 * (0.5 + 0.5 * Math.sin(time * 0.65))) * ease(grown));
    },
  };
}
