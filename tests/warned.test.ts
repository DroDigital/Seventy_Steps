/** Who is warned of what (render/telegraphs.ts): what no body can show is marked on the ground whoever does it, a horror in its fight, one of its kind met on the road, or one called up as a servant. */

import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { getEntity, ENTITIES } from '../src/data/registry';
import { foeWarningsOf } from '../src/data/warnings';
import { isThemed } from '../src/render/attackLook';
import type { Decals } from '../src/render/decals';
import type { GroundFx } from '../src/render/groundFx';
import { createTelegraphs } from '../src/render/telegraphs';
import { startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { creatureModel, toCombatant } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { summon } from '../src/systems/specials';
import { bossGame, engage } from './bossHelpers';

/** How many signs are laid on the ground `before` frames before what blow `move` of `id` warns of lands. */
function signs(g: Game, id: Entity, move: string, before = 6): number {
  let n = 0;
  const decals = new Proxy({}, { get: (_t, k) => (): void => void (['ring', 'disc', 'lane', 'swirl'].includes(String(k)) && n++) }) as unknown as Decals;
  const act = g.ecs.c.actor.get(id)!;
  startMove(act, move);
  act.frame = Math.max(1, foeWarningsOf(act.moves[move]!)[0].lands - before);
  createTelegraphs(g, decals, { draw: () => undefined } as unknown as GroundFx).update(0, 1);
  act.move = null;
  return n;
}
const warned = (id: string): string[] => Object.entries(toCombatant(getEntity(id)!).moves).filter(([, d]) => foeWarningsOf(d).length).map(([move]) => move);

describe('what no body can show is marked, whoever does it', () => {
  it('for one of a horror\'s kind met as an ordinary creature: slime thrown high, a cry that strikes the mind', () => {
    const common = ENTITIES.filter((d) => isThemed(d.id) && d.tier !== 'ally' && !createGame({ creature: d.id }).ecs.c.fight.size);
    expect(common.map((d) => d.id)).toEqual(expect.arrayContaining(['shoggoth', 'flying_polyp']));
    for (const { id } of common) {
      const g = createGame({ creature: id });
      const foe = [...g.ecs.c.model].find(([, m]) => m === creatureModel(id))![0];
      expect(warned(id).length, id).toBeGreaterThan(0);
      for (const move of warned(id)) expect(signs(g, foe, move), `${id}/${move}`).toBeGreaterThan(0);
    }
  });
  it('for a horror called up as another\'s servant', () => {
    const b = bossGame('umr_at_tawil');
    engage(b);
    const servant = summon(b.g, b.boss, 'ancient_ones')!;
    expect(b.g.ecs.c.fight.has(servant)).toBe(false);
    b.g.ecs.c.actor.get(b.boss)!.move = null; // (its caller does nothing meanwhile)
    for (const move of ['ancients_regard', 'ancients_chant', 'ancients_pedestals']) expect(signs(b.g, servant, move), move).toBeGreaterThan(0);
  });
  it('and not for what a body shows, nor for anyone\'s but a foe\'s', () => {
    const g = createGame({ creature: 'shoggoth' });
    const foe = [...g.ecs.c.model].find(([, m]) => m === creatureModel('shoggoth'))![0];
    const plain = Object.entries(g.ecs.c.actor.get(foe)!.moves).find(([m, d]) => m.startsWith('shog_') && d.hit && !foeWarningsOf(d).length)![0];
    let n = 0;
    const decals = new Proxy({}, { get: (_t, k) => (): void => void (['ring', 'disc', 'lane', 'swirl'].includes(String(k)) && n++) }) as unknown as Decals;
    const drawn = createTelegraphs(g, decals, { draw: () => undefined } as unknown as GroundFx);
    const act = g.ecs.c.actor.get(foe)!;
    startMove(act, plain);
    act.frame = 10;
    drawn.update(0, 1);
    expect(n).toBe(0);
    g.ecs.c.combatant.get(foe)!.faction = 'player';
    expect(signs(g, foe, 'shog_pipe')).toBe(0);
  });
});
