/**
 * What an oil does where the blade lands (2027-01-02, docs/AFFLICTION_LOOKS.md "The oils"): a small burst of its own matter at the wound, over the blow's own sparks and blood: leeches' oil in dark strings, milk and flakes of crust,
 * a lick of pale fire with its white smoke, splinters of ice and their dust, and the cut of the moon tree's blade, drawn once more where it was not. Each blow that lands wears the coat (bladeCoat.ts `wearOil`). Render only.
 */

import type { V3 } from '../../core/geom';
import type { BladeOilId } from '../../data/bladeOils';
import { OIL_BLOW, OIL_LOOK } from '../../data/oilLook';
import { moveDef } from '../../systems/actions';
import type { Game } from '../../systems/components';
import { LANDS } from '../audio/impact';
import { oilShare, wearOil } from '../bladeCoat';
import { flashLight } from '../flashLights';
import { throwFire } from '../looseFires';
import type { Rgb } from '../palette';
import type { Particles, ParticleSpec } from '../particles';
import { woundPoint } from '../wound';

const rand = (a: number, b: number): number => a + (b - a) * Math.random();
const PALE: Rgb = [0.9, 0.97, 1];

/** Of a blow that ran along (dx, dz) into `at`, with `share` of the oil left on the blade. */
export function burstOil(fx: Particles, oil: BladeOilId, at: V3, dx: number, dz: number, share: number, floor: number): void {
  const look = OIL_LOOK[oil];
  const many = Math.max(2, Math.round(OIL_BLOW[oil].lands * (0.35 + 0.65 * share)));
  /** One of it: back toward who struck, and out to both sides. */
  const one = (fast: number): ParticleSpec => {
    const [side, back] = [rand(-1, 1), rand(-1, 0.35)];
    return { x: at.x, y: at.y + rand(-0.06, 0.06), z: at.z, vx: (dx * back - dz * side) * fast, vy: rand(0.1, 1) * fast, vz: (dz * back + dx * side) * fast, life: rand(0.4, 0.8), size: 0.04, color: look.rgb, gravity: 9.8, drag: 1, floor, bounce: 0.05, rot: rand(0, 6) };
  };
  if (oil === 'leech') {
    for (let i = 0; i < many; i++) fx.spawn({ ...one(rand(1.4, 3.6)), life: rand(0.6, 1.1), size: rand(0.03, 0.065), colorEnd: look.deep, own: true, shape: 'gout', stretch: rand(0.14, 0.34), thick: rand(0.1, 0.9), hold: 0.7 });
  } else if (oil === 'aconite') {
    for (let i = 0; i < many; i++) fx.spawn(i % 3 ? { ...one(rand(1.2, 3)), size: rand(0.03, 0.055), colorEnd: look.deep, shape: 'gout', stretch: rand(0.1, 0.24), thick: rand(0.1, 0.8), hold: 0.6 } : { ...one(rand(0.8, 2)), life: rand(0.7, 1.1), size: rand(0.022, 0.04), color: look.deep, shape: 'shard', spin: rand(-10, 10), gravity: 4, drag: 2.6, hold: 0.6 });
    for (let i = 0; i < 2; i++) fx.spawn({ ...one(0.5), life: rand(0.5, 0.8), size: 0.12, grow: 2.6, color: look.rgb, alpha: 0.3 * (0.5 + 0.5 * share), shape: 'puff', thick: rand(0, 1), gravity: -0.1, drag: 3, spin: rand(-1, 1) });
  } else if (oil === 'phosphorus') {
    throwFire(at.x, at.y - 0.1, at.z, 0.34 + 0.22 * share, { hue: 'white', gain: 1.1, pace: 1.7, vx: -dx * 0.5, vy: 0.5, vz: -dz * 0.5 });
    flashLight(at, [1, 0.94, 0.68], 0.9 * (0.5 + 0.5 * share), 5, 0.3);
    for (let i = 0; i < many; i++) fx.spawn({ ...one(rand(1.6, 4)), size: rand(0.02, 0.042), grow: 0.3, color: [1, 0.97, 0.74], colorMid: [1, 0.74, 0.32], colorEnd: [0.7, 0.24, 0.06], glow: true, shape: 'spark', gravity: 6, wander: 3, hold: 0.3 });
    for (let i = 0; i < 3; i++) fx.spawn({ ...one(0.6), life: rand(0.8, 1.3), size: 0.14, grow: 3, color: [0.86, 0.87, 0.82], alpha: 0.34 * (0.5 + 0.5 * share), shape: 'puff', thick: rand(0, 1), gravity: 0.15, drag: 2.6, spin: rand(-0.8, 0.8) });
  } else if (oil === 'rime') {
    for (let i = 0; i < many; i++) fx.spawn(i % 2 ? { ...one(rand(1.6, 4)), size: rand(0.028, 0.07), color: PALE, colorEnd: look.rgb, shape: 'shard', spin: rand(-14, 14), hold: 0.6 } : { ...one(rand(0.8, 2.4)), life: rand(0.6, 1.1), size: rand(0.012, 0.022), color: PALE, glow: true, shape: 'spark', gravity: 1.4, drag: 2.6, hold: 0.3 });
    for (let i = 0; i < 2; i++) fx.spawn({ ...one(0.5), life: rand(0.6, 1), size: 0.13, grow: 2.8, color: [0.82, 0.9, 0.96], alpha: 0.32 * (0.5 + 0.5 * share), shape: 'puff', thick: rand(0, 1), gravity: 0.3, drag: 3, spin: rand(-1, 1) });
  } else {
    const turned = rand(0, 6);
    for (let i = 0; i < 3; i++) fx.spawn({ x: at.x + (i ? rand(-0.16, 0.16) : 0), y: at.y + (i ? rand(-0.14, 0.14) : 0), z: at.z + (i ? rand(-0.16, 0.16) : 0), life: 0.24 + i * 0.13, size: 0.42 + i * 0.1, grow: 1.25, color: look.rgb, colorEnd: look.deep, glow: true, shape: 'crescent', rot: turned + i * 0.5, alpha: (0.9 - i * 0.25) * (0.5 + 0.5 * share), hold: 0.2 + i * 0.2 });
    for (let i = 0; i < many; i++) fx.spawn({ ...one(rand(0.3, 1.1)), life: rand(0.6, 1.2), size: rand(0.02, 0.036), colorEnd: look.deep, glow: true, gravity: -0.2, drag: 2, wander: 1.4 });
  }
}

/** Has every blow of an oiled blade that lands burst so, and wear it. */
export function createOilBursts(g: Game, fx: Particles): void {
  g.events.on('Hit', (e) => {
    if (e.lingering || e.damage <= 0 || !LANDS.includes(e.outcome)) return;
    const pilot = e.attacker === g.player.id ? g.player : g.coop?.seat.id === e.attacker ? g.coop.seat : undefined;
    const coat = pilot?.coats[pilot.weapon];
    const actor = g.ecs.c.actor.get(e.attacker);
    if (!coat || !actor || !moveDef(actor)?.hit) return; // (a shot, a flask: the blade had no part in it)
    wearOil(coat);
    const w = woundPoint(g, e.target, e.attacker, 0.25);
    if (w) burstOil(fx, coat.oil, w.at, w.dx, w.dz, oilShare(coat.left), (fx.ground ?? g.world.ground)(w.at.x, w.at.z) + 0.012);
  });
}
