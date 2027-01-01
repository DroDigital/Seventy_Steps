/**
 * The medusae of the Dreamlands drawn (2026-12-31; data/wonders.ts, medusaLife.ts, shaders/medusa.ts): every one that is in sight is an instance of one mesh (its bells, its heart, its arms,
 * its threads and the lights of its hem), and each lays its own light on the land under it (glowLights.ts). Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { MEDUSAE } from '../../data/wonders';
import { MEDUSA_FRAG, MEDUSA_PART as PART, MEDUSA_VERT } from '../shaders/medusa';
import { drawnSoftly } from '../softParticles';
import { worldUniforms } from '../worldMaterial';
import type { GlowLights } from './glowLights';
import { companyAt, drift, drawnIn, type Company, type Medusa, type Seen, squaresAbout, startMedusae } from './medusaLife';

const CAPACITY = 128;
const BELL = { round: 48, down: 14 } as const; // (three to a scallop of the hem)
const HEART = { round: 20, down: 7 } as const;
const ARM = { of: 4, down: 22, across: 4 } as const;
const THREAD = { of: 32, down: 18 } as const;
const LIGHTS = 16;

/** One medusa: which part a vertex is of, how far down it, how far round (shaders/medusa.ts places it). */
export function medusaGeometry(): THREE.InstancedBufferGeometry {
  const part: number[] = [];
  const index: number[] = [];
  /** A sheet of `rows` by `cols` cells. */
  const sheet = (rows: number, cols: number, at: (r: number, c: number) => readonly [number, number, number, number]): void => {
    const first = part.length / 4;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) part.push(...at(r, c));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = first + r * (cols + 1) + c;
      index.push(i, i + 1, i + cols + 1, i + 1, i + cols + 2, i + cols + 1);
    }
  };
  // (in the order they are drawn: what hangs within it first, its clear bell over all, and its lights)
  for (let k = 0; k < ARM.of; k++) sheet(ARM.down, ARM.across, (r, c) => [PART.arm, r / ARM.down, k + (c / ARM.across) * 0.5, 0]);
  for (let k = 0; k < THREAD.of; k++) {
    const chance = (k * 0.6180339 + 0.13) % 1;
    sheet(THREAD.down, 1, (r, c) => [PART.thread, r / THREAD.down, Math.round((64 * k) / THREAD.of) + c * 0.5, chance]);
  }
  for (const kind of [PART.heart, PART.cup, PART.clear]) {
    const { round, down } = kind === PART.heart ? HEART : BELL;
    sheet(down, round, (r, c) => [kind, (r / down) * (1.4 - (0.4 * r) / down), c / round, 0]); // (closer together toward the hem, where it curls)
  }
  for (let k = 0; k < LIGHTS; k++) sheet(1, 1, (r, c) => [PART.light, r, c, (k + 0.5) / LIGHTS]);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((part.length / 4) * 3), 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 4));
  geo.setIndex(index);
  return geo;
}

export interface Medusae {
  update(eye: V3, dt: number, time: number, seen: Seen, hidden: boolean): void;
  /** Something struck at `at`. */
  start(at: V3): void;
  /** Those about now (for the tools). */
  readonly companies: () => readonly Company[];
}

export function createMedusae(scene: THREE.Object3D, lights: GlowLights, ring: (m: Medusa) => void): Medusae {
  const geo = medusaGeometry();
  const attr = (name: string, n: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, up, trail, look, body, heart] = [attr('aAt', 4), attr('aUp', 4), attr('aTrail', 4), attr('aLook', 4), attr('aBody', 3), attr('aHeart', 3)];
  geo.instanceCount = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: worldUniforms.uTime, uRes: worldUniforms.uRes, uFogNear: worldUniforms.uFogNear, uFogFar: worldUniforms.uFogFar, uSpriteTints: worldUniforms.uSpriteTints, uGradeShare: worldUniforms.uGradeShare,
      uSoftDepth: { value: null }, uSoft: { value: 0 }, uProj: { value: new THREE.Vector2() },
    },
    vertexShader: MEDUSA_VERT, fragmentShader: MEDUSA_FRAG,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: true, side: THREE.DoubleSide,
  });
  const mesh = drawnSoftly(new THREE.Mesh(geo, material));
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  mesh.onBeforeRender = (_r, _s, camera) => {
    const e = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
    (material.uniforms.uProj!.value as THREE.Vector2).set(e[10]!, e[14]!);
    material.uniformsNeedUpdate = true;
  };
  scene.add(mesh);

  const about = new Map<string, Company | null>();
  const gather = (eye: V3): void => {
    const keep = new Set<string>();
    for (const great of [false, true]) for (const [i, j] of squaresAbout(eye.x, eye.z, great)) {
      const key = `${great ? 'g' : ''}${i},${j}`;
      keep.add(key);
      if (!about.has(key)) about.set(key, companyAt(i, j, great));
    }
    for (const key of [...about.keys()]) if (!keep.has(key)) about.delete(key);
  };
  const live = (): Company[] => [...about.values()].filter((c): c is Company => c !== null);
  let looked = -1;
  return {
    companies: live,
    start(p) {
      for (const c of live()) startMedusae(c, p);
    },
    update(eye, dt, time, seen, hidden) {
      if (hidden) {
        about.clear();
        [mesh.visible, geo.instanceCount, looked] = [false, 0, -1];
        return;
      }
      if (looked < 0 || Math.abs(time - looked) > 0.5) gather(eye), (looked = time);
      let n = 0;
      const shown: { m: Medusa; c: Company; d: number }[] = [];
      for (const c of live()) {
        drift(c, dt, time, seen, ring);
        for (const m of c.members) {
          const d = Math.hypot(m.x - eye.x, m.y - eye.y, m.z - eye.z);
          if (d < c.near) shown.push({ m, c, d });
        }
      }
      shown.sort((p, q) => q.d - p.d); // the farthest first: each hides a little of what is behind it
      for (const { m, c, d } of shown.slice(-CAPACITY)) {
        const seenOf = Math.min(1, (c.near - d) / c.rise);
        const calm = c.great ? 1 : 0.35 + 0.65 * seen.peace;
        const tint = MEDUSAE.tints[m.tint]!;
        at.setXYZW(n, m.x, m.y, m.z, m.size);
        up.setXYZW(n, m.ux, m.uy, m.uz, m.beat);
        trail.setXYZW(n, m.tx - m.x, m.ty - m.y, m.tz - m.z, seenOf);
        look.setXYZW(n, (c.great ? 0.8 : 1) * calm, m.flare, m.chance, c.great ? 1.5 : 1);
        body.setXYZ(n, tint[0][0], tint[0][1], tint[0][2]);
        heart.setXYZ(n, tint[1][0], tint[1][1], tint[1][2]);
        n++;
        const pulse = 0.6 + 0.5 * Math.max(0, drawnIn(m.beat)) + 0.9 * m.flare;
        const reach = c.great ? m.size * 3.4 : MEDUSAE.light.reach + MEDUSAE.light.bySize * m.size;
        lights.put(m.x, m.y - 0.3 * m.size, m.z, reach, [(tint[0][0] + tint[1][0]) / 2, (tint[0][1] + tint[1][1]) / 2, (tint[0][2] + tint[1][2]) / 2], MEDUSAE.light.gain * pulse * seenOf * calm);
      }
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) for (const a of [at, up, trail, look, body, heart]) a.needsUpdate = true;
    },
  };
}
