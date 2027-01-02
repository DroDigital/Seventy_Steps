/**
 * What is seen on the sea and in it (round 30: a tentacle, now and then; made over 2026-12-31: docs/HORIZON.md; data/seaSights.ts). When the investigator looks out over open
 * water something comes, by the realm: one thing out where the ships go, and one before the shore, each in its own time and never the same twice
 * running where the realm has another that can come; and they come the oftener the less sound the mind is. Never in a dungeon or in a fight, and never where land or a far body stands in its way. It is never a creature, and
 * never touched. This chooses, places and calls them on; what each is stands in render/sights/. Render only.
 */

import * as THREE from 'three';
import type { SampleSetId } from '../data/samples';
import { ANY_SIGHTS, REALM_SIGHTS, SIGHT_BODY, SIGHTS, SIGHT_TIMES, type SightId, type SightReach } from '../data/seaSights';
import { getRegion } from '../data/regions';
import { SKY, WORLD } from '../data/tuning';
import type { ParticleSpec } from './particles';
import { SEA } from './sea';
import { AMP_SUM, seaHeight } from './seaWaves';
import { fetchFar } from './far/farLibrary';
import { createArms } from './sights/arms';
import { createCityBelow, createPasser } from './sights/below';
import type { Sight, SightAir, SightPlace } from './sights/kit';
import { createLeviathan } from './sights/leviathan';
import { createBlackGalley, createDerelict, createGalleys, createWhiteShip } from './sights/ships';
import { createWatchersInSea } from './sights/watchers';
import { worldUniforms } from './worldMaterial';

export interface SightScene {
  region: string | null;
  camera: THREE.Camera;
  hidden: boolean; // indoors, or underground: nothing of it is drawn
  calm: boolean; // no fight, nothing being said: something new may come
  madness: number; // 0..1
  overcast: number; // 0..1
  phase: number; // the share of the night that is gone
}

export interface SightDeps {
  ground(x: number, z: number): number;
  /** Whether a far body stands within `within` metres of a place (render/skyline.ts). */
  stands(x: number, z: number, within: number): boolean;
  spawn(p: ParticleSpec): void;
  sound(set: SampleSetId, gain: number, pitch: number): void;
}

export interface SeaSights {
  /** Whether all that is on now has come. */
  readonly ready: boolean;
  update(time: number, s: SightScene): void;
  /** Calls one up before whoever watches, `at` seconds into it (the studio's and the tests'). */
  call(id: SightId, at?: number, side?: 1 | -1, seed?: number): void;
  /** What is on now. */
  readonly now: readonly SightId[];
}

const MAKERS: Readonly<Record<SightId, (scene: THREE.Scene) => Sight>> = {
  white_ship: createWhiteShip, galleys: createGalleys, black_galley: createBlackGalley, derelict: createDerelict, leviathan: createLeviathan,
  arms: (scene) => createArms(scene, false), crown: (scene) => createArms(scene, true), watchers: createWatchersInSea, passer: createPasser, city_below: createCityBelow,
};

/** Whether the sea lies open before (x, z) toward `yaw`: from `near` metres off out to `far`. Pure. */
export function openSea(x: number, z: number, yaw: number, near: number, far: number, water: (x: number, z: number) => boolean): boolean {
  for (let d = near; d <= far; d += 14) if (!water(x + Math.sin(yaw) * d, z + Math.cos(yaw) * d)) return false;
  return true;
}

/** One of a realm's sights of one reach, by their weights: none the last was, unless it is the only one. `roll`: 0..1. Pure. */
export function chooseSight(region: string, reach: SightReach, roll: number, last: SightId | null, fits: (id: SightId) => boolean): SightId | null {
  const all = (Object.entries(REALM_SIGHTS[region] ?? ANY_SIGHTS) as [SightId, number][]).filter(([id]) => SIGHTS[id].reach === reach && fits(id));
  const some = all.length > 1 ? all.filter(([id]) => id !== last) : all;
  let at = roll * some.reduce((a, [, w]) => a + w, 0);
  for (const [id, w] of some) if ((at -= w) < 0) return id;
  return some.at(-1)?.[0] ?? null;
}

interface Slot { on: SightId | null; place: SightPlace | null; born: number; age: number; last: SightId | null; looked: number; next: number }

