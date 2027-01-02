import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { AFFINITIES } from '../src/data/affinities';
import { AFFLICTION_IDS, AILING, GRIT, HARDENS, ON_FOES, ON_HIM, REMEDY, type AfflictionId } from '../src/data/afflictions';
import { ATTACKS, compileAttack } from '../src/data/attacks';
import { BLOW_AFFLICTIONS, BLOW_LINES } from '../src/data/blowAfflictions';
import { PLAYER_MOVES, type MoveDef } from '../src/data/moves';
import { DUNGEONS } from '../src/data/dungeons';
import { ENTITIES, getEntity } from '../src/data/registry';
import { SALT_IDS, type SaltId } from '../src/data/salts';
import type { AttackId, EntityDef } from '../src/data/schema';
import { DIFFICULTIES, SIM } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { breathInFrost, brittle, cure, forceOf, fullOf, holds, load, paceOf } from '../src/systems/afflictions';
import { kindWeight, temperOf } from '../src/systems/affinity';
import { strike } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { attacksOf, resolveCreature, spawnCreature, toCombatant } from '../src/systems/creatures';
import { restore } from '../src/systems/death';
import { createGame } from '../src/systems/game';
import { spawnPool } from '../src/systems/hazards';
import { saltedVolley } from '../src/systems/saltedFire';
import { emptyInput } from '../src/core/input';
import { bossGame, calm, engage } from './bossHelpers';
import { place, press, scriptedGame, steps } from './helpers';

const FULL = 100;
const hp = (g: Game, id: Entity): number => g.ecs.c.health.get(id)!.hp;
const maxOf = (g: Game, id: Entity): number => g.ecs.c.health.get(id)!.max;
/** Brings `kind` on `id` at once. */
const afflict = (g: Game, id: Entity, by: Entity, kind: AfflictionId): boolean => load(g, id, by, { kind, load: 1000 });

/** The arena with `id` in it, its mind taken out, and the investigator well away from it. */
function foeGame(id: string): { g: Game; foe: Entity; me: Entity } {
  const g = createGame({ creature: id });
  const foe = [...g.ecs.c.model].find(([, m]) => m === `creature:${id}`)![0];
  g.ecs.c.brain.delete(foe);
  const at = g.ecs.c.transform.get(foe)!.pos;
  place(g, g.player.id, at.x, at.z + 14, Math.PI);
  return { g, foe, me: g.player.id };
}

/** Everything of a move that can carry one. */
const carriers = (m: MoveDef): unknown[] =>
  [m.hit, m.shot, m.volley, m.volley?.pool, m.pool, m.marks, m.marks?.leaves, m.wave, m.cloud, m.sweep, m.barrage, m.sanity].filter((x) => x && (x as { carries?: unknown }).carries);

