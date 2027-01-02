/**
 * A body that cannot walk stays in its place (the author, 2026-12-28: "make sure the bosses feet/grounding never slides even when it turns on
 * the spot"): nothing pushes it about; what of it is part of the floor goes not round with it; what it heaves up out of the earth stays where
 * it came up; a window is walked round on its corners and slides on none of them; a chair is rocked on its feet; what is down a well comes
 * round in it by its hands; and each is struck where it is drawn. Most of these are held against the same body with its motion's `place`
 * taken from it, which is how all of them went before.
 */

import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { motionOf } from '../src/data/motion/bossMotion';
import { WALKED } from '../src/data/motion/placeTuning';
import type { CarriedEnd } from '../src/data/hurt/shape';
import { ENTITIES } from '../src/data/registry';
import { capsulesOf } from '../src/render/models/bodyCapsules';
import { createLife } from '../src/render/models/life/modelLife';
import { createStand, placeOn, solveStand, type Stand } from '../src/render/models/life/stand';
import { inPlace } from '../src/render/models/modelLiving';
import { createModelPlayer, type PlayInput } from '../src/render/models/modelPlayer';
import { startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { attacksOf, morph, resolveCreature, spawnCreature, toCombatant } from '../src/systems/creatures';
import { partsNow, shapeOf } from '../src/systems/hurtParts';
import { movementSystem } from '../src/systems/movement';
import { createStood, createWalk, stepWalk, stoodAs } from '../src/systems/wardrobe';
import { blowOn, living } from './lifeRig';
import { modelOf } from './modelRig';
import { place, scriptedGame } from './helpers';

const TICK = 1 / 60;
const DEG = Math.PI / 180;
const QUICK = 115 * DEG * TICK; // how fast a brain turns one that is about nothing, a tick
type V3 = [x: number, y: number, z: number];

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const across = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2]);

/** Every creature of the roster that cannot walk. */
const ROOTED = ENTITIES.filter((d) => d.model && (d.model.posted || d.stats.speed === 0));

/** One of them put down in front of the investigator, with no mind of its own. */
function putDown(id: string, x = 6, z = 6): { g: Game; player: Entity; e: Entity } {
  const { g, player, dummy, deepOne } = scriptedGame();
  g.ecs.despawn(dummy);
  g.ecs.despawn(deepOne);
  const e = spawnCreature(g, id, { x, z, yaw: 0 })!;
  g.ecs.c.brain.delete(e);
  return { g, player, e };
}

/** Another creature, with no will of its own. */
function another(g: Game): Entity {
  const e = spawnCreature(g, 'deep_one', { x: -20, z: 20, yaw: 0 })!;
  g.ecs.c.brain.delete(e);
  return e;
}

/** `player` walks at it, and on, for `ticks`. */
function walkInto(g: Game, player: Entity, e: Entity, ticks: number): void {
  const to = g.ecs.c.transform.get(e)!;
  const at = { ...to.pos };
  place(g, player, at.x, at.z - 4, 0);
  for (let k = 0; k < ticks; k++) {
    const tr = g.ecs.c.transform.get(player)!;
    tr.pos.z += 4 * TICK; // (straight on, wherever it has gone)
    movementSystem(g, TICK);
  }
}

