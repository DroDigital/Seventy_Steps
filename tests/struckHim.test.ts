/** The investigator struck (docs/IMPACT.md §4): where a blow meets him, what his body does about it, and that nothing of the fight is changed by it. */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { useDevice } from '../src/core/device';
import type { InputFrame } from '../src/core/input';
import { emptyInput } from '../src/core/input';
import { createRumbler } from '../src/core/rumble';
import { PLAYER_JOINTS } from '../src/data/player/playerIndex';
import { opensHim } from '../src/data/struckEdges';
import { STRUCK_WOUNDS } from '../src/data/struckWounds';
import { SIM } from '../src/data/tuning';
import { armedMoves, type WeaponId } from '../src/data/weapons';
import { createActorViews } from '../src/render/actorViews';
import { GORE_SETTING } from '../src/render/blood';
import { FEEL } from '../src/render/feel';
import { loadFigureModels } from '../src/render/figureModels';
import type { Figure } from '../src/render/figures';
import { computeFx, EFFECTS, type FxState } from '../src/render/fx';
import { jointOf } from '../src/render/playerFrame';
import { BALL } from '../src/render/playerRig';
import { createRumbleFx } from '../src/render/rumbleFx';
import { layStruckHim, struckHimReader, STRUCK_HIM, STRUCK_MATE, type Zone } from '../src/render/struckHim';
import { bodyDrawn, heldOff, meet, newBodyNow, newMet } from '../src/render/struckPlace';
import { createStruckReader } from '../src/render/struckRead';
import { createStruckView } from '../src/render/struckView';
import { createStruckWounds, type StruckWounds } from '../src/render/struckWounds';
import { startMove } from '../src/systems/actions';
import { strike, type Blow } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { stepGame } from '../src/systems/game';
import { place, scriptedGame } from './helpers';

const BLOW: Blow = { damage: 20, poise: 0, guard: 10, hitstop: 3, parryable: true, interrupts: false };
type P3 = readonly [number, number, number];

interface Stage {
  g: Game;
  me: Entity;
  foe: Entity;
  f: () => Figure;
  /** A step of the game and a picture of it. */
  step(input?: InputFrame, frames?: number): void;
  time: () => number;
}

function stage(weapon: WeaponId = 'cane', draw = true): Stage {
  const { g, player: me, deepOne: foe } = scriptedGame();
  for (const id of [...g.ecs.c.model.keys()]) if (id !== me) g.ecs.c.model.delete(id);
  place(g, me, 0, 0, 0);
  place(g, foe, 0, 40, Math.PI);
  g.player.weapon = weapon;
  g.ecs.c.actor.get(me)!.moves = armedMoves(weapon);
  const views = draw ? createActorViews(new THREE.Scene(), g) : undefined;
  const time = (): number => g.frame / SIM.hz;
  return {
    g, me, foe, time,
    f: () => new Map(views!.figures()).get(me)!,
    step(input = emptyInput(), frames = 1) {
      for (let i = 0; i < frames; i++) {
        stepGame(g, input);
        views?.update(1, time());
      }
    },
  };
}

/** Where a zone is on him as he stands, his own metres (his right is −x), and blows that come there. */
const ZONES: Readonly<Record<Zone, { at: P3; dir: P3 }>> = {
  head: { at: [0.02, 1.68, 0.12], dir: [0, 0, -1] },
  chest: { at: [0.06, 1.36, 0.14], dir: [0, 0, -1] },
  belly: { at: [0, 1.06, 0.14], dir: [0, 0, -1] },
  back: { at: [0.03, 1.33, -0.14], dir: [0, 0, 1] },
  armR: { at: [-0.26, 1.25, 0], dir: [1, 0, 0] },
  armL: { at: [0.26, 1.25, 0], dir: [-1, 0, 0] },
  legR: { at: [-0.18, 0.5, 0], dir: [1, 0, 0] },
  legL: { at: [0.18, 0.5, 0], dir: [-1, 0, 0] },
};
const ALL = Object.keys(ZONES) as Zone[];

function lay(s: Stage, zone: Zone, weight: number, dir: P3 = ZONES[zone].dir, guarded = false): void {
  const { pos, yaw } = s.g.ecs.c.transform.get(s.me)!;
  const world = ([x, y, z]: P3): { x: number; y: number; z: number } => ({ x: x * Math.cos(yaw) + z * Math.sin(yaw), y, z: -x * Math.sin(yaw) + z * Math.cos(yaw) });
  const at = world(ZONES[zone].at);
  layStruckHim({ time: s.time(), zone, at: { x: at.x + pos.x, y: at.y + pos.y, z: at.z + pos.z }, dir: world(dir), weight, edged: true, guarded });
}

