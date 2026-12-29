/**
 * Every road that the quests of somebody in one's care go by (docs/IN_YOUR_CARE.md 4; the builders' plan 5, numbers 3 and 7), walked by the stick
 * with somebody beside one: there and back, by one and by two; never stuck for long, never set down in sight, never standing in a doorway. And at
 * every fifth second of each: he dies, rides, travels, saves and loads, goes sixty metres off; afterwards there is one of them, at the last halt,
 * well, and nobody is lost.
 *
 * Of the seven only the surveyor's file has its road yet. The others are walked with somebody made up, along what the page names and the ground
 * already has: Mr. Casey's from Gilman's to the branch station, Nathaniel Peaslee's from the camp to the trapdoor (he leads), B-67's from the
 * vault to the sign, and old Mr. Ward's out of the catacombs. Zadok's is the wharf (tests/care.test.ts), and Zann's is no road.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { distXZ, yawOf, type XZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { careOf, CARES } from '../src/data/careFolk';
import type { Care, CareSpot } from '../src/data/careFolk/types';
import { CARE_WALK } from '../src/data/careWalk';
import { MOUNT_QUEST } from '../src/data/mounts';
import { QUESTS } from '../src/data/quests';
import { beginCare, careOpen, careStill, wakeCare } from '../src/systems/care';
import { isLost } from '../src/systems/careKept';
import { newGait, setCare, spotAt } from '../src/systems/careWalk';
import { teleport } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { riseAt } from '../src/systems/death';
import { createWorldGame, stepGame } from '../src/systems/game';
import { toggleMount } from '../src/systems/mounts';
import { npcEntity } from '../src/systems/npcs';
import { parseSave, snapshot } from '../src/systems/save';
import { accompany, toward, walker, wayBetween, type Went } from './careBots';
import { slay } from './worldHelpers';

const SURVEYOR = careOf('surveyor')!;
const mid = (id: string, from: CareSpot, end: CareSpot, more: Partial<Care> = {}): Care => ({
  ...SURVEYOR, id: 'casey', who: 'peaslee', sender: null, quest: 'till_the_tide_turns', halts: [{ id, at: from, rise: from }], end, ...more,
});
/** The roads, by the page's own places. */
const ROADS: Record<string, { care: Care; by?: readonly CareSpot[] }> = {
  'the blasted heath': { care: SURVEYOR },
  "Gilman's to the branch station": { care: mid('gilman', { poi: 'innsmouth_gilman', spot: [6, 0] }, { poi: 'innsmouth_branch_station', spot: [8, 0] }) },
  'the camp to the trapdoor': { care: mid('camp', { sign: 'pnakotus_camp', off: [3, 0] }, { poi: 'pnakotus_trapdoor', spot: [4, 0] }) },
  'the vault to the pitch': { care: mid('vault', { poi: 'yuggoth_cylinder_vault', spot: [7, 0] }, { sign: 'yuggoth_pitch', off: [0, 2] }) },
  'the catacombs to the cellar': {
    care: mid('pens', { room: 'curwen_catacombs/pens', off: [0, 0] }, { room: 'curwen_catacombs/cellar', off: [0, 0] }),
    by: [{ room: 'curwen_catacombs/crypt', off: [0, 0] }],
  },
};
beforeAll(() => void (CARES as Care[]).push(mid('', SURVEYOR.end, SURVEYOR.end)));
afterAll(() => void (CARES as Care[]).pop());

const me = (g: Game) => g.ecs.c.transform.get(g.player.id)!;
const them = (g: Game) => g.ecs.c.transform.get(g.care!.e)!;

function quiet(g: Game): void {
  for (const id of g.overworld!.alive.keys()) g.overworld!.killed.add(id);
  for (const e of g.overworld!.alive.values()) g.ecs.despawn(e);
  g.overworld!.alive.clear();
}

const ways = new Map<string, XZ[]>();
/** The way over the ground from its first halt to its end, by its halts. */
function wayOf(g: Game, name: string): XZ[] {
  const { care, by = [] } = ROADS[name]!;
  const at = [care.halts[0].rise, ...care.halts.slice(1).map((h) => h.at), ...by, care.end].map((s) => spotAt(s));
  if (!ways.has(name)) {
    const out: XZ[] = [];
    for (let i = 1; i < at.length; i++) {
      const leg = at[i - 1] && at[i] ? wayBetween(g, at[i - 1]!, at[i]!) : null;
      if (!leg) throw new Error(`${name}: no way from ${JSON.stringify(at[i - 1])} to ${JSON.stringify(at[i])}`);
      out.push(...leg);
    }
    ways.set(name, out);
  }
  return ways.get(name)!;
}

/** He stands at the beginning of `way`, with them beside him, and it has begun. */
function set(name: string, back = false): { g: Game; way: XZ[]; care: Care } {
  const { care } = ROADS[name]!;
  if (care.id === 'casey') (CARES as Care[])[CARES.length - 1] = back ? { ...care, halts: [{ id: 'back', at: care.end, rise: care.end }], end: care.halts[0].at } : care;
  const g = createWorldGame();
  g.overworld!.slain.add('boss:curwen_pit_thing'); // (the hall of the pit lies on that road, and there is a wall of fog before it while its horror lives)
  const way = back ? [...wayOf(g, name)].reverse() : wayOf(g, name);
  teleport(g, { ...way[0]!, yaw: yawOf(way[2]!.x - way[0]!.x, way[2]!.z - way[0]!.z) });
  quiet(g);
  for (let i = 0; i < 20; i++) stepGame(g, emptyInput());
  expect(beginCare(g, care.id), name).toBe(true);
  setCare(g, g.care!.e, { ...way[1]!, yaw: 0 });
  if (back && care.id !== 'casey') g.care!.halt = care.halts.length - 1; // (nobody is walked back to the well: only whether it can be walked)
  return { g, way, care: careOf(care.id)! };
}