describe('nothing pushes about what cannot walk', () => {
  it('they are the ones it is meant for', () => {
    expect(ROOTED.map((d) => d.id)).toEqual(expect.arrayContaining(['shunned_house_entity', 'curwen_pit_thing', 'zann_window_thing', 'whisperer', 'ancient_ones']));
  });

  it.each(ROOTED.map((d) => d.id))('%s: neither a man who walks into it nor a wind', (id) => {
    const { g, player, e } = putDown(id);
    const { pos } = g.ecs.c.transform.get(e)!;
    const was = { x: pos.x, z: pos.z };
    walkInto(g, player, e, 180);
    expect([pos.x, pos.z], 'walked into').toEqual([was.x, was.z]);
    expect(g.ecs.c.transform.get(player)!.pos.z, 'who walks into it is stopped by it').toBeLessThan(was.z);
    g.ecs.c.shove.set(e, { x: 0.2, z: 0.1, frames: 10 });
    for (let k = 0; k < 20; k++) movementSystem(g, TICK);
    expect([pos.x, pos.z], 'blown at').toEqual([was.x, was.z]);
    expect(g.ecs.c.shove.has(e), 'and the wind is spent').toBe(false);
  });

  it('one that can walk gives way still to another creature, and so does what has left its chair; and not to the investigator, who is stopped at its skin (2026-12-31: docs/BOSS_SOLID.md)', () => {
    const { g, player, e } = putDown('joseph_curwen');
    const { pos } = g.ecs.c.transform.get(e)!;
    const z = pos.z;
    walkInto(g, player, e, 180);
    expect(pos.z).toBeLessThan(z + 0.02);
    expect(g.ecs.c.transform.get(player)!.pos.z).toBeLessThan(z);
    place(g, player, -20, -20, 0);
    walkInto(g, another(g), e, 180);
    expect(pos.z).toBeGreaterThan(z + 0.3);

    const chair = putDown('whisperer');
    const at = chair.g.ecs.c.transform.get(chair.e)!.pos;
    const who = another(chair.g);
    walkInto(chair.g, who, chair.e, 60);
    expect(at.z).toBe(6);
    morph(chair.g, chair.e, 'whisperer', 'eldritch');
    expect(chair.g.ecs.c.body.get(chair.e)!.placed).toBeUndefined();
    walkInto(chair.g, who, chair.e, 180);
    expect(at.z).toBeGreaterThan(6.3);
  });
});

interface Drawn {
  yaw: number;
  stand: Stand;
  /** Where a rest point that rides `bone` is in the world. */
  at(bone: string, rest?: V3): V3;
}

/** `id` as it is drawn, tick after tick, on one spot of the world: `each` says what is otherwise about a tick. `placed`: false, as it went before. */
function drawn(id: string, ticks: number, each: (k: number) => Partial<PlayInput>, placed = true): { ticks: Drawn[]; told: string[] } {
  const model = modelOf(id);
  const motion = motionOf(id)!;
  const player = createModelPlayer(model, createLife(model, placed ? motion : { ...motion, place: undefined }, model.height, 0.3));
  const out: Drawn[] = [];
  const told: string[] = [];
  let [yaw, time] = [0, 1];
  for (let k = 0; k < ticks; k++) {
    time += TICK;
    const now: PlayInput = {
      time, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, moved: { left: 0, ahead: 0 }, turned: 0, seed: 0.3, stage: 0,
      quarry: { left: 0, up: 1.45, ahead: 2 + 0.7 * model.height }, ...each(k),
    };
    yaw += now.turned;
    const stand = createStand(model.bones.length);
    solveStand(model, player.update(now, (name) => told.push(name)), stand);
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    out.push({
      yaw, stand,
      at(bone, rest) {
        const b = model.bones.findIndex((v) => v.name === bone);
        const p = new Float32Array(3);
        placeOn(model, stand, b, rest ?? model.bones[b].at, p, 0);
        return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s];
      },
    });
  }
  return { ticks: out, told };
}

/** The furthest any of `points` goes over the floor from one tick to the next, and from where it was at first. */
function slid(ticks: readonly Drawn[], points: readonly (readonly [bone: string, rest: V3])[]): { step: number; all: number } {
  let [step, all] = [0, 0];
  for (const [bone, rest] of points) {
    const first = ticks[0].at(bone, rest);
    let was = first;
    for (const t of ticks) {
      const now = t.at(bone, rest);
      step = Math.max(step, across(was, now));
      all = Math.max(all, across(first, now));
      was = now;
    }
  }
  return { step, all };
}

