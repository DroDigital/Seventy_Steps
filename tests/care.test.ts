/**
 * Somebody in the investigator's care (docs/IN_YOUR_CARE.md 2, 5 and 6.5; src/systems/{care,careWalk}.ts): it begins with a held answer and with
 * nothing else; they go beside him and are never in his way; whatever makes him unable to help them is a pause; and nobody is lost by a fall, a
 * journey, a load, or by being left.
 *
 * Two of them here: the surveyor, at the well in Arkham, as he is; and somebody made up (with old Wingate Peaslee's body, and Mr. Casey's name in
 * the books) on the North Wharf in Innsmouth, which is boards over the water, four metres wide. The roads are tests/careRoads.test.ts.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { distXZ, wrapAngle, yawOf } from '../src/core/geom';
import { emptyInput, type InputFrame } from '../src/core/input';
import { CARE } from '../src/data/care';
import { CARES, careOf } from '../src/data/careFolk';
import type { Care } from '../src/data/careFolk/types';
import { CARE_WALK } from '../src/data/careWalk';
import { MOUNT_QUEST } from '../src/data/mounts';
import { careKey } from '../src/data/outsideKeys';
import { QUESTS } from '../src/data/quests';
import { answer, openAsks, openQuestion, repliesOf } from '../src/systems/answers';
import { beginCare, careAction, careAwake, careCandles, careFar, careFewer, careLead, careStill, endCare, inCare, setDown, wakeCare } from '../src/systems/care';
import { careAsked, careOpen, isKept, isLost } from '../src/systems/careKept';
import { clearWay, narrow, setCare, spotAt } from '../src/systems/careWalk';
import { rest, teleport, travel } from '../src/systems/checkpoints';
import type { CareState, Game } from '../src/systems/components';
import { joinCompanion } from '../src/systems/coop';
import { riseAt } from '../src/systems/death';
import { createWorldGame, stepGame } from '../src/systems/game';
import type { CareChange } from '../src/systems/gameEvents';
import { toggleMount } from '../src/systems/mounts';
import { npcEntity, talk } from '../src/systems/npcs';
import { parseSave, snapshot } from '../src/systems/save';
import { standing } from '../src/systems/placeFolk';
import { toward, walker, wayBetween } from './careBots';
import { press } from './helpers';
import { slay } from './worldHelpers';

const SURVEYOR = careOf('surveyor')!;
/** Nobody of the tales: the boards of the wharf, and a man to go along them. */
const MADE_UP: Care = {
  ...SURVEYOR,
  id: 'casey',
  who: 'peaslee',
  sender: null,
  quest: 'till_the_tide_turns',
  halts: [
    { id: 'head', at: { sign: 'innsmouth_reef', off: [82, 122] }, rise: { sign: 'innsmouth_reef', off: [80, 122.6] }, candle: true },
    { id: 'shore', at: { sign: 'innsmouth_reef', off: [62, 122] }, rise: { sign: 'innsmouth_reef', off: [60, 123] }, candle: true },
  ],
  end: { sign: 'innsmouth_reef', off: [44, 122] },
};
beforeAll(() => void (CARES as Care[]).push(MADE_UP));
afterAll(() => void (CARES as Care[]).pop());

const me = (g: Game) => g.ecs.c.transform.get(g.player.id)!;
const them = (g: Game) => g.ecs.c.transform.get(g.care!.e)!;
const gap = (g: Game): number => distXZ(me(g).pos, them(g).pos);

/** No foe of the land has a say in what is proved here. */
function quiet(g: Game): void {
  for (const id of g.overworld!.alive.keys()) g.overworld!.killed.add(id);
  for (const [, e] of g.overworld!.alive) g.ecs.despawn(e);
  g.overworld!.alive.clear();
}
const wait = (g: Game, seconds: number, f: InputFrame = emptyInput()): void => {
  for (let i = 0; i < seconds * 60; i++) {
    stepGame(g, f);
    if (i % 30 === 0) quiet(g);
  }
};

