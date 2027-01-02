import { describe, expect, it, vi } from 'vitest';
import { AFFLICTION_IDS } from '../src/data/afflictions';
import { AILINGS, EDGES, ENDS, FRAGMENTS, GENERIC, SEAS, TIPS } from '../src/data/deathLines';
import { REGIONS } from '../src/data/regions';
import { ATTACK_IDS } from '../src/data/schema';
import { SANITY } from '../src/data/tuning';
import { deathLine, registerDeathNotes, tipOf } from '../src/systems/deathNotes';
import { createWorldGame } from '../src/systems/game';
import { spawnCreature } from '../src/systems/creatures';
import { hazardSystem, spawnPool } from '../src/systems/hazards';
import { boltSystem, loose } from '../src/systems/projectiles';
import { cried, setSanity } from '../src/systems/sanity';
import { layMark, strikeSystem } from '../src/systems/strikes';
import type { Game } from '../src/systems/components';
import { place, scriptedGame } from './helpers';

/** The line under a fall that comes now, and the rise after it. */
function fallsAndRises(g: Game): string {
  const line = deathLine(g);
  g.events.emit('Respawned', { entity: g.player.id });
  return line;
}

describe('what the last blow teaches (round 26)', () => {
  it('has a line for every blow, short, and a fragment for every realm', () => {
    for (const id of ATTACK_IDS) expect(tipOf(id), id).toBeTruthy(); // a horror's own blows carry their own (2026-11-24)
    for (const id of ATTACK_IDS) expect(tipOf(id)!.length, id).toBeLessThan(120);
    for (const r of Object.keys(FRAGMENTS)) expect(REGIONS.some((x) => x.id === r), r).toBe(true);
    for (const r of REGIONS) expect(FRAGMENTS[r.id]?.length ?? 0, r.id).toBeGreaterThan(0);
  });

  it('reads how the blow that took them is met, else a fragment of the place, never the same twice running', () => {
    const g = createWorldGame();
    const foe = spawnCreature(g, 'deep_one', { x: 0, z: 0, yaw: 0 })!;
    g.ecs.c.actor.get(foe)!.move = 'slam';
    g.events.emit('Hit', { attacker: foe, target: g.player.id, outcome: 'kill', damage: 40 });
    expect(deathLine(g)).toBe(TIPS.slam);
    g.events.emit('Respawned', { entity: g.player.id });
    g.overworld!.region = 'innsmouth';
    const a = fallsAndRises(g);
    const b = fallsAndRises(g);
    expect([...FRAGMENTS.innsmouth, ...GENERIC]).toContain(a);
    expect(b).not.toBe(a);
  });

  it('a wound, a venom or a fire that outlived its blow says how it is ended, and not how the blow is met (2026-12-29)', () => {
    const g = createWorldGame();
    const foe = spawnCreature(g, 'ghoul', { x: 0, z: 0, yaw: 0 })!;
    g.ecs.c.actor.get(foe)!.move = 'ghoul_worry';
    for (const kind of AFFLICTION_IDS) {
      g.events.emit('Hit', { attacker: foe, target: g.player.id, outcome: 'hit', damage: 10 });
      g.events.emit('Ailed', { entity: foe, by: g.player.id, kind, damage: 5 }); // (what ails the ghoul is no lesson)
      expect(Object.values(AILINGS)).not.toContain(fallsAndRises(g));
      g.events.emit('Hit', { attacker: foe, target: g.player.id, outcome: 'hit', damage: 10 });
      g.events.emit('Ailed', { entity: g.player.id, by: foe, kind, damage: 5 });
      expect(fallsAndRises(g)).toBe(AILINGS[kind]);
      expect(AILINGS[kind].length, kind).toBeLessThan(120);
    }
  });

  it('a gaze that turned them to stone says how it is broken', () => {
    const g = createWorldGame();
    g.events.emit('Petrified', { by: 1 });
    expect(deathLine(g).toLowerCase()).toContain('monolith');
  });

  it('a fall over an edge reads one of its own lines, not the blow taken long before it (round 54)', () => {
    const g = createWorldGame();
    const foe = spawnCreature(g, 'deep_one', { x: 0, z: 0, yaw: 0 })!;
    g.ecs.c.actor.get(foe)!.move = 'slam';
    g.events.emit('Hit', { attacker: foe, target: g.player.id, outcome: 'hit', damage: 10 });
    g.events.emit('Fell', { entity: g.player.id, at: { x: 0, y: 0, z: 0 }, frames: 66 });
    expect(EDGES).toContain(deathLine(g));
    g.events.emit('Respawned', { entity: g.player.id });
    expect(EDGES).not.toContain(deathLine(g));
  });

  it('a fall into the sea reads one of the sea\'s lines, and not an edge\'s (round 55)', () => {
    const g = createWorldGame();
    g.events.emit('Fell', { entity: g.player.id, at: { x: 0, y: -2, z: 0 }, frames: 66, sea: true });
    expect(SEAS).toContain(deathLine(g));
    expect(EDGES).not.toContain(deathLine(g));
  });
});

