/**
 * The acts made for one person alone, and when anybody's figure is built (2026-12-28; render/personActs/, render/actorViews.ts): whoever is far
 * off is not built, but for the nearest of all; whoever has an act of their own is at it as soon as they are; their hands meet what they strike;
 * nothing of them jumps from one frame to the next, and nothing of them is ever quite still. The last part of it holds everybody in OWN
 * (render/personActs/index.ts) to the measures of the light table (tools/acts/measure.ts), whoever is added there: docs/PERSON_ACTS.md.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { hash2 } from '../src/core/rng';
import { OWN_ACTS } from '../src/data/ownActs';
import { PEOPLE_VIEW } from '../src/data/peopleTuning';
import { regionOfWaiting, waiting } from '../src/data/placeFolk';
import type { Standing } from '../src/data/placePeople/types';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { buildFigure, type Figure } from '../src/render/figures';
import { OWN, personAct } from '../src/render/personActs';
import { knucklesOf, turnOf } from '../src/render/personActs/limbs';
import { roundOf } from '../src/render/personActs/ed';
import { createWorldGame } from '../src/systems/game';
import { npcLife } from '../src/systems/npcLife';
import { folkSystem, standing, standing } from '../src/systems/placeFolk';
import { personSpot } from '../src/world/personAt';
import { hillSpot } from '../src/world/tallManAt';
import { Measures, type Row } from '../tools/acts/measure';
import type { Stage } from '../tools/acts/stage';
import type { Surface } from '../tools/acts/surface';
import { goTo } from './worldHelpers';

const DT = 1 / SIM.hz;
const JOINTS = ['body', 'torso', 'head', 'armR', 'armL', 'elbowR', 'elbowL', 'handR', 'handL', 'legR', 'legL', 'kneeR', 'kneeL', 'footR', 'footL'] as const;
const turns = (f: Figure): THREE.Quaternion[] => JOINTS.map((j) => f[j].quaternion.clone());

/** The investigator `d` metres behind Ed, the views made, and a way to let time go by. */
function atTheDoor(d = 2.1) {
  const g = createWorldGame();
  const spot = personSpot('ed')!;
  goTo(g, spot.x - Math.sin(spot.yaw) * d, spot.z - Math.cos(spot.yaw) * d, spot.yaw);
  folkSystem(g, 'arkham');
  const e = [...standing(g)].find(([, id]) => id === 'ed')![0];
  const views = createActorViews(new THREE.Scene(), g);
  const figure = (): Figure | undefined => [...views.figures()].find(([id]) => id === e)?.[1];
  let time = 0;
  const live = (seconds: number, each?: (f: Figure, t: number) => void): void => {
    for (let i = 0; i < Math.round(seconds * SIM.hz); i++) {
      g.frame++;
      npcLife(g, DT);
      views.update(1, (time += DT));
      if (each) each(figure()!, time);
    }
  };
  live(0.1);
  return { g, e, views, figure, live };
}

describe('the figures of the people', () => {
  it('are built as one comes near, and let go behind one; the nearest is there from the start', () => {
    const g = createWorldGame();
    const views = createActorViews(new THREE.Scene(), g);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const far = (e: number): number => Math.hypot(g.ecs.c.transform.get(e)!.pos.x - g.ecs.c.transform.get(g.player.id)!.pos.x, g.ecs.c.transform.get(e)!.pos.z - g.ecs.c.transform.get(g.player.id)!.pos.z);
    const built = (): number[] => [...views.figures()].map(([e]) => e).filter((e) => g.ecs.c.npc.has(e));
    const seen = [...g.ecs.c.npc.keys()].filter((e) => g.ecs.c.model.has(e));
    views.update(1, 0.1);
    const nearest = seen.reduce((a, b) => (far(b) < far(a) ? b : a));
    expect(built()).toContain(nearest);
    for (const e of built()) if (e !== nearest) expect(far(e)).toBeLessThan(PEOPLE_VIEW.built);
    expect(built().length).toBeLessThan(seen.length / 2);
    const other = seen.reduce((a, b) => (far(b) > far(a) ? b : a));
    const at = g.ecs.c.transform.get(other)!.pos;
    [me.x, me.z] = [at.x + PEOPLE_VIEW.built + 25, at.z];
    views.update(1, 0.2);
    expect(built().includes(nearest), 'the one left behind').toBe(false);
    me.x = at.x + PEOPLE_VIEW.built - 5;
    views.update(1, 0.3);
    expect(built()).toContain(other);
  }, 90_000);
});

