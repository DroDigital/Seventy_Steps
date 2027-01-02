/**
 * What is solid in a horror holds the investigator off; it does not hold him fast, drive him about or carry him away, and it does not keep the horror from whom it is after
 * (docs/BOSS_SOLID.md, "nobody is trapped or shoved unfairly"; 2027-01-02, after two who set out to break it). Every one of these failed on the day it was written.
 */

import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { emptyInput } from '../src/core/input';
import { SOLID } from '../src/data/solidTuning';
import { moveDef, startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { holdAsDrawn } from '../src/systems/drawnPose';
import { stepGame } from '../src/systems/game';
import { shapeOf } from '../src/systems/hurtParts';
import { fightDistance, isSolid, standOff } from '../src/systems/solid';
import { solidParts, THIN } from '../src/systems/solidPose';
import { guardTo, strikeAt } from '../src/systems/stance';
import { asDrawn } from './asDrawn';
import { bossGame, calm, engage } from './bossHelpers';
import { place } from './helpers';
import { blowOf, trial } from './hintLab';
import { ahead, FIGHTS, freeze, hush, put, set, skinAt } from './solidMeasure';

const at = (key: string): ReturnType<typeof set> => {
  const f = FIGHTS.find((x) => x.key === key)!;
  return set(f.id, f.variant);
};
const me = (g: Game) => g.ecs.c.transform.get(g.player.id)!;
const gone = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** The dodge, mashed: down three frames of every eight. */
const mashed = (g: Game, f: number, x: number, z: number) => {
  const input = ahead(g, x, z);
  input.held.dodge = f % 8 < 3;
  input.pressed.dodge = f % 8 === 0;
  return input;
};

/** `boss` stands as it does now, but that `n` of its parts stand upright in a row of posts from `from` to `to` (radians about a place `off` metres before it, `wide` metres from that), and the rest of it lies under the ground. */
function fence(g: Game, boss: Entity, off: number, wide: number, from: number, to: number, n: number, thin: boolean | ((post: number) => boolean) = false): { x: number; z: number } {
  const body = g.ecs.c.body.get(boss)!;
  const shape = shapeOf(body)!;
  const scale = body.height / shape.height;
  const { kind } = solidParts(g, boss)!;
  const all = [...kind.keys()];
  const thins = all.filter((k) => kind[k] & THIN); // (which a roll goes through)
  const others = all.filter((k) => !(kind[k] & THIN));
  if (typeof thin !== 'boolean') others.sort((a, b) => kind[b] - kind[a]); // (its trunk, as long as there is any)
  const pose = new Float32Array(shape.part.length * 7).fill(-90);
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * i) / (n - 1);
    const first = (typeof thin === 'boolean' ? thin : thin(i)) ? thins : others;
    const post = (first.shift() ?? thins.shift() ?? others.shift())!;
    const [x, z] = [(Math.sin(a) * wide) / scale, (off + Math.cos(a) * wide) / scale];
    pose.set([x, 0, z, x, 3 / scale, z, 0.25 / scale], post * 7);
  }
  for (let o = 6; o < pose.length; o += 7) pose[o] = 0.25 / scale;
  holdAsDrawn(g, { step: (e) => (e === boss ? pose : null) });
  const t = g.ecs.c.transform.get(boss)!;
  body.post = t.yaw; // (nor does it turn)
  return { x: t.pos.x + Math.sin(t.yaw) * off, z: t.pos.z + Math.cos(t.yaw) * off };
}

/** Frames until he is `far` metres from `from`, pressing along (x, z) on foot or at the mashed dodge. */
function outOf(g: Game, boss: Entity, from: { x: number; z: number }, far: number, x: number, z: number, rolls: boolean, most = 600): number {
  for (let f = 0; f < most; f++) {
    hush(g, boss);
    stepGame(g, rolls ? mashed(g, f, x, z) : ahead(g, x, z));
    if (gone(me(g).pos, from) > far) return f;
  }
  return most;
}