function changes(g: Game): CareChange[] {
  const out: CareChange[] = [];
  g.events.on('Care', (e) => out.push(e.change));
  return out;
}

/** At the well, two steps before him, and he is not in anybody's care yet. */
function atWell(): Game {
  const g = createWorldGame();
  const at = spotAt(SURVEYOR.halts[0].at)!;
  teleport(g, { ...spotAt(SURVEYOR.halts[0].rise)!, yaw: 0 });
  me(g).yaw = yawOf(at.x - me(g).pos.x, at.z - me(g).pos.z);
  quiet(g);
  wait(g, 1);
  return g;
}

/** On the wharf with somebody made up beside one, awake. */
function onWharf(): { g: Game; care: CareState } {
  const g = createWorldGame();
  teleport(g, spotAt(MADE_UP.halts[0].rise)!);
  quiet(g);
  wait(g, 0.5);
  expect(beginCare(g, 'casey')).toBe(true);
  setCare(g, g.care!.e, spotAt(MADE_UP.halts[0].at)!);
  return { g, care: g.care! };
}

/** One turns to them, comes within reach, and presses once. */
function pressBeside(g: Game): string | null {
  const [a, b] = [me(g), them(g)];
  if (gap(g) > 2) {
    const d = gap(g);
    teleport(g, { x: b.pos.x + ((a.pos.x - b.pos.x) / d) * 1.5, z: b.pos.z + ((a.pos.z - b.pos.z) / d) * 1.5, yaw: 0 });
  }
  a.yaw = a.prevYaw = yawOf(b.pos.x - a.pos.x, b.pos.z - a.pos.z);
  g.ecs.c.mover.get(g.player.id)!.face = null;
  const act = careAction(g);
  stepGame(g, press('interact'));
  return act?.label ?? null;
}

/** Everything of them that could be otherwise. */
const trace = (g: Game, who: string): string => {
  const e = [...standing(g)].find(([, id]) => id === who)?.[0];
  const at = e !== undefined ? g.ecs.c.transform.get(e)?.pos : undefined;
  return JSON.stringify([e, at && [at.x.toFixed(3), at.y.toFixed(3), at.z.toFixed(3)], [...g.overworld!.told].filter((k) => k.includes(who)).sort(), careOpen(g), !!g.care]);
};

describe('it begins with an answer, and with nothing else', () => {
  it('two minutes of standing, walking, striking and shooting about him leave him exactly as he was', () => {
    const g = atWell();
    const was = trace(g, 'surveyor');
    expect(was).toContain('false]');
    const at = spotAt(SURVEYOR.halts[0].at)!;
    for (let i = 0; i < (process.env.CARE_LONG ? 600 : 120) * 60; i++) { // (CARE_LONG=1: the ten minutes of the page)
      const f = emptyInput();
      const p = me(g).pos;
      const s = i / 60;
      if (s > 20) { // round him, and at him
        const a = s * 0.6;
        Object.assign(f, toward(g, at.x + Math.sin(a) * 3 - p.x, at.z + Math.cos(a) * 3 - p.z));
        if (i % 45 === 0) f.pressed.light = f.held.light = true;
        if (i % 200 === 0) f.pressed.shoot = f.held.shoot = true;
        if (i % 170 === 0) f.pressed.dodge = f.held.dodge = true;
      }
      stepGame(g, f);
      if (i % 30 === 0) quiet(g);
    }
    expect(trace(g, 'surveyor')).toBe(was);
    expect(g.care).toBeUndefined();
  }, 240000);

  it('the held answer takes him into it, there and then, and his quest with him; and nobody can be asked for twice', () => {
    const g = atWell();
    talk(g, 'surveyor'); // (whom one has not spoken with asks for nothing)
    g.player.listening = null;
    const said = changes(g);
    const q = openQuestion(g, 'surveyor')!;
    const row = openAsks(g, 'surveyor').rows.find((r) => r.kind === 'reply')!;
    expect(row.held).toBe(true); // (never by one press too many)
    expect(repliesOf(g, 'surveyor', q)[0]!.cares).toBe('surveyor');
    answer(g, 'surveyor', row);
    expect(g.care?.id).toBe('surveyor');
    expect(careAsked(g, 'surveyor')).toBe(true);
    expect(careOpen(g)).toBe('surveyor');
    expect(QUESTS[SURVEYOR.quest]).toBeDefined();
    expect(g.overworld!.quests.has(SURVEYOR.quest)).toBe(true);
    expect(said).toEqual(['begun']);
    expect(g.ecs.c.npc.has(g.care!.e)).toBe(false); // (a press beside him is a word on the way now)
    expect(beginCare(g, 'casey')).toBe(false); // one at a time
    expect(g.care?.id).toBe('surveyor');
  });

  it('is nothing at all while nobody is: no state, and no chance drawn', () => {
    const g = createWorldGame();
    let drawn = 0;
    const rng = g.rng;
    wait(g, 0.1);
    expect(g.care).toBeUndefined();
    expect(careStill(g)).toBeNull();
    expect(careAwake(g)).toBe(false);
    expect(careAction(g)).toBeNull();
    // ...and beside somebody nothing is drawn either: whatever is random is dealt as if they were not there
    beginCare(g, 'casey');
    const at = me(g).pos;
    setCare(g, g.care!.e, { x: at.x + 2, z: at.z, yaw: 0 });
    g.rng = () => (drawn++, rng());
    const before = drawn;
    for (let i = 0; i < 5; i++) careStill(g);
    expect(drawn).toBe(before);
  });
});