describe('an act made for one person alone', () => {
  it('Ed knocks three and then two, on the wood and not in the air beside it', () => {
    const { views, live } = atTheDoor();
    const hits: { t: number; off: number }[] = [];
    live(60, (f, t) => {
      for (const s of views.struck) hits.push({ t, off: f.root.localToWorld(knucklesOf(f, 'L')).distanceTo(s.at) });
    });
    const groups: number[] = [];
    hits.forEach((h, i) => (i && h.t - hits[i - 1]!.t < 0.8 ? groups[groups.length - 1]!++ : groups.push(1)));
    expect(groups.length).toBeGreaterThanOrEqual(4);
    expect(groups.slice(0, 4)).toEqual([3, 2, 3, 2]);
    for (const h of hits) expect(h.off, `at ${h.t.toFixed(1)} s, metres from the wood`).toBeLessThan(0.07);
  }, 90_000);

  it('is never still, and nothing of it jumps, whether he is at the door, turns, holds up a sheet or goes back', () => {
    const { g, e, figure, live } = atTheDoor();
    let was = turns(figure()!);
    let old = was;
    let frames = 0;
    let [most, where] = [0, ''];
    let least = Infinity;
    const watch = (f: Figure, t: number): void => {
      const now = turns(f);
      now.forEach((q, i) => {
        expect(Number.isFinite(q.x + q.y + q.z + q.w), JOINTS[i]).toBe(true);
        const by = q.angleTo(was[i]!);
        if (by > most) [most, where] = [by, `${JOINTS[i]} at ${t.toFixed(2)} s`];
      });
      was = now;
      if (++frames % 30 === 0) {
        least = Math.min(least, Math.max(...now.map((q, i) => q.angleTo(old[i]!))));
        old = now;
      }
    };
    const t0 = roundOf(0).end;
    live(t0 + 6, watch);
    g.player.listening = e;
    g.events.emit('Said', { speaker: 'npc:ed', text: '' });
    let high = 0;
    const sheet = new THREE.Vector3();
    live(4, (now, t) => {
      watch(now, t);
      high = Math.max(high, now.root.getObjectByName('own-sheet')!.getWorldPosition(sheet).y - now.root.position.y);
    });
    const f = figure()!;
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const feet = f.root.position;
    expect(Math.hypot(sheet.x - me.x, sheet.z - me.z), 'held toward him').toBeLessThan(Math.hypot(feet.x - me.x, feet.z - me.z) - 0.5);
    expect(high, 'a little too high').toBeGreaterThan(1.3);
    g.events.emit('Said', { speaker: 'npc:ed', text: '' });
    live(1.1, watch);
    f.root.getObjectByName('own-sheet')!.getWorldPosition(sheet);
    expect(sheet.y - feet.y, 'down again, to be written on').toBeLessThan(1.15);
    live(3, watch);
    g.player.listening = null;
    live(8, watch);
    expect(most, `radians in one frame: ${where}`).toBeLessThan(0.3);
    expect(least, 'radians in half a second, the most that any part of him moved').toBeGreaterThan(0.01);
  });

  it('keeps his soles on the ground and his palm toward what it is at', () => {
    const { live } = atTheDoor();
    const palm = new THREE.Vector3();
    live(26, (f, t) => {
      f.root.updateMatrixWorld(true);
      for (const foot of [f.footR, f.footL]) {
        const y = foot.getWorldPosition(palm).y - f.root.position.y;
        expect(y, `an ankle's height at ${t.toFixed(2)} s`).toBeGreaterThan(-0.05);
        expect(y, `an ankle's height at ${t.toFixed(2)} s`).toBeLessThan(0.3);
      }
      const r = roundOf(0);
      if (t > r.listen + 1 && t < r.back - 0.3) { // his hand flat on the door as he listens: its palm looks away from him, at the wood
        palm.set(-0.768, 0, 0.64).applyQuaternion(turnOf(f, f.handL));
        expect(palm.z, `the palm at ${t.toFixed(2)} s`).toBeGreaterThan(0.6);
      }
    });
  });

  it('has him sit against the door, and next to still, in his second standing', () => {
    const f = buildFigure('npc:ed');
    const act = personAct('ed', f)!;
    const home = f.root.rotation.y;
    for (let i = 0; i < 120; i++) act.pose({ time: i / 60, dt: DT, k: 1, n: 1, spoken: false, lines: 0, since: 99, me: null, foe: null, home, at: () => new THREE.Vector3(), ground: undefined });
    for (const q of turns(f)) expect(Number.isFinite(q.x + q.y + q.z + q.w)).toBe(true);
    expect(f.body.position.y).toBeLessThan(0.3);
    expect(act.struck ?? []).toHaveLength(0);
  });
});