/** A step of the one who is not struck, beside the one who is: the feed is one, and is kept from him. */
function unstruck(twin: Stage, input?: InputFrame, frames = 1): void {
  const kept = STRUCK_HIM.last.splice(0);
  twin.step(input, frames);
  STRUCK_HIM.last.push(...kept);
}

/** All of him but his lantern, which hangs free and swings till it has stopped of itself. */
const joints = (f: Figure): number[] => PLAYER_JOINTS.filter((n) => n !== 'lantern').flatMap((n) => {
  const j = jointOf(f, n)!;
  return [...j.position.toArray(), ...j.quaternion.toArray()];
});
const place3 = (o: THREE.Object3D, p: P3 = [0, 0, 0]): THREE.Vector3 => {
  o.updateWorldMatrix(true, false);
  return o.localToWorld(new THREE.Vector3(...p));
};
const balls = (f: Figure): THREE.Vector3[] => [f.footR, f.footL].map((o) => place3(o, BALL.toArray() as unknown as P3));
/** How far a joint of his leans forward and to his right in the world, radians. */
const lean = (o: THREE.Object3D): { ahead: number; right: number } => {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
  return { ahead: Math.atan2(up.z, up.y), right: Math.atan2(-up.x, up.y) };
};

beforeEach(() => {
  STRUCK_HIM.last.length = STRUCK_MATE.last.length = 0;
});

describe('where a blow meets him', () => {
  const s = stage();
  s.step(undefined, 40);
  const body = bodyDrawn(s.f(), newBodyNow());
  const from = (at: P3, dir: P3): Zone => meet(body, { at: { x: at[0], y: at[1], z: at[2] }, dir: { x: dir[0], y: dir[1], z: dir[2] }, girth: 0.05 }, newMet()).zone;

  it('from before him, by its height', () => {
    expect(from([0, 1.68, 0.3], [0, 0, -1])).toBe('head');
    expect(from([0, 1.36, 0.3], [0, 0, -1])).toBe('chest');
    expect(from([0, 1.05, 0.3], [0, 0, -1])).toBe('belly');
    expect(from([0.12, 0.45, 0.4], [0, 0, -1])).toBe('legL');
    expect(from([-0.12, 0.45, 0.4], [0, 0, -1])).toBe('legR');
  });

  it('from behind him: his back, but for his head and his legs', () => {
    expect(from([0, 1.36, -0.3], [0, 0, 1])).toBe('back');
    expect(from([0, 1.1, -0.3], [0, 0, 1])).toBe('back');
    expect(from([0, 1.68, -0.3], [0, 0, 1])).toBe('head');
    expect(from([0.12, 0.45, -0.3], [0, 0, 1])).toBe('legL');
  });

  it('from either side: the arm or the leg that is there, and his head over them', () => {
    expect(from([-0.7, 1.25, 0], [1, 0, 0])).toBe('armR'); // (his right is −x)
    expect(from([0.7, 1.25, 0], [-1, 0, 0])).toBe('armL');
    expect(from([-0.7, 0.4, 0], [1, 0, 0])).toBe('legR');
    expect(from([0.7, 0.4, 0], [-1, 0, 0])).toBe('legL');
    expect(from([0.7, 1.68, 0], [-1, 0, 0])).toBe('head');
  });

  it('from either side it is the near arm, though the far one be held out before him and the claw nearer to that', () => {
    for (const side of [1, -1]) for (const ahead of [0.1, 0.2, 0.3]) for (const high of [0.95, 1.05, 1.15]) {
      const near = side > 0 ? 'armL' : 'armR';
      const far = side > 0 ? 'armR' : 'armL';
      expect(from([0.1 * side, high, ahead], [-side, 0, 0]), `${near}, ${ahead} m before him, ${high} up`).not.toBe(far);
      expect(from([0.1 * side, 0.3, ahead], [-side, 0, 0])).not.toBe(side > 0 ? 'legR' : 'legL');
    }
  });

  it('from above him his head, from the ground a leg', () => {
    expect(from([0, 2.4, 0], [0, -1, 0])).toBe('head');
    expect(from([0.11, 0.1, 0], [0, 1, 0.2])).toBe('legL');
  });

  it('is on his skin, on the side it came from, wherever it came from', () => {
    for (let i = 0; i < 24; i++) {
      for (const y of [0.3, 0.8, 1.05, 1.3, 1.65]) {
        const a = (i / 24) * 2 * Math.PI;
        const met = meet(body, { at: { x: Math.sin(a) * 0.8, y, z: Math.cos(a) * 0.8 }, dir: { x: -Math.sin(a), y: 0, z: -Math.cos(a) }, girth: 0.05 }, newMet());
        const out = Math.hypot(met.at.x, met.at.z);
        expect(out, `${i} ${y}`).toBeLessThan(0.5);
        expect(met.at.y).toBeGreaterThan(0);
        expect(met.at.y).toBeLessThan(1.9);
        const part = body.parts.map((p) => new THREE.Line3(p.a, p.b).closestPointToPoint(met.at, true, new THREE.Vector3()).distanceTo(met.at) - p.r);
        expect(Math.min(...part)).toBeLessThan(0.001);
        expect(Math.min(...part)).toBeGreaterThan(-0.09);
      }
    }
  });

  it('on his guard: the arm that held it', () => {
    const met = heldOff(body, { at: { x: 0, y: 1.3, z: 0.4 }, dir: { x: 0, y: 0, z: -1 }, girth: 0.05 }, newMet());
    expect(['armR', 'armL']).toContain(met.zone);
  });
});