describe('beside him', () => {
  it('they come along the wharf at a walk, a little behind his shoulder, out of the middle of the picture, and never over the edge', () => {
    const { g } = onWharf();
    const out = spotAt(MADE_UP.end)!;
    const w = walker(g, wayBetween(g, me(g).pos, out)!, 'learns');
    let [seen, middle, far, top, n] = [0, 0, 0, 0, 0];
    while (g.care && !g.care.over && n++ < 60 * 40) {
      stepGame(g, w.step());
      if (n % 30 === 0) quiet(g);
      if (!g.care || g.care.over) break;
      const tr = them(g);
      top = Math.max(top, distXZ(tr.pos, tr.prev) * 60);
      far = Math.max(far, gap(g));
      expect(tr.pos.y).toBeGreaterThan(g.world.ground(tr.pos.x, tr.pos.z) - 0.6);
      if (n < 120) continue;
      const cam = g.camera;
      const [dx, dz] = [tr.pos.x - cam.pos.x, tr.pos.z - cam.pos.z];
      const along = dx * Math.sin(cam.yaw) + dz * Math.cos(cam.yaw);
      const across = Math.abs(dz * Math.sin(cam.yaw) - dx * Math.cos(cam.yaw));
      seen++;
      if (along > 0.4 && across / along < 0.12) middle++;
    }
    expect(isKept(g, 'casey')).toBe(true);
    expect(top).toBeLessThan(CARE_WALK.catches + 0.15); // nobody of sixty is made to sprint
    expect(far).toBeLessThan(9); // (they sat down for a moment on the shore, and he went straight on)
    expect(middle / Math.max(1, seen)).toBeLessThan(0.15);
  }, 120000);

  it('one press has them wait, and one has them come', () => {
    const { g, care } = onWharf();
    const said = changes(g);
    wait(g, 3);
    expect(pressBeside(g)).toBe('wait here');
    expect(care.doing).toBe('waits');
    const at = { ...them(g).pos };
    const p = me(g).pos;
    for (let i = 0; i < 200; i++) stepGame(g, { ...emptyInput(), ...toward(g, spotAt(MADE_UP.end)!.x - p.x, spotAt(MADE_UP.end)!.z - p.z) });
    expect(distXZ(them(g).pos, at)).toBeLessThan(1.6); // (a step aside at the most)
    expect(gap(g)).toBeGreaterThan(5);
    expect(pressBeside(g)).toBe('come');
    expect(care.doing).toBe('follows');
    expect(said).toEqual(['waits', 'comes']);
  }, 60000);

  it('their trouble may take them off, at its own pace; and in their minute they stay where it has come to that', () => {
    const { g, care } = onWharf();
    wait(g, 2);
    const to = spotAt({ sign: 'innsmouth_reef', off: [70, 122] })!;
    care.drawn = { ...to, pace: 1.1 };
    let top = 0;
    for (let i = 0; i < 60 * 14; i++) {
      stepGame(g, emptyInput());
      top = Math.max(top, distXZ(them(g).pos, them(g).prev) * 60);
    }
    expect(distXZ(them(g).pos, to)).toBeLessThan(0.3);
    expect(top).toBeLessThan(1.3);
    delete care.drawn;
    care.minute = 40;
    wait(g, 3);
    expect(distXZ(them(g).pos, to)).toBeLessThan(0.3);
    care.minute = null;
    wait(g, 6);
    expect(gap(g)).toBeLessThan(3.5); // mended: they come after him
  }, 60000);

  it('he can walk through them in the end, and they are never pressed off their feet', () => {
    const { g, care } = onWharf();
    wait(g, 1);
    care.doing = 'waits';
    let through = false;
    const goal = { x: them(g).pos.x * 2 - me(g).pos.x, z: them(g).pos.z * 2 - me(g).pos.z };
    for (let i = 0; i < 240 && !through; i++) {
      stepGame(g, { ...emptyInput(), ...toward(g, goal.x - me(g).pos.x, goal.z - me(g).pos.z) });
      through = distXZ(me(g).pos, goal) < 0.8;
    }
    expect(through).toBe(true);
  }, 60000);

  it('they stand when he stands, and nobody turns on the spot for a man who only looks about him', () => {
    const { g } = onWharf();
    wait(g, 4);
    const at = { ...them(g).pos };
    const yaw = them(g).yaw;
    for (let i = 0; i < 300; i++) stepGame(g, { ...emptyInput(), lookX: Math.sin(i / 20) * 0.05 });
    expect(distXZ(them(g).pos, at)).toBeLessThan(0.05);
    expect(Math.abs(wrapAngle(them(g).yaw - yaw))).toBeLessThan(0.05);
  }, 60000);
});

