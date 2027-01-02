/**
 * What is a little wrong (2027-01-02; docs/OUTSIDENESS.md 6.2, docs/THE_VOICE.md; the words: data/wrongs.ts). Seldom, a thing is not as it is: a paper
 * read before, a line in the notebook, a mark on the map, a window, a letter from nobody, a row among what he could ask. When one is due, one of
 * each kind that could be is made ready, and never of the kind that was last; the first that he comes by is the one that is seen, and the others were
 * never there. Whoever draws such a thing asks here whether it is wrong now (`wrongPaper`, `wrongNote`, ...), and nobody else asks (tests/wrongThings.test.ts
 * holds the list of them): what somebody says, the grades of danger, the lead, prices, figures and the endings are never false.
 *
 * None of it holds: beside an Elder Sign, for some minutes after Laudanum, and at a second look everything is what it is. The first time in a
 * journey that he sees through one, one quiet line says so. What is wrong costs nothing and leads to no death: a mark has something lying where it is, a
 * letter says what is so, and a row that is not his does nothing at all. Draws nothing from the game's chance. Pure: no Three.js.
 */

import { distXZ, wrapAngle, yawOf, type V3, type XZ } from '../core/geom';
import { hash2 } from '../core/rng';
import { STILL, VOICE, WRONG } from '../data/influenceTuning';
import { courtesyKey, declinedKey, seenThroughKey, wrongKey } from '../data/outsideKeys';
import { hoardName } from '../data/pois';
import { getEntity } from '../data/registry';
import { A_FRIENDS_LINE, SEEN_THROUGH, WRONG_AT_MOST, WRONG_BY_STAGE, WRONG_FOR_A_REFUSER, WRONG_LETTERS, WRONG_LINES, WRONG_PAGES, WRONG_REPLIES, WRONG_WINDOW, type WrongChannel, type WrongPage, type WrongReply } from '../data/wrongs';
import { chunkContent } from '../world/chunks';
import { hasLineOfSight } from '../world/colliders';
import { worldLayout } from '../world/placements';
import { houseHalf } from '../world/houseAddons';
import { monumentOf } from '../world/monumentPlan';
import { poiSite, poiSitesOf } from '../world/poiSites';
import type { Prop } from '../world/props';
import { regionPlan } from '../world/regionPlan';
import { REGIONS } from '../data/regions';
import { chunkOf } from '../world/worldMap';
import { atPeace, chosen, clearSight, longSince, MISLEADS } from './atPeace';
import { isAway, isGone } from './careKept';
import type { Game } from './components';
import { stands } from './conditions';
import { demoAllows } from './demo';
import { came, frames, hush, influenceOf, now, seconds, type WrongNow } from './influenceState';
import { spent } from './moments';
import { freeHand, outsideStage } from './outsideness';
import { hostId } from './seats';
import { standingAt } from './standing';
import { newest } from './voice';

const KINDS = Object.keys(WRONG_AT_MOST) as WrongChannel[];
const MARK = 'mark.'; // the marks have no words of their own: theirs are kept by the place they stand at

const me = (g: Game): { pos: V3; yaw: number } => g.ecs.c.transform.get(hostId(g))!;
const wasShown = (g: Game, id: string): boolean => g.overworld!.told.has(wrongKey(id));
const chance = (g: Game, salt: number): number => hash2(influenceOf(g).saw + now(g), shownOf(g), salt);

/** The ids of each kind, to count by. */
const IDS: Readonly<Record<Exclude<WrongChannel, 'mark'>, readonly string[]>> = {
  page: WRONG_PAGES.map((w) => w.id),
  journal: WRONG_LINES.map((w) => w.id),
  window: ['window'],
  rumor: WRONG_LETTERS.map((w) => w.id),
  reply: WRONG_REPLIES.map((w) => w.id),
};
const ofKind = (g: Game, kind: WrongChannel): number => (kind === 'mark' ? [...g.overworld!.told].filter((k) => k.startsWith(wrongKey(MARK))).length : IDS[kind].filter((id) => wasShown(g, id)).length);
/** How many of them there have been in this journey. */
export const shownOf = (g: Game): number => influenceOf(g).shown.reduce((n, k) => n + k, 0);