describe('a blow that lands on him', () => {
  const from = (bearing: number, blow: Partial<Blow> = {}, act?: (s: Stage) => void) => {
    const s = stage();
    s.step(undefined, 40);
    place(s.g, s.foe, Math.sin(bearing) * 1.3, Math.cos(bearing) * 1.3, bearing + Math.PI);
    act?.(s);
    const was = STRUCK_HIM.serial;
    const outcome = strike(s.g, s.foe, s.me, { ...BLOW, ...blow });
    s.step();
    return { s, outcome, laid: STRUCK_HIM.last.filter((b) => b.n > was) };
  };

  it('is written once, with its place on him, its way and its weight', () => {
    const { outcome, laid, s } = from(0);
    expect(outcome).toBe('hit');
    expect(laid).toHaveLength(1);
    const [b] = laid;
    expect(['chest', 'belly', 'armR', 'armL']).toContain(b.zone);
    expect(b.dir.z).toBeLessThan(-0.9);
    expect(b.at.z).toBeGreaterThan(0);
    expect(Math.hypot(b.dir.x, b.dir.y, b.dir.z)).toBeCloseTo(1, 6);
    expect(b.weight).toBeGreaterThan(0.2);
    expect(b.weight).toBeLessThanOrEqual(1);
    s.step(undefined, 30);
    expect(STRUCK_HIM.last.filter((x) => x.n > b.n)).toHaveLength(0);
  });

  it('from behind lands on his back, from a side on that side', () => {
    expect(from(Math.PI).laid[0].zone).toBe('back');
    expect(from(Math.PI / 2).laid[0].zone).toBe('armL'); // (his left is +x)
    expect(from(-Math.PI / 2).laid[0].zone).toBe('armR');
  });

  it('weighs what it takes', () => {
    const [light, heavy] = [from(0, { damage: 8 }).laid[0].weight, from(0, { damage: 40 }).laid[0].weight];
    expect(heavy).toBeGreaterThan(light * 2);
    expect(heavy).toBeLessThanOrEqual(1);
  });

  it('with no place on him lays none: a pool’s tick, one he rolled through', () => {
    expect(from(0, { lingering: true }).laid).toHaveLength(0);
    const rolled = from(0, {}, (s) => (startMove(s.g.ecs.c.actor.get(s.me)!, 'roll'), s.step(undefined, 6)));
    expect(rolled.outcome).toBe('dodged');
    expect(rolled.laid).toHaveLength(0);
  });

  it('that is parried, or from a thing that is not there, lays none, and is felt', () => {
    const { g, player: me, deepOne: foe } = scriptedGame();
    place(g, me, 0, 0, 0);
    place(g, foe, 0, 1.3, Math.PI);
    const views = createActorViews(new THREE.Scene(), g);
    views.update(1, 0);
    const f = new Map(views.figures()).get(me)!;
    const read = createStruckReader(g);
    const was = STRUCK_HIM.serial;
    g.events.emit('Hit', { attacker: foe, target: me, outcome: 'parried', damage: 0 });
    expect(read.met(me, f, 0)).toMatchObject([{ jolt: true, guarded: true }]);
    g.ecs.c.phantom.set(foe, { life: 100 } as never);
    g.events.emit('Hit', { attacker: foe, target: me, outcome: 'hit', damage: 0 });
    expect(read.met(me, f, 0)).toMatchObject([{ jolt: true, guarded: false }]);
    expect(STRUCK_HIM.serial).toBe(was);
  });

  it('is found as well when the same foe lands the same blow again', () => { // (2026-12-30: from the second on it was a blow from nowhere, at his chest, of no weight of its own)
    const { g, player: me, deepOne: foe } = scriptedGame();
    place(g, me, 0, 0, 0);
    place(g, foe, 0, 1.3, Math.PI);
    const views = createActorViews(new THREE.Scene(), g);
    views.update(1, 0);
    const f = new Map(views.figures()).get(me)!;
    const read = createStruckReader(g);
    const [a, feed] = [g.ecs.c.actor.get(foe)!, struckHimReader(1e9)];
    feed(500);
    const weights = [500, 501].map((time) => {
      startMove(a, 'claw');
      read.watch(time - 0.2);
      a.frame = a.moves.claw!.hit!.window[0];
      a.hits.add(me);
      g.events.emit('Hit', { attacker: foe, target: me, outcome: 'blocked', damage: 0 });
      read.met(me, f, time);
      return feed(time).at(-1)!.weight;
    });
    expect(a.moves.claw!.hit!.damage).not.toBe(50);
    expect(weights[1]).toBeCloseTo(weights[0]!, 5);
    expect(weights[0]).not.toBeCloseTo(0.35, 3);
  });

  it('and a foe is seen to be struck after a cutscene that stood the game still while the picture went on', () => {
    const { g, player: me, deepOne: foe } = scriptedGame();
    g.seaTime = () => 60; // (the picture is a minute ahead of the frames)
    const views = createActorViews(new THREE.Scene(), g);
    views.update(1, 60);
    const m = new Map(views.figures()).get(foe)!.materials[0]!;
    expect(m.uniforms.uEmissive.value).toBeCloseTo(m.userData.emissive as number);
    g.events.emit('Hit', { attacker: me, target: foe, outcome: 'hit', damage: 5 });
    views.update(1, 60.01);
    expect(m.uniforms.uEmissive.value).toBeGreaterThan(m.userData.emissive as number);
  });

  it('taken on his guard is the arm’s that held it', () => {
    const { laid, outcome } = from(0, {}, (s) => (s.g.ecs.c.actor.get(s.me)!.guard = true));
    expect(outcome).toBe('blocked');
    expect(laid[0].guarded).toBe(true);
    expect(['armR', 'armL']).toContain(laid[0].zone);
  });

  it('knows a claw from a fist', () => {
    expect(opensHim('ghoul', 'ghoul_rake', true)).toBe(true);
    expect(opensHim('gug', 'slam', true)).toBe(false);
    expect(opensHim(undefined, null, false, 'spikes')).toBe(true);
    expect(opensHim(undefined, null, false, 'crusher')).toBe(false);
  });
});

