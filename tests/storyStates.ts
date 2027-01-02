/**
 * Every situation the main story can come to (2027-01-01): a search of them all, by the game's own code. From a new game it does, in each situation,
 * each thing of the story that can be done there (a word, a page, a sign, a horror, a seal, an ending), and goes on from each new situation that
 * comes of it, until nothing new does. In every one of them it asks what nobody should ever meet: a journal that says nothing, a lead to what
 * cannot be done, an ending that is shut for good.
 *
 * What can be done is read from the data and never listed here: the moves are the goals of the main quests, whoever begins one and whoever keeps a
 * door; the ways are the world's gates, the stair and the veiled rooms of the dungeons. So a new stage or a new door is searched as soon as it is
 * written. A kind of goal the main line has never had is refused (`moveFor`), and not passed over unseen.
 *
 * What it does not see: whether a body can walk from one thing to the next within a realm (the walks: roam, coastWays, houseWalk), whether a
 * fight can be won, and the side quests (sideQuests.test.ts draws their orders by lot: there are too many to try each).
 */

import type { XZ } from '../src/core/geom';
import type { RoomDef, Veil } from '../src/data/dungeons';
import { ENDING_IDS, type EndingId } from '../src/data/endings';
import { NPCS } from '../src/data/npcs';
import { QUESTS, type Goal } from '../src/data/quests';
import { SEALS } from '../src/data/tuning';
import { descentOpen } from '../src/systems/checkpoints';
import type { Game } from '../src/systems/components';
import { COURT_SIGN, courtEndings, endGame, ended, UMR } from '../src/systems/endings';
import { createWorldGame } from '../src/systems/game';
import { goalPlace, mainLead, type Lead } from '../src/systems/lead';
import { placeKey } from '../src/systems/leadWay';
import { talk } from '../src/systems/npcs';
import { questSystem, stageOf } from '../src/systems/quests';
import { parseSave, snapshot } from '../src/systems/save';
import { bossAwake, SEAL_REGIONS, sealBroken, sealsBroken } from '../src/systems/sealCount';
import { briefLine } from '../src/ui/questBrief';
import { worldLayout } from '../src/world/placements';

/** Something wrong: in how many situations, and the shortest way from a new game to one of them. */
export interface Fault {
  what: string;
  count: number;
  way: string;
}

export interface Found {
  situations: number;
  moves: number; // from one of them to another, or to itself
  endings: ReadonlySet<string>; // those the dream came to
  longest: number; // the most things to be done, one after another, by whoever only does as the journal says
  faults: Fault[];
}

const MAIN = Object.keys(QUESTS).filter((id) => QUESTS[id].main);
const GOALS: readonly Goal[] = MAIN.flatMap((id) => QUESTS[id].stages.map((s) => s.goal));
const HORRORS: readonly string[] = GOALS.flatMap((g) => (g.kind === 'slay' ? [g.boss] : []));
const slain = (g: Game, boss: string): boolean => g.overworld!.slain.has(`boss:${boss}`);

// ---- The ways of the world ----

/** What veils the way to `p` from the entrance of the dungeon it lies in: nothing, out of doors. */
function veils(p: XZ): Veil[] {
  const out: Veil[] = [];
  for (const { layout } of worldLayout().dungeons) {
    const at = layout.rooms.find(({ rect }) => p.x >= rect.x0 && p.x <= rect.x1 && p.z >= rect.z0 && p.z <= rect.z1);
    if (!at) continue;
    for (let r: RoomDef | undefined = at.def; r; r = layout.def.rooms.find((x) => x.id === r!.from)) {
      if (r.hidden) out.push(r.hidden);
    }
    return out;
  }
  return out;
}

/** Whose mind is asked about: one that sees whatever a mind can be made to see, or one that sees none of it, for insight is spent and a state of mind passes. */
type Mind = 'sees' | 'blind';

const lifted = (g: Game, v: Veil, mind: Mind, met?: string): boolean =>
  (v.minSeals === undefined || sealsBroken(g) >= v.minSeals) &&
  (v.met === undefined || v.met === met || g.overworld!.met.has(v.met)) &&
  (mind === 'sees' || (v.minInsight === undefined && v.maxSanity === undefined));

/** A place, as far as the ways to it are concerned: what part of the world it is in, and what veils it there. */
interface Spot {
  part: string;
  veils: readonly Veil[];
}

/** The world's ways, read once for a search; `begin`: the Elder Sign a new game begins at. */
class Ways {
  private readonly spots = new Map<string, Spot>();
  private readonly gates: { from: Spot; to: Spot }[];
  private readonly stair: { from: Spot; to: Spot };
  private readonly start: Spot;

