/**
 * "dark, shapeless, undreamed dreams" (2027-01-02; data/gulf.ts): as great as houses and as hills, darker than the dark they hang in, always about to be something; now and then a thought glimmers in one of
 * them and comes to nothing, and for a moment one sees how near they stand. Render only.
 */

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { hash2 } from '../../core/rng';
import { GULF, shownAt } from '../../data/gulf';
import { DREAM_FRAG, DREAM_VERT } from '../shaders/gulf';
import { over, rows, unseen } from './batch';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

/** How bright the thought in one of them is: it swells, flickers and is gone, once in each of its `GULF.dreams.thought` seconds, at a moment of its own. */
export function thoughtAt(seed: number, time: number): { bright: number; where: number } {
  const every = GULF.dreams.thought * (0.8 + 0.5 * seed);
  const t = time / every + seed * 7;
  const [k, at] = [Math.floor(t), (t - Math.floor(t)) * every];
  const from = hash2(k, Math.floor(seed * 1e4), 31) * (every - 4.6);
  const u = (at - from) / 4.5;
  if (u <= 0 || u >= 1) return { bright: 0, where: 0 };
  const swell = Math.sin(u * Math.PI) ** 2;
  return { bright: swell * (0.62 + 0.38 * Math.sin(at * 9 + seed * 40) * Math.sin(at * 5.3)) * (0.5 + 0.5 * hash2(k, Math.floor(seed * 1e4), 37)), where: hash2(k, Math.floor(seed * 1e4), 41) };
}

export function createDreams(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void } {
  const ball = mergeVertices(new THREE.IcosahedronGeometry(1, 26).deleteAttribute('uv').deleteAttribute('normal'));
  const r = rows(ball, plan.dreams.length);
  const [at, own] = [r.row('aAt', 4), r.row('aOwn', 4)];
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uTurn: { value: GULF.dreams.turn }, uGlow: { value: GULF.dreams.glow.map((c) => new THREE.Vector3(...c)) } },
    vertexShader: DREAM_VERT, fragmentShader: DREAM_FRAG, depthWrite: true, ...over(),
  });
  const mesh = new THREE.Mesh(r.geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -20;
  group.add(mesh);
  const order = plan.dreams.map((d) => ({ d, far: 0 }));
  return {
    update({ eye, share, time, wants }) {
      const seen = shownAt(GULF.dreams.shown, share), wanted = wants(mesh);
      for (const o of order) o.far = Math.hypot(o.d.x - eye.x, o.d.y - eye.y, o.d.z - eye.z);
      order.sort((p, q) => q.far - p.far);
      order.forEach(({ d }, i) => {
        const drift = time * 0.013 + d.seed * 9;
        const { bright, where } = thoughtAt(d.seed, time);
        at.setXYZW(i, d.x + 5 * Math.sin(drift * 1.3), d.y + 4 * Math.sin(drift), d.z + 5 * Math.cos(drift * 0.9), d.size);
        own.setXYZW(i, d.seed, seen, bright, where);
      });
      r.done(seen > 0.01 ? order.length : unseen(at, wanted));
    },
  };
}