/** The furthest a measure of him goes from what it was, over so many frames after a blow. */
function furthest(zone: Zone, weight: number, of: (f: Figure) => number, dir?: P3, frames = 45): { least: number; most: number } {
  const s = stage();
  s.step(undefined, 60);
  const twin = stage();
  twin.step(undefined, 60);
  lay(s, zone, weight, dir);
  let [least, most] = [0, 0];
  for (let i = 0; i < frames; i++) {
    unstruck(twin);
    const rest = of(twin.f());
    s.step();
    const d = of(s.f()) - rest;
    [least, most] = [Math.min(least, d), Math.max(most, d)];
  }
  return { least, most };
}

describe('what his body does about it', () => {
  it('his head goes away from the blow, whichever side it came from', () => {
    expect(furthest('head', 1, (f) => lean(f.head).ahead, undefined, 12).least).toBeLessThan(-0.3);
    expect(furthest('head', 1, (f) => lean(f.head).ahead, [0, 0, 1], 12).most).toBeGreaterThan(0.3);
    expect(furthest('head', 1, (f) => lean(f.head).right, [-1, 0, 0], 12).most).toBeGreaterThan(0.3); // (struck from his left it goes to his right)
    expect(furthest('head', 1, (f) => lean(f.head).right, [1, 0, 0], 12).least).toBeLessThan(-0.3);
  });

  it('he folds over a blow at his belly, his hips going from under him', () => {
    expect(furthest('belly', 1, (f) => lean(f.chest!).ahead).most).toBeGreaterThan(0.3);
    expect(furthest('belly', 1, (f) => f.body.position.z).least).toBeLessThan(-0.05);
  });

  it('he arches from one behind him, and pitches on', () => {
    const { least, most } = furthest('back', 1, (f) => lean(f.chest!).ahead);
    expect(least).toBeLessThan(-0.08);
    expect(most).toBeGreaterThan(0.12);
  });

  it('a struck leg gives, and lets him down on that side', () => {
    expect(furthest('legR', 1, (f) => f.body.position.y).least).toBeLessThan(-0.07);
    expect(furthest('legR', 1, (f) => lean(f.body).right).most).toBeGreaterThan(0.06);
    expect(furthest('legL', 1, (f) => lean(f.body).right).least).toBeLessThan(-0.06);
  });

  it('a struck arm is flung, and is his other arm’s to leave alone', () => {
    const hand = (side: 'R' | 'L') => (f: Figure) => place3(side === 'R' ? f.handR : f.handL).z;
    expect(furthest('armL', 1, hand('L'), [0, 0, -1], 14).least).toBeLessThan(-0.15);
    expect(Math.abs(furthest('armL', 1, hand('R'), [0, 0, -1], 14).least)).toBeLessThan(0.15);
  });

  it('a heavy one is more than a light one, everywhere on him', () => {
    const size: Record<Zone, (f: Figure) => number> = {
      head: (f) => lean(f.head).ahead, chest: (f) => lean(f.chest!).ahead, belly: (f) => f.body.position.z, back: (f) => f.body.position.z,
      armR: (f) => place3(f.elbowR).z, armL: (f) => place3(f.elbowL).z, legR: (f) => f.body.position.y, legL: (f) => f.body.position.y,
    };
    for (const z of ALL) {
      const span = (w: number): number => { const { least, most } = furthest(z, w, size[z], undefined, 20); return most - least; };
      const [light, heavy] = [span(0.12), span(1)];
      expect(heavy, z).toBeGreaterThan(light * 1.5);
      expect(light, z).toBeGreaterThan(0.004);
    }
  });

  it('his neck, his back and his elbows go no further than a man’s, blows piled on blows', () => {
    const s = stage();
    s.step(undefined, 60);
    const between = (a: THREE.Object3D): number => 2 * Math.acos(Math.min(1, Math.abs(a.quaternion.w)));
    const down = new THREE.Vector3();
    for (let i = 0; i < 240; i++) {
      if (i % 5 === 0) {
        const a = i * 1.7;
        lay(s, ALL[(i / 5) % ALL.length], 1, [Math.sin(a), 0.4 * Math.sin(i), Math.cos(a)]);
      }
      s.step();
      const f = s.f();
      expect(joints(f).every(Number.isFinite)).toBe(true);
      expect(between(f.head)).toBeLessThan(1.35);
      expect(between(f.chest!)).toBeLessThan(1);
      expect(between(f.torso)).toBeLessThan(1.1);
      for (const e of [f.elbowR, f.elbowL]) {
        down.set(0, -1, 0).applyQuaternion(e.quaternion);
        const bend = Math.atan2(down.z, -down.y);
        expect(bend).toBeGreaterThan(-0.08);
        expect(bend).toBeLessThan(2.6);
      }
      expect(f.body.position.y).toBeGreaterThan(0.6);
    }
  });

  it('comes out the same at thirty pictures a second as at two hundred and forty', () => {
    const peak = (hz: number): number => {
      const s = stage();
      s.step(undefined, 60);
      const views = createActorViews(new THREE.Scene(), s.g);
      let t = s.time();
      for (let i = 0; i < hz; i++) views.update(1, (t += 1 / hz));
      layStruckHim({ time: t, zone: 'head', at: { x: 0, y: 1.68, z: 0.12 }, dir: { x: 0, y: 0, z: -1 }, weight: 1, edged: false, guarded: false });
      const f = new Map(views.figures()).get(s.me)!;
      const rest = lean(f.head).ahead;
      let most = 0;
      for (let i = 0; i < hz * 0.4; i++) {
        views.update(1, (t += 1 / hz));
        most = Math.min(most, lean(f.head).ahead - rest);
      }
      return most;
    };
    expect(Math.abs(peak(30) - peak(240))).toBeLessThan(0.05);
  });
});