describe('he is not shut in', () => {
  it('a ring of its limbs about him lets him out whichever way he presses but in at it, and no later for one who mashes the dodge', () => {
    for (const [dx, dz] of [[1, 0], [0, 1], [-0.7, 0.7]]) {
      const [walks, rolls] = [false, true].map((roll) => {
        const { g, boss } = at('hastur');
        Object.assign(g.ecs.c.transform.get(boss)!, { yaw: 0, prevYaw: 0 });
        const mid = fence(g, boss, 6, 1.1, 0, Math.PI * 2 * (23 / 24), 24);
        Object.assign(me(g), { pos: { ...mid, y: 0 }, prev: { ...mid, y: 0 } });
        return outOf(g, boss, mid, 1.9, dx, dz, roll);
      });
      expect(walks, `${dx} ${dz}: on foot`).toBeLessThan(150);
      expect(rolls, `${dx} ${dz}: dodging`).toBeLessThan(150);
    }
  });

  it('its limbs about him and a wall at his back are a ring too', () => {
    for (const rolls of [false, true]) {
      const { g, boss } = at('hastur');
      const him = g.ecs.c.transform.get(boss)!;
      him.yaw = him.prevYaw = 0;
      const mid = fence(g, boss, 6, 1.1, Math.PI / 2, Math.PI * 1.5, 14); // (open away from it, where the wall is)
      g.world.colliders = [{ kind: 'box', min: { x: mid.x - 20, y: -1, z: mid.z + 0.5 }, max: { x: mid.x + 20, y: 8, z: mid.z + 3 } }];
      Object.assign(me(g), { pos: { ...mid, y: 0 }, prev: { ...mid, y: 0 } });
      expect(outOf(g, boss, mid, 1.9, 0.3, -1, rolls), rolls ? 'dodging' : 'on foot').toBeLessThan(180);
    }
  });

  it('with a pillar behind him too, what presses in at its middle is let out between its limbs, and never into its trunk', () => {
    for (const rolls of [false, true]) {
      const { g, boss } = at('hastur');
      const him = g.ecs.c.transform.get(boss)!;
      him.yaw = him.prevYaw = 0;
      const mid = fence(g, boss, 6, 1.1, Math.PI / 4, Math.PI * 1.75, 19, (post) => post > 12); // (its trunk before him and to one side of him, thin limbs to the other, and a gap away from it, where the pillar is)
      g.world.colliders = [{ kind: 'box', min: { x: mid.x - 1, y: -1, z: mid.z + 0.8 }, max: { x: mid.x + 1, y: 8, z: mid.z + 3 } }];
      Object.assign(me(g), { pos: { ...mid, y: 0 }, prev: { ...mid, y: 0 } });
      let nearest = Infinity;
      for (let f = 0; f < 300; f++) {
        hush(g, boss);
        stepGame(g, rolls ? mashed(g, f, 0, -1) : ahead(g, 0, -1));
        nearest = Math.min(nearest, gone(me(g).pos, him.pos));
      }
      expect(nearest, rolls ? 'dodging' : 'on foot').toBeGreaterThan(4.5); // (the posts of its trunk stand 4.9 metres off its middle)
      expect(outOf(g, boss, mid, 1.9, -1, 0.5, rolls), rolls ? 'dodging, out' : 'on foot, out').toBeLessThan(180);
    }
  });

  it('ground that is marked for a blow does not wait for him to have pressed for long', () => {
    const waits = [false, true].map((marked) => {
      const { g, boss } = at('hastur');
      const mid = fence(g, boss, 6, 1.1, 0, Math.PI * 2 * (23 / 24), 24, true);
      Object.assign(me(g), { pos: { ...mid, y: 0 }, prev: { ...mid, y: 0 } });
      if (marked) {
        const e = g.ecs.spawn();
        g.ecs.c.transform.set(e, { pos: { ...mid, y: 0 }, prev: { ...mid, y: 0 }, yaw: 0, prevYaw: 0 });
        g.ecs.c.mark.set(e, { owner: boss, faction: 'enemy', radius: 2, delay: 600, total: 600, damage: 0, poise: 0 });
      }
      return outOf(g, boss, mid, 1.9, 1, 0, false);
    });
    expect(waits[1]).toBeLessThan(waits[0]);
    expect(waits[1]).toBeLessThan(60); // (a mark goes off a second after it is made, at the soonest)
  });
});

