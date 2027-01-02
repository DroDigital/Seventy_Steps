/**
 * What hangs from an oiled blade and falls (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"): it gathers where the steel is lowest, comes down on a thread that lengthens, swings behind the blade as that is moved, and parts;
 * what parts falls to the ground (render/particles.ts). In the world, not in the weapon's frame: a drop knows nothing of the hand. Render only.
 */

import * as THREE from 'three';
import { COAT_FX, OIL_LOOK, OIL_PER } from '../../data/oilLook';
import type { WornOil } from '../bladeCoat';
import { OIL_HANG_FRAG, OIL_HANG_VERT } from '../shaders/bladeOil';
import { worldUniforms } from '../worldMaterial';
import { coatGiven, rod, type CoatGiven } from './coatView';
import type { BladeSteel, SteelPlace } from './bladeSteel';

interface Drop {
  place: SteelPlace;
  x: number; y: number; z: number; // where the end of it is
  vx: number; vy: number; vz: number;
  age: number;
  takes: number; // seconds until it falls of itself
  long: number; // and how far it has come down by then
  size: number; // of its kind
}

/** One that has parted: where its end was, how it went, and how large. */
export type Fallen = (x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number) => void;

export interface Hanging {
  readonly mesh: THREE.Mesh;
  /** A step of `dt` seconds. `rate`: how readily they come now (1: as at rest from a fresh coat). */
  update(o: WornOil, steel: BladeSteel, dt: number, rate: number, falls: Fallen): void;
  clear(): void;
}

const MOST = 12;
const SUBSTEP = 1 / 120;
const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const ease = (t: number): number => t * t * (3 - 2 * t);

function geometry(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const base = rod(12);
  g.index = base.index;
  g.setAttribute('position', base.attributes.position);
  for (const name of ['aFrom', 'aTo']) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage));
  g.instanceCount = 0;
  return g;
}

/** `given`: what the shaders are told of the coat it hangs from (coatView.ts). */
export function createHanging(given: CoatGiven = coatGiven()): Hanging {
  const geo = geometry();
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, ...given }, vertexShader: OIL_HANG_VERT, fragmentShader: OIL_HANG_FRAG, side: THREE.DoubleSide }));
  mesh.name = 'oil hanging';
  mesh.frustumCulled = false;
  mesh.visible = false;
  const drops: Drop[] = [];
  const [root, tried] = [new THREE.Vector3(), new THREE.Vector3()];
  const [from, to] = ['aFrom', 'aTo'].map((k) => geo.attributes[k] as THREE.InstancedBufferAttribute);
  let owed = 0;

  /** The lowest of a few places it lies at: there it gathers. */
  function gathers(o: WornOil, steel: BladeSteel): SteelPlace | null {
    let best: SteelPlace | null = null;
    let low = Infinity;
    for (let i = 0; i < 7; i++) {
      const p: SteelPlace = { at: new THREE.Vector3(), out: new THREE.Vector3(), along: 0, edge: 0 };
      const reach = o.oil === 'leech' ? Math.min(1, 0.35 + 0.75 * o.share) : 1; // (its point is bare first)
      steel.on(o.from + (o.ran - o.from) * (i === 0 ? 0.985 : Math.sqrt(Math.random())) * reach, Math.random() < 0.7 ? 1 : Math.random(), Math.random() < 0.5 ? 1 : -1, p);
      const y = tried.copy(p.at).applyMatrix4(o.weapon.matrixWorld).y + rand(0, 0.12);
      const taken = drops.some((d) => d.place.at.distanceToSquared(p.at) < 0.0016);
      if (!taken && y < low) [best, low] = [p, y];
    }
    return best;
  }

  return {
    mesh,
    update(o, steel, dt, rate, falls) {
      const { hang } = OIL_LOOK[o.oil];
      const size = Math.min(1, 0.5 + 0.5 * (steel.long / OIL_PER));
      const most = Math.min(MOST, hang.n * size);
      owed = Math.min(2, owed + (dt * most * rate * o.share * o.there * o.ran * (1 - 0.3 * o.worn)) / ((hang.takes[0] + hang.takes[1]) / 2));
      while (owed >= 1) {
        owed -= 1;
        const place = drops.length < most ? gathers(o, steel) : null;
        if (!place) continue;
        root.copy(place.at).applyMatrix4(o.weapon.matrixWorld);
        drops.push({ place, x: root.x, y: root.y, z: root.z, vx: 0, vy: 0, vz: 0, age: 0, takes: rand(...hang.takes), long: rand(...hang.long) * size, size: rand(0.75, 1.15) * size });
      }
      const { sways } = COAT_FX;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        root.copy(d.place.at).applyMatrix4(o.weapon.matrixWorld);
        d.age += dt;
        const grown = ease(Math.min(1, d.age / d.takes));
        const long = 0.004 + d.long * grown * grown;
        for (let left = dt; left > 1e-6; left -= SUBSTEP) {
          const h = Math.min(SUBSTEP, left);
          const [dx, dy, dz] = [d.x - root.x, d.y - root.y, d.z - root.z];
          const far = Math.hypot(dx, dy, dz) || 1e-6;
          const pull = (sways.stiff * Math.max(0, far - long)) / far;
          d.vx += (-dx * pull - d.vx * sways.slack * 0.3) * h;
          d.vy += (-9.8 - dy * pull - d.vy * sways.slack * 0.3) * h;
          d.vz += (-dz * pull - d.vz * sways.slack * 0.3) * h;
          [d.x, d.y, d.z] = [d.x + d.vx * h, d.y + d.vy * h, d.z + d.vz * h];
        }
        const far = Math.hypot(d.x - root.x, d.y - root.y, d.z - root.z);
        if (d.age < d.takes && far < long * sways.parts + sways.most * 0.3) continue;
        falls(d.x, d.y, d.z, d.vx, d.vy, d.vz, d.size);
        drops.splice(i, 1);
      }
      drops.forEach((d, i) => {
        root.copy(d.place.at).applyMatrix4(o.weapon.matrixWorld);
        const grown = Math.min(1, d.age / d.takes);
        from.setXYZW(i, root.x, root.y, root.z, hang.thick[0] * d.size * (1.5 - 0.9 * grown) * o.there);
        to.setXYZW(i, d.x, d.y, d.z, Math.max(1e-4, hang.thick[1] * d.size * Math.min(1, 0.35 + grown * 1.3) * o.there));
      });
      geo.instanceCount = drops.length;
      from.needsUpdate = to.needsUpdate = drops.length > 0;
      mesh.visible = drops.length > 0;
    },
    clear() {
      drops.length = 0;
      mesh.visible = false;
    },
  };
}