describe('what is part of the place lies as it lay', () => {
  it.each([
    ['shunned_house_entity', ['nitre', 'fungus1']],
    ['ancient_ones', ['stone']],
    ['curwen_pit_thing', ['root']],
  ] as const)('%s comes all the way round, and %j does not', (id, bones) => {
    const model = modelOf(id);
    const points = bones.map((name) => {
      const [x, y, z] = model.bones.find((b) => b.name === name)!.at;
      return [name, [x + 0.7, y, z + 0.2] as V3] as const;
    });
    const turn = (): Partial<PlayInput> => ({ turned: QUICK });
    expect(slid(drawn(id, 200, turn).ticks, points).all).toBeLessThan(0.02);
    expect(slid(drawn(id, 200, turn, false).ticks, points).all, 'as it was').toBeGreaterThan(1);
  });

  it('what comes up through the cellar floor stays where it came up, and what is over it goes round', () => {
    const { heaves } = motionOf('shunned_house_entity')!.place!;
    const { frames } = toCombatant(resolveCreature('shunned_house_entity')!).moves.shunned_elbow!;
    const blow = (k: number): Partial<PlayInput> => ({ kind: 'attack', move: 'shunned_elbow', frame: k, frames, turned: QUICK });
    const out = (t: Drawn): boolean => t.at(heaves!.bone)[1] + heaves!.top > 0.05;
    const over = drawn('shunned_house_entity', frames, blow).ticks.filter(out);
    const before = drawn('shunned_house_entity', frames, blow, false).ticks.filter(out);
    expect(over.length).toBeGreaterThan(30);
    const [x, y, z] = modelOf('shunned_house_entity').bones.find((b) => b.name === heaves!.bone)!.at;
    /** Where it comes out of the floor, down the middle of it: how far that goes from where it was at first. */
    const goes = (ticks: readonly Drawn[]): number => {
      const holes = ticks.map((t): V3 => {
        const [low, high] = [t.at(heaves!.bone, [x, y, z]), t.at(heaves!.bone, [x, y + heaves!.top, z])];
        const u = low[1] / (low[1] - high[1]);
        return [low[0] + (high[0] - low[0]) * u, 0, low[2] + (high[2] - low[2]) * u];
      });
      return Math.max(...holes.map((h) => across(h, holes[0])));
    };
    const clip = goes(drawn('shunned_house_entity', frames, (k) => ({ ...blow(k), turned: 0 })).ticks.filter(out)); // (what its own clip moves it)
    expect(goes(over)).toBeLessThan(clip + 0.05);
    expect(goes(before), 'as it was').toBeGreaterThan(clip + 0.15);
    // and for the simulation, which has no bones, it is out in the same frames
    const [from, to] = heaves!.out.shunned_elbow;
    const drawnOut = drawn('shunned_house_entity', frames, blow).ticks.map((t, k) => (t.at(heaves!.bone)[1] + heaves!.top > 0 ? k : -1)).filter((k) => k >= 0);
    expect(Math.abs(drawnOut[0] - from)).toBeLessThanOrEqual(3);
    expect(Math.abs(drawnOut.at(-1)! + 1 - to)).toBeLessThanOrEqual(3);
  });
});