describe('he is not driven about, nor carried away', () => {
  it.each([['ghatanothoa', 'by its clips', 6], ['ghatanothoa', 'as it is drawn', 9], ['hastur', 'by its clips', 6]] as const)('%s (%s) turns to one who stands still against it without driving him round before its limbs', (key, how, most) => {
    for (let k = 0; k < 8; k++) {
      const b = bossGame(key);
      const { g, boss, fight } = b;
      if (how === 'as it is drawn') asDrawn(g);
      place(g, boss, fight.arena.x, fight.arena.z, 0);
      const a = (k / 8) * Math.PI * 2;
      const r = Math.max(standOff(g, boss, { x: fight.arena.x + Math.sin(a) * 40, y: 0, z: fight.arena.z + Math.cos(a) * 40 }), g.ecs.c.body.get(boss)!.radius + 0.4) + 0.3;
      place(g, g.player.id, fight.arena.x + Math.sin(a) * r, fight.arena.z + Math.cos(a) * r, a + Math.PI);
      engage(b);
      calm(b);
      g.ecs.c.actor.get(boss)!.move = null;
      g.ecs.c.health.get(g.player.id)!.max = 1e8;
      let went = 0;
      for (let f = 0; f < 480; f++) {
        const was = { ...me(g).pos };
        g.reality.petrify = 0;
        g.ecs.c.health.get(g.player.id)!.hp = g.ecs.c.health.get(g.player.id)!.max;
        stepGame(g, emptyInput());
        went += gone(me(g).pos, was);
      }
      expect(went, `from ${k} of eight sides`).toBeLessThan(most);
    }
  }, 120_000);

  it.each(['whisperer#eldritch', 'the_outsider', 'hastur'])('%s: who presses against it comes to rest, and does not shudder', (key) => {
    const { g, boss } = at(key);
    const him = g.ecs.c.transform.get(boss)!.pos;
    for (let side = 0; side < 32; side++) {
      const a = (side / 16) * Math.PI * 2;
      if (side === 16) freeze(g, boss); // (and once more with the body held as it is)
      put(g, boss, a, skinAt(g, boss, a) + 0.3);
      const way = { x: him.x - me(g).pos.x, z: him.z - me(g).pos.z };
      let [run, longest] = [0, 0];
      let last = { x: 0, z: 0 };
      for (let f = 0; f < 150; f++) {
        hush(g, boss);
        const was = { ...me(g).pos };
        stepGame(g, ahead(g, way.x, way.z));
        const step = { x: me(g).pos.x - was.x, z: me(g).pos.z - was.z };
        run = step.x * last.x + step.z * last.z < 0 && Math.hypot(step.x, step.z) > 0.008 ? run + 1 : 0; // he goes back on his last step, and back again
        longest = Math.max(longest, run);
        last = step;
      }
      expect(longest, `side ${side}: steps to and fro on end`).toBeLessThan(side < 16 ? 16 : 4);
    }
  }, 120_000);

  it.each(['cthulhu', 'ghatanothoa', 'father_dagon', 'other_gods'])('%s, dead, sets him down beside it and does not carry him along', (key) => {
    const { g, boss } = at(key);
    put(g, boss, 0, skinAt(g, boss, 0) + 0.1);
    startMove(g.ecs.c.actor.get(boss)!, 'death');
    let fastest = 0;
    for (let f = 0; f < 200 && isSolid(g, boss); f++) {
      const was = { ...me(g).pos };
      hush(g, boss);
      stepGame(g, emptyInput());
      fastest = Math.max(fastest, gone(me(g).pos, was));
    }
    expect(fastest).toBeLessThanOrEqual(SOLID.give + 0.03);
  });
});

