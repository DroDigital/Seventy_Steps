/**
 * What both roads give and what they take (docs/OUTSIDENESS.md 7.2, 8.2): one test for each, in the running game, that fails without it. The numbers are data/outside.ts's and
 * data/standing.ts's; that nobody else notices anything of it is tests/nobodysMan.test.ts's, that the two are worth the same tests/roadsWeighed.test.ts's.
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { yawOf } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import type { Stage } from '../src/data/asks/types';
import { CONFIDED } from '../src/data/outsideKeys';
import { REGIONS } from '../src/data/regions';
import { getEntity } from '../src/data/registry';
import { FELT, PUT_BY, WAITERS, WAITS, putByKey, waitedKey } from '../src/data/roadsFelt';
import type { Standing } from '../src/data/standing';
import { SANITY } from '../src/data/tuning';
import { WARES } from '../src/data/wares';
import { startMove } from '../src/systems/actions';
import { shies } from '../src/systems/beasts';
import { fromBehind, noteReach, restMends } from '../src/systems/bothRoads';
import { caseHolds } from '../src/systems/coatDose';
import { rest, teleport } from '../src/systems/checkpoints';
import { strike } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { createGame, createWorldGame, stepGame } from '../src/systems/game';
import type { GameEvents } from '../src/systems/gameEvents';
import { seenShare, lanternOf } from '../src/systems/lanternLight';
import { hiddenNear } from '../src/systems/lowNote';
import { parcelNow } from '../src/systems/parcel';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { noiseOf } from '../src/systems/perception';
import { shortestOf } from '../src/systems/putBy';
import { loseSanity, setSanity } from '../src/systems/sanity';
import { snapshot } from '../src/systems/save';
import { setStanding } from '../src/systems/standingLever';
import { priceOf } from '../src/systems/trade';
import { lonely, spotBefore, waitingNow } from '../src/systems/waitsForHim';
import { worldLayout } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';

type Way = { limbs?: Stage; midst?: Standing };
const go = (g: Game, { limbs, midst }: Way): void => {
  if (limbs) setStage(g, limbs);
  if (midst) setStanding(g, midst);
};

/** Him in the arena with one foe `away` metres before him that does nothing unless `free`. */
function scene(way: Way, { away = 3, id = 'deep_one', free = false, turned = false } = {}) {
  const g = createGame({ bare: true, creature: id, seed: 5, luck: false } as Parameters<typeof createGame>[0]);
  const c = g.ecs.c;
  const me = g.player.id;
  const foe = [...c.dread].find(([, d]) => d.id === id)![0];
  g.overworld = createOverworld('arkham');
  go(g, way);
  for (const [e, z, yaw] of [[me, 0, 0], [foe, away, turned ? 0 : Math.PI]] as const) {
    const t = c.transform.get(e)!;
    Object.assign(t.pos, { x: 0, z });
    Object.assign(t.prev, { x: 0, z });
    t.yaw = t.prevYaw = yaw;
  }
  if (!free) Object.assign(c.brain.get(foe)!, { cooldown: 1e9, speed: 0, state: 'engage', target: me });
  const heard: string[] = [];
  const said: string[] = [];
  g.events.on('RoadSound', (e) => void heard.push(e.what));
  g.events.on('CareSeen', (e) => void said.push(e.words));
  const step = (n = 1, each?: (i: number) => void): void => {
    for (let i = 0; i < n; i++) {
      for (const e of [...c.brain.keys()]) if (e !== foe) g.ecs.despawn(e);
      each?.(i);
      stepGame(g, emptyInput());
    }
  };
  return { g, me, foe, step, heard, said };
}

/** Him in the world, beside a sign. */
function world(way: Way, sign = worldLayout().signs[1]!) {
  const g = createWorldGame({ seed: 4 });
  teleport(g, sign.rest);
  go(g, way);
  g.player.peace = null;
  const heard: string[] = [];
  const said: string[] = [];
  const notices: GameEvents['Notice'][] = [];
  g.events.on('RoadSound', (e) => void heard.push(e.what));
  g.events.on('CareSeen', (e) => void said.push(e.words));
  g.events.on('Notice', (e) => void notices.push(e));
  const quiet = (): void => {
    for (const e of [...g.ecs.c.brain.keys()]) if (!waitingNow(g)?.them.includes(e)) g.ecs.despawn(e);
  };
  const step = (n = 1, input = emptyInput()): void => {
    for (let i = 0; i < n; i++) {
      quiet();
      stepGame(g, input);
    }
  };
  return { g, me: g.player.id, sign, step, heard, said, notices };
}