describe('which blows carry what (data/blowAfflictions.ts)', () => {
  it('names only blows there are, each once, with a load that tells', () => {
    for (const [id, , n] of BLOW_LINES) {
      expect(ATTACKS[id as AttackId], id).toBeDefined();
      expect(n, id).toBeGreaterThanOrEqual(10);
      expect(n, id).toBeLessThanOrEqual(FULL);
    }
    expect(BLOW_LINES.length).toBe(BLOW_AFFLICTIONS.size); // (none in two of the tables)
  });

  it('lays each on the move it compiles to, for some creature that strikes it', () => {
    const struck = new Map<string, MoveDef[]>();
    const all = ENTITIES.flatMap((d) => [d, ...(['eldritch', 'boss'] as const).flatMap((v) => resolveCreature(d.id, v) ?? [])]);
    for (const d of all) for (const [id, m] of Object.entries(toCombatant(d).moves)) struck.set(id, [...(struck.get(id) ?? []), m]);
    const lost: string[] = [];
    for (const [id] of BLOW_LINES) {
      const moves = struck.get(id) ?? [];
      if (!moves.some((m) => carriers(m).length > 0)) lost.push(`${id} (${moves.length ? 'carries nothing' : 'struck by none'})`);
    }
    expect(lost).toEqual([]);
  });

  it('gives every sort to the ordinary foes, and leaves some blows only to hurt', () => {
    const kinds = new Set<AfflictionId>();
    let [plain, carrying] = [0, 0];
    for (const d of ENTITIES.filter((e) => e.tier === 'lesser' || e.tier === 'greater')) {
      for (const id of attacksOf(d)) {
        const c = BLOW_AFFLICTIONS.get(id);
        if (c) kinds.add(c.kind);
        if (c) carrying++;
        else plain++;
      }
    }
    expect([...kinds].sort()).toEqual([...AFFLICTION_IDS].sort());
    expect(carrying).toBeGreaterThan(plain * 0.4);
    expect(plain).toBeGreaterThan(carrying * 0.4);
  });

  /** Every blow a horror has in any of its phases, each that follows on another included. */
  const blowsOf = (d: EntityDef, moves: Record<string, MoveDef>): string[] => {
    const found = new Set(Object.keys(moves).filter((id) => id in ATTACKS));
    const walk = (x: unknown): void => {
      if (typeof x === 'string') void (x in ATTACKS && found.add(x));
      else if (x && typeof x === 'object') Object.values(x).forEach(walk);
    };
    walk([d.behavior, d.bossScript]);
    return [...found];
  };

  it('every horror has fitting blows of some sort, three at the least (or all it has), and none of them is beyond all five itself', () => {
    const rooms = new Set(DUNGEONS.flatMap((d) => d.rooms.flatMap((r) => r.boss ?? []))); // (what is met at the end of a room has not always a fight written for it: the Thing in Curwen's Pits)
    const horrors = ENTITIES.flatMap((d) => [d, resolveCreature(d.id, 'boss') ?? []].flat()).filter((d) => d.bossScript || rooms.has(d.id));
    expect(horrors.map((d) => d.id)).toContain('curwen_pit_thing');
    expect(horrors.length).toBeGreaterThan(40);
    for (const d of horrors) {
      const blows = blowsOf(d, toCombatant(d).moves);
      const carry = blows.filter((id) => BLOW_AFFLICTIONS.has(id));
      expect(carry.length, d.id).toBeGreaterThanOrEqual(Math.min(3, blows.length));
      const open = AFFLICTION_IDS.filter((kind) => !(AFFINITIES[d.id].immune ?? []).includes(kind));
      expect(open.length, `${d.id}: what it can be held by`).toBeGreaterThan(0);
    }
  });

  it('counts a pool by the second, whatever its tick', () => {
    const [id] = BLOW_LINES.find(([x]) => ATTACKS[x as AttackId].pool && ENTITIES.some((e) => attacksOf(e).includes(x as AttackId)))!;
    const d = ENTITIES.find((e) => attacksOf(e).includes(id as AttackId))!;
    const m = compileAttack(id as AttackId, d.stats, 1.8);
    const pool = (m.pool ?? m.volley?.pool)!;
    expect(pool.carries!.load * (60 / pool.tick)).toBeCloseTo(BLOW_AFFLICTIONS.get(id)!.load, 5);
  });
});

