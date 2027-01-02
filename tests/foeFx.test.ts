/**
 * The quiet blows, in the game (round 90; render/foeFx.ts, foeWound.ts, foeCast.ts; asked: "many of the lower-tier creatures' attack animations
 * and telegraphs appear acceptable but overly elaborate; in high-density combat scenarios, this detracts from the intended eerie atmosphere").
 * Every creature that is no horror draws what it leaves on whom it meets in one graphic mark of its own and a few specks, no scar and only a
 * foe's small short light; a caster a few motes; a crowd is thinned. The blow itself, off the limb that strikes, is tests/foeBody.test.ts'.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createRng } from '../src/core/rng';
import { emptyInput } from '../src/core/input';
import type { FoeBlow, Mark } from '../src/data/foeBlows';
import { FLASH_LIGHTS, FOE_FX } from '../src/data/fxTuning';
import { ENTITIES } from '../src/data/registry';
import { isQuiet, isThemed } from '../src/render/attackLook';
import { createFoeFx } from '../src/render/foeFx';
import { flashLight } from '../src/render/flashLights';
import type { GroundFx } from '../src/render/groundFx';
import type { ParticleSpec, Particles } from '../src/render/particles';
import { moveDef, startMove } from '../src/systems/actions';
import { createGame, stepGame } from '../src/systems/game';
import { spawnCreature } from '../src/systems/creatures';
import type { Entity } from '../src/core/ecs';
import { fxAudit } from './bossFxHelpers';
import { place } from './helpers';
import { kitOf, shotFxOf } from './fxHelpers';

vi.mock('../src/render/flashLights', () => ({ flashLight: vi.fn() }));

const LOUD_PROJECTILE = 201; // what a caster's single projectile spawned in round 59 (dagon_priest, measured): what this is quieter than
const HUES: FoeBlow['hues'] = [0xf0e4a0, 0x4c90e8, 0x20305c];
const blowOf = (mark: Mark): FoeBlow => ({ mark, tempo: 'snap', matter: 'none', hues: HUES });

function rig(creature: string, blow?: FoeBlow) {
  const g = createGame({ creature });
  const c = g.ecs.c;
  const foe = [...c.actor.keys()].find((k) => k !== g.player.id && c.dread.has(k))!;
  c.brain.delete(foe);
  c.health.get(g.player.id)!.hp = c.health.get(g.player.id)!.max = 1e6;
  const at = c.transform.get(foe)!.pos;
  place(g, g.player.id, at.x, at.z + 1.2, Math.PI); // (the arena stands them twenty-five metres apart: a fight is closer)
  const spawned: ParticleSpec[] = [];
  const decals: string[] = [];
  const particles = { spawn: (p: ParticleSpec) => void spawned.push(p), update() {} } as Particles;
  const ground = new Proxy({}, { get: (_t, k) => (k === 'count' ? () => 0 : () => void decals.push(String(k))) }) as GroundFx;
  shotFxOf(g, particles);
  const foes = createFoeFx(g, particles, ground, kitOf(g, particles), { rng: createRng(3), ...(blow && { blows: () => blow }) });
  const update = (alpha = 0): void => foes.update(alpha);
  /** Lets the strokes that wait a beat come due. */
  const settle = (frames = 30): void => {
    g.frame += frames;
    update();
  };
  const hits = (damage: number, more: { lingering?: boolean } = {}): void => g.events.emit('Hit', { attacker: foe, target: g.player.id, outcome: 'hit', damage, ...more });
  return { g, c, foe, foes, spawned, decals, update, settle, hits };
}

beforeEach(() => vi.mocked(flashLight).mockClear());

/** The lights laid since the mock was cleared were all as small and short as a foe's blow's (round 87), and how many: a quiet blow draws no flash but keeps its light. */
const lightsAreSmall = (): number => {
  for (const [, , strength, range, seconds] of vi.mocked(flashLight).mock.calls) {
    expect(strength).toBeLessThanOrEqual(FLASH_LIGHTS.burst.most + 1e-9);
    expect(range).toBeLessThanOrEqual(FLASH_LIGHTS.burst.rangeMost + 1e-9);
    expect(seconds).toBeLessThanOrEqual(FLASH_LIGHTS.burst.seconds + 1e-9);
  }
  return vi.mocked(flashLight).mock.calls.length;
};

