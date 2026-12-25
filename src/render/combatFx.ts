/**
 * Combat's particles (render only): blood and ichor where blows land, sparks off a guard or a
 * parry, what the investigator's dodges kick up off the ground, muzzle smoke, the
 * Reagent's green glow, and the dust of the fallen (one drawn from its body raises it as it comes down: render/foeFallFx.ts). A creature winding up a grab (no guard stops it)
 * flares crimson about the head; a hallucination struck comes apart into dark smoke and violet motes
 * (playtest round 7). Driven by game events and the actors' moves.
 */

import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { STEPS } from '../data/bodyTuning';
import { FX } from '../data/fxReworked';
import { moveDef } from '../systems/actions';
import type { Game } from '../systems/components';
import { groundAt } from '../world/groundKind';
import { tumblePuffs } from './footPuffs';
import { drawnFromBody } from './fromBody';
import { ANOMALY, BASE, mixRgb, scaleRgb, type Rgb } from './palette';
import type { Particles } from './particles';
import { wetness } from './wetness';
import { woundPoint } from './wound';

export interface CombatFx {
  update(): void;
}

const BLOOD: Rgb = scaleRgb(BASE.rust, 0.7);
const ICHOR: Rgb = mixRgb(BASE.seaGrey, BASE.charcoal, 0.5);
const SPARK: Rgb = mixRgb(BASE.bone, [1, 0.85, 0.6], 0.5);
const DUST: Rgb = mixRgb(BASE.bone, BASE.seaGrey, 0.5);
const DANGER: Rgb = [1, 0.12, 0.08];
const SMOKE: Rgb = scaleRgb(BASE.charcoal, 0.8);

const rand = (a: number, b: number): number => a + (b - a) * Math.random();