describe("Zann's window is walked round on its corners", () => {
  const spec = motionOf('zann_window_thing')!.place!.walks!;
  const corners = [1, -1].flatMap((x) => [1, -1].map((z) => [spec.bone, [x * spec.half, 0, z * spec.deep] as V3] as const));

  it.each([40, 80, 115, 172])('at %i degrees a second: what bears it never slides, and it is never far behind', (rate) => {
    const { ticks, told } = drawn('zann_window_thing', 240, () => ({ turned: rate * DEG * TICK }));
    const lags = ticks.slice(60).map((t) => {
      const [a, b] = [t.at(...corners[0]), t.at(...corners[2])]; // its left front corner, and its right
      return Math.abs(wrap(t.yaw - Math.atan2(-(a[2] - b[2]), a[0] - b[0]))) / DEG;
    });
    let [still, worst] = [0, 0];
    for (let k = 1; k < ticks.length; k++) {
      const [was, now] = [corners.map((c) => ticks[k - 1].at(...c)), corners.map((c) => ticks[k].at(...c))];
      const low = now.reduce((best, p, i) => (Math.max(p[1], was[i][1]) < Math.max(now[best][1], was[best][1]) ? i : best), 0);
      worst = Math.max(worst, across(was[low], now[low]));
      expect(now[low][1], 'and it stands on the floor').toBeGreaterThan(-0.004);
      expect(now[low][1]).toBeLessThan(0.004);
      if (now.every((p, i) => across(p, was[i]) < 1e-4)) still++;
    }
    expect(worst, 'the corner it stands on').toBeLessThan(0.004);
    expect(still, 'ticks it stands dead still, for all that it is to come round').toBeGreaterThan(rate < 60 ? 60 : 8);
    lags.sort((a, b) => a - b);
    expect(lags[lags.length >> 1]).toBeLessThan(21);
    expect(lags.at(-1)!).toBeLessThan(42);
    const { knock } = spec;
    expect(told.filter((n) => n === knock).length, 'and each time it is set down is heard').toBeGreaterThan(4);
  });

  it('it went round like a revolving door before', () => {
    const { ticks } = drawn('zann_window_thing', 60, () => ({ turned: QUICK }), false);
    expect(slid(ticks, corners).step).toBeGreaterThan(0.02);
  });

  it('it is true when a blow strikes, however far it was behind and whenever that begins', () => {
    const [walk, stood] = [createWalk(0), createStood()];
    for (let round = 0; round < 40; round++) {
      let yaw = walk.faced;
      const rate = (round % 2 ? -1 : 1) * (40 + ((round * 37) % 80)) * DEG * TICK;
      for (let k = 0; k < 20 + ((round * 13) % 30); k++) stepWalk(walk, spec, 1, (yaw += rate), TICK, Infinity);
      const windup = 28;
      for (let k = 0; k < windup; k++) stepWalk(walk, spec, 1, k < windup - 4 ? (yaw += rate * 1.4) : yaw, TICK, (windup - k - 1) * TICK);
      stoodAs(walk, spec, 1, 0, stood);
      expect(Math.abs(wrap(stood.yaw - yaw)) / DEG, `blow ${round}`).toBeLessThan(1);
      expect(Math.abs(stood.roll), `blow ${round}, set down`).toBeLessThan(0.02);
      expect(Math.hypot(stood.x, stood.z), `blow ${round}, in its place`).toBeLessThan(0.6);
      for (let k = 0; k < 20; k++) stepWalk(walk, spec, 1, yaw, TICK, Infinity);
    }
    for (let k = 0; k < 240; k++) stepWalk(walk, spec, 1, walk.faced, TICK, Infinity);
    stoodAs(walk, spec, 1, 0, stood);
    expect(Math.hypot(stood.x, stood.z), 'left alone it is got back to its place').toBeLessThan(WALKED.aside + 0.01);
  });
});

