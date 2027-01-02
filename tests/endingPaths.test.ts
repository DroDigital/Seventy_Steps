// The way to each ending (round 70): the main line is always told, never shut, and survives any order of play. Three audits and the walks.
//  - the data: no boss hall is behind a thing a person can spend or lose (insight, a state of mind), and the seals can be broken enough times;
//  - the walks: the story played in several orders (a horror put down early, the stair taken before the Sleepers were asked, the Beyond
//    walked before Carter was spoken to); after every step the lead names something that can be done now, and the line ends at an ending;
//  - the endings: each of the three is offered where the lead says it is.
import { describe, expect, it } from 'vitest';
import { DUNGEONS } from '../src/data/dungeons';
import { KEY_DONE, KEY_REACH, KEY_STOPS, courtPlaces } from '../src/data/finale';
import { deedKey, stepTaken } from '../src/data/outsideKeys';
import { COURT_MAN, WANTING } from '../src/data/asks/tall_man_court';
import { DEEDS, NAMES } from '../src/data/deeds';
import { LEAN, OUTSIDE } from '../src/data/outside';
import { STILL_HUMAN } from '../src/data/tallMan';
import { ENDING_IDS } from '../src/data/endings';
import { NPCS } from '../src/data/npcs';
import { QUESTS } from '../src/data/quests';
import { SHUT_INS } from '../src/data/shutIns';
import { SEALS } from '../src/data/tuning';
import { answer, openAsks, repliesOf, type Row } from '../src/systems/answers';
import { gatePlace } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { readAloud } from '../src/systems/courtTalk';
import { COURT_SIGN, endGame, ended } from '../src/systems/endings';
import { fightAction } from '../src/systems/fightActions';
import { createWorldGame } from '../src/systems/game';
import { goalPlace, mainLead } from '../src/systems/lead';
import { wayTo } from '../src/systems/leadWay';
import { talk, topicOf } from '../src/systems/npcs';
import { setStage } from '../src/systems/outsideLever';
import { makeReady } from '../src/systems/roadLever';
import { namesRead, outsideness, remeasure, signed } from '../src/systems/outsideness';
import { isDone, stageOf, UNSTARTED } from '../src/systems/quests';
import { courtEndings, needs, openEndings, standing } from '../src/systems/roads';
import { bossAwake, SEAL_REGIONS, sealsBroken } from '../src/systems/sealCount';
import { briefLine } from '../src/ui/questBrief';
import { worldLayout } from '../src/world/placements';
import { bossGame, engage } from './bossHelpers';
import { place, steps } from './helpers';
import { goTo, record, run } from './worldHelpers';

const RILEY = "Officer Riley's Report";
const FORMULAE = "Keziah's Formulae";
const ROOMS = DUNGEONS.flatMap((d) => d.rooms.map((r) => ({ d, r })));

/** A room and every room it opens off, back to the entrance. */
function chain(d: (typeof DUNGEONS)[number], id: string): (typeof DUNGEONS)[number]['rooms'][number][] {
  const out = [];
  for (let r = d.rooms.find((x) => x.id === id); r; r = r.from ? d.rooms.find((x) => x.id === r!.from) : undefined) out.push(r);
  return out;
}