describe('where they cannot get on', () => {
  it('they are set down on his path behind him, and only when nobody can see it; as long as it can be seen they go on trying', () => {
    const { g, care } = onWharf();
    const far = spotAt({ sign: 'innsmouth_reef', off: [68, 122] })!;
    const start = { ...me(g).pos };
    const w = walker(g, wayBetween(g, start, far)!, 'stares');
    while (!w.there()) stepGame(g, w.step());
    const long = distXZ(start, me(g).pos);
    const out = { x: (me(g).pos.x - start.x) / long, z: (me(g).pos.z - start.z) / long }; // (the way he has come, on past him)
    const sea = { x: me(g).pos.x - out.x * 3 + out.z * 9, z: me(g).pos.z - out.z * 3 - out.x * 9, yaw: 0 }; // (beside the boards, in the water, where no feet go)
    setCare(g, care.e, sea);
    const looks = (at: { x: number; z: number }): InputFrame => ({ ...emptyInput(), lookX: Math.max(-0.05, Math.min(0.05, -wrapAngle(yawOf(at.x - g.camera.pos.x, at.z - g.camera.pos.z) - g.camera.yaw))) });
    expect(clearWay(g, sea, me(g).pos)).toBe(false);
    for (let i = 0; i < 360; i++) stepGame(g, looks(sea));
    expect(distXZ(them(g).pos, sea)).toBeLessThan(1.5); // he looks at them the whole time
    const away = { x: me(g).pos.x + out.x * 60, z: me(g).pos.z + out.z * 60 };
    let n = 0;
    for (; n < 600 && gap(g) > 6; n++) stepGame(g, looks(away));
    expect(gap(g)).toBeLessThan(6);
    expect(clearWay(g, them(g).pos, me(g).pos)).toBe(true);
  }, 60000);
});