describe("the Whisperer's chair rocks on its feet", () => {
  const spec = motionOf('whisperer')!.place!.stands!;
  const feet = spec.feet.map(([x, z]) => [spec.bone, [x, 0, z] as V3] as const);
  const table: readonly (readonly [string, V3])[] = [['table', [0.9, 0, 0]], ['table', [0.9, 0.7, 0]]];

  /** Struck on the chair, hard, from `from`. */
  const struck = (from: readonly [number, number], placed: boolean): Drawn[] => {
    const l = living('whisperer');
    const motion = placed ? l.motion : { ...l.motion, place: undefined };
    const player = createModelPlayer(l.model, createLife(l.model, motion, l.model.height, 0.3));
    const out: Drawn[] = [];
    for (let k = 0; k < 90; k++) {
      const stand = createStand(l.model.bones.length);
      const told: PlayInput = { time: 1 + k * TICK, dt: TICK, kind: 'carried', move: null, frame: 0, frames: 1, travelled: 0, moved: { left: 0, ahead: 0 }, turned: 0, seed: 0.3, stage: 0, quarry: { left: 0, up: 1.45, ahead: 3 } };
      solveStand(l.model, player.update(told), stand);
      if (k === 20) player.wound!({ ...blowOn(l, { p: stand.p, q: stand.q, feet: [], place: [0, 0, 0] }, l.model.bones.findIndex((b) => b.name === 'chairBack'), from, true), part: 'chair' });
      out.push({ yaw: 0, stand, at: (bone, rest) => {
        const p = new Float32Array(3);
        const b = l.model.bones.findIndex((v) => v.name === bone);
        placeOn(l.model, stand, b, rest ?? l.model.bones[b].at, p, 0);
        return [p[0], p[1], p[2]];
      } });
    }
    return out;
  };

  it.each([['front', [0, 1]], ['left', [1, 0]], ['back', [0, -1]]] as const)('struck from the %s', (_, from) => {
    const ticks = struck(from, true);
    let [worst, up] = [0, 0];
    for (let k = 1; k < ticks.length; k++) {
      const [was, now] = [feet.map((f) => ticks[k - 1].at(...f)), feet.map((f) => ticks[k].at(...f))];
      const low = now.reduce((best, p, i) => (p[1] + was[i][1] < now[best][1] + was[best][1] ? i : best), 0);
      worst = Math.max(worst, across(was[low], now[low]));
      up = Math.max(up, ...now.map((p) => p[1]));
      expect(Math.min(...now.map((p) => p[1]))).toBeGreaterThan(-0.004);
    }
    expect(worst, 'the foot it stands on').toBeLessThan(0.003);
    expect(up, 'and it does rock').toBeGreaterThan(0.02);
    expect(slid(ticks, table).all, 'the table beside it has no part in that').toBeLessThan(0.002);
  });

  it('it goes over the way the blow drove it, and back past upright', () => {
    /** Where the top of its back is gone to, a tenth of a second after the blow and a third. */
    const gone = (from: readonly [number, number]): V3[] => {
      const ticks = struck(from, true);
      const [was, up, back] = [19, 27, 41].map((k) => ticks[k].at('chairBack', [0, 1.1, -0.35]));
      return [[up[0] - was[0], 0, up[2] - was[2]], [back[0] - was[0], 0, back[2] - was[2]]];
    };
    const [front, behind] = [gone([0, 1]), gone([0, -1])];
    expect(front[0][2], 'struck from the front it goes back').toBeLessThan(-0.02);
    expect(behind[0][2], 'struck from behind it goes forward').toBeGreaterThan(0.02);
    for (const [up, back] of [front, behind]) expect(up[0] * back[0] + up[2] * back[2]).toBeLessThan(0);
  });

  it('its feet went over the boards before', () => {
    expect(slid(struck([0, 1], false), feet).all).toBeGreaterThan(0.012);
  });
});

describe('what is down the well comes round in it by its hands', () => {
  const { grips } = motionOf('curwen_pit_thing')!.place!;
  const wrists = grips!.hands.map((h) => h.limb.at(-1)!);
  const round = (rate: number, placed = true): Drawn[] => drawn('curwen_pit_thing', 300, () => ({ turned: rate * DEG * TICK }), placed).ticks;

  it.each([45, -45, 115, -115, 172, -172])('at %i degrees a second a hand that is down stays where it is, and one is always down', (rate) => {
    const ticks = round(rate);
    const lies = wrists.map((w) => ticks[0].at(w)[1]);
    let [aloft, worst] = [0, 0];
    const steps = wrists.map(() => 0);
    for (let k = 1; k < ticks.length; k++) {
      let up = 0;
      wrists.forEach((w, i) => {
        const [was, now] = [ticks[k - 1].at(w), ticks[k].at(w)];
        const [before, down] = [was[1] < lies[i] + 0.004, now[1] < lies[i] + 0.004];
        if (!down) up++;
        else if (before) worst = Math.max(worst, across(was, now));
        else steps[i]++;
      });
      if (up === wrists.length) aloft++;
    }
    expect(worst, 'metres a hand that bears goes in a tick').toBeLessThan(0.012);
    expect(aloft / ticks.length, 'both off the floor').toBeLessThan(0.03);
    for (const n of steps) expect(n, 'and each goes again and again').toBeGreaterThanOrEqual(Math.floor((Math.abs(rate) * 5) / 75));
  });

  it('they went round with it like the spokes of a wheel before', () => {
    const ticks = round(115, false);
    for (const w of wrists) expect(slid(ticks, [[w, modelOf('curwen_pit_thing').bones.find((b) => b.name === w)!.at as V3]]).step).toBeGreaterThan(0.03);
  });
});