describe('his boots', () => {
  for (const zone of ALL) {
    it(`stay where they stand as he is struck on the ${zone}`, () => {
      const s = stage();
      s.step(undefined, 60);
      const was = balls(s.f());
      for (const w of [0.2, 1, 1]) {
        lay(s, zone, w);
        for (let i = 0; i < 40; i++) {
          s.step();
          balls(s.f()).forEach((b, k) => expect(b.distanceTo(was[k]), `${zone} ${w} ${i}`).toBeLessThan(0.012));
        }
      }
    });
  }

  it('fall where they would have as he goes, and as fast', () => {
    const go = emptyInput();
    go.moveY = 1;
    const [s, twin] = [stage(), stage()];
    for (const x of [s, twin]) x.step(go, 60);
    lay(s, 'legL', 1);
    for (let i = 0; i < 120; i++) {
      s.step(go);
      unstruck(twin, go);
      const [a, b] = [balls(s.f()), balls(twin.f())];
      a.forEach((p, k) => (p.y < 0.03 || b[k].y < 0.03) && expect(p.distanceTo(b[k]), `${i}`).toBeLessThan(0.05));
      expect(s.g.ecs.c.transform.get(s.me)!.pos).toEqual(twin.g.ecs.c.transform.get(twin.me)!.pos);
    }
  });
});