/** `muzzle`: where the investigator's revolver points from this frame (actorViews.ts), for the smoke of a shot. */
export function createCombatFx(g: Game, fx: Particles, muzzle: () => V3 | null = () => null): CombatFx {
  const c = g.ecs.c;
  const pos = (id: Entity): V3 | undefined => c.transform.get(id)?.pos;
  const height = (id: Entity): number => (c.body.get(id)?.aimHeight ?? 1.2) * 0.9;

  /** A spray of `n` droplets from `at`, flung along (dx, dz). */
  const spray = (at: V3, dx: number, dz: number, n: number, color: Rgb, speed: number, glow = false): void => {
    for (let i = 0; i < n; i++) {
      fx.spawn({
        x: at.x, y: at.y, z: at.z,
        vx: dx * speed * rand(0.4, 1.2) + rand(-1.5, 1.5), vy: rand(0.5, 3.2), vz: dz * speed * rand(0.4, 1.2) + rand(-1.5, 1.5),
        life: rand(0.35, 0.7), size: rand(0.05, 0.12), grow: 0.6, color, glow, gravity: 9, drag: 1.5,
      });
    }
  };
  const dust = (at: V3, n: number, spread: number, size = 0.35): void => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(0, 0.5);
      const r = size * rand(0.5, 1.2); // (2026-12-24: from about it: all from one point they stood there as a solid disc)
      fx.spawn({ x: at.x + Math.cos(a) * r, y: at.y + 0.1, z: at.z + Math.sin(a) * r, vx: Math.cos(a) * spread, vy: rand(0.2, 0.6), vz: Math.sin(a) * spread, life: rand(0.5, 0.9), size, grow: 2.2, color: DUST, alpha: 0.45, drag: 3, shape: 'wisp' });
    }
  };
  /** A dodge's own: `n` bits of the ground it goes over. */
  const kick = (at: V3, n: number): void => {
    for (const s of tumblePuffs(at, groundAt(g, at.x, at.y, at.z), n, wetness.value, Math.random)) fx.spawn(s);
  };

  g.events.on('Hit', (e) => {
    if (e.lingering) return;
    const wound = woundPoint(g, e.target, e.attacker, 0.3);
    if (!wound) return;
    const { at, dx, dz } = wound;
    const guarded = FX.old ? { blocked: 10, guardBreak: 10, parried: 18 }[e.outcome as string] : undefined; // (render/stanceFx.ts: slivers off the edge)
    if (guarded) spray(at, -dx, -dz, guarded, SPARK, guarded > 10 ? 4 : 2.5, true);
    if (e.outcome !== 'dodged' && e.damage > 0) {
      const flesh = e.target === g.player.id ? BLOOD : ICHOR;
      spray(at, dx, dz, e.outcome === 'riposte' || e.outcome === 'kill' ? 22 : 10, flesh, 2.2);
    }
  });
  /** A shot's smoke, put out at the next frame drawn, when the muzzle is where the arm has it (round 22: it came out of the chest, at the point the ray starts): a puff curling forward off the barrel's mouth, and a thin drift after it. */
  let smoke: { dx: number; dz: number; tail: boolean } | null = null;
  g.events.on('Shot', ({ shooter, from, to }) => {
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    const len = Math.hypot(dx, dz) || 1;
    if (shooter === g.player.id) smoke = { dx: dx / len, dz: dz / len, tail: true };
    else for (let i = 0; i < 5; i++) fx.spawn({ x: from.x + (dx / len) * 0.6, y: from.y, z: from.z + (dz / len) * 0.6, vy: rand(0.2, 0.7), vx: rand(-0.3, 0.3), vz: rand(-0.3, 0.3), life: rand(0.5, 1), size: 0.12, grow: 3, color: DUST, alpha: 0.5, drag: 2 }); // a creature's, out ahead of it
  });
  const puff = (m: V3, { dx, dz }: { dx: number; dz: number }): void => {
    for (let i = 0; i < 7; i++) {
      const k = rand(0.6, 2.2); // forward, off the muzzle: fast at first, and slowed by the air (drag)
      fx.spawn({ x: m.x + dx * 0.04, y: m.y, z: m.z + dz * 0.04, vx: dx * k + rand(-0.25, 0.25), vy: rand(0.1, 0.55), vz: dz * k + rand(-0.25, 0.25), life: rand(0.6, 1.3), size: rand(0.07, 0.12), grow: 3.2, color: DUST, alpha: 0.5, drag: 2.4 });
    }
    for (let i = 0; i < 3; i++) fx.spawn({ x: m.x, y: m.y, z: m.z, vx: dx * rand(0.2, 0.7) + rand(-0.1, 0.1), vy: rand(0.35, 0.8), vz: dz * rand(0.2, 0.7) + rand(-0.1, 0.1), life: rand(1.2, 2), size: 0.08, grow: 2.4, color: SMOKE, alpha: 0.35, drag: 1.4 }); // a thin grey wisp that hangs and climbs
  };
  g.events.on('Healed', ({ entity }) => {
    const p = pos(entity);
    if (!p) return;
    for (let i = 0; i < 26; i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(0.2, 0.55);
      fx.spawn({ x: p.x + Math.cos(a) * r, y: p.y + rand(0.1, 1.6), z: p.z + Math.sin(a) * r, vy: rand(0.4, 1.2), life: rand(0.6, 1.3), size: rand(0.04, 0.09), color: ANOMALY.green, glow: true, drag: 1 });
    }
  });
  g.events.on('Died', ({ entity, at }) => {
    if (entity !== g.player.id && c.combatant.has(entity) && !drawnFromBody(g, entity)) dust(at, 12, 1.4, 0.5);
  });
  g.events.on('Vanished', ({ at, struck }) => {
    for (let i = 0; i < (struck ? 34 : 18); i++) {
      const a = rand(0, Math.PI * 2);
      const r = rand(0.1, 0.5);
      const mote = i % 3 === 0;
      fx.spawn({
        x: at.x + Math.cos(a) * r, y: at.y + rand(0.2, 1.7), z: at.z + Math.sin(a) * r,
        vx: Math.cos(a) * rand(0.2, 0.9), vy: rand(0.3, 1.4), vz: Math.sin(a) * rand(0.2, 0.9),
        life: rand(0.7, 1.4), size: mote ? rand(0.04, 0.08) : rand(0.2, 0.4), grow: mote ? 0 : 2.4,
        color: mote ? ANOMALY.purple : SMOKE, glow: mote, alpha: mote ? 1 : 0.55, drag: 1.5,
      });
    }
  });
  /** A crimson flare about the head of each creature as it begins a grab. */
  const winding = new Map<Entity, string | null>();
  const warn = (): void => {
    for (const [id, a] of c.actor) {
      if (id === g.player.id) continue;
      const was = winding.get(id) ?? null;
      winding.set(id, a.move);
      if (a.move === was || !moveDef(a)?.hit?.unblockable || drawnFromBody(g, id)) continue; // (its reach is seen: docs/FX_FIDELITY.md)
      const p = pos(id);
      if (!p) continue;
      const y = p.y + height(id) * 1.05;
      for (let i = 0; i < 14; i++) {
        const k = rand(0, Math.PI * 2);
        fx.spawn({ x: p.x, y, z: p.z, vx: Math.cos(k) * rand(0.4, 1.4), vy: rand(-0.3, 0.8), vz: Math.sin(k) * rand(0.4, 1.4), life: rand(0.25, 0.5), size: rand(0.05, 0.1), color: DANGER, glow: true, drag: 2 });
      }
      fx.spawn({ x: p.x, y, z: p.z, life: 0.35, size: 0.5, grow: 0.2, color: DANGER, glow: true });
    }
    for (const id of winding.keys()) if (!c.actor.has(id)) winding.delete(id);
  };

  let was: string | null = null;
  let landed = false;
  return {
    update() {
      warn();
      const m = muzzle();
      if (smoke && m) puff(m, smoke);
      if (m || !c.actor.has(g.player.id)) smoke = null;
      const a = c.actor.get(g.player.id);
      const p = pos(g.player.id);
      if (!a || !p) return;
      const roll = a.move === 'roll';
      if (a.move !== was) {
        if (roll) kick(p, STEPS.tumble.dive);
        else if (a.move === 'backstep') kick(p, STEPS.tumble.back);
      }
      const mo = a.moves.roll?.motion;
      if (roll && !landed && mo && a.frame >= mo.window[0] + 0.8 * (mo.window[1] - mo.window[0])) { // as the tumble comes round
        kick(p, STEPS.tumble.land); // coming up out of it
        landed = true;
      }
      if (!roll) landed = false;
      was = a.move;
    },
  };
}
