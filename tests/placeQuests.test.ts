/**
 * The quests of those who wait at the places of interest (2026-12-28; docs/THOSE_WHO_WAIT.md 4 and 7), every one of them, whoever is added:
 * each is played in the running simulation in three ways (sent there, found first and then met with whoever sends one, found and never sent),
 * once to each of its ends and through each of its answers, with a save and a load after every step. In every state of it both the one who
 * waits and whoever sends one have words of their own, nobody is sent back to somebody already spoken with, no name is shown before it is
 * told, and there is somewhere to go. What is carried is set down by going there and pressing the key, as a player does.
 */
import { describe, expect, it } from 'vitest';
import type { XZ } from '../src/core/geom';
import { emptyInput, type InputFrame } from '../src/core/input';
import { asksOf } from '../src/data/asks';
import type { Cond, Ids } from '../src/data/asks/types';
import { careKey, CLAIM, deedKey, heardKey, laidKey, replyKey } from '../src/data/outsideKeys';
import { waiting } from '../src/data/placeFolk';
import { leadsOf, PLACE_PEOPLE, placeCompany, type PlacePerson } from '../src/data/placePeople';
import { QUESTS, type Goal } from '../src/data/quests';
import { shutIn } from '../src/data/shutIns';
import { speakerDef } from '../src/data/speakers';
import { GUN, PLAYER } from '../src/data/tuning';
import { answer, openAsks, openQuestion, type Row } from '../src/systems/answers';
import { closeCare } from '../src/systems/careLedger';
import { interactable } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { holds, stands } from '../src/systems/conditions';
import { takeErrand } from '../src/systems/errands';
import { createWorldGame, stepGame } from '../src/systems/game';
import { footingSafe } from '../src/systems/falls';
import { calledNow, named } from '../src/systems/known';
import { layPlaces, questPlace, trackedLead } from '../src/systems/lead';
import { levelCost } from '../src/systems/levels';
import { speakerPlace, talk, topicOf } from '../src/systems/npcs';
import { isDone, stageOf, UNSTARTED } from '../src/systems/quests';
import { parseSave, snapshot } from '../src/systems/save';
import { horrorStanding, realmDepth } from '../src/systems/threat';
import { spotAt, spotsLeft } from '../src/systems/visits';
import { goalLine } from '../src/ui/questBrief';
import { layDoor } from '../src/world/layDoors';
import { personSpot } from '../src/world/personAt';
import { worldLayout } from '../src/world/placements';
import { goTo, record, sendAway } from './worldHelpers';

const WAYS = ['sent', 'found first', 'never sent'] as const;
type Way = (typeof WAYS)[number];

/** One playing of a quest: where the thing is set down, and what is answered to which question. Whatever it leaves open is taken as it comes. */
interface Plan {
  name: string;
  lay?: string;
  replies: Readonly<Record<string, string>>;
  needs: readonly Cond[]; // what the world has to be for it
}

/** What a topic may wait for. */
const FIELDS = ['when', 'slain', 'alive', 'told', 'untold', 'undone', 'met', 'unmet', 'has', 'claimed', 'from', 'upto'] as const;

const press: InputFrame = { ...emptyInput(), pressed: { ...emptyInput().pressed, interact: true } };
const list = (ids: Ids | undefined): readonly string[] => (ids === undefined ? [] : [ids].flat());

/** Every end, every spot and every answer of a person's, each in a playing of its own. */
function plansOf(p: PlacePerson): Plan[] {
  const ends = p.tale.stages.flatMap(({ goal }) => (goal.kind === 'lay' ? goal.at.map((l): Plan => ({ name: `${goal.thing} ${l.id}`, lay: l.id, replies: {}, needs: [l] })) : []));
  const said = p.asks.questions.flatMap((q) => q.replies.map((r): Plan => ({ name: `${q.id} ${r.id}`, replies: { [q.id]: r.id }, needs: [q, r] })));
  const plans = [...ends, ...said].map((plan) => ({ ...plan, ...before(p, plan) }));
  return plans.length ? plans : [{ name: 'the one way', replies: {}, needs: [] }];
}

