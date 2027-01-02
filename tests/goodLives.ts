/**
 * Lives made up at random, for the reckoning of the page (tests/good.test.ts, tests/roads.test.ts; docs/OUTSIDENESS.md 3): one thing after another
 * out of all that there is to be answered, laid down, done for the tall man, turned down, put right, brought through or lost, signed and undone,
 * with rests between; and for stretches at a time rather for him, or rather against him, as people play. Who is met when, and what has to have
 * been said before, is left out on purpose: it is the reckoning that is tried, and it has to hold in whatever order things come.
 */

import { ASKS } from '../src/data/asks';
import type { Reply } from '../src/data/asks/types';
import { CARE_IDS, type CareId } from '../src/data/careFolk/types';
import { courtesyDeed, DEEDS, gaveDeed, HIS_ERRANDS, isChalk, lostDeed, stoneDeed } from '../src/data/deeds';
import { goodOf } from '../src/data/good';
import { CONFIDED, courtesyKey, declinedKey, keptKey, laidKey, replyKey } from '../src/data/outsideKeys';
import { npcDef } from '../src/data/npcs';
import { PLACE_PEOPLE } from '../src/data/placePeople';
import { QUESTS } from '../src/data/quests';
import { REGIONS } from '../src/data/regions';
import { shutIn } from '../src/data/shutIns';
import { burnLeaf, northLine, sayName } from '../src/systems/byHand';
import type { Game } from '../src/systems/components';
import { copyDue, goBy } from '../src/systems/fairCopy';
import { canTurn, deed, keepGood, outsideness, outsideStage, standBy, takeStep, turn } from '../src/systems/outsideness';
import { namesStoodBy } from '../src/systems/roads';
import { standingAt } from '../src/systems/standing';
import { stepDue } from '../src/systems/steps';
import { worldLayout } from '../src/world/placements';

/** Numbers of one life, the same each time (mulberry32). */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** One way of answering one thing: what it does, and whether it is for him, well done, or neither. */
export interface Way {
  id: string;
  side: 'his' | 'good' | 'none';
  do(g: Game): void;
}
/** One thing that is answered once, with its ways. */
export interface Choice {
  id: string;
  who: string;
  ways: readonly Way[];
}

const sideOf = (deedId: string | undefined, ...keys: (string | undefined)[]): Way['side'] => (deedId ? 'his' : keys.some((k) => k && goodOf(k)) ? 'good' : 'none');
const reply = (who: string, question: string, r: Reply): Way => ({
  id: r.id, side: sideOf(r.deed, replyKey(who, question, r.id), r.keeps),
  do(g) {
    if (r.deed) deed(g, r.deed);
    keepGood(g, replyKey(who, question, r.id));
    if (r.keeps) keepGood(g, r.keeps);
    if (r.stood) standBy(g, who);
  },
});

/** Everything that can be answered or set down one way or another, once. */
export const CHOICES: readonly Choice[] = [
  ...[...Object.entries(ASKS), ...PLACE_PEOPLE.map((p) => [p.id, p.asks] as const)].filter(([who]) => who !== 'tall_man').flatMap(([who, asks]) => asks.questions
    .filter((q) => !q.anew && !q.replies.some((r) => r.keeps?.startsWith(replyKey(who, '', '').slice(0, -1)))) // (what is asked a second time, later, is the same thing: it is answered once)
    .map((q): Choice => ({ id: `${who}.${q.id}`, who, ways: q.replies.filter((r) => !r.asking).map((r) => reply(who, q.id, r)) }))),
  ...Object.entries(QUESTS).flatMap(([id, q]) => q.stages.flatMap(({ goal }): Choice[] => (goal.kind !== 'lay' ? [] : [{
    id: `${id}:lay`, who: id,
    ways: goal.at.map((l) => ({ id: l.id, side: sideOf(l.deed, laidKey(goal.thing, l.id)), do: (g) => { keepGood(g, laidKey(goal.thing, l.id)); if (l.deed) deed(g, l.deed); } })),
  }]))),
  ...Object.entries(DEEDS).flatMap(([id, d]): Choice[] => (d.realm && id === courtesyDeed(d.realm) ? [{
    id, who: 'tall_man',
    ways: [
      { id: 'told', side: 'his', do: (g) => { deed(g, id); g.overworld!.told.add(courtesyKey(d.realm!)); } },
      { id: 'declined', side: 'good', do: (g) => void keepGood(g, declinedKey(d.realm!)) },
    ],
  }] : [])),
  ...CARE_IDS.map((id): Choice => ({
    id: `care:${id}`, who: id,
    ways: [
      { id: 'kept', side: 'good', do: (g) => void keepGood(g, keptKey(id)) },
      { id: 'lost', side: 'his', do: (g) => void deed(g, lostDeed(id)) },
      ...(gaveDeed(id) ? [{ id: 'gave', side: 'his', do: (g: Game) => void deed(g, gaveDeed(id)!) } as const] : []),
    ],
  })),
];