describe('how one takes hold', () => {
  it('loads by the blows that land, and by none that is dodged, guarded or a phantom\'s', () => {
    const { g, player, deepOne } = scriptedGame();
    const blow = { damage: 10, poise: 5, guard: 5, hitstop: 0, parryable: true, interrupts: false, carries: { kind: 'bleed', load: 40 } } as const;
    const a = g.ecs.c.actor.get(player)!;
    const carried = (): number => g.ecs.c.ail.get(player)?.load.bleed ?? 0;
    startMove(a, 'roll');
    a.frame = 5;
    expect(strike(g, deepOne, player, blow)).toBe('dodged');
    expect(carried()).toBe(0);
    a.move = null;
    expect(strike(g, deepOne, player, blow)).not.toBe('dodged');
    expect(carried()).toBe(40);
  });

  it('runs off slowly as soon as it is left alone, and a touch in time keeps it', () => {
    const { g, player, deepOne } = scriptedGame();
    place(g, player, 40, 40, 0);
    load(g, player, deepOne, { kind: 'poison', load: 60 });
    steps(g, AILING.calm);
    expect(g.ecs.c.ail.get(player)!.load.poison).toBe(60);
    steps(g, 120);
    expect(g.ecs.c.ail.get(player)!.load.poison!).toBeCloseTo(60 - AILING.fade * 2, 0);
    load(g, player, deepOne, { kind: 'poison', load: 10 });
    const held = g.ecs.c.ail.get(player)!.load.poison!;
    steps(g, AILING.calm);
    expect(g.ecs.c.ail.get(player)!.load.poison).toBe(held);
    steps(g, 60 * 13);
    expect(g.ecs.c.ail.has(player)).toBe(false);
  });

  it('two blows a while apart bring nothing on that three in a row do', () => {
    const [cut, apart] = [{ kind: 'bleed', load: 34 } as const, 60 * 6];
    const over = (gap: number): boolean => {
      const { g, player, deepOne } = scriptedGame();
      place(g, player, 40, 40, 0);
      let held = false;
      for (let i = 0; i < 3; i++) {
        held ||= load(g, player, deepOne, cut);
        steps(g, gap);
      }
      return held;
    };
    expect([over(30), over(apart)]).toEqual([true, false]);
  });

  it('is empty again as it takes hold, and several hold at once', () => {
    const { g, player, deepOne } = scriptedGame();
    for (const kind of ['bleed', 'poison', 'burn', 'delirium'] as const) expect(afflict(g, player, deepOne, kind), kind).toBe(true);
    expect(g.ecs.c.ail.get(player)!.load).toEqual({});
    expect(AFFLICTION_IDS.filter((k) => holds(g, player, k))).toEqual(['bleed', 'poison', 'burn', 'delirium']);
  });

  it('a wound can be opened beside a wound: the gauge of bleeding fills while one bleeds, and bursts anew', () => {
    const { g, player, deepOne } = scriptedGame();
    afflict(g, player, deepOne, 'bleed');
    steps(g, 200);
    const from = hp(g, player);
    expect(load(g, player, deepOne, { kind: 'bleed', load: 60 })).toBe(false);
    expect(g.ecs.c.ail.get(player)!.load.bleed).toBe(60);
    expect(load(g, player, deepOne, { kind: 'bleed', load: 60 })).toBe(true);
    expect((from - hp(g, player)) / maxOf(g, player)).toBeCloseTo(ON_HIM.bleed.atOnce, 1);
    expect(g.ecs.c.ail.get(player)!.held.bleed!.left).toBe(ON_HIM.bleed.frames);
  });

  it('the investigator\'s gauges hold more with their levels, each by what withstands it, and never by how often one has held them', () => {
    const { g, player, deepOne } = scriptedGame();
    const now = (): number[] => AFFLICTION_IDS.map((k) => fullOf(g, player, k));
    expect(now()).toEqual(AFFLICTION_IDS.map(() => FULL));
    g.player.levels.endurance = 20;
    const any = 20 * GRIT.any;
    expect(now()).toEqual([FULL + 20 + any, FULL + any, FULL + any, FULL + 20 + any, FULL + any]);
    g.mind.upgrades.resolve = 2;
    expect(fullOf(g, player, 'delirium')).toBe(FULL + any + 2 * GRIT.own.resolve);
    for (let i = 0; i < 4; i++) {
      afflict(g, player, deepOne, 'bleed');
      cure(g, player, 'bleed');
    }
    expect(fullOf(g, player, 'bleed')).toBe(FULL + 20 + any);
  });

  it('is not loaded again while it holds', () => {
    const { g, player, deepOne } = scriptedGame();
    expect(afflict(g, player, deepOne, 'burn')).toBe(true);
    expect(afflict(g, player, deepOne, 'burn')).toBe(false);
    expect(g.ecs.c.ail.get(player)!.load.burn).toBeUndefined();
  });

  it('fire and frost put each other out', () => {
    const { g, player, deepOne } = scriptedGame();
    afflict(g, player, deepOne, 'burn');
    afflict(g, player, deepOne, 'frost');
    expect([holds(g, player, 'burn'), holds(g, player, 'frost')]).toEqual([false, true]);
    afflict(g, player, deepOne, 'burn');
    expect([holds(g, player, 'burn'), holds(g, player, 'frost')]).toEqual([true, false]);
  });

  it('leaves the dream\'s own companions alone, and nothing at all to a phantom', () => {
    const g = createGame();
    const at = g.ecs.c.transform.get(g.player.id)!.pos;
    const cat = spawnCreature(g, ENTITIES.find((e) => e.tier === 'ally')!.id, { x: at.x + 3, z: at.z, yaw: 0 }, undefined, g.player.id)!;
    expect(afflict(g, cat, g.player.id, 'bleed')).toBe(false);
  });
});

