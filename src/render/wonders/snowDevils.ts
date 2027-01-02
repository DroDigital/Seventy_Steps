/**
 * The snow devils of the ice drawn (2026-12-31; data/wondersFar.ts SNOW_DEVILS, devilLife.ts, shaders/snowDevil.ts). At the Mountains of Madness, where the wind off the plateau pipes and the
 * "ice-dust" goes with it: one to three at a time, near ones with their turning sheets and grains to be seen, far ones a pale thread. Three draws for all of them: the skirts, the columns, the
 * grains. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { SNOW_DEVILS } from '../../data/wondersFar';
import type { Game } from '../../systems/components';
import type { GameAudio } from '../audio/gameAudio';
import { DEVIL_FRAG, DEVIL_GRAIN_FRAG, DEVIL_GRAIN_VERT, DEVIL_VERT } from '../shaders/snowDevil';
import { drawnSoftly } from '../softParticles';
import { windDir } from '../windField';
import { worldUniforms } from '../worldMaterial';
import { type Devil, devilAt, placeFor, walk } from './devilLife';
import type { Wonder } from './wonder';

const SIDES = 12;
const RINGS = { column: 18, skirt: 3 } as const;

/** The bound of a column or a skirt: rings one over the other, the first and the last of them closed to a point (shaders/snowDevil.ts places them). */
export function boundGeometry(rings: number): THREE.InstancedBufferGeometry {
  const ring: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rings; r++) for (let s = 0; s <= SIDES; s++) ring.push(r / rings, s / SIDES);
  for (let r = 0; r < rings; r++) for (let s = 0; s < SIDES; s++) {
    const i = r * (SIDES + 1) + s;
    index.push(i, i + SIDES + 1, i + 1, i + 1, i + SIDES + 1, i + SIDES + 2);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((ring.length / 2) * 3), 3));
  geo.setAttribute('aRing', new THREE.Float32BufferAttribute(ring, 2));
  geo.setIndex(index);
  return geo;
}

/** A square for every grain of one of them. */
export function grainGeometry(count: number): THREE.InstancedBufferGeometry {
  const grain: number[] = [];
  const index: number[] = [];
  const rng = createRng(0x6772616e);
  for (let k = 0; k < count; k++) {
    const [a, b] = [rng(), rng()];
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) grain.push(x, y, a, b);
    index.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 12), 3));
  geo.setAttribute('aGrain', new THREE.Float32BufferAttribute(grain, 4));
  geo.setIndex(index);
  return geo;
}

