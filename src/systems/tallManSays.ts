/**
 * What the tall man says first, and what he does for one (2027-01-02; docs/OUTSIDENESS.md 5.4, docs/THE_TALL_MAN.md): his thanks where a horror has fallen and
 * the small thing he offers there, by what is wanting just then; the word on the evening, on his hill; what he says at a corner, as one parts from him, and
 * struck. The words are data/tallMan.ts's, what is asked and answered data/asks/tall_man*.ts's (answers.ts), and where he stands tallMan.ts's. He is one
 * man under four names (data/strangers.ts `HIM`): a word with him anywhere is a word with him. Pure: no Three.js.
 */

import { refused } from '../data/asks/tallManSteps';
import { courtesyDeed } from '../data/deeds';
import { courtesyKey, declinedKey, deedKey, heardKey, HE_SPOKE, markedKey } from '../data/outsideKeys';
import { poiKey } from '../data/pois';
import { REGIONS } from '../data/regions';
import { getEntity } from '../data/registry';
import { HIM, HIS_NAME } from '../data/strangers';
import { spokenAs, shown } from '../data/speech';
import { AT_THE_CORNER, COURTESIES, EVENING, FIRST_WORD, KINDNESSES, SENT_FOR, STRUCK, WHERE_HE_IS, type Courtesy, type Kindness } from '../data/tallMan';
import { TALL_MAN_ECHOES } from '../data/tallManEchoes';
import { HIS_KINDNESS, REFUSAL_PAYS } from '../data/tallManTuning';
import { distXZ } from '../core/geom';
import { poiSitesOf } from '../world/poiSites';
import { worldLayout } from '../world/placements';
import { paidFor } from './bounty';
import type { Game } from './components';
import { demoAllows } from './demo';
import { copyDue } from './fairCopy';
import { firstMeeting, sameMeeting, wordWith } from './meetings';
import { claimed, isTurned } from './outsideness';
import { bountyOf } from './relics';
import { hostId } from './seats';
import { stepDue } from './steps';

const [HILL, HERE, CORNER] = HIM;
const key = (what: string): string => heardKey(HILL, what);

/** What he says that one meeting is kept by: that a step was asked for and answered, and that he was struck. */
const STEP = `${HILL}.step`;
const BLOW = `${HILL}.struck`;
/** A step has been answered, so or so: he asks for no other at this meeting. */
export const stepAnswered = (g: Game): void => wordWith(g, STEP);
export const stepJustAnswered = (g: Game): boolean => sameMeeting(g, STEP);
/** He was struck, and it is that meeting still: he is nowhere. */
export const justStruck = (g: Game): boolean => sameMeeting(g, BLOW);

/** The next of some lines he says by turns: which, by what has been said of them. With `say` it is said; after the last they begin again. */
function byTurns(g: Game, what: string, lines: readonly string[], say: boolean): string {
  const told = g.overworld!.told;
  let n = lines.findIndex((_, i) => !told.has(key(`${what}.${i}`)));
  if (n < 0) {
    lines.forEach((_, i) => say && told.delete(key(`${what}.${i}`)));
    n = 0;
  }
  if (say) told.add(key(`${what}.${n}`));
  return lines[n]!;
}

// --- where something has fallen -----------------------------------------------------------------------------------------------------------------

/** The spawn in a land that fell last, of those that are put down for good. */
export function lastFallen(g: Pick<Game, 'overworld'>, land: string): string | undefined {
  const slain = g.overworld?.slain;
  if (!slain?.size) return undefined;
  const there = new Set(worldLayout().spawns.filter((s) => s.region === land && s.id.startsWith('boss:')).map((s) => s.id));
  return [...slain].reverse().find((id) => there.has(id));
}

/** His courtesy in a land, if it can be had there now: a horror has fallen, he was neither told nor turned down, and whoever he asks about has been met. Before the thing in the sky has been seen there is none. */
export function courtesyOpen(g: Game, land: string): Courtesy | null {
  const c = COURTESIES[land];
  const ow = g.overworld;
  if (!c || !ow || !claimed(g) || ow.told.has(courtesyKey(land)) || ow.told.has(deedKey(courtesyDeed(land))) || ow.told.has(declinedKey(land)) || (c.of && !ow.met.has(c.of))) return null;
  return lastFallen(g, land) ? c : null;
}

