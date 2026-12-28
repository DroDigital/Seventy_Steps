/**
 * What the light of expedition petrol does to a foe that stands in it (2026-12-28; docs/LANTERN.md "The oils"). It sears a little every half second (systems/lantern.ts), and
 * nothing showed it but a bar that went down and a body that blinked: now the skin takes where it faces the lantern. Small tongues of fire spring up there as the light bites, on the
 * body's own skin as its bones have it, die down, and come up again somewhere else, with a spark or two and a thread of black smoke; a great body has more of them. Render only.
 */
import type * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { SEARED as S } from '../data/lanternSmoke';
import { hoverOf, isAbsent, type Game } from '../systems/components';
import { flameAt } from '../systems/lanternLight';
import { standFire } from './looseFires';
import type { BodyPoints, Spot } from './models/bodyPoints';
import type { Particles } from './particles';

interface Tongue {
  spot: Spot | null; // where on its skin; null: a body drawn without a model, and `off` its feet
  off: V3;
  lit: number; // the render second it caught
  tall: number;
  own: number;
}

const between = ([a, b]: readonly [number, number]): number => a + (b - a) * Math.random();

/** How strongly a tongue burns `age` seconds after it caught: up at once, and slowly down. */
export const tongueAt = (age: number): number => (age < 0 ? 0 : Math.min(1, age / S.tongues.rises) * Math.exp(-Math.max(0, age - S.tongues.rises) / S.tongues.dies));

export interface SearFx {
  update(eye: THREE.Vector3, time: number): void;
}

export function createSearFx(g: Game, particles: Particles, points: Pick<BodyPoints, 'skin' | 'on'>): SearFx {
  const c = g.ecs.c;
  const bitten = new Set<Entity>(); // since the last picture
  const burning = new Map<Entity, Tongue[]>();
  g.events.on('Hit', (e) => void (e.light && e.outcome !== 'dodged' && e.damage > 0 && bitten.add(e.target)));

  const placeOf = (id: Entity, t: Tongue): V3 | undefined => {
    if (t.spot) return points.on(id, t.spot);
    const p = c.transform.get(id)?.pos;
    return p && { x: p.x + t.off.x, y: p.y + t.off.y, z: p.z + t.off.z };
  };

  /** The light bites: new tongues on the side of it that faces the lantern. */
  function catchOn(id: Entity, time: number): void {
    const [p, b] = [c.transform.get(id)?.pos, c.body.get(id)];
    if (!p || !b) return;
    const flame = flameAt(g), foot = p.y + hoverOf(c.brain.get(id));
    const [dx, dz] = [flame.x - p.x, flame.z - p.z], far = Math.hypot(dx, dz) || 1, [nx, nz] = [dx / far, dz / far];
    const large = Math.sqrt((b.height * b.radius) / 0.65); // (a man's is about 1)
    const its = burning.get(id) ?? [];
    burning.set(id, its);
    for (let n = Math.round(Math.min(S.tongues.each[1], Math.max(S.tongues.each[0], S.tongues.each[0] * large))); n > 0; n--) {
      const up = b.height * (0.2 + 0.65 * Math.random()), aside = b.radius * (1.7 * Math.random() - 0.85);
      const to = { x: p.x + nx * (b.radius + 0.3) - nz * aside, y: foot + up, z: p.z + nz * (b.radius + 0.3) + nx * aside };
      const spot = points.skin(id, to) ?? null;
      const t: Tongue = { spot, off: { x: nx * b.radius - nz * aside, y: foot - p.y + up, z: nz * b.radius + nx * aside }, lit: time + 0.12 * Math.random(), tall: between(S.tongues.tall) * Math.min(S.tongues.most, Math.max(0.8, Math.sqrt(large))), own: Math.random() };
      const at = placeOf(id, t);
      if (!at) continue;
      its.push(t);
      for (let k = S.sparks.each; k > 0; k--) {
        const round = Math.random() * 6.283, out = between(S.sparks.out);
        particles.spawn({
          x: at.x, y: at.y, z: at.z, vx: nx * out + Math.cos(round) * out * 0.5, vy: between(S.sparks.up), vz: nz * out + Math.sin(round) * out * 0.5, life: between(S.sparks.life), size: S.sparks.size, grow: 0.3,
          color: [...S.sparks.color], colorEnd: [...S.sparks.cools], glow: true, alpha: 1, gravity: S.sparks.falls, drag: 1, shape: 'disc', hold: 0.4,
        });
      }
      particles.spawn({
        x: at.x, y: at.y + 0.08, z: at.z, vx: nx * 0.1, vy: between(S.smoke.up), vz: nz * 0.1, life: between(S.smoke.life), size: between(S.smoke.size) * Math.min(2, Math.max(1, large)), grow: S.smoke.spreads,
        color: [...S.smoke.color], alpha: S.smoke.alpha, gravity: -0.12, drag: 0.7, shape: 'puff', thick: Math.random(), rot: Math.random() * 6.28, spin: Math.random() - 0.5,
      });
    }
  }

  return {
    update(eye, time) {
      for (const id of bitten) {
        const p = c.transform.get(id)?.pos;
        if (p && !isAbsent(g, id) && Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) < S.seen) catchOn(id, time);
      }
      bitten.clear();
      for (const [id, its] of burning) {
        for (let i = its.length - 1; i >= 0; i--) {
          const t = its[i]!, age = time - t.lit, k = tongueAt(age);
          if (age > S.tongues.rises && k < S.tongues.gone) {
            its.splice(i, 1);
            continue;
          }
          const at = isAbsent(g, id) ? undefined : placeOf(id, t);
          if (at && k > 0) standFire(at.x, at.y - 0.12 * t.tall, at.z, t.tall * (0.35 + 0.65 * k), { hue: 'warm', gain: 0.55 + 0.6 * k, own: t.own, full: t.tall });
        }
        if (!its.length) burning.delete(id);
      }
    },
  };
}