describe('on the investigator', () => {
  const start = (): { g: Game; me: Entity; foe: Entity } => {
    const { g, player, deepOne } = scriptedGame();
    const at = g.ecs.c.transform.get(deepOne)!.pos;
    place(g, player, at.x, at.z + 16, Math.PI);
    return { g, me: player, foe: deepOne };
  };
  /** The share of the whole health lost over `n` frames with `input` held. */
  const lost = (g: Game, me: Entity, n: number, input = emptyInput()): number => {
    const from = hp(g, me);
    steps(g, n, input);
    return (from - hp(g, me)) / maxOf(g, me);
  };

  it('bleeding takes its share at once and by the second, twice as fast of one who runs', () => {
    const { g, me, foe } = start();
    const whole = hp(g, me);
    afflict(g, me, foe, 'bleed');
    expect((whole - hp(g, me)) / maxOf(g, me)).toBeCloseTo(ON_HIM.bleed.atOnce, 1);
    const still = lost(g, me, 240);
    expect(still).toBeCloseTo(ON_HIM.bleed.second * 4, 1);
    const b = start();
    afflict(b.g, b.me, b.foe, 'bleed');
    const run = { ...emptyInput(), moveY: 1 };
    run.held.dodge = true;
    steps(b.g, 1, { ...press('dodge'), moveY: 1 });
    b.g.ecs.c.stamina.get(b.me)!.value = 1e6;
    expect(lost(b.g, b.me, 240, run)).toBeGreaterThan(still * 1.5);
  });

  it('a dose of Reagent ends all of them but delirium, empties their gauges, and mends as much as ever', () => {
    const body = AFFLICTION_IDS.filter((kind) => REMEDY[kind] === 'reagent');
    expect(AFFLICTION_IDS.filter((kind) => REMEDY[kind] !== 'reagent')).toEqual(['delirium']);
    const dose = (ill: (g: Game, me: Entity, foe: Entity) => void): { g: Game; me: Entity; healed: number } => {
      const { g, me, foe } = start();
      ill(g, me, foe);
      g.ecs.c.health.get(me)!.hp = 20;
      let healed = 0;
      g.events.on('Healed', (e) => void (healed = e.amount));
      steps(g, 1, press('heal'));
      steps(g, 90);
      return { g, me, healed };
    };
    const whole = dose(() => {}).healed;
    for (const kind of body) {
      const held = dose((g, me, foe) => void afflict(g, me, foe, kind));
      expect(holds(held.g, held.me, kind), kind).toBe(false);
      expect(held.healed, `${kind}: as much as one who is well`).toBe(whole);
      const begun = dose((g, me, foe) => void load(g, me, foe, { kind, load: fullOf(g, me, kind) * 0.8 }));
      expect(begun.g.ecs.c.ail.get(begun.me)?.load[kind] ?? 0, `${kind}: its gauge`).toBe(0);
    }
    const mad = dose((g, me, foe) => void afflict(g, me, foe, 'delirium'));
    expect(holds(mad.g, mad.me, 'delirium'), 'the mind is for Laudanum').toBe(true);
  });

  it('a dose turns what was becoming stone to flesh again', () => {
    const { g } = start();
    g.reality.petrify = 0.9;
    steps(g, 1, press('heal'));
    steps(g, 60);
    expect(g.reality.petrify).toBe(0);
  });

  it('every roll takes its share of a burn off them, and with it of what it does, and the third puts it out; it wears one who stands there by a tenth and more', () => {
    const { g, me, foe } = start();
    afflict(g, me, foe, 'burn');
    expect(lost(g, me, ON_HIM.burn.frames + 5)).toBeGreaterThan(0.1);
    expect(holds(g, me, 'burn')).toBe(false);
    afflict(g, me, foe, 'burn');
    const roll = { ...press('dodge'), moveY: 1 };
    const after: number[] = [];
    for (let i = 0; i < 3; i++) {
      const h = g.ecs.c.ail.get(me)!.held.burn!;
      const [left, force] = [h.left, forceOf('burn', h)];
      steps(g, 1, roll); // (it begins as the key is let go)
      steps(g, 5, { ...emptyInput(), moveY: 1 });
      after.push(left - (g.ecs.c.ail.get(me)?.held.burn?.left ?? 0));
      if (i < 2) expect(forceOf('burn', h), `roll ${i + 1}: it burns less`).toBeLessThan(force * 0.9);
      if (i === 1) expect(holds(g, me, 'burn'), 'two are not enough').toBe(true);
      steps(g, 40, { ...emptyInput(), moveY: 1 });
    }
    expect(holds(g, me, 'burn')).toBe(false);
    for (const n of after.slice(0, 2)) expect(Math.abs(n - ON_HIM.burn.frames * ON_HIM.burn.roll), 'the same by each').toBeLessThan(8);
  });

  it('a roll beats the fire out of a gauge that is filling, too', () => {
    const { g, me, foe } = start();
    load(g, me, foe, { kind: 'burn', load: 60 });
    const from = g.ecs.c.ail.get(me)!.load.burn!;
    steps(g, 1, { ...press('dodge'), moveY: 1 });
    steps(g, 5, { ...emptyInput(), moveY: 1 });
    expect(from - g.ecs.c.ail.get(me)!.load.burn!).toBeCloseTo(fullOf(g, me, 'burn') * ON_HIM.burn.roll, 0);
  });

  it('a wound closes sooner on one who stands still than on one who walks', () => {
    const left = (input: ReturnType<typeof emptyInput>): number => {
      const { g, me, foe } = start();
      afflict(g, me, foe, 'bleed');
      steps(g, 120, input);
      return g.ecs.c.ail.get(me)!.held.bleed!.left;
    };
    expect(left(emptyInput())).toBeLessThan(left({ ...emptyInput(), moveY: 0.5 }) - 30);
  });

  it('the cold slows the breath and the pace, and burning oil beside them drives it off', () => {
    const { g, me, foe } = start();
    expect([paceOf(g, me), breathInFrost(g, me)]).toEqual([1, 1]);
    afflict(g, me, foe, 'frost');
    const [pace, breath] = [paceOf(g, me), breathInFrost(g, me)];
    expect(pace, 'at its worst as it takes hold').toBeLessThan(ON_HIM.frost.pace);
    expect(breath).toBeLessThan(ON_HIM.frost.breath);
    steps(g, 300);
    expect(holds(g, me, 'frost')).toBe(true);
    expect(paceOf(g, me), 'and it comes back as they thaw').toBeGreaterThan(pace);
    expect(breathInFrost(g, me)).toBeGreaterThan(breath);
    cure(g, me, 'frost');
    afflict(g, me, foe, 'frost');
    const at = g.ecs.c.transform.get(me)!.pos;
    const fire = g.ecs.spawn();
    g.ecs.c.transform.set(fire, { pos: { x: at.x + 1.5, y: at.y, z: at.z }, prev: { ...at }, yaw: 0, prevYaw: 0 });
    g.ecs.c.hazard.set(fire, { owner: me, faction: 'ally', radius: 1, life: 200, tick: 20, next: 20, damage: 1, fire: true } as never);
    steps(g, 40);
    expect(holds(g, me, 'frost'), 'not at one stroke').toBe(true);
    expect(g.ecs.c.ail.get(me)!.held.frost!.left).toBeLessThan(ON_HIM.frost.frames - 120);
    steps(g, 120);
    expect(holds(g, me, 'frost')).toBe(false);
  });

  it('a touch of fire takes as much off the gauge of cold, and the other way round', () => {
    const { g, me, foe } = start();
    load(g, me, foe, { kind: 'frost', load: 50 });
    load(g, me, foe, { kind: 'burn', load: 30 });
    expect(g.ecs.c.ail.get(me)!.load).toEqual({ frost: 20, burn: 30 });
    load(g, me, foe, { kind: 'frost', load: 40 });
    expect(g.ecs.c.ail.get(me)!.load).toEqual({ frost: 60 });
  });

  it('takes in all over its whole course what is written of it, strongest as it takes hold', () => {
    for (const kind of ['poison', 'burn'] as const) {
      const { g, me, foe } = start();
      afflict(g, me, foe, kind);
      const half = lost(g, me, ON_HIM[kind].frames / 2);
      const rest = lost(g, me, ON_HIM[kind].frames / 2 + 5);
      expect(half, kind).toBeGreaterThan(rest * 1.2);
      expect(half + rest, kind).toBeCloseTo((ON_HIM[kind].second * ON_HIM[kind].frames) / 60, 1);
    }
  });

  /** A flask of theirs broken at (x, z), as the ground takes it. */
  const spill = (g: Game, me: Entity, x: number, z: number, salt: SaltId | null = null): Entity => {
    const v = saltedVolley(PLAYER_MOVES.throw.volley!, salt);
    return spawnPool(g, me, 'player', { x, z }, v.pool!, undefined, salt ?? undefined, 'throw');
  };

  it('their own burning oil fills their gauge as it does a foe\'s, and takes nothing more: they take fire if they stand in it, and not for crossing it once', () => {
    for (const salt of [null, ...SALT_IDS]) {
      const { g, me } = start();
      const at = g.ecs.c.transform.get(me)!.pos;
      const pool = spill(g, me, at.x, at.z, salt);
      const { tick, carries } = g.ecs.c.hazard.get(pool)!;
      steps(g, 50);
      expect(g.ecs.c.ail.get(me)?.load.burn, String(salt)).toBeGreaterThan(carries!.load * 0.9);
      expect(holds(g, me, 'burn'), 'within a breath of it').toBe(false);
      expect(hp(g, me), 'the flames take no health of theirs by themselves').toBe(maxOf(g, me));
      if (salt === 'potash') continue; // (it is out before it has lit them)
      steps(g, Math.ceil((fullOf(g, me, 'burn') / carries!.load) * tick));
      expect(holds(g, me, 'burn'), String(salt)).toBe(true);
      expect(g.ecs.c.ail.get(me)!.held.burn!.by).toBe(me);
      steps(g, 60);
      expect(hp(g, me)).toBeLessThan(maxOf(g, me));
    }
  });

  it('their own fire spares them beside it, in a roll, and while a dose of Reagent works', () => {
    const { g, me } = start();
    const at = g.ecs.c.transform.get(me)!.pos;
    const { radius } = PLAYER_MOVES.throw.volley!.pool!;
    spill(g, me, at.x + radius + 0.1, at.z);
    steps(g, 90);
    expect(g.ecs.c.ail.get(me)?.load.burn).toBeUndefined();
    spill(g, me, at.x, at.z);
    g.player.mended = 200;
    steps(g, 90);
    expect(g.ecs.c.ail.get(me)?.load.burn).toBeUndefined();
    g.player.mended = 0;
    const act = g.ecs.c.actor.get(me)!;
    for (let i = 0; i < 90; i++) {
      startMove(act, 'roll');
      act.frame = act.moves.roll.iframes![0];
      place(g, me, at.x, at.z, 0);
      steps(g, 1);
    }
    expect(g.ecs.c.ail.get(me)?.load.burn).toBeUndefined();
  });

  it('a companion\'s gauge fills in it too, whoever threw it', () => {
    const { g, me } = start();
    joinCompanion(g);
    const other = g.coop!.seat.id;
    const at = { ...g.ecs.c.transform.get(me)!.pos };
    place(g, other, at.x + 0.4, at.z, 0);
    spill(g, me, at.x, at.z);
    steps(g, 45);
    expect([me, other].map((id) => (g.ecs.c.ail.get(id)?.load.burn ?? 0) > 0)).toEqual([true, true]);
  });

  it('a pool loses nothing by a blow that falls between two of its ticks', () => {
    const { g, me, foe } = start();
    const wet = { kind: 'burn', load: 5 } as const;
    load(g, me, foe, wet, 1, true);
    load(g, me, foe, wet);
    g.frame += 10;
    load(g, me, foe, wet); // the blow, and five frames on the pool's next
    g.frame += 5;
    load(g, me, foe, wet, 1, true);
    expect(g.ecs.c.ail.get(me)!.load.burn).toBe(20);
    load(g, me, foe, wet, 1, true); // a second pool over the first
    expect(g.ecs.c.ail.get(me)!.load.burn).toBe(20);
  });

  it('delirium takes the mind, Laudanum ends it and keeps it off', () => {
    const { g, me, foe } = start();
    const sane = g.mind.sanity;
    afflict(g, me, foe, 'delirium');
    expect(sane - g.mind.sanity).toBeCloseTo(ON_HIM.delirium.mind, 0);
    steps(g, 60);
    expect(sane - g.mind.sanity).toBeGreaterThan(ON_HIM.delirium.mind + 0.5);
    steps(g, 1, press('item'));
    steps(g, 90);
    expect(holds(g, me, 'delirium')).toBe(false);
    expect(afflict(g, me, foe, 'delirium')).toBe(false);
  });

  it('can kill, and nothing of it is left on one who rises', () => {
    const { g, me, foe } = start();
    let by: Entity | null | undefined;
    g.events.on('Died', (e) => void (e.entity === me && (by = e.killer)));
    afflict(g, me, foe, 'poison');
    g.ecs.c.health.get(me)!.hp = 1;
    steps(g, 300);
    expect(by).toBe(foe);
    restore(g, me, { x: 0, z: 0, yaw: 0 });
    expect(g.ecs.c.ail.has(me)).toBe(false);
  });

  it('weighs as the difficulty has it', () => {
    const at = (difficulty: 'light' | 'nightmare'): number => {
      const { g, me, foe } = start();
      g.player.difficulty = difficulty;
      const from = hp(g, me);
      afflict(g, me, foe, 'bleed');
      steps(g, 300);
      return from - hp(g, me);
    };
    expect(at('nightmare') / at('light')).toBeCloseTo(DIFFICULTIES.nightmare.foe / DIFFICULTIES.light.foe, 0);
  });
});