describe('nothing the story needs is behind what a person can spend or lose', () => {
  it('every boss hall is walked to through open doors: only the seals of Kadath shut a way (round 70: the span to the Guide wanted 3 insight)', () => {
    for (const { d, r } of ROOMS.filter((x) => x.r.boss)) {
      for (const room of chain(d, r.id)) {
        expect(room.hidden?.minInsight, `${d.id}: ${room.id} on the way to ${r.id} wants insight`).toBeUndefined();
        expect(room.hidden?.maxSanity, `${d.id}: ${room.id} on the way to ${r.id} wants a failing mind`).toBeUndefined();
      }
    }
    const sealed = ROOMS.filter((x) => chain(x.d, x.r.id).some((q) => q.hidden?.minSeals !== undefined));
    expect(new Set(sealed.map((x) => x.d.id))).toEqual(new Set(['ulthar_kadath'])); // the one door of the seals, and what lies beyond it
  });

  it('a step of the main line is never in a room only insight or a failing mind shows, unless it can be passed over without it', () => {
    for (const [id, q] of Object.entries(QUESTS).filter(([, x]) => x.main)) {
      q.stages.forEach((s, i) => {
        const g = s.goal;
        const room = ROOMS.find((x) => (g.kind === 'read' && x.r.tome?.name === g.doc) || (g.kind === 'reach' && x.r.sign?.id === g.sign));
        if (!room || !chain(room.d, room.r.id).some((x) => x.hidden)) return;
        expect(q.lenient && i < q.stages.length - 1, `${id} ${i}: the investigator must see a hidden room to go on`).toBe(true);
        expect(s.note, `${id} ${i}: says it can be gone past`).toMatch(/go on/);
      });
    }
  });

  it('enough seals can be broken: the door asks for fewer than there are, and the Witch House is one of them', () => {
    expect(SEAL_REGIONS.length).toBeGreaterThan(SEALS.kadath + 2);
    expect(SEAL_REGIONS.some((r) => r.bosses.includes('keziah_mason'))).toBe(true);
  });
});

/** A horror put down: its seal broken, the doors that wait on it told, and the half second the quests take to see it. */
function fell(g: Game, ...bosses: string[]): void {
  for (const b of bosses) {
    g.overworld!.slain.add(`boss:${b}`);
    g.events.emit('Vanquished', { entity: g.player.id, name: b });
  }
  run(g, 31);
}
const meet = (g: Game, npc: string): void => (talk(g, npc), run(g, 31));
const find = (g: Game, sign: string): void => (g.overworld!.discovered.add(sign), run(g, 31));
const read = (g: Game, doc: string): void => (g.overworld!.read.add(doc), run(g, 31));
/** The waking world's seal bosses, one for each of `n` regions that is not Arkham (Keziah's). */
const others = (n: number): string[] => SEAL_REGIONS.filter((r) => r.id !== 'arkham').slice(0, n).map((r) => r.bosses[0]);

/** What the lead says now must be something that can be done now: told, placed, and (for a horror) awake. */
function lead(g: Game, at: string) {
  const l = mainLead(g);
  expect(l, `${at}: the main line fell silent`).not.toBeNull();
  expect(l!.text.length, at).toBeGreaterThan(20);
  expect(briefLine(l!.goal, sealsBroken(g)), at).not.toMatch(/[{}]|undefined/);
  if (l!.goal.kind !== 'seals') expect(l!.goal.kind === 'road' ? l!.at : goalPlace(l!.goal), `${at}: the lead has no place`).not.toBeNull(); // (a road's is the lead's own: systems/roadLead.ts)
  if (l!.goal.kind === 'slay') expect(bossAwake(g, l!.goal.boss), `${at}: leads to ${l!.goal.boss}, which still sleeps`).toBe(true);
  if (l!.goal.kind === 'slay') expect(g.overworld!.slain.has(`boss:${l!.goal.boss}`), `${at}: leads to ${l!.goal.boss}, already slain`).toBe(false);
  return l!;
}

type Step = [label: string, play: (g: Game) => void];
/** Plays the steps, the lead checked before the first and after each; the dream is not over until the last. */
function walk(steps: Step[]): Game {
  const g = createWorldGame();
  lead(g, 'at the start');
  for (const [label, play] of steps) {
    play(g);
    if (!ended(g)) lead(g, `after ${label}`);
  }
  return g;
}

