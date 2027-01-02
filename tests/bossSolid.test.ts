/**
 * Every part of a great adversary is solid to the investigator (systems/solid.ts, docs/BOSS_SOLID.md; the author, 2026-12-31: "Every part of the boss should have
 * collision, so the investigator can't clip through"). Held for every horror there is, in every form it takes: no way in to it from any side; he is moved only where a part
 * is, and no faster than a part may move him; from wherever he stands among its limbs he can walk out. And of some of them: a wall wins, a roll goes through a
 * limb and not through the trunk, a blow strikes whom it struck, who rides and who plays beside him are held off too, and a scene holds nobody.
 * How solid each is as it is drawn is measured by tools/solid.mjs.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { PLAYER } from '../src/data/tuning';
import { SOLID } from '../src/data/solidTuning';
import { moveDef, startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { stepGame } from '../src/systems/game';
import { shapeOf } from '../src/systems/hurtParts';
import { setLock } from '../src/systems/lockOn';
import { hasStance, strikeAt } from '../src/systems/stance';
import { isSolid, partsPush, solidSystem } from '../src/systems/solid';
import { solidParts, THIN, type SolidParts } from '../src/systems/solidPose';
import { press } from './helpers';
import { actsOf, ahead, deepest, depthIn, FIGHTS, freeze, hush, put, set, skinAt, through } from './solidMeasure';

const at = (key: string): ReturnType<typeof set> => {
  const f = FIGHTS.find((x) => x.key === key)!;
  return set(f.id, f.variant);
};
const me = (g: Game) => g.ecs.c.transform.get(g.player.id)!;
/** It is in no move of its own: what `hush` lets it end. */
const stand = (g: Game, boss: number): void => void Object.assign(g.ecs.c.actor.get(boss)!, { move: null, frame: 0 });
const DEEP = 0.06; // metres he may be within a part for a moment, as one comes into him
const PUSHED = SOLID.most + 1e-6; // metres a frame: the most a part that comes into him moves him
const FASTEST = SOLID.give * (1 + SOLID.deeper) + SOLID.ram; // metres a frame: as a body throws itself at him in a blow
const LONG = 24; // frames: what comes at him faster than he may be moved has gone by, or has him out of it, in less
const KEYS = FIGHTS.map((f) => f.key);

