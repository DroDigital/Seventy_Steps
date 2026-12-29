/**
 * What tools/care_shots.mjs plays in the page: Zadok Allen's night on the North Wharf brought to a moment, and on from there a little at a time (docs/IN_YOUR_CARE.md 4.3). Everything
 * of the game's is the page's own (the tool leaves `src/` where it is); whoever plays is the bots' (tests/nightBots.ts).
 */

import { distXZ, yawOf, type XZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { WHARF } from '../src/data/careNight';
import { careOf } from '../src/data/careFolk';
import { LIGHT_VIEW } from '../src/render/worldLights';
import { beginCare, careAction } from '../src/systems/care';
import { comers } from '../src/systems/careFoes';
import { nightNow, nightParts, snores, type Hour } from '../src/systems/careNight';
import { teleport } from '../src/systems/checkpoints';
import type { Game, Transform } from '../src/systems/components';
import { strike } from '../src/systems/combat';
import { spotAt } from '../src/systems/careWalk';
import { stepGame } from '../src/systems/game';
import { talk } from '../src/systems/npcs';
import { nightPlayer, speak } from '../tests/nightBots';

const w = window as unknown as { game: Game; world: { update(x: number, z: number, ms: number): void }; fxlab: { skip(s: number): void } };
const g = w.game;
const c = g.ecs.c;
const at = (e: number): XZ => c.transform.get(e)!.pos;

export interface Take {
  /** Brings it to where the first picture is taken. */
  start(): void;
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

export function go(seconds: number): void {
  for (let i = 0; i < Math.round(seconds * 60); i++) step();
}
function until(what: string, when: () => boolean, most = 200, each?: () => void): void {
  for (let i = 0; i < most * 60; i++) {
    if (when()) return;
    each?.();
    step();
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

function begins(): void {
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
  for (let i = 0; i < 30; i++) step();
  if (!beginCare(g, 'zadok')) throw new Error('he is in nobody\'s care');
  for (let i = 0; i < 40; i++) step();
  stand(1041.3, 858.4, WHARF.lies);
  for (let i = 0; i < 6; i++) step();
  careAction(g)?.run();
  until('he sleeps', () => snores(g), 60);
}

const enough = (): void => {
  for (const x of comers(g).values()) if (!x.idle && x.does !== 'hat' && x.does !== 'goes') c.health.get(x.e)!.hp = 0.5;
};
const to = (hour: Hour): void => until(hour, () => nightNow(g)!.hour === hour, 200, enough);
const him = (): XZ => at(g.care!.e);

function answered(): void {
  begins();
  stand(1036, 857.4, WHARF.lies);
  until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands');
  speak(g, 'asleep');
  g.player.listening = null;
}
const wanter = (): number => g.care!.wanter ?? [...comers(g).values()][0]!.e;
const nearHim = (d: number): boolean => g.care!.wanter !== undefined && distXZ(at(wanter()), him()) < d;

function hauled(): void {
  answered();
  to('apron');
  stand(1038.4, 859, { x: 1044.6, z: 858 }, 0.05, 0.2);
  until('they have him by the heels', () => nightNow(g)!.heels !== null);
  stand(1038.4, 859, { x: 1044.6, z: 858 }, 0.05, 0.2);
}
function minute(): void {
  hauled();
  until('his minute', () => g.care!.minute !== null);
}
function lostNow(): void {
  minute();
  g.care!.minute = 0.05;
  until('it is over', () => g.care?.over === 'lost');
}

const TAKES: Readonly<Record<string, Take>> = {
  /** The man at the shore end, hat in hand; he is answered, puts it on, and goes. */
  civil: {
    start() {
      begins();
      stand(1036, 857.4, WHARF.lies);
      until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands');
      stand(1030.6, 857.6, WHARF.shore, 0.2);
      go(1.2);
    },
    frames: 9, every: 0.7,
    then: (i) => void (i === 2 && (speak(g, 'asleep'), (g.player.listening = null))),
  },
  /** ...as one sees him from the sleeper's side. */
  far: { start() { begins(); stand(1036, 857.4, WHARF.lies); until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands'); stand(1040.5, 857.7, WHARF.shore, 0.1, 0.05); go(1); }, frames: 2, every: 2 },
  /** ...and in the talk, with the words. */
  talk: { start() { begins(); stand(1036, 857.4, WHARF.lies); until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands'); stand(1029, 857.8, WHARF.shore, 0.2); go(0.6); talk(g, 'civil_man'); }, frames: 2, every: 1, film: true },
  /** He, the sleeper and the lamp. */
  sleeper: { start() { begins(); stand(1037.6, 857.5, { x: 1044, z: 858.2 }, 0.12, 0.1); go(1); }, frames: 3, every: 1.55 },
  /** One comes who looks at the sleeper. */
  looks: { start() { answered(); to('apron'); stand(1039.4, 859.2, { x: 1043.4, z: 858.4 }, 0.1, 0.16); until('one is near him', () => nearHim(4.2)); }, frames: 12, every: 0.42 },
  /** The third comes up out of the water, and the lamp goes out. */
  dark: { start() { answered(); to('three'); stand(1038.6, 857.8, { x: 1045.4, z: 857.6 }, 0.12, 0.1); until('one comes up', () => [...nightNow(g)!.climbs.values()].some((t) => t >= 0)); }, frames: 12, every: 0.4 },
  /** As it is played: the three of them. */
  three: { start() { answered(); to('three'); stand(1040.6, 857.6, { x: 1030, z: 858 }, 0.12, 0.1); bot = nightPlayer(g, { manner: 'learns', seed: 4 }); until('they are here', () => [...comers(g).values()].some((x) => distXZ(at(x.e), at(g.player.id)) < 4)); }, frames: 15, every: 0.7, hand: 'fights' },
  /** One who has had enough picks up his hat, and goes home. */
  hat: {
    start() {
      answered();
      to('apron');
      until('one is near him', () => nearHim(4.6));
      const e = wanter();
      const p = at(e);
      stand(p.x + 2.6, p.z + 0.7, p, 0.25, 0.14);
      c.health.get(e)!.hp = 0.5;
      strike(g, g.player.id, e, { damage: 1, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false });
    },
    frames: 12, every: 0.32,
  },
  hauled: { start: hauled, frames: 12, every: 0.45 },
  minute: { start() { minute(); go(6); }, frames: 6, every: 0.8 },
  /** A hand is held out to him, and they let go. */
  hand: { start() { minute(); go(3); stand(him().x - 0.9, him().z - 1.1, him(), 0.5, 0.22); button = true; }, frames: 12, every: 0.55, then: (i) => void (button = i < 6) },
  /** The sea has him. */
  lost: { start: lostNow, frames: 9, every: 0.25 },
  /** The planks afterwards. */
  after: {
    start() {
      lostNow();
      go(20);
      const spot = spotAt(careOf('zadok')!.lost.at!)!;
      stand(spot.x - 2.6, spot.z - 0.6, spot, 0.12, 0.24);
      go(2);
    },
    frames: 2, every: 1,
  },
  /** At a lamp of the town: the investigator, and what he throws. */
  town: { start() { lostNow(); go(20); stand(1003, 853, { x: 990, z: 850 }); go(1); }, frames: 1, every: 1 },
  shadow: { start() { byLamp(); go(0.6); }, frames: 3, every: 0.8 }, // (after `town`: the lamps are those that are drawn)
  shadow_walks: { start() { byLamp(); walks = true; }, frames: 9, every: 0.3 },
  /** He is given up, and one looks at the sea. */
  sea: { start() { begins(); stand(1036, 857.4, WHARF.lies); until('the man at the shore end', () => nightNow(g)!.civil?.does === 'stands'); stand(1028.7, 857.9, WHARF.shore, 0.2); go(0.4); speak(g, 'the_water'); g.player.listening = null; }, frames: 12, every: 1.1, film: true },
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
