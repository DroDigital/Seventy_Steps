/**
 * The moments of the voice (systems/moments.ts; docs/OUTSIDENESS.md 6.1, docs/THE_VOICE.md): each that is not waiting for its cause can come to
 * pass, and does not stand when it is not so; what waits for its cause is never said. Whether a line is so at its moment is the writers' (THE_VOICE.md).
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { yawOf, type XZ } from '../src/core/geom';
import { chalkDeed } from '../src/data/deeds';
import { MOMENT } from '../src/data/influenceTuning';
import { deedKey, RING_KEY, turnedKey } from '../src/data/outsideKeys';
import { MOMENTS, WHISPERS, type Moment } from '../src/data/whispers';
import type { Game } from '../src/systems/components';
import { openQuestion } from '../src/systems/answers';
import { errandName } from '../src/data/errands';
import { createWorldGame } from '../src/systems/game';
import { fromSign, LINES_WAIT, momentStands, pretend, WAITS, watchMoments } from '../src/systems/moments';
import { setStage } from '../src/systems/outsideLever';
import { influenceOf } from '../src/systems/influenceState';
import { openNotebook } from '../src/systems/wrongThings';
import { wouldSay } from '../src/systems/voice';
import { hasLineOfSight } from '../src/world/colliders';
import { worldLayout } from '../src/world/placements';
import { poiSite } from '../src/world/poiSites';
import { realmAt } from '../src/world/worldMap';
import { inDungeon } from '../src/world/terrain';
import { shutInSpot } from '../src/world/shutInAt';

let g: Game;
const me = () => g.ecs.c.transform.get(g.player.id)!;
const mover = () => g.ecs.c.mover.get(g.player.id)!;
const goes = (yaw: number, pace = 4): void => {
  me().yaw = yaw;
  Object.assign(mover(), { vx: Math.sin(yaw) * pace, vz: Math.cos(yaw) * pace });
};
const stands = (): void => void Object.assign(mover(), { vx: 0, vz: 0 });
function put(at: XZ): void {
  me().pos = { x: at.x, y: g.world.ground(at.x, at.z), z: at.z };
  g.overworld!.region = realmAt(at.x, at.z)?.id ?? null;
}
/** So many seconds of it, at the pace it is watched. */
function watch(s: number, each: () => void = () => {}): void {
  for (let i = 0; i < s * 4; i++) {
    g.frame += 15;
    g.overworld!.tally.frames += 15;
    each();
    watchMoments(g);
  }
}
const sign = (id: string) => worldLayout().signs.find((s) => s.id === id)!;
const npc = (who: string): number => [...g.ecs.c.npc].find(([, id]) => id === who)![0];
/** Before somebody, `far` off, on his way to them. */
function before(who: string, far: number): void {
  const t = g.ecs.c.transform.get(npc(who))!;
  const spot = shutInSpot(who);
  const yaw = spot ? spot.house.yaw : t.yaw;
  put({ x: t.pos.x + Math.sin(yaw) * far, z: t.pos.z + Math.cos(yaw) * far });
  goes(yawOf(t.pos.x - me().pos.x, t.pos.z - me().pos.z));
}
const open = { x: 0, z: 0 };

