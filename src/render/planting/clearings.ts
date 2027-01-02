/**
 * Where a planted realm's growth lies low (2027-01-01; docs/FLORA.md, "Planting a realm"): about a fight, from its middle outward in a second, and risen again after it in three; about every foe that is not
 * yet after anyone, and what the fallen have left, so that none is hidden from whoever looks; and between the lens and the investigator. The shader lays each plant down as far as these say (shaders/planted.ts `plantCap`), and what was
 * sculpted goes by the same (stands.ts). It reads the game and writes none of it. Render only.
 */

import type * as THREE from 'three';
import { COOP } from '../../data/coopTuning';
import { PLANTED } from '../../data/plantings';
import { isAbsent, isUnroused, type Game } from '../../systems/components';
import { companionStanding } from '../../systems/coop';
import { CLEARINGS } from '../shaders/planted';
import { plantUniforms } from './material';

const HIGH = 20; // metres: as high as it may grow
const F = PLANTED.fight;
const LEFT = 0.9; // metres about what was left lying
const LENS = 12; // metres: farther from him than this it is no lens of his...
const SHARED = 12 + COOP.frame.most + COOP.frame.lean * 12; // ...but the one lens of two stands off as they part (systems/coop.ts `shareCamera`)

/** How high a plant may stand at (x, z), as the shader has it (the lens's own way apart). */
export function capAt(x: number, z: number): number {
  let cap = HIGH;
  for (const c of plantUniforms.uPlantClear.value) if (c.z > 0) cap = Math.min(cap, c.w + 0.5 * Math.max(0, Math.hypot(x - c.x, z - c.y) - c.z));
  return cap;
}

export interface Clearings {
  update(camera: THREE.Camera, time: number, alpha: number): void;
}

export function createClearings(g: Game): Clearings {
  const fight = { x: 0, z: 0, r: 0, cap: HIGH, since: 0 };
  const near = Array.from({ length: CLEARINGS - 1 }, () => ({ id: -1, d: Infinity, x: 0, z: 0, r: 0 }));
  let last = -1;
  let kept = 0;

  /** Among the nearest that are laid low for, if it is one of them. */
  const keep = (id: number, d: number, x: number, z: number, r: number): void => {
    if (d >= PLANTED.seen.within) return;
    let k = kept < near.length ? kept++ : near.length - 1;
    if (near[k]!.d <= d) return;
    for (; k > 0 && near[k - 1]!.d > d; k--) Object.assign(near[k]!, near[k - 1]!);
    Object.assign(near[k]!, { id, d, x, z, r });
  };

  return {
    update(camera, time, alpha) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const c = g.ecs.c;
      const slots = plantUniforms.uPlantClear.value;
      const tr = c.transform.get(g.player.id);
      if (!tr) return;
      const [mx, mz] = [tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, tr.prev.z + (tr.pos.z - tr.prev.z) * alpha];
      // Who is in the fight, and who is not.
      let [n, sx, sz] = [1, mx, mz];
      kept = 0;
      for (const s of near) [s.id, s.d] = [-1, Infinity];
      for (const [id, brain] of c.brain) {
        if (c.dead.has(id) || isAbsent(g, id) || isUnroused(g, id)) continue;
        const p = c.transform.get(id)?.pos;
        if (!p) continue;
        const d = Math.hypot(p.x - mx, p.z - mz);
        if (brain.state === 'engage' && d < F.most * 1.6) {
          sx += p.x;
          sz += p.z;
          n++;
        } else if (brain.state !== 'hidden') keep(id, d, p.x, p.z, (c.body.get(id)?.radius ?? 0.5) + PLANTED.seen.reach);
      }
      for (const left of [c.drop, c.loot]) for (const id of left.keys()) {
        const p = c.transform.get(id)?.pos;
        if (p) keep(id, Math.hypot(p.x - mx, p.z - mz), p.x, p.z, LEFT);
      }
      if (n > 1) {
        const [x, z] = [sx / n, sz / n];
        let wide = 0;
        for (const [id, brain] of c.brain) {
          const p = brain.state === 'engage' && !c.dead.has(id) ? c.transform.get(id)?.pos : undefined;
          if (p && Math.hypot(p.x - mx, p.z - mz) < F.most * 1.6) wide = Math.max(wide, Math.hypot(p.x - x, p.z - z));
        }
        wide = Math.min(F.most, Math.max(wide, Math.hypot(mx - x, mz - z)) + F.reach);
        if (fight.cap > HIGH * 0.5) Object.assign(fight, { x, z, r: 0.5, cap: 2.2 });
        const go = 1 - Math.exp(-1.6 * dt);
        fight.x += (x - fight.x) * go;
        fight.z += (z - fight.z) * go;
        fight.r = fight.r < wide ? Math.min(wide, fight.r + F.pace * dt) : fight.r + (wide - fight.r) * (1 - Math.exp(-0.5 * dt));
        fight.cap += (F.tall - fight.cap) * (1 - Math.exp(-4.5 * dt));
        fight.since = 0;
      } else if (fight.cap < HIGH) {
        fight.since += dt;
        const up = Math.max(0, fight.since - 0.6) / F.rise; // (it waits a breath)
        fight.cap = up >= 1 ? HIGH : Math.max(fight.cap, F.tall + 3.6 * up * up * (3 - 2 * up));
      }
      slots[0]!.set(fight.x, fight.z, fight.cap < HIGH ? fight.r : 0, fight.cap);
      near.forEach((s, k) => {
        const slot = slots[k + 1]!;
        if (s.id < 0) return void slot.set(0, 0, 0, HIGH);
        const far = Math.max(0, (s.d - PLANTED.seen.within + 6) / 6); // (at the edge of what is looked after it is not yet laid at all)
        slot.set(s.x, s.z, s.r, PLANTED.seen.tall + 4 * far * far);
      });
      const e = camera.matrixWorld.elements;
      const mate = companionStanding(g) ? c.transform.get(g.coop!.seat.id) : undefined;
      const most = mate ? SHARED : LENS;
      const line = (at: THREE.Vector4, x: number, z: number): void => {
        const his = Math.hypot(e[12]! - x, e[14]! - z) < most;
        at.set(x, z, his ? e[12]! : x, his ? e[14]! : z);
      };
      const [one, other] = plantUniforms.uPlantLens.value;
      line(one!, mx, mz);
      if (mate) line(other!, mate.prev.x + (mate.pos.x - mate.prev.x) * alpha, mate.prev.z + (mate.pos.z - mate.prev.z) * alpha);
      else other!.set(mx, mz, mx, mz);
    },
  };
}
