/**
 * An oil on a blade, seen (2026-12-29, docs/AFFLICTIONS.md §4 "On the blade"): a wet film in its colour that follows the cloth along the steel as it is laid,
 * thins into streaks over its minute and flickers in its last ten seconds (shaders/ailed.ts `BLADE_OIL`); drops off the point, the smoke of phosphorus and
 * the flames that run along it in a blow, the cold that falls off rime, the motes about the sap of the moon tree; and what a landing blow throws off it.
 * `layOil` says how each weapon in hand stands, once a figure is posed; `createBladeFx` draws what comes off it. Render only.
 */

import * as THREE from 'three';
import { BLADE_SPAN, COAT_FX, OIL_LOOK } from '../data/ailLook';
import { COATING, type BladeOilId } from '../data/bladeOils';
import { moveDef } from '../systems/actions';
import { readyOil } from '../systems/bladeOils';
import type { Game, Pilot } from '../systems/components';
import { LANDS } from './audio/impact';
import { oilRgb } from './curioOils';
import type { Figure } from './figures';
import { standFire } from './looseFires';
import { mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { woundPoint } from './wound';

/** The oil on the weapon in a figure's hand, as it is drawn now. */
export interface WornOil {
  oil: BladeOilId;
  share: number; // how much of it is left, 0..1
  ran: number; // how far along the steel the cloth has come, 0..1
  weapon: THREE.Mesh;
  span: readonly [number, number];
  cutting: boolean;
}

/** Lets a weapon's material take an oil. */
export function takesOil(m: THREE.ShaderMaterial, weapon: string): void {
  if (!BLADE_SPAN[weapon]) return;
  m.defines.BLADE_OIL = '';
  m.uniforms.uOil = { value: new THREE.Vector4() };
  m.uniforms.uOilOn = { value: new THREE.Vector4(...BLADE_SPAN[weapon], 1, 0) };
  m.uniforms.uOilLook = { value: new THREE.Vector3() };
}

/** How much of an oil is to be seen with `left` frames of it to go, at `time`. */
export function oilShare(left: number, time: number): number {
  const { thins, spent, flicker } = COAT_FX;
  if (left > COATING.dry) return thins + (1 - thins) * ((left - COATING.dry) / (COATING.frames - COATING.dry));
  return (spent + (thins - spent) * (left / COATING.dry)) * (0.78 + 0.22 * Math.sin(time * flicker));
}

/** How far along the steel the cloth has laid it at frame `f` of the move `coat` (tools/player/clips/coat.py `share`; its short rub back at the guard lays nothing new). */
export function clothAt(f: number): number {
  const { cloth } = COAT_FX;
  if (f <= cloth[0][0]) return 0;
  for (let i = 1; i < cloth.length; i++) {
    const [[f0, u0], [f1, u1]] = [cloth[i - 1], cloth[i]];
    if (f < f1) return u0 + ((u1 - u0) * (f - f0)) / (f1 - f0);
  }
  return 1;
}

/** Lays what is on the weapon shown (`name`, one of the figure's `arms`) on its material, and says so on the figure. */
export function layOil(f: Figure, name: string, pilot: Pilot, move: string | null, frame: number, cutting: boolean, time: number): void {
  const weapon = f.arms?.[name] as THREE.Mesh | undefined;
  const m = weapon?.material as THREE.ShaderMaterial | undefined;
  f.oiled = undefined;
  if (!weapon || !m?.uniforms.uOil) return;
  const uniform = m.uniforms.uOil.value as THREE.Vector4;
  const coat = pilot.coats[pilot.weapon];
  const item = COAT_FX.cloth[COAT_FX.cloth.length - 1][0];
  const coming = move === 'coat' && frame < item ? readyOil({ player: pilot } as Pick<Game, 'player'>) : null; // (the cloth is on its way with a new one)
  const oil = coming ?? coat?.oil;
  const [share, ran] = coming ? [1, clothAt(frame)] : [coat ? oilShare(coat.left, time) : 0, 1];
  if (!oil || !weapon.visible) return void uniform.set(0, 0, 0, 0);
  const look = OIL_LOOK[oil];
  const [r, g, b] = oilRgb(oil);
  const span = BLADE_SPAN[name];
  uniform.set(r, g, b, share);
  (m.uniforms.uOilOn.value as THREE.Vector4).set(span[0], span[1], ran, look.crust);
  (m.uniforms.uOilLook.value as THREE.Vector3).set(look.tint, look.dark, look.glow);
  f.oiled = { oil, share, ran, weapon, span, cutting };
}

/** The colour the track of a blow takes from the oil on it (render/swingTrails.ts), or undefined. */
export const oilOfTrail = (f: Figure | undefined): Rgb | undefined => (f?.oiled && f.oiled.share > 0 ? oilRgb(f.oiled.oil) : undefined);

export interface BladeFx {
  /** Once the figures are posed; `time` is render seconds. */
  update(figures: Iterable<readonly [number, Figure]>, time: number): void;
}

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const SMOKE: Rgb = [0.62, 0.6, 0.56];
const RIME: Rgb = [0.78, 0.9, 1];

export function createBladeFx(g: Game, fx: Particles): BladeFx {
  const at = new THREE.Vector3();
  let last = NaN;
  let now = 0;

  /** A place on the steel, `u` (0 the guard, 1 the point) of the way the oil has run. */
  const on = (o: WornOil, u: number): THREE.Vector3 => o.weapon.localToWorld(at.set(0, o.span[0] + (o.span[1] - o.span[0]) * u * o.ran, 0));

  function drip(o: WornOil, colour: Rgb): void {
    const p = on(o, Math.random() < 0.6 ? 1 : rand(0.4, 1));
    fx.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.1, 0.1), vy: rand(-0.3, 0), vz: rand(-0.1, 0.1), life: 0.9, size: rand(0.022, 0.036), grow: 0.8, color: mixRgb(colour, [1, 1, 1], 0.12), colorEnd: scaleRgb(colour, 0.6), gravity: 9.8, drag: 0.3, floor: (fx.ground ?? g.world.ground)(p.x, p.z), bounce: 0.02, hold: 0.8 });
  }

  function breathe(o: WornOil, colour: Rgb): void {
    const p = on(o, rand(0.05, 1));
    if (o.oil === 'phosphorus') {
      if (Math.random() < 0.3) fx.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.2, 0.2), vy: rand(0.4, 1), vz: rand(-0.2, 0.2), life: rand(0.35, 0.7), size: rand(0.014, 0.026), grow: 0.3, color: [1, 0.8, 0.45], colorEnd: [0.9, 0.3, 0.08], glow: true, shape: 'spark', wander: 3, rot: rand(0, 6) });
      else fx.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.08, 0.08), vy: rand(0.25, 0.5), vz: rand(-0.08, 0.08), life: rand(0.7, 1.2), size: rand(0.05, 0.09), grow: 3, color: mixRgb(SMOKE, colour, 0.25), colorEnd: SMOKE, alpha: 0.26, shape: 'puff', spin: rand(-1, 1), thick: Math.random() * 0.99, drag: 0.6 });
    } else if (o.oil === 'rime') {
      if (Math.random() < 0.25) fx.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.15, 0.15), vy: rand(-0.3, 0), vz: rand(-0.15, 0.15), life: rand(0.4, 0.8), size: rand(0.012, 0.022), color: RIME, glow: true, alpha: 0.9, shape: 'shard', spin: rand(-6, 6), gravity: 1.2 });
      else fx.spawn({ x: p.x, y: p.y, z: p.z, vx: rand(-0.06, 0.06), vy: rand(-0.42, -0.2), vz: rand(-0.06, 0.06), life: rand(0.6, 1.1), size: rand(0.05, 0.08), grow: 2.8, color: RIME, alpha: 0.2, shape: 'puff', spin: rand(-0.8, 0.8), thick: Math.random() * 0.99, drag: 0.5 });
    } else if (o.oil === 'moontree') {
      fx.spawn({ x: p.x + rand(-0.04, 0.04), y: p.y, z: p.z + rand(-0.04, 0.04), vx: rand(-0.12, 0.12), vy: rand(0.02, 0.2), vz: rand(-0.12, 0.12), life: rand(0.8, 1.5), size: rand(0.016, 0.03), grow: 0.4, color: mixRgb(colour, [1, 1, 1], 0.35), colorEnd: colour, glow: true, alpha: 0.85, wander: 1.4, rot: rand(0, 6) });
    } else fx.spawn({ x: p.x, y: p.y, z: p.z, vy: rand(0.06, 0.16), life: rand(0.8, 1.3), size: rand(0.04, 0.07), grow: 2.6, color: colour, colorEnd: scaleRgb(colour, 0.6), alpha: 0.16, shape: 'puff', thick: Math.random() * 0.99, drag: 0.6 });
  }

  g.events.on('Hit', (e) => {
    if (e.lingering || e.damage <= 0 || !LANDS.includes(e.outcome)) return;
    const pilot = e.attacker === g.player.id ? g.player : g.coop?.seat.id === e.attacker ? g.coop.seat : undefined;
    const coat = pilot?.coats[pilot.weapon];
    const actor = g.ecs.c.actor.get(e.attacker);
    if (!coat || !actor || !moveDef(actor)?.hit) return; // (a shot, a flask: the blade had no part in it)
    const w = woundPoint(g, e.target, e.attacker, 0.25);
    if (!w) return;
    const colour = oilRgb(coat.oil);
    const lit = coat.oil === 'phosphorus' || coat.oil === 'moontree';
    for (let i = 0; i < COAT_FX.splash; i++) {
      fx.spawn({ ...w.at, vx: w.dx * rand(0.6, 3) + rand(-1.3, 1.3), vy: rand(0.6, 3), vz: w.dz * rand(0.6, 3) + rand(-1.3, 1.3), life: rand(0.35, 0.7), size: rand(0.035, 0.07), grow: 0.6, color: mixRgb(colour, [1, 1, 1], coat.oil === 'rime' ? 0.5 : 0.1), colorEnd: scaleRgb(colour, 0.55), glow: lit, shape: coat.oil === 'rime' ? 'shard' : undefined, spin: rand(-8, 8), gravity: 9, drag: 0.8, hold: 0.4 });
    }
  });

  return {
    update(figures, time) {
      const dt = Number.isNaN(last) ? 0 : Math.min(0.1, Math.max(0, time - last));
      [last, now] = [time, time];
      const due = (rate: number): number => Math.floor(rate * dt + Math.random());
      for (const [, f] of figures) {
        const o = f.oiled;
        if (!o || dt <= 0) continue;
        const look = OIL_LOOK[o.oil];
        const colour = oilRgb(o.oil);
        f.root.updateMatrixWorld(true);
        for (let i = due(look.drips * o.share * o.ran * (o.cutting ? 4 : 1)); i > 0; i--) drip(o, colour);
        for (let i = due(look.breath * o.share * o.ran * (o.cutting ? 3 : 1)); i > 0; i--) breathe(o, colour);
        if (o.oil === 'phosphorus' && o.cutting) { // it takes fire in the wind of a blow
          for (const u of [0.35, 0.65, 0.95]) {
            const p = on(o, u);
            standFire(p.x, p.y - 0.02, p.z, (0.12 + 0.1 * u) * (0.7 + 0.3 * o.share) * (0.85 + 0.15 * Math.sin(now * 23 + u * 9)), { own: u, gain: 1.1 });
          }
        }
      }
    },
  };
}