/** Whoever has been asked by the tall man, and has said no each time. */
export const refuses = (g: Game): boolean => freeHand(g) && [...g.overworld!.told].some((k) => k.startsWith(declinedKey(''))) && ![...g.overworld!.told].some((k) => k.startsWith(courtesyKey('')));

/** Whether there may be another at this stage. */
function more(g: Game): boolean {
  const stage = outsideStage(g);
  if (!stage || stage === 5 || standingAt(g) >= VOICE.goodEnds) return false;
  return refuses(g) ? shownOf(g) < WRONG_FOR_A_REFUSER : influenceOf(g).shown[stage]! < WRONG_BY_STAGE[stage];
}

/** The lands he has walked in: one of their Elder Signs is known. */
const walked = (g: Game, region: string): boolean => g.overworld!.region === region || worldLayout().signs.some((s) => s.region === region && g.overworld!.discovered.has(s.id));

/** Foes above him about a spot: what nobody is to be sent into. */
function dangers(region: string, at: XZ): number {
  const r = REGIONS.find((x) => x.id === region);
  const near = [...worldLayout().spawns, ...(r ? [...regionPlan(r).spawns.values()].flat() : [])].filter((s) => distXZ(s.at, at) < WRONG.mark.foes);
  return near.reduce((n, s) => n + (s.unique ? 2 : (getEntity(s.entity)?.tier ?? 'lesser') !== 'lesser' ? 1 : 0), 0);
}

/** Something that is there, near enough to go to, in the order in which it is worth the walk: a place not found; a hoard or a flask not taken; a view. */
export function somethingThere(g: Game): { id: string; x: number; z: number } | null {
  const ow = g.overworld!;
  const region = ow.region;
  if (!region || !walked(g, region)) return null;
  const from = me(g).pos;
  const may = (at: XZ): boolean => ((d) => d <= WRONG.mark.within && d >= WRONG.mark.least)(distXZ(at, from)) && demoAllows(g, at) && dangers(region, at) <= 1;
  const sites = poiSitesOf(region).filter((s) => !wasShown(g, MARK + s.def.id) && may(s)).sort((a, b) => distXZ(a, from) - distXZ(b, from));
  const site = sites.find((s) => !ow.told.has(`poi:${s.def.id}`)) ?? sites.find((s) => s.def.hoard && !ow.read.has(hoardName(s.def.id)));
  if (site) return { id: MARK + site.def.id, x: site.x, z: site.z };
  const lies = worldLayout().tomes.find((t) => t.region === region && !ow.read.has(t.name) && !wasShown(g, MARK + t.name) && may(t.at));
  if (lies) return { id: MARK + lies.name, x: lies.at.x, z: lies.at.z };
  const view = sites.find((s) => monumentOf(s.def.id));
  return view ? { id: MARK + view.def.id, x: view.x, z: view.z } : null;
}

/** One of a list that could be, by chance. */
function pick<T extends { id: string; from: number }>(g: Game, all: readonly T[], salt: number, could: (w: T) => boolean): T | undefined {
  const left = all.filter((w) => w.from <= outsideStage(g) && !wasShown(g, w.id) && could(w));
  return left[Math.floor(chance(g, salt) * left.length)];
}
const here = (g: Game, who: string): boolean => !isGone(g, who) && !isAway(g, who);

/** Whether an answer that is not his could stand among those to this person. */
export const couldAnswer = (g: Game, who: string): boolean => here(g, who) && WRONG_REPLIES.some((w) => w.who === who && (!w.cond || stands(g, w.cond, who)));