const ALONE = [...HIS_ERRANDS, ...Object.keys(DEEDS).filter((id) => id.startsWith(stoneDeed('')) || isChalk(id))];

/** What a life has still before it: each choice once. */
export interface Life {
  g: Game;
  roll: () => number;
  left: Choice[];
}
export const newLife = (g: Game, seed: number): Life => ({ g, roll: dice(seed), left: [...CHOICES] });

/** One thing more of a life, and its name. `forHim` (0..1): how likely he does it the tall man's way. */
export function live(l: Life, forHim: number): string {
  const { g, roll } = l;
  const pick = <T>(of: readonly T[]): T | undefined => of[Math.floor(roll() * of.length)];
  const x = roll();
  if (x < 0.1) {
    g.events.emit('Rested', {} as never);
    return 'rest';
  }
  if (x < 0.25 && roll() < forHim) {
    const due = stepDue(g);
    if (due && takeStep(g, due)) return `step ${due}`;
  }
  if (x < 0.4) {
    if (roll() < forHim) {
      if (copyDue(g) && goBy(g, 'his')) return 'copy his';
      const id = pick(ALONE.filter((d) => !g.overworld!.told.has(`deed:${d}`)));
      return id && deed(g, id) ? `alone ${id}` : 'nothing';
    }
    const id = pick(Object.keys(DEEDS).filter((d) => canTurn(g, d)));
    if (!id || !turn(g, id)) return 'nothing';
    for (const { inquiries } of Object.values(ASKS)) for (const q of inquiries) if (q.turn === id && q.keeps) g.overworld!.told.add(q.keeps); // (what they give with it: Carter his last turn)
    return `right ${id}`;
  }
  if (x < 0.44 && roll() > forHim) {
    if (burnLeaf(g)) return 'leaf burnt';
    if (sayName(g)) return 'name said';
    const id = northLine(g);
    if (id && turn(g, id)) return `north ${id}`;
    return goBy(g, 'mine') ? 'copy mine' : 'nothing';
  }
  const i = Math.floor(roll() * l.left.length);
  const c = l.left[i];
  if (!c) return 'nothing';
  l.left.splice(i, 1);
  const want = roll() < forHim ? 'his' : 'good';
  const way = pick(c.ways.filter((w) => w.side === want)) ?? pick(c.ways);
  way?.do(g);
  return `${c.id}.${way?.id}`;
}

/** Lives on for so many things: for stretches rather his way, or rather not. */
export function liveOn(l: Life, things: number, seen: (what: string, before: number) => void = () => undefined): void {
  let forHim = l.roll();
  for (let i = 0; i < things; i++) {
    if (l.roll() < 0.06) forHim = l.roll() < 0.4 ? l.roll() : l.roll() < 0.5 ? 0.02 : 0.98;
    const before = outsideness(l.g);
    seen(live(l, forHim), before);
  }
}