describe('it comes to whom it is after', () => {
  it.each(['yig', 'rhan_tegoth', 'the_hound'])('%s goes past a companion it is not after, and strikes who stands beyond', (key) => {
    const f = FIGHTS.find((x) => x.key === key)!;
    const b = bossGame(f.id, f.variant, 14);
    const { g, boss } = b;
    asDrawn(g);
    g.world.colliders = [];
    g.world.contain = () => undefined;
    joinCompanion(g);
    engage(b);
    const c = g.ecs.c;
    const mate = g.coop!.seat.id;
    const [him, them] = [c.transform.get(boss)!, c.transform.get(mate)!];
    const line = Math.atan2(me(g).pos.x - him.pos.x, me(g).pos.z - him.pos.z);
    const off = c.body.get(boss)!.radius + 3;
    them.pos = { x: him.pos.x + Math.sin(line) * off, y: 0, z: him.pos.z + Math.cos(line) * off };
    them.prev = { ...them.pos };
    let hits = 0;
    g.events.on('Hit', (e) => void (e.attacker === boss && e.target === g.player.id && hits++));
    for (let i = 0; i < 1500 && !hits; i++) {
      const br = c.brain.get(boss)!;
      const { cooldown } = br;
      hush(g, boss, false);
      br.cooldown = cooldown;
      br.target = g.player.id;
      const hp = c.health.get(mate)!;
      hp.hp = hp.max = 1e9;
      g.coop!.input = ahead(g, him.pos.x - them.pos.x, him.pos.z - them.pos.z); // he presses on it, in its way
      stepGame(g, emptyInput());
    }
    expect(hits).toBeGreaterThan(0);
  });

  it('what one player turns to on it is not turned by another who strikes at it, nor by a look at what there is to strike', () => {
    const jumps = (others: boolean, wait: number): number => {
      const { g, boss } = at('yig');
      g.ecs.c.brain.delete(boss);
      for (let f = 0; f < wait; f++) {
        hush(g, boss);
        stepGame(g, emptyInput());
      }
      const t = g.ecs.c.transform.get(boss)!.pos;
      const r = g.ecs.c.body.get(boss)!.radius + 1;
      const from = (a: number, off = 0) => ({ x: t.x + Math.sin(a) * (r + off), y: t.y, z: t.z + Math.cos(a) * (r + off) });
      let [n, last] = [0, strikeAt(g, boss, from(0))!];
      for (let i = 0; i < 3600; i++) { // once round it, slowly
        const a = i * 0.00175;
        if (others) {
          strikeAt(g, boss, from(a + 2), 999999);
          strikeAt(g, boss, from(a + 3), g.player.id, true);
        }
        const now = strikeAt(g, boss, from(a, Math.sin(i * 1.7) * 0.03))!; // (nobody walks to the millimetre)
        if (gone(now, last) > 0.3) n++;
        last = now;
      }
      return n;
    };
    const WAITS = [40, 100, 160]; // frames: how it lies coiled is another thing each time, and so is how often an aim goes over from one part of it to another
    const alone = WAITS.map((wait) => jumps(false, wait));
    expect(Math.max(...alone)).toBeGreaterThan(5);
    expect(WAITS.map((wait) => jumps(true, wait))).toEqual(alone);
  });

  it.each([['haunter_of_the_dark', 'haunter_stoop'], ['whisperer#eldritch', 'whisperer_stoop']])('%s comes down on who stands close before it in its stoop, and does not pass over him', (key, act) => {
    for (const angle of [0, 0.6]) {
      for (const gap of [0.3, 1, 2]) {
        const { g, boss } = at(key);
        put(g, boss, angle, skinAt(g, boss, angle) + gap);
        g.ecs.c.transform.get(boss)!.yaw += angle; // (it has turned to him)
        g.ecs.c.transform.get(boss)!.prevYaw += angle;
        hush(g, boss);
        stepGame(g, emptyInput());
        let hit = false;
        g.events.on('Hit', (e) => void (e.attacker === boss && e.target === g.player.id && (hit = true)));
        const a = g.ecs.c.actor.get(boss)!;
        startMove(a, act);
        for (let f = 0; f < 200 && a.move !== null; f++) {
          hush(g, boss);
          stepGame(g, emptyInput());
        }
        expect(hit, `${gap} m from its skin, ${angle} aside`).toBe(true);
      }
    }
  });

  it('what goes out from it over the ground does not set out beyond one who stands in a hollow within its rim', () => {
    for (const act of ['dirge', 'drumbeat']) {
      const { g, boss } = at('azathoth');
      const rim = g.ecs.c.body.get(boss)!.radius;
      const far = (to: { x: number; z: number }): number => gone(to, g.ecs.c.transform.get(boss)!.pos);
      const hollow = fence(g, boss, rim - 5, 2.5, 0, Math.PI * 2 * (11 / 12), 12); // (made, and not looked for: fitted to his skin his own parts leave few, and close them as he strikes)
      Object.assign(me(g), { pos: { ...hollow, y: 0 }, prev: { ...hollow, y: 0 } });
      let [hit, nearest] = [false, Infinity];
      g.events.on('Hit', (e) => void (e.attacker === boss && e.target === g.player.id && (hit = true)));
      startMove(g.ecs.c.actor.get(boss)!, act);
      let within = true;
      for (let f = 0; f < 240 && !hit; f++) {
        hush(g, boss);
        stepGame(g, emptyInput());
        within &&= far(me(g).pos) < rim;
        for (const [m, mark] of g.ecs.c.mark) if (mark.owner === boss) nearest = Math.min(nearest, far(g.ecs.c.transform.get(m)!.pos) - mark.radius - far(me(g).pos));
      }
      expect(within, 'as he stood within it').toBe(true);
      if (act === 'dirge') expect(hit, act).toBe(true); // (a wave all round)
      else expect(nearest, act).toBeLessThan(0); // (spots, with ground between them that is left: the first ring of them lies where he stands, and not beyond him)
    }
  });

  it('only who stands at its skin is as near to it as his arm: from further off it goes by its middle', () => {
    const { g, boss } = at('martins_beach_horror');
    for (let f = 0; f < 40; f++) {
      hush(g, boss);
      stepGame(g, emptyInput());
    }
    const skin = skinAt(g, boss, 0);
    put(g, boss, 0, skin + 0.05);
    expect(fightDistance(g, boss, g.player.id)).toBeLessThan(skin - 0.3);
    put(g, boss, 0, skin + SOLID.leans + 0.6);
    const d = gone(me(g).pos, g.ecs.c.transform.get(boss)!.pos);
    expect(fightDistance(g, boss, g.player.id)).toBeCloseTo(d, 3);
  });
});

