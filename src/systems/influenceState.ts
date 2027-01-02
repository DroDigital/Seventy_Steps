/**
 * What is kept of what the night of the thing in the sky leaves in the investigator's mind (2027-01-02; docs/OUTSIDENESS.md 6): when it was
 * seen, when something of it last came, and what is on its way. Times are the run's own (tally.ts `frames`, which is saved and stands still in no
 * menu a save knows of), so a journey laid down for a week goes on where it was. In the save while there is any of it; an older one begins to count
 * from the moment it is loaded. Which lines were heard and which wrong things were shown stands among what was told (data/outsideKeys.ts). Pure: no Three.js.
 */

import { STILL } from '../data/influenceTuning';
import { SIM } from '../data/tuning';
import { WRONG_AT_MOST, type WrongChannel } from '../data/wrongs';
import type { Game } from './components';

/** Something that is a little wrong, as it stands now: it has been chosen, and was not come by yet; or it was seen, and not seen through. */
export interface WrongNow {
  id: string;
  kind: WrongChannel;
  at: number; // when it was chosen
  shown: number; // ...and when it was seen; -1: not yet
  x?: number; // a mark's place, or a window's
  z?: number;
  y?: number;
  yaw?: number; // the way a window looks
}

export interface Influence {
  saw: number; // the thing in the sky
  rested: number; // the last rest at an Elder Sign
  came: number; // the last of them all, whichever it was
  quiet: number; // and nothing of it before this
  due: number; // the voice may speak again from here on
  wrong: number; // ...and the next thing may be wrong
  kind: WrongChannel | null; // what kind the last of those was: never the same twice running
  now: WrongNow[]; // what is wrong, or about to be: of one kind each, and only the first that is come by is ever seen
  mark: { id: string; x: number; z: number } | null; // the one mark on the map that is not his, until he has stood there
  turned: number; // how often he was turned to the southeast while he stood
  margins: { id: string; page: string; read?: true }[]; // the lines in the margins of the notebook, the page each stands on, and whether it was opened since
  slept: number[]; // the stages whose night he has walked in his sleep (data/sleepwalks.ts)
  shown: number[]; // how many things were wrong at each stage of the path
  friend: string | null; // the page a friend's line stands on, which is in another hand and stays (data/wrongs.ts `A_FRIENDS_LINE`)
}

const NEVER = -1e9;
export const now = (g: Game): number => g.overworld!.tally.frames;
export const seconds = (frames: number): number => frames / SIM.hz;
export const frames = (s: number): number => Math.round(s * SIM.hz);

export function newInfluence(g: Game): Influence {
  const t = now(g);
  return { saw: t, rested: t, came: NEVER, quiet: t + frames(STILL.after), due: t, wrong: t + frames(STILL.apart), kind: null, now: [], mark: null, turned: 0, margins: [], slept: [], shown: [0, 0, 0, 0, 0, 0], friend: null };
}

/** What the game keeps of it: begun the first time it is asked for once the thing has been seen. */
export const influenceOf = (g: Game): Influence => (g.overworld!.influence ??= newInfluence(g));

/** Nothing of it for so many seconds from now. */
export function hush(g: Game, s: number): void {
  const i = influenceOf(g);
  i.quiet = Math.max(i.quiet, now(g) + frames(s));
}

/** Something of it has just come: nothing else does for a while. */
export function came(g: Game): void {
  influenceOf(g).came = now(g);
  const stirring = g.overworld!.stirring;
  if (stirring) stirring.since = 0; // (and nothing stirs in his sleeve, nor does the kitten come, within the minute)
}

/** Something of it came within the last minute and a bit. */
export const justCame = (g: Game): boolean => !!g.overworld?.influence && seconds(now(g) - g.overworld.influence.came) < STILL.stir;

const isNumber = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const isKind = (k: unknown): k is WrongChannel => typeof k === 'string' && Object.hasOwn(WRONG_AT_MOST, k);
function wrongFrom(kept: unknown): WrongNow[] {
  const w = kept as Partial<WrongNow> | null;
  if (!w || typeof w.id !== 'string' || !isKind(w.kind) || !isNumber(w.at) || !isNumber(w.shown)) return [];
  const place = (['x', 'y', 'z', 'yaw'] as const).filter((k) => isNumber(w[k])).map((k) => [k, w[k]]);
  return [{ id: w.id, kind: w.kind, at: w.at, shown: w.shown, ...Object.fromEntries(place) }];
}

/** As the save has it, with the hour on the wall it was left at. */
export type KeptInfluence = Influence & { left: number };
export const keptInfluence = (i: Influence, left = Date.now()): KeptInfluence => ({ ...i, shown: [...i.shown], slept: [...i.slept], now: i.now.map((w) => ({ ...w })), mark: i.mark && { ...i.mark }, margins: i.margins.map((m) => ({ ...m })), left });

/** Out of a save, `t` frames into the run; undefined where there was none, or it does not read (it begins anew). Whoever comes back after days is left alone for half an hour. */
export function influenceFrom(kept: unknown, t: number, wall = Date.now()): Influence | undefined {
  const k = kept as Partial<KeptInfluence> | null | undefined;
  if (!k || ![k.saw, k.rested, k.came, k.quiet, k.due, k.wrong].every(isNumber)) return undefined;
  const away = isNumber(k.left) && (wall - k.left) / 1000 > STILL.away;
  return {
    saw: k.saw!,
    rested: k.rested!,
    came: k.came!,
    quiet: away ? Math.max(k.quiet!, t + frames(STILL.back)) : k.quiet!,
    due: k.due!,
    wrong: k.wrong!,
    kind: isKind(k.kind) ? k.kind : null,
    now: Array.isArray(k.now) ? k.now.flatMap(wrongFrom) : [],
    mark: k.mark && typeof k.mark.id === 'string' && isNumber(k.mark.x) && isNumber(k.mark.z) ? { id: k.mark.id, x: k.mark.x, z: k.mark.z } : null,
    turned: isNumber(k.turned) ? k.turned : 0,
    margins: Array.isArray(k.margins) ? k.margins.flatMap((m) => (m && typeof m.id === 'string' && typeof m.page === 'string' ? [{ id: m.id, page: m.page, ...(m.read === true && { read: true as const }) }] : [])) : [],
    slept: Array.isArray(k.slept) ? k.slept.filter(isNumber) : [],
    shown: [0, 1, 2, 3, 4, 5].map((n) => (Array.isArray(k.shown) && isNumber(k.shown[n]) ? k.shown[n] : 0)),
    friend: typeof k.friend === 'string' ? k.friend : null,
  };
}
