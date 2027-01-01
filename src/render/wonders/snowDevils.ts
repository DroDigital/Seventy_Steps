/**
 * The snow devils of the ice drawn (2026-12-31; data/wondersFar.ts SNOW_DEVILS, devilLife.ts, shaders/snowDevil.ts). At the Mountains of Madness, where the wind off the plateau pipes and the
 * "ice-dust" goes with it: one to three at a time, near ones with their turning sheets and grains to be seen, far ones a pale thread. Every one is an instance of one mesh. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { SNOW_DEVILS } from '../../data/wondersFar';
import type { Game } from '../../systems/components';
import type { GameAudio } from '../audio/gameAudio';
import { DEVIL_FRAG, DEVIL_PART as PART, DEVIL_VERT } from '../shaders/snowDevil';
import { drawnSoftly } from '../softParticles';
import { windDir } from '../windField';
import { worldUniforms } from '../worldMaterial';
import { type Devil, devilAt, placeFor, walk } from './devilLife';
import type { Wonder } from './wonder';

const COLUMN = { of: 20, along: 14, across: 4 } as const;
const SKIRT = { of: 16, along: 6, across: 6 } as const;
const DRIFT = { of: 18, along: 12, across: 1 } as const;
const GRAINS = 420;

/** One of them: which strip of which part a vertex is of, and where on it (shaders/snowDevil.ts places it). */
export function devilGeometry(): THREE.InstancedBufferGeometry {
  const sheet: number[] = [];
  const index: number[] = [];
  const lay = (part: number, id: number, along: number, across: number): void => {
    const first = sheet.length / 4;
    for (let r = 0; r <= along; r++) for (let c = 0; c <= across; c++) sheet.push(r / along, (c / across) * 2 - 1, id, part);
    for (let r = 0; r < along; r++) for (let c = 0; c < across; c++) {
      const i = first + r * (across + 1) + c;
      index.push(i, i + 1, i + across + 1, i + 1, i + across + 2, i + across + 1);
    }
  };
  let id = 0;
  for (let k = 0; k < DRIFT.of; k++) lay(PART.drift, id++, DRIFT.along, DRIFT.across);
  for (let k = 0; k < COLUMN.of; k++) lay(PART.column, id++, COLUMN.along, COLUMN.across);
  for (let k = 0; k < SKIRT.of; k++) lay(PART.skirt, id++, SKIRT.along, SKIRT.across);
  for (let k = 0; k < GRAINS; k++) lay(PART.grain, id++, 1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((sheet.length / 4) * 3), 3));
  geo.setAttribute('aSheet', new THREE.Float32BufferAttribute(sheet, 4));
  geo.setIndex(index);
  return geo;
}

export function createSnowDevils(scene: THREE.Object3D, g: Game, audio: Pick<GameAudio, 'sampleAt'>): Wonder {
  const D = SNOW_DEVILS;
  const rng = createRng(0x736e6f77);
  const geo = devilGeometry();
  const [foot, head, how, own] = ['aFoot', 'aHead', 'aHow', 'aOwn'].map((name) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array((D.most + 1) * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  }) as [THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute, THREE.InstancedBufferAttribute];
  geo.instanceCount = 0;
  const uniforms = { ...worldUniforms, uSoftDepth: { value: null }, uSoft: { value: 0 }, uProj: { value: new THREE.Vector2() } };
  const snow = new THREE.ShaderMaterial({
    uniforms, vertexShader: DEVIL_VERT, fragmentShader: DEVIL_FRAG,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const depth = new THREE.ShaderMaterial({ uniforms, vertexShader: DEVIL_VERT, fragmentShader: DEVIL_FRAG, defines: { DEVIL_DEPTH: '' }, colorWrite: false, transparent: true, side: THREE.DoubleSide });
  const meshes = [snow, depth].map((material, k) => {
    const mesh = drawnSoftly(new THREE.Mesh(geo, material));
    mesh.frustumCulled = false;
    mesh.renderOrder = 4 + k * 0.1; // (before what shines; into the depth after all of it is in the picture)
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
          const d = devilAt(rng, at.x, at.z, rng() ** 1.3);
          if (came) d.age = D.forms * 2 + 8 * rng();
          about.push(d);
          next = came && about.length < 2 ? 0 : D.every[0] + (D.every[1] - D.every[0]) * rng();
          break;
        }
        if (about.length > 1) came = false;
      }
      const blows = Math.min(3, Math.max(0.4, worldUniforms.uWind.value));
      for (let i = about.length - 1; i >= 0; i--) if (!walk(about[i]!, f.dt, g.world, f.seen, windDir, blows, rng)) about.splice(i, 1);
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
        n++;
      }
      geo.instanceCount = n;
      for (const m of meshes) m.visible = n > 0;
      if (n) foot.needsUpdate = head.needsUpdate = how.needsUpdate = own.needsUpdate = true;
      const close = about[about.length - 1];
      if (close && (sounds -= f.dt) < 0) { // its own wind, where it stands
        sounds = D.sound.every[0] + (D.sound.every[1] - D.sound.every[0]) * rng();
        if (close.shown > 0.4 && Math.hypot(close.x - f.seen.me.x, close.z - f.seen.me.z) < D.sound.range) audio.sampleAt(D.sound.set, { x: close.x, y: close.y + 2, z: close.z }, { gain: D.sound.gain * close.shown, pitch: 0.7 + 0.15 * rng(), range: D.sound.range });
      }
    },
  };
}