/** The step he would send for one about, if one is due and he has not: each once, and none that was refused. */
export function sentFor(g: Game): 1 | 2 | 3 | null {
  const step = claimed(g) ? stepDue(g) : null;
  return step && !g.overworld!.told.has(key(`sent_${step}`)) && !g.overworld!.told.has(refused(step)) ? step : null;
}

/** ...and says so. */
function sends(g: Game): readonly string[] {
  const step = sentFor(g);
  if (!step || firstMeeting(g, HILL)) return [];
  g.overworld!.told.add(key(`sent_${step}`));
  return [SENT_FOR[step]];
}

// --- what he offers -----------------------------------------------------------------------------------------------------------------------------

/** The nearest place of a land that nobody has come to yet, nor marked. */
function gapIn(g: Game, land: string): string | null {
  const me = g.ecs.c.transform.get(hostId(g))!.pos;
  const told = g.overworld!.told;
  const open = poiSitesOf(land).filter((s) => !told.has(poiKey(s.def.id)) && !told.has(markedKey(s.def.id)) && demoAllows(g, s));
  return open.sort((a, b) => distXZ(a, me) - distXZ(b, me))[0]?.def.id ?? null;
}

/** What is wanting, the first of it. */
function wanting(g: Game, land: string): Kindness {
  const p = g.player;
  const health = g.ecs.c.health.get(hostId(g));
  if (health && health.hp < health.max * HIS_KINDNESS.hurt) return 'wounds';
  if (p.reagent < p.reagentMax) return 'doses';
  if (g.ecs.c.drop.size) return 'echoes';
  return gapIn(g, land) ? 'place' : 'more';
}

/** What he has offered in a land, until it is done or turned down: whoever comes back to him is offered the same. */
const offers = new WeakMap<Game, { land: string; what: Kindness }>();
const offerIn = (g: Game, land: string): Kindness => {
  const was = offers.get(g);
  if (was?.land === land) return was.what;
  const what = wanting(g, land);
  offers.set(g, { land, what });
  return what;
};

/** It is done, at once. */
function does(g: Game, land: string): void {
  const what = offerIn(g, land);
  const [p, id] = [g.player, hostId(g)];
  if (!COURTESIES[land]!.silent) byTurns(g, what, KINDNESSES[what], true);
  offers.delete(g);
  const at = { ...g.ecs.c.transform.get(id)!.pos };
  const earns = (amount: number): void => {
    p.echoes += amount;
    g.events.emit('Echoes', { change: 'earned', amount, total: p.echoes });
  };
  if (what === 'wounds') {
    const h = g.ecs.c.health.get(id)!;
    const amount = h.max - h.hp;
    h.hp = h.max;
    g.events.emit('Healed', { entity: id, amount });
  } else if (what === 'doses') p.reagent = p.reagentMax;
  else if (what === 'echoes') {
    for (const [e, d] of [...g.ecs.c.drop]) {
      p.echoes += d.amount;
      g.events.emit('Echoes', { change: 'recovered', amount: d.amount, total: p.echoes });
      g.ecs.despawn(e);
    }
  } else if (what === 'place') {
    const poi = gapIn(g, land);
    if (poi) g.overworld!.told.add(markedKey(poi));
  } else earns(HIS_KINDNESS.echoes * (1 + Math.max(0, REGIONS.findIndex((r) => r.id === land))));
  g.events.emit('Kindness', { what, land, at });
}

/** What the horror paid is a tenth heavier, and he does not mention it. */
function heavier(g: Game, land: string): void {
  offers.delete(g);
  const fell = lastFallen(g, land);
  const def = fell && getEntity(worldLayout().spawns.find((s) => s.id === fell)!.entity);
  const amount = def ? Math.round(bountyOf(g, paidFor(def)) * REFUSAL_PAYS) : 0;
  if (!amount) return;
  g.player.echoes += amount;
  g.events.emit('Echoes', { change: 'earned', amount, total: g.player.echoes });
}

// --- what he says ---------------------------------------------------------------------------------------------------------------------------------

/** He has said his first word aloud already, before he was spoken with (tallMan.ts). */
const greeted = new WeakMap<Game, true>();

/** Says a line of his over the world, as anybody's voice is heard there: with its words, low on the screen. */
function aloud(g: Game, line: string): void {
  g.events.emit('Overheard', { name: HIS_NAME, text: shown(line) });
  g.events.emit('Said', { speaker: spokenAs(HILL), text: shown(line) });
}