describe('I: rest, and what lies hidden', () => {
  it('a sign mends the mind to ninety for whoever keeps it to himself, and to all of it once he has told', () => {
    for (const [way, mind] of [[{}, 100], [{ limbs: 1 }, 90], [{ midst: 1 }, 100]] as const) {
      const { g, sign } = world(way);
      setSanity(g, 40);
      expect(rest(g, sign.id)).toBe(true);
      expect(g.mind.sanity, JSON.stringify(way)).toBe(mind);
    }
  });
  it('what lies hidden gives one low note, once, and none to whoever has told', () => {
    const tome = worldLayout().tomes.find((t) => !t.note && !t.after)!;
    const ring = (way: Way): string[] => {
      const { g, heard, step } = world(way);
      teleport(g, { x: tome.at.x + 4, z: tome.at.z, yaw: 0 });
      expect(hiddenNear(g, g.ecs.c.transform.get(g.player.id)!.pos, 12).some((h) => h.key === tome.name)).toBe(true);
      step(60 * 9);
      return heard.filter((h) => h === 'note');
    };
    const near = ring({ limbs: 1 }).length;
    expect(near).toBeGreaterThan(0);
    expect(near).toBeLessThan(4); // (one for each thing there, and not again)
    expect(ring({ midst: 1 })).toEqual([]);
    expect(ring({})).toEqual([]);
  });
  it('and telling it gives up the note and gives back the sleep', () => {
    const { g } = scene({ limbs: 1 });
    expect([restMends(g), noteReach(g)]).toEqual([90, 12]);
    g.overworld!.told.add(CONFIDED);
    setStanding(g, 1);
    expect([restMends(g), noteReach(g)]).toEqual([100, 0]);
  });
});

describe('II: heard, and seen', () => {
  it('what hunts hears him a quarter farther, or sees his lantern from a quarter farther in the dark', () => {
    const [plain, limbs, midst] = [scene({}), scene({ limbs: 2 }), scene({ midst: 2 })];
    for (const s of [plain, limbs, midst]) Object.assign(s.g.ecs.c.mover.get(s.me)!, { vx: 3, vz: 0 });
    expect(noiseOf(limbs.g) / noiseOf(plain.g)).toBeCloseTo(1.25);
    expect(noiseOf(midst.g)).toBe(noiseOf(plain.g));
    expect([seenShare(plain.g, plain.me), seenShare(limbs.g, limbs.me), seenShare(midst.g, midst.me)]).toEqual([1, 1, 1.25]);
    lanternOf(midst.g).hooded = true;
    expect(seenShare(midst.g, midst.me)).toBeLessThan(1); // (he can put it out)
    lanternOf(midst.g).hooded = false;
    midst.g.lit = () => 1;
    expect(seenShare(midst.g, midst.me)).toBe(1); // (and under a street lamp it gives nobody away)
  });
  it('the horse shies, for the one of them', () => {
    expect([shies(scene({}).g), shies(scene({ limbs: 2 }).g), shies(scene({ midst: 2 }).g)]).toEqual([false, true, false]);
  });
});