  constructor(begin: string) {
    const w = worldLayout();
    this.gates = w.gates.flatMap((gate) => {
      const twin = w.gates.find((x) => x.id === gate.to);
      return twin ? [{ from: this.spot(gate), to: this.spot(twin) }] : [];
    });
    this.stair = { from: this.spot(w.signs.find((s) => s.dream)!), to: this.spot(w.dream!) };
    this.start = this.spot(w.signs.find((s) => s.id === begin)!);
  }

  private spot(p: XZ): Spot {
    const key = `${p.x},${p.z}`;
    const known = this.spots.get(key) ?? { part: placeKey(p), veils: veils(p) };
    this.spots.set(key, known);
    return known;
  }

  /** Whether a place can be come to from where a new game begins (its Elder Sign is lit, so there is always a way back to it); `met`: as if they had been spoken with. */
  from(g: Game, mind: Mind, met?: string): (to: XZ) => boolean {
    const open = (s: Spot): boolean => s.veils.every((v) => lifted(g, v, mind, met));
    const ways = this.gates.filter((w) => open(w.from));
    if (descentOpen(g)) ways.push(this.stair);
    const been = new Set([this.start.part]);
    for (const here of been) {
      for (const w of ways) if (w.from.part === here) been.add(w.to.part); // (a set goes on over what is added to it on the way)
    }
    return (to) => {
      const s = this.spot(to);
      return been.has(s.part) && open(s);
    };
  }
}

// ---- What can be done ----

interface Move {
  name: string;
  at: (g: Game) => XZ | null;
  ready: (g: Game) => boolean; // there is something to do there still
  act: (g: Game) => void;
}

function fell(g: Game, boss: string): void {
  g.overworld!.slain.add(`boss:${boss}`);
  g.events.emit('Vanquished', { entity: g.player.id, name: boss });
}

const word = (npc: string): Move => ({
  name: `a word with ${npc}`,
  at: () => goalPlace({ kind: 'talk', npc }),
  ready: () => true,
  act: (g) => talk(g, npc),
});

/** The horror of the next seal to break: one for each region whose seal is not the main line's own (Keziah's is). */
const SEAL_HORRORS = SEAL_REGIONS.filter((r) => !r.bosses.some((b) => HORRORS.includes(b))).map((r) => r.bosses[0]);
const nextSeal = (g: Game): string | undefined => SEAL_HORRORS.find((b) => !slain(g, b));

const A_SEAL: Move = {
  name: 'a seal broken',
  at: (g) => goalPlace({ kind: 'slay', boss: nextSeal(g)! }),
  ready: (g) => sealsBroken(g) <= SEALS.kadath && nextSeal(g) !== undefined, // (one more than the door asks for: the rest change nothing)
  act: (g) => fell(g, nextSeal(g)!),
};

const courtEnding = (id: EndingId): Move => ({
  name: `the ending "${id}" at the Court`,
  at: () => goalPlace({ kind: 'ending' }),
  ready: (g) => courtEndings(g, COURT_SIGN).includes(id),
  act: (g) => endGame(g, id),
});

const GUIDES_ENDING: Move = {
  name: 'the ending "silver_key" with the Guide',
  at: () => goalPlace({ kind: 'slay', boss: UMR }),
  ready: (g) => !slain(g, UMR) && !ended(g),
  act: (g) => endGame(g, 'silver_key'),
};

/** The moves that meet a goal. */
function moveFor(goal: Goal): Move[] {
  const at = (): XZ | null => goalPlace(goal);
  switch (goal.kind) {
    case 'talk':
      return [word(goal.npc)];
    case 'read':
      return [{ name: `reading ${goal.doc}`, at, ready: (g) => !g.overworld!.read.has(goal.doc), act: (g) => void g.overworld!.read.add(goal.doc) }];
    case 'reach':
      return [{ name: `the sign ${goal.sign}`, at, ready: (g) => !g.overworld!.discovered.has(goal.sign), act: (g) => void g.overworld!.discovered.add(goal.sign) }];
    case 'slay':
      return [{ name: `the fall of ${goal.boss}`, at, ready: (g) => !slain(g, goal.boss) && bossAwake(g, goal.boss), act: (g) => fell(g, goal.boss) }];
    case 'seals':
      return [A_SEAL];
    case 'ending':
      return ENDING_IDS.filter((id) => id !== 'silver_key').map(courtEnding);
    default:
      throw new Error(`The main line asks for something new ("${goal.kind}"): say in tests/storyStates.ts how it is done, and when it can be`);
  }
}