describe('each is struck where it is drawn', () => {
  /** The middle of each capsule of `part`, as the simulation has it and as the model carries it, when `id` has come round by `turn` degrees: how far apart they are at the most. */
  const parted = (id: string, part: string, turn: number, blow?: { move: string; frame: number }): number => {
    const { g, e } = putDown(id);
    const model = modelOf(id);
    const c = g.ecs.c;
    const player = createModelPlayer(model, createLife(model, motionOf(id)!, model.height, 0.3));
    const [tr, body] = [c.transform.get(e)!, c.body.get(e)!];
    const scale = body.height / model.height;
    const stand = createStand(model.bones.length);
    const ticks = 150;
    const begins = blow ? ticks - blow.frame : Infinity;
    const frames = blow ? toCombatant(resolveCreature(id)!).moves[blow.move]!.frames : 1;
    for (let k = 1; k <= ticks; k++) {
      const by = (turn * DEG) / ticks;
      tr.prevYaw = tr.yaw;
      tr.yaw += by;
      if (k === begins) startMove(c.actor.get(e)!, blow!.move);
      if (blow && k >= begins) c.actor.get(e)!.frame = k - begins;
      movementSystem(g, TICK);
      solveStand(model, player.update({
        time: 1 + k * TICK, dt: TICK, kind: k >= begins ? 'attack' : 'carried', move: k >= begins ? blow!.move : null, frame: Math.max(0, k - begins), frames, travelled: 0,
        moved: { left: 0, ahead: 0 }, turned: by, seed: 0.3, stage: 0, quarry: { left: 0, up: 1.45, ahead: 4 }, placed: inPlace(g, e, tr.yaw, 1),
      }), stand);
    }
    const shape = shapeOf(body)!;
    const caps = partsNow(g, e)!.caps;
    const [s, co] = [Math.sin(tr.yaw), Math.cos(tr.yaw)];
    const which = shape.parts.indexOf(part);
    const own = capsulesOf(model); // (those its maker gave it, and since 2027-01-02 those the bake filled in where its skin had none)
    const at = new Float32Array(3);
    /** Where an end is carried, across the ground: by each of its bones by its share. */
    const carried = ([bones]: CarriedEnd): [x: number, z: number] => bones.reduce<[number, number]>(([x, z], [bone, share, ...rest]) => {
      placeOn(model, stand, bone, rest, at, 0);
      return [x + at[0] * share, z + at[2] * share];
    }, [0, 0]);
    let k = 0;
    let most = 0;
    shape.part.forEach((p, i) => {
      if (p !== which) return;
      k++;
      const [near, far] = [carried(own.near[i]), carried(own.far[i])];
      const [x, z] = [(near[0] + far[0]) / 2, (near[1] + far[1]) / 2];
      const world = [tr.pos.x + (x * co + z * s) * scale, tr.pos.z + (z * co - x * s) * scale];
      const o = i * 7;
      most = Math.max(most, Math.hypot((caps[o] + caps[o + 3]) / 2 - world[0], (caps[o + 2] + caps[o + 5]) / 2 - world[1]));
    });
    expect(k, 'all the capsules the model has of it').toBeGreaterThanOrEqual(model.parts[which].capsules.length);
    return most;
  };

  it.each([
    ['shunned_house_entity', 'nitre', 130],
    ['shunned_house_entity', 'fungi', 130],
    ['ancient_ones', 'stone', 130],
    ['zann_window_thing', 'frame', 20],
    ['zann_window_thing', 'frame', 130],
  ])("%s's %s, come round by %i degrees", (id, part, turn) => {
    expect(parted(id, part, turn)).toBeLessThan(0.12);
  });

  it("and what the Shunned House heaves up, where it came up", () => {
    expect(attacksOf(resolveCreature('shunned_house_entity')!)).toContain('shunned_elbow');
    expect(parted('shunned_house_entity', 'elbow', 200, { move: 'shunned_elbow', frame: 40 })).toBeLessThan(0.3);
  });
});