export function createSnowDevils(scene: THREE.Object3D, g: Game, audio: Pick<GameAudio, 'sampleAt'>): Wonder {
  const D = SNOW_DEVILS;
  const rng = createRng(0x736e6f77);
  const shapes = [boundGeometry(RINGS.skirt), boundGeometry(RINGS.column), grainGeometry(D.grains)];
  const [foot, head, how, own] = ['aFoot', 'aHead', 'aHow', 'aOwn'].map((name) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array((D.most + 1) * 4), 4).setUsage(THREE.DynamicDrawUsage);
    for (const geo of shapes) geo.setAttribute(name, a);
    return a;
  }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  const go = new THREE.InstancedBufferAttribute(new Float32Array((D.most + 1) * 2), 2).setUsage(THREE.DynamicDrawUsage);
  for (const geo of shapes) geo.setAttribute('aGo', go);
  const uniforms = { ...worldUniforms, uSoftDepth: { value: null }, uSoft: { value: 0 }, uProj: { value: new THREE.Vector2() } };
  const laid = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, transparent: true } as const;
  const walked = { uniforms, vertexShader: DEVIL_VERT, fragmentShader: DEVIL_FRAG, side: THREE.BackSide, depthFunc: THREE.AlwaysDepth, depthWrite: true, ...laid } as const;
  const meshes = [
    new THREE.ShaderMaterial({ ...walked, defines: { SKIRT: '' } }),
    new THREE.ShaderMaterial(walked),
    new THREE.ShaderMaterial({ uniforms, vertexShader: DEVIL_GRAIN_VERT, fragmentShader: DEVIL_GRAIN_FRAG, depthWrite: false, ...laid }),
  ].map((material, k) => {
    const mesh = drawnSoftly(new THREE.Mesh(shapes[k]!, material));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4 + k * 0.1; // (before what shines of itself)
    mesh.visible = false;
    mesh.onBeforeRender = (_r, _s, camera) => {
      const e = (camera as THREE.PerspectiveCamera).projectionMatrix.elements;
      uniforms.uProj.value.set(e[10]!, e[14]!);
      material.uniformsNeedUpdate = true;
    };
    scene.add(mesh);
    return mesh;
  });
  const about: Devil[] = [];
  let next = 0;
  let sounds = 2;
  let came = true; // nobody has looked at this ice yet: what walks it has been walking
  return {
    names: ['devils'],
    regions: [D.region],
    places: () => about.filter((d) => d.shown > 0.6 && d.falls < 0).map((d) => ({ x: d.x, y: d.y + 0.3 * d.high, z: d.z })),
    update(f, here) {
      if (!here) {
        about.length = 0;
        [next, came] = [0, true];
        for (const m of meshes) m.visible = false;
        return;
      }
      if (about.length < D.most && f.seen.peace > 0.98 && (next -= f.dt) < 0) {
        for (let k = 0; k < 6; k++) {
          const at = placeFor(rng, g.world, f.eye, about);
          if (!at) continue;
          const d = devilAt(rng, at.x, at.z, rng() ** 1.3, rng() < D.small.one);
          if (came && !d.small) d.age = D.forms * 2 + 8 * rng();
          about.push(d);
          next = came && about.length < 2 ? 0 : D.every[0] + (D.every[1] - D.every[0]) * rng();
          break;
        }
        if (about.length > 1) came = false;
      }
      const blows = Math.min(3, Math.max(0.4, worldUniforms.uWind.value));
      const off = (d: Devil): number => Math.hypot(d.x - f.seen.me.x, d.z - f.seen.me.z);
      const nearest = about.reduce((m, d) => Math.min(m, off(d)), Infinity);
      for (let i = about.length - 1; i >= 0; i--) { // (the nearest may come near; the others keep off)
        const d = about[i]!;
        if (!walk(d, f.dt, g.world, f.seen, windDir, blows, rng, off(d) > nearest ? D.apart : D.shy)) about.splice(i, 1);
      }
      about.sort((p, q) => Math.hypot(q.x - f.eye.x, q.z - f.eye.z) - Math.hypot(p.x - f.eye.x, p.z - f.eye.z)); // (the farthest first)
      let n = 0;
      for (const d of about) {
        const far = Math.hypot(d.x - f.eye.x, d.z - f.eye.z);
        const seen = Math.min(1, Math.max(0, (D.near - far) / D.rise));
        if (seen <= 0) continue;
        foot.setXYZW(n, d.x, d.y, d.z, d.wide);
        head.setXYZW(n, d.tx, d.tz, d.high, d.turn);
        how.setXYZW(n, d.shown * seen, d.grown, d.torn, d.tornAt);
        own.setXYZW(n, d.sx, d.sz, d.seed, Math.sign(d.spin) * Math.max(0.001, d.skirt * seen));
        go.setXY(n, d.vx, d.vz);
        n++;
      }
      for (const geo of shapes) geo.instanceCount = n;
      for (const m of meshes) m.visible = n > 0;
      if (n) foot.needsUpdate = head.needsUpdate = how.needsUpdate = own.needsUpdate = go.needsUpdate = true;
      const close = about[about.length - 1];
      if (close && (sounds -= f.dt) < 0) { // its own wind, where it stands
        sounds = D.sound.every[0] + (D.sound.every[1] - D.sound.every[0]) * rng();
        if (close.shown > 0.4 && Math.hypot(close.x - f.seen.me.x, close.z - f.seen.me.z) < D.sound.range) audio.sampleAt(D.sound.set, { x: close.x, y: close.y + 2, z: close.z }, { gain: D.sound.gain * close.shown, pitch: 0.7 + 0.15 * rng(), range: D.sound.range });
      }
    },
  };
}