describe('on a foe', () => {
  it('bleeding bursts for a share of its health, less of a greater one, least of a horror', () => {
    const share = (id: string): number => {
      const { g, foe, me } = foeGame(id);
      const from = hp(g, foe);
      expect(afflict(g, foe, me, 'bleed'), id).toBe(true);
      return (from - hp(g, foe)) / maxOf(g, foe);
    };
    expect(share('man_of_leng')).toBeCloseTo(ON_FOES.bleed.atOnce.lesser * (getEntity('man_of_leng')!.frail?.includes('bleed') ? 1.25 : 1), 1);
    expect(share('gug')).toBeLessThan(0.12);
    expect(share('father_dagon')).toBeLessThan(0.05);
  });

  it('poison and fire take theirs in time, and a death by them is the investigator\'s', () => {
    const { g, foe, me } = foeGame('moon_beast');
    let killer: Entity | null | undefined;
    g.events.on('Died', (e) => void (e.entity === foe && (killer = e.killer)));
    const from = hp(g, foe);
    afflict(g, foe, me, 'poison');
    steps(g, ON_FOES.poison.frames + 10);
    const share = (from - hp(g, foe)) / maxOf(g, foe);
    expect(share).toBeGreaterThan(0.12);
    expect(share).toBeLessThan(0.27);
    g.ecs.c.health.get(foe)!.hp = 1;
    afflict(g, foe, me, 'burn');
    steps(g, 120);
    expect(killer).toBe(me);
  });

  it('the cold opens it to every blow and slows it, and a horror keeps its pace', () => {
    const { g, foe, me } = foeGame('man_of_leng');
    expect(brittle(g, foe)).toBe(1);
    afflict(g, foe, me, 'frost');
    expect(brittle(g, foe)).toBeGreaterThan(1.1);
    expect(paceOf(g, foe)).toBeLessThan(ON_FOES.frost.pace);
    const slowest = paceOf(g, foe);
    steps(g, ON_FOES.frost.frames / 2);
    expect(paceOf(g, foe), 'it thaws').toBeGreaterThan(slowest);
    const b = foeGame('father_dagon');
    afflict(b.g, b.foe, b.me, 'frost');
    expect(paceOf(b.g, b.foe)).toBe(1);
  });

  it('delirium leaves an ordinary foe reeling, open to a critical blow; and takes a third of a horror\'s stance', () => {
    const { g, foe, me } = foeGame('man_of_leng');
    afflict(g, foe, me, 'delirium');
    expect(g.ecs.c.actor.get(foe)!.move).toBe('parried');
    const b = bossGame('the_outsider');
    engage(b);
    calm(b);
    const po = b.g.ecs.c.poise.get(b.boss)!;
    po.value = po.max;
    if (temperOf(b.g, b.boss, 'delirium') !== 'immune') {
      afflict(b.g, b.boss, b.g.player.id, 'delirium');
      expect(po.value / po.max).toBeCloseTo(2 / 3, 1);
    }
  });

  it('hardens to one that has held it, each time more, and to no other', () => {
    for (const [id, steepness] of [['man_of_leng', HARDENS.lesser], ['gug', HARDENS.greater], ['father_dagon', HARDENS.horror]] as const) {
      const { g, foe, me } = foeGame(id);
      g.ecs.c.health.get(foe)!.floor = 1;
      for (const k of [...steepness, steepness[steepness.length - 1]]) {
        expect(fullOf(g, foe, 'bleed'), id).toBe(FULL * k);
        expect(load(g, foe, me, { kind: 'bleed', load: 1 })).toBe(false);
        afflict(g, foe, me, 'bleed');
        steps(g, ON_FOES.bleed.frames + 2);
      }
      expect(fullOf(g, foe, 'poison'), id).toBe(FULL);
      expect([...steepness].sort((a, b) => a - b), id).toEqual([...steepness]);
    }
  });

  it('takes it by its nature: sooner, later, or never', () => {
    const { g, foe, me } = foeGame('hybrid_mummy');
    const def = getEntity('hybrid_mummy')!;
    expect(def.immune?.length).toBeGreaterThan(0);
    expect(afflict(g, foe, me, def.immune![0])).toBe(false);
  });

  it('is cleared by a cure', () => {
    const { g, foe, me } = foeGame('man_of_leng');
    afflict(g, foe, me, 'burn');
    expect(cure(g, foe, 'burn')).toBe(true);
    expect(cure(g, foe, 'burn')).toBe(false);
  });
});