describe('every part of every horror is solid to the investigator', () => {
  it.each(KEYS)('%s: no way into it from any side, standing or on the run', (key) => {
    const { g, boss } = at(key);
    const him = g.ecs.c.transform.get(boss)!;
    /** He comes at it from side `side` of eight: how deep he stands in it at the most, and how many frames on end more than a hand's breadth. */
    const comes = (side: number): { deep: number; long: number } => {
      hush(g, boss);
      stand(g, boss);
      put(g, boss, (side / 8) * Math.PI * 2, skinAt(g, boss, (side / 8) * Math.PI * 2) + 0.6);
      let [deep, long, spell] = [0, 0, 0];
      for (let f = 0; f < 70; f++) {
        hush(g, boss);
        const go = ahead(g, him.pos.x - me(g).pos.x, him.pos.z - me(g).pos.z);
        go.held.dodge = side % 2 === 0; // (held: he runs)
        stepGame(g, go);
        const p = solidParts(g, boss)!;
        const now = deepest(p.caps, p.n, me(g).pos).deep;
        deep = Math.max(deep, now);
        spell = now > 0.1 ? spell + 1 : 0;
        long = Math.max(long, spell);
      }
      return { deep, long };
    };
    for (let side = 0; side < 8; side++) expect(comes(side).long, `side ${side}: frames on end within a part that has come to him`).toBeLessThan(LONG); // (it breathes, sways and looks round at him)
    freeze(g, boss);
    for (let side = 0; side < 8; side++) expect(comes(side).deep, `side ${side}: he has walked into it`).toBeLessThan(DEEP);
  });

  it.each(KEYS)('%s: moves him only where a part is, at his own height, and lets him walk out from among its parts', (key) => {
    const { g, boss } = at(key);
    const c = g.ecs.c;
    const s = shapeOf(c.body.get(boss));
    const wide = s ? s.reach * (c.body.get(boss)!.height / s.height) : c.body.get(boss)!.radius;
    for (let k = 0; k < 24; k++) {
      hush(g, boss);
      put(g, boss, k * 2.399963, Math.min(wide, 14) * Math.sqrt((k + 0.5) / 24));
      const p = solidParts(g, boss)!;
      const { deep } = deepest(p.caps, p.n, me(g).pos);
      const was = { ...me(g).pos };
      stepGame(g, emptyInput());
      const moved = Math.hypot(me(g).pos.x - was.x, me(g).pos.z - was.z);
      const after = solidParts(g, boss)!;
      if (deep === 0 && deepest(after.caps, after.n, was).deep === 0) expect(moved, `${k}: stood clear`).toBeLessThan(0.01);
      if (deep === 0) expect(moved, `${k}: stood clear till a part came to him`).toBeLessThan(0.15); // (the Hound comes round to whom it is after at six radians a second, its head a hand's breadth a frame)
      expect(moved, `${k}`).toBeLessThanOrEqual(PUSHED);
    }
    for (let k = 0; k < 5; k++) { // straight away from it, and where he gets nowhere round what is in the way, by one side and then by the other
      hush(g, boss);
      stand(g, boss);
      put(g, boss, k * 2.399963, Math.min(wide, 14) * Math.sqrt((k + 0.5) / 5));
      const him = c.transform.get(boss)!;
      const off = (): number => Math.hypot(me(g).pos.x - him.pos.x, me(g).pos.z - him.pos.z);
      const from = off();
      const most = Math.ceil((((wide + 1 - from) * 3) / PLAYER.walkSpeed) * 60) + 300;
      let [f, round, side, last] = [0, 0, 1, from];
      for (; f < most && off() <= wide + 0.5; f++) {
        hush(g, boss);
        if (f % 20 === 19) {
          if (round <= 0 && off() - last < (PLAYER.walkSpeed / 60) * 5) [round, side] = [60, -side];
          last = off();
        }
        const away = Math.atan2(me(g).pos.x - him.pos.x, me(g).pos.z - him.pos.z) + (round-- > 0 ? side * 1.2 : 0);
        stepGame(g, ahead(g, Math.sin(away), Math.cos(away)));
      }
      expect(f, `${k}: not out of it, ${off().toFixed(1)} of ${wide.toFixed(1)} metres, from ${from.toFixed(1)}`).toBeLessThan(most);
    }
  });

  it.each(KEYS)('%s: no blow of it throws him about by its parts alone', (key) => {
    const { g, boss } = at(key);
    const c = g.ecs.c;
    const home = { ...c.transform.get(boss)!.pos };
    for (const act of actsOf(g, boss)) {
      hush(g, boss);
      c.transform.get(boss)!.pos = { ...home };
      c.transform.get(boss)!.prev = { ...home };
      stand(g, boss);
      put(g, boss, 0.4, skinAt(g, boss, 0.4) + 0.05);
      let [most, charged] = [0, 0];
      through(g, boss, act, 30, 6, () => {
        hush(g, boss);
        const thrown = c.shove.has(g.player.id);
        const pulled = !!moveDef(c.actor.get(boss)!)?.pull;
        const held = (): boolean => !!g.player.held || !!moveDef(c.actor.get(g.player.id)!)?.motion; // (or flung out of them: he does nothing of his own here)
        const wasHeld = held();
        const was = { ...me(g).pos };
        const throwsItself = !!moveDef(c.actor.get(boss)!)?.motion;
        stepGame(g, emptyInput());
        const went = Math.hypot(me(g).pos.x - was.x, me(g).pos.z - was.z);
        if (thrown || pulled || wasHeld || held() || c.shove.has(g.player.id) || went >= 3) return; // (nor is it its parts that bring him where its hands want him, and set him down: systems/grapple.ts)
        if (throwsItself || moveDef(c.actor.get(boss)!)?.motion) charged = Math.max(charged, went);
        else most = Math.max(most, went);
      });
      expect(most, act).toBeLessThanOrEqual(PUSHED + 0.02);
      expect(charged, `${act}, as it throws itself along`).toBeLessThanOrEqual(FASTEST + 0.02);
    }
  });
});

