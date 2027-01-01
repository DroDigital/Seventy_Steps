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
import { stepGame } from '../src/systems/game';
import { shapeOf } from '../src/systems/hurtParts';
import { hasStance } from '../src/systems/stance';
import { isSolid, partsPush } from '../src/systems/solid';
import { solidParts, THIN, type SolidParts } from '../src/systems/solidPose';
import { actsOf, ahead, deepest, depthIn, FIGHTS, hush, put, set, skinAt, through } from './solidMeasure';

const at = (key: string): ReturnType<typeof set> => {
  const f = FIGHTS.find((x) => x.key === key)!;
  return set(f.id, f.variant);
};
const me = (g: Game) => g.ecs.c.transform.get(g.player.id)!;
/** It is in no move of its own: what `hush` lets it end. */
const stand = (g: Game, boss: number): void => void Object.assign(g.ecs.c.actor.get(boss)!, { move: null, frame: 0 });
const DEEP = 0.06; // metres he may be within a part for a moment, as one comes into him
const PUSHED = SOLID.give * (1 + SOLID.deeper) + SOLID.bears + 1e-6; // metres a frame: the most a part that comes into him moves him
const FASTEST = SOLID.give * (1 + SOLID.deeper) + SOLID.ram; // metres a frame: as a body throws itself at him in a blow
const LONG = 30; // frames: what comes at him faster than he may be moved has been by, or has him out of it, in less
const KEYS = FIGHTS.map((f) => f.key);

describe('every part of every horror is solid to the investigator', () => {
  it.each(KEYS)('%s: no way into it from any side, standing or on the run', (key) => {
    const { g, boss } = at(key);
    const him = g.ecs.c.transform.get(boss)!;
    for (let side = 0; side < 8; side++) {
      hush(g, boss);
      stand(g, boss);
      put(g, boss, (side / 8) * Math.PI * 2, skinAt(g, boss, (side / 8) * Math.PI * 2) + 0.6);
      let [spell, longest] = [0, 0]; // frames on end that a part that has come to him is well within him
      for (let f = 0; f < 70; f++) {
        hush(g, boss);
        const was = { ...me(g).pos };
        const go = ahead(g, him.pos.x - was.x, him.pos.z - was.z);
        go.held.dodge = side % 2 === 0; // (held: he runs)
        stepGame(g, go);
        const p = solidParts(g, boss)!;
        const now = me(g).pos;
        const [before, after] = [deepest(p.caps, p.n, was).deep, deepest(p.caps, p.n, now).deep]; // where the parts stand now: what is between the two is his own doing
        expect(after, `side ${side}, frame ${f}: he has gone further into it`).toBeLessThan(Math.max(DEEP, before + 0.02));
        spell = after > 0.15 ? spell + 1 : 0;
        longest = Math.max(longest, spell);
      }
      expect(longest, `side ${side}: frames on end in a part that has come to him`).toBeLessThan(LONG);
    }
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
      if (deep === 0) expect(moved, `${k}: stood clear`).toBeLessThan(0.03); // (a part that breathes may have come to him in that step)
      expect(moved, `${k}`).toBeLessThanOrEqual(PUSHED);
    }
    for (let k = 0; k < 5; k++) { // straight out, and where something is in the way round it to one side
      hush(g, boss);
      put(g, boss, k * 2.399963, Math.min(wide, 14) * Math.sqrt((k + 0.5) / 5));
      const him = c.transform.get(boss)!;
      const away = Math.atan2(me(g).pos.x - him.pos.x, me(g).pos.z - him.pos.z); // (as he stands now: it turns to him as he goes)
      const from = Math.hypot(me(g).pos.x - him.pos.x, me(g).pos.z - him.pos.z);
      const most = Math.ceil((((wide + 1 - from) * 3) / PLAYER.walkSpeed) * 60) + 300;
      let f = 0;
      let out = false;
      for (; f < most && !out; f++) {
        hush(g, boss);
        const yaw = away + ([0, 1, 2, -1, -2][Math.floor(f / 70) % 5]) * 0.8;
        stepGame(g, ahead(g, Math.sin(yaw), Math.cos(yaw)));
        out = Math.hypot(me(g).pos.x - him.pos.x, me(g).pos.z - him.pos.z) > wide + 0.5;
      }
      expect(out, `${k}: not out of it after ${most} frames, from ${from.toFixed(1)} of ${wide.toFixed(1)} metres`).toBe(true);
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
      let most = 0;
      through(g, boss, act, 30, 6, () => {
        hush(g, boss);
        const thrown = c.shove.has(g.player.id);
        const pulled = !!moveDef(c.actor.get(boss)!)?.pull;
        const was = { ...me(g).pos };
        stepGame(g, emptyInput());
        const went = Math.hypot(me(g).pos.x - was.x, me(g).pos.z - was.z);
        if (!thrown && !pulled && !c.shove.has(g.player.id) && went < 3) most = Math.max(most, went);
      });
      expect(most, act).toBeLessThanOrEqual(FASTEST + 0.02);
    }
  });
});

/** A thin limb of `id` low enough to stop a man, its middle over the ground and the way across it. */
function limbOf(g: Game, boss: number): { x: number; z: number; ax: number; az: number; i: number } | null {
  const p = solidParts(g, boss) as SolidParts;
  let best: { x: number; z: number; ax: number; az: number; i: number } | null = null;
  let far = 0;
  for (let i = 0; i < p.n; i++) {
    const o = i * 7;
    const [x, y, z] = [(p.caps[o] + p.caps[o + 3]) / 2, (p.caps[o + 1] + p.caps[o + 4]) / 2, (p.caps[o + 2] + p.caps[o + 5]) / 2];
    const out = Math.hypot(x - p.x, z - p.z);
    if (!(p.kind[i] & THIN) || y - p.y > 1.2 || out < far) continue;
    const [dx, dz] = [p.caps[o + 3] - p.caps[o], p.caps[o + 5] - p.caps[o + 2]];
    const long = Math.hypot(dx, dz);
    if (long < 0.05) continue;
    [best, far] = [{ x, z, ax: dz / long, az: -dx / long, i }, out];
  }
  return best;
}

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
      const crosses = (roll: boolean): number => {
        const { g, boss } = at(key);
        hush(g, boss);
        stepGame(g, emptyInput());
        const limb = limbOf(g, boss)!;
        expect(limb, `${key}: no thin limb`).not.toBeNull();
        const t = me(g);
        t.pos = { x: limb.x + limb.ax * 1.1, y: 0, z: limb.z + limb.az * 1.1 };
        t.prev = { ...t.pos };
        for (let f = 0; f < 40; f++) {
          hush(g, boss);
          const go = ahead(g, -limb.ax, -limb.az);
          if (roll && f === 2) go.pressed.dodge = true;
          stepGame(g, go);
        }
        return -((t.pos.x - limb.x) * limb.ax + (t.pos.z - limb.z) * limb.az); // metres past it
      };
      expect(crosses(true), `${key}: rolled`).toBeGreaterThan(0.3);
      expect(crosses(false), `${key}: walked`).toBeLessThan(0);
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

  it('a colossus still lets him in under it, and a part over his head does not touch him', () => {
    for (const { key } of FIGHTS) {
      const { g, boss } = at(key);
      if (!hasStance(g, boss)) continue;
      hush(g, boss);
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
});