/** What of one kind could be wrong next. */
function candidate(g: Game, kind: WrongChannel): Partial<WrongNow> & { id: string } | null {
  const cond = (w: { cond?: Parameters<typeof stands>[1] }, who?: string): boolean => !w.cond || stands(g, w.cond, who);
  switch (kind) {
    case 'page': return pick(g, WRONG_PAGES, 11, (w) => g.overworld!.read.has(w.paper) && cond(w)) ?? null;
    case 'journal': return g.overworld!.quests.size ? pick(g, WRONG_LINES, 12, (w) => cond(w)) ?? null : null;
    case 'rumor': return pick(g, WRONG_LETTERS, 13, (w) => ((s) => !!s && demoAllows(g, s) && walked(g, s.def.region))(poiSite(w.place)) && cond(w)) ?? null;
    case 'reply': return pick(g, WRONG_REPLIES, 14, (w) => here(g, w.who) && cond(w, w.who)) ?? null;
    case 'window': return isMarked() || wasShown(g, 'window') || outsideStage(g) < WRONG_WINDOW.from || !WRONG_WINDOW.lands.includes(g.overworld!.region ?? '') ? null : { id: 'window' };
    case 'mark': return influenceOf(g).mark ? null : somethingThere(g);
  }
}

/** Another may come: one of each kind is made ready, but not of the kind that was last. */
function ready(g: Game): void {
  const i = influenceOf(g);
  const t = now(g);
  i.now = KINDS.filter((k) => k !== i.kind && ofKind(g, k) < WRONG_AT_MOST[k]).flatMap((kind) => {
    const c = candidate(g, kind);
    return c ? [{ id: c.id, kind, at: t, shown: -1, ...(kind === 'mark' && { x: c.x, z: c.z }) }] : [];
  });
}

/** Whether what is ready may be seen now. He was at peace when he opened it: the clock of the game may stand meanwhile. */
const may = (g: Game): boolean => !!g.overworld && !!g.overworld.influence && more(g) && longSince(g) && !clearSight(g) && (peaceful.get(g) ?? false);
const peaceful = new WeakMap<Game, boolean>(); // at the last step at which nothing lay over the picture
const readied = (g: Game, kind: WrongChannel): WrongNow | undefined => g.overworld?.influence?.now.find((w) => w.kind === kind);

/** He has come by it: it is the one that is wrong, and the others were never there. */
function show(g: Game, w: WrongNow): void {
  const i = influenceOf(g);
  g.overworld!.told.add(wrongKey(w.id));
  w.shown = now(g);
  i.now = [w];
  i.kind = w.kind;
  i.shown[outsideStage(g)]!++;
  i.wrong = now(g) + frames(WRONG.least * (1 + WRONG.more * chance(g, 15)) * (standingAt(g) >= VOICE.goodFrom ? VOICE.good : 1));
  came(g);
}
/** It is over: `through`, he has looked twice. */
function over(g: Game, w: WrongNow, through: boolean): void {
  const i = influenceOf(g);
  i.now = i.now.filter((x) => x !== w);
  if (!through) return;
  const told = g.overworld!.told;
  const words = [...told].some((k) => k.startsWith(seenThroughKey(''))) ? undefined : SEEN_THROUGH[w.kind];
  told.add(seenThroughKey(w.id));
  hush(g, STILL.through);
  g.events.emit('SeenThrough', { id: w.id, ...(words && { words }) });
}

/** With the setting "Marked" what is wrong stands in browner ink from the first. */
export const isMarked = (): boolean => chosen.misleads === MISLEADS.marked;

// --- what asks: each where the thing is drawn, as it is opened, and then it only looks

/** A paper is opened to be read: the sentence of it that is another this once; null, it says what it says. The second time it is looked at is the one that sees through it. */
export function wrongPaper(g: Game, paper: string): WrongPage | null {
  const w = readied(g, 'page');
  const page = w && WRONG_PAGES.find((p) => p.id === w.id);
  if (!w || page?.paper !== paper) return null;
  if (w.shown >= 0) return over(g, w, true), null;
  if (!may(g)) return null;
  show(g, w);
  return page;
}