describe('III: the first blow, the edge of his light, lamps, and what horrifies', () => {
  const broken = { damage: 1, poise: 999, damageType: 'physical' } as never;
  it('the first blow of a fight does not take the one with the limb off his feet, and the second does', () => {
    const outcome = (way: Way): string[] => {
      const { g, me, foe, step } = scene(way);
      const out = [strike(g, foe, me, broken)];
      step(200);
      return [...out, strike(g, foe, me, broken)];
    };
    expect(outcome({})).toEqual(['stagger', 'stagger']);
    expect(outcome({ limbs: 3 })).toEqual(['hit', 'stagger']);
    expect(outcome({ midst: 3 })).toEqual(['stagger', 'stagger']);
  });
  it('a lesser foe out of the dark stops once where his light begins, for half a second, and then comes on', () => {
    const stood = (way: Way, id = 'deep_one'): number => {
      const { g, foe, step } = scene(way, { away: 11, free: true, id });
      const br = g.ecs.c.brain.get(foe)!;
      Object.assign(br, { state: 'engage', target: g.player.id });
      let frames = 0;
      let begun = 0;
      g.events.on('BodyAct', ({ act }) => void (act === 'edge' && begun++));
      step(900, () => {
        if ((br.edge?.left ?? 0) > 0) frames++;
        g.ecs.c.health.get(g.player.id)!.hp = 100;
      });
      expect(begun).toBe(frames ? 1 : 0);
      return frames;
    };
    expect(getEntity('deep_one')!.tier).toBe('lesser');
    expect(stood({ midst: 3 })).toBeGreaterThanOrEqual(28);
    expect(stood({ midst: 3 })).toBeLessThanOrEqual(31);
    expect(stood({})).toBe(0);
    expect(stood({ limbs: 3 })).toBe(0);
  });
  it('a lamp mends the mind by half as much, or half as much again', () => {
    const mended = (way: Way): number => {
      const { g, foe, step } = scene(way);
      g.ecs.despawn(foe);
      setSanity(g, 50);
      g.lit = () => 1;
      step(60);
      return g.mind.sanity - 50;
    };
    const plain = mended({});
    expect(plain).toBeGreaterThan(0);
    expect(mended({ limbs: 3 })).toBeLessThan(plain * 0.9);
    expect(mended({ midst: 3 })).toBeGreaterThan(plain * 1.1);
  });
  it('what horrifies takes a tenth more of a mind that has been told too much', () => {
    const lost = (way: Way): number => {
      const { g } = scene(way);
      setSanity(g, 80);
      loseSanity(g, 20);
      return 80 - g.mind.sanity;
    };
    expect(lost({ midst: 3 }) / lost({})).toBeCloseTo(1.1);
    expect(lost({ limbs: 3 })).toBeCloseTo(lost({}));
    expect(SANITY.jolt).toBeLessThan(20);
  });
});