const BEYOND: Step[] = [
  ['the Threshold', (g) => find(g, 'beyond_threshold')],
  ['Carter', (g) => meet(g, 'carter')],
  ["'Umr at-Tawil", (g) => fell(g, 'umr_at_tawil')],
  ['Yog-Sothoth', (g) => fell(g, 'yog_sothoth')],
  ['Azathoth', (g) => fell(g, 'azathoth')],
];
/** What the way that wakes wants, done as it is done in play: Dr. Willett's favour, and seven more. (2026-12-28: no ending is had for the asking any more, so the last leads stand only for whoever has made one ready: docs/OUTSIDENESS.md 9.) */
const READY: Step = ['seven voices and the words', (g) => {
  for (const id of ['curwen', ...SHUT_INS.slice(0, 6).map((s) => s.quest)]) g.overworld!.quests.set(id, QUESTS[id]!.stages.length);
  run(g, 31);
  expect(openEndings(g)).toEqual(['seal']);
}];
const SEALS_BROKEN: Step[] = others(SEALS.kadath - 1).map((b, i): Step => [`seal ${i + 2}`, (g) => fell(g, b)]);
const DREAM: Step[] = [['Kuranes', (g) => meet(g, 'kuranes')], ...SEALS_BROKEN];
const WAKING: Step[] = [
  ['Peaslee', (g) => meet(g, 'peaslee')],
  ['Gilman', (g) => meet(g, 'gilman')],
  ['the report', (g) => read(g, RILEY)],
  ['Gilman again', (g) => meet(g, 'gilman')],
  ['the landing', (g) => find(g, 'arkham_witch')],
  ['the formulae', (g) => read(g, FORMULAE)],
  ['Keziah', (g) => fell(g, 'keziah_mason')],
];