/** How each comes to pass. */
const MAKES: Readonly<Partial<Record<Moment, () => void>>> = {
  long_unrested: () => {
    influenceOf(g).rested = g.overworld!.tally.frames - (MOMENT.unrested + 1) * 60;
    goes(1);
  },
  set_out: () => {
    g.player.kneeling = { x: 0, z: 0 };
    watch(0.5);
    g.player.kneeling = null;
    put({ x: open.x, z: open.z });
    goes(1);
    watch(0.5);
  },
  night_turned: () => pretend(g, 'night_turned', 2),
  rain_coming: () => Object.assign(g.overworld!.weather, { kind: 'clear', want: 'rain', amount: 0 }),
  rain_falls: () => {
    Object.assign(g.overworld!.weather, { kind: 'rain', want: 'rain', amount: 1 });
    watch(MOMENT.rains + 1);
  },
  standing_still: () => {
    g.mind.sanity = 100;
    stands();
    watch(MOMENT.stands + 1);
  },
  in_the_seat: () => {
    Object.assign(g.player.mount, { active: 'automobile', speed: 0 });
    watch(MOMENT.stands + 1);
  },
  at_the_ring: () => {
    g.overworld!.told.add(`${RING_KEY}${Math.round(me().pos.x)},${Math.round(me().pos.z)}`);
    watch(MOMENT.ring.after + 5);
  },
  kill_quicker: () => pretend(g, 'kill_quicker', 2),
  page_closed: () => {
    for (const t of worldLayout().tomes) g.overworld!.read.add(t.name);
    pretend(g, 'page_closed', 2);
  },
  note_written: () => g.events.emit('QuestChanged', { id: 'blackwood_road', title: '', stage: 0, done: false }),
  question_left: () => {
    pretend(g, 'question_left', 3);
    g.events.emit('Talked', { npc: 'peaslee', name: '', title: '', lines: [] });
    watch(0.5);
  },
  stood_by_three: () => pretend(g, 'stood_by_three', MOMENT.stood.from + 10),
  cat_leaves: () => g.events.emit('CatLeft', { at: me().pos }),
  after_loss: () => {
    pretend(g, 'after_loss', MOMENT.loss + 1);
    watch(MOMENT.loss + 1);
  },
  shadow_shown: () => {
    const from = me().pos;
    me().yaw = 0;
    g.lit = (at) => 0.9 - (at.z - from.z) * 0.1; // (a lamp behind him)
  },
  horror_fell: () => {
    const e = g.ecs.spawn();
    g.ecs.c.origin.set(e, 'boss:keziah_mason');
    g.events.emit('Vanquished', { entity: e, name: 'Keziah Mason' });
    watch(MOMENT.horror.from + 5);
  },
  at_place: () => {
    put(poiSite('arkham_blasted_well')!);
    watch(MOMENT.place + 1);
  },
  in_land: () => {
    put(sign('innsmouth_square'));
    watch(MOMENT.land + 2);
  },
  in_house: () => {
    const room = worldLayout().dungeons.find((d) => d.layout.def.id === 'witch_house')!.layout.rooms.map((r) => ({ x: (r.rect.x0 + r.rect.x1) / 2, z: (r.rect.z0 + r.rect.z1) / 2 })).find((at) => {
      put(at);
      return fromSign(g) > MOMENT.house;
    });
    put(room!);
  },
  hidden_near: () => {
    const e = [...g.ecs.c.tome].find(([e]) => !inDungeon(g.ecs.c.transform.get(e)!.pos.x, g.ecs.c.transform.get(e)!.pos.z))![0];
    const at = g.ecs.c.transform.get(e)!.pos;
    put({ x: at.x + 2, z: at.z + 2 });
  },
  hidden_wall: () => {
    const { door, ...p } = worldLayout().pieces.find((q) => q.door && q.seal?.look === 'wall')!;
    put(door!.alongX ? { x: p.x, z: p.z - 3 } : { x: p.x - 3, z: p.z });
    me().pos.y = door!.y;
    me().yaw = door!.alongX ? 0 : Math.PI / 2;
  },
  north_uphill: () => {
    goes(0);
    const y = me().pos.y;
    let n = 0;
    watch(MOMENT.north.seconds + 1, () => void (me().pos.y = y + n++ * 0.05));
  },
  person_ahead: () => before('peaslee', 12),
  door_ahead: () => before('herrero', 12),
  dark_door: () => {
    g.overworld!.told.add(deedKey(chalkDeed('herrero')));
    before('herrero', 9);
  },
  after_asked: () => {
    g.events.emit('QuestChanged', { id: 'cold_room', title: '', stage: 0, done: false });
    before('herrero', 30);
  },
};

/** What is asked of it, where it asks. */
const OF: Readonly<Partial<Record<Moment, string>>> = { at_place: 'arkham_blasted_well', in_land: 'innsmouth', in_house: 'witch_house', horror_fell: 'keziah_mason', person_ahead: 'peaslee', door_ahead: 'herrero', dark_door: 'herrero' };
/** Those that take more than a line to bring about: each has its own below, or came to pass in the journeys that were walked (the report of 2 January 2027). */
const BY_WALKING: readonly Moment[] = ['sky_open', 'turned_southeast', 'under_the_pole', 'carrying', 'question_ahead', 'after_talk', 'he_waits'];

beforeEach(() => {
  g = createWorldGame({ seed: 3 });
  setStage(g, 1);
  const s = sign('arkham_streets');
  Object.assign(open, { x: s.x + 30, z: s.z + 30 });
  put(open);
  influenceOf(g);
  openNotebook(g);
  watch(0.5);
});

