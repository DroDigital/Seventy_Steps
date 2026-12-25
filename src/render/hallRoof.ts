/**
 * What hangs under a boss hall's roof (round 108; data/hallLore.ts says what): a dome's ribs running out from its boss, an oculus of
 * the night over the middle, painted stars, chandeliers of iron and candles, chains, hanging lamps, the Terrible Old Man's bottles on
 * their strings, icicles from the cold room's pipes, frayed ropes; and over an open hall (Beyond the Gate) only shards adrift in the
 * air. Nothing roofed hangs lower than 3.5 m over the floor, and none of it over the middle of the fight but the dome's and the sky's
 * flat faces. Render only.
 */

import * as THREE from 'three';
import type { Rng } from '../core/rng';
import type { HallLore, RoofThing } from '../data/hallLore';
import { HALL_VAULTS } from '../data/hallVaults';
import { DUNGEON } from '../data/tuning';
import { floorRange, roomPoint, type RoomLayout } from '../world/dungeonKit';
import { hueOf } from './flameRamp';
import type { HallOut } from './hallWalls';
import { hangLamp } from './hangLamp';
import { candleStub, globeLamp, together } from './lampForms';
import { tint } from './meshKit';
import { moving } from './motion';
import { scaleRgb, type Rgb } from './palette';
import type { LightSpot } from './worldLights';

const IRON: Rgb = [0.24, 0.24, 0.27];
const ROPE: Rgb = [0.46, 0.4, 0.3];
const LOWEST = 3.5; // metres over the floor nothing hung comes lower than

type Ctx = { r: RoomLayout; top: number; floor: number; c: Rgb; glow: Rgb; out: HallOut; lights: LightSpot[]; rng: Rng; all: readonly RoofThing[] };

/** A vertical piece hung from `top` at room-local (u, v), `len` long. */
const drop = (r: RoomLayout, u: number, v: number, top: number, len: number, w: number, c: Rgb): THREE.BufferGeometry => {
  const p = roomPoint(r, u, v);
  return tint(new THREE.BoxGeometry(w, len, w).translate(p.x, top - len / 2, p.z), c);
};
/** A flat disc facing down at height `y`. */
const ceilingDisc = (r: RoomLayout, u: number, v: number, y: number, rad: number, c: Rgb, sides = 32): THREE.BufferGeometry => {
  const p = roomPoint(r, u, v);
  return tint(new THREE.CircleGeometry(rad, sides).rotateX(Math.PI / 2).translate(p.x, y, p.z), c);
};
/** A beam under the ceiling from (u0, v0) to (u1, v1), its top at `y`. */
const rib = (r: RoomLayout, u0: number, v0: number, u1: number, v1: number, y: number, w: number, h: number, c: Rgb): THREE.BufferGeometry => {
  const [a, b] = [roomPoint(r, u0, v0), roomPoint(r, u1, v1)];
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  return tint(new THREE.BoxGeometry(w, h, len).rotateY(Math.atan2(b.x - a.x, b.z - a.z)).translate((a.x + b.x) / 2, y - h / 2, (a.z + b.z) / 2), c);
};