describe('the story walked in several orders: the next step is always told, and it can be done', () => {
  it('in order, from Peaslee to the Crawling Chaos: the ending passes over him', () => {
    const g = walk([...WAKING, ...DREAM, ...BEYOND]);
    expect(isDone(g, 'kadath')).toBe(true);
    expect(stageOf(g, 'silver_key')).toBe(3);
    expect(lead(g, 'after Azathoth, with nothing ready').road, 'the line goes on along the nearest way out (2026-12-28)').toBeDefined();
    READY[1](g);
    expect(lead(g, 'after Azathoth').goal).toEqual({ kind: 'slay', boss: 'nyarlathotep' }); // (2026-12-08: the main line leads to his hall)
    const court = worldLayout().signs.find((x) => x.id === COURT_SIGN)!;
    goTo(g, court.x + 3, court.z + 3);
    expect(lead(g, 'at the Court').at).toEqual(goalPlace({ kind: 'slay', boss: 'nyarlathotep' })); // (in the Court at the Centre itself, so the lead is the hall itself)
    expect(courtEndings(g, COURT_SIGN)).toEqual(['seal']); // the Court's sign needs no one's leave, but it has only what was made ready (2026-12-28)
    endGame(g, 'herald');
    run(g, 31);
    expect(isDone(g, 'silver_key')).toBe(true); // the ending closes his stage though he never fell
    expect(mainLead(g)).toBeNull(); // nothing more is asked of a dream that has ended
  });

  it('with the Crawling Chaos put down after Azathoth: the last lead is the Court', () => {
    const g = walk([...WAKING, ...DREAM, ...BEYOND, ['the Crawling Chaos', (g) => fell(g, 'nyarlathotep')], READY]);
    expect(stageOf(g, 'silver_key')).toBe(4);
    const court = worldLayout().signs.find((x) => x.id === COURT_SIGN)!;
    goTo(g, court.x + 3, court.z + 3);
    const l = lead(g, 'at the Court');
    expect(l.goal).toEqual({ kind: 'ending' });
    expect(l.at).toEqual(goalPlace({ kind: 'ending' })); // (in the Court at the Centre itself, so the lead is the sign itself)
  });

  it('with the Crawling Chaos put down before Azathoth: the lead stays on Azathoth, and his own stage closes as it falls', () => {
    const g = walk([...WAKING, ...DREAM, READY, ...BEYOND.slice(0, 4), ['the Crawling Chaos', (g) => fell(g, 'nyarlathotep')]]);
    expect(stageOf(g, 'silver_key')).toBe(2); // (an optional stage never closes the stages before it: the Court offers no ending while Azathoth lives)
    expect(lead(g, 'after the Crawling Chaos').goal).toEqual({ kind: 'slay', boss: 'azathoth' });
    fell(g, 'azathoth');
    run(g, 31);
    expect(stageOf(g, 'silver_key')).toBe(4); // his stage was met already: it closes on the next half second
    expect(lead(g, 'after Azathoth').goal).toEqual({ kind: 'ending' });
  });

  it('with the Crawling Chaos put down before the Guide: the line still asks for the Guide, then Yog-Sothoth and Azathoth', () => {
    const g = walk([...WAKING, ...DREAM, READY, ...BEYOND.slice(0, 2), ['the Crawling Chaos', (g) => fell(g, 'nyarlathotep')]]);
    expect(stageOf(g, 'silver_key')).toBe(0);
    expect(lead(g, 'after the Crawling Chaos').goal).toEqual({ kind: 'slay', boss: 'umr_at_tawil' });
    for (const b of ['umr_at_tawil', 'yog_sothoth', 'azathoth']) fell(g, b);
    run(g, 31);
    expect(stageOf(g, 'silver_key')).toBe(4);
    expect(lead(g, 'after them all').goal).toEqual({ kind: 'ending' });
  });

  it('with Keziah put down before anyone asked: Gilman is glad of it, the quests close as they begin, and the stair is open', () => {
    const g = walk([
      ['Keziah', (g) => fell(g, 'keziah_mason')],
      ['Peaslee', (g) => meet(g, 'peaslee')],
      ['Gilman', (g) => (expect(topicOf(g, NPCS.find((n) => n.id === 'gilman')!).lines[0]).toBe("It's quieter in my head now. Thank you."), meet(g, 'gilman'))], // not "she is still in that house"
    ]);
    expect(isDone(g, 'sleepers') && isDone(g, 'witch_house')).toBe(true);
    expect(stageOf(g, 'descent')).toBe(0);
    expect(mainLead(g)!.goal).toEqual({ kind: 'talk', npc: 'kuranes' });
  });

  it('with Keziah put down and the stair taken before the Sleepers were asked: the lead goes on from where the investigator is', () => {
    const g = walk([
      ['Keziah', (g) => fell(g, 'keziah_mason')],
      ['Kuranes', (g) => (meet(g, 'kuranes'), expect(mainLead(g)!.goal.kind).toBe('seals'))], // not back to Peaslee
      ...SEALS_BROKEN,
    ]);
    expect(stageOf(g, 'sleepers')).toBe(UNSTARTED);
    expect(stageOf(g, 'kadath')).toBe(1);
    expect(mainLead(g)!.goal).toEqual({ kind: 'reach', sign: 'beyond_threshold' });
  });

  it('with every horror of the waking world put down first: the quests close as they begin', () => {
    const g = walk([['them all', (g) => fell(g, 'keziah_mason', ...SEAL_REGIONS.flatMap((r) => r.bosses))], ...WAKING.slice(0, 2), ['Kuranes', (g) => meet(g, 'kuranes')], ...BEYOND.slice(0, 1)]);
    expect(sealsBroken(g)).toBe(SEAL_REGIONS.length);
    expect(isDone(g, 'kadath')).toBe(true);
    expect(lead(g, 'at the Threshold').goal).toEqual({ kind: 'talk', npc: 'carter' });
  });

  it('with the Beyond walked before Carter was spoken to: Carter is still the lead, and the last choice follows him', () => {
    const g = walk([...WAKING, ...DREAM, READY, ['the Threshold', (g) => find(g, 'beyond_threshold')], ["'Umr, Yog-Sothoth, Azathoth", (g) => fell(g, 'umr_at_tawil', 'yog_sothoth', 'azathoth')]]);
    expect(lead(g, 'unasked').goal).toEqual({ kind: 'talk', npc: 'carter' });
    expect(courtEndings(g, COURT_SIGN)).toEqual(['seal']); // the Court's sign needs no one's leave
    meet(g, 'carter');
    expect(lead(g, 'asked').goal).toEqual({ kind: 'slay', boss: 'nyarlathotep' }); // (the quest settles at the horrors already slain)
    fell(g, 'nyarlathotep');
    expect(lead(g, 'with the Crawling Chaos down').goal).toEqual({ kind: 'ending' });
  });

  it("'Umr at-Tawil gone through the Gate with: the line closes, though Yog-Sothoth and Azathoth never fell", () => {
    const g = walk([...WAKING, ...DREAM, ...BEYOND.slice(0, 2)]);
    expect(lead(g, 'on the way to the Guide').goal).toEqual({ kind: 'slay', boss: 'umr_at_tawil' });
    endGame(g, 'silver_key');
    run(g, 31);
    expect(isDone(g, 'silver_key')).toBe(true);
    expect(mainLead(g)).toBeNull();
    expect(courtEndings(g, COURT_SIGN)).toEqual([]);
  });

  it('each horror of the Beyond is led to only once the one before has fallen, then the Crawling Chaos, and the last lead is the Court', () => {
    const g = walk([...WAKING, ...DREAM, READY, ...BEYOND.slice(0, 2)]);
    const goals = [];
    for (const b of ['umr_at_tawil', 'yog_sothoth', 'azathoth']) {
      const l = lead(g, `before ${b}`);
      goals.push(l.goal);
      fell(g, b);
    }
    expect(goals).toEqual([{ kind: 'slay', boss: 'umr_at_tawil' }, { kind: 'slay', boss: 'yog_sothoth' }, { kind: 'slay', boss: 'azathoth' }]);
    expect(lead(g, 'after them all').goal).toEqual({ kind: 'slay', boss: 'nyarlathotep' });
    fell(g, 'nyarlathotep');
    expect(lead(g, 'after the Crawling Chaos').goal).toEqual({ kind: 'ending' });
  });
});