// ---- three lives from the first night to the last (docs/OUTSIDENESS.md 12) --------------------------------------------------------------------
const CARE_LAND: Record<CareId, string> = { surveyor: 'arkham', ward_father: 'providence', zadok: 'innsmouth', casey: 'innsmouth', nathaniel: 'pnakotus', b67: 'yuggoth', zann: 'piping_dark' };
/** The land in which something is to be answered: where whoever asks it stands, or lives, or where it is done. */
function landOf(c: Choice): string {
  if (c.id.startsWith('care:')) return CARE_LAND[c.who as CareId];
  if (c.who === 'tall_man') return DEEDS[c.id]!.realm!;
  if (c.id.endsWith(':lay')) { // (whoever sends one with it)
    const asker = PLACE_PEOPLE.find((p) => p.quest === c.who);
    if (asker) return asker.region;
  }
  const person = PLACE_PEOPLE.find((p) => p.id === c.who);
  if (person) return person.region;
  return shutIn(c.who)?.region ?? worldLayout().signs.find((s) => s.id === npcDef(c.who)?.sign)?.region ?? 'hub';
}

/** What one plays by: whether a thing is done his way (`his`), well (`good`), or as neither. `i` counts what there was a choice about. */
export type Manner = (i: number, land: number) => Way['side'];
export interface Leg {
  land: string;
  stage: number;
  sum: number;
  names: number; // on the page "Those I stood by", by the end of this land: what the good road's own steps are counted in (docs/OUTSIDENESS.md 8)
  stands: number; // and the step of that road he is on
  his: number; // things done his way in this land
  good: number; // and well
}

/**
 * One life by land, in the order of the main road, as somebody lives it who leaves nothing out: in each land what people ask there, then its horror falls and he has his
 * courtesy, then the errands and stones there are, for whoever does those; the step that is due,
 * for whoever takes it (`signs`); so many things put right, the last first (`right`); and a rest, or several (`rests`).
 */
export function byLand(g: Game, manner: Manner, more: { signs?: boolean; right?: (land: number) => number; rests?: number } = {}): Leg[] {
  const legs: Leg[] = [];
  const alone = [...ALONE];
  let i = 0;
  for (const [n, { id: land }] of REGIONS.entries()) {
    const leg: Leg = { land, stage: 0, sum: 0, names: 0, stands: 0, his: 0, good: 0 };
    const doIt = (c: Choice): void => {
      const his = c.ways.find((w) => w.side === 'his');
      const good = c.ways.find((w) => w.side === 'good');
      if (!his && !good) return;
      const want = his ? manner(i++, n) : manner(0, n); // (where there is no wrong side one does what is right, unless one never does)
      const way = c.ways.find((w) => w.side === want) ?? c.ways.find((w) => w.side === 'none');
      way?.do(g);
      if (way?.side === 'his') leg.his++;
      if (way?.side === 'good') leg.good++;
    };
    const here = CHOICES.filter((c) => landOf(c) === land);
    for (const c of here.filter((x) => x.who !== 'tall_man')) doIt(c);
    for (const id of REGIONS.find((r) => r.id === land)!.bosses) g.overworld!.slain.add(`boss:${id}`);
    for (const c of here.filter((x) => x.who === 'tall_man')) doIt(c);
    for (const id of alone.splice(0, 2)) if (manner(i++, n) === 'his' && deed(g, id)) leg.his++;
    const due = stepDue(g);
    if (due && more.signs && [0, 1].some((k) => manner(k, n) === 'his')) takeStep(g, due);
    for (let k = more.right?.(n) ?? 0; k > 0; k--) {
      const last = Object.keys(DEEDS).filter((id) => canTurn(g, id)).at(-1);
      if (last && turn(g, last)) leg.good++;
      if (last === 'nothing_seen') g.overworld!.told.add(CONFIDED); // (taking that back is telling them: data/asks/elwood.ts `pale_back`)
    }
    for (let k = more.rests ?? 1; k > 0; k--) g.events.emit('Rested', {} as never);
    legs.push({ ...leg, stage: outsideStage(g), sum: outsideness(g), names: namesStoodBy(g).length, stands: standingAt(g) });
  }
  return legs;
}