/** ...and as it was read last: what is seen of it in the notebook while it is not open. */
export function paperNow(g: Game, paper: string): WrongPage | null {
  const w = readied(g, 'page');
  const page = w && w.shown >= 0 ? WRONG_PAGES.find((p) => p.id === w.id) : undefined;
  return page?.paper === paper ? page : null;
}

/** The notebook is opened: the line under its newest note that is not in his hand, for as long as it stays open. */
export function openNotebook(g: Game): void {
  spent(g, 'note_written'); // (what was new in it has been looked at: moments.ts)
  if (!g.overworld?.influence) return;
  const i = influenceOf(g);
  const w = readied(g, 'journal');
  if (!w) return;
  if (w.shown >= 0) return over(g, w, true);
  if (w.id === A_FRIENDS_LINE.id) {
    show(g, w);
    i.friend = newest(g);
    i.now = [];
    return;
  }
  if (may(g)) show(g, w);
}
/** It is closed: what stands in its margins has been before his eyes. */
export function closeNotebook(g: Game): void {
  for (const m of g.overworld?.influence?.margins ?? []) m.read = true;
}
/** ...and what stands there, on the page it stands on. */
export function wrongNote(g: Game, page: string): { says: string; who?: string } | null {
  const i = g.overworld?.influence;
  if (!i) return null;
  if (i.friend === page) return { says: A_FRIENDS_LINE.says, who: A_FRIENDS_LINE.who };
  const w = readied(g, 'journal');
  const line = w && w.shown >= 0 && newest(g) === page ? WRONG_LINES.find((l) => l.id === w.id) : undefined;
  return line ? { says: line.seems } : null;
}

/** The map is opened: a mark that was not there. It stays until he has stood at it, or looks again beside an Elder Sign. */
export function openMap(g: Game): void {
  const i = g.overworld?.influence;
  if (!i) return;
  if (i.mark && clearSight(g)) return through(g);
  const w = readied(g, 'mark');
  const at = w && !i.mark && may(g) ? somethingThere(g) : null; // (chosen from where he stands as he opens it)
  if (!w || !at) return;
  show(g, Object.assign(w, at));
  i.mark = at;
  i.now = [];
}
export const wrongMark = (g: Game): XZ | null => g.overworld?.influence?.mark ?? null;
function through(g: Game): void {
  const i = influenceOf(g);
  const mark = i.mark!;
  i.mark = null;
  over(g, { id: mark.id, kind: 'mark', at: 0, shown: 0 }, true);
}

/** The house whose window has a light in it now, which is dark; and the picture tells it has been seen (render/wrongWindow.ts). */
export const wrongWindow = (g: Game): WrongNow | null => ((w) => (w && w.x !== undefined ? w : null))(readied(g, 'window'));
export function windowSeen(g: Game): void {
  const w = wrongWindow(g);
  if (w && w.shown < 0) show(g, w);
}
/** ...no window of that house can be seen from here (it has none on that side): another, or another time. */
export const noWindow = (g: Game): void => ((w) => void (w && w.shown < 0 && (w.x = w.z = w.y = w.yaw = undefined)))(wrongWindow(g));

/** Somebody has had their say: a letter that comes from nobody. It is not theirs, and they do not know of it. */
export function wrongLetter(g: Game): string | null {
  const w = readied(g, 'rumor');
  const letter = w && WRONG_LETTERS.find((l) => l.id === w.id);
  if (!w || !letter || w.shown >= 0 || !may(g)) return null;
  show(g, w);
  influenceOf(g).now = [];
  return letter.seems;
}

/** A row among what he could ask them that is not his. It is there in one talk, taken or not. */
export function wrongRow(g: Game, who: string): WrongReply['reply'] | null {
  const w = readied(g, 'reply');
  const row = w && WRONG_REPLIES.find((r) => r.id === w.id);
  return w && row?.who === who && (w.shown >= 0 || may(g)) ? row.reply : null;
}
export function rowSeen(g: Game, who: string): void {
  const w = readied(g, 'reply');
  if (w && w.shown < 0 && wrongRow(g, who)) show(g, w);
}

