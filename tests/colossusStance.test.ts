/**
 * Among a colossus's legs (systems/stance.ts, 2026-12-07): a colossus with a model is struck only at its parts, and keeps the
 * investigator off its shins and feet only, so he may stand between and under them; a foot that comes down on him slides him
 * out gathering pace, no faster than STANCE.give a frame, or up to twice that from deep within it (2026-12-31: docs/BOSS_SOLID.md); two colossi still keep their radii apart; one who strikes at it turns to its nearest part; and no blow of the sea pair leaves the ground
 * under the body safe.
 */
import { describe, expect, it } from 'vitest';
import { STANCE } from '../src/data/bossTuning';
import { DEEP_MOVES } from '../src/data/bossMovesDeep';
import { DREAM_MOVES } from '../src/data/bossMovesDream';
import { SOLID } from '../src/data/solidTuning';
import { emptyInput } from '../src/core/input';
import { PLAYER } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { spawnCreature } from '../src/systems/creatures';
import { stepGame } from '../src/systems/game';
import { setLock } from '../src/systems/lockOn';
import { partsPush } from '../src/systems/solid';
import { hasStance, stancePush, strikeAt } from '../src/systems/stance';
import { yawOf, wrapAngle } from '../src/core/geom';
import { bossGame, engage } from './bossHelpers';
import { clearFor } from './botHelpers';
import { place, press } from './helpers';

const SEA = ['father_dagon', 'mother_hydra'] as const;
const STANCED = [...SEA, 'colossus_pyramids', 'cthulhu'] as const;
const MOVES = { ...DREAM_MOVES, ...DEEP_MOVES };
const ROARS = ['dagon_bellow', 'cthulhu_call'];

/** The colossus still and brainless, the investigator put at (x, z) in its frame (z its front). */
function under(id: string, x: number, z: number) {
  const bg = bossGame(id, undefined, 30);
  const { g, boss } = bg;
  clearFor(g, boss); // (nor its pillars and its low walls: a body as wide as Cthulhu's finds no place among them)
  const c = g.ecs.c;
  const tr = c.transform.get(boss)!;
  const [s, co] = [Math.sin(tr.yaw), Math.cos(tr.yaw)];
  place(g, g.player.id, tr.pos.x + x * co + z * s, tr.pos.z - x * s + z * co, tr.yaw + Math.PI);
  const local = () => {
    const p = c.transform.get(g.player.id)!.pos;
    const [dx, dz] = [p.x - tr.pos.x, p.z - tr.pos.z];
    return { x: dx * co - dz * s, z: dx * s + dz * co };
  };
  return { ...bg, local };
}

describe('a colossus with a model lets the investigator in among its legs', () => {
  it('is a colossus of the sea pair, the Sphinx Colossus or Cthulhu, and no smaller body nor a colossus without a model', () => {
    for (const id of STANCED) expect(hasStance(bossGame(id).g, bossGame(id).boss), id).toBe(true);
    for (const id of ['deep_one', 'ghatanothoa', 'dr_munoz']) {
      const { g, boss } = bossGame(id);
      expect(hasStance(g, boss), id).toBe(false);
    }
  });

  it('leaves him where he stands under its belly and between its feet, well inside its radius', () => {
    for (const id of STANCED) {
      for (const [x, z] of [[0, 0], [0, 1.2], [0, -1.2]]) {
        const { g, boss, local } = under(id, x, z);
        g.ecs.c.brain.delete(boss);
        for (let f = 0; f < 30; f++) stepGame(g, emptyInput());
        const at = local();
        expect(Math.hypot(at.x - x, at.z - z), `${id} (${x}, ${z})`).toBeLessThan(0.01);
        expect(Math.hypot(at.x, at.z), id).toBeLessThan(g.ecs.c.body.get(boss)!.radius);
      }
    }
  });

  it('slides him out of a foot or forepaw he is put in, gathering to STANCE.give a frame and from deep within it up to twice that, until no leg holds him', () => {
    const feet: Record<(typeof STANCED)[number], [number, number]> = {
      father_dagon: [2.1, -0.3],
      mother_hydra: [2.1, -0.3],
      colossus_pyramids: [2.3, 3.2],
      cthulhu: [5.8, -1.5],
    };
    for (const id of STANCED) {
      const [fx, fz] = feet[id];
      const { g, boss } = under(id, fx, fz);
      g.ecs.c.brain.delete(boss);
      const me = () => ({ ...g.ecs.c.transform.get(g.player.id)!.pos });
      expect(stancePush(g, boss, me(), PLAYER.radius, PLAYER.height), id).not.toBeNull();
      let [worst, pace] = [0, 0];
      for (let f = 0; f < 40; f++) {
        const was = me();
        stepGame(g, emptyInput());
        const now = Math.hypot(me().x - was.x, me().z - was.z);
        expect(now - pace, `${id}, frame ${f}: no jolt`).toBeLessThan(0.05);
        worst = Math.max(worst, pace = now);
      }
      expect(worst, id).toBeLessThanOrEqual(STANCE.give * (1 + SOLID.deeper) + 1e-6);
      expect(worst, id).toBeGreaterThan(0);
      const left = partsPush(g, boss, me().x, me().y, me().z, PLAYER.radius, PLAYER.height); // (what holds him now: `stancePush`, which counts a leg's round end over his head or under his feet, keeps the other creatures out)
      expect(Math.hypot(left?.x ?? 0, left?.z ?? 0), id).toBeLessThan(0.01);
    }
  });

  it('keeps two colossi their radii apart', () => {
    const { g, boss } = bossGame(SEA[0], undefined, 30);
    clearFor(g, boss);
    place(g, boss, -2, 0, 0);
    const hydra = spawnCreature(g, SEA[1], { x: 2, z: 0, yaw: 0 })!;
    for (const id of [boss, hydra]) g.ecs.c.brain.delete(id);
    for (let f = 0; f < 120; f++) stepGame(g, emptyInput());
    const [a, b] = [g.ecs.c.transform.get(boss)!.pos, g.ecs.c.transform.get(hydra)!.pos];
    const want = g.ecs.c.body.get(boss)!.radius + g.ecs.c.body.get(hydra)!.radius;
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(want - 0.05);
  });
});