describe('one who stays', () => {
  it('goes to where he said he would be by himself, out of sight; there is no word for him on the way, and only one there wakes him', () => {
    const g = createWorldGame();
    const zadok = careOf('zadok')!;
    const home = { ...g.ecs.c.transform.get(npcEntity(g, 'zadok')!)!.pos };
    teleport(g, { x: home.x + 2, z: home.z, yaw: -Math.PI / 2 });
    quiet(g);
    expect(beginCare(g, 'zadok')).toBe(true);
    wait(g, 2);
    expect(distXZ(them(g).pos, home)).toBeLessThan(0.5); // he is looked at
    expect(careAction(g)).toBeNull();
    const pier = spotAt(zadok.halts[0].at)!;
    expect(careLead(g)).toMatchObject({ x: pier.x, z: pier.z });
    teleport(g, { x: home.x - 150, z: home.z, yaw: 0 });
    wait(g, 1);
    expect(distXZ(them(g).pos, pier)).toBeLessThan(0.1);
    expect(g.care!.asleep).toBe(true);
    teleport(g, { ...spotAt(zadok.halts[0].rise)!, yaw: Math.PI / 2 });
    wait(g, 3);
    expect(g.care!.asleep).toBe(true);
    pressBeside(g);
    expect(g.care!.asleep).toBe(false);
    expect(g.care!.doing).toBe('sits');
    wait(g, 5);
    expect(distXZ(them(g).pos, pier)).toBeLessThan(0.3);
    expect(isLost(g, 'zadok')).toBe(false);
  }, 60000);
});