describe('and after', () => {
  for (const zone of ALL) {
    it(`he is exactly as he was: ${zone}`, () => {
      const [s, twin] = [stage(), stage()];
      for (const x of [s, twin]) x.step(undefined, 60);
      lay(s, zone, 1);
      s.step();
      unstruck(twin);
      expect(joints(s.f())).not.toEqual(joints(twin.f()));
      for (const x of [s, twin]) x.step(undefined, 60 * 16);
      expect(joints(s.f())).toEqual(joints(twin.f()));
      expect(jointOf(s.f(), 'lantern')!.quaternion.angleTo(jointOf(twin.f(), 'lantern')!.quaternion)).toBeLessThan(2e-3);
    });
  }

  it('a limp is walked off', () => {
    const go = emptyInput();
    const [s, twin] = [stage(), stage()];
    go.moveY = 1;
    for (const x of [s, twin]) x.step(go, 60);
    lay(s, 'legR', 1);
    const off: number[] = [];
    for (let i = 0; i < 60 * 14; i++) {
      [go.moveX, go.moveY] = [Math.sin(i / 60), Math.cos(i / 60)]; // round in a ring, with no wall in it
      s.step(go);
      unstruck(twin, go);
      off.push(Math.abs(s.f().body.position.y - twin.f().body.position.y));
    }
    expect(Math.max(...off.slice(60, 160))).toBeGreaterThan(0.012); // (he favours it still, a second on)
    expect(joints(s.f())).toEqual(joints(twin.f()));
  });
});

describe('the picture as he is struck', () => {
  const shake = FEEL.shake;
  afterEach(() => void (FEEL.shake = shake));
  /** How the lens is moved from where it was put, frame by frame, after one blow (he looks along +z, and the lens with him). */
  function lens(zone: Zone, weight: number, seconds = 5): { moved: THREE.Vector3[]; roll: number[]; turned: number[]; daze: number[] } {
    STRUCK_HIM.last.length = 0;
    const view = createStruckView();
    const out = { moved: [] as THREE.Vector3[], roll: [] as number[], turned: [] as number[], daze: [] as number[] };
    const cam = new THREE.PerspectiveCamera();
    const [x, y, z] = ZONES[zone].at;
    const [dx, dy, dz] = ZONES[zone].dir;
    for (let i = 0; i < seconds * 60; i++) {
      cam.position.set(0, 2, -4);
      cam.rotation.set(0, Math.PI, 0);
      const put = cam.quaternion.clone();
      if (i === 5) layStruckHim({ time: i / 60, zone, at: { x, y, z }, dir: { x: dx, y: dy, z: dz }, weight, edged: true, guarded: false });
      view.update(cam, i / 60);
      out.moved.push(cam.position.clone().sub(new THREE.Vector3(0, 2, -4)));
      const by = put.invert().multiply(cam.quaternion);
      out.roll.push(2 * Math.asin(by.z));
      out.turned.push(2 * Math.acos(Math.min(1, Math.abs(by.w))));
      out.daze.push(view.daze);
    }
    return out;
  }
  const most = (v: number[]): number => Math.max(...v.map(Math.abs));

  it('goes the way he does, and is where it was again', () => {
    for (const zone of ALL) {
      const { moved, turned } = lens(zone, 1);
      expect(most(moved.map((m) => m.length())), zone).toBeGreaterThan(0.01);
      expect(most(moved.map((m) => m.length())), `${zone}: never far`).toBeLessThan(0.2);
      expect(most(turned), `${zone}: never far over`).toBeLessThan(0.09);
      expect(moved.at(-1)!.length(), zone).toBeLessThan(1e-4);
      expect(turned.at(-1), zone).toBeLessThan(1e-3);
    }
    expect(Math.max(...lens('back', 1).moved.map((m) => m.z)), 'on after him').toBeGreaterThan(0.01);
    const [right, left] = [lens('armR', 1), lens('armL', 1)];
    const first = (r: number[]): number => Math.sign(r.find((a) => Math.abs(a) > 0.002)!);
    expect(first(right.roll), 'to the side he goes').toBe(-first(left.roll));
  });

  it('is less for a light blow, and nothing at all with Screen shake off', () => {
    expect(most(lens('chest', 0.1).moved.map((m) => m.length()))).toBeLessThan(0.7 * most(lens('chest', 1).moved.map((m) => m.length())));
    FEEL.shake = 0;
    for (const zone of ALL) {
      const { moved, turned } = lens(zone, 1);
      expect(most(moved.map((m) => m.length()))).toBe(0);
      expect(most(turned)).toBeLessThan(1e-6);
    }
  });

  it('swims after a hard blow on the head alone, for a moment, by the Effects setting', () => {
    const hard = lens('head', 1);
    expect(most(hard.daze)).toBeGreaterThan(0.4);
    expect(hard.daze.at(-1)).toBe(0);
    expect(most(lens('head', 0.05).daze)).toBe(0);
    for (const zone of ALL) if (zone !== 'head') expect(most(lens(zone, 1).daze), zone).toBe(0);
    const calm: FxState = { sanity: 100, cap: 1, anomalyProximity: 0, enabled: Object.fromEntries(EFFECTS.map((e) => [e, true])) as FxState['enabled'], time: 1 };
    const swims = computeFx({ ...calm, daze: 1 });
    const still = computeFx(calm);
    expect(swims.ghost).toBeGreaterThan(still.ghost);
    expect(computeFx({ ...calm, cap: 0, daze: 1 })).toEqual(computeFx({ ...calm, cap: 0 }));
  });
});