function sound(name: string, w: Went): void {
  const said = `${name}: ${JSON.stringify(w, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v))}`;
  if (process.env.CARE_SAY) console.log(said);
  expect(w.stuck, said).toBeLessThanOrEqual(2);
  expect(w.seen, said).toBe(0);
  expect(w.doors, said).toBeLessThan(0.6);
  expect(w.top, said).toBeLessThan(CARE_WALK.catches + 0.2);
  expect(w.jerk, said).toBeLessThan(1.2);
  expect(w.far, said).toBeLessThan(10);
  expect(w.still, said).toBeLessThan(1); // (they were with him all the way, and not asleep at the beginning of it)
  expect(w.seconds, said).toBeGreaterThan(8);
}

describe.each(Object.keys(ROADS))('%s', (name) => {
  it('there, with one', () => {
    const { g, way, care } = set(name);
    const w = accompany(g, walker(g, way, 'learns'), { before: (n) => void (n % 30 === 0 && quiet(g)) });
    sound(name, w);
    expect(w.there || g.care?.over === 'kept' || !careOpen(g), JSON.stringify(w)).toBe(true);
    expect(isLost(g, care.id)).toBe(false);
  }, 300000);

  it('and back, with two at the screen, the second going on ahead and falling behind', () => {
    const { g, way } = set(name, true);
    expect(joinCompanion(g)).toBe(true);
    const w = accompany(g, walker(g, way, 'learns'), {
      before: (n) => {
        if (n % 30 === 0) quiet(g);
        const [a, b] = [me(g).pos, g.ecs.c.transform.get(g.coop!.seat.id)!.pos];
        const ahead = way[Math.min(way.length - 1, way.findIndex((p) => distXZ(p, a) < 1.6) + (n % 600 < 300 ? 5 : 0))] ?? a;
        g.coop!.input = distXZ(ahead, b) > 1 ? { ...emptyInput(), ...toward(g, ahead.x - b.x, ahead.z - b.z) } : emptyInput();
      },
    });
    sound(`${name}, back`, w);
  }, 300000);

  it('at every fifth second of it he falls, rides, travels, loads, or goes sixty metres off: one of them, at the last halt, well, and nobody lost', () => {
    const { g: first, way, care } = set(name);
    const every = Math.round(5 * 4.2);
    let g = first;
    g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST]!.stages.length);
    for (let k = every, n = 0; k < way.length - 3; k += every, n++) {
      for (const what of ['dies', 'rides', 'travels', 'loads', 'goes']) {
        const at = way[k]!;
        wakeCare(g);
        g.player.peace = null;
        teleport(g, { ...at, yaw: 0 });
        newGait(g);
        setCare(g, g.care!.e, { ...way[k - 2]!, yaw: 0 });
        g.care!.doing = 'follows';
        g.care!.trouble = 1;
        quiet(g);
        stepGame(g, emptyInput());
        const where = `${name}, ${k} m, ${what}`;
        if (g.care!.over || !careOpen(g)) throw new Error(`${where}: it has ended (${g.care!.over})`);
        const halt = spotAt(care.halts[g.care!.halt]!.at)!;
        if (what === 'dies') {
          slay(g, npcEntity(g, 'zadok')!);
          for (let i = 0; i < 400 && careStill(g) !== 'asleep'; i++) stepGame(g, emptyInput());
          riseAt(g, 'candle');
        } else if (what === 'rides') {
          if (!toggleMount(g)) continue; // (nobody summons a horse in a cellar)
          const was = { ...them(g).pos };
          for (let i = 0; i < 60; i++) stepGame(g, emptyInput());
          expect([careStill(g), g.care!.trouble], where).toEqual(['saddle', 1]);
          expect(distXZ(was, them(g).pos), where).toBeLessThan(0.8);
          toggleMount(g);
          stepGame(g, emptyInput());
          expect(g.care!.asleep, where).toBe(false); // (he is down again beside them, and on they go)
          continue;
        } else if (what === 'travels') {
          teleport(g, g.player.checkpoint);
          g.events.emit('Travelled', { via: 'sign', to: g.overworld!.sign, name: '' });
        } else if (what === 'loads') {
          g = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
          g.overworld!.quests.set(MOUNT_QUEST, QUESTS[MOUNT_QUEST]!.stages.length);
        } else {
          const to = way.find((p) => distXZ(p, at) > 60) ?? { x: at.x + 60, z: at.z };
          teleport(g, { ...to, yaw: 0 });
          for (let i = 0; i < 40; i++) stepGame(g, emptyInput());
          expect(g.care!.trouble, where).toBeLessThanOrEqual(1); // (it stands where it stood, until they are in cover: there they are well)
          teleport(g, { x: 0, z: 0, yaw: 0 });
          for (let i = 0; i < 40; i++) stepGame(g, emptyInput());
        }
        stepGame(g, emptyInput());
        expect(g.care, where).toBeDefined();
        expect([g.care!.asleep, g.care!.trouble, g.care!.minute, g.care!.wanter, isLost(g, care.id)], where).toEqual([true, 0, null, undefined, false]);
        expect(distXZ(them(g).pos, halt), where).toBeLessThan(0.3);
        expect([...g.ecs.c.npc.values()].filter((id) => id === care.who), where).toHaveLength(0);
      }
    }
  }, 300000);
});