const THINGS: Record<RoofThing, (x: Ctx) => void> = {
  dome({ r, top, c, out, all }) { // ribs from a boss in the middle out to the walls, and rings of them
    const h = r.half - 0.6;
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      out.trim.push(rib(r, Math.sin(a) * 1.6, Math.cos(a) * 1.6, Math.sin(a) * h, Math.cos(a) * h, top - 0.02, 0.3, 0.45, scaleRgb(c, 0.9)));
    }
    for (const rr of [8, 16]) for (let k = 0; k < 16; k++) {
      const [a, b] = [(k / 16) * Math.PI * 2, ((k + 1) / 16) * Math.PI * 2];
      out.trim.push(rib(r, Math.sin(a) * rr, Math.cos(a) * rr, Math.sin(b) * rr, Math.cos(b) * rr, top - 0.02, 0.24, 0.32, scaleRgb(c, 0.84)));
    }
    const p = roomPoint(r, 0, 0);
    if (!all.includes('oculus')) out.trim.push(tint(new THREE.CylinderGeometry(1.7, 1.2, 0.6, 32).translate(p.x, top - 0.3, p.z), scaleRgb(c, 0.8))); // its boss, where no eye is open
  },
  oculus({ r, top, c, glow, out }) { // the night through an eye in the roof, in a ring of stone
    const p = roomPoint(r, 0, 0);
    out.trim.push(tint(new THREE.TorusGeometry(1.5, 0.22, 8, 32).rotateX(Math.PI / 2).translate(p.x, top - 0.24, p.z), scaleRgb(c, 0.8)));
    out.shine.push(ceilingDisc(r, 0, 0, top - 0.04, 1.4, scaleRgb(glow, 0.55)));
  },
  stars({ r, top, glow, out, rng }) {
    for (let k = 0; k < 90; k++) {
      const [u, v] = [(rng() * 2 - 1) * (r.half - 1.5), (rng() * 2 - 1) * (r.half - 1.5)];
      if (Math.hypot(u, v) < 2.2) continue;
      out.shine.push(ceilingDisc(r, u, v, top - 0.01, 0.05 + rng() * 0.08, scaleRgb(glow, 0.7 + rng() * 0.3), 5));
    }
  },
  chandelier({ r, top, floor, out, lights }) {
    for (const v of [-9, 9]) {
      const y = Math.max(floor + LOWEST + 0.2, top - 2.2);
      const p = roomPoint(r, 0, v);
      out.iron.push(tint(new THREE.TorusGeometry(1.4, 0.06, 8, 32).rotateX(Math.PI / 2).translate(p.x, y, p.z), IRON));
      for (let k = 0; k < 3; k++) { // its chains up to the roof
        const a = (k / 3) * Math.PI * 2;
        out.iron.push(drop(r, Math.sin(a) * 1.3, v + Math.cos(a) * 1.3, top, top - y, 0.04, IRON));
      }
      const candles = together(Array.from({ length: 10 }, (_, k) => { // (2026-12-23: each a flame, and the ring of them one light; they were lumps that lit nothing)
        const [a, tall] = [(k / 10) * Math.PI * 2, 0.17 + 0.1 * ((k * 0.618) % 1)];
        const q = roomPoint(r, Math.sin(a) * 1.4, v + Math.cos(a) * 1.4);
        return [candleStub(tall, 0.042), q.x - p.x, 0.055, q.z - p.z] as const;
      }));
      hangLamp(out, lights, { ...candles, flame: 0.75 }, [p.x, y, p.z]);
    }
  },
  chains({ r, top, floor, out, rng }) {
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + rng() * 0.3;
      const rr = 15 + rng() * 5;
      const len = Math.min(1 + rng() * 1.5, top - floor - LOWEST);
      for (let y = top; y > top - len; y -= 0.18) out.trim.push(drop(r, Math.sin(a) * rr, Math.cos(a) * rr, y, 0.16, Math.round(y / 0.18) % 2 ? 0.1 : 0.05, IRON));
      out.wall.push(drop(r, Math.sin(a) * rr, Math.cos(a) * rr, top - len, 0.3, 0.08, scaleRgb(IRON, 1.3)));
    }
  },
  lamps({ r, top, floor, glow, out, lights }) {
    for (const [u, v] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) {
      const len = Math.min(1.7, top - floor - LOWEST - 0.5);
      const p = roomPoint(r, u, v);
      const swing = { pivot: [p.x, top, p.z] as const, axis: [u > 0 ? 0.6 : -0.6, 0, v > 0 ? 0.8 : -0.8] as const, swing: 0.045, rate: 0.9 + (u + v > 0 ? 0.17 : 0), phase: u * 0.7 + v * 0.3 }; // 2026-12-12: a lamp on its chain is never quite still
      out.iron.push(moving(drop(r, u, v, top, len, 0.03, IRON), swing));
      const hue = hueOf(glow);
      hangLamp(out, lights, globeLamp(1, glow), [p.x, top - len, p.z], swing, undefined, hue === 'warm' ? {} : { hue });
    }
  },
  pendulums({ r, top, floor, out, rng }) { // bottles on their strings, a lead pendulum in each
    for (let k = 0; k < 16; k++) {
      const a = rng() * Math.PI * 2;
      const rr = 6 + rng() * 14;
      const [u, v] = [Math.sin(a) * rr, Math.cos(a) * rr];
      const len = Math.min(0.6 + rng() * 1.2, top - floor - LOWEST - 0.5);
      const p = roomPoint(r, u, v);
      const y = top - len;
      const swing = { pivot: [p.x, top, p.z] as const, axis: [Math.cos(a * 3.1), 0, Math.sin(a * 3.1)] as const, swing: 0.1 + rng() * 0.12, rate: 1.1 + rng() * 0.9, phase: rng() * 6.28 }; // 2026-12-12: each on its string, as the tale has them answer him
      out.trim.push(moving(drop(r, u, v, top, len, 0.02, ROPE), swing));
      out.wall.push(moving(tint(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8).translate(p.x, y - 0.06, p.z), [0.2, 0.3, 0.24]), swing), moving(tint(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 16).translate(p.x, y - 0.27, p.z), [0.16, 0.26, 0.2]), swing));
      out.wall.push(moving(tint(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12).translate(p.x, y - 0.41, p.z), [0.42, 0.42, 0.44]), swing)); // (its lead lies on its bottom, seen through the glass)
    }
  },
  icicles({ r, top, floor, out, rng }) {
    for (let k = 0; k < 70; k++) {
      const [u, v] = [(rng() > 0.5 ? 1 : -1) * (r.half - 1.2 - rng() * 2.6), (rng() * 2 - 1) * (r.half - 1)];
      const [pu, pv] = rng() > 0.5 ? [u, v] : [v, u];
      const len = Math.min(0.3 + rng() * 1.1, top - floor - LOWEST);
      const p = roomPoint(r, pu, pv);
      out.wall.push(tint(new THREE.CylinderGeometry(0.06 + rng() * 0.05, 0.01, len, 8).translate(p.x, top + 0.02 - len / 2, p.z), [0.82, 0.88, 0.94])); // (from the ceiling itself: 2026-12-22, they hung 65 cm under it)
    }
  },
  ropes({ r, top, floor, out, rng }) {
    for (let k = 0; k < 9; k++) {
      const [u, v] = [(rng() * 2 - 1) * (r.half - 3), (rng() * 2 - 1) * (r.half - 3)];
      if (Math.hypot(u, v) < 9) continue;
      const p = roomPoint(r, u, v);
      out.beam.push(moving(drop(r, u, v, top, Math.min(1.2 + rng() * 1.2, top - floor - LOWEST), 0.05, ROPE), { pivot: [p.x, top, p.z], axis: [Math.cos(k * 2.3), 0, Math.sin(k * 2.3)], swing: 0.06, rate: 0.8 + (k % 4) * 0.15, phase: k * 1.3 })); // 2026-12-12: stirring in the draught
    }
  },
  shards({ r, floor, glow, out, rng }) { // beyond the gate: what is left of something, adrift overhead
    for (let k = 0; k < 22; k++) {
      const a = rng() * Math.PI * 2;
      const rr = 4 + rng() * 17;
      const p = roomPoint(r, Math.sin(a) * rr, Math.cos(a) * rr);
      const y = floor + 7.5 + rng() * 7;
      const s = 0.5 + rng() * 1.4;
      const drift = { pivot: [p.x, y, p.z] as const, spin: (k % 2 ? 1 : -1) * (0.04 + (k % 5) * 0.02), bob: 0.25 + (k % 4) * 0.12, bobRate: 0.3 + (k % 3) * 0.11, phase: k * 1.9 }; // 2026-12-12: adrift, each turning and rising on its own slow time
      out.wall.push(moving(tint(new THREE.OctahedronGeometry(s, 0).scale(0.4, 1.4, 0.4).rotateZ(rng() - 0.5).rotateY(rng() * 3).translate(p.x, y, p.z), [0.1, 0.1, 0.14]), drift));
      if (k % 3 === 0) out.glow.push(moving(tint(new THREE.OctahedronGeometry(s * 0.18, 0).translate(p.x, y, p.z), glow), drift));
    }
  },
};

/** Things that hang in the air, with nothing to hang from: all an open hall takes. */
const FLOATS = new Set<RoofThing>(['shards']);
/** What a flat ceiling was drawn as, where there is a raised roof to be it (2026-12-25: data/hallVaults.ts). */
const PAINTED = new Set<RoofThing>(['dome', 'oculus']);

/** What a boss hall's lore hangs under its roof (or in its air), into `out`. */
export function hallRoof(r: RoomLayout, lore: HallLore, c: Rgb, open: boolean, out: HallOut, lights: LightSpot[], rng: Rng): void {
  const top = floorRange(r)[1] + DUNGEON.height - 0.05;
  for (const thing of lore.roof) {
    if (open && !FLOATS.has(thing)) continue;
    if (!open && FLOATS.has(thing)) continue;
    if (!open && PAINTED.has(thing) && HALL_VAULTS[r.def.boss![0]!]) continue;
    THINGS[thing]({ r, top, floor: floorRange(r)[1], c, glow: lore.glow, out, lights, rng, all: lore.roof });
  }
}
