/**
 * The high birds of K'n-yan (2027-01-01; data/wondersFaunaWing.ts HIGH_BIRDS; docs/FAUNA_REALMS.md). "The Mound": "the flocks of high-soaring birds, whose nature he could not clearly make out". Dark
 * shapes of a few pixels, very high under the blue light, that wheel without a stroke; now and then one lies over, the light slides along it, and its wings are not where a bird's are. They never
 * come down. How they fly is highBirdLife.ts's. One draw call. Render only.
 */

import * as THREE from 'three';
import { createRng, hash2 } from '../../core/rng';
import { HIGH_BIRDS } from '../../data/wondersFaunaWing';
import { surface } from '../../world/terrain';
import { regionAt } from '../../world/worldMap';
import { HIGH_BIRD_FRAG, HIGH_BIRD_VERT } from '../shaders/highBird';
import { worldUniforms } from '../worldMaterial';
import { newHighFlock, wheel, wingsOf, type HighFlock } from './highBirdLife';
import type { Wonder } from './wonder';

const H = HIGH_BIRDS;
const MOST = 260;

/** One of them, a metre from tip to tip: along z it goes, x is to its left. Its wings are laid out from the body's middle: where they come out of it the shader is told. */
export function highBirdGeometry(): THREE.BufferGeometry {
  const pos: number[] = [];
  const part: number[] = [];
  const index: number[] = [];
  const point = (x: number, y: number, z: number, out: number, wing: number): number => {
    pos.push(x, y, z);
    part.push(out, wing);
    return pos.length / 3 - 1;
  };
  const four = (a: number, b: number, c: number, d: number): void => void index.push(a, b, c, a, c, d);
  // a body: a thin neck, a keel, and a tail drawn out to nothing
  const body = ([[0.5, 0.004, 0.004], [0.45, 0.017, 0.015], [0.4, 0.011, 0.01], [0.22, 0.013, 0.013], [0.06, 0.036, 0.034], [-0.12, 0.034, 0.03], [-0.34, 0.013, 0.011], [-0.52, 0.003, 0.003]] as const)
    .map(([z, w, h]) => [point(-w, 0, z, 0, 0), point(0, h, z, 0, 0), point(w, 0, z, 0, 0), point(0, -h, z, 0, 0)] as const);
  for (let k = 1; k < body.length; k++) for (let s = 0; s < 4; s++) four(body[k - 1]![s]!, body[k - 1]![(s + 1) % 4]!, body[k]![(s + 1) % 4]!, body[k]![s]!);
  // a wing, long and narrow: how far out, its fore edge, its hind edge
  const wing = [[0, 0.052, -0.07], [0.2, 0.063, -0.058], [0.5, 0.05, -0.048], [0.8, 0.027, -0.037], [1, -0.025, -0.035]] as const;
  for (const side of [-1, 1]) {
    const edges = wing.map(([out, fore, hind]) => [point(0, 0, fore, side * Math.max(out, 1e-4), 1), point(0, 0, hind, side * Math.max(out, 1e-4), 1)] as const);
    for (let k = 1; k < edges.length; k++) four(edges[k - 1]![0], edges[k]![0], edges[k]![1], edges[k - 1]![1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 2));
  geo.setIndex(index);
  return geo;
}

export function createHighBirds(scene: THREE.Object3D): Wonder {
  const rng = createRng(292);
  const geo = new THREE.InstancedBufferGeometry();
  const bird = highBirdGeometry();
  geo.index = bird.index;
  for (const [name, a] of Object.entries(bird.attributes)) geo.setAttribute(name, a);
  const many = (name: string): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, go, wings] = [many('aAt'), many('aGo'), many('aWings')];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: { ...worldUniforms, uLeast: { value: H.least }, uCatches: { value: new THREE.Vector2(...H.catches) }, uSkin: { value: new THREE.Vector3(...H.skin) }, uSheen: { value: new THREE.Vector3(...H.sheen) }, uCaught: { value: H.caught }, uFrom: { value: new THREE.Vector3(...H.from) } },
    vertexShader: HIGH_BIRD_VERT, fragmentShader: HIGH_BIRD_FRAG, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  const flocks = new Map<string, HighFlock | null>(); // (null: none in that square)
  const keep = (x: number, z: number): void => {
    const [i, j] = [Math.floor(x / H.every), Math.floor(z / H.every)];
    for (const key of flocks.keys()) {
      const [a, b] = key.split(':').map(Number) as [number, number];
      if (Math.abs(a - i) > 3 || Math.abs(b - j) > 3) flocks.delete(key);
    }
    for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) {
      const key = `${a}:${b}`;
      if (flocks.has(key)) continue;
      const own = createRng(((a * 73856093) ^ (b * 19349663)) >>> 0);
      const p = { x: (a + 0.15 + 0.7 * own()) * H.every, z: (b + 0.15 + 0.7 * own()) * H.every };
      const there = hash2(a, b, 557) < H.share && regionAt(p.x, p.z)?.id === H.region;
      flocks.set(key, there ? newHighFlock({ ...p, y: surface(p.x, p.z) + H.high[0] + (H.high[1] - H.high[0]) * own() }, own) : null);
    }
  };
  const all = (): HighFlock[] => [...flocks.values()].filter((f) => f !== null);

  return {
    names: ['highbirds', 'highturn'],
    regions: [H.region],
    places: (name) => all().flatMap((f) => (f.up > 0.9 ? [] : name === 'highturn' ? f.birds.filter((b) => b.wrong > 0.8) : [f.at])),
    update(f, here) {
      if (!here) {
        if (flocks.size) flocks.clear();
        mesh.visible = false;
        return;
      }
      keep(f.seen.me.x, f.seen.me.z);
      const list = all();
      const off = (q: HighFlock): number => Math.hypot(q.at.x - f.seen.me.x, q.at.z - f.seen.me.z);
      const nearest = list.reduce<HighFlock | null>((n, q) => (!n || off(q) < off(n) ? q : n), null);
      let n = 0;
      for (const q of list) {
        if (f.dt > 0) wheel(q, f.dt, f.seen.me, q === nearest, f.seen.peace, f.mind, rng);
        for (const b of q.birds) {
          const far = Math.hypot(b.x - f.eye.x, b.y - f.eye.y, b.z - f.eye.z);
          const show = Math.min(1, (H.reach[1] - far) / (H.reach[1] - H.reach[0]), (1 - q.up) * 2.5);
          if (show <= 0 || n >= MOST) continue;
          const w = wingsOf(b);
          at.setXYZW(n, b.x, b.y, b.z, b.seed);
          go.setXYZW(n, b.yaw, b.bank, b.size, show);
          wings.setXYZW(n, w.roots[0], w.roots[1], w.turns[0], w.turns[1]);
          n++;
        }
      }
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) at.needsUpdate = go.needsUpdate = wings.needsUpdate = true;
    },
  };
}
