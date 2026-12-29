/**
 * How the growth comes and goes (docs/OUTSIDENESS.md 7.1). The first limb comes in play, in four seconds, once the Oath has been signed and
 * he is his own master again: it looks out of the sleeve, draws back, and comes. Those of the Name come at the next rest, in the dark, by
 * sound, and he gets up with them; so do the third and the fourth, as the book fills. The Throne's come before one's eyes, and his coat opens. One that is
 * undone draws back into the cloth, and one whose step lets go at a rest does so in the dark, by sound (2026-12-29); and when the hand is opened at the foot of the throne they fall from him. What was there when he is first
 * seen (a journey gone on with, the lever) is simply there.
 *
 * It goes by itself, from the game's own events; a scene that wants to lead it calls `holdGrowth` as it begins, `bringGrowth` at the moment it wants them to
 * come, and `holdGrowth(g, false)` as it ends. Nothing here is drawn or heard: render/playerGrowth.ts asks for `out`, and what is to be
 * heard lies in `heard` until audio/growthFoley.ts takes it. Pure: no Three.js.
 */

import type { Game } from '../systems/components';
import { outsideness, outsideStage } from '../systems/outsideness';
import { LIMBS, shownAt, type Shown } from './growthPlace';

/** How something comes: there at once; in play, feeling its way; in the dark, by sound; before one's eyes. */
export type Coming = 'once' | 'play' | 'dark' | 'eyes';
type Way = Coming | 'back' | 'fall' | 'still';

/** A sound of it: of which sort, how loud and how high, and in how many seconds. */
export interface GrowthSound { kind: 'strain' | 'spill' | 'swell' | 'burst'; gain: number; pitch: number; wait: number }

/** One limb of his, now. */
export interface Grown {
  flesh: boolean; // it is on him, and not only ahead of him
  out: number; // how much of it is out of the cloth, 0 to 1
  way: Way;
  t: number; // seconds into that; below nought, it waits its turn
  fell: number; // seconds since it fell from him, -1 while it has not
}

export interface GrowthNow {
  limbs: readonly Grown[];
  bent: number; // 0 to 1: how much his back has taken part
  open: number; // 0 to 1: how far his coat has opened
  first: number; // seconds since the first came out in play, -1 if it has not just done so: he looks at it
  heard: GrowthSound[];
}

interface State extends GrowthNow {
  limbs: Grown[];
  seen: boolean;
  held: boolean; // a scene leads it
  asked: Coming | null;
  rested: boolean;
  fallen: boolean;
  ending: string | null;
}

/** Seconds each way takes for one limb, and how far after the one before it the next begins. */
export const COMING = {
  play: { long: 4, apart: 0 }, dark: { long: 1.7, apart: 0.9 }, eyes: { long: 2.6, apart: 0.42 }, back: { long: 2.2, apart: 0.2 }, fall: { long: 1.7, apart: 0.12 },
  shadow: 0.45, // 1/s: how fast it grows in his shadow alone
  withdrawn: 0.5, // seconds in which his shadow draws back what is to come in the flesh
  bend: 1.6, open: 1.9, look: 3.4,
} as const;

/** The first limb's four seconds: how much of it is out at each, by share of the time. It looks out, draws back, comes, and settles. */
const FEELS: readonly (readonly [number, number])[] = [[0, 0], [0.1, 0.12], [0.26, 0.3], [0.38, 0.16], [0.5, 0.2], [0.72, 0.8], [0.82, 0.74], [1, 1]];

const smooth = (x: number): number => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
function feels(u: number): number {
  for (let i = 1; i < FEELS.length; i++) if (u <= FEELS[i][0]) return FEELS[i - 1][1] + (FEELS[i][1] - FEELS[i - 1][1]) * smooth((u - FEELS[i - 1][0]) / (FEELS[i][0] - FEELS[i - 1][0]));
  return 1;
}

const states = new WeakMap<Game, State>();

function stateOf(g: Game): State {
  let s = states.get(g);
  if (s) return s;
  s = { limbs: Array.from({ length: LIMBS }, () => ({ flesh: false, out: 0, way: 'still', t: 0, fell: -1 })), bent: 0, open: 0, first: -1, heard: [], seen: false, held: false, asked: null, rested: false, fallen: false, ending: null };
  states.set(g, s);
  const own = s;
  g.events.on('Rested', () => void (own.rested = true));
  g.events.on('HandOpened', () => void (own.fallen = true));
  return s;
}

/** What there is of it now, for whoever draws or sounds it. */
export const growthNow = (g: Game): GrowthNow => stateOf(g);

/** A scene leads the coming of it from here on (`true`), and lets go of it (`false`): while it does, nothing comes but by `bringGrowth`. */
export function holdGrowth(g: Game, held: boolean): void {
  stateOf(g).held = held;
}

/** What is due and has not come comes now, in this way. (Nothing does, if nothing is due.) */
export function bringGrowth(g: Game, how: Coming): void {
  stateOf(g).asked = how;
}

/** Whether anything is due that has not come. */
export function growthDue(g: Game): boolean {
  const want = wanted(g);
  return stateOf(g).limbs.some((l, i) => want.on[i] && !l.flesh);
}

const wanted = (g: Game): Shown => shownAt(outsideStage(g), outsideness(g), g.overworld?.ending ?? null);

function begin(l: Grown, way: Way, wait: number): void {
  l.way = way;
  l.t = -wait;
}

const sound = (s: State, kind: GrowthSound['kind'], gain: number, pitch: number, wait: number): void => void s.heard.push({ kind, gain, pitch, wait });