describe('the endings are told where they are chosen', () => {
  it('the Court is reached from the waking world once the stair opens, and the tracker says where the choice is made', () => {
    const g = createWorldGame();
    const court = worldLayout().signs.find((s) => s.id === COURT_SIGN)!;
    const start = g.ecs.c.transform.get(g.player.id)!.pos;
    g.overworld!.slain.add('boss:keziah_mason');
    expect(wayTo(g, start, { x: court.x, z: court.z })).not.toBeNull();
    expect(wayTo(g, gatePlace('court_in')!.arrive, { x: court.x, z: court.z })).toEqual({ x: court.x, z: court.z }); // already in the Court at the Centre
    const gulf = gatePlace('beyond_gate')!.arrive; // and from the Gate, the Court is six dimensions on: the way is the Storm Gate's, the first of the chain (round 73)
    expect(wayTo(g, gulf, { x: court.x, z: court.z })).toEqual({ x: gatePlace('beyond_cloud')!.x, z: gatePlace('beyond_cloud')!.z });
    expect(briefLine({ kind: 'ending' })).toBe(`There is a way out at ${court.name}`); // (2026-12-28: only where one is ready, so nothing is promised that is not to be had)
  });

  it("'Umr at-Tawil says that he yields, once; where there is a world to go on in he can be heard, and how is said with it (2026-12-29: the two steps to the Gate are a talk now, tests/guide.test.ts)", () => {
    const b = bossGame('umr_at_tawil', undefined, 5);
    const { g, boss } = b;
    engage(b);
    const said = record(g, 'Notice');
    expect(said.filter((n) => /yields/.test(n.text))).toEqual([]);
    g.ecs.c.health.get(boss)!.hp *= 0.2;
    steps(g, 3);
    steps(g, 60);
    expect(said.filter((n) => /yields/.test(n.text))).toHaveLength(1);
    const at = g.ecs.c.transform.get(boss)!.pos;
    place(g, g.player.id, at.x, at.z + 4, Math.PI);
    expect(fightAction(g), 'the arena has no Gate').toBeNull();
  });

  it('the key ends nothing while a way out is not ready, and says what is wanting, one thing of it: the hand first, then the words, then the voices (2026-12-28; docs/OUTSIDENESS.md 9.5: until then it ended the dream for whoever closed a hand on it)', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:azathoth');
    const sign = worldLayout().signs.find((s) => s.id === COURT_SIGN)!;
    const at = courtPlaces(sign);
    expect(Math.hypot(sign.rest.x - at.key.x, sign.rest.z - at.key.z)).toBeGreaterThan(KEY_REACH);
    place(g, g.player.id, sign.rest.x, sign.rest.z, 0);
    expect(fightAction(g)?.label ?? '', 'the rise before the stone does not take the key').not.toMatch(/key/);
    place(g, g.player.id, at.key.x, at.key.z, 0);
    const endings = record(g, 'Ending');
    const said = record(g, 'Notice');
    const talks = record(g, 'Talked');
    const tried = record(g, 'KeyTried');
    const attempt = (): string => {
      steps(g, Math.ceil(KEY_DONE * 60) + 2);
      said.length = 0;
      const a = fightAction(g);
      expect(a?.label).toBe('try the key');
      a!.run();
      const turns = tried.length;
      expect(fightAction(g)?.label, 'the line stands while it turns, or the sign behind it would be offered').toBe('try the key');
      fightAction(g)!.run();
      expect(tried.length, 'but not twice in one turn').toBe(turns);
      expect(said, 'nothing is said before it is seen to stop (2027-01-02)').toEqual([]);
      steps(g, Math.ceil(KEY_STOPS * 60) + 1);
      return said.map((n) => n.text).join('|');
    };
    expect(attempt()).toBe('There are words for this, and I do not have them.');
    g.overworld!.quests.set('curwen', QUESTS.curwen!.stages.length); // Dr. Willett has been told, and has given them
    expect(attempt()).toBe('I know the words. There is nobody yet who would hear me.');
    READY[1](g);
    g.overworld!.told.add(stepTaken(1));
    remeasure(g);
    expect(attempt()).toBe('It will not turn in this hand.');
    expect(tried).toHaveLength(3);
    expect(talks, 'and nobody has begun to talk').toEqual([]);
    expect(endings).toEqual([]);
    expect(g.overworld!.ending).toBeNull();
  });

  it('with everything ready the key asks, and only its one held answer ends the dream, as it always ended', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:azathoth');
    const at = courtPlaces(worldLayout().signs.find((s) => s.id === COURT_SIGN)!);
    READY[1](g);
    place(g, g.player.id, at.key.x, at.key.z, 0);
    const endings = record(g, 'Ending');
    const talks = record(g, 'Talked');
    expect(fightAction(g)?.label).toBe('reach for the silver key');
    fightAction(g)!.run();
    expect(endings, 'to reach for it is not to have chosen').toEqual([]);
    expect(talks).toEqual([{ npc: 'silver_key', name: 'The Silver Key', title: '', lines: [] }]);
    const { question } = openAsks(g, 'silver_key');
    expect(question?.leave).toBe('Not yet.');
    expect(repliesOf(g, 'silver_key', question!).map((r) => r.id)).toEqual(['words']);
    const row = openAsks(g, 'silver_key').rows.find((r) => r.kind === 'reply')!;
    expect([row.say, row.hold, row.shows]).toEqual(['Close my hand on it, and say the words.', 3, 'voices']);
    answer(g, 'silver_key', row);
    expect(endings).toEqual([{ id: 'seal' }]);
    expect(g.overworld!.ending).toBe('seal');
    steps(g, 100);
    expect(fightAction(g)?.label ?? '', 'and nothing is asked again').not.toMatch(/key/);
  });

  it('the camera steps aside for the key while it is tried, so that it is not hidden behind his back, and is the player\'s again at a touch', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:azathoth');
    const at = courtPlaces(worldLayout().signs.find((s) => s.id === COURT_SIGN)!).key;
    const behind = (): number => {
      const { pos } = g.camera;
      const me = g.ecs.c.transform.get(g.player.id)!.pos;
      const [a, b] = [Math.atan2(at.x - pos.x, at.z - pos.z), Math.atan2(me.x - pos.x, me.z - pos.z)];
      return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    };
    place(g, g.player.id, at.x + Math.sin(at.yaw) * 1.2, at.z + Math.cos(at.yaw) * 1.2, at.yaw + Math.PI);
    g.camera.yaw = g.camera.prevYaw = at.yaw + Math.PI;
    steps(g, 60);
    const before = g.camera.yaw;
    steps(g, 60);
    expect(g.camera.yaw, 'it looks where it was left').toBeCloseTo(before, 3);
    fightAction(g)!.run();
    steps(g, 40);
    expect(behind(), 'the key stands clear of him').toBeGreaterThan(0.12);
    steps(g, 200);
    const left = g.camera.yaw;
    steps(g, 60);
    expect(g.camera.yaw, 'and it is let go of again').toBeCloseTo(left, 3);
  });

  it('a voice lost between the asking and the answer takes the answer away', () => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:azathoth');
    READY[1](g);
    const row = openAsks(g, 'silver_key').rows.find((r) => r.kind === 'reply')!;
    const endings = record(g, 'Ending');
    g.overworld!.told.add(stepTaken(1));
    remeasure(g);
    expect(openAsks(g, 'silver_key').rows.some((r) => r.kind === 'reply')).toBe(false);
    answer(g, 'silver_key', row);
    expect(endings).toEqual([]);
  });

  // (2026-12-28 and 2027-01-02, the author: "the current herald/bad ending should only be accessible once the player surpasses a defined corruption threshold". He ended the dream for whoever stood beside him.)
  const atHim = (prepare: (g: Game) => void): Game => {
    const g = createWorldGame();
    g.overworld!.slain.add('boss:azathoth');
    prepare(g);
    remeasure(g);
    const { man } = courtPlaces(worldLayout().signs.find((s) => s.id === COURT_SIGN)!);
    place(g, g.player.id, man.x, man.z, 0);
    return g;
  };
  const pressed = (g: Game): { label?: string; ended: unknown[]; said: readonly string[] } => {
    const [endings, talks] = [record(g, 'Ending'), record(g, 'Talked')];
    const act = fightAction(g);
    act?.run();
    return { label: act?.label, ended: endings, said: talks.flatMap((x) => x.lines) };
  };
  /** Every deed in the book: a page as full as a page can be. */
  const fillPage = (g: Game): void => void Object.keys(DEEDS).filter((id) => id !== NAMES).forEach((id) => g.overworld!.told.add(deedKey(id)));

  it('the tall man at the throne ends nothing for whoever is not far enough along, and it is seen what is wanting', () => {
    for (const stage of [0, 1, 2, 3, 4] as const) {
      for (const full of [false, true]) {
        const g = atHim((x) => {
          setStage(x, stage);
          if (full) fillPage(x);
        });
        expect(outsideness(g) >= OUTSIDE.herald, `stage ${stage}, the page ${full ? 'above' : 'below'} the threshold`).toBe(full && stage === 4); // (a page holds 60, and the steps bring the rest: only with the second can it be above, and then the third is wanting)
        const { label, ended: over, said } = pressed(g);
        expect([label, over], `stage ${stage}, full: ${full}`).toEqual(['speak to the tall man', []]);
        expect(said).toEqual([STILL_HUMAN, stage === 0 ? WANTING.sky : stage === 3 ? WANTING.name : stage === 4 ? WANTING.throne : WANTING.oath]);
        expect([ended(g), courtEndings(g, COURT_SIGN)]).toEqual([false, []]);
      }
    }
  });

  it('all three steps taken and a page that does not hold them: he does not end it either', () => {
    const g = atHim((x) => {
      setStage(x, 1);
      for (const n of [1, 2, 3] as const) x.overworld!.told.add(stepTaken(n));
    });
    expect(pressed(g)).toEqual({ label: 'speak to the tall man', ended: [], said: [STILL_HUMAN, WANTING.page] });
  });

  it('with the seal\'s road whole, or the key\'s, he still ends nothing', () => {
    for (const [name, road] of [['seal', READY[1]], ['silver_key', (g: Game) => makeReady(g, 'silver_key')]] as const) {
      const g = atHim(road);
      expect(openEndings(g), name).toContain(name);
      expect(openEndings(g), name).not.toContain('herald');
      expect(pressed(g).ended, name).toEqual([]);
    }
  });

  const HE = COURT_MAN.id;
  const row = (g: Game, id: string): Row => openAsks(g, HE).rows.find((r) => r.id === id)!;

  it('past the threshold, with nobody left to name, he asks whether they shall go up: an answer, held, and the dream ends', () => {
    const g = atHim((x) => setStage(x, 5));
    expect(courtEndings(g, COURT_SIGN)).toEqual(['herald']);
    expect(pressed(g)).toEqual({ label: 'speak to the tall man', ended: [], said: [] });
    expect(openAsks(g, HE).question!.asks).toEqual([expect.stringContaining('There is nobody to tell')]);
    expect(openAsks(g, HE).rows.map((r) => [r.say, r.hold])).toEqual([['(I go with him.)', LEAN.throne], ['No.', 3], ['I am still thinking.', 0]]);
    expect(openAsks(g, HE).leans, 'nothing leans, at the last').toBeNull();
    const endings = record(g, 'Ending');
    answer(g, HE, row(g, 'attend'));
    expect(endings).toEqual([{ id: 'herald' }]);
  });

  it('whoever has people to name is asked for them first, reads them, and only then can go with him', () => {
    const g = atHim((x) => {
      READY[1](x);
      setStage(x, 5);
    });
    expect(needs(g, 'herald').map((n) => n.kind)).toEqual(['names']);
    expect(pressed(g)).toEqual({ label: 'speak to the tall man', ended: [], said: [] });
    expect(openAsks(g, HE).question!.asks).toEqual([expect.stringContaining('You have a list')]);
    expect(openAsks(g, HE).rows.map((r) => [r.id, r.hold, r.shows])).toEqual([['names', LEAN.names, 'names'], ['no', 3, undefined], ['leave', 0, undefined]]);
    expect([namesRead(g), openEndings(g)], 'asked for, and not read').toEqual([false, []]);
    expect(new Set(readAloud(g)).size, 'everybody, each once').toBe(standing(g).length);
    expect(answer(g, HE, row(g, 'names')).lines).toEqual([]);
    expect(namesRead(g)).toBe(true);
    expect(openAsks(g, HE).question!.asks).toEqual([expect.stringContaining('Shall we go up?')]);
    const endings = record(g, 'Ending');
    answer(g, HE, row(g, 'attend'));
    expect(endings).toEqual([{ id: 'herald' }]);
  });

  it('beside each of them stands the other answer: the hand is opened, the names are had back, and he does not ask again, here or on the hill', () => {
    for (const read of [false, true]) {
      const g = atHim((x) => {
        READY[1](x);
        setStage(x, 5);
      });
      const opened = record(g, 'HandOpened');
      pressed(g);
      if (read) answer(g, HE, row(g, 'names'));
      const { lines } = answer(g, HE, row(g, 'no'));
      expect(lines).toHaveLength(2);
      expect(lines[1]).toContain(read ? 'You had better keep it, then.' : 'I shall not ask you again.');
      expect([opened.length, namesRead(g), ([1, 2, 3] as const).some((n) => signed(g, n)), ended(g)]).toEqual([1, false, false, false]);
      expect(openAsks(g, HE).rows, 'the talk is over').toEqual([]);
      expect(pressed(g).said).toEqual([STILL_HUMAN, WANTING.oath]);
      g.events.emit('Travelled', { via: 'sign', to: 'hub_quad', name: '' });
      expect(openAsks(g, 'tall_man').question?.id, 'he keeps his word').not.toBe('oath');
      // but the way is as open as it was, for whoever speaks of it himself; and at the end of it he asks as he did
      setStage(g, 5);
      expect(openAsks(g, HE).question?.id).toBe('list');
    }
  });

  it('all three endings have a way to them in the data: the Guide, and the Court for the other two, which the main line ends on', () => {
    expect([...ENDING_IDS].sort()).toEqual(['herald', 'seal', 'silver_key']);
    const g = createWorldGame();
    g.overworld!.slain.add('boss:azathoth');
    expect(courtEndings(g, COURT_SIGN), 'and none of them is had for the asking (2026-12-28)').toEqual([]);
    READY[1](g);
    expect(courtEndings(g, COURT_SIGN)).toEqual(['seal']);
    expect(Object.values(QUESTS).filter((q) => q.main).at(-1)!.stages.at(-1)!.goal).toEqual({ kind: 'ending' });
  });
});