/** What a playing has to answer and set down on its way, for what it is of waits for that. */
function before(p: PlacePerson, plan: Plan): Pick<Plan, 'lay' | 'replies'> {
  const waits = new Set(plan.needs.flatMap((c) => list(c.told)));
  const replies = { ...plan.replies };
  for (const q of p.asks.questions) for (const r of q.replies) if (waits.has(replyKey(p.id, q.id, r.id)) || (r.keeps && waits.has(r.keeps) && !replies[q.id])) replies[q.id] = r.id;
  const spots = p.tale.stages.flatMap(({ goal }) => (goal.kind === 'lay' ? goal.at.filter((l) => waits.has(laidKey(goal.thing, l.id))) : []));
  const lay = plan.lay ?? spots[0]?.id;
  return { replies, ...(lay && { lay }) };
}

/** Whether a key is one that the playing itself comes by: an answer to them, a thing of theirs set down, or what they have said. */
const ownKey = (p: PlacePerson, k: string): boolean =>
  k.startsWith(replyKey(p.id, '', '').slice(0, -1)) || k.startsWith(careKey(p.id, '')) || k.startsWith(heardKey(p.id, '')) || k.startsWith(`visit:${p.quest}.`) || p.tale.stages.some(({ goal }) => goal.kind === 'lay' && k.startsWith(laidKey(goal.thing, '')));

/** The world made such that `c` holds, but for what the playing of `p`'s quest itself brings there. */
function arrange(g: Game, c: Cond, p: PlacePerson): void {
  const ow = g.overworld!;
  for (const w of c.when ?? []) if (w.quest !== p.quest && w.at !== 'unstarted') ow.quests.set(w.quest, w.at === 'done' ? QUESTS[w.quest]!.stages.length : w.at);
  for (const b of list(c.slain)) ow.slain.add(`boss:${b}`);
  for (const id of list(c.met)) if (id !== p.id && !placeCompany(id)) ow.met.add(id); // (who stands beside them is gone to: `playThrough`)
  for (const k of list(c.told)) if (!ownKey(p, k)) ow.told.add(k);
  if (c.claimed || (c.from ?? 0) > 0) ow.told.add(CLAIM);
  if (c.has === 'laudanum') g.player.laudanum = Math.max(1, g.player.laudanum);
}

const loaded = (g: Game): Game => createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
const wait = (g: Game, n: number): void => {
  for (let i = 0; i < n; i++) {
    stepGame(g, emptyInput());
    sendAway(g);
  }
};

/** The investigator goes to `id`, who is there, and presses the key: what they say. */
function speak(g: Game, id: string): readonly string[] {
  const said = record(g, 'Talked');
  if (!waiting(id)) talk(g, id); // (the fifteen and the lit doors have tests of their own: knock.test.ts)
  else {
    const at = speakerPlace(id, g);
    expect(at, `${id} is there`).toBeDefined();
    for (let k = 0; k < 8 && !said.length; k++) { // from whichever side of them is free
      const a = (k * Math.PI) / 4;
      const [x, z] = [at!.x + Math.sin(a) * 1.7, at!.z + Math.cos(a) * 1.7];
      if (!footingSafe(g, { x, y: g.world.ground(x, z), z }, PLAYER.radius, PLAYER.height)) continue; // (behind Pth'thya-l'yi the reef ends: nobody is spoken with on the way down)
      goTo(g, x, z, a + Math.PI);
      sendAway(g);
      wait(g, 40); // (they are set down as one comes near)
      if (interactable(g)?.id === id) stepGame(g, press);
    }
  }
  expect(said.map((s) => s.npc), `${id} speaks`).toEqual([id]);
  g.player.listening = null;
  return said[0]!.lines;
}

/** Presses the key before `at` (from `stand`, looking at it) and waits until `done`. */
function use(g: Game, stand: XZ, at: XZ, kind: 'lay' | 'visit', done: () => boolean, what: string): void {
  for (let k = 0; k < 8 && !done(); k++) {
    const a = Math.atan2(stand.x - at.x, stand.z - at.z) + (k * Math.PI) / 4;
    goTo(g, at.x + Math.sin(a) * 1.4, at.z + Math.cos(a) * 1.4, a + Math.PI);
    sendAway(g);
    wait(g, 3);
    if (interactable(g)?.kind !== kind) continue;
    stepGame(g, press);
    for (let i = 0; i < 700 && !done(); i++) wait(g, 1);
  }
  expect(done(), what).toBe(true);
}