describe('whatever makes him unable to help is a pause', () => {
  /** Their trouble under way, to see that nothing of it moves; and what is done to the game. */
  const PAUSES: Record<string, (g: Game) => void> = {
    talk: (g) => void (g.sheltered = true),
    scene: (g) => void (g.cutscene = true),
    saddle: (g) => void (g.player.mount.active = 'grey'),
    dead: (g) => void (g.ecs.c.health.get(g.player.id)!.hp = 0),
    stolen: (g) => void (g.reality.stolen = 5),
    far: (g) => void (me(g).pos = { ...me(g).pos, x: me(g).pos.x - 60 }),
    asleep: (g) => void (g.care!.asleep = true),
  };
  it('in a talk, a scene, the saddle, a fall, far off, asleep: one question, and it says no', () => {
    const { g } = onWharf();
    expect(careAwake(g)).toBe(true);
    for (const [why, make] of Object.entries(PAUSES)) {
      const { g: h } = { g };
      const kept = { sheltered: h.sheltered, cutscene: h.cutscene, mount: h.player.mount.active, hp: h.ecs.c.health.get(h.player.id)!.hp, stolen: h.reality.stolen, pos: { ...me(h).pos } };
      make(h);
      expect(careAwake(h), why).toBe(false);
      expect(careStill(h), why).toBe(why);
      Object.assign(h, { sheltered: kept.sheltered, cutscene: kept.cutscene });
      h.player.mount.active = kept.mount;
      h.ecs.c.health.get(h.player.id)!.hp = kept.hp;
      h.reality.stolen = kept.stolen;
      me(h).pos = kept.pos;
      h.care!.asleep = false;
      expect(careAwake(h), why).toBe(true);
    }
  });

  it('they call at twenty-five metres, once until he has come back, three times at the most; at forty it sleeps, and only a word wakes it', () => {
    const { g, care } = onWharf();
    const said = changes(g);
    care.doing = 'waits';
    const home = { ...me(g).pos };
    const away = (m: number): void => {
      me(g).pos = { x: them(g).pos.x - m, y: 0, z: them(g).pos.z };
      me(g).pos.y = g.world.ground(me(g).pos.x, me(g).pos.z);
      me(g).prev = { ...me(g).pos };
      wait(g, 1);
    };
    for (let k = 0; k < 5; k++) {
      away(CARE.calls + 2);
      away(CARE.calls + 4);
      away(4);
    }
    expect(said.filter((s) => s === 'calls')).toHaveLength(CARE_WALK.calls);
    expect(care.asleep).toBe(false);
    away(CARE.sleeps + 3);
    expect(care.asleep).toBe(true);
    expect(said.at(-1)).toBe('sleeps');
    const at = { ...them(g).pos };
    away(3);
    wait(g, 5);
    expect(care.asleep).toBe(true); // never by coming near alone
    expect(distXZ(them(g).pos, at)).toBeLessThan(0.05);
    me(g).pos = home;
    expect(pressBeside(g)).toBe('come');
    expect(care.asleep).toBe(false);
    expect(said.at(-1)).toBe('wakes');
    expect(isLost(g, 'casey')).toBe(false);
  }, 60000);

  it('left behind on the way they go back into cover, which is their last halt, when nobody can see it; in their minute they stay as they were left', () => {
    const { g, care } = onWharf();
    setCare(g, care.e, { ...spotAt(MADE_UP.halts[1]!.at)!, yaw: 0 });
    care.doing = 'follows';
    travel(g, 'hub_quad'); // (no sign found: refused) ...so by the feet
    teleport(g, { x: me(g).pos.x - 400, z: me(g).pos.z, yaw: 0 });
    wait(g, 1);
    expect(care.asleep).toBe(true);
    expect(distXZ(them(g).pos, spotAt(MADE_UP.halts[0].at)!)).toBeLessThan(0.1);
    const { g: h, care: c } = onWharf();
    setCare(h, c.e, { ...spotAt(MADE_UP.halts[1]!.at)!, yaw: 0 });
    Object.assign(c, { minute: 31.5, trouble: 3 });
    const at = { ...them(h).pos };
    teleport(h, { x: me(h).pos.x - 400, z: me(h).pos.z, yaw: 0 });
    wait(h, 5);
    expect([c.minute, c.trouble, c.asleep]).toEqual([31.5, 3, true]);
    expect(distXZ(them(h).pos, at)).toBeLessThan(0.05);
  }, 60000);

  it('riding is a pause and is never forbidden, but for what he carries; a rest is a rest, and they sit by; a journey has them at their last halt', () => {
    const { g, care } = onWharf();
    const quest = QUESTS[MOUNT_QUEST]!;
    g.overworld!.quests.set(MOUNT_QUEST, quest.stages.length);
    care.doing = 'carried';
    expect(toggleMount(g)).toBe(false);
    setDown(g);
    expect(care.doing).toBe('waits');
    expect(gap(g)).toBeLessThan(1.5);
    care.doing = 'follows';
    teleport(g, spotAt(MADE_UP.end)!);
    setCare(g, care.e, { ...spotAt({ sign: 'innsmouth_reef', off: [48, 121] })!, yaw: 0 });
    care.halt = 1;
    expect(toggleMount(g)).toBe(true);
    expect(careStill(g)).toBe('saddle');
    toggleMount(g);
    expect(careAwake(g)).toBe(true);
    expect(rest(g, 'innsmouth_reef')).toBe(true);
    expect(careOpen(g)).toBe('casey');
    expect(travel(g, 'innsmouth_reef')).toBe(true);
    expect(care.asleep).toBe(true);
    expect(distXZ(them(g).pos, spotAt(MADE_UP.halts[1]!.at)!)).toBeLessThan(0.1);
    expect(isLost(g, 'casey')).toBe(false);
  });
});