const isHouse = (p: Prop): boolean => p.kind === 'house';
/** A house before him whose front he sees, far enough off and of two floors, with nobody at home that he knows of. */
export function houseAhead(g: Game): Prop | null {
  const { from, to, ahead, high } = WRONG.window;
  const at = me(g);
  const region = g.overworld!.region;
  const r = REGIONS.find((x) => x.id === region);
  const known = r ? regionPlan(r).shutIns.map((s) => s.house) : [];
  const [cx, cz] = [chunkOf(at.pos.x), chunkOf(at.pos.z)];
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const p of chunkContent(cx + i, cz + k)?.props ?? []) {
    if (!isHouse(p) || p.h < high * 2 || known.some((h) => distXZ(h, p) < 1)) continue;
    const d = distXZ(p, at.pos);
    const way = yawOf(p.x - at.pos.x, p.z - at.pos.z);
    if (d < from || d > to || Math.abs(wrapAngle(way - at.yaw)) > (ahead * Math.PI) / 180 / 2) continue;
    if (Math.cos(wrapAngle(way + Math.PI - p.yaw)) < 0.6) continue; // (its front is turned to him)
    const out = houseHalf(p)[1] + 0.5;
    const front = { x: p.x + Math.sin(p.yaw) * out, y: p.y + high + 0.8, z: p.z + Math.cos(p.yaw) * out };
    if (hasLineOfSight(g.world, { x: at.pos.x, y: at.pos.y + 1.6, z: at.pos.z }, front)) return p;
  }
  return null;
}
function windowSystem(g: Game): void {
  const w = readied(g, 'window');
  if (!w) return;
  if (w.x === undefined) {
    const walks = ((m) => !!m && Math.hypot(m.vx, m.vz) > 0.5)(g.ecs.c.mover.get(hostId(g)));
    const house = walks && may(g) ? houseAhead(g) : null;
    if (house) Object.assign(w, { x: house.x, y: house.y, z: house.z, yaw: house.yaw });
    return;
  }
  const d = distXZ({ x: w.x, z: w.z! }, me(g).pos);
  if (w.shown < 0) return void ((d > WRONG.window.to * 1.3 || !may(g)) && noWindow(g));
  if (d < WRONG.window.dark) return over(g, w, true); // (it is dark, and was not)
  if (d > WRONG.window.to * 1.6 || seconds(now(g) - w.shown) > WRONG.window.lasts) over(g, w, false);
}

/** A few times a second, once the thing in the sky has been seen. */
export function wrongSystem(g: Game): void {
  if (g.frame % VOICE.look) return;
  const i = influenceOf(g);
  if (!g.sheltered && g.player.listening === null) {
    peaceful.set(g, atPeace(g));
    if (i.now.some((w) => w.kind === 'reply' && w.shown >= 0)) i.now = []; // (that talk is over)
  }
  if (i.mark && distXZ(i.mark, me(g).pos) < WRONG.mark.there && atPeace(g)) through(g);
  windowSystem(g);
  if (i.now.some((w) => w.shown >= 0) || now(g) < i.wrong || !more(g)) return;
  if (i.now.length && seconds(now(g) - i.now[0]!.at) < WRONG.stands) return;
  if (chosen.misleads === MISLEADS.never || g.coop) return void (i.now = []);
  if (friendDue(g)) i.now = [{ id: A_FRIENDS_LINE.id, kind: 'journal', at: now(g), shown: -1 }];
  else ready(g);
}

/** For whoever has said no each time, in place of the last of them. */
function friendDue(g: Game): boolean {
  if (wasShown(g, A_FRIENDS_LINE.id) || !refuses(g) || !stands(g, A_FRIENDS_LINE.cond, A_FRIENDS_LINE.who) || !here(g, A_FRIENDS_LINE.who)) return false;
  const n = shownOf(g);
  return n >= WRONG_FOR_A_REFUSER - 1 || (n >= WRONG.friend.least && seconds(now(g) - influenceOf(g).saw) > WRONG.friend.after);
}
