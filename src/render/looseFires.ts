/**
 * The fires that belong to no place (2026-12-22): a flask of oil going up and the pool it leaves, a horror's flame, a trap's jet, a candle just lit. They were
 * each made of glowing discs of their own; now whoever has one says so here and it is drawn from the same book as every fire of the world (render/flames.ts).
 * `throwFire`: a body of fire thrown up, seen once, that lives by its own clock. `standFire`: a flame that burns as long as it is said, once for each picture.
 * `kindle`: the light a fire that stands a while gives; the world's lamps take it in with their own (render/worldLights.ts), so it lights the walls, throws
 * shadows and is heard, but it is no lamp to rest by: the simulation (`lightAt`) knows nothing of it, unless it is said to mend the mind (`mendsSanity`: the
 * lantern somebody who waits has with them). The module holds those that are alive. Render only.
 */

import type * as THREE from 'three';
import { FIRE_BOOK } from '../data/fireIndex';
import { createFlames, type FlameForm, type FlameHue } from './flames';
import type { LightSpot } from './worldLights';

export type Axis = readonly [number, number, number];

export interface FireLook {
  hue?: FlameHue;
  gain?: number; // how hot (1)
  own?: number; // a number of its own, 0..1, for its beat and its turn
  axis?: Axis; // the way it burns, of length 1 (up)
  wide?: number; // how wide it is drawn (1: as it was simulated)
  bend?: number; // how far the end of one that burns sideways turns up, a share of its height (0.3)
}
export interface StandingFire extends FireLook {
  form?: FlameForm; // (a torch's tongue)
  full?: number; // metres it stands when it burns whole, which sets how quickly it burns: one number while it lives, whatever its height does (flames.ts `paceOf`; its form's own pace where it is not said)
}
export interface ThrownFire extends FireLook {
  delay?: number; // seconds before it begins
  pace?: number; // how quickly it is seen, 1 its own
  vx?: number; // m/s
  vy?: number;
  vz?: number;
  drag?: number; // per second (2)
}

interface Thrown {
  x: number;
  y: number;
  z: number;
  height: number;
  o: ThrownFire;
  own: number;
  born: number; // the render second it begins (NaN until it is first drawn: who throws it does not know the clock)
}
interface Standing {
  x: number;
  y: number;
  z: number;
  height: number;
  o: StandingFire;
}

const MOST = 640; // of either kind (a dozen pools of a horror's fire at once are three hundred flames)
const SEEN = FIRE_BOOK.fires.burst.frames / FIRE_BOOK.fps; // seconds a thrown one lasts
const thrown: Thrown[] = [];
const standing: Standing[] = [];
const lit = new Map<unknown, LightSpot & { power: number }>();

/** A body of fire `height` metres tall thrown up from (x, y, z). */
export function throwFire(x: number, y: number, z: number, height: number, o: ThrownFire = {}): void {
  if (thrown.length >= MOST) thrown.shift();
  thrown.push({ x, y, z, height, o, own: o.own ?? Math.random(), born: NaN });
}

/** A flame `height` metres tall standing on (x, y, z), in the next picture. */
export function standFire(x: number, y: number, z: number, height: number, o: StandingFire = {}): void {
  if (standing.length < MOST) standing.push({ x, y, z, height, o });
}

/** The light of a fire that stands a while, by a key of its owner's: laid, changed (its place, its `power`), or put out (null). */
export function kindle(key: unknown, spot: (LightSpot & { power: number }) | null): void {
  const was = lit.get(key);
  if (!spot) lit.delete(key);
  else if (was) Object.assign(was, spot); // (the same light, for whoever eases it by itself: render/lightSight.ts)
  else lit.set(key, { ...spot });
}

/** Those alight now. */
export const kindled = (): Iterable<LightSpot> => lit.values();

/** Puts them all out (a new world, the tests). */
export function putOutLooseFires(): void {
  thrown.length = standing.length = 0;
  lit.clear();
}

export interface LooseFires {
  /** Draws them as `eye` sees them at `time` (render seconds): after everything that lays one, before the particles. */
  update(eye: { x: number; y: number; z: number }, time: number): void;
}

export function createLooseFires(scene: THREE.Scene): LooseFires {
  const batch = createFlames(MOST * 2);
  scene.add(batch.mesh);
  const put = (x: number, y: number, z: number, height: number, own: number, o: FireLook, form: FlameForm, age: number, full?: number): boolean =>
    batch.put(x, y, z, height, own, (own * 11) % 2 < 1 ? 1 : -1, o.hue ?? 'warm', o.gain ?? 1, form, age, o.axis, o.wide, o.bend, full);
  return {
    update(eye, time) {
      batch.begin(eye);
      for (let i = thrown.length - 1; i >= 0; i--) {
        const f = thrown[i];
        if (Number.isNaN(f.born)) f.born = time + (f.o.delay ?? 0);
        const [t, pace, drag] = [time - f.born, f.o.pace ?? 1, f.o.drag ?? 2];
        if (t * pace >= SEEN) thrown.splice(i, 1);
        else if (t >= 0) {
          const gone = drag > 0 ? (1 - Math.exp(-drag * t)) / drag : t; // the seconds' worth of its first speed it has gone
          put(f.x + (f.o.vx ?? 0) * gone, f.y + (f.o.vy ?? 0) * gone, f.z + (f.o.vz ?? 0) * gone, f.height, f.own, f.o, 'burst', t * pace);
        }
      }
      for (const s of standing) put(s.x, s.y, s.z, s.height, s.o.own ?? 0, s.o, s.o.form ?? 'torch', -1, s.o.full);
      standing.length = 0;
      batch.end();
    },
  };
}