describe('strengths and weaknesses (data/affinities.ts)', () => {
  it('has a line for every creature that is fought, and none for one there is not', () => {
    const fought = ENTITIES.filter((e) => e.tier !== 'ally').map((e) => e.id);
    expect(fought.filter((id) => !(id in AFFINITIES))).toEqual([]);
    expect(Object.keys(AFFINITIES).filter((id) => !fought.includes(id))).toEqual([]);
  });

  it('never says two things of one affliction', () => {
    for (const [id, a] of Object.entries(AFFINITIES)) {
      const all = [...(a.frail ?? []), ...(a.hardy ?? []), ...(a.immune ?? [])];
      expect(new Set(all).size, id).toBe(all.length);
      expect((a.weak ?? []).filter((x) => a.resist?.includes(x)), id).toEqual([]);
    }
  });

  it('weighs a blow by the kind that serves it best, and only the investigator\'s', () => {
    const e = ENTITIES.find((d) => d.resist?.includes('slash') && d.tier === 'greater')!;
    const { g, foe } = foeGame(e.id);
    expect(kindWeight(g, foe, ['slash'])).toBeLessThan(1);
    expect(kindWeight(g, foe, undefined)).toBe(1);
    expect(kindWeight(g, g.player.id, ['slash'])).toBe(1);
  });
});

it('keeps its clock by the frame', () => expect(AILING.second).toBe(SIM.hz));
