/**
 * What tools/care_shots.mjs plays in the page: Zadok Allen's night on the North Wharf brought to a moment, and on from there a little at a time (docs/IN_YOUR_CARE.md 4.3). Everything
 * of the game's is the page's own (the tool leaves `src/` where it is); whoever plays is the bots' (tests/nightBots.ts).
 */

import { distXZ, yawOf, type XZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { WHARF } from '../src/data/careNight';
import { careOf } from '../src/data/careFolk';
import { LIGHT_VIEW } from '../src/render/worldLights';
import { answer, openAsks } from '../src/systems/answers';
import { beginCare, careAction } from '../src/systems/care';
import { comers } from '../src/systems/careFoes';
import { nightNow, nightParts, snores, type Hour } from '../src/systems/careNight';
import { teleport } from '../src/systems/checkpoints';
import type { Game, Transform } from '../src/systems/components';
import { strike } from '../src/systems/combat';
import { spotAt } from '../src/systems/careWalk';
import { stepGame } from '../src/systems/game';
import { talk } from '../src/systems/npcs';
import { nightPlayer } from '../tests/nightBots';

const w = window as unknown as { game: Game; world: { update(x: number, z: number, ms: number): void }; fxlab: { pass(seconds: number): void } };
const g = w.game;
const c = g.ecs.c;
const at = (e: number): XZ => c.transform.get(e)!.pos;

export interface Take {
  /** Brings it to where the first picture is taken. */
  start(): Promise<void>;
  frames: number;
  every: number; // seconds between them
  /** Something done between two pictures, `i` counting from 1. */
  then?(i: number): void;
  /** What the player does meanwhile: nothing, holds the button down, walks on, or fights as one who has learnt it. */
  hand?: 'holds' | 'walks' | 'fights';
  film?: boolean; // it runs by the page's own clock (a scene of the cinema's)
}

let button = false;
let written: Set<string> | null = null; // what was written before the first night
let home: Transform | undefined; // where he stands by day
let walks = false;
let bot: ReturnType<typeof nightPlayer> | null = null;

/** A step of the world, the button held or not. */
function step(): void {
  c.health.get(g.player.id)!.hp = c.health.get(g.player.id)!.max;
  if (bot) {
    bot.step();
    return;
  }
  const f = emptyInput();
  if (button) f.held.interact = true;
  if (walks) f.moveZ = 0.55;
  stepGame(g, f);
}

let since = 0;
/** ...and at every sixth of them the page has its turn: the bodies are posed, and find their way from one thing to the next as they would. */
async function stepped(): Promise<void> {
  step();
  if (++since < 6) return;
  w.fxlab.pass(since / 60);
  since = 0;
  await new Promise((done) => requestAnimationFrame(done));
}

export async function go(seconds: number): Promise<void> {
  for (let i = 0; i < Math.round(seconds * 60); i++) await stepped();
}
async function until(what: string, when: () => boolean, most = 200, each?: () => void): Promise<void> {
  for (let i = 0; i < most * 60; i++) {
    if (when()) return;
    each?.();
    await stepped();
  }
  throw new Error(`it did not come to that: ${what} (${nightNow(g)?.hour}, ${g.care?.trouble}, ${g.care?.minute})`);
}

/** He stands at `x`, `z`, looks to `to`, and the camera a little past him. */
export function stand(x: number, z: number, to: XZ, off = 0.17, pitch = 0.12): void {
  const yaw = yawOf(to.x - x, to.z - z);
  teleport(g, { x, z, yaw });
  g.player.peace = null;
  Object.assign(g.camera, { yaw: yaw + off, prevYaw: yaw + off, pitch, prevPitch: pitch });
  w.world.update(x, z, 300000);
}

async function begins(): Promise<void> {
  bot = null;
  [button, walks] = [false, false];
  const o = g.overworld!;
  if (written) { // (another night: nothing of the one before is written)
    nightParts(g);
    for (const [e, id] of [...c.npc]) if (id === 'zadok') g.ecs.despawn(e);
    if (g.care && c.transform.has(g.care.e)) g.ecs.despawn(g.care.e);
    delete g.care;
    o.told.clear();
    for (const key of written) o.told.add(key);
  } else {
    written = new Set(o.told);
    home = structuredClone(c.transform.get([...c.npc].find(([, id]) => id === 'zadok')![0])!);
  }
  if (![...c.npc.values()].includes('zadok')) {
    const e = g.ecs.spawn();
    c.transform.set(e, structuredClone(home!));
    c.body.set(e, { radius: 0.35, height: 1.8, aimHeight: 1.5, fixed: true });
    c.model.set(e, 'npc:zadok');
    c.npc.set(e, 'zadok');
  }
  o.met.add('zadok');
  teleport(g, { x: 1000, z: 830, yaw: 0 });
  await go(0.5);
  if (!beginCare(g, 'zadok')) throw new Error('he is in nobody\'s care');
  await go(0.7);
  stand(1041.3, 858.4, WHARF.lies);
  await go(0.1);
  careAction(g)?.run();
  await until('he sleeps', () => snores(g), 60);
}

/** What the man at the shore end is told, without the talk's own frame, which the page would open and keep open. */
function says(reply: string): void {
  const row = openAsks(g, 'civil_man').rows.find((r) => r.id === reply);
  if (!row) throw new Error(`he cannot be told: ${reply}`);
  answer(g, 'civil_man', row);
  g.player.listening = null;
}
const enough = (): void => {
  for (const x of comers(g).values()) if (!x.idle && x.does !== 'hat' && x.does !== 'goes') c.health.get(x.e)!.hp = 0.5;
};
const to = (hour: Hour): Promise<void> => until(hour, () => nightNow(g)!.hour === hour, 200, enough);
const him = (): XZ => at(g.care!.e);

async function answered(): Promise<void> {
  await begins();
  stand(1036, 857.4, WHARF.lies);
  await until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands');
  says('asleep');
  g.player.listening = null;
}
const wanter = (): number => g.care!.wanter ?? [...comers(g).values()][0]!.e;
const nearHim = (d: number): boolean => g.care!.wanter !== undefined && distXZ(at(wanter()), him()) < d;

async function hauled(): Promise<void> {
  await answered();
  await to('apron');
  stand(1038.4, 859, { x: 1044.6, z: 858 }, 0.05, 0.2);
  await until('they have him by the heels', () => nightNow(g)!.heels !== null);
  stand(1038.4, 859, { x: 1044.6, z: 858 }, 0.05, 0.2);
}
async function minute(): Promise<void> {
  await hauled();
  await until('his minute', () => g.care!.minute !== null);
}
async function lostNow(): Promise<void> {
  await minute();
  g.care!.minute = 0.05;
  await until('it is over', () => g.care?.over === 'lost');
}

const TAKES: Readonly<Record<string, Take>> = {
  /** The man at the shore end, hat in hand; he is answered, puts it on, and goes. */
  civil: {
    async start() {
      await begins();
      stand(1036, 857.4, WHARF.lies);
      await until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands');
      stand(1030.6, 857.6, WHARF.shore, 0.2);
      await go(1.2);
    },
    frames: 9, every: 0.7,
    then: (i) => void (i === 2 && (says('asleep'), (g.player.listening = null))),
  },
  /** ...as one sees him from the sleeper's side. */
  far: { async start() { await begins(); stand(1036, 857.4, WHARF.lies); await until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands'); stand(1040.5, 857.7, WHARF.shore, 0.1, 0.05); await go(1); }, frames: 2, every: 2 },
  /** ...and in the talk, with the words. */
  talk: { async start() { await begins(); stand(1036, 857.4, WHARF.lies); await until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands'); stand(1029, 857.8, WHARF.shore, 0.2); await go(0.6); talk(g, 'civil_man'); }, frames: 2, every: 1, film: true },
  /** The wharf on any other night: what the place looks like by itself. */
  plain: { async start() { stand(1030.6, 857.6, WHARF.shore, 0.2); await go(4); }, frames: 3, every: 1.5 },
  /** He, the sleeper and the lamp. */
  sleeper: { async start() { await begins(); stand(1037.6, 857.5, { x: 1044, z: 858.2 }, 0.12, 0.1); await go(1); }, frames: 3, every: 1.55 },
  /** One comes who looks at the sleeper. */
  looks: { async start() { await answered(); await to('apron'); stand(1039.4, 859.2, { x: 1043.4, z: 858.4 }, 0.1, 0.16); await until('one is near him', () => nearHim(4.2)); }, frames: 12, every: 0.42 },
  /** The third comes up out of the water, and the lamp goes out. */
  dark: { async start() { await answered(); await to('three'); stand(1038.6, 857.8, { x: 1045.4, z: 857.6 }, 0.12, 0.1); await until('one comes up', () => [...nightNow(g)!.climbs.values()].some((t) => t >= 0)); }, frames: 12, every: 0.4 },
  /** As it is played: the three of them. */
  three: { async start() { await answered(); await to('three'); stand(1040.6, 857.6, { x: 1030, z: 858 }, 0.12, 0.1); bot = nightPlayer(g, { manner: 'learns', seed: 4 }); await until('they are here', () => [...comers(g).values()].some((x) => distXZ(at(x.e), at(g.player.id)) < 4)); }, frames: 15, every: 0.7, hand: 'fights' },
  /** One who has had enough picks up his hat, and goes home. */
  hat: {
    async start() {
      await answered();
      await to('apron');
      await until('one is near him', () => nearHim(4.6));
      const e = wanter();
      const p = at(e);
      stand(p.x + 2.6, p.z + 0.7, p, 0.25, 0.14);
      c.health.get(e)!.hp = 0.5;
      strike(g, g.player.id, e, { damage: 1, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false });
    },
    frames: 12, every: 0.32,
  },
  hauled: { start: hauled, frames: 12, every: 0.45 },
  minute: { async start() { await minute(); await go(6); }, frames: 6, every: 0.8 },
  /** A hand is held out to him, and they let go. */
  hand: { async start() { await minute(); await go(3); stand(him().x - 0.9, him().z - 1.1, him(), 0.5, 0.22); button = true; }, frames: 12, every: 0.55, then: (i) => void (button = i < 6) },
  /** The sea has him. */
  lost: { start: lostNow, frames: 9, every: 0.25 },
  /** The planks afterwards. */
  after: {
    async start() {
      await lostNow();
      await go(20);
      const spot = spotAt(careOf('zadok')!.lost.at!)!;
      stand(spot.x - 2.6, spot.z - 0.6, spot, 0.12, 0.24);
      await go(2);
    },
    frames: 2, every: 1,
  },
  /** At a lamp of the town: the investigator, and what he throws. */
  town: { async start() { await lostNow(); await go(20); stand(1003, 853, { x: 990, z: 850 }); await go(1); }, frames: 1, every: 1 },
  shadow: { async start() { byLamp(); await go(0.6); }, frames: 3, every: 0.8 }, // (after `town`: the lamps are those that are drawn)
  shadow_walks: { async start() { byLamp(); walks = true; }, frames: 9, every: 0.3 },
  /** He is given up, and one looks at the sea. */
  sea: { async start() { await begins(); stand(1036, 857.4, WHARF.lies); await until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands'); stand(1028.7, 857.9, WHARF.shore, 0.2); await go(0.4); says('the_water'); g.player.listening = null; }, frames: 12, every: 1.1, film: true },
};

/** Beside the nearest lamp that is lit, two metres from it. */
function byLamp(): void {
  const me = at(g.player.id);
  const lamp = LIGHT_VIEW.seen.filter((l) => l.s.kind === 'lamp' || l.s.kind === 'torch' || l.s.kind === 'fire').sort((a, b) => distXZ(a.s, me) - distXZ(b.s, me))[0];
  if (!lamp) throw new Error(`no lamp: ${LIGHT_VIEW.seen.map((l) => l.s.kind).join()}`);
  stand(lamp.s.x - 1.9, lamp.s.z - 1.2, { x: lamp.s.x - 6, z: lamp.s.z - 3 }, 0.3, 0.3);
}

export const names = (): string[] => Object.keys(TAKES);
export const take = (name: string): Take => TAKES[name]!;
/** Between two pictures. */
export function on(name: string, i: number): void {
  TAKES[name]!.then?.(i);
}
export const isOver = (): string => JSON.stringify({ hour: nightNow(g)?.hour, trouble: g.care?.trouble, minute: g.care?.minute, over: g.care?.over, cut: g.cutscene });
