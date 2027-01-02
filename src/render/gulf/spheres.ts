/**
 * "faintly glowing spheres that may have been partly dreamed dreams" (2027-01-02; data/gulf.ts): in each of them is one of the tales' own places, half made out of a mist, and it goes back into the mist before it
 * is whole; a little later another begins there. They hang and bob, turn a little toward whoever comes near, and light up at it. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../../core/rng';
import { GULF, shownAt } from '../../data/gulf';
import { SPHERE_VERT, sphereFrag } from '../shaders/gulf';
import { beforeSeen } from './arrival';
import { over, rows, unseen } from './batch';
import type { GulfFrame, GulfUniforms } from './index';
import type { GulfPlan } from './places';

/** Which dream is in one of them, and how far that has come (0 begun, 1 gone). */
export function dreamIn(seed: number, time: number): { which: number; come: number } {
  const life = GULF.spheres.life * (0.75 + 0.6 * seed);
  const t = time / life + seed * 13 + 3;
  return { which: Math.floor(hash2(Math.floor(t), Math.floor(seed * 1e4), 53) * GULF.halfDreams.length) % GULF.halfDreams.length, come: t - Math.floor(t) };
}

let picture: THREE.Texture | null = null;
/** The half-made dreams' picture (tools/gulf/dreams.py). */
function dreamsPicture(): THREE.Texture {
  if (picture) return picture;
  let done = (): void => undefined;
  const come = new Promise<void>((resolve) => (done = resolve)); // ...or cannot be read
  beforeSeen(() => come); // (it is asked for after the sculptures, and may come after them)
  picture = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}wonders/half_dreams.png`, () => done(), undefined, () => done());
  picture.colorSpace = THREE.NoColorSpace;
  picture.generateMipmaps = false;
  picture.minFilter = THREE.LinearFilter;
  return picture;
}

export function createSpheres(group: THREE.Object3D, shared: GulfUniforms, plan: GulfPlan): { update(f: GulfFrame): void; letGo(): void } {
  const quad = new THREE.PlaneGeometry(2, 2).deleteAttribute('normal').deleteAttribute('uv');
  const r = rows(quad, plan.spheres.length);
  const [at, own, turn] = [r.row('aAt', 4), r.row('aOwn', 4), r.row('aTurn', 2)];
  const tones = (k: 'sky' | 'low' | 'dark' | 'light'): THREE.IUniform => ({ value: GULF.halfDreams.map((d) => new THREE.Vector3(...d[k])) });
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared, uDreams: { value: dreamsPicture() }, uSky: tones('sky'), uLow: tones('low'), uDark: tones('dark'), uLight: tones('light') },
    vertexShader: SPHERE_VERT, fragmentShader: sphereFrag(GULF.halfDreams.length), depthWrite: false, ...over(true),
  });
  const mesh = new THREE.Mesh(r.geo, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  group.add(mesh);
  const order = plan.spheres.map((s) => ({ s, far: 0, woken: 0, x: 0, y: 0, z: 0 }));
  return {
    letGo: () => picture?.dispose(),
    update({ eye, me, share, time, dt, wants }) {
      const { shown, near, wakes, bob } = GULF.spheres;
      const seen = shownAt(shown, share), wanted = wants(mesh);
      for (const o of order) {
        const t = time * 0.11 + o.s.seed * 20;
        [o.x, o.y, o.z] = [o.s.x + 0.9 * Math.sin(t * 0.7), o.s.y + bob * Math.sin(t), o.s.z + 0.9 * Math.cos(t * 0.6)];
        o.far = Math.hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z);
        const close = 1 - Math.min(1, Math.max(0, (Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z) - near * 0.5) / (near * 0.5)));
        o.woken += (wakes * close - o.woken) * Math.min(1, dt * 0.9);
      }
      order.sort((p, q) => q.far - p.far);
      order.forEach((o, i) => {
        const { which, come } = dreamIn(o.s.seed, time);
        const facing = o.s.seed * Math.PI * 2 + 0.3 * Math.sin(time * 0.05 + o.s.seed * 9); // the way it is turned...
        const bear = Math.atan2(eye.x - o.x, eye.z - o.z);
        const aside = Math.sin((bear - facing) * 0.5) * 2; // ...and how far round it the eye is
        at.setXYZW(i, o.x, o.y, o.z, o.s.size);
        own.setXYZW(i, which, come, seen, o.woken);
        turn.setXY(i, Math.sin(aside), (eye.y - o.y) / Math.max(1, o.far));
      });
      r.done(seen > 0.01 ? order.length : unseen(at, wanted));
    },
  };
}
