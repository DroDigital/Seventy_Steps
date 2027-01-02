/** The slain fall as bodies (docs/IMPACT.md §1): every ordinary foe, struck down by the heaviest blow the investigator has, comes down without being thrown, comes to rest, and never goes through the floor or into nonsense. */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { deathOf } from '../src/data/bossDeaths';
import { DOLL } from '../src/data/dollTuning';
import { goreOf } from '../src/data/gore';
import { PUSH } from '../src/data/impact';
import { ENTITIES } from '../src/data/registry';
import type { EntityDef } from '../src/data/schema';
import { createGoreBody } from '../src/render/models/goreBody';
import { createModelFallen, type Slain } from '../src/render/models/modelFallen';
import type { ModelGore } from '../src/render/models/modelGore';
import type { Blood } from '../src/render/blood';
import { boneMatrices, createChains, createPose, createScratch, rowLength } from '../src/render/models/modelPose';
import { createDoll } from '../src/render/physics/doll';
import { dollPlan } from '../src/render/physics/dollPlan';
import { createFallen } from '../src/render/physics/fallen';
import type { PhysicsHost } from '../src/render/physics/host';
import { cutsOf } from './cutBench';
import { fell, field, pace, type Fall } from './dollBench';
import { modelOf } from './modelRig';

const falls = (d: EntityDef): boolean => !!d.model && !d.model.keeps && !deathOf(d.id) && !['none', 'split'].includes(goreOf(d.id)[0]);
const foes = ENTITIES.filter(falls).map((d) => d.id);

