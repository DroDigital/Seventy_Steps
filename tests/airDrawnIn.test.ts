/** The air drawn in to where arms will close that are hardly to be seen (2027-01-02; render/airDrawnIn.ts, data/grips.ts `unseen`): the one warning of a polyp's grab. */
import { describe, expect, it } from 'vitest';
import { AIR_IN } from '../src/data/fxMatter';
import { GRIPS } from '../src/data/grips';
import { createAirDrawnIn } from '../src/render/airDrawnIn';
import type { ParticleSpec } from '../src/render/particles';
import { startMove } from '../src/systems/actions';
import { createGame } from '../src/systems/game';
import { place } from './helpers';

function seizing(creature: string, move: string) {
  const g = createGame({ creature });
  const [id] = [...g.ecs.c.brain.keys()];
  place(g, id, 0, 0, 0);
  const actor = g.ecs.c.actor.get(id)!;
  startMove(actor, move);
  const shed: ParticleSpec[] = [];
  const air = createAirDrawnIn(g, { spawn: (p) => shed.push(p), update: () => {} });
  const def = actor.moves[move];
  return { shed, def, at: (frame: number) => { shed.length = 0; air(id, move, def, frame); return shed.slice(); } };
}

describe('the air before hands that are not seen', () => {
  it('moves for half a second before they close, thicker to the last, and not before or after', () => {
    const { def, at } = seizing('flying_polyp', 'polyp_snare');
    const shuts = def.hit!.window[0];
    expect(at(shuts - AIR_IN.frames - 1)).toHaveLength(0);
    const first = at(shuts - AIR_IN.frames).length;
    const last = at(shuts - 1).length;
    expect(first).toBeGreaterThan(0);
    expect(last).toBeGreaterThan(2 * first);
    expect(at(shuts)).toHaveLength(0);
  });

  it('goes in to where the arms will be, from all round it', () => {
    const { def, at } = seizing('flying_polyp', 'polyp_snare');
    const shuts = def.hit!.window[0];
    const ahead = def.hit!.reach; // (it stands at nought and looks along +z)
    const sides = new Set<string>();
    for (let f = shuts - 20; f < shuts; f++) {
      for (const p of at(f)) {
        const [x, z] = [p.x + p.vx! * p.life, p.z + p.vz! * p.life];
        expect(Math.hypot(x, z - ahead)).toBeLessThan(0.75 * Math.hypot(p.x, p.z - ahead));
        sides.add(`${p.x > 0}${p.z > ahead}`);
      }
    }
    expect(sides.size).toBe(4);
  });

  it('is drawn once a step of the game, however fast the screen', () => {
    const { def, shed, at } = seizing('flying_polyp', 'polyp_snare');
    const f = def.hit!.window[0] - 5;
    const once = at(f).length;
    expect(once).toBeGreaterThan(0);
    at(f + 0.4);
    expect(shed).toHaveLength(0);
  });

  it('is kept for those: a grab by hands one sees needs none', () => {
    const { def, at } = seizing('deep_one', 'deep_drag');
    expect(GRIPS.deep_drag.unseen).toBeUndefined();
    for (let f = 0; f < def.frames; f++) expect(at(f)).toHaveLength(0);
  });
});
