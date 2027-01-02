/**
 * What an oiled blade does as it is carried and swung (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"): lays the matter on it (coatView.ts) and what hangs from it (hanging.ts), and sends off it what each gives: white smoke that
 * falls from phosphorus, and the small flames it takes in the wind of a blow, with their light; the cold that falls off rime; flakes from a crust that dries; the motes that hang where the sap of the moon tree was. In a blow
 * it throws its own matter off the edge. Nothing burns, smokes or drips under water. Render only.
 */

import * as THREE from 'three';
import { OIL_BLOW, OIL_FIRE, OIL_LOOK, OIL_PER } from '../../data/oilLook';
import type { Game } from '../../systems/components';
import { inRain, waterOver } from '../../systems/wet';
import { lightSteel, type WornOil } from '../bladeCoat';
import type { Figure } from '../figures';
import { carriedLight } from '../flashLights';
import { standFire } from '../looseFires';
import { mixRgb, scaleRgb, type Rgb } from '../palette';
import type { Particles, ParticleSpec } from '../particles';
import { createCoatView, type CoatMoves, type CoatView } from './coatView';
import { createHanging, type Hanging } from './hanging';
import type { SteelPlace } from './bladeSteel';

export interface BladeFx {
  /** Once the figures are posed; `time` is render seconds. */
  update(figures: Iterable<readonly [number, Figure]>, time: number): void;
}

interface Seen {
  view: CoatView;
  hang: Hanging;
  moves: CoatMoves;
  tip: THREE.Vector3; // where its point was
  fast: THREE.Vector3; // how it goes, m/s
  at: number; // when that was
}

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const SMOKE: Rgb = [0.84, 0.86, 0.82];
const COLD: Rgb = [0.78, 0.86, 0.93];
const PALE: Rgb = [0.9, 0.97, 1];
const DUST: Rgb = [0.8, 0.77, 0.79];

/** How strongly it burns next: up in the wind of a blow, down after it, and as the cloth comes off a fresh one. */
export function burnsNext(now: number, want: number, dt: number): number {
  const rate = want > now ? OIL_FIRE.catches : OIL_FIRE.dies;
  return want + (now - want) * Math.exp(-rate * dt);
}

