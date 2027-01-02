/**
 * How the throng is drawn (2027-01-01; render/wonders/throng.ts says who is where; shaders/throng.ts moves them): the celebrant Tripo sculpted for it, near in all its folds and farther off
 * in fewer; or, where that one is missing, the form made in code (throngForm.ts). One was sculpted, and no two are alike: tall and short, stout and spare, bowed and upright, the lantern in
 * either hand or none. In its lantern, behind the pierced tin, there is a flame. Render only.
 */

import * as THREE from 'three';
import type { V3 } from '../../core/geom';
import { THRONG } from '../../data/wondersTown';
import type { ModelLod } from '../models/modelFormat';
import { CELEBRANT_FRAG, CELEBRANT_VERT, THRONG_FRAG, THRONG_VERT } from '../shaders/throng';
import { worldUniforms } from '../worldMaterial';
import { sculptGeometry, sculptOf } from './sculpts';
import { throngForm } from './throngForm';

const T = THRONG;

/** How one of them is made, for as long as it is on its way. */
export interface Build {
  tall: number; // metres
  stout: number; // 1: as it was sculpted
  stoop: number; // 0 upright, 1 bowed down
  side: 1 | -1; // the hand its lantern is in
  high: number; // how high it holds that, 0..1
  cloth: number; // which of the cloths
  lamp: boolean;
  seed: number;
}
/** And how it stands now. */
export interface Stance extends V3 {
  yaw: number;
  turning: number; // radians a second
  wave: number; // the wave that carries it, radians
  gone: number; // how far it has gone into the mist
  flame: number;
  fore: number; // how its lantern swings
  over: number;
}

export interface Bodies {
  begin(): void;
  /** Draws one, `off` metres from the eye. */
  put(b: Build, s: Stance, off: number): void;
  end(): void;
  hide(): void;
  /** Where its flame is, in the world. */
  flameOf(b: Build, s: Stance, out: V3): void;
}

interface Batch {
  mesh: THREE.Mesh;
  put(b: Build, s: Stance): void;
  begin(): void;
  end(): void;
}

const CAPACITY = 96;
const colour = (c: readonly number[]): THREE.Vector3 => new THREE.Vector3(c[0], c[1], c[2]);

/** So many of one form, each with what the gait goes by; `hand` and `cloth` are told of each form in its own way. */
function batch(geo: THREE.InstancedBufferGeometry, material: THREE.Material, stoopOf: (b: Build) => number, handOf: (b: Build, hand: THREE.InstancedBufferAttribute, n: number) => void, cloths: readonly (readonly number[])[]): Batch {
  const each = (name: string, size: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(CAPACITY * size), size).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [at, way, look, hand, swing, cloth] = [each('aAt', 4), each('aWay', 4), each('aLook', 4), each('aHand', 4), each('aSwing', 2), each('aCloth', 3)];
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  geo.instanceCount = 0;
  let n = 0;
  return {
    mesh,
    begin: () => void (n = 0),
    put(b, s) {
      if (n >= CAPACITY) return;
      at.setXYZW(n, s.x, s.y, s.z, b.tall);
      way.setXYZW(n, Math.sin(s.yaw), Math.cos(s.yaw), s.turning, s.wave);
      look.setXYZW(n, s.gone, s.flame, b.seed, stoopOf(b));
      handOf(b, hand, n);
      swing.setXY(n, s.fore, s.over);
      const c = cloths[b.cloth % cloths.length]!;
      cloth.setXYZ(n, c[0]!, c[1]!, c[2]!);
      n++;
    },
    end() {
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) at.needsUpdate = way.needsUpdate = look.needsUpdate = hand.needsUpdate = swing.needsUpdate = cloth.needsUpdate = true;
    },
  };
}

/** A level of the sculpt with a flame set in its lantern (part 2). */
function withFlame(l: ModelLod, at: THREE.Vector3): THREE.InstancedBufferGeometry {
  const core = new THREE.CylinderGeometry(T.sculpt.flame[0], T.sculpt.flame[0], T.sculpt.flame[1], 7).translate(at.x, at.y, at.z);
  const [n, m] = [l.pos.length / 3, core.getAttribute('position').count];
  const pos = new Float32Array((n + m) * 3);
  const nrm = new Int8Array((n + m) * 4);
  const uv = new Uint16Array((n + m) * 2);
  const ao = new Uint8Array(n + m).fill(255);
  const bones = new Uint8Array((n + m) * 4);
  const part = new Uint8Array(n + m).fill(2);
  pos.set(l.pos);
  pos.set(core.getAttribute('position').array, n * 3);
  nrm.set(l.nrm);
  for (let i = 0; i < m; i++) nrm[(n + i) * 4 + 1] = 127;
  uv.set(l.uv);
  ao.set(l.ao);
  bones.set(l.bones);
  part.set(l.part);
  const index = new Uint16Array(l.index.length + core.index!.count);
  index.set(l.index);
  for (let i = 0; i < core.index!.count; i++) index[l.index.length + i] = core.index!.getX(i) + n;
  return sculptGeometry({ ...l, pos, nrm, uv, ao, bones, part, index }, new THREE.InstancedBufferGeometry()) as THREE.InstancedBufferGeometry;
}

