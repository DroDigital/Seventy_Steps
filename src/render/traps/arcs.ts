/**
 * An arc that jumps (2026-12-31): jagged strands from one place to another, thrown anew many times a second, forking; each a pair of thin crossed bands, bright, thinning
 * toward its forks. For a machine's discharge (render/traps/jets.ts). Render only.
 */

import * as THREE from 'three';
import type { Rgb } from '../palette';
import { lightOf, mesh } from './kit';

export interface Arcs { mesh: THREE.Mesh; throwIt(from: THREE.Vector3, to: THREE.Vector3, wide: number, thick: number, floor?: number): void; light(k: number): void; drop(): void }

export function createArcs(strands: number, joints: number, core: Rgb, edge: Rgb): Arcs {
  const faces = strands * joints * 2; // quads
  const [at, col] = [new Float32Array(faces * 18), new Float32Array(faces * 18)];
  const g = new THREE.BufferGeometry();
  const [pos, tone] = [new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage), new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage)];
  g.setAttribute('position', pos);
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(at.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(faces * 12), 2));
  g.setAttribute('color', tone);
  const m = lightOf(1);
  m.side = THREE.DoubleSide;
  const body = mesh(g, m);
  body.castShadow = false;
  body.frustumCulled = false;
  const [way, side, up, a, b, p] = Array.from({ length: 6 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  const any = (): number => Math.random() * 2 - 1;
  let k = 0;
  const quad = (u: THREE.Vector3, r0: number, r1: number, c: Rgb): void => {
    for (const [q, s] of [[a, -r0], [a, r0], [b, r1], [a, -r0], [b, r1], [b, -r1]] as const) {
      p.copy(q).addScaledVector(u, s);
      at.set([p.x, p.y, p.z], k);
      col.set(c, k);
      k += 3;
    }
  };
  return {
    mesh: body,
    throwIt(from, to, wide, thick, floor) {
      way.subVectors(to, from);
      const long = way.length();
      way.normalize();
      side.set(way.z, 0, -way.x).normalize();
      up.crossVectors(way, side);
      k = 0;
      for (let s = 0; s < strands; s++) {
        const fork = s % 3 === 2; // it leaves the way it came with, and ends in the air
        const [begin, end] = fork ? [0.1 + 0.4 * Math.random(), 0.65 + 0.35 * Math.random()] : [0, 1];
        const [bx, by] = [any() * wide * 0.5, any() * wide * 0.5];
        const down = floor !== undefined && fork ? floor - from.y : undefined; // a fork finds the floor, if there is one
        const r = thick * (fork ? 0.45 : s ? 0.75 : 1.1);
        a.copy(from).addScaledVector(way, long * begin);
        if (fork) a.addScaledVector(side, any() * wide * 0.3).addScaledVector(up, any() * wide * 0.25);
        for (let j = 1; j <= joints; j++) {
          const t = begin + ((end - begin) * j) / joints;
          const belly = fork ? 1 : Math.sin(Math.PI * t) ** 0.7;
          b.copy(from).addScaledVector(way, long * t).addScaledVector(side, belly * (bx * Math.sin(Math.PI * t) + any() * wide * 0.17)).addScaledVector(up, belly * (by * Math.sin(Math.PI * t) + any() * wide * 0.17));
          if (down !== undefined) b.y += (down - (b.y - from.y)) * (j / joints) ** 1.6;
          const [r0, r1] = [r * (fork ? 1 - (j - 1) / joints : 1), r * (fork ? 1 - j / joints : 1)];
          quad(side, r0, r1, s ? edge : core);
          quad(up, r0, r1, s ? edge : core);
          a.copy(b);
        }
      }
      pos.needsUpdate = tone.needsUpdate = true;
    },
    light: (v) => { body.visible = v > 0.01; m.uniforms.uEmissive!.value = v; },
    drop: () => m.dispose(),
  };
}