describe('what an ordinary creature leaves on whom it meets (round 90)', () => {
  it('is nothing of a horror\'s, whose blows are drawn elsewhere', () => {
    const { foe, spawned, decals, update, settle, hits } = rig('cthulhu');
    expect(isThemed('cthulhu')).toBe(true);
    expect(foe).toBeDefined();
    update();
    hits(60);
    settle();
    expect([spawned.length, decals.length]).toEqual([0, 0]);
  });

  it('a blow that lands throws on a few specks, never more than its budget, and lays no stroke over the two of them: that is seen in the limb and in the blood', () => {
    const { spawned, decals, update, settle, hits } = rig('deep_one');
    update();
    hits(60);
    settle();
    expect(spawned.filter((p) => ['crescent', 'lash', 'dash'].includes(p.shape ?? '')), 'its stroke (2027-01-02)').toEqual([]);
    expect(decals, 'nor its accent, a ripple: that lies where it strikes the ground').toEqual([]);
    const specks = spawned.filter((p) => p.shape === 'disc' || p.shape === 'bubble');
    expect(specks.length).toBeGreaterThan(0);
    expect(specks.length).toBeLessThanOrEqual(FOE_FX.wound.specks);
    expect(spawned.length).toBeLessThanOrEqual(FOE_FX.wound.marks + FOE_FX.wound.specks);
    expect(vi.mocked(flashLight)).not.toHaveBeenCalled();
    hits(5, { lingering: true });
    const n = spawned.length;
    settle();
    expect(spawned.length, 'a pool\'s tick is not a blow').toBe(n);
  });

  it('a blow that comes in two beats is given a particle for each, even a mark of one part', () => {
    const { spawned, update, settle, hits } = rig('gug', { mark: 'sigil', tempo: 'pulse', matter: 'none', hues: HUES });
    update();
    hits(60);
    expect(spawned.filter((p) => p.shape === 'rune')).toHaveLength(1);
    settle();
    expect(spawned.filter((p) => p.shape === 'rune'), 'and again a beat later').toHaveLength(2);
  });

  it('a body that sheds nothing is charged no specks against the crowd\'s budget', () => {
    const { g, foes, spawned, decals, update, settle, hits } = rig('gug', blowOf('plume')); // (its matter is none)
    update();
    const t = g.frame / 60;
    hits(60);
    settle();
    expect(spawned.length).toBeGreaterThan(0);
    expect(foes.crowd.spent(t)).toBe(spawned.length + decals.length);
  });

  it('a quiet caster\'s bolt lands with one small light and none of the horrors\' machinery; an ally\'s lands with none', () => {
    const { g, c, foe, spawned, decals, update } = rig('dagon_priest');
    const at = { ...c.transform.get(g.player.id)!.pos, y: 1 };
    const land = (owner: number, faction: 'enemy' | 'player'): void => g.events.emit('BoltLanded', { owner, faction, at, vel: { x: 0, y: 0, z: 1 }, on: 'ground', radius: 0.3, lob: false, fire: false, conjured: false });
    land(foe, 'enemy');
    update();
    expect(lightsAreSmall()).toBe(1);
    expect(decals.filter((d) => d === 'scar')).toEqual([]);
    expect(spawned.filter((p) => p.shape === 'streak' || p.shape === 'wisp' || p.shape === 'spark' || p.shape === 'ring'), 'no spray, no flash').toEqual([]);
    land(foe, 'player');
    update();
    expect(vi.mocked(flashLight), 'the bolt of an ally lights nothing').toHaveBeenCalledTimes(1);
  });
});