/** Whoever must be spoken with before a door lets by, anywhere. */
const KEEPERS: readonly string[] = worldLayout().dungeons.flatMap((d) => d.layout.def.rooms.flatMap((r) => r.hidden?.met ?? []));
const GIVERS: readonly string[] = NPCS.filter((n) => n.topics.some((t) => t.starts && QUESTS[t.starts].main)).map((n) => n.id);

const MOVES: readonly Move[] = [
  ...new Map([...[...GIVERS, ...KEEPERS].map(word), ...GOALS.flatMap(moveFor), GUIDES_ENDING].map((m) => [m.name, m])).values(),
];

/** Whether a move can be made now, by one who can come to the places `reach` says. */
function can(g: Game, m: Move, reach: (to: XZ) => boolean): boolean {
  if (!m.ready(g)) return false;
  const at = m.at(g);
  return at !== null && reach(at);
}

// ---- A situation, kept and taken up again ----

const SETS = ['slain', 'discovered', 'read', 'met', 'told'] as const;

interface Kept {
  sets: Record<(typeof SETS)[number], string[]>;
  quests: [string, number][];
  hunted: [string, number][];
  tracked: string | null;
  ending: string | null;
}

function keep(g: Game): Kept {
  const o = g.overworld!;
  const sets = Object.fromEntries(SETS.map((k) => [k, [...o[k]]])) as Kept['sets'];
  return { sets, quests: [...o.quests], hunted: [...o.hunted], tracked: o.tracked, ending: o.ending };
}

function takeUp(g: Game, s: Kept): void {
  const o = g.overworld!;
  for (const k of SETS) o[k] = new Set(s.sets[k]);
  o.quests = new Map(s.quests);
  o.hunted = new Map(s.hunted);
  o.tracked = s.tracked;
  o.ending = s.ending;
}

/** What tells one situation from another: all that the main line, its doors and its people go by. */
function nameOf(g: Game): string {
  const o = g.overworld!;
  const done = GOALS.map((goal) => {
    if (goal.kind === 'slay') return slain(g, goal.boss);
    if (goal.kind === 'reach') return o.discovered.has(goal.sign);
    return goal.kind === 'read' && o.read.has(goal.doc);
  });
  return [done.map(Number).join(''), sealsBroken(g), KEEPERS.map((n) => Number(o.met.has(n))).join(''), stagesOf(g), o.ending ?? ''].join('|');
}
const stagesOf = (g: Game): string => MAIN.map((id) => stageOf(g, id)).join();

/** The quests look at the world every half second: until they have no more to say of it. */
function settle(g: Game): void {
  for (let before = ''; before !== stagesOf(g); ) {
    before = stagesOf(g);
    g.frame = 0;
    questSystem(g);
  }
}

// ---- What the journal says ----

/** What whoever does as the journal says does next (either of two, where a mind may see the one or not), or what is wrong with what it says. */
function told(g: Game, ways: Ways, lead: Lead | null): { does: Move[] } | { wrong: string } {
  if (!lead) return { wrong: 'the journal says nothing of the main line' };
  const { goal, quest } = lead;
  const line = briefLine(goal, sealsBroken(g));
  if (lead.text.length < 20 || /[{}]|undefined/.test(lead.text + line)) return { wrong: `the journal's words are broken: "${lead.text}", "${line}"` };
  const [sees, blind] = [ways.from(g, 'sees'), ways.from(g, 'blind')];
  if (goal.kind === 'seals') {
    const region = SEAL_REGIONS.find((r) => lead.boss && r.bosses.includes(lead.boss));
    if (!region || sealBroken(g, region.id)) return { wrong: `the seals lead to ${lead.boss ?? 'no one'}, who holds none` };
    if (!blind(goalPlace({ kind: 'slay', boss: lead.boss! })!)) return { wrong: `the seals lead to ${lead.boss}, who cannot be come to` };
  }
  const moves = moveFor(goal);
  const open = moves.filter((m) => can(g, m, sees));
  if (!open.length) {
    const keeper = KEEPERS.find((n) => can(g, word(n), blind) && moves.some((m) => can(g, m, ways.from(g, 'blind', n))));
    return keeper ? { does: [word(keeper)] } : { wrong: `the journal leads to what cannot be done: ${moves[0].name}` }; // (the door says whose word it waits for: seals.ts `sealedHere`)
  }
  if (open.some((m) => can(g, m, blind))) return { does: open };
  const past = quest && QUESTS[quest].lenient ? QUESTS[quest].stages[stageOf(g, quest) + 1] : undefined; // only a mind sees the way: it must be one that can be gone past
  const on = past ? moveFor(past.goal).filter((m) => can(g, m, blind)) : [];
  return on.length ? { does: [...open, ...on] } : { wrong: `only insight or a failing mind shows the way on: ${open[0].name}` };
}