/** The colossus engaged on him standing still under it, `blow` started (or none), run to its end and 150 frames on (or `frames`): the blows that landed on him, and the mind he lost. */
function struck(id: string, blow: string | null, frames = Infinity) {
  const bg = under(id, 0, 0);
  const { g, boss } = bg;
  engage(bg);
  const c = g.ecs.c;
  const me = c.health.get(g.player.id)!;
  me.hp = me.max = 1e9;
  const sane = g.mind.sanity;
  let hits = 0;
  g.events.on('Hit', (e) => void (e.target === g.player.id && hits++));
  const a = c.actor.get(boss)!;
  if (blow) startMove(a, blow);
  else Object.assign(a, { move: null, frame: 0 }); // (not the blow it chose as it was engaged)
  let f = 0;
  for (let after = 0; f < Math.min(600, frames) && after < 150; f++) {
    c.brain.get(boss)!.cooldown = 1e9; // no other blow
    if (a.move === null) after++;
    stepGame(g, emptyInput());
  }
  return { hits, lost: sane - g.mind.sanity, frames: f };
}

describe('one who strikes at it turns to its nearest part (2026-12-07)', () => {
  it('a locked swing among its legs or beside a forepaw turns to the part nearest the blade, not the empty middle, and lands; a smaller body\'s nearest part is its axis', () => {
    const spots: Record<(typeof STANCED)[number], [number, number]> = {
      father_dagon: [2.4, 2.4],
      mother_hydra: [2.4, 2.4],
      colossus_pyramids: [1.0, 2.6],
      cthulhu: [2.6, 1.5],
    };
    for (const id of STANCED) {
      const [sx, sz] = spots[id];
      const { g, boss } = under(id, sx, sz);
      g.ecs.c.brain.delete(boss);
      setLock(g, boss);
      const me = g.ecs.c.transform.get(g.player.id)!;
      const aim = strikeAt(g, boss, me.pos)!;
      const centre = g.ecs.c.transform.get(boss)!.pos;
      expect(Math.abs(wrapAngle(yawOf(aim.x - me.pos.x, aim.z - me.pos.z) - yawOf(centre.x - me.pos.x, centre.z - me.pos.z))), id).toBeGreaterThan(0.3); // not toward the middle
      let hits = 0;
      g.events.on('Hit', (e) => void (e.attacker === g.player.id && e.target === boss && hits++));
      stepGame(g, press('light'));
      for (let f = 0; f < 40; f++) {
        if (f === 2) expect(Math.abs(wrapAngle(me.yaw - yawOf(aim.x - me.pos.x, aim.z - me.pos.z))), id).toBeLessThan(0.1);
        stepGame(g, emptyInput());
      }
      expect(hits, id).toBeGreaterThan(0);
    }
    const { g, boss } = bossGame('dr_munoz');
    const at = g.ecs.c.transform.get(boss)!.pos;
    const aim = strikeAt(g, boss, { x: at.x, y: at.y, z: at.z + 2 })!;
    expect([aim.x, aim.z]).toEqual([at.x, at.z]);
  });
});

describe('under the body is no safe spot', () => {
  const cases = STANCED.flatMap((id) => Object.keys(MOVES[id]).filter((m) => !/_2$|_burst$/.test(m)).map((m) => [id, m] as const));
  it.each(cases)('%s: %s reaches him standing under it', (id, blow) => {
    const got = struck(id, blow);
    if (!ROARS.includes(blow)) return void expect(got.hits, blow).toBeGreaterThan(0);
    expect(got.lost, blow).toBeGreaterThan(struck(id, null, got.frames).lost + 3); // a roar takes the mind, not a Hit: more than its presence alone takes there
  });
});