describe('a caster draws a few motes and a mark, not a storm (round 90)', () => {
  it('a projectile, whole, is a third of what it was or less, with no scar and no flash, only small short lights', () => {
    const r = fxAudit('venusian_man_lizard'); // (its own bolt since 2026-12-22, Phase 18a)
    const threw = r.perMove['venusian_man_lizard/eryx_dart']!;
    expect(threw).toBeGreaterThan(5);
    expect(threw).toBeLessThanOrEqual(LOUD_PROJECTILE / 3);
    expect(r.scars).toBe(0);
    expect(lightsAreSmall()).toBeGreaterThan(0);
  });

  it('a summoning, a teleport and a roar are as quiet: a few motes, two swirls, no burnt ground', () => {
    for (const [creature, move] of [['dagon_priest', 'order_call'], ['kn_yan_dweller', 'tsathian_fade'], ['dagon_priest', 'order_chant']] as const) {
      const { g, c, foe, spawned, decals, update } = rig(creature);
      place(g, g.player.id, c.transform.get(foe)!.pos.x, c.transform.get(foe)!.pos.z + 5, Math.PI);
      const a = c.actor.get(foe)!;
      startMove(a, move);
      const length = moveDef(a)!.frames + 30;
      for (let f = 0; f < length; f++) {
        for (const k of [...c.brain.keys()]) c.brain.delete(k); // (2026-12-07: what it summons stands still while it is counted)
        stepGame(g, emptyInput());
        update(1);
      }
      expect(spawned.length, move).toBeGreaterThan(0);
      expect(spawned.length, move).toBeLessThanOrEqual(2 * FOE_FX.gather.motes + 2 * FOE_FX.pulse.motes);
      if (move === 'tsathian_fade') expect(spawned.filter((p) => p.shape === 'arc').length).toBe(2);
      expect(decals.filter((d) => d === 'scar'), move).toEqual([]);
      lightsAreSmall();
    }
  });

  it('the front of a wave out of its heel throws a grain of grit now and then, where the investigator is near enough to see', () => {
    const thrown = (off: number): number => {
      const { g, c, foe, spawned, update } = rig('gyaa_yothn');
      const at = { ...c.transform.get(foe)!.pos };
      startMove(c.actor.get(foe)!, 'gyaa_stamp');
      let grit = 0;
      for (let f = 0; f < 200; f++) {
        stepGame(g, emptyInput());
        place(g, g.player.id, at.x, at.z + off, Math.PI); // (the arena's wall holds them in)
        const [before, wave] = [spawned.length, c.wave.size > 0];
        update(1);
        if (wave) grit += spawned.length - before;
      }
      return grit;
    };
    expect(thrown(7)).toBeGreaterThan(2);
    expect(thrown(FOE_FX.front.seen + 40)).toBe(0);
  });

  it('the creatures that are not horrors are the quiet ones, and the investigator is neither', () => {
    const g = createGame({ creature: 'dagon_priest' });
    const c = g.ecs.c;
    const foe = [...c.actor.keys()].find((k) => k !== g.player.id && c.dread.has(k))!;
    expect(isQuiet(g, foe)).toBe(true);
    expect(isQuiet(g, g.player.id)).toBe(false);
    const horror = createGame({ creature: 'cthulhu' });
    const boss = [...horror.ecs.c.actor.keys()].find((k) => k !== horror.player.id && horror.ecs.c.dread.has(k))!;
    expect(isQuiet(horror, boss)).toBe(false);
  });
});