describe('which blow it was (2026-12-29)', () => {
  const met = () => {
    const w = scriptedGame();
    registerDeathNotes(w.g); // (the world's games have it)
    place(w.g, w.player, 0, 0, 0);
    place(w.g, w.deepOne, 0, 6, Math.PI);
    return { ...w, act: w.g.ecs.c.actor.get(w.deepOne)! };
  };

  it('a bolt that lands once its maker is at another blow speaks of the bolt', () => {
    const { g, deepOne, act } = met();
    act.move = 'spit';
    loose(g, deepOne, { x: 0, y: 1, z: 2 }, { x: 0, y: 0, z: -6 }, { speed: 6, radius: 0.2, range: 20, damage: 5, poise: 0, lob: false });
    act.move = 'slam';
    for (let i = 0; i < 40; i++) boltSystem(g);
    expect(deathLine(g)).toBe(TIPS.spit);
  });

  it('so does what a bolt leaves on the ground, a marked spot, and what that leaves', () => {
    const pool = { radius: 3, damage: 4, tick: 1, life: 100 };
    const a = met();
    a.act.move = 'spit';
    loose(a.g, a.deepOne, { x: 0, y: 1, z: 1.5 }, { x: 0, y: -20, z: 0 }, { speed: 20, radius: 0.1, range: 20, damage: 5, poise: 0, lob: false, pool });
    a.act.move = 'slam';
    for (let i = 0; i < 10; i++) (boltSystem(a.g), hazardSystem(a.g));
    expect(deathLine(a.g)).toBe(TIPS.spit);
    for (const leaves of [undefined, pool]) {
      const b = met();
      b.act.move = 'eruption';
      layMark(b.g, b.deepOne, { x: 0, z: leaves ? 2.6 : 0 }, { radius: leaves ? 0.5 : 2, delay: 5, damage: 5, poise: 0, ...(leaves && { leaves }) });
      b.act.move = 'slam';
      for (let i = 0; i < 12; i++) (strikeSystem(b.g), hazardSystem(b.g));
      expect(deathLine(b.g), leaves ? 'its pool' : 'the mark').toBe(TIPS.eruption);
    }
  });

  it('a pool that was there before its maker began anything speaks of nothing it did not do', () => {
    const { g, deepOne, act } = met();
    act.move = null;
    spawnPool(g, deepOne, 'enemy', { x: 0, z: 0 }, { radius: 3, damage: 4, tick: 1, life: 100 });
    hazardSystem(g);
    expect(GENERIC).toContain(deathLine(g));
  });

  it('the void off its stones and the blind god that heard them have lines of their own', () => {
    for (const move of ['void', 'heard']) {
      const { g, deepOne, act } = met();
      act.move = 'slam';
      g.events.emit('Hit', { attacker: deepOne, target: g.player.id, outcome: 'hit', damage: 8, lingering: true, move });
      expect(deathLine(g)).toBe(ENDS[move]);
    }
  });

  it('a cry that had broken the mind is spoken of once what took the life has been read, and only where it had broken it', () => {
    const { g, deepOne, act } = met();
    const struck = (sanity: number): string => {
      cried(g, 'gaze', 3);
      cried(g, 'roar', 20);
      cried(g, 'gaze', 3);
      setSanity(g, sanity);
      act.move = 'slam';
      g.events.emit('Hit', { attacker: deepOne, target: g.player.id, outcome: 'kill', damage: 40 });
      return fallsAndRises(g);
    };
    expect(struck(20)).toBe(TIPS.slam); // what took the life comes first...
    expect(struck(20)).toBe(TIPS.roar); // ...then, the same blow again, what took the most of the mind before it
    expect(struck(20)).toBe(TIPS.slam); // ...and the blow again
    expect(struck(60)).toBe(TIPS.slam); // a mind that had held is not spoken of
  });

  it('a cry that took next to nothing is not what broke a mind', () => {
    const { g } = met();
    cried(g, 'roar', SANITY.cryLeast / 2);
    setSanity(g, 10);
    expect(GENERIC).toContain(fallsAndRises(g));
    cried(g, 'roar', SANITY.cryLeast / 2);
    cried(g, 'roar', SANITY.cryLeast / 2);
    setSanity(g, 10);
    expect(deathLine(g)).toBe(TIPS.roar);
  });

  it('asked again under one fall it says the same, a fragment too, and takes no second throw of the dice: the page they choose on is drawn anew when a pad is picked up', () => {
    const { g } = met();
    const line = deathLine(g);
    const rng = vi.spyOn(g, 'rng');
    for (let i = 0; i < 20; i++) expect(deathLine(g)).toBe(line);
    expect(rng).not.toHaveBeenCalled();
    g.events.emit('Respawned', { entity: g.player.id });
    expect(deathLine(g)).not.toBe(line);
  });

  it('what befalls a companion is not what felled the investigator', () => {
    const { g, deepOne, act } = met();
    act.move = 'slam';
    g.events.emit('Hit', { attacker: deepOne, target: g.player.id, outcome: 'kill', damage: 40 });
    const beside = g.ecs.spawn();
    g.events.emit('Fell', { entity: beside, at: { x: 0, y: 0, z: 0 }, frames: 66 });
    g.events.emit('Hit', { attacker: deepOne, target: beside, outcome: 'kill', damage: 40, move: 'roar' });
    expect(deathLine(g)).toBe(TIPS.slam);
  });

  it('it is spoken of at once where nobody knows the blow, and forgotten with the life', () => {
    const { g } = met();
    cried(g, 'roar', 20);
    setSanity(g, 10);
    expect(deathLine(g)).toBe(TIPS.roar);
    expect(deathLine(g)).toBe(TIPS.roar); // asked twice under one fall, it says the same
    g.events.emit('Respawned', { entity: g.player.id });
    setSanity(g, 10);
    expect(GENERIC).toContain(deathLine(g));
  });
});
