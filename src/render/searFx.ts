/**
 * What the light of expedition petrol does to a foe that stands in it (2026-12-28; docs/LANTERN.md "The oils"). It sears a little every half second (systems/lantern.ts), and
 * nothing showed it but a bar that went down and a body that blinked: now the skin takes where it faces the lantern. Ragged patches of fire spring up there as the light bites, on the
 * body's own skin as its bones have it (models/modelPlaces.ts), with a spark or two; they die down in a thread of black smoke, and come up again somewhere else. A great body has more
 * of them. Render only.
 */
import type * as THREE from 'three';
import type { Entity } from '../core/ecs';
import type { V3 } from '../core/geom';
import { SEARED as S } from '../data/lanternSmoke';
import { hoverOf, isAbsent, type Game } from '../systems/components';
import { flameAt } from '../systems/lanternLight';
import { standFire } from './looseFires';
import type { BodyPoints } from './models/bodyPoints';
import type { Spot } from './models/modelPlaces';
import type { Particles } from './particles';

/** Where one burning thing stands: a place on the skin, or, on a body drawn without a model, metres off its feet. */
type Where = Spot | V3;

interface Tongue {
  patch: Where;
  lick: Where; // a hand beside it
  way: readonly [x: number, z: number]; // from the body toward the lantern
  lit: number; // the render second it catches
  sparked: boolean;
  smoked: boolean;
  tall: number;
  own: number;
}

const between = ([a, b]: readonly [number, number]): number => a + (b - a) * Math.random();
const [dim, bright] = S.tongues.gain;

const FULL = S.tongues.rises + S.tongues.stands; // seconds until it begins to die

/** How strongly a tongue burns `age` seconds after it caught: up at once, a moment at its full, and down. */
export const tongueAt = (age: number): number => (age < 0 ? 0 : Math.min(1, age / S.tongues.rises) * Math.exp(-Math.max(0, age - FULL) / S.tongues.dies));

/** One flame of a burning place in the next picture, `strong` strong. */
function burn(at: V3, tall: number, strong: number, of: { high: number; wide: number; sunk: number }, form: 'mantle' | 'lick', own: number): void {
  const full = tall * of.high, height = full * (0.35 + 0.65 * strong);
  if (strong > 0) standFire(at.x, at.y - of.sunk * height, at.z, height, { hue: 'warm', gain: dim + (bright - dim) * strong, own, form, wide: of.wide, full });
}

export interface SearFx {
  update(eye: THREE.Vector3, time: number): void;
}

export function createSearFx(g: Game, particles: Particles, points: Pick<BodyPoints, 'skin' | 'beside' | 'on'>): SearFx {
  const c = g.ecs.c;
  const bitten = new Set<Entity>(); // since the last picture
  const burning = new Map<Entity, Tongue[]>();
  g.events.on('Hit', (e) => void (e.light && e.outcome !== 'dodged' && e.damage > 0 && bitten.add(e.target)));

  const placeOf = (id: Entity, at: Where): V3 | undefined => {
    if ('vertex' in at) return points.on(id, at);
    const p = c.transform.get(id)?.pos;
    return p && { x: p.x + at.x, y: p.y + at.y, z: p.z + at.z };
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
    const many = Math.round(Math.min(S.tongues.each[1], Math.max(S.tongues.each[0], S.tongues.each[0] * large)));
    const about = (): V3 & { up: number; aside: number } => {
      const up = b.height * (0.2 + 0.65 * Math.random()), aside = b.radius * (1.7 * Math.random() - 0.85);
      return { up, aside, x: p.x + nx * (b.radius + 0.3) - nz * aside, y: foot + up, z: p.z + nz * (b.radius + 0.3) + nx * aside };
    };
    const awayFrom = (q: V3): number => Math.hypot(q.x - flame.x, q.y - flame.y, q.z - flame.z);
    for (let n = 0; n < many; n++) {
      const [one, other] = [about(), about()], to = awayFrom(one) < awayFrom(other) ? one : other, { up, aside } = to; // (of two places the nearer to the flame: a great body burns lower down, where the light is strong)
      const tall = between(S.tongues.tall) * Math.min(S.tongues.most, Math.max(0.8, Math.sqrt(large)));
      const spot = points.skin(id, to, flame), lean = (Math.random() < 0.5 ? -1 : 1) * S.lick.aside * tall;
      const off = { x: nx * b.radius - nz * aside, y: foot - p.y + up, z: nz * b.radius + nx * aside };
      its.push({
        patch: spot ?? off, lick: spot ? points.beside(id, spot, S.lick.aside * tall) ?? spot : { x: off.x - nz * lean, y: off.y, z: off.z + nx * lean }, way: [nx, nz],
        lit: time + (S.tongues.within * (n + Math.random())) / many, sparked: false, smoked: false, tall, own: Math.random(),
      });
    }
  }

  /** What flies off a place as it catches. */
  function spark(at: V3, [nx, nz]: Tongue['way']): void {
    for (let k = S.sparks.each; k > 0; k--) {
      const round = Math.random() * 6.283, out = between(S.sparks.out);
      particles.spawn({
        x: at.x, y: at.y, z: at.z, vx: nx * out + Math.cos(round) * out * 0.5, vy: between(S.sparks.up), vz: nz * out + Math.sin(round) * out * 0.5, life: between(S.sparks.life), size: S.sparks.size, grow: 0.3,
        color: [...S.sparks.color], colorEnd: [...S.sparks.cools], glow: true, alpha: 1, gravity: S.sparks.falls, drag: 1, shape: 'disc', hold: 0.4,
      });
    }
  }

  /** And what goes up from it as it dies. */
  function smoke(at: V3, { way: [nx, nz], tall }: Tongue): void {
    particles.spawn({
      x: at.x, y: at.y + tall * 0.4, z: at.z, vx: nx * 0.1, vy: between(S.smoke.up), vz: nz * 0.1, life: between(S.smoke.life), size: between(S.smoke.size) * Math.max(0.7, tall / S.tongues.tall[1]), grow: S.smoke.spreads,
      color: [...S.smoke.color], alpha: S.smoke.alpha, gravity: -0.12, drag: 0.7, shape: 'puff', thick: Math.random(), rot: Math.random() * 6.28, spin: Math.random() - 0.5,
    });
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
          if (age > FULL && k < S.tongues.gone) {
            its.splice(i, 1);
            continue;
          }
          if (isAbsent(g, id)) continue;
          const [patch, lick] = [placeOf(id, t.patch), placeOf(id, t.lick)];
          if (patch) burn(patch, t.tall, k, S.patch, 'mantle', t.own);
          if (patch && age >= 0 && !t.sparked) {
            t.sparked = true;
            spark(patch, t.way);
          }
          if (patch && age > FULL && !t.smoked) {
            t.smoked = true;
            smoke(patch, t);
          }
          if (lick) burn(lick, t.tall, tongueAt(age - S.lick.later), S.lick, 'lick', (t.own + 0.37) % 1);
        }
        if (!its.length) burning.delete(id);
      }
    },
  };
}