/** Whoever waits at a place, alone in the world with the investigator, in one of their standings whatever has happened (null: the fifteen at the signs have but one). */
function onTheTable(who: string, n: number) {
  const g = createWorldGame();
  const person = waiting(who);
  const at = person?.at as Standing[] | undefined;
  const kept = at?.slice();
  if (at) {
    at.forEach((s, i) => (at[i] = { ...s, told: i < n ? 'nobody will ever tell this' : undefined, when: undefined }));
  }
  const his = who === 'tall_man' ? hillSpot(g.world)! : null; // (he waits nowhere: systems/tallMan.ts sets him down, and by himself he is to be found on the hill)
  const spot = his ?? personSpot(who, g)!;
  const [s, c] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
  const stand = (d: number): void => goTo(g, spot.x + s * d + 0.3 * c, spot.z + c * d - 0.3 * s, spot.yaw + Math.PI);
  stand(3);
  folkSystem(g, person ? regionOfWaiting(who)! : 'arkham');
  if (his) {
    const e = g.ecs.spawn();
    const pos = { x: his.x, y: g.world.ground(his.x, his.z), z: his.z };
    g.ecs.c.transform.set(e, { pos, prev: { ...pos }, yaw: his.yaw, prevYaw: his.yaw });
    g.ecs.c.model.set(e, `npc:${who}`);
    g.ecs.c.npc.set(e, who);
  }
  const e = [...standing(g), ...g.ecs.c.npc].find(([, id]) => id === who)![0]; // (company that says nothing stands there, and is nobody's to speak with)
  for (const other of [...g.ecs.c.model.keys()]) if (other !== e && other !== g.player.id) g.ecs.c.model.delete(other);
  const views = createActorViews(new THREE.Scene(), g);
  let time = 0;
  const step = (dt = DT, live = true): void => {
    g.frame++;
    if (live) npcLife(g, dt);
    views.update(1, (time += dt));
  };
  stand(14);
  step();
  const figure = [...views.figures()].find(([id]) => id === e)![1];
  const speak = (on: boolean): void => {
    stand(on ? 2.1 : 14);
    g.player.listening = on ? e : null;
    if (on) g.events.emit('Said', { speaker: `npc:${who}`, text: '' });
  };
  return { g, e, spot, figure, step, stand, speak, now: () => time, back: () => kept?.forEach((k, i) => (at![i] = k)) };
}

/** The table's own measures of `seconds` of it, those that need no body of theirs: what is over its limit, but for what `allowed` lets be. */
function over(who: string, n: number, seconds: number, each?: (t: number, table: ReturnType<typeof onTheTable>) => void): string[] {
  const allowed: Record<string, number> = { ...ALLOWED[who], ...ALLOWED[`${who}:${n}`] };
  const table = onTheTable(who, n);
  const { figure, g, step } = table;
  const ground = (x: number, z: number): number => g.world.ground(x, z);
  const measures = new Measures({ figure, at: figure.root.position.clone(), ground } as unknown as Stage, undefined as unknown as Surface, 1.5);
  for (let i = 0; i < seconds * SIM.hz; i++) {
    each?.(table.now(), table);
    step();
    measures.see(table.now(), false);
  }
  table.back();
  /** (Of `unlike itself` more is better, of everything else less.) */
  const spared = (r: Row): boolean => r.what in allowed && (r.limit.startsWith('at least') ? parseFloat(r.value) >= allowed[r.what]! : parseFloat(r.value) <= allowed[r.what]!);
  return measures.table().filter((r) => r.over && !spared(r)).map((r) => `${who} ${n}: ${r.what} ${r.value} (${r.limit}) ${r.where ?? ''}`);
}

