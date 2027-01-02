/**
 * What the ways of the strange lands' growth must be told as one walks (2027-01-02; data/plantWays.ts; shaders/ways.ts; docs/FLORA.md, "What grows where nothing should"): where the two places are that
 * go after the investigator, how far the court's dance has gone, and, where time stands, which hour each stretch of the land stands in: a stretch nobody has looked at for a moment stands in another when it
 * is looked at again, and never changes while it is seen. And how what was sculpted (stands.ts) keeps the same ways. Render only.
 */

import * as THREE from 'three';
import { hash2 } from '../../core/rng';
import { PLANTINGS } from '../../data/plantings';
import { PLANT_WAYS, WAY, type PlantWay } from '../../data/plantWays';
import { heartOf } from '../../world/landHeart';
import { beatsBy, COURT_CLOCK, COURT_TEMPO } from '../courtTime';
import { worldUniforms } from '../worldMaterial';

const wayOf = (region: string): PlantWay | undefined => PLANTINGS[region]?.way;

interface Worn { readonly region: string; readonly uWay: THREE.Vector4; readonly uWayAt: THREE.Vector4 }
const worn: Worn[] = [];
const who = new THREE.Vector4(1e6, 0, 1e6, 0);

/** What a realm's plants wear of it: one to a material, for each of its drawings may be told another hour. Where its hour stands still no wind blows from anywhere, and it is bent to where its gust went (`combed`). */
export function wayUniforms(region: string): Record<string, THREE.IUniform> {
  const way = wayOf(region);
  const w: Worn = { region, uWay: new THREE.Vector4(way ? PLANT_WAYS[way] : 0, way ? WAY.wind[way] : 1, 0, 1), uWayAt: new THREE.Vector4() };
  if (way) worn.push(w);
  const to = PLANTINGS[region]?.combed?.to ?? 0;
  return { uWay: { value: w.uWay }, uWayAt: { value: w.uWayAt }, uWayWho: { value: who }, ...(way === 'stilled' ? { uWindDir: { value: new THREE.Vector2(Math.sin(to), Math.cos(to)) } } : {}) };
}

/** A moment of it, with the investigator at (x, z). */
export function moveWays(dt: number, x: number, z: number): void {
  for (const [i, j, pace] of [[0, 1, WAY.turning.after[0]], [2, 3, WAY.turning.after[1]]] as const) {
    const [ox, oz] = [who.getComponent(i), who.getComponent(j)];
    const k = Math.hypot(x - ox, z - oz) > 60 ? 1 : 1 - Math.exp(-dt * pace); // (one who has come through a gate finds them turned to him)
    who.setComponent(i, ox + (x - ox) * k);
    who.setComponent(j, oz + (z - oz) * k);
  }
  if (!COURT_CLOCK.told) COURT_CLOCK.swing += dt * COURT_TEMPO[0]!;
  COURT_CLOCK.told = false;
  for (const w of worn) {
    if (w.uWay.x !== PLANT_WAYS.danced) continue;
    w.uWay.z = COURT_CLOCK.swing * 2; // (two beats to a step: courtTime.ts)
    const at = heartOf(PLANTINGS[w.region]!);
    if (at) w.uWayAt.set(at.x, at.z, 0, 0);
  }
}

/** The hours of a land that stands still, a stretch of it at a time. */
interface Hour { n: number; seen: number }
const hours = new Map<string, Hour>();
const forget = 400; // stretches kept in mind

/** Has a square of such a land (x0, z0, its corner) stand in its stretch's hour whenever it is drawn. `eye`: it is then seen; its shadow alone is not. */
export function standStill(mesh: THREE.Mesh, region: string, x0: number, z0: number, eye: boolean): void {
  if (wayOf(region) !== 'stilled') return;
  const { cell, unseen, hours: apart, least } = WAY.stilled;
  const [cx, cz] = [Math.floor(x0 / cell), Math.floor(z0 / cell)];
  const key = `${cx},${cz}`;
  const own = hash2(cx, cz, 977);
  mesh.onBeforeRender = (_r, _s, _c, _g, material) => {
    const now = worldUniforms.uTime.value as number;
    let h = hours.get(key);
    if (!h) {
      if (hours.size > forget) hours.clear();
      hours.set(key, (h = { n: Math.floor(own * 7), seen: now }));
    }
    if (eye) {
      if (now - h.seen > unseen || now < h.seen) h.n++;
      h.seen = now;
    }
    const m = material as THREE.ShaderMaterial;
    const v = m.uniforms.uWay!.value as THREE.Vector4;
    v.z = (own * 31 + h.n) * apart;
    v.w = (h.n % 2 ? -1 : 1) * (least + (1 - least) * hash2(cx, cz, 31 + h.n));
    m.uniformsNeedUpdate = true;
  };
}