interface Limb { x: number; z: number; ax: number; az: number }
/** The furthest thin limb of `id` low enough to stop a man that he can come at: its middle over the ground, and the way across it to the side from which he can, with nothing in it but such limbs. */
function limbOf(g: Game, boss: number): Limb | null {
  const p = solidParts(g, boss) as SolidParts;
  let best: Limb | null = null;
  let far = 0;
  for (let i = 0; i < p.n; i++) {
    const o = i * 7;
    const [x, y, z] = [(p.caps[o] + p.caps[o + 3]) / 2, (p.caps[o + 1] + p.caps[o + 4]) / 2, (p.caps[o + 2] + p.caps[o + 5]) / 2];
    const out = Math.hypot(x - p.x, z - p.z);
    if (!(p.kind[i] & THIN) || y - p.y > 1.2 || out < far) continue;
    const [dx, dz] = [p.caps[o + 3] - p.caps[o], p.caps[o + 5] - p.caps[o + 2]];
    const long = Math.hypot(dx, dz);
    if (long < 0.05) continue;
    for (const side of [1, -1]) {
      const [ax, az] = [(dz / long) * side, (-dx / long) * side];
      let clear = deepest(p.caps, p.n, { x: x + ax * OFF, y: 0, z: z + az * OFF }).deep === 0;
      for (let d = OFF; d > -1 && clear; d -= 0.1) for (let k = 0; k < p.n; k++) if (!(p.kind[k] & THIN) && depthIn(p.caps, k * 7, x + ax * d, 0, z + az * d) > 0) clear = false;
      if (clear) [best, far] = [{ x, z, ax, az }, out];
    }
  }
  return best;
}
const OFF = 1.1; // metres from the limb he starts at

describe('and he can strike what holds him off', () => {
  it.each(KEYS)('%s: a blow struck at its skin, from wherever he comes up to it, finds it', (key) => {
    const { g, boss } = at(key);
    const c = g.ecs.c;
    let hit = false;
    g.events.on('Hit', (e) => void (e.attacker === g.player.id && e.target === boss && (hit = true)));
    c.brain.delete(boss); // (it neither steps out of his blow's way nor strikes first)
    Object.assign(c.mover.get(boss) ?? {}, { vx: 0, vz: 0 }); // (and does not go on for ever as it went when it had a mind: it would be past him, 2027-01-02)
    stand(g, boss);
    for (let f = 0; f < 31; f++) {
      hush(g, boss);
      if (f === 30) freeze(g, boss);
      stepGame(g, emptyInput());
    }
    const him = c.transform.get(boss)!.pos;
    let struck = 0;
    for (let side = 0; side < 8; side++) {
      const a = (side / 8) * Math.PI * 2;
      put(g, boss, a, skinAt(g, boss, a) + 0.1);
      for (let f = 0; f < 20; f++) { // he walks at it until it stops him
        hush(g, boss);
        stepGame(g, ahead(g, him.x - me(g).pos.x, him.z - me(g).pos.z));
      }
      if (strikeAt(g, boss, me(g).pos)!.gap > 1.2) continue; // (he has come in under it, where nothing of it is within his reach)
      setLock(g, boss);
      hit = false;
      for (let f = 0; f < 45; f++) {
        hush(g, boss);
        stepGame(g, f === 0 ? press('light') : emptyInput());
      }
      setLock(g, null);
      expect(hit, `side ${side}, ${Math.hypot(him.x - me(g).pos.x, him.z - me(g).pos.z).toFixed(1)} off, skin at ${strikeAt(g, boss, me(g).pos)!.gap.toFixed(2)}`).toBe(true);
      struck++;
    }
    expect(struck, 'sides of eight from which it stopped him').toBeGreaterThanOrEqual(hasStance(g, boss) || key === 'yog_sothoth' ? 2 : 4); // (he comes in among the globes, too)
  });

  it('he turns to its middle while something of it is before him within his reach, and else to what of it is', () => {
    for (const key of ['the_outsider', 'wilbur_whateley', 'yig', 'hastur', 'nyarlathotep']) {
      const { g, boss } = at(key);
      hush(g, boss);
      stepGame(g, emptyInput());
      put(g, boss, 0, skinAt(g, boss, 0) + 0.1);
      const him = g.ecs.c.transform.get(boss)!.pos;
      const aim = strikeAt(g, boss, me(g).pos)!;
      expect([aim.x, aim.z], `${key}: before it`).toEqual([him.x, him.z]);
    }
    const { g, boss } = at('ghatanothoa'); // about one whose roots lie far out on the ground
    hush(g, boss);
    stepGame(g, emptyInput());
    const him = g.ecs.c.transform.get(boss)!.pos;
    let aside = 0;
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      for (const off of [0.1, -1, -2]) {
        const d = skinAt(g, boss, a) + off;
        const spot = { x: him.x + Math.sin(a) * d, y: 0, z: him.z + Math.cos(a) * d };
        const p = solidParts(g, boss)!;
        if (deepest(p.caps, p.n, spot).deep > 0) continue;
        const aim = strikeAt(g, boss, spot)!;
        if (aim.x === him.x && aim.z === him.z) continue;
        aside++;
        expect(aim.gap, 'what he turns to is within his reach').toBeLessThan(SOLID.reaches + SOLID.keepsTo);
      }
    }
    expect(aside, 'places where he turns to a root beside him').toBeGreaterThan(0);
  });
});