export function createSeaSights(scene: THREE.Scene, deps: SightDeps): SeaSights {
  const made = new Map<SightId, Sight>();
  const sight = (id: SightId): Sight => {
    let s = made.get(id);
    if (!s) made.set(id, (s = MAKERS[id](scene)));
    return s;
  };
  const slots: Record<SightReach, Slot> = { far: fresh(), near: fresh() };
  function fresh(): Slot {
    return { on: null, place: null, born: 0, age: -1, last: null, looked: 0, next: Infinity };
  }
  const water = (x: number, z: number): boolean => deps.ground(x, z) < WORLD.seaLevel - 1.2;
  const mean = 0.5 * AMP_SUM * 0.35;
  const sea = (x: number, z: number): number => {
    const h = seaHeight(x, z, worldUniforms.uTime.value as number, SEA.chop.value);
    return Number.isFinite(h) ? h : mean;
  };
  const forward = new THREE.Vector3();
  const was = new THREE.Vector3(NaN, NaN, NaN);
  let last = -1;
  let of = ''; // the realm whose sights have been sent for
  let called: { id: SightId; at: number; side: 1 | -1; seed: number } | null = null;

  function stop(slot: Slot): void {
    if (slot.on) sight(slot.on).end();
    slot.last = slot.on ?? slot.last;
    slot.on = null;
  }

  function start(slot: Slot, id: SightId, place: SightPlace, born: number): void {
    stop(slot);
    Object.assign(slot, { on: id, place, born, age: -1 });
    sight(id).begin(place, water);
  }

  /** A clear course for it before the watcher: to one hand or the other, a little round from the way they look. */
  function courseFor(id: SightId, region: string, at: THREE.Vector3, yaw: number): SightPlace | null {
    const s = sight(id);
    const hand = Math.random() < 0.5 ? 1 : -1;
    for (const off of [0, 0.22, -0.22, 0.42, -0.42]) {
      for (const side of [hand, -hand] as (1 | -1)[]) {
        const p: SightPlace = { region, x: at.x, z: at.z, yaw: yaw + off, side, seed: 1 + Math.random() * 1000 };
        const way = s.course?.(p) ?? [];
        if (way.every(([x, z]) => water(x, z) && !deps.stands(x, z, 40))) return p;
      }
    }
    return null;
  }

  return {
    get ready() {
      return called === null && Object.values(slots).every((s) => !s.on || sight(s.on).ready);
    },
    get now() {
      return Object.values(slots).flatMap((s) => (s.on ? [s.on] : []));
    },
    call(id, at = 0, side = 1, seed = 5) {
      called = { id, at, side, seed };
    },
    update(time, s) {
      const dt = last < 0 ? 0 : Math.min(0.2, Math.max(0, time - last));
      last = time;
      const { position } = s.camera;
      const leapt = was.distanceToSquared(position) > SKY.jump * SKY.jump; // (a journey, or a death)
      was.copy(position);
      s.camera.getWorldDirection(forward);
      const yaw = Math.atan2(forward.x, forward.z);
      const region = s.region ?? '';
      if (region !== of && !s.hidden) { // what may come here is sent for as the realm is come into, so that nothing stops for it
        of = region;
        void fetchFar(Object.keys(REALM_SIGHTS[region] ?? ANY_SIGHTS).flatMap((id) => SIGHT_BODY[id as SightId] ?? []));
      }
      if (called && sight(called.id).ready) {
        const slot = slots[SIGHTS[called.id].reach];
        if (slot.on !== called.id) start(slot, called.id, { region, x: position.x, z: position.z, yaw, side: called.side, seed: called.seed }, time - called.at);
        slot.born = time - called.at;
        called = null;
      }
      const open = !s.hidden && s.calm && !!getRegion(region)?.biome.sea && openSea(position.x, position.z, yaw, 34, 132, water);
      for (const reach of ['far', 'near'] as const) {
        const slot = slots[reach];
        if (slot.on) continue;
        slot.looked = open ? slot.looked + dt : Math.max(0, slot.looked - dt * 2);
        if (slot.next === Infinity && slot.looked > SIGHT_TIMES.first[reach]) slot.next = time;
        if (!open || time < slot.next) continue;
        const id = chooseSight(region, reach, Math.random(), slot.last, (k) => s.overcast <= (SIGHTS[k].overcast ?? 1) && s.phase >= (SIGHTS[k].hours?.[0] ?? 0) && s.phase <= (SIGHTS[k].hours?.[1] ?? 1));
        if (!id || !sight(id).ready) { // (what it is made of is fetched the first time it is wanted)
          slot.next = time + 1.5;
          continue;
        }
        const p = courseFor(id, region, position, yaw);
        if (p) start(slot, id, p, time);
        else slot.next = time + 4;
      }
      const air: SightAir = { time, clock: worldUniforms.uTime.value as number, dt, camera: s.camera, sea, water, spawn: deps.spawn };
      for (const reach of ['far', 'near'] as const) {
        const slot = slots[reach];
        if (!slot.on) continue;
        const age = time - slot.born;
        for (const q of SIGHTS[slot.on].sounds) if (slot.age < q.at && age >= q.at && age - q.at < 1) deps.sound(q.set, q.gain, q.pitch);
        slot.age = age;
        if (!s.hidden && !leapt && sight(slot.on).update(age, air)) continue; // (one who walks over into the next realm sees it to its end)
        stop(slot);
        const [soon, late] = SIGHT_TIMES.every[reach];
        slot.next = time + (soon + (late - soon) * Math.random()) * (1 - SIGHT_TIMES.mad * s.madness);
      }
    },
  };
}