describe('the moments of the voice (docs/THE_VOICE.md)', () => {
  it.each(Object.keys(MAKES) as Moment[])('%s does not stand of itself, and comes to pass', (moment) => {
    if (!['night_turned', 'hidden_near'].includes(moment)) expect(momentStands(g, moment, OF[moment])).toBe(false);
    MAKES[moment]!();
    expect(momentStands(g, moment, OF[moment])).toBe(true);
  });

  it('leaves none out: each can be brought about, is watched for elsewhere, or waits for its cause', () => {
    const all = (Object.keys(MOMENTS) as Moment[]).filter((m) => !(m in MAKES) && !(m in WAITS) && !BY_WALKING.includes(m));
    expect(all).toEqual([]);
  });

  it('never says what waits for its cause', () => {
    for (const m of Object.keys(WAITS) as Moment[]) {
      pretend(g, m, 1);
      expect(momentStands(g, m), m).toBe(false);
    }
    for (const id of Object.keys(LINES_WAIT)) expect(WHISPERS.some((w) => w.id === id), id).toBe(true);
    for (const make of Object.values(MAKES).slice(0, 8)) make();
    expect(wouldSay(g).filter((w) => w.id in LINES_WAIT || w.when in WAITS)).toEqual([]);
  });

  it('under the pole: on a road, by night, clear, half an hour unrested and a quarter of a minute northward', () => {
    const near = sign('arkham_streets');
    let road: XZ | null = null;
    for (let i = 0; i < 4000 && !road; i++) { // (the nearest ground to the sign that is a road)
      const [a, r] = [i * 2.399, 6 + i * 0.04];
      const at = { x: near.x + Math.sin(a) * r, z: near.z + Math.cos(a) * r };
      put(at);
      goes(0);
      influenceOf(g).rested = g.overworld!.tally.frames - (MOMENT.poleUnrested + 1) * 60;
      Object.assign(g.overworld!.weather, { kind: 'clear', want: 'clear' });
      if (i === 0) watch(MOMENT.north.seconds + 1);
      if (momentStands(g, 'under_the_pole')) road = at;
    }
    expect(road).not.toBeNull();
    g.overworld!.weather.kind = 'rain';
    expect(momentStands(g, 'under_the_pole')).toBe(false);
  });

  it('carrying: the thing has been in the bag for five minutes, and whoever wants it has not had it', () => {
    g.overworld!.quests.set('black_book', 1);
    g.overworld!.read.add(errandName('signed_leaf'));
    expect(momentStands(g, 'carrying', 'signed_leaf')).toBe(false);
    watch(MOMENT.carries + 1);
    expect(momentStands(g, 'carrying', 'signed_leaf')).toBe(true);
    g.overworld!.read.delete(errandName('signed_leaf'));
    expect(momentStands(g, 'carrying', 'signed_leaf')).toBe(false);
  });

  it('he waits: he stands before the investigator with a question that has no answer yet', () => {
    const e = g.ecs.spawn();
    const heath = sign('arkham_heath');
    put({ x: heath.x + 20, z: heath.z + 20 });
    const from = me().pos;
    g.ecs.c.npc.set(e, 'tall_man');
    stands();
    const clear = [...Array(16).keys()].map((i) => (i * Math.PI) / 8).find((yaw) => { // (a way with nothing between)
      const [x, z] = [from.x + Math.sin(yaw) * 24, from.z + Math.cos(yaw) * 24];
      return hasLineOfSight(g.world, { x: from.x, y: from.y + 1.5, z: from.z }, { x, y: g.world.ground(x, z) + 1.5, z });
    })!;
    expect(clear).toBeDefined();
    const at = { x: from.x + Math.sin(clear) * 24, y: 0, z: from.z + Math.cos(clear) * 24 };
    at.y = g.world.ground(at.x, at.z);
    g.ecs.c.transform.set(e, { ...me(), pos: at, prev: { ...at } });
    me().yaw = clear;
    g.overworld!.met.add('tall_man');
    expect(openQuestion(g, 'tall_man')).not.toBeNull();
    expect(momentStands(g, 'he_waits')).toBe(true);
    me().yaw = clear + Math.PI;
    expect(momentStands(g, 'he_waits')).toBe(false);
  });

  it('knows a door whose sign was wiped from one whose sign was drawn again', () => {
    MAKES.dark_door!();
    expect(momentStands(g, 'door_ahead', 'herrero')).toBe(false);
    g.overworld!.told.add(turnedKey(chalkDeed('herrero')));
    expect(momentStands(g, 'dark_door', 'herrero')).toBe(false);
  });
});