/** Does what the open stage of `quest` asks. */
function further(g: Game, quest: string, plan: Plan): void {
  const stage = stageOf(g, quest);
  const goal: Goal = QUESTS[quest]!.stages[stage]!.goal;
  const ow = g.overworld!;
  const moved = (): boolean => stageOf(g, quest) !== stage;
  if (goal.kind === 'talk' || goal.kind === 'answer' || goal.kind === 'give') {
    if (goal.kind === 'give') g.player.laudanum = Math.max(1, g.player.laudanum);
    speak(g, goal.npc);
    reply(g, goal.npc, plan);
  } else if (goal.kind === 'lay') {
    const open = goal.at.filter((l) => stands(g, l));
    const l = open.find((x) => x.id === plan.lay) ?? open[0]!;
    if (plan.lay) expect(l.id, `${quest}: ${plan.lay} can be come to`).toBe(plan.lay);
    const taker = (x: { id: string }): string => ((y) => (y.kind === 'with' ? y.npc : y.id))(goal.at.find((y) => y.id === x.id)!);
    expect(layPlaces(g, goal).map(taker).sort(), 'the map shows every place that will take it, once').toEqual([...new Set(open.map(taker))].sort());
    if (l.kind === 'with') {
      speak(g, l.npc);
      const row = openAsks(g, l.npc).rows.find((r) => r.kind === 'lay' && r.id === `${goal.thing}.${l.id}`);
      expect(row, `${quest}: it can be given to ${l.npc}`).toMatchObject({ held: true });
      expect(answer(g, l.npc, row!).lines).toEqual(l.then);
    } else {
      const door = l.kind === 'door' ? layDoor(l.region, goal.thing, l.id)! : null;
      const at = door ? door.wood : spotAt(l as { poi: string; spot: readonly [number, number] })!;
      const stand = door ? { x: door.step.x + Math.sin(door.yaw), z: door.step.z + Math.cos(door.yaw) } : { x: at.x, z: at.z + 1 };
      use(g, stand, at, 'lay', moved, `${quest}: ${l.id} is laid`);
    }
    expect(ow.told.has(laidKey(goal.thing, l.id))).toBe(true);
  } else if (goal.kind === 'visit') {
    for (const s of goal.spots) {
      if (!spotsLeft(g, quest, goal).includes(s)) continue;
      const at = spotAt(s)!;
      const gone = (): boolean => moved() || !goal.spots.includes(s) || !spotsLeft(g, quest, goal).some((x) => x.id === s.id);
      if (s.press) use(g, { x: at.x, z: at.z + 1 }, at, 'visit', gone, `${quest}: ${s.id} is seen to`);
      else {
        goTo(g, at.x, at.z, 0);
        for (let i = 0; i < 60 * ((s.hold ?? 0) + 2) && !gone(); i++) wait(g, 1);
        expect(gone(), `${quest}: ${s.id} is stood at`).toBe(true);
      }
    }
  } else if (goal.kind === 'slay') ow.slain.add(`boss:${goal.boss}`);
  else if (goal.kind === 'hunt') ow.hunted.set(quest, goal.n);
  else if (goal.kind === 'fetch') takeErrand(g, goal.thing);
  else if (goal.kind === 'read') ow.read.add(goal.doc);
  else if (goal.kind === 'reach') ow.discovered.add(goal.sign);
  else if (goal.kind === 'care') {
    const asked = asksOf(goal.who)?.questions.filter((q) => list(q.told).some((k) => k.startsWith(careKey(goal.who, '')))) ?? [];
    for (const q of asked) { // (what they ask on the way, where they have stopped)
      for (const k of list(q.told)) ow.told.add(k);
      talk(g, goal.who);
      expect(openQuestion(g, goal.who)?.id, `${goal.who} asks it on the way`).toBe(q.id);
      reply(g, goal.who, plan);
      g.player.listening = null;
    }
    closeCare(g, goal.who, 'kept');
  } // (the way itself, and how somebody is lost on it: tests/careGround.test.ts, careRoads.test.ts)
  wait(g, 31); // (what the world has met is looked at twice a second)
  expect(moved(), `${quest}: stage ${stage} (${goal.kind}) is met`).toBe(true);
}

