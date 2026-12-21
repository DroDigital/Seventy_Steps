/**
 * The bhole's ridge of earth (2026-12-21, Phase 16b; `dhole_tunnel`): a wave down a lane, as the tidal surge's is, but narrow, low and
 * of earth. It is drawn on the ground before it comes, strikes once whoever stands on its line, and a pace and a half aside is out of
 * it; and what is drawn of it (render/ridgeView.ts) heaves up, slumps and sinks back.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { compileAttack } from '../src/data/attacks';
import { st } from '../src/data/entities/kit';
import { heaveAt, heaveGeometry } from '../src/render/ridgeView';
import { startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { place, scriptedGame, steps } from './helpers';
import { record } from './worldHelpers';

const STATS = st(500, 50, 20, 3, 1, 5);

function armed(aside: number): { g: Game; player: Entity; foe: Entity } {
  const { g, player, deepOne } = scriptedGame();
  place(g, deepOne, 0, 5, 0);
  place(g, player, 0, 11, Math.PI);
  const a = g.ecs.c.actor.get(deepOne)!;
  a.moves = { ...a.moves, dhole_tunnel: compileAttack('dhole_tunnel', STATS, 1.9) };
  startMove(a, 'dhole_tunnel');
  for (let i = 0; i < 400 && !g.ecs.c.wave.size; i++) steps(g, 1);
  place(g, player, aside, 11, Math.PI); // (its line is laid as it is let go: a step aside afterwards is what gets out of it)
  return { g, player, foe: deepOne };
}

describe('the ridge of earth, as a blow', () => {
  it('compiles to a narrow lane of earth that a body can step out of', () => {
    const wave = compileAttack('dhole_tunnel', STATS, 1.9).wave!;
    expect(wave.lane).toMatchObject({ half: 0.55, look: 'earth' });
    expect(compileAttack('tidal_surge', STATS, 1.9).wave!.lane!.look).toBeUndefined(); // (the surge is still water)
    expect(wave.lane!.half * 2).toBeLessThan(1.5);
  });

  it('is told to the ears and the eyes as earth, and strikes whoever stands on its line once', () => {
    const { g, player, foe } = armed(0);
    const quakes = record(g, 'Quaked');
    const hits = record(g, 'Hit');
    expect([...g.ecs.c.wave.values()][0].lane?.look).toBe('earth');
    steps(g, 200);
    expect(hits.filter((h) => h.attacker === foe && h.target === player)).toHaveLength(1);
    startMove(g.ecs.c.actor.get(foe)!, 'dhole_tunnel');
    for (let i = 0; i < 400 && !quakes.length; i++) steps(g, 1);
    expect(quakes[0]!.lane).toBe('earth');
  });

  it('misses whoever has stepped a pace and a half off its line', () => {
    const { g, foe } = armed(1.6);
    const hits = record(g, 'Hit');
    steps(g, 200);
    expect(hits.filter((h) => h.attacker === foe)).toEqual([]);
    expect(g.ecs.c.wave.size).toBe(0);
  });
});

describe('the ridge of earth, as it is drawn', () => {
  it('heaves up at once, slumps to a low ridge and is gone', () => {
    expect(heaveAt(0)).toBe(0);
    expect(heaveAt(0.1)).toBeCloseTo(1, 5);
    expect(heaveAt(0.5)).toBeCloseTo(0.4, 5);
    expect(heaveAt(1.8)).toBe(0);
    for (let t = 0.11; t < 1.8; t += 0.05) expect(heaveAt(t + 0.05), `at ${t}`).toBeLessThanOrEqual(heaveAt(t) + 1e-9);
  });

  it('is a mound of its own unit breadth, on the ground at its rim', () => {
    const at = heaveGeometry().getAttribute('position');
    let top = 0;
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      expect([x, y, z].every(Number.isFinite)).toBe(true);
      expect(Math.abs(x)).toBeLessThanOrEqual(1);
      expect(Math.abs(z)).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      if (Math.abs(x) > 0.999 || Math.abs(z) > 0.999) expect(y).toBeLessThan(0.05);
      top = Math.max(top, y);
    }
    expect(top).toBeGreaterThan(0.7);
    expect(top).toBeLessThanOrEqual(1);
  });
});