describe('the slain', () => {
  it('are most of the ordinary foes', () => expect(foes.length).toBeGreaterThan(25));

  /** How fast the quickest part of one so tall may go, m/s: a head at the end of a falling body goes a little faster than one let fall. */
  const most = (height: number): number => DOLL.fast[0] + DOLL.fast[1] * Math.sqrt(2 * 9.81 * height);

  /** The fall of `id` by chance `seed`, struck in the trunk by the heaviest blow: how fast its quickest part went, how far its middle rose and went aside, and when it lay. */
  function fall(id: string, seed: number, seconds: number, rate = 60) {
    const r = fell(id, 'idle', 0, undefined, undefined, createRng(seed));
    if (!r) return null;
    const { doll, height } = r;
    const from = doll.middle();
    doll.strike(doll.plan.bodies[doll.plan.trunk].bone, from, [0.94, 0.34, 0], PUSH.axe[1]);
    let [rise, fastest, still] = [0, 0, 0];
    const speed = pace(doll.bodies, rate);
    r.step(seconds, (t) => {
      const m = doll.middle();
      expect(m.every(Number.isFinite)).toBe(true);
      rise = Math.max(rise, m[1] - from[1]);
      fastest = Math.max(fastest, speed());
      if (!still && doll.still) still = t;
    }, rate);
    const to = doll.middle();
    r.f.world.free();
    return { height, rise, fastest, still, aside: Math.hypot(to[0] - from[0], to[2] - from[2]), low: to[1] };
  }

  function notThrown(id: string, seed: number, rate = 60): void {
    const r = fall(id, seed, 7, rate);
    if (!r) return expect(dollPlan(modelOf(ENTITIES.find((e) => e.id === id)!.model!.asset))).toBeNull();
    const its = `${id}, seed ${seed}, ${rate} pictures a second`;
    expect(r.rise, its).toBeLessThan(0.1 + 0.05 * r.height);
    expect(r.aside, its).toBeLessThan(1.2 + r.height * 0.7); // (as far as it is tall, and a stagger)
    expect(r.fastest, its).toBeLessThan(most(r.height));
    expect(r.low, its).toBeGreaterThan(0);
    expect(r.still, its).toBeGreaterThan(0);
  }

  it.each(foes)('%s falls, and is not thrown', (id) => {
    for (let seed = 1; seed <= 4; seed++) notThrown(id, seed);
    notThrown(id, 5, 30);
  }, 60000);

  // Found on 2027-01-01 among some 24,000 (docs/IMPACT.md, "A step is never cut in two"): each of these broke the test above, a foot or a claw thrown, or the whole of it driven aside.
  // The last two at 30 only once a step was cut no more, while a limb was still stopped alone where it met something, and its joints torn.
  it.each([
    ['winged_hybrid', 148, 60], ['winged_hybrid', 279, 60], ['winged_hybrid', 510, 60], ['yithian', 63, 60], ['elder_thing', 93, 60], ['elder_thing', 141, 60],
    ['elder_thing', 75, 30], ['winged_hybrid', 128, 30], ['winged_hybrid', 279, 30],
  ] as const)('%s is not thrown by the fall that once threw it (seed %i, at %i pictures a second)', (id, seed, rate) => notThrown(id, seed, rate), 60000);

  it.each([60, 30])('none of 250 winged hybrids has a foot flung from under it, at %i pictures a second', (rate) => { // (on another machine a seed may be another fall, but not 250 of them: one in fifty was over the limit at 60, and one in twenty over four fifths of it at 30)
    let [worst, near] = [0, 0];
    for (let seed = 0; seed < 250; seed++) {
      const r = fall('winged_hybrid', seed, 0.8, rate)!; // (its hips are on its feet after four tenths of a second)
      worst = Math.max(worst, r.fastest / most(r.height));
      if (r.fastest > 0.8 * most(r.height)) near++;
    }
    expect(worst).toBeLessThan(1);
    expect(near).toBeLessThan(5);
  }, 60000);

  it.each([[71, 60], [111, 30], [167, 30]])('a night gaunt that comes down with one arm on a penguin is not whipped round by it (seed %i, at %i pictures a second)', (seed, rate) => { // (its claws went 10 to 14 m/s)
    const rng = createRng(seed);
    const one = fell('albino_penguin', 'idle', 0, undefined, undefined, rng)!;
    one.step(5, undefined, rate);
    const two = fell('night_gaunt', 'idle', 0, undefined, one, rng)!;
    two.doll.strike(two.doll.plan.bodies[two.doll.plan.trunk].bone, two.doll.middle(), [0.94, 0.34, 0], PUSH.axe[1]);
    const speed = pace(two.doll.bodies, rate);
    let fastest = 0;
    two.step(2, () => void (fastest = Math.max(fastest, speed())), rate);
    expect(fastest).toBeLessThan(0.85 * most(two.height));
  }, 60000);

  it('comes to rest on a slope and against a wall', () => {
    const slope = fell('ghoul', 'idle', 0, field((x) => x * 0.25))!;
    slope.step(8);
    expect(slope.doll.still).toBe(true);
    const walled = fell('ghoul', 'idle', 0, field(() => 0, [{ kind: 'box', min: { x: 0.9, y: 0, z: -4 }, max: { x: 1.4, y: 3, z: 4 } }]))!;
    walled.doll.strike(walled.doll.plan.bodies[walled.doll.plan.trunk].bone, walled.doll.middle(), [1, 0, 0], 45);
    walled.step(6);
    expect(walled.doll.middle()[0]).toBeLessThan(0.9);
  }, 60000);

  it.each([['ghoul', 'ghoul'], ['deep_one', 'ghoul'], ['cthulhu_cultist', 'deep_one']])('a foe slain where a %s already lies falls onto it, and neither is flung (%s)', (first, second) => {
    const one = fell(first)!;
    const trunk = (d: typeof one.doll): number => d.plan.bodies[d.plan.trunk].bone;
    one.doll.strike(trunk(one.doll), one.doll.middle(), [0.2, 0, 0.1], 5);
    one.step(5);
    const two = fell(second, 'idle', 0, undefined, one)!; // (standing in it, as a foe does who has walked over the dead)
    two.doll.strike(trunk(two.doll), two.doll.middle(), [1, 0, 0], 20);
    const top = Math.max(...two.doll.bodies.map((b) => b.worldCom().y));
    let [high, quick] = [0, 0];
    const both = [...one.doll.bodies, ...two.doll.bodies];
    const speed = pace(both);
    two.step(5, () => {
      for (const b of both) high = Math.max(high, b.worldCom().y);
      quick = Math.max(quick, speed());
    });
    expect(high).toBeLessThan(top + 0.15);
    expect(quick).toBeLessThan(10);
  }, 60000);

  it('lie still under a crowd of foes, who step over them; the investigator moves those he walks into, never the whole heap', () => { // (2026-12-30: one man\'s steps kept fourteen awake, and the game at half its pictures)
    const g = field();
    const c = g.ecs.c as unknown as { actor: Map<number, unknown>; transform: Map<number, { pos: object; prev: object }>; body: Map<number, unknown>; dead: Set<number> };
    Object.assign(c, { actor: new Map(), transform: new Map(), body: new Map(), dead: new Set() });
    (g as unknown as { player: { id: number } }).player = { id: 0 };
    const heap: Fall[] = [];
    for (let i = 0; i < 10; i++) {
      const r = fell(['ghoul', 'cthulhu_cultist'][i % 2], 'idle', 0, g, heap[0], createRng(i))!;
      const [x, z] = [Math.cos(i * 2.4) * 0.5 * Math.sqrt(i), Math.sin(i * 2.4) * 0.5 * Math.sqrt(i)];
      for (const b of r.doll.bodies) { const p = b.translation(); b.setTranslation({ x: p.x + x, y: p.y, z: p.z + z }, true); }
      heap.push(r);
      heap[0].step(0.5);
    }
    heap[0].step(8);
    const awake = (): number => heap.filter((r) => !r.doll.still).length;
    expect(awake(), 'the heap has come to rest').toBe(0);
    const walk = (ids: readonly number[], seconds: number): number => { // how many of them move, in the mean
      for (const id of ids) {
        c.actor.set(id, { move: null });
        c.body.set(id, { radius: 0.35 });
        c.transform.set(id, { pos: { x: 9, y: 0, z: 9 }, prev: { x: 9, y: 0, z: 9 } });
      }
      let [sum, n] = [0, 0];
      heap[0].step(seconds, (t) => {
        for (const id of ids) {
          const w = c.transform.get(id)!;
          w.prev = w.pos;
          const [a, r] = [t * 0.8 + id * 0.7, 1.4 + 1.1 * Math.sin(t * 0.6 + id * 1.7)];
          w.pos = { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r };
        }
        sum += awake();
        n++;
      });
      return sum / n;
    };
    expect(walk([1, 2, 3, 4, 5, 6], 3), 'foes step over them').toBe(0);
    const his = walk([0], 5);
    expect(his, 'he shoulders them aside').toBeGreaterThan(0.3);
    expect(his, 'not the whole heap').toBeLessThan(6.5);
  }, 60000);

  it('a limb that lay over one that is taken away comes down: none is left in the air', () => { // (2026-12-30: six of these sixteen kept an arm or a leg up to 35 cm over the floor)
    let eased = 0;
    for (let k = 0; k < 16; k++) {
      const rng = createRng(k * 7919 + 1);
      const [first, second] = [['ghoul', 'cthulhu_cultist'], ['cthulhu_cultist', 'deep_one'], ['deep_one', 'ghoul']][k % 3];
      const one = fell(first, 'idle', 0, undefined, undefined, rng)!;
      one.step(6);
      const [lower] = one.f.things;
      const two = fell(second, 'idle', 0, undefined, one, rng)!;
      for (const b of two.doll.bodies) {
        const p = b.translation();
        b.setTranslation({ x: p.x + Math.cos(k * 2.4) * 0.9, y: p.y, z: p.z + Math.sin(k * 2.4) * 0.9 }, true); // (beside it, so that it falls half over it)
      }
      two.step(8);
      const upper = [...one.f.things].find((t) => t !== lower)!;
      const heights = (): number[] => two.doll.bodies.map((b) => b.worldCom().y);
      const lay = heights();
      one.f.remove(lower);
      two.step(6);
      const after = heights();
      if (lay.some((y, i) => y - after[i] > 0.06)) eased++;
      expect(two.doll.still, `the ${k}th lies again`).toBe(true);
      one.f.rouse(upper); // (what hung in the air falls now, and at once. One propped on its own arm gives way too when it is woken, slowly, by up to 33 cm in four seconds: but so does one that never lay on another)
      two.step(0.15);
      const last = heights();
      expect(Math.max(...after.map((y, i) => y - last[i])), `the ${k}th: a ${second} that lay over a ${first}`).toBeLessThan(0.04); // (of 1200: over 3 cm in 46; of 300 in 98 while they were left hanging)
    }
    expect(eased, 'some did lie over it').toBeGreaterThan(5);
  }, 60000);

  it('one that is called back while it still falls stands up whole: a rest gives it its limbs again', () => {
    const model = modelOf('ghoul');
    let clear = (): void => undefined;
    const renewed: number[] = [];
    const g = field();
    Object.assign(g, { events: { on: () => undefined } });
    const host = { fallen: createFallen(g), kit: { createDoll }, onClear: (f: () => void) => void (clear = f) } as unknown as PhysicsHost;
    const lying = createModelFallen(g, host, undefined, { renew: (id: number) => void renewed.push(id) } as unknown as ModelGore);
    const s = createScratch(model.bones.length);
    boneMatrices(model, createPose(model.bones.length), { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, new Float32Array(model.bones.length * 12), 0);
    const slain = { id: 7, key: 'ghoul', model, skin: 'ghoul', place: { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, chains: createChains(model, 0), gore: createGoreBody(model, 'red'), s };
    expect(lying.take(slain as unknown as Slain, 0)).toBeDefined();
    clear();
    expect(lying.of(7)).toBeUndefined();
    expect(renewed).toEqual([7]);
  });

  /** One of them just slain at `time`, wounded long before, and what the ground takes of its blood. */
  const slainAt = (id: string, time: number) => {
    const model = modelOf(id);
    const pools: number[] = [];
    const g = field();
    Object.assign(g, { events: { on: () => undefined } });
    const fallen = createFallen(g);
    const renewed: number[] = [];
    const host = { fallen, kit: { createDoll }, onClear: () => undefined } as unknown as PhysicsHost;
    const blood = { pool: (_x: number, _z: number, _kind: string, _size: number, at: number) => void pools.push(at), smear: () => undefined } as unknown as Blood;
    const lying = createModelFallen(g, host, blood, { renew: (n: number) => void renewed.push(n), run: () => undefined } as unknown as ModelGore);
    const s = createScratch(model.bones.length);
    boneMatrices(model, createPose(model.bones.length), { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, s, new Float32Array(model.bones.length * 12), 0);
    const gore = createGoreBody(model, 'red');
    gore.born.fill(1);
    const slain = { id: 7, key: id, model, skin: id, place: { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, chains: createChains(model, 0), gore, s } as unknown as Slain;
    g.ecs.c.actor.set(7, { hitstop: 9, move: 'death' } as never);
    const body = lying.take(slain, time)!;
    const piece = createGoreBody(model, 'red');
    piece.born.set(gore.born);
    const draw = (at: number): number => lying.draw(at, 1 / 60, () => ({ rows: new Float32Array(rowLength(model)), o: 0 }));
    return { model, pools, fallen, lying, body, piece, draw, renewed };
  };

  it("a limb bleeds into the ground where it comes to rest, not where it was cut, however long ago its body was first wounded", () => { // (2026-12-30: it was as old as that wound, and its pool was laid in the air)
    const h = slainAt('ghoul', 5);
    const cut = cutsOf(h.model).at(-1)!;
    expect(h.body.cut(cut, h.piece, { x: 0, y: 1.4, z: 0 }, { x: 1, y: 0, z: 0 }, 5)).toBe(true);
    expect(h.fallen.things.size).toBe(2);
    h.lying.hold(7, new Float32Array(rowLength(h.model)));
    for (const at of [5, 5 + 1 / 60, 5 + 2 / 60]) h.draw(at);
    expect(h.pools).toEqual([]);
  });

  it('what is cut from a star-spawn is no body to the physics: it creeps back', () => { // (2026-12-22's own word, which the physics had taken from it)
    const h = slainAt('star_spawn', 5);
    const cut = cutsOf(h.model).at(-1)!;
    expect(h.body.cut(cut, h.piece, { x: 0, y: 1.4, z: 0 }, { x: 1, y: 0, z: 0 }, 5)).toBe(false);
    expect(h.fallen.things.size).toBe(1);
    h.body.struck({ kind: 'cut', points: [], dx: 1, dy: 0, dz: 0, ax: -1, az: 0, heavy: true, cuts: true, kill: true, weight: 1, arm: 'fire_axe' } as never, cut.length.bone, 'arm', 0, 1.4, 0); // (the blow is still the rest of it's)
    for (let t = 5; t < 6; t += 1 / 60) h.fallen.update(t);
    expect(Number.isFinite(h.body.middle.y)).toBe(true);
  });

  it('hangs with the blow that kills it, and falls when that goes on', () => {
    const h = slainAt('ghoul', 5);
    const [thing] = [...h.fallen.things];
    const low = (): number => thing!.bodies.reduce((n, b) => n + b.worldCom().y, 0);
    h.fallen.update(5);
    h.fallen.hang(9 / 60);
    const from = low();
    for (let k = 1; k <= 8; k++) h.fallen.update(5 + k / 60);
    expect(low()).toBe(from);
    for (let k = 9; k <= 40; k++) h.fallen.update(5 + k / 60);
    expect(low()).toBeLessThan(from - 0.05);
  });

  it('one whose time is up, and which may be called back, is whole again', () => {
    const h = slainAt('ghoul', 5);
    h.lying.hold(7, new Float32Array(rowLength(h.model)));
    for (const at of [5, 5.1, 5.1 + DOLL.lie.seconds, 5.2 + DOLL.lie.seconds + DOLL.lie.going]) h.draw(at);
    expect(h.lying.of(7)).toBeUndefined();
    expect(h.renewed).toEqual([7]);
  });

  it('comes loose again when it is struck where it lies, and the limb struck gives', () => {
    const r = fell('cthulhu_cultist')!;
    const { bodies, trunk } = r.doll.plan;
    r.doll.strike(bodies[trunk].bone, r.doll.middle(), [1, 0, 0], 20);
    r.step(6);
    expect(r.doll.still).toBe(true);
    const i = bodies.findIndex((b) => !b.leg && !bodies.some((o) => o.parent === bodies.indexOf(b)) && b.parent !== trunk && b.parent >= 0); // the end of an arm, or the head
    const at = (): [number, number, number] => { const p = r.doll.bodies[i].worldCom(); return [p.x, p.y, p.z]; };
    const before = at();
    r.doll.strike(bodies[i].bone, before, [1, 0, 0], 30);
    expect(r.doll.still).toBe(false);
    let far = 0;
    r.step(4, () => { const p = at(); far = Math.max(far, Math.hypot(p[0] - before[0], p[2] - before[2])); });
    expect(far).toBeGreaterThan(0.03);
    expect(far).toBeLessThan(1);
    expect(r.doll.still).toBe(true);
  }, 60000);
});