/** Answers whatever `who` has asked, by the plan. */
function reply(g: Game, who: string, plan: Plan): void {
  for (let i = 0; i < 8; i++) {
    const q = openQuestion(g, who);
    if (!q) return;
    const rows = openAsks(g, who).rows.filter((r) => r.kind === 'reply');
    const back = q.replies.find((r) => r.asking && r.id === plan.replies[q.id]);
    if (back) { // (to ask something back is no answer: they say it, and what they asked still stands)
      const asked = rows.find((r) => r.id === back.id);
      expect(asked, `${who} can be asked back: ${q.id}.${back.id}`).toBeDefined();
      expect(answer(g, who, asked!).lines.length, `${who}: ${q.id}.${back.id}`).toBeGreaterThan(0);
      expect(openQuestion(g, who)?.id, `${who}: ${q.id} goes on waiting`).toBe(q.id);
    }
    const answers = rows.filter((r) => r.held);
    const row = answers.find((r) => r.id === plan.replies[q.id]) ?? answers[0];
    expect(row, `${who} can be answered: ${q.id}`).toBeDefined();
    if (plan.replies[q.id] && !back) expect(row!.id).toBe(plan.replies[q.id]);
    expect(answer(g, who, row!).lines.length, `${who}: ${q.id}.${row!.id}`).toBeGreaterThan(0);
  }
}

/** What stands in the sender's list about `p` now. */
const about = (g: Game, p: PlacePerson, by: string): Row[] => {
  const ids = new Set(p.leads.find((l) => l.by === by)!.asks.map((q) => q.id));
  return openAsks(g, by).rows.filter((r) => r.kind === 'ask' && ids.has(r.id));
};

/** What holds in every state of it. */
function sound(g: Game, p: PlacePerson, where: string): void {
  const ow = g.overworld!;
  const stage = stageOf(g, p.quest);
  const open = stage !== UNSTARTED && !isDone(g, p.quest);
  if (speakerPlace(p.id, g)) {
    expect(p.topics.some((t) => stands(g, t)), `${where}: ${p.id} has words that fit`).toBe(true);
    if (open && stage > 0) expect(FIELDS.some((k) => topicOf(g, p)[k] !== undefined), `${where}: ${p.id} says what belongs to it, and not what they say when there is nothing else`).toBe(true);
  }
  for (const { by, asks, after } of p.leads) {
    const from = asks.find((q) => q.starts === p.quest)!;
    if (!(from.when ?? []).every((w) => w.quest === p.quest || holds(g, w))) continue; // (they send nobody yet)
    expect(speakerDef(by)!.topics.some((t) => stands(g, t)), `${where}: ${by} has words that fit`).toBe(true);
    if (openQuestion(g, by)) continue; // (one matter at a time: what they have asked themselves comes first; `playThrough` has answered it before the first look)
    if (isDone(g, p.quest)) expect(after.some((s) => stands(g, s)), `${where}: ${by} has a word on how it ended`).toBe(true);
    else expect(about(g, p, by).length, `${where}: ${by} can be asked about it`).toBeGreaterThan(0);
    for (const row of about(g, p, by)) if (stage !== UNSTARTED) expect(asks.find((q) => q.id === row.id)!.starts, `${where}: ${by} asks it of nobody twice`).toBeUndefined();
  }
  if (ow.met.has(p.id)) expect(stage, `${where}: nobody is sent back to ${p.id}`).not.toBe(0);
  if (!named(g, p.id)) expect(calledNow(g, p.id), `${where}: no name before it is told`).not.toBe(p.name);
  if (!open) return;
  ow.tracked = p.quest;
  const goal = QUESTS[p.quest]!.stages[stage]!.goal;
  const lead = trackedLead(g)!;
  expect(lead.quest).toBe(p.quest);
  expect(goalLine(g, goal, p.quest).length, `${where}: the tracker says what to do`).toBeGreaterThan(3);
  if (!named(g, p.id)) expect(goalLine(g, goal, p.quest)).not.toContain(p.name);
  expect(questPlace(g, p.quest), `${where}: and where`).not.toBeNull();
  expect(lead.at, `${where}: and which way`).not.toBeNull();
}