describe('halts', () => {
  it('make all well again, are kept, and leave a light and no more', () => {
    const { g, care } = onWharf();
    const said = changes(g);
    Object.assign(care, { trouble: 2, minute: null, spent: 2, falls: 2 });
    const w = walker(g, wayBetween(g, me(g).pos, spotAt(MADE_UP.halts[1]!.at)!)!, 'stares');
    care.trouble = 0;
    care.spent = 2;
    for (let i = 0; i < 60 * 15 && care.halt === 0; i++) stepGame(g, w.step());
    expect(care.halt).toBe(1);
    expect([care.trouble, care.minute, care.spent, care.falls]).toEqual([0, null, 0, 0]);
    expect(care.doing).toBe('sits');
    expect(g.overworld!.told.has(careKey('casey', 'shore'))).toBe(true);
    expect(careCandles(g)).toHaveLength(2);
    expect(said).toContain('halt');
    expect(careLead(g)?.of).toBe('end');
  }, 60000);

  it('he falls: he may get up beside them, they have brought his Echoes, and nobody is lost, however often it is', () => {
    const { g, care } = onWharf();
    const said = changes(g);
    g.player.ask = true;
    let asked: string | undefined;
    g.events.on('RiseChoice', (e) => void (asked = e.care));
    const killer = npcEntity(g, 'zadok')!;
    const sign = { ...g.player.checkpoint };
    for (let k = 1; k <= 4; k++) {
      wakeCare(g);
      teleport(g, spotAt({ sign: 'innsmouth_reef', off: [66, 122] })!);
      setCare(g, care.e, { ...spotAt({ sign: 'innsmouth_reef', off: [68, 122] })!, yaw: 0 });
      Object.assign(care, { trouble: 3, minute: 12 });
      g.player.echoes = 700 + k;
      g.player.peace = null;
      slay(g, killer);
      for (let i = 0; i < 600 && !g.player.rising; i++) stepGame(g, emptyInput());
      expect(asked).toBe('casey');
      expect(isLost(g, 'casey')).toBe(false);
      riseAt(g, k === 3 ? 'sign' : 'candle');
      expect([care.trouble, care.minute, care.asleep, care.halt]).toEqual([0, null, true, 0]);
      expect(distXZ(them(g).pos, spotAt(MADE_UP.halts[0].at)!)).toBeLessThan(0.1);
      if (k === 3) expect(distXZ(me(g).pos, sign)).toBeLessThan(1);
      else expect(distXZ(me(g).pos, spotAt(MADE_UP.halts[0].rise)!)).toBeLessThan(0.5);
      const drops = [...g.ecs.query('drop')].map((e) => g.ecs.c.transform.get(e)!.pos);
      expect(drops).toHaveLength(1);
      expect(distXZ(drops[0]!, them(g).pos)).toBeLessThan(2); // "You dropped this."
      expect(careFewer(g)).toBe(k >= CARE_WALK.falls ? 1 : 0);
      wait(g, 1);
    }
    expect(said.filter((s) => s === 'fell').length).toBeGreaterThan(0);
    expect(g.ecs.query('drop').length).toBeLessThan(2);
  }, 120000);

  it('loaded, he stands where the save has him, and they sit at the last halt, well, and wait for a word', () => {
    const { g, care } = onWharf();
    g.overworld!.told.add(careKey('casey', 'shore'));
    care.halt = 1;
    Object.assign(care, { trouble: 2, minute: 20 });
    teleport(g, spotAt(MADE_UP.end)!);
    const save = parseSave(JSON.stringify(snapshot(g)))!;
    expect(JSON.stringify(save)).not.toContain('"trouble"');
    const h = createWorldGame({ save });
    expect(h.care?.id).toBe('casey');
    expect([h.care!.halt, h.care!.trouble, h.care!.minute, h.care!.asleep, h.care!.doing]).toEqual([1, 0, null, true, 'sits']);
    expect(distXZ(them(h).pos, spotAt(MADE_UP.halts[1]!.at)!)).toBeLessThan(0.1);
    expect([...h.ecs.c.npc.values()].filter((id) => id === 'peaslee')).toHaveLength(0); // one of him, and it is this one
    wait(h, 3);
    expect(h.care!.asleep).toBe(true);
    pressBeside(h);
    expect(h.care!.asleep).toBe(false);
  });
});