describe('a guard held up against one of many parts', () => {
  it("is held up to Father Dagon and not to the hand that sweeps out past him: the flood it drives breaks on it", () => {
    const wake = blowOf('dagon_wake', 'father_dagon')!;
    expect(trial(wake, 2.45, 'stand')!.hp).toBeGreaterThan(0);
    expect(trial(wake, 2.45, 'guard')!.hp).toBe(0);
  });

  it('is turned to its middle, and beneath it to what he turns to strike', () => {
    const { g, boss } = at('father_dagon');
    const { pos } = g.ecs.c.transform.get(boss)!;
    const { radius } = g.ecs.c.body.get(boss)!;
    expect(guardTo(g, boss, { x: pos.x, y: pos.y, z: pos.z + radius })).toMatchObject({ x: pos.x, z: pos.z });
    const beneath = { x: pos.x, y: pos.y, z: pos.z + radius / 4 };
    const { x, z } = strikeAt(g, boss, beneath)!;
    expect(guardTo(g, boss, beneath)).toMatchObject({ x, z });
  });
});

describe('a dead one', () => {
  it.each(['yig', 'other_gods', 'wilbur_whateley'])('%s holds him off until half of it has gone, as it is drawn, and no longer', (key) => {
    const { g, boss } = at(key);
    const a = g.ecs.c.actor.get(boss)!;
    startMove(a, 'death');
    const { frames } = moveDef(a)!;
    a.frame = Math.floor(frames * 0.6);
    expect(isSolid(g, boss), 'whole still').toBe(true);
    a.frame = Math.ceil(frames * 0.95);
    expect(isSolid(g, boss), 'all but gone').toBe(false);
  });
});