/**
 * What one of them (or one in one standing, `who:n`) is allowed past the table's limits, and why; by the name of the measure. Whoever adds to this has looked at the frames of that second first.
 */
const ALLOWED: Record<string, Record<string, number>> = {
  ed: { // a dead man's body, which does not go quite as it is told: it sways past its feet, and is slow to bend an arm
    'weight past what carries it': 6.5, 'a joint of an arm dead': 4.5, 'hand turned on the forearm': 100, 'upper arm behind the back': 72, '...against the step before it': 17.5,
  },
  'alice:0': { 'moves with both hands on one step': 100 }, // they lie on the bag, and the bag stands on her knees: when a rat goes by and her feet are drawn in, it goes with them
  'ed:1': { // against the door, when it is over: the coat fills by an inch, more slowly than one sees, and sinks together again; its arms lie where they fell, in sleeves longer than they are
    'hips, chest or head dead': 4, 'a joint of an arm dead': 20, 'hand turned on the forearm': 104,
  },
  iwanicki: {
    '...against the step before it': 16, // the trowel's knock, when he is in a hurry to be done, for somebody has come
    'a standing foot slides': 2.1, // the toes turn under him as the knee comes down
  },
  lavinia: {
    'hand turned on the forearm': 113, // she smooths what lies in her lap with the back of the arm turned out, as one does over a child
    'moves with both hands on one step': 31, // they hold one thing between them
  },
  'lavinia:2': { 'hips, chest or head dead': 3, 'a joint of an arm dead': 4.2 }, // when the birds are silent she stands and listens, and holds her breath
};
const EVERYBODY = Object.keys(OWN).flatMap((who) => (OWN_ACTS[who] ?? [undefined]).map((_, n) => [who, n] as const));

describe('everybody who has an act of their own', () => {
  it.each(EVERYBODY)('%s, standing %i: three minutes within the limits of the light table', (who, n) => {
    expect(over(who, n, 180)).toEqual([]);
  }, 240_000);

  it.each(Object.keys(OWN))('%s: into the talk and out of it at twenty moments, and no jump', (who) => {
    const n = personSpot(who, createWorldGame())?.n ?? 0; // where one finds them at the beginning
    // Each talk begins at another moment of the act, and lasts from two seconds to nine.
    const begins = Array.from({ length: 20 }, (_, i) => 6 + i * 17 + 5 * hash2(i, 1, 7));
    const ends = begins.map((t, i) => t + 2 + 7 * hash2(i, 2, 7));
    let next = 0;
    let on = false;
    const wrong = over(who, n, 350, (t, table) => {
      if (!on && next < 20 && t >= begins[next]!) table.speak((on = true));
      else if (on && t >= ends[next]!) {
        table.speak((on = false));
        next++;
      }
    });
    expect(next).toBe(20);
    expect(wrong).toEqual([]);
  }, 300_000);

  it.each(EVERYBODY)('%s, standing %i: a stopped clock, a slow one and a minute away', (who, n) => {
    const { figure, step, back } = onTheTable(who, n);
    const sound = (what: string): void => turns(figure).forEach((q, i) => expect(Number.isFinite(q.x + q.y + q.z + q.w), `${JOINTS[i]}, ${what}`).toBe(true));
    const apart = (a: THREE.Quaternion[], b: THREE.Quaternion[]): number => Math.max(...a.map((q, i) => q.angleTo(b[i]!)));
    for (let i = 0; i < 9 * SIM.hz; i++) step();
    const was = turns(figure);
    for (let i = 0; i < 30; i++) step(0);
    sound('time stands still');
    expect(apart(turns(figure), was), 'radians moved while time stood still').toBeLessThan(0.02);
    for (let i = 0; i < 100; i++) (step(0.1), sound('ten pictures a second'));
    step(60, false); // (the game was not in front for a minute)
    sound('after a minute away');
    let last = turns(figure);
    for (let i = 0; i < 5 * SIM.hz; i++) {
      step();
      const now = turns(figure);
      expect(apart(now, last), `radians in one frame, ${(i / SIM.hz).toFixed(2)} s after it`).toBeLessThan(0.3);
      last = now;
    }
    sound('and on');
    back();
  }, 120_000);
});