/** All of it at once, as it is wanted: he is seen for the first time, or an ending that is a man's begins. */
function set(s: State, want: Shown): void {
  s.limbs.forEach((l, i) => {
    l.flesh = want.on[i];
    l.out = want.on[i] || want.ahead[i] ? 1 : 0;
    l.way = 'still';
    l.fell = -1;
  });
  s.bent = want.bent ? 1 : 0;
  s.open = want.open ? 1 : 0;
  s.first = -1;
}

/** Sends out what is due and is not on him, `how`; with its sounds. */
function send(s: State, want: Shown, how: Coming): void {
  let after = 0;
  s.limbs.forEach((l, i) => {
    if (!want.on[i] || l.flesh) return;
    if (how === 'once') return void Object.assign(l, { flesh: true, out: 1, way: 'still', fell: -1 });
    begin(l, how, COMING.withdrawn + after);
    if (how === 'dark') (sound(s, 'swell', 0.75, 0.95 - 0.06 * i, COMING.withdrawn + after), sound(s, 'spill', 0.8, 1.02 - 0.05 * i, COMING.withdrawn + after + 0.35));
    if (how === 'eyes') sound(s, 'spill', 0.85, 1.05 - 0.05 * i, COMING.withdrawn + after + 0.2);
    after += COMING[how].apart;
  });
  if (how === 'play') {
    s.first = 0;
    sound(s, 'strain', 0.55, 1.1, 0.2);
    sound(s, 'spill', 0.5, 1.12, COMING.withdrawn + 1.8);
  }
  if (how === 'dark') sound(s, 'strain', 0.6, 0.92, 0);
  if (how === 'eyes') (sound(s, 'strain', 0.9, 0.9, 0), sound(s, 'burst', 0.9, 0.95, COMING.withdrawn));
}

/** One limb on its way, `dt` seconds on. */
function go(l: Grown, ahead: boolean, dt: number): void {
  l.t += dt;
  if (l.way === 'still') {
    if (!l.flesh) l.out = Math.min(1, Math.max(0, l.out + (ahead ? 1 : -1.6) * COMING.shadow * dt));
    return;
  }
  if (l.way === 'back' || l.way === 'fall') {
    if (l.t < 0) return;
    const u = l.t / COMING[l.way].long;
    if (l.way === 'fall') l.fell = l.t;
    else l.out = Math.min(l.out, 1 - smooth(u));
    if (u >= 1) Object.assign(l, { flesh: false, out: 0, way: 'still', fell: -1 });
    return;
  }
  if (l.t < 0) { // his shadow draws it in first
    if (!l.flesh) l.out = Math.max(0, l.out - dt / COMING.withdrawn);
    return;
  }
  l.flesh = true;
  const u = l.t / COMING[l.way as Exclude<Coming, 'once'>].long;
  l.out = l.way === 'play' ? feels(u) : smooth(u) * (1 + 0.08 * Math.sin(Math.PI * Math.min(1, u)));
  if (u >= 1) [l.out, l.way] = [1, 'still'];
}

/** One frame of `dt` seconds (0: he stands still, as in a menu). Once a frame, before it is drawn. */
export function stepGrowth(g: Game, dt: number): GrowthNow {
  const s = stateOf(g);
  const want = wanted(g);
  const ending = g.overworld?.ending ?? null;
  if (!s.seen || ending !== s.ending) { // (an ending has him as it has him from the moment it begins)
    set(s, want);
    s.seen = true;
    s.ending = ending;
    s.rested = s.fallen = false;
    s.asked = null;
    return s;
  }
  if (dt <= 0 && !s.asked) return s;
  // what goes
  let after = 0;
  s.limbs.forEach((l, i) => {
    if (want.on[i] || !l.flesh || l.way === 'back' || l.way === 'fall') return;
    const way = s.fallen ? 'fall' : 'back';
    begin(l, way, after);
    if (!after) sound(s, way === 'fall' ? 'spill' : 'strain', 0.7, way === 'fall' ? 0.85 : 1.05, 0.1);
    if (s.rested && way === 'back') { // (the page did not hold it any more, and it lets go in the dark in which it came: the same sounds, the other way about)
      sound(s, 'spill', 0.75, 0.92 - 0.05 * i, after + 0.3);
      sound(s, 'swell', 0.6, 1.02 - 0.06 * i, after + 1.5);
    }
    after += COMING[way].apart;
  });
  s.fallen = false;
  // what comes
  const due = s.limbs.some((l, i) => want.on[i] && !l.flesh && l.way === 'still');
  if (due) {
    const free = !g.cutscene && !g.player.kneeling && g.player.listening === null && !g.player.falling;
    const stage = outsideStage(g);
    const own: Coming | null = s.held ? null : stage === 3 ? (free ? 'play' : null) : stage === 4 ? (s.rested ? 'dark' : null) : 'eyes';
    const how = s.asked ?? own;
    if (how) send(s, want, how);
  }
  s.asked = null;
  s.rested = false;
  s.limbs.forEach((l, i) => go(l, want.ahead[i], dt));
  // his back goes with the first of them that is out from under the cloth of his chest or his skirts, and his coat with the last
  const bent = want.bent && s.limbs[1].flesh;
  s.bent = Math.min(1, Math.max(0, s.bent + ((bent ? 1 : -1) * dt) / COMING.bend));
  const open = want.open && s.limbs[4].flesh;
  s.open = Math.min(1, Math.max(0, s.open + ((open ? 1 : -1) * dt) / COMING.open));
  if (s.first >= 0 && (s.first += dt) > COMING.withdrawn + COMING.look) s.first = -1;
  return s;
}