describe('IV: wounds, beasts, traders, doses, what is put by, and who waits', () => {
  it('wounds close of themselves to half, out of a fight, and no further', () => {
    const after = (way: Way, from: number): number => {
      const { g, me, foe, step } = scene(way);
      g.ecs.despawn(foe);
      const h = g.ecs.c.health.get(me)!;
      h.hp = h.max * from;
      step(60 * 40);
      return h.hp / h.max;
    };
    expect(after({ limbs: 4 }, 0.3)).toBeCloseTo(0.5, 2);
    expect(after({ limbs: 4 }, 0.7)).toBeCloseTo(0.7);
    expect(after({}, 0.3)).toBeCloseTo(0.3);
    expect(after({ midst: 4 }, 0.3)).toBeCloseTo(0.3);
  });
  it('a beast looks at him and does not begin; struck, it fights', () => {
    const hunts = (way: Way, hit = false): boolean => {
      const { g, me, foe, step } = scene(way, { id: 'rat_swarm', away: 5, free: true });
      if (hit) strike(g, me, foe, { damage: 5, poise: 1, damageType: 'physical' } as never);
      let engaged = false;
      step(240, () => void (engaged ||= g.ecs.c.brain.get(foe)?.state === 'engage'));
      return engaged;
    };
    expect(hunts({})).toBe(true);
    expect(hunts({ midst: 4 })).toBe(true);
    expect(hunts({ limbs: 4 })).toBe(false);
    expect(hunts({ limbs: 4 }, true)).toBe(true);
  });
  it('traders ask a fifth more, or a fifth less', () => {
    const asked = (way: Way): number => priceOf(scene(way).g, 'oil') / WARES.oil.price;
    expect(asked({})).toBe(1);
    expect(asked({ limbs: 4 })).toBeCloseTo(1.2, 1);
    expect(asked({ midst: 4 })).toBeCloseTo(0.8, 1);
  });
  it('a dose does half of what it did, above half his health', () => {
    const healed = (way: Way, from: number): number => {
      const { g, me, foe, step } = scene(way);
      g.ecs.despawn(foe);
      const h = g.ecs.c.health.get(me)!;
      h.hp = Math.round(h.max * from);
      const was = h.hp;
      startMove(g.ecs.c.actor.get(me)!, 'inject');
      step(120);
      return h.hp - was;
    };
    const plain = healed({}, 0.52);
    expect(plain).toBeGreaterThan(0);
    expect(healed({ limbs: 4 }, 0.52)).toBeLessThan(plain * 0.6 + 2);
    expect(Math.abs(healed({ limbs: 4 }, 0.2) - healed({}, 0.2))).toBeLessThan(3); // (and the wound closes a little of itself meanwhile)
  });
  it('once in a land, at the first sign, what he is shortest of is there in brown paper, and in his hand as he is up', () => {
    const { g, sign, step, notices, heard } = world({ midst: 4 });
    const p = g.player;
    p.oil = 0;
    expect(shortestOf(g)).toBe('oil');
    rest(g, sign.id);
    expect(parcelNow(g)).not.toBeNull();
    step(30);
    g.player.kneeling = null; // (the sign's page is closed, and he gets up: ui/signMenu.ts)
    step(60 * 3);
    expect(parcelNow(g)).toBeNull();
    expect(p.oil).toBe(1);
    expect(heard).toContain('paper');
    expect(notices.some((n) => n.text.startsWith('For whoever carries the lantern.'))).toBe(true);
    rest(g, sign.id);
    expect(parcelNow(g)).toBeNull(); // (once)
    expect([...g.overworld!.told].filter((k) => k.startsWith(putByKey('')))).toHaveLength(1);
  });
  it('a dose put by is over the count, for that life', () => {
    const { g, sign, step } = world({ midst: 4 });
    Object.assign(g.player, { oil: 99, rounds: 99 });
    rest(g, sign.id);
    g.player.kneeling = null;
    step(60 * 3);
    expect(g.player.reagent).toBe(g.player.reagentMax + 1);
    const again = createWorldGame({ seed: 4, save: snapshot(g) });
    expect(again.player.reagent).toBe(g.player.reagentMax + 1);
    rest(g, sign.id);
    expect(g.player.reagent).toBe(g.player.reagentMax);
    expect(PUT_BY.rounds).toBe(6);
  });
  it('some of a land’s people wait by a road, before him, once, and never for anybody else', () => {
    const { roads } = regionPlan(REGIONS.find((r) => r.id === 'dunwich')!);
    const starts = roads.flatMap((r) => r.pts.slice(1).map((p, i) => ({ x: r.pts[i]!.x, z: r.pts[i]!.z, yaw: yawOf(p.x - r.pts[i]!.x, p.z - r.pts[i]!.z) })))
      .filter((p) => lonely(p) && lonely(spotBefore(roads, p, p.yaw)?.at ?? { x: 1e9, z: 1e9 }));
    expect(starts.length).toBeGreaterThan(10);
    const waits = (way: Way): number | null => {
      const { g, step, said, heard } = world(way);
      const ow = g.overworld!;
      for (const start of starts.slice(0, 5)) {
        ow.roads = { since: 99999 };
        teleport(g, start);
        g.player.peace = null;
        for (let k = 0; k < 12; k++) {
          step(60, { ...emptyInput(), moveY: 1 } as never);
          const w = waitingNow(g);
          if (!w) continue;
          const me = g.ecs.c.transform.get(g.player.id)!.pos;
          const at = w.them.map((e) => g.ecs.c.transform.get(e)!.pos);
          expect(w.them).toHaveLength(WAITERS.dunwich!.length);
          expect(ow.told.has(waitedKey('dunwich'))).toBe(false);
          const met = Math.min(...at.map((p) => Math.hypot(p.x - me.x, p.z - me.z)));
          teleport(g, { x: at[0]!.x + 20, z: at[0]!.z, yaw: 0 });
          step(2);
          expect(ow.told.has(waitedKey('dunwich'))).toBe(true);
          expect(heard).toContain('cough');
          expect(said).toEqual([]); // (not with them upon him)
          return met;
        }
      }
      return null;
    };
    expect(waits({ midst: 4 })).toBeGreaterThan(WAITS.shows);
    expect(waits({ limbs: 4 })).toBeNull();
  });
});