/** Plays `p`'s quest one way and by one plan, to its end. */
function playThrough(p: PlacePerson, way: Way, plan: Plan): void {
  const lead = p.leads[0];
  const start = lead.asks.find((q) => q.starts === p.quest)!;
  let g = createWorldGame();
  const ow = (): NonNullable<Game['overworld']> => g.overworld!;
  for (const s of worldLayout().signs) ow().discovered.add(s.id); // (every road is open: the leads across the realms go by them)
  for (const c of [start, ...plan.needs]) arrange(g, c, p);
  for (const b of list([...plan.needs].flatMap((c) => list(c.alive)))) expect(ow().slain.has(`boss:${b}`), `${b} is up`).toBe(false);
  ow().met.add(lead.by);
  for (const { by } of p.leads) if (ow().met.has(by)) reply(g, by, plan); // (what a sender has asked of their own is answered first: one matter at a time)
  const step = (what: string, act: () => void): void => {
    act();
    sound(g, p, `${p.id}, ${way}, ${plan.name}, ${what}`);
    g = loaded(g);
    sound(g, p, `${p.id}, ${way}, ${plan.name}, ${what} (loaded)`);
  };
  sound(g, p, `${p.id}, ${way}, ${plan.name}, before anything`);
  for (const id of new Set(plan.needs.flatMap((c) => list(c.met)).filter((x) => placeCompany(x)))) step(`a word with ${id}`, () => void speak(g, id));
  if (way === 'sent') {
    step('sent', () => {
      speak(g, lead.by);
      reply(g, lead.by, plan); // (what they ask of their own accord comes first)
      const row = about(g, p, lead.by).find((r) => r.id === start.id)!;
      expect(row, `${lead.by} can be asked`).toBeDefined();
      expect(answer(g, lead.by, row).lines).toEqual(start.then);
      expect(stageOf(g, p.quest)).toBe(0);
    });
    step('asked again', () => {
      const again = about(g, p, lead.by).find((r) => !r.asked);
      if (again) expect(answer(g, lead.by, again).lines.length).toBeGreaterThan(0);
      expect(stageOf(g, p.quest), 'and it is where it was').toBe(0);
    });
    step('the word with them', () => further(g, p.quest, plan));
  } else {
    step('found', () => {
      speak(g, p.id);
      expect(stageOf(g, p.quest), 'whoever finds them first begins it there').toBeGreaterThanOrEqual(0);
      reply(g, p.id, plan);
    });
    if (way === 'found first')
      step('the sender afterwards', () => {
        const was = stageOf(g, p.quest);
        speak(g, lead.by);
        reply(g, lead.by, plan);
        const row = about(g, p, lead.by)[0];
        if (!isDone(g, p.quest)) expect(answer(g, lead.by, row!).lines.length).toBeGreaterThan(0);
        expect(stageOf(g, p.quest)).toBe(was);
      });
  }
  for (let n = 0; !isDone(g, p.quest); n++) {
    expect(n, 'it comes to an end').toBeLessThan(12);
    step(`stage ${stageOf(g, p.quest)}`, () => further(g, p.quest, plan));
  }
  if (speakerPlace(p.id, g)) step('back with them', () => void speak(g, p.id));
  if (way === 'never sent') return;
  const after = lead.after.find((s) => stands(g, s))!;
  for (const other of leadsOf(lead.by)) if (other !== p) ow().told.add(`thanks:${lead.by}:${other.quest}`); // (their word on anybody else they sent one to has been said: one matter a meeting)
  step('the sender, when it is over', () => expect(speak(g, lead.by)).toEqual(expect.arrayContaining([...after.lines])));
  expect(speak(g, lead.by), 'and that is said once').not.toEqual(expect.arrayContaining([...after.lines]));
}