export function createBodies(scene: THREE.Object3D): Bodies {
  const lamps = { uLampTint: { value: colour(T.lamp.tint) }, uLampOwn: { value: new THREE.Vector2(T.lamp.own, T.lamp.horn) } };
  const sculpt = sculptOf('celebrant');
  const told = sculpt?.told.ring && sculpt.told.lantern ? { ring: colour(sculpt.told.ring), box: sculpt.told.lantern } : null;
  const flame = told ? new THREE.Vector3((told.box[0] + told.box[3]) / 2, told.box[1] + (told.box[4] - told.box[1]) * T.sculpt.flame[2], (told.box[2] + told.box[5]) / 2) : null;
  const batches: Batch[] = [];
  if (sculpt && told && flame) {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...worldUniforms, ...lamps, uPicture: { value: sculpt.skin }, uBright: { value: T.sculpt.bright }, uRing: { value: told.ring }, uFlame: { value: flame }, uLarge: { value: T.sculpt.large }, uLampOwn: { value: new THREE.Vector2(T.sculpt.own, T.lamp.horn) } },
      vertexShader: CELEBRANT_VERT, fragmentShader: CELEBRANT_FRAG, side: THREE.DoubleSide,
    });
    for (const l of sculpt.lods.slice(0, 2)) batches.push(batch(withFlame(l, flame), material, (b) => (b.stoop - T.sculpt.bowed) * T.sculpt.bows, (b, hand, n) => void hand.setXYZW(n, b.side, b.stout, b.seed, b.lamp ? 1 : 0), T.sculpt.cloths));
  } else {
    const form = throngForm();
    const geo = new THREE.InstancedBufferGeometry();
    geo.index = form.index;
    for (const [name, a] of Object.entries(form.attributes)) geo.setAttribute(name, a);
    const material = new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, ...lamps }, vertexShader: THRONG_VERT, fragmentShader: THRONG_FRAG, side: THREE.DoubleSide });
    batches.push(batch(geo, material, (b) => 0.1 + 0.56 * b.stoop, (b, hand, n) => void hand.setXYZW(n, b.side * 0.175, 0.47 + 0.22 * b.high, 0.23, b.lamp ? 1 : 0), T.cloaks));
  }
  for (const b of batches) scene.add(b.mesh);

  return {
    begin() {
      for (const b of batches) b.begin();
    },
    put: (b, s, off) => batches[off < T.sculpt.fine ? 0 : batches.length - 1]!.put(b, s),
    end() {
      for (const b of batches) b.end();
    },
    hide() {
      for (const b of batches) {
        b.begin();
        b.end();
      }
    },
    flameOf(b, s, out) {
      // (as the shader has it: where the ring is, bent with the rest of the body, and the lantern swung about it)
      const h = told ? told.ring.y : 0.47 + 0.22 * b.high;
      const hangs = told && flame ? (told.ring.y - flame.y) * T.sculpt.large : 0.135;
      const wave = s.wave - h * 3.1;
      const low = (1 - h) * (1 - h);
      const x = (told ? told.ring.x : 0.175) * b.side + 0.022 * Math.sin(wave * 0.5 + 1.7) - s.turning * 0.13 * low + hangs * Math.sin(s.over);
      const z = (told ? told.ring.z : 0.23) + 0.032 * Math.sin(wave) - 0.05 * low + hangs * Math.sin(s.fore);
      const [sin, cos] = [Math.sin(s.yaw), Math.cos(s.yaw)];
      out.x = s.x + (x * cos + z * sin) * b.tall;
      out.y = s.y + (h - hangs * Math.cos(s.fore) * Math.cos(s.over)) * b.tall;
      out.z = s.z + (z * cos - x * sin) * b.tall;
    },
  };
}