describe('V: blows, fire, silver; home, the coat, the throat', () => {
  const blow = { damage: 40, poise: 1, damageType: 'physical' } as never;
  const dealt = (way: Way, from: 'me' | 'foe', b: object = {}): number => {
    const { g, me, foe } = scene(way);
    const [a, t]: [Entity, Entity] = from === 'me' ? [me, foe] : [foe, me];
    const h = g.ecs.c.health.get(t)!;
    h.hp = h.max = 4000;
    strike(g, a, t, { ...(blow as object), ...b } as never);
    return 4000 - h.hp;
  };
  it('his blows weigh an eighth more, he takes three twentieths more, and of fire a quarter more again', () => {
    expect(dealt({ limbs: 5 }, 'me') / dealt({}, 'me')).toBeCloseTo(1.125, 1);
    expect(dealt({ limbs: 5 }, 'foe') / dealt({}, 'foe')).toBeCloseTo(1.15, 1);
    expect(dealt({ limbs: 5 }, 'foe', { fire: true }) / dealt({}, 'foe')).toBeCloseTo(1.4375, 1);
    expect(dealt({ midst: 5 }, 'me')).toBe(dealt({}, 'me'));
    expect(dealt({ midst: 5 }, 'foe', { fire: true })).toBe(dealt({}, 'foe'));
  });
  it('silver burns the hand that loads it', () => {
    const burnt = (way: Way): number => {
      const { g, me, foe, step } = scene(way);
      g.ecs.despawn(foe);
      Object.assign(g.player, { silvered: true, ammo: 0, silver: 6 });
      startMove(g.ecs.c.actor.get(me)!, 'reload');
      step(300);
      const h = g.ecs.c.health.get(me)!;
      expect(g.player.ammo).toBeGreaterThan(0);
      return h.max - h.hp;
    };
    expect(burnt({})).toBe(0);
    expect(burnt({ limbs: 5 })).toBeGreaterThan(0);
  });
  it('struck down out of doors he is brought home with every Echo, once between two rests', () => {
    const { g, me, sign, step } = world({ midst: 5 });
    rest(g, sign.id);
    step(200);
    const fall = (): number => {
      const at = worldLayout().signs[1]!;
      teleport(g, { x: at.x + 30, z: at.z + 30, yaw: 0 });
      g.player.peace = null;
      g.player.echoes = 500;
      const h = g.ecs.c.health.get(me)!;
      h.hp = 0;
      g.events.emit('Died', { entity: me, killer: null, at: { ...g.ecs.c.transform.get(me)!.pos } } as never);
      startMove(g.ecs.c.actor.get(me)!, 'death');
      step(60 * 12);
      expect(h.hp).toBeGreaterThan(0);
      return g.player.echoes;
    };
    expect(fall()).toBe(500);
    expect(fall()).toBe(0);
    rest(g, sign.id);
    step(200);
    expect(fall()).toBe(500);
  });
  it('the last dose is on somebody’s shelf until it is wanted, and then it is in his coat; the number is the same', () => {
    const { g, sign, step, heard } = world({ midst: 5 });
    g.player.reagentMax = 4;
    Object.assign(g.player, { oil: 0 });
    rest(g, sign.id);
    expect(g.player.reagent).toBe(3);
    expect(caseHolds(g)).toBe(3);
    step(60 * 8);
    g.player.reagent = 0;
    step(60 * 3);
    expect(g.player.reagent).toBe(1);
    expect(heard).toContain('coat');
    g.player.reagent = 0;
    step(60 * 5);
    expect(g.player.reagent).toBe(0); // (one, until the next rest)
  });
  it('nothing is taken from behind: he clears his throat', () => {
    const { g, me, heard } = scene({ midst: 5 });
    expect([fromBehind(g, me), fromBehind(g, me)]).toEqual([false, false]);
    expect(heard).toEqual(['throat']);
    expect(fromBehind(scene({ limbs: 5 }).g, me)).toBe(true);
  });
});

describe('what is said the first time', () => {
  it('has words in the book for every one of them, and no more than two in ten minutes', () => {
    const { g, me, step, said } = scene({ limbs: 5 });
    g.ecs.despawn([...g.ecs.c.brain.keys()].find((e) => e !== me)!);
    g.ecs.c.health.get(me)!.hp = 20;
    lanternOf(g).hooded = true;
    step(60 * 90);
    expect(said.length).toBeGreaterThan(0);
    expect(said.length).toBeLessThanOrEqual(2);
    expect(new Set(said).size).toBe(said.length);
    expect(FELT.length).toBe(21);
  });
  it('and what is to be remembered is in the save, and an old one has none', () => {
    const { g } = world({ midst: 5 });
    g.overworld!.roads = { coat: true, home: true, height: { x: 3, z: -4 }, since: 61 };
    const save = snapshot(g);
    expect(createWorldGame({ save }).overworld!.roads).toEqual({ coat: true, home: true, height: { x: 3, z: -4 }, since: 61 });
    delete (save as { roads?: unknown }).roads;
    expect(createWorldGame({ save }).overworld!.roads).toBeUndefined();
  });
});