// ---- The search ----

interface Situation {
  name: string;
  kept: Kept;
  from?: { name: string; by: string };
}

export function searchStory(): Found {
  const g = createWorldGame();
  const ways = new Ways(g.overworld!.sign);
  const all = new Map<string, Situation>();
  const comesFrom = new Map<string, Set<string>>(); // for each, those from which one thing done leads to it
  const follows = new Map<string, string[]>(); // for each, where doing as the journal says leads
  const faults = new Map<string, Fault>();
  const saved = new Set<string>();
  let moves = 0;

  const wayTo = (s: Situation): string => {
    const way: string[] = [];
    for (let at: Situation | undefined = s; at?.from; at = all.get(at.from.name)) way.unshift(at.from.by);
    return way.join(' > ') || 'a new game';
  };
  const wrong = (s: Situation, what: string): void => {
    const known = faults.get(what);
    if (known) known.count++;
    else faults.set(what, { what, count: 1, way: wayTo(s) }); // (the nearest to a new game are come to first)
  };
  const arrive = (from?: Situation['from']): string => {
    settle(g);
    const name = nameOf(g);
    if (!all.has(name)) all.set(name, { name, kept: keep(g), ...(from && { from }) });
    return name;
  };
  /** A night's sleep: the same story, and the same next thing to do. Once for each set of stages, for a whole world is made to wake in. */
  const sleep = (s: Situation, lead: Lead | null): void => {
    if (saved.has(stagesOf(g))) return;
    saved.add(stagesOf(g));
    const woken = createWorldGame({ save: parseSave(JSON.stringify(snapshot(g)))! });
    settle(woken);
    if (nameOf(woken) !== s.name) wrong(s, 'a save and a load change the story');
    if (JSON.stringify(mainLead(woken)?.goal) !== JSON.stringify(lead?.goal)) wrong(s, 'a save and a load change what the journal leads to');
  };

  arrive();
  for (const s of all.values()) { // (a map goes on over what is added to it on the way)
    takeUp(g, s.kept);
    const lead = mainLead(g);
    sleep(s, lead);
    if (ended(g)) {
      if (lead) wrong(s, 'the journal leads on after the dream has ended');
      continue;
    }
    const says = told(g, ways, lead);
    if ('wrong' in says) wrong(s, says.wrong);
    const does = 'does' in says ? says.does.map((m) => m.name) : [];
    const sees = ways.from(g, 'sees');
    const doable = MOVES.filter((m) => can(g, m, sees));
    const next: string[] = [];
    for (const m of doable) {
      takeUp(g, s.kept);
      m.act(g);
      const to = arrive({ name: s.name, by: m.name });
      moves++;
      if (!comesFrom.has(to)) comesFrom.set(to, new Set());
      comesFrom.get(to)!.add(s.name);
      if (!does.includes(m.name)) continue;
      next.push(to);
      if (to === s.name) wrong(s, `doing as the journal says changes nothing: ${m.name}`);
    }
    follows.set(s.name, next);
  }

  // Doing only as the journal says comes to an ending, from everywhere. `null`: under way, so that to come to it again is to go in a circle.
  const steps = new Map<string, number | null>();
  const stepsFrom = (name: string): number => {
    const known = steps.get(name);
    if (known !== undefined) return known ?? Infinity;
    steps.set(name, null);
    const next = follows.get(name);
    const n = !next ? 0 : next.length ? 1 + Math.max(...next.map(stepsFrom)) : Infinity; // (none: the dream has ended)
    steps.set(name, n);
    return n;
  };
  let longest = 0;
  for (const s of all.values()) {
    const n = stepsFrom(s.name);
    if (n === Infinity) wrong(s, 'doing as the journal says never comes to an ending');
    else longest = Math.max(longest, n);
  }

  // No ending is ever shut, but the Guide's by its death.
  for (const id of ENDING_IDS) {
    const open = new Set([...all.values()].filter((s) => s.kept.ending === id).map((s) => s.name));
    for (const name of open) for (const before of comesFrom.get(name) ?? []) open.add(before);
    for (const s of all.values()) {
      const given = s.kept.ending !== null || (id === 'silver_key' && s.kept.sets.slain.includes(`boss:${UMR}`));
      if (!given && !open.has(s.name)) wrong(s, `the ending "${id}" is shut for good`);
    }
  }

  const endings = new Set([...all.values()].flatMap((s) => s.kept.ending ?? []));
  return { situations: all.size, moves, endings, longest, faults: [...faults.values()] };
}