describe('a crowd is thinned (round 90)', () => {
  function crowd(n: number) {
    const g = createGame({ creature: 'ghoul' });
    const c = g.ecs.c;
    const first = [...c.actor.keys()].find((k) => k !== g.player.id && c.dread.has(k))!;
    place(g, g.player.id, 0, 0, 0);
    const foes: Entity[] = [first];
    for (let i = 1; i < n; i++) foes.push(spawnCreature(g, 'ghoul', { x: 0, z: 0, yaw: Math.PI })!);
    foes.forEach((f, i) => {
      c.brain.delete(f);
      place(g, f, ((i % 2) * 2 - 1) * (1 + i * 0.3), 2 + i * 0.9, Math.PI); // nearest first, none on another
    });
    const spawned: ParticleSpec[] = [];
    const particles = { spawn: (p: ParticleSpec) => void spawned.push(p), update() {} } as Particles;
    const ground = new Proxy({}, { get: (_t, k) => (k === 'count' ? () => 0 : () => undefined) }) as GroundFx;
    const fx = createFoeFx(g, particles, ground, kitOf(g, particles), { rng: createRng(9) });
    return { g, c, foes, fx, spawned };
  }

  const strike = ({ g, foes, fx }: ReturnType<typeof crowd>): void => {
    fx.update(0);
    for (const f of foes) {
      g.events.emit('Hit', { attacker: f, target: g.player.id, outcome: 'hit', damage: 12 });
    }
    g.frame += 1;
    fx.update(0);
  };

  it('twelve foes striking in one frame spend no more than the rolling budget, and the nearest are drawn in full', () => {
    const twelve = crowd(12);
    strike(twelve);
    twelve.g.frame += 30;
    twelve.fx.update(0);
    expect(twelve.spawned.length).toBeLessThanOrEqual(FOE_FX.crowd.budget);
    const four = crowd(4);
    strike(four);
    four.g.frame += 30;
    four.fx.update(0);
    expect(four.spawned.length).toBeGreaterThan(0);
    expect(twelve.spawned.length).toBeLessThanOrEqual(Math.max(four.spawned.length, FOE_FX.crowd.budget));
    const tiers = twelve.foes.map((f) => twelve.fx.crowd.tierOf(f));
    expect(tiers.slice(0, FOE_FX.crowd.full)).toEqual(Array(FOE_FX.crowd.full).fill('full'));
    expect(tiers.filter((t) => t === 'full')).toHaveLength(FOE_FX.crowd.full);
    const order = ['full', 'marks', 'none'];
    const ranks = tiers.map((t) => order.indexOf(t));
    expect(ranks, 'tiers follow distance').toEqual([...ranks].sort((a, b) => a - b));
  });

  it('an ally and a body with no blow to draw take no place in the crowd', () => {
    const t = crowd(3);
    const near = spawnCreature(t.g, 'pickman', { x: 0, z: 0, yaw: 0 })!; // (an ally)
    const mute = spawnCreature(t.g, 'albino_penguin', { x: 0, z: 0, yaw: 0 })!; // (it has no blow at all)
    for (const [i, e] of [near, mute].entries()) {
      t.c.brain.delete(e);
      place(t.g, e, 0.1 + i * 0.1, 0.4, 0); // nearer than any of the three
    }
    strike(t);
    expect(t.foes.map((f) => t.fx.crowd.tierOf(f))).toEqual(['full', 'full', 'full']);
  });

  it('the budget is spent per half second, not per game: a second pack, later, draws again', () => {
    const t = crowd(12);
    strike(t);
    const first = t.spawned.length;
    t.g.frame += 60; // a second on
    strike(t);
    expect(t.spawned.length).toBeGreaterThan(first);
  });
});

describe('every move of the creatures that are not horrors is drawn quietly (round 90)', () => {
  const IDS = Object.values(ENTITIES).filter((e) => (e.bossScript || e.sprite || e.assembly) && !isThemed(e.id)).map((e) => e.id);

  it('there are fifty-one of them', () => expect(IDS.length).toBeGreaterThanOrEqual(51));

  it('each, move by move, with the render side running: nothing left not a number, only small short lights, no scar, and a median of a dozen particles or so to a move (2026-12-17, Phase 14a: §10 expanded most rosters from 2–3 shared blows to 5–8 own blows)', () => {
    const perMove: number[] = [];
    for (const id of IDS) {
      const r = fxAudit(id);
      expect(r.bad, id).toEqual([]);
      if (id !== 'nasht_kaman_thah') expect(r.scars, `${id}: no burnt ground`).toBe(0); // (his pillar is fire)
      perMove.push(r.spawned / Math.max(1, r.moves.length));
    }
    perMove.sort((a, b) => a - b);
    expect(perMove[Math.floor(perMove.length / 2)]).toBeLessThan(15);
    lightsAreSmall();
  }, 120_000);

  it('a caster\'s moves are as quiet as a brawler\'s', () => {
    for (const id of ['dagon_priest', 'algol_light_being', 'elder_thing']) {
      const r = fxAudit(id);
      for (const [move, n] of Object.entries(r.perMove)) expect(n, move).toBeLessThanOrEqual(LOUD_PROJECTILE / 3);
    }
  });
});