describe('and his fight stays fair', () => {
  it('a wall wins: he is not pressed into one, and what has him against it gives him room', () => {
    for (const key of ['the_outsider', 'yig', 'rhan_tegoth']) {
      const { g, boss } = at(key);
      const c = g.ecs.c;
      const him = c.transform.get(boss)!;
      const skin = skinAt(g, boss, 0);
      put(g, boss, 0, skin + 0.1);
      const wall = him.pos.z + Math.cos(him.yaw) * (skin + 0.1 + PLAYER.radius + 0.05);
      const side = Math.sign(Math.cos(him.yaw)) || 1;
      const [near, past] = [wall, wall + side * 2];
      g.world.colliders = [{ kind: 'box', min: { x: him.pos.x - 20, y: -1, z: Math.min(near, past) }, max: { x: him.pos.x + 20, y: 8, z: Math.max(near, past) } }];
      const br = c.brain.get(boss)!;
      for (let f = 0; f < 240; f++) {
        Object.assign(c.health.get(g.player.id)!, { hp: 1e9, max: 1e9 });
        br.cooldown = 1e6;
        br.def = { ...br.def, params: { ...br.def.params, range: [0, 0] } }; // it comes on at him, and does not stop at its own distance
        stepGame(g, emptyInput());
        expect((wall - me(g).pos.z) * side, `${key}: in the wall`).toBeGreaterThan(PLAYER.radius - 0.02);
      }
      const p = solidParts(g, boss)!;
      expect(deepest(p.caps, p.n, me(g).pos).deep, `${key}: pressed between it and the wall`).toBeLessThan(0.15);
    }
  });

  it('a roll goes through a thin limb while nothing can touch it, and a walk does not', () => {
    for (const key of ['yig', 'shub_niggurath', 'rhan_tegoth']) {
      const crosses = (roll: boolean): { past: number; deep: number } => {
        const { g, boss } = at(key);
        for (let [f, free] = [0, false]; f < 240 && !free; f++) { // (till one of its limbs lies so that he can come at it: it stirs as it stands)
          hush(g, boss);
          free = f >= 30 && !!limbOf(g, boss);
          if (free) freeze(g, boss);
          stepGame(g, emptyInput());
        }
        const limb = limbOf(g, boss)!;
        expect(limb, `${key}: no thin limb`).not.toBeNull();
        const t = me(g);
        t.pos = { x: limb.x + limb.ax * OFF, y: 0, z: limb.z + limb.az * OFF };
        t.prev = { ...t.pos };
        let deep = 0;
        for (let f = 0; f < 40; f++) {
          hush(g, boss);
          const go = ahead(g, -limb.ax, -limb.az);
          if (roll && f === 2) go.pressed.dodge = true;
          stepGame(g, go);
          const p = solidParts(g, boss)!;
          deep = Math.max(deep, deepest(p.caps, p.n, t.pos).deep);
        }
        return { past: -((t.pos.x - limb.x) * limb.ax + (t.pos.z - limb.z) * limb.az), deep }; // metres past it, and within it on the way
      };
      const [rolled, walked] = [crosses(true), crosses(false)];
      expect(rolled.past, `${key}: rolled`).toBeGreaterThan(0.3);
      expect(rolled.deep, `${key}: rolled through it, not round it`).toBeGreaterThan(0.2);
      expect(walked.deep, `${key}: walked`).toBeLessThan(DEEP); // (he may have come round the end of it)
    }
  });

  it('a limb that strikes him is a hit, and a lunge at one who stands at its skin does not go by him', () => {
    for (const [key, blow] of [['the_hound', 'hound_pounce'], ['the_outsider', 'outsider_rake'], ['yig', 'yig_strike'], ['father_dagon', 'dagon_arms']] as const) {
      const { g, boss } = at(key);
      hush(g, boss);
      put(g, boss, 0, skinAt(g, boss, 0) + 0.05);
      let hit = false;
      g.events.on('Hit', (e) => void (e.target === g.player.id && e.attacker === boss && (hit = true)));
      through(g, boss, blow, 20, 2, () => {
        hush(g, boss);
        stepGame(g, emptyInput());
      });
      expect(hit, `${key} ${blow}`).toBe(true);
    }
  });

  it('the next blow of a chain finds him: what it turns to is not swept round before it', () => {
    for (const [key, blow, next] of [['yig', 'yig_coils', 'yig_coils_3'], ['medusa_gorgon', 'gorgon_dance', 'gorgon_dance_2']] as const) {
      const missed: number[] = [];
      for (let side = -9; side <= 9; side++) {
        const { g, boss } = at(key);
        hush(g, boss);
        put(g, boss, side * 0.2, skinAt(g, boss, side * 0.2) + 0.05);
        const struck = new Set<string>();
        g.events.on('Hit', (e) => void (e.target === g.player.id && e.attacker === boss && struck.add(g.ecs.c.actor.get(boss)!.move!)));
        startMove(g.ecs.c.actor.get(boss)!, blow);
        for (let f = 0; f < 200; f++) {
          hush(g, boss);
          stepGame(g, emptyInput());
        }
        if (!struck.has(next)) missed.push(side);
      }
      expect(missed, `${key}: ${next} went by him from these sides`).toEqual([]);
    }
  });

  it('a colossus still lets him in under it, and a part over his head does not touch him', () => {
    for (const { key } of FIGHTS) {
      const { g, boss } = at(key);
      if (!hasStance(g, boss)) continue;
      hush(g, boss);
      freeze(g, boss);
      put(g, boss, 0, 0);
      const was = { ...me(g).pos };
      for (let f = 0; f < 60; f++) {
        hush(g, boss);
        stepGame(g, emptyInput());
      }
      expect(Math.hypot(me(g).pos.x - was.x, me(g).pos.z - was.z), key).toBeLessThan(0.3);
      const p = solidParts(g, boss)!;
      let over = 0;
      for (let i = 0; i < p.n; i++) if (Math.hypot(p.caps[i * 7] - was.x, p.caps[i * 7 + 2] - was.z) < p.caps[i * 7 + 6]) over++;
      expect(over, `${key}: nothing of it is over him`).toBeGreaterThan(0);
    }
  });

  it('one that is set down on him, or comes up under him, moves him out of it at a walk', () => {
    for (const key of ['yig', 'the_outsider', 'bokrug']) {
      const { g, boss } = at(key);
      hush(g, boss);
      put(g, boss, 0, 0);
      let [was, f] = [{ ...me(g).pos }, 0];
      for (; f < 400; f++) {
        hush(g, boss);
        stepGame(g, emptyInput());
        expect(Math.hypot(me(g).pos.x - was.x, me(g).pos.z - was.z), key).toBeLessThanOrEqual(PUSHED);
        was = { ...me(g).pos };
        const p = solidParts(g, boss)!;
        if (deepest(p.caps, p.n, was).deep < DEEP) break;
      }
      expect(f, `${key}: still in it`).toBeLessThan(400);
    }
  });

  it('who rides is held off by its parts too, and its dead body holds nobody for long', () => {
    const { g, boss } = at('yig');
    const p = solidParts(g, boss)!;
    const [x, z] = [(p.caps[0] + p.caps[3]) / 2, (p.caps[2] + p.caps[5]) / 2];
    const out = partsPush(g, boss, x, 0, z, 0.6, 2.2)!;
    expect(out).not.toBeNull();
    for (let i = 0; i < p.n; i++) expect(depthIn(p.caps, i * 7, x + out.x, 0, z + out.z, 0.6, 2.2)).toBeLessThan(DEEP);
    const a = g.ecs.c.actor.get(boss)!;
    startMove(a, 'death');
    expect(isSolid(g, boss)).toBe(true);
    a.frame = a.moves.death.frames;
    expect(isSolid(g, boss)).toBe(false);
  });

  it('who plays beside him is held off as he is, and a scene holds nobody', () => {
    const { g, boss } = at('yig');
    hush(g, boss);
    joinCompanion(g);
    const id = g.coop!.seat.id;
    const c = g.ecs.c;
    const a = Math.PI / 2;
    put(g, boss, a + 0.4, skinAt(g, boss, a + 0.4) + 3);
    const [him, them] = [c.transform.get(boss)!, c.transform.get(id)!];
    const far = skinAt(g, boss, a) + 0.4;
    them.pos = { x: him.pos.x + Math.sin(him.yaw + a) * far, y: 0, z: him.pos.z + Math.cos(him.yaw + a) * far };
    them.prev = { ...them.pos };
    freeze(g, boss);
    const inOf = (): number => {
      const p = solidParts(g, boss)!;
      return deepest(p.caps, p.n, them.pos).deep;
    };
    for (let f = 0; f < 90; f++) {
      hush(g, boss);
      g.coop!.input = ahead(g, him.pos.x - them.pos.x, him.pos.z - them.pos.z);
      stepGame(g, emptyInput());
      expect(inOf(), `frame ${f}`).toBeLessThan(DEEP);
    }
    expect(Math.hypot(them.pos.x - him.pos.x, them.pos.z - him.pos.z), 'he came up to it').toBeLessThan(far);
    put(g, boss, 0, 0);
    g.cutscene = { id: 'test', frame: 0 } as unknown as Game['cutscene'];
    const was = { ...me(g).pos };
    solidSystem(g);
    expect([me(g).pos.x, me(g).pos.z], 'in a scene').toEqual([was.x, was.z]);
  });

  it('a limb that becomes solid about him, when its blow is over, eases him out of it, and does not jolt him', () => {
    for (const key of ['azathoth', 'cthulhu', 'shub_niggurath', 'ghatanothoa', 'tsathoggua', 'father_dagon']) {
      const { g, boss } = at(key);
      g.ecs.c.brain.delete(boss);
      Object.assign(g.ecs.c.mover.get(boss)!, { vx: 0, vz: 0 }); // (with nobody to tell it otherwise it would walk on at the pace it had, and what walks at him bears him before it: 2027-01-02)
      stand(g, boss);
      hush(g, boss);
      stepGame(g, emptyInput());
      freeze(g, boss);
      let deep = 0;
      for (let k = 0; k < 40; k++) {
        put(g, boss, 0, skinAt(g, boss, 0) + 3);
        for (let f = 0; f < 15; f++) stepGame(g, emptyInput()); // (clear of it, he comes to rest)
        put(g, boss, k * 2.399963, skinAt(g, boss, k * 2.399963) * Math.sqrt((k + 0.5) / 40));
        const p = solidParts(g, boss)!;
        const into = deepest(p.caps, p.n, me(g).pos).deep;
        if (into < 0.5) continue;
        deep++;
        let pace = 0;
        for (let f = 0; f < 20; f++) {
          hush(g, boss);
          const was = { ...me(g).pos };
          stepGame(g, emptyInput());
          const now = Math.hypot(me(g).pos.x - was.x, me(g).pos.z - was.z);
          expect(now - pace, `${key}, ${k}, ${into.toFixed(1)} deep, frame ${f}`).toBeLessThan(SOLID.ramp * (1 + SOLID.deeper) + 0.005);
          pace = now;
        }
      }
      expect(deep, `${key}: nowhere to stand within it`).toBeGreaterThan(2);
    }
  });
});