/** How a sculpted thing of a realm is moved by its way: turned to face `yaw`, leaned toward (x, z) by so many radians, and so tall and so wide. None: as it was set down. */
export interface WayPose { yaw: number; x: number; z: number; lean: number; tall: number; wide: number }
const pose: WayPose = { yaw: 0, x: 0, z: 1, lean: 0, tall: 1, wide: 1 };
const fract = (v: number): number => v - Math.floor(v);
/** A step of the dance at `q` of its beat: gathered a little the other way before it, taken, and let go (shaders/ways.ts wayStep, term for term). */
export function stepOf(q: number): number {
  const { step: [up, down, full], gather } = WAY.danced;
  const g = Math.min(1, Math.max(0, (q - 0.7) / 0.3));
  return (1 - Math.exp(-q * up)) ** 2 * Math.exp(-q * down) * full * (1 - g * g) - gather * Math.sin(Math.PI * g) * g;
}

export function wayPose(realm: string, x: number, z: number, yaw: number, seed: number, yields: boolean): WayPose | null {
  const way = wayOf(realm);
  if (way !== 'turning' && way !== 'danced' && way !== 'breathed') return null;
  Object.assign(pose, { yaw, x: 0, z: 1, lean: 0, tall: 1, wide: 1 });
  if (way === 'turning') {
    if (!yields) return null;
    const late = fract(seed * 5.31) * (1 - WAY.turning.foot) + WAY.turning.foot * 0.3; // (it has no neck to turn: between its head's time and its foot's)
    const [dx, dz] = [who.x + (who.z - who.x) * late - x, who.y + (who.w - who.y) * late - z];
    const r = Math.hypot(dx, dz);
    const [near, far] = [WAY.turning.near[1], WAY.turning.near[0]];
    const t = Math.min(1, Math.max(0, (r - near) / (far - near)));
    pose.yaw = Math.atan2(dx, dz) + (fract(seed * 17.7) - 0.5) * 2 * WAY.turning.miss;
    [pose.x, pose.z] = [dx / Math.max(r, 0.5), dz / Math.max(r, 0.5)];
    pose.lean = WAY.turning.bow * 0.8 * (1 - t * t * (3 - 2 * t)) * Math.min(1, r / 1.2);
    return pose;
  }
  if (way === 'breathed') {
    const { pace, over, sharp, swell } = WAY.breathed;
    const b = (0.5 + 0.5 * Math.sin((worldUniforms.uTime.value as number) * pace - x * over[0] - z * over[1])) ** sharp;
    [pose.wide, pose.tall] = [1 + swell * b, 1 + 0.02 * b];
    return pose;
  }
  const at = heartOf(PLANTINGS[realm]!);
  if (!at) return null;
  const [dx, dz] = [x - at.x, z - at.z];
  const r = Math.max(0.1, Math.hypot(dx, dz));
  const s = COURT_CLOCK.swing * 2 - r / WAY.danced.apart;
  const q = fract(s);
  const hit = stepOf(q);
  const foot = beatsBy(s / 2) % 2 ? 1 : -1;
  const a = foot * (hit * 0.9 + 0.35 * Math.sin(Math.PI * q));
  [pose.x, pose.z] = [(dx / r) * hit - (dz / r) * a, (dz / r) * hit + (dx / r) * a];
  const much = Math.hypot(pose.x, pose.z);
  if (much > 1e-4) [pose.x, pose.z] = [pose.x / much, pose.z / much];
  pose.lean = yields ? 0.2 * much : 0; // (what is a drum is struck, and does not tread)
  pose.tall = 1 - (yields ? 0.07 : 0.05) * hit;
  pose.wide = 1 + 0.03 * hit;
  return pose;
}
