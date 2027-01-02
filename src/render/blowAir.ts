/**
 * What comes in to a horror through the air or the water as one of its blows winds up (2026-12-22, Phase 16d; data/blowAir.ts `BLOW_STREAMS`,
 * which quotes the tale for each): the lights beneath the lake that gather to Bokrug's doom, the vapour at a Great One's hem that it is gone
 * into, and comes down out of. Particles only; read-only on the simulation.
 */

import type { V3 } from '../core/geom';
import { BLOW_STREAMS, type BlowStream } from '../data/blowAir';
import { isAbsent, type Game } from '../systems/components';
import { flashLight } from './flashLights';
import type { Particles } from './particles';

export interface BlowAir {
  update(): void;
}

const FAR = 60; // metres beyond which none of it is drawn
const STALL = 6; // frames of a move at most that are laid at once, where the picture has stood still
const COMES = 12; // frames a stream takes to be at its thickest, and to thin at its end
const LIGHT_KEY = -1e6; // (a light kept up each frame is known by a key: a bolt's is its entity, from 0 up, a beam's fall's from -1 down)
const rand = (a: number, b: number): number => a + (b - a) * Math.random();

const streamOf = (move: string | null | undefined): BlowStream | undefined => (move ? BLOW_STREAMS[move] : undefined);

/** How thick a stream runs at frame `f` of its move, 0..1. */
export const thickness = (s: BlowStream, f: number): number => Math.max(0, Math.min(1, (f - s.frames[0]) / COMES, (s.frames[1] - f) / COMES));

export function createBlowAir(g: Game, fx: Particles): BlowAir {
  const c = g.ecs.c;
  const fed = new Map<number, { move: string; frame: number }>(); // how far each caster's stream has been laid: as thick on a quick screen as on a slow one
  const near = (p: V3): boolean => {
    const me = c.transform.get(g.player.id)?.pos;
    return !me || Math.hypot(p.x - me.x, p.z - me.z) < FAR;
  };

  /** One of its things, from out on the ring in to the middle, turned part of the way round it as it comes. */
  const drawnIn = (s: BlowStream, p: V3): void => {
    const [a, life] = [rand(0, Math.PI * 2), rand(...s.life)];
    const from = s.ring[0] * rand(0.45, 1);
    const to = Math.min(from * 0.8, s.ring[1]);
    const b = a + s.turn * Math.PI * 2 * (1 - to / from);
    const [x, z] = [p.x + Math.cos(a) * from, p.z + Math.sin(a) * from];
    fx.spawn({
      x, y: g.world.ground(x, z, p.y) + rand(...s.up), z,
      vx: (p.x + Math.cos(b) * to - x) / life, vy: s.rise * rand(0.6, 1.3), vz: (p.z + Math.sin(b) * to - z) / life,
      life, size: rand(...s.size), grow: s.grow, color: s.rgb, colorEnd: s.end, alpha: s.alpha, glow: s.glow, shape: s.shape, thick: Math.random(), spin: rand(-0.5, 0.5), hold: 0.35,
    });
  };

  /** What is left standing about `at`, as tall as what went into it or comes out of it, and slow to go. */
  const stands = (s: BlowStream, at: V3, tall: number): void => {
    for (let i = 0; i < (s.left ?? 0); i++) {
      const [a, d] = [rand(0, Math.PI * 2), rand(0.1, 0.55)];
      fx.spawn({
        x: at.x + Math.cos(a) * d * 2, y: at.y + rand(0.2, 1) * tall, z: at.z + Math.sin(a) * d * 2, vx: Math.cos(a) * rand(0.3, 1.1), vy: rand(-0.2, 0.5), vz: Math.sin(a) * rand(0.3, 1.1),
        life: rand(0.8, 1.6), size: rand(...s.size) * 1.3, grow: 1.8, color: s.rgb, colorEnd: s.end, alpha: s.alpha, glow: s.glow, shape: s.shape, thick: Math.random(), spin: rand(-0.4, 0.4), drag: 1.2, hold: 0.2,
      });
    }
  };

  g.events.on('Teleported', ({ entity, from, to }) => {
    const s = streamOf(c.actor.get(entity)?.move);
    if (!s?.left) return;
    const tall = c.body.get(entity)?.height ?? 2;
    for (const at of [from, to]) if (near(at)) stands(s, at, tall);
  });

  return {
    update() {
      for (const [id, a] of c.actor) {
        const s = streamOf(a.move);
        const p = c.transform.get(id)?.pos;
        if (!s || !p || isAbsent(g, id) || c.dead.has(id)) {
          fed.delete(id);
          continue;
        }
        const was = fed.get(id);
        const gone = was?.move === a.move && was.frame <= a.frame ? a.frame - was.frame : 1;
        fed.set(id, { move: a.move!, frame: a.frame });
        const k = thickness(s, a.frame);
        if (k <= 0 || !near(p)) continue;
        for (let n = s.per * k * Math.min(gone, STALL); n > 0; n--) if (n >= 1 || Math.random() < n) drawnIn(s, p);
        if (s.light) flashLight({ x: p.x, y: p.y + 0.5, z: p.z }, s.rgb, s.light.strength * k, s.light.reach, 0.1, LIGHT_KEY - id);
      }
    },
  };
}