describe('over', () => {
  it('kept: they go home when nobody can see it, are anybody\'s to speak with again, and somebody else may ask', () => {
    const { g, care } = onWharf();
    endCare(g, 'kept');
    endCare(g, 'lost'); // (it has ended)
    expect(isKept(g, 'casey')).toBe(true);
    expect(isLost(g, 'casey')).toBe(false);
    expect(careOpen(g)).toBeNull();
    const e = care.e;
    wait(g, 2);
    expect(inCare(g, e)).toBe(true); // he stands before them: nobody vanishes
    teleport(g, { x: me(g).pos.x - 200, z: me(g).pos.z, yaw: 0 });
    wait(g, 1);
    expect(g.care).toBeUndefined();
    expect(g.ecs.c.npc.get(e)).toBe('peaslee');
    expect(beginCare(g, 'surveyor')).toBe(true);
  });
});

describe("the land's own posts along the way", () => {
  it('stay empty while it is open, are emptied unseen where somebody stood there already, and fill again afterwards, unseen as well', () => {
    const g = createWorldGame();
    const at = { ...spotAt(MADE_UP.halts[1]!.at)!, yaw: 0 };
    teleport(g, at);
    for (let i = 0; i < 40; i++) stepGame(g, emptyInput());
    const near = [...g.overworld!.alive].filter(([, e]) => !g.ecs.c.fight.has(e)).sort(([, a], [, b]) => distXZ(g.ecs.c.transform.get(a)!.pos, at) - distXZ(g.ecs.c.transform.get(b)!.pos, at));
    const [post, other] = [near[0]![0], near[1]![0]];
    const run = (n: number): void => {
      for (let i = 0; i < n; i++) {
        for (const br of g.ecs.c.brain.values()) Object.assign(br, { state: 'idle', target: null, aware: 0 }); // (nobody has seen him: a fight that is on is fought out)
        stepGame(g, emptyInput());
      }
    };
    (MADE_UP as { hush?: readonly string[] }).hush = [post];
    try {
      expect(beginCare(g, 'casey')).toBe(true);
      const far = { ...at, x: at.x - 100 };
      teleport(g, far);
      run(120);
      expect(g.overworld!.alive.has(post)).toBe(false);
      teleport(g, at);
      run(120);
      expect(g.overworld!.alive.has(post)).toBe(false);
      expect(g.overworld!.alive.has(other)).toBe(true);
      endCare(g, 'kept');
      teleport(g, far);
      run(240);
      teleport(g, at);
      run(240);
      expect(g.overworld!.alive.has(post) || g.overworld!.killed.has(post)).toBe(true);
    } finally {
      delete (MADE_UP as { hush?: readonly string[] }).hush;
    }
  }, 60000);
});

describe('two at one screen', () => {
  it('either may give the word, the nearer of the two counts, and it is awake as long as the first lives', () => {
    const { g, care } = onWharf();
    expect(joinCompanion(g)).toBe(true);
    wait(g, 1);
    const mate = g.ecs.c.transform.get(g.coop!.seat.id)!;
    expect(careAwake(g)).toBe(true);
    mate.pos = { ...them(g).pos, x: them(g).pos.x - 1.2 };
    mate.yaw = Math.PI / 2;
    g.coop!.input = press('interact');
    me(g).yaw = -Math.PI / 2; // (and the first looks the other way)
    stepGame(g, emptyInput());
    g.coop!.input = emptyInput();
    expect(care.doing).toBe('waits');
    me(g).pos = { ...me(g).pos, x: them(g).pos.x - 24 };
    expect(careFar(g)).toBeLessThan(2);
    expect(careAwake(g)).toBe(true);
    expect(care.asleep).toBe(false);
    g.ecs.c.health.get(g.player.id)!.hp = 0;
    expect(careStill(g)).toBe('dead');
  });
});

describe('what it says of the ground', () => {
  it('a way over the end of the boards is none, and a doorway is one', () => {
    const g = createWorldGame();
    const [on, off] = [spotAt({ sign: 'innsmouth_reef', off: [82, 122] })!, spotAt({ sign: 'innsmouth_reef', off: [82, 129] })!];
    expect(clearWay(g, on, spotAt({ sign: 'innsmouth_reef', off: [70, 122] })!)).toBe(true);
    expect(clearWay(g, on, off)).toBe(false);
    expect(narrow(g, on, 0)).toBe(false);
  });
});