/** The first thing he ever says, to somebody's back; false where he has said it, or has no word for it here. */
export function speaksFirst(g: Game, land: string): boolean {
  const told = g.overworld!.told;
  if (greeted.has(g) || told.has(HE_SPOKE) || COURTESIES[land]?.silent) return false;
  greeted.set(g, true);
  aloud(g, FIRST_WORD);
  return true;
}

/** Struck, he says one thing, and is gone. */
export function takesIt(g: Game): void {
  const told = g.overworld!.told;
  aloud(g, STRUCK[told.has(key('struck')) ? 1 : 0]!);
  told.add(key('struck'));
  wordWith(g, BLOW);
}

/** What he says as he is spoken with, before anything is asked. Call it once, as the talk begins, after any remark of his (`remarked`). */
export function hisLines(g: Game, who: string, remarked: boolean): readonly string[] {
  const ow = g.overworld;
  if (!ow) return [];
  if (who === HERE) {
    const land = ow.region ?? '';
    const c = courtesyOpen(g, land);
    if (!c) {
      const sent = sends(g);
      if (sent.length) ow.told.add(HE_SPOKE);
      return sent;
    }
    const what = offerIn(g, land);
    if (c.silent) return [c.thanks];
    const first = !ow.told.has(HE_SPOKE) && !greeted.has(g) ? [FIRST_WORD] : [];
    ow.told.add(HE_SPOKE);
    return [...first, c.thanks, byTurns(g, what, KINDNESSES[what], false)];
  }
  ow.told.add(HE_SPOKE);
  if (who === CORNER) return [byTurns(g, 'corner', AT_THE_CORNER, true)];
  return remarked || asksNow(g) ? [] : [byTurns(g, 'evening', EVENING, true)];
}

/** Whether there is something on the hill that goes before the evening: a step that is due, or his fair copy. */
function asksNow(g: Game): boolean {
  const step = stepDue(g);
  return copyDue(g) || (!!step && !g.overworld!.told.has(refused(step)) && !firstMeeting(g, HILL) && !stepJustAnswered(g));
}

/** Where he is to be found: said once, as the first meeting ends. */
function whereHeIs(g: Game): readonly string[] {
  const told = g.overworld!.told;
  if (!told.has(HE_SPOKE) || told.has(key('where'))) return [];
  told.add(key('where'));
  return [WHERE_HE_IS];
}

const echoWaits = (land: string): string => `echo:${land}`;
const echoKey = (land: string): string => key(`echo_${land}`);

/** What comes back of what he was told, if it is this one's to say now: once, some evenings later, and not if it was taken back. Who it is depends on who is past muttering by then (`mute`). */
export function echoOf(g: Game, who: string, mute: (who: string) => boolean): { land: string; line: string } | null {
  const ow = g.overworld;
  if (!ow?.told.has(HE_SPOKE)) return null;
  for (const [land, echo] of Object.entries(TALL_MAN_ECHOES)) {
    if (!ow.told.has(courtesyKey(land)) || isTurned(g, courtesyDeed(land)) || ow.told.has(echoKey(land)) || ow.said.has(echoWaits(land))) continue;
    const says = echo.or && mute(echo.who) ? echo.or : echo;
    if (says.who === who) return { land, line: says.line };
  }
  return null;
}
/** It has been heard. */
export const echoHeard = (g: Game, land: string): void => void g.overworld!.told.add(echoKey(land));

/** What comes of an answer to him, beyond what the answer itself does, and what he says after it. */
export function hisAnswer(g: Game, who: string, question: string, reply: string): readonly string[] {
  if (who !== HERE || !COURTESIES[question]) return [];
  if (reply === 'told') {
    does(g, question);
    g.overworld!.said.add(echoWaits(question)); // (what comes of it is not heard before the next rest: overheard.ts)
  }
  else if (reply === 'rather_not') heavier(g, question);
  else return [];
  if (COURTESIES[question]!.silent) return [];
  const where = whereHeIs(g);
  return where.length ? where : sends(g);
}

/** What he says to whoever goes without an answer: once, where he is to be found. */
export const hisParting = (g: Game, who: string): readonly string[] => (who === HERE && g.overworld ? whereHeIs(g) : []);