export function createBladeFx(g: Game, fx: Particles, scene: THREE.Scene): BladeFx {
  const seen = new Map<WornOil, Seen>();
  const spare = new Map<THREE.Mesh, Pick<Seen, 'view' | 'hang'>[]>();
  const place: SteelPlace = { at: new THREE.Vector3(), out: new THREE.Vector3(), along: 0, edge: 0 };
  const [at, way, tip] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let last = NaN;

  const ground = (x: number, z: number): number => (fx.ground ?? g.world.ground)(x, z);

  function begin(o: WornOil, time: number): Seen {
    const had = spare.get(o.weapon)?.pop();
    const view = had?.view ?? createCoatView(o.weapon, o.span);
    const hang = had?.hang ?? createHanging(view.given);
    if (!had) scene.add(hang.mesh);
    const s: Seen = { view, hang, moves: { crept: 0, burns: 0, hangs: 0, leans: 0 }, tip: new THREE.Vector3(), fast: new THREE.Vector3(), at: time };
    seen.set(o, s);
    return s;
  }

  function end(o: WornOil, s: Seen): void {
    s.view.hide();
    s.hang.clear();
    seen.delete(o);
    if (!o.weapon.parent) return void scene.remove(s.hang.mesh); // (who held it is gone)
    spare.set(o.weapon, [...(spare.get(o.weapon) ?? []), { view: s.view, hang: s.hang }]);
  }

  /** A place on the steel, in the world, somewhere between `u0` and `u1` of where the oil lies; how near to an edge, by `edgy`. */
  function on(o: WornOil, s: Seen, u0: number, u1: number, edgy = 0.5): THREE.Vector3 {
    const u = o.from + (o.ran - o.from) * rand(u0, u1);
    s.view.steel.on(u, Math.random() < edgy ? 1 : Math.random(), Math.random() < 0.5 ? 1 : -1, place);
    return at.copy(place.at).applyMatrix4(o.weapon.matrixWorld);
  }

  /** How a place `u` along the steel goes, a share of how its point does. */
  const goes = (s: Seen, u: number, k: number): readonly [number, number, number] => [s.fast.x * u * k, s.fast.y * u * k, s.fast.z * u * k];

  /** A drop of it on its way down, to lie where it lands. */
  function drop(o: WornOil, x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number): void {
    const look = OIL_LOOK[o.oil];
    const color = o.oil === 'rime' ? mixRgb(look.rgb, look.deep, 0.5) : o.oil === 'leech' ? scaleRgb(look.rgb, 0.8) : look.rgb;
    fx.spawn({ x, y, z, vx, vy, vz, life: 1.1, size: look.hang.thick[1] * 4.4 * size, grow: 1.15, color, colorEnd: o.oil === 'phosphorus' ? scaleRgb(look.rgb, 0.7) : scaleRgb(color, 0.7), glow: o.oil === 'phosphorus', own: o.oil === 'leech', gravity: 9.8, drag: 0.15, floor: ground(x, z) + 0.012, bounce: 0.02, hold: 0.85, shape: 'gout', stretch: 0.28, thick: 0.2 });
  }

  /** What is thrown off the edge in a blow. */
  function fling(o: WornOil, s: Seen): void {
    const u = Math.sqrt(rand(0.15, 1));
    const p = on(o, s, u, u, 0.9);
    const [vx, vy, vz] = goes(s, u, rand(0.3, 0.72));
    const look = OIL_LOOK[o.oil];
    const base: ParticleSpec = { x: p.x, y: p.y, z: p.z, vx: vx + rand(-0.6, 0.6), vy: vy + rand(-0.3, 1), vz: vz + rand(-0.6, 0.6), life: rand(0.35, 0.7), size: 0.03, color: look.rgb, gravity: 9.8, drag: 1.2, floor: ground(p.x, p.z) + 0.012, bounce: 0.05 };
    if (o.oil === 'leech') fx.spawn({ ...base, life: rand(0.6, 1), size: rand(0.022, 0.042), colorEnd: look.deep, own: true, shape: 'gout', stretch: rand(0.12, 0.3), thick: rand(0.1, 0.8), hold: 0.7 });
    else if (o.oil === 'aconite') fx.spawn(o.dry + (1 - o.share) * 0.7 > Math.random() ? { ...base, size: rand(0.016, 0.03), color: DUST, shape: 'shard', spin: rand(-12, 12), rot: rand(0, 6), gravity: 4, drag: 3, hold: 0.5 } : { ...base, size: rand(0.02, 0.036), colorEnd: look.deep, shape: 'gout', stretch: rand(0.1, 0.22), thick: rand(0.1, 0.8), hold: 0.6 });
    else if (o.oil === 'phosphorus') fx.spawn({ ...base, size: rand(0.016, 0.034), life: rand(0.3, 0.65), grow: 0.3, color: [1, 0.96, 0.7], colorMid: [1, 0.72, 0.3], colorEnd: [0.7, 0.24, 0.06], glow: true, shape: 'spark', gravity: 5, wander: 3, rot: rand(0, 6), hold: 0.3 });
    else if (o.oil === 'rime') fx.spawn(Math.random() < 0.4 ? { ...base, size: rand(0.018, 0.045), color: PALE, colorEnd: look.rgb, shape: 'shard', spin: rand(-14, 14), rot: rand(0, 6), hold: 0.6 } : { ...base, size: rand(0.01, 0.018), color: PALE, glow: true, shape: 'spark', gravity: 2.4, drag: 2.4, life: rand(0.4, 0.9), hold: 0.3 });
    else fx.spawn({ ...base, vx: vx * 0.2, vy: vy * 0.2, vz: vz * 0.2, size: rand(0.02, 0.034), color: look.rgb, colorEnd: look.deep, glow: true, gravity: 0, drag: 1.5, life: rand(0.5, 0.9), wander: 1 });
  }

  /** What goes up from it, or down, by itself. */
  function breathe(o: WornOil, s: Seen): void {
    const p = on(o, s, 0.05, 1);
    const [vx, vy, vz] = goes(s, place.along, 0.12);
    const common = { x: p.x, y: p.y, z: p.z, rot: rand(0, 6), spin: rand(-0.7, 0.7) };
    if (o.oil === 'phosphorus') fx.spawn({ ...common, vx: vx + rand(-0.1, 0.1), vy: vy + rand(-0.34, -0.12), vz: vz + rand(-0.1, 0.1), life: rand(0.7, 1.4), size: rand(0.035, 0.07), grow: 3.6, color: SMOKE, colorEnd: scaleRgb(SMOKE, 0.8), alpha: 0.26 + 0.16 * s.moves.burns, shape: 'wisp', thick: Math.random(), drag: 0.7 }); // (heavy, and white: it lies down the steel and off it)
    else if (o.oil === 'rime') {
      if (Math.random() < 0.3) fx.spawn({ ...common, vx: vx + rand(-0.12, 0.12), vy: vy + rand(-0.35, -0.05), vz: vz + rand(-0.12, 0.12), life: rand(0.5, 1), size: rand(0.009, 0.016), color: PALE, glow: true, shape: 'spark', gravity: 0.7, wander: 1, hold: 0.4 });
      else fx.spawn({ ...common, vx: vx + rand(-0.05, 0.05), vy: vy + rand(-0.5, -0.24), vz: vz + rand(-0.05, 0.05), life: rand(0.7, 1.2), size: rand(0.035, 0.07), grow: 3.6, color: COLD, alpha: 0.24, shape: 'wisp', thick: Math.random(), drag: 0.5 });
    } else if (o.oil === 'aconite') {
      if (o.dry > 0) fx.spawn({ ...common, vx: vx + rand(-0.1, 0.1), vy: vy + rand(-0.2, 0.05), vz: vz + rand(-0.1, 0.1), life: 1.3, size: rand(0.012, 0.026), color: DUST, shape: 'shard', spin: rand(-7, 7), gravity: 2.4, drag: 2.2, floor: ground(p.x, p.z) + 0.01, bounce: 0.05, hold: 0.8 });
      else fx.spawn({ ...common, vy: vy - rand(0.04, 0.12), life: rand(0.8, 1.3), size: rand(0.03, 0.055), grow: 2.8, color: [0.72, 0.68, 0.76], alpha: 0.11, shape: 'wisp', drag: 0.6 });
    } else if (o.oil === 'moontree') fx.spawn({ ...common, x: p.x + rand(-0.05, 0.05), z: p.z + rand(-0.05, 0.05), vx: rand(-0.06, 0.06), vy: rand(-0.02, 0.1), vz: rand(-0.06, 0.06), life: rand(0.9, 1.6), size: rand(0.014, 0.026), grow: 0.4, color: OIL_LOOK.moontree.rgb, colorEnd: OIL_LOOK.moontree.deep, glow: true, alpha: 0.85, wander: 0.8 });
  }

  /** The flames along it, and the light it gives. */
  function burns(o: WornOil, s: Seen, id: number, rain: boolean, time: number): void {
    const { burns: fire } = s.moves;
    const long = s.view.steel.long;
    const speed = s.fast.length();
    const wet = rain ? OIL_FIRE.rain : 1;
    const many = Math.max(4, Math.round(OIL_FIRE.tongues * Math.min(1.15, long / OIL_PER)));
    for (let i = 0; i < many && fire > 0.05; i++) {
      const own = (i * 0.618) % 1;
      const u = (i + 0.15 + 0.7 * own) / many;
      if (u > o.ran || 1 - u > o.since / 0.2 + 0.02) continue; // (as the cloth comes off the point it catches there, and runs to the hand)
      const beat = 0.8 + 0.2 * Math.sin(time * (17 + own * 9) + own * 40);
      const big = 0.55 + 0.75 * ((i * 0.382 + 0.31) % 1); // (no two alike, or it burns like a comb)
      const tall = big * (OIL_FIRE.tall[0] + (OIL_FIRE.tall[1] - OIL_FIRE.tall[0]) * u) * Math.min(1, 0.55 + 0.5 * (long / OIL_PER)) * beat * wet * (0.5 + 0.5 * o.share) * clamp01(fire * 1.5 - own * 0.5) * o.there;
      if (tall < 0.025) continue;
      s.view.steel.on(u, 1, own < 0.5 ? 1 : -1, place);
      at.copy(place.at).applyMatrix4(o.weapon.matrixWorld);
      way.copy(s.fast).multiplyScalar((-1.5 * u) / (4 + speed * u)); // laid back along the way it goes, and up where it does not go
      way.y += 1;
      way.normalize();
      standFire(at.x - way.x * tall * 0.12, at.y - way.y * tall * 0.12, at.z - way.z * tall * 0.12, tall, { own, hue: 'white', gain: 0.9 + 0.35 * fire, axis: [way.x, way.y, way.z], form: speed * u > 2.5 ? 'lick' : 'torch', wide: 1.15 + 0.4 * own, bend: 0.3, full: 0.2 });
    }
    const { light } = OIL_FIRE;
    const lies = o.there * (o.ran - o.from) * o.share * (1 - 0.8 * o.dry);
    const strength = (light.rest * (0.9 + 0.1 * Math.sin(time * 2.3)) + light.blow * fire * wet * (0.85 + 0.15 * Math.sin(time * 31))) * lies;
    if (strength < 0.01) return;
    s.view.steel.on(0.62, 0.5, 1, place);
    at.copy(place.at).applyMatrix4(o.weapon.matrixWorld);
    carriedLight(`oil:${id}`, { x: at.x, y: at.y, z: at.z }, mixRgb(light.rgb, light.fire, clamp01(fire * 1.2)), strength, light.range + (light.far - light.range) * fire);
  }

  function one(id: number, o: WornOil, first: boolean, rain: boolean, time: number, dt: number): void {
    const s = seen.get(o) ?? begin(o, time);
    const look = OIL_LOOK[o.oil];
    s.view.steel.on(1, 0.5, 1, place);
    tip.copy(place.at).applyMatrix4(o.weapon.matrixWorld);
    if (time > s.at) {
      if (s.tip.lengthSq() > 0 && time - s.at < 0.2) s.fast.lerp(way.subVectors(tip, s.tip).divideScalar(time - s.at), 1 - Math.exp(-30 * (time - s.at)));
      else s.fast.set(0, 0, 0);
      if (s.fast.lengthSq() > 1600) s.fast.set(0, 0, 0); // (they were set down elsewhere)
      s.tip.copy(tip);
      s.at = time;
    }
    const sea = waterOver(g, tip.x, tip.z);
    const drowned = sea !== null && sea > Math.max(tip.y, at.setFromMatrixPosition(o.weapon.matrixWorld).y);
    s.moves.hangs = way.set(0, 1, 0).transformDirection(o.weapon.matrixWorld).y; // (its point is down −y of its own frame)
    s.moves.leans = -way.set(0, 0, 1).transformDirection(o.weapon.matrixWorld).y;
    s.moves.crept += dt * (o.oil === 'leech' ? look.creep * (1 - 0.8 * o.dry) : look.creep * s.moves.hangs * (1 - o.dry));
    const alight = first && o.oil === 'phosphorus' && !drowned;
    const lit = o.since > 0 && o.since < OIL_FIRE.laid ? 1 - 0.5 * (o.since / OIL_FIRE.laid) : 0;
    s.moves.burns = burnsNext(s.moves.burns, alight ? Math.max(o.cutting ? 1 - 0.55 * o.dry : 0, lit) : 0, drowned ? 1 : dt);
    s.view.draw(o, s.moves, time);
    if (first) lightSteel(o.weapon, s.moves.burns);
    if (drowned) return s.hang.clear();
    s.hang.update(o, s.view.steel, dt, o.oil === 'rime' ? 0.25 + 2.5 * o.dry : o.cutting ? 2 : (1 - 0.9 * o.dry) * (o.since === 0 ? 2.2 : 1), (x, y, z, vx, vy, vz, size) => drop(o, x, y, z, vx, vy, vz, size));
    if (alight) burns(o, s, id, rain, time); // (drawn anew in every picture, also of a moment that stands still)
    if (dt <= 0) return;
    const due = (rate: number): number => Math.floor(rate * dt + Math.random());
    const lies = o.share * o.there * (o.ran - o.from) * Math.min(1, 0.3 + 0.7 * (s.view.steel.long / OIL_PER));
    const moving = clamp01((s.fast.length() - 2) / 6);
    const breath = o.oil === 'aconite' && o.dry > 0 ? 9 : look.breath[0] * (1 + (look.breath[1] - 1) * moving);
    for (let i = due(breath * lies * (o.oil === 'phosphorus' && rain ? 0.6 : 1)); i > 0; i--) breathe(o, s);
    if (o.cutting) for (let i = due(OIL_BLOW[o.oil].flung * moving * lies); i > 0; i--) fling(o, s);
    if (o.oil === 'rime' && o.since === 0 && o.ran > 0.02 && o.ran < 1) for (let i = due(46); i > 0; i--) { // it cracks up the blade behind the cloth
      const p = on(o, s, 0.9, 1);
      fx.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.7, 0.7), vy: rand(0, 1), vz: rand(-0.7, 0.7), life: rand(0.25, 0.5), size: rand(0.012, 0.026), color: PALE, colorEnd: look.rgb, shape: 'shard', spin: rand(-12, 12), rot: rand(0, 6), gravity: 7, drag: 1.5, hold: 0.5 });
    }
  }

  return {
    update(figures, time) {
      const dt = Number.isNaN(last) ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const now = new Set<WornOil>();
      for (const [id, f] of figures) {
        if (!f.oiled?.length) continue;
        f.root.updateMatrixWorld(true);
        const rain = inRain(g, id);
        f.oiled.forEach((o, i) => {
          now.add(o);
          one(id, o, i === 0, rain, time, dt);
        });
      }
      for (const [o, s] of seen) if (!now.has(o)) end(o, s);
    },
  };
}
