/**
 * The powder of Ibn Ghazi on what it shows (2026-12-28; docs/LANTERN.md "What burns in it"): as the light of his oil finds what was not to be seen or lay in wait, a flash of grey
 * cloud over the whole of it, and grains that sift down off it while it stands bared; and the same cloud where the powder itself is thrown at the Dunwich Horror. Render only:
 * the simulation says who is bared (systems/lantern.ts); the numbers are data/lanternMotes.ts's.
 */
import type * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { BARED_DUST as D } from '../data/lanternMotes';
import { hoverOf, isAbsent, type Game } from '../systems/components';
import { isBared } from '../systems/lanternLight';
import type { Particles } from './particles';

const between = ([a, b]: readonly [number, number]): number => a + (b - a) * Math.random();

export interface BaredDust {
  update(eye: THREE.Vector3, time: number): void;
}

export function createBaredDust(g: Game, particles: Particles): BaredDust {
  const c = g.ecs.c;
  const found = new Map<Entity, number>(); // who was found by the light, and the grains owed to it
  const flash: Entity[] = []; // ...since the last picture
  let last = -1;
  g.events.on('Bared', ({ entity }) => void (found.set(entity, 0), flash.push(entity)));
  g.events.on('Revealed', ({ entity }) => void flash.push(entity));

  /** How many times a man's own skin a body has, within reason. */
  const large = (height: number, radius: number): number => Math.min(D.most, Math.max(0.5, (height * radius) / 0.65));

  /** A place on the skin of body `id`, and the way straight out from it. */
  function skin(id: Entity): { x: number; y: number; z: number; nx: number; nz: number; large: number; size: number } | null {
    const [p, b] = [c.transform.get(id)?.pos, c.body.get(id)];
    if (!p || !b || isAbsent(g, id)) return null;
    const round = Math.random() * Math.PI * 2, [nx, nz] = [Math.sin(round), Math.cos(round)];
    const up = 0.08 + 0.9 * Math.random(), wide = b.radius * Math.sqrt(1 - (2 * up - 1) ** 2 * 0.6);
    return { x: p.x + nx * wide, y: p.y + hoverOf(c.brain.get(id)) + b.height * up, z: p.z + nz * wide, nx, nz, large: large(b.height, b.radius), size: Math.min(3, Math.max(0.7, Math.sqrt(b.height / 1.8))) };
  }

  function grain(id: Entity, fast: number): void {
    const at = skin(id);
    if (!at) return;
    const out = between(D.grains.out) * fast;
    particles.spawn({
      x: at.x, y: at.y, z: at.z, vx: at.nx * out, vy: 0.15 * fast * Math.random(), vz: at.nz * out, life: between(D.grains.life), size: between(D.grains.size) * Math.sqrt(at.size), grow: 0.5,
      color: [...D.grains.color], colorEnd: [...D.grains.dies], glow: true, alpha: 0.9, gravity: D.grains.falls, drag: 1.6, hold: 0.3, shape: 'disc', wander: 0.5, rot: Math.random() * 6.28,
    });
  }

  function cloud(id: Entity): void {
    const of = skin(id);
    if (!of) return;
    for (let n = Math.round(D.cloud.puffs * of.large); n > 0; n--) {
      const at = skin(id)!, out = between(D.cloud.out) * at.size;
      particles.spawn({
        x: at.x, y: at.y, z: at.z, vx: at.nx * out, vy: 0.1 + 0.35 * Math.random(), vz: at.nz * out, life: between(D.cloud.life) * Math.sqrt(at.size), size: between(D.cloud.size) * at.size, grow: D.cloud.spreads,
        color: [...D.cloud.color], alpha: D.cloud.alpha, drag: 2.2, shape: 'puff', thick: Math.random(), rot: Math.random() * 6.28, spin: Math.random() - 0.5,
      });
    }
    for (let n = Math.round(D.grains.flash * of.large); n > 0; n--) grain(id, 2.4);
  }

  return {
    update(eye, time) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      const near = (id: Entity): boolean => { const p = c.transform.get(id)?.pos; return !!p && Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z) < D.seen; };
      for (const id of flash.splice(0)) if (near(id)) cloud(id);
      for (const [id, owed] of found) {
        if (!isBared(g, id) || isAbsent(g, id)) {
          found.delete(id);
          continue;
        }
        if (!near(id)) continue;
        const b = c.body.get(id)!, due = Math.min(6, owed + D.grains.rate * large(b.height, b.radius) * dt);
        for (let n = Math.floor(due); n > 0; n--) grain(id, 0.6);
        found.set(id, due % 1);
      }
    },
  };
}
