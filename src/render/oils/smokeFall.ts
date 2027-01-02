/**
 * What falls off an oiled blade like breath (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"): the white smoke of phosphorus and the cold air about rime, both heavier than the night's. A thin sheet of it comes off the steel all along
 * it, sinks, frays and is gone; where the blade is swung it is drawn out thin behind it, for there is no more of it than there was. In the world, not in the weapon's frame. Render only.
 */

import * as THREE from 'three';
import { OIL_FALL } from '../../data/oilLook';
import type { WornOil } from '../bladeCoat';
import { OIL_FALL_FRAG, OIL_FALL_VERT } from '../shaders/bladeOil';
import { worldUniforms } from '../worldMaterial';
import type { BladeSteel, SteelPlace } from './bladeSteel';
import { coatGiven, type CoatGiven } from './coatView';

export interface SmokeFall {
  readonly mesh: THREE.Mesh;
  /** What there is of it at `time` (render seconds); `much`: how much comes off now, 1 as from a fresh coat at rest. */
  update(o: WornOil, steel: BladeSteel, much: number, time: number): void;
  clear(): void;
}

interface Row {
  at: number; // when it came off
  p: Float32Array; // where, all along the steel
  much: number;
}

const ALONG = 14;
const OFTEN = 0.04; // seconds from one row to the next
const ROWS = Math.ceil(OIL_FALL.life / OFTEN) + 2;

/** How far it has sunk, so many seconds after it came off. */
export const sunk = (age: number): number => OIL_FALL.sinks[0] * age + (OIL_FALL.sinks[1] * age * age) / 2;
/** What is left of its thickness where the steel went at `speed` metres a second as it came off. */
export const drawnThin = (speed: number): number => OIL_FALL.fast / (OIL_FALL.fast + speed);

/** `given`: what the shaders are told of the coat it comes from (coatView.ts). */
export function createSmokeFall(given: CoatGiven = coatGiven()): SmokeFall {
  const geo = new THREE.BufferGeometry();
  const [pos, smoke] = [3, 4].map((n) => new THREE.BufferAttribute(new Float32Array(ROWS * ALONG * n), n).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('position', pos);
  geo.setAttribute('aSmoke', smoke);
  const index: number[] = [];
  for (let r = 0; r < ROWS - 1; r++) for (let i = 0; i < ALONG - 1; i++) {
    const a = r * ALONG + i;
    index.push(a, a + 1, a + ALONG, a + 1, a + ALONG + 1, a + ALONG);
  }
  geo.setIndex(index);
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, ...given }, vertexShader: OIL_FALL_VERT, fragmentShader: OIL_FALL_FRAG, side: THREE.DoubleSide, depthWrite: false }));
  mesh.name = 'oil smoke';
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 1; // (after the steel, which hides what falls behind it)
  const rows: Row[] = []; // newest first: the first of them is the steel's own place, and moves with it
  const place: SteelPlace = { at: new THREE.Vector3(), out: new THREE.Vector3(), along: 0, edge: 0 };
  const at = new THREE.Vector3();

  return {
    mesh,
    update(o, steel, much, time) {
      if (rows[0] && (time < rows[0].at || time - rows[0].at > 0.5)) rows.length = 0; // (a clock set back, or a long while unseen)
      if (!rows[0] || !rows[1] || rows[0].at - rows[1].at >= OFTEN) rows.unshift({ at: time, p: new Float32Array(ALONG * 3), much });
      const now = rows[0];
      [now.at, now.much] = [time, much];
      for (let i = 0; i < ALONG; i++) {
        steel.on(o.from + ((o.ran - o.from) * i) / (ALONG - 1), 0.5, i % 2 ? 1 : -1, place);
        at.copy(place.at).applyMatrix4(o.weapon.matrixWorld).toArray(now.p, i * 3);
      }
      while (rows.length > 2 && time - rows[rows.length - 2].at > OIL_FALL.life) rows.pop();
      rows.length = Math.min(rows.length, ROWS);
      if (rows.length < 2) {
        mesh.visible = false;
        return;
      }
      let any = false;
      rows.forEach((row, r) => {
        const age = time - row.at;
        const [late, soon] = r + 1 < rows.length && (r > 0 || row.at - rows[1].at > OFTEN / 3) ? [row, rows[r + 1]] : r > 0 ? [rows[r - 1], row] : [rows[1], rows[2] ?? rows[1]]; // (its speed there; of a row just begun that of the one before)
        const took = Math.max(1e-3, late.at - soon.at);
        any ||= row.much > 0.01;
        for (let i = 0; i < ALONG; i++) {
          const [x, y, z] = [row.p[i * 3], row.p[i * 3 + 1], row.p[i * 3 + 2]];
          const own = i * 1.7 + row.at * 2.3;
          const strays = OIL_FALL.strays * age;
          pos.setXYZ(r * ALONG + i, x + Math.sin(own) * strays, y - sunk(age), z + Math.cos(own * 1.3) * strays);
          const speed = Math.hypot(late.p[i * 3] - soon.p[i * 3], late.p[i * 3 + 1] - soon.p[i * 3 + 1], late.p[i * 3 + 2] - soon.p[i * 3 + 2]) / took;
          smoke.setXYZW(r * ALONG + i, (i / (ALONG - 1)) * steel.long, row.at % 512, Math.min(1, age / OIL_FALL.life), row.much * drawnThin(speed));
        }
      });
      geo.setDrawRange(0, (rows.length - 1) * (ALONG - 1) * 6);
      pos.needsUpdate = smoke.needsUpdate = true;
      mesh.visible = any;
    },
    clear() {
      rows.length = 0;
      mesh.visible = false;
    },
  };
}