describe('the grips as he is struck', () => {
  it('have it on the side it came to', () => {
    const felt = (zone: Zone): [number, number] => {
      STRUCK_HIM.last.length = 0;
      const s = stage('cane', false);
      let sent: [number, number] = [0, 0];
      const fx = createRumbleFx(s.g, () => 0, createRumbler((strong, weak) => void (sent = [strong, weak])));
      useDevice('pad');
      lay(s, zone, 1);
      fx.update(1, false);
      const now = sent;
      fx.dispose();
      useDevice('keys');
      return now;
    };
    const [right, left] = [felt('armR'), felt('armL')];
    expect(right[1], 'the light motor is in the right grip').toBeGreaterThan(right[0] + 0.3);
    expect(left[0], 'the heavy one in the left').toBeGreaterThan(left[1] + 0.3);
    expect(felt('legR')[1]).toBeGreaterThan(felt('legL')[1]);
  });
});

describe('what a blow leaves on him', () => {
  beforeAll(async () => {
    vi.stubGlobal('fetch', async (url: string) => new Response(Uint8Array.from(readFileSync(join('public', url))).buffer));
    try {
      await loadFigureModels(['investigator']);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  const gore = GORE_SETTING.on;
  afterEach(() => void (GORE_SETTING.on = gore));
  /** He stands, drawn in his own body, and what is on it. */
  function worn(): { s: Stage; w: StruckWounds; hit(zone: Zone, weight?: number, edged?: boolean): void; shown(): number } {
    const s = stage('cane');
    s.step(undefined, 20);
    const w = createStruckWounds(s.g);
    const m = s.f().skin!.mesh.material as THREE.ShaderMaterial;
    return {
      s, w,
      hit(zone, weight = 0.8, edged = true) {
        const [x, y, z] = ZONES[zone].at;
        const [dx, dy, dz] = ZONES[zone].dir;
        w.mark(s.me, s.f(), { n: 0, time: s.time(), zone, at: { x, y, z }, dir: { x: dx, y: dy, z: dz }, weight, edged, guarded: false }, s.time());
      },
      shown() {
        w.update(s.me, s.f(), s.time());
        return m.uniforms.uWoundCount.value as number;
      },
    };
  }

  it('is where it met him, torn by an edge and dirtied by a fist, and stays there as he moves', () => {
    for (const zone of ALL) {
      const { s, w, hit, shown } = worn();
      hit(zone);
      const [mark] = w.of(s.me);
      const side = Math.sign(ZONES[zone].at[0]);
      if (zone.length === 4) expect(Math.sign(mark.at.x), `${zone}: on its side`).toBe(side);
      if (zone === 'back') expect(mark.at.z).toBeLessThan(0);
      if (zone === 'chest' || zone === 'belly') expect(mark.at.z, zone).toBeGreaterThan(0.05);
      if (zone === 'head') expect(mark.at.y).toBeGreaterThan(1.6);
      if (zone.startsWith('leg')) expect(mark.at.y).toBeLessThan(0.75);
      expect(mark.kind, 'an edge opens').toBeLessThan(4);
      const at = mark.at.clone();
      const input = emptyInput();
      input.moveY = 1;
      s.step(input, 30);
      expect(w.of(s.me)[0].at.equals(at)).toBe(true);
      expect(shown()).toBe(1);
    }
    const { s, w, hit } = worn();
    hit('chest', 0.8, false);
    expect(w.of(s.me)[0].kind).toBe(4);
  });

  it('never lies over his eyes', () => {
    const { s, w, hit } = worn();
    hit('head', 1);
    const eyes = (s.f().skin!.mesh.material as THREE.ShaderMaterial).uniforms.uEyes.value as THREE.Vector4;
    const [{ at }] = w.of(s.me);
    if (at.z > STRUCK_WOUNDS.bare.ahead && at.y < STRUCK_WOUNDS.bare.to) expect(eyes.y - at.y).toBeGreaterThanOrEqual(STRUCK_WOUNDS.bare.eyes);
  });

  it('is not there with Gore off, and is gone once he has rested or risen', () => {
    for (const event of ['Rested', 'Respawned'] as const) {
      const { s, hit, shown } = worn();
      hit('chest');
      expect(shown()).toBe(1);
      GORE_SETTING.on = false;
      expect(shown()).toBe(0);
      GORE_SETTING.on = true;
      expect(shown()).toBe(1);
      s.g.events.emit(event, (event === 'Rested' ? { sign: '' } : {}) as never);
      expect(shown()).toBe(0);
    }
  });

  it('a second blow at one place makes that worse, many never pile past what is kept', () => {
    const { s, w, hit, shown } = worn();
    hit('chest', 0.3);
    const [{ size }] = w.of(s.me);
    hit('chest', 0.3);
    expect(w.of(s.me).length).toBe(1);
    expect(w.of(s.me)[0].size).toBeGreaterThan(size);
    for (let i = 0; i < 40; i++) hit(ALL[i % ALL.length], (i % 10) / 10 + 0.05, i % 3 > 0);
    expect(shown()).toBeLessThanOrEqual(STRUCK_WOUNDS.most);
  });

  it('bleeds for a while from an edge, not from a fist, and stops', () => {
    for (const edged of [true, false]) {
      const { s, w, hit } = worn();
      const drops: number[] = [];
      hit('armL', 0.8, edged);
      const from = s.time();
      for (let i = 0; i < 60 * 20; i++) {
        s.g.frame++;
        w.update(s.me, s.f(), s.time(), (at, size, time) => {
          expect(Number.isFinite(at.x + at.y + at.z + size)).toBe(true);
          drops.push(time - from);
        });
      }
      if (!edged) expect(drops.length).toBe(0);
      else {
        expect(drops.length).toBeGreaterThan(5);
        expect(Math.max(...drops)).toBeLessThan(STRUCK_WOUNDS.drip.seconds[1] + 0.1);
      }
    }
  });
});

describe('the fight', () => {
  const state = (g: Game): string => JSON.stringify([g.frame, ...(['transform', 'actor', 'health', 'stamina', 'poise', 'mover'] as const).map((k) => [...(g.ecs.c[k] as Map<Entity, unknown>)].map(([id, v]) => [id, JSON.stringify(v, (_, x: unknown) => (x instanceof Set ? [...x] : x instanceof Map ? [...x] : typeof x === 'object' && x && 'moves' in x ? { ...x, moves: 0 } : x))]))]);

  it('is the same to the last number whether he is drawn struck or not drawn at all', () => {
    const [s, bare] = [stage('axe'), stage('axe', false)];
    for (const x of [s, bare]) place(x.g, x.foe, 0, 1.4, Math.PI);
    for (let i = 0; i < 400; i++) {
      const input = emptyInput();
      input.moveY = i % 90 < 40 ? 0.7 : 0;
      input.moveX = i % 130 < 30 ? -0.6 : 0;
      input.held.block = i % 100 > 80;
      if (i % 70 === 0) input.pressed.light = true;
      for (const x of [s, bare]) {
        if (i % 25 === 0) strike(x.g, x.foe, x.me, { ...BLOW, damage: 2 + (i % 4), poise: i % 50 === 0 ? 60 : 5 });
        x.step(input);
      }
      expect(state(s.g), `${i}`).toBe(state(bare.g));
    }
  });
});
