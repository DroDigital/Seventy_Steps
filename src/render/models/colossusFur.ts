/** The Colossus's coat. Each lock grows from a point on the painted skin. Its joints supply
 * the inertia, so the two wrists can stop separately and the mane can follow the rising head. */
import * as THREE from 'three';
import { createRng } from '../../core/rng';
import type { CreatureModel, ModelLod } from './modelFormat';

export function createFurState(count: number) {
  const previous = new Float32Array(count * 3);
  const lag = new Float32Array(count * 3);
  const velocity = new Float32Array(count * 3);
  let live = false;
  return (joints: Float32Array, dt: number, scale: number, out: Float32Array, start: number) => {
    // Follow the moving roots with damped springs. Substep long frames and reset on teleport.
    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;
    const reset = !live || Math.hypot(joints[0] - previous[0], joints[1] - previous[1], joints[2] - previous[2]) > 4;
    for (let b = 0; b < count; b++) {
      for (let axis = 0; axis < 3; axis++) {
        const i = b * 3 + axis;
        const travel = (joints[i] - previous[i]) / Math.max(.01, scale) / steps;
        let x = reset ? 0 : lag[i];
        let v = reset ? 0 : velocity[i];
        if (!reset && dt > 0) for (let s = 0; s < steps; s++) {
          x -= travel;
          v -= (200 * x + 17 * v) * h;
          x = Math.max(-1, Math.min(1, x + v * h));
        }
        previous[i] = joints[i];
        lag[i] = x;
        velocity[i] = v;
        out[start + 4 * b + axis] = x;
      }
    }
    live = true;
  };
}

export type FurState = ReturnType<typeof createFurState>;

// Sample in proportion to surface area. Use the same ochre boundary as the painted page,
// excluding the hollow, bare skin, ivory and hooks. The shortest wet locks lie against the pads.
// The body wears its generator's own picture, which knows no such boundary: the painted page stays
// in its file for this alone, as `coat`, and each vertex's place on it as `was` (tools/creatures/wear.py).
export function furGeometry(model: CreatureModel, lod: ModelLod, level: number, morphs: readonly Float32Array[]) {
  const coat = lod.was && model.pages.find((p) => p.name === 'coat');
  const page = coat || model.pages[model.skins.base[0]];
  const at = coat ? lod.was! : lod.uv;
  const random = createRng(781);
  const density = [90, 48, 21][level]; // locks per square metre
  const roots: number[] = [], lengths: number[] = [], tints: number[] = [];
  const { pos, index, uv } = lod;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let j = 0; j < index.length; j += 3) {
    const i = index[j], k = index[j + 1], l = index[j + 2];
    const part = model.parts[lod.part[i]].name;
    if (part === 'feelers' || part === 'tail') continue;
    a.fromArray(pos, 3 * i);
    b.fromArray(pos, 3 * k).sub(a);
    c.fromArray(pos, 3 * l).sub(a);
    const count = Math.floor(density * .5 * b.cross(c).length() + random());
    for (let t = 0; t < count; t++) {
      const u = Math.sqrt(random()), v = random() * u;
      const wa = 1 - u, wb = u - v;
      const sample = (p: ArrayLike<number>, w: number, d: number) => wa * p[w * i + d] + wb * p[w * k + d] + v * p[w * l + d];
      const y = sample(pos, 3, 1), z = sample(pos, 3, 2);
      if (y < .42 || (y > 8 && y < 12.6 && z > 3.85)) continue;
      const texel = (d: number) => Math.min(page.size - 1, Math.floor(sample(at, 2, d) * page.size / 65535));
      const o = 4 * (texel(1) * page.size + texel(0));
      const [r, g, blue] = [page.rgba[o], page.rgba[o + 1], page.rgba[o + 2]];
      if (r < 48 || r < g * 1.07 || g < blue * 1.24 || r < blue + 23) continue;
      const pad = part.startsWith('paw') || y < 2.7;
      const long = y > 7.3 && z < 3.6;
      const clump = Math.sin(6 * sample(pos, 3, 0) + 2 * y + 5 * z);
      const length = (pad ? (z > 4.1 ? .17 : .29) : long ? .68 : .43) * (.66 + .47 * random() + .15 * clump);
      roots.push(j, wa, wb, v);
      lengths.push(length);
      tints.push(.73 + .33 * random());
    }
  }

  const geo = new THREE.InstancedBufferGeometry();
  const segments = level === 2 ? 1 : 2;
  const total = lengths.length * (segments + 1);
  function attribute(name: string, width: number) {
    const data = new Float32Array(total * width);
    geo.setAttribute(name, new THREE.BufferAttribute(data, width));
    return data;
  }
  const position = attribute('position', 3), normal = attribute('normal', 3), coords = attribute('uv', 2);
  const color = attribute('color', 3), part = attribute('aPart', 1), lock = attribute('aLock', 3);
  const bones = attribute('aSkinIndex', 4), weights = attribute('aSkinWeight', 4);
  const offsets = Array.from({ length: 4 }, (_, m) => attribute('aMorph' + m, 3));
  const order = new Uint32Array(2 * segments * lengths.length);
  const shares = new Float32Array(model.bones.length);
  const used: number[] = [];
  for (let j = 0; j < lengths.length; j++) {
    const first = j * (segments + 1);
    const from = roots[4 * j];
    let shade = 0;
    for (let p = 0; p < 3; p++) {
      const i = index[from + p], w = roots[4 * j + p + 1];
      shade += w * lod.ao[i] / 255;
      for (let d = 0; d < 3; d++) {
        position[3 * first + d] += w * pos[3 * i + d];
        normal[3 * first + d] += w * lod.nrm[4 * i + d] / 127;
        for (let m = 0; m < morphs.length; m++) offsets[m][3 * first + d] += w * morphs[m][3 * i + d];
      }
      for (let d = 0; d < 2; d++) coords[2 * first + d] += w * uv[2 * i + d] / 65535;
      for (let d = 0; d < 4; d++) {
        const id = lod.bones[4 * i + d], share = lod.weights[4 * i + d] * w;
        if (share <= 0) continue;
        if (!shares[id]) used.push(id);
        shares[id] += share;
      }
    }
    used.sort((a, b) => shares[b] - shares[a]);
    let sum = 0;
    const count = Math.min(4, used.length);
    for (let d = 0; d < count; d++) sum += shares[used[d]];
    const lean = random() - .5;
    for (let step = 0; step <= segments; step++) {
      const t = first + step, along = step / segments;
      if (step) {
        const o = 2 * (j * segments + step - 1);
        order[o] = t - 1;
        order[o + 1] = t;
        position.copyWithin(t * 3, first * 3, first * 3 + 3);
        normal.copyWithin(t * 3, first * 3, first * 3 + 3);
        coords.copyWithin(t * 2, first * 2, first * 2 + 2);
        for (const m of offsets) m.copyWithin(t * 3, first * 3, first * 3 + 3);
      }
      part[t] = lod.part[index[from]];
      for (let d = 0; d < count; d++) {
        bones[4 * t + d] = used[d];
        weights[4 * t + d] = shares[used[d]] / sum;
      }
      color.fill(shade * tints[j] * (.60 + .54 * along), 3 * t, 3 * t + 3);
      lock[3 * t] = lengths[j];
      lock[3 * t + 1] = along;
      lock[3 * t + 2] = lean;
    }
    for (const id of used) shares[id] = 0;
    used.length = 0;
  }
  geo.setIndex(new THREE.BufferAttribute(order, 1));
  geo.instanceCount = 0;
  return geo;
}