describe('the quests of those who wait', () => {
  it('are one a person: the word with them first, begun by whoever sends one there or by themselves', () => {
    const quests = PLACE_PEOPLE.map((p) => p.quest);
    expect(new Set(quests).size).toBe(quests.length);
    for (const p of PLACE_PEOPLE) {
      expect(QUESTS[p.quest], p.id).toBe(p.tale);
      expect(p.tale.stages[0], p.id).toMatchObject({ goal: { kind: 'talk', npc: p.id }, waits: true });
      expect(p.topics.some((t) => t.starts === p.quest), `${p.id} begins it of themselves`).toBe(true);
      for (const l of p.leads) {
        expect(speakerDef(l.by), `${p.id}: ${l.by}`).toBeDefined();
        const begins = l.asks.filter((q) => q.starts === p.quest);
        expect(begins.length, `${p.id}: ${l.by} sends one there`).toBeGreaterThan(0);
        for (const a of begins) for (const b of begins) if (a !== b) expect(list(a.undone).some((d) => list(b.told).includes(deedKey(d))) || list(b.undone).some((d) => list(a.told).includes(deedKey(d))), `${p.id}: ${l.by} says it in two ways, ${a.id} and ${b.id}, and only one of them stands at a time`).toBe(true);
        expect(leadsOf(l.by)).toContain(p);
      }
    }
  });

  it('take a thing to where it can be set down: every such door is found, every spot is on the ground', () => {
    for (const p of PLACE_PEOPLE)
      for (const { goal } of p.tale.stages) {
        if (goal.kind === 'visit') for (const s of goal.spots) expect(spotAt(s), `${p.id}: ${s.id}`).not.toBeNull();
        if (goal.kind !== 'lay') continue;
        for (const l of goal.at) {
          if (l.kind === 'door') expect(layDoor(l.region, goal.thing, l.id), `${p.id}: ${l.id}`).toBeDefined();
          if (l.kind === 'spot') expect(spotAt(l), `${p.id}: ${l.id}`).not.toBeNull();
          if (l.kind === 'with') expect(shutIn(l.npc) ?? speakerDef(l.npc), `${p.id}: ${l.id}`).toBeDefined();
        }
      }
  });

  it('are called by what one sees of them until their name has been told: by whoever sends one there, or by themselves', () => {
    const fresh = createWorldGame();
    for (const p of PLACE_PEOPLE) expect([named(fresh, p.id), calledNow(fresh, p.id)], p.id).toEqual([false, p.hail]);
    const before = (g: Game) => {
      const at = personSpot('ed', g)!;
      goTo(g, at.x + Math.sin(at.yaw) * 1.7, at.z + Math.cos(at.yaw) * 1.7, at.yaw + Math.PI);
      sendAway(g);
      wait(g, 40);
      return interactable(g)!;
    };
    const g = createWorldGame();
    expect(before(g)).toMatchObject({ id: 'ed', unnamed: true, name: 'a figure on the step' });
    speak(g, 'ed');
    expect(named(g, 'ed')).toBe(true);
    const after = before(g);
    expect(after).toMatchObject({ id: 'ed', name: PLACE_PEOPLE.find((p) => p.id === 'ed')!.name });
    expect(after.unnamed).toBeUndefined();
  });

  it('are over in words that are so whichever way they ended: of a thing that can be given out of the hand none says that it was knocked for', () => {
    const byHand = PLACE_PEOPLE.filter((p) => p.tale.stages.some(({ goal }) => goal.kind === 'lay' && goal.at.some((l) => l.kind === 'with')));
    expect(byHand.map((p) => p.id)).toContain('ed');
    for (const p of byHand) expect(QUESTS[p.quest]!.done, p.id).not.toMatch(/knock/i);
  });

  it('pay a level or somewhat more at the depth of their land', () => {
    for (const p of PLACE_PEOPLE) {
      const gifts = [p.tale.reward, ...p.tale.stages.map((s) => s.gift ?? {})];
      const worth = gifts.reduce((n, r) => n + (r.echoes ?? 0) + (r.silver ?? 0) * GUN.silver.worth, 0);
      const horrors = p.tale.stages.flatMap((s) => (s.goal.kind === 'slay' ? [horrorStanding(s.goal.boss) ?? 0] : []));
      const level = levelCost(Math.round(Math.max(realmDepth(p.region) ?? 0, ...horrors) / 2));
      expect(worth / level, `${p.quest}: ${worth} against ${level}`).toBeGreaterThanOrEqual(1);
      expect(worth / level, `${p.quest}: ${worth} against ${level}`).toBeLessThanOrEqual(2.5);
    }
  });

  for (const p of PLACE_PEOPLE)
    for (const way of WAYS)
      it(`${p.id}, ${way}: to each of its ends and through each answer, saved and loaded at every step`, () => {
        for (const plan of plansOf(p)) playThrough(p, way, plan);
      }, 240000);

  it('are given by people who have somewhere to be asked', () => {
    for (const p of PLACE_PEOPLE) for (const l of p.leads) expect(asksOf(l.by)?.inquiries.some((q) => q.starts === p.quest), `${l.by} for ${p.id}`).toBe(true);
  });
});
