/**
 * What comes to the investigator of itself on the road of those he stood by (docs/OUTSIDENESS.md 8.3 to 8.5; the numbers: data/companyStirs.ts; how it looks: render/company/). From the
 * second step on, and only while that step holds, the small black one comes every few minutes of play, or something else that somebody's thinking of him does: on the limbs' own clock
 * (stirClock.ts), turned round: oftener with more people and a sounder mind. What it is goes by what is about him, never the same twice running; if nothing suits, it waits. It asks
 * nothing of him, is in nobody's way, cannot be struck, and nobody but him sees it. This decides that it comes, what for and for how long; by what way it comes, where it
 * walks and how it is gone again is the picture's (render/company/kitten.ts), for it is never seen to begin or to end. Nothing here draws from the game's chance: what comes goes by
 * the frame (`hash2`), so that the fights of whoever is on this road are dealt like anybody's. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { distXZ, type V3 } from '../core/geom';
import { t } from '../core/i18n';
import { hash2 } from '../core/rng';
import { COMPANY, COMPANY_DEFS, COMPANY_KINDS, companyKey, keepsAt, type CompanyKind, type CompanyLine, type Keeps } from '../data/companyStirs';
import { STIRS } from '../data/limbStirs';
import { SIM } from '../data/tuning';
import { bareAt, bareNear } from '../world/bareGround';
import { chunkContent } from '../world/chunks';
import { hasLineOfSight, raycast } from '../world/colliders';
import { coveredAt } from '../world/openings';
import { inDungeon } from '../world/terrain';
import { chunkOf, realmAt } from '../world/worldMap';
import { holdsStill } from './claimStill';
import { isAbsent, type Game } from './components';
import { lanternLit } from './lanternLight';
import { hostId } from './seats';
import { strikeAt } from './stance';
import { favour, standingAt } from './standing';
import { blindSide, fighting, freshClock, inPlay, leftOf, nearestOf, runClock, stopClock } from './stirClock';
import { targetsOf } from './targets';
import { walled } from './walled';
import { weakBlow } from './weakBlow';

/** One coming of theirs. */
export interface Visit {
  kind: CompanyKind;
  n: number; // which it is of this sitting: the picture begins anew with each
  at: number; // frames since it began
  lasts: number; // frames it is about him
  seed: number; // no two go the same way
  keeps: Keeps; // what the land has: the small black one, a penguin, the silence of birds
  spot: V3 | null; // what it is about: a doorway, a hidden thing, a house
  way: { x: number; z: number } | null; // the way on through the doorway
  target: Entity | null;
  errs: boolean;
  hit: boolean;
  thing: 'rat' | 'button' | null; // what it has brought
  sign: boolean; // it sat on the other side of the Elder Sign as he got up (8.3, II)
  over: boolean; // it is to be gone: a fight, a journey, a name lost
}

interface State { now: Visit | null; n: number; waits: number }
const states = new WeakMap<Game, State>();
const of = (g: Game): State => states.get(g) ?? (states.set(g, { now: null, n: 0, waits: 0 }), states.get(g)!);

/** Who is about him, for the picture and the sound; one that is `over` leaves as an animal leaves. */
export const visitNow = (g: Game): Visit | null => states.get(g)?.now ?? null;

/** How many steps of its growing the small black one has behind it: 0, there is none. */
export const grownTo = (g: Game): 0 | 1 | 2 | 3 | 4 => favour(g, 'kitten');

/** What he carries of somebody's that may stir by itself: whoever hangs things on him says so (the strap: docs/OUTSIDENESS.md 8.6). Until then there is nothing. */
let hangs: (g: Game) => readonly string[] = () => [];
export const hangsOnHim = (what: (g: Game) => readonly string[]): void => void (hangs = what);
export const carriedOf = (g: Game): readonly string[] => hangs(g);

/** How far what it does is heard this step, metres (perception.ts): a dog's joy. */
export const companyHeard = (g: Game): number => {
  const v = states.get(g)?.now;
  if (!v || v.over || v.kind !== 'dog') return 0;
  const { does, lasts } = COMPANY_DEFS.dog;
  const s = v.at / SIM.hz - does;
  return s >= 0 && s < lasts && v.at % 40 < 3 ? COMPANY.heard : 0;
};

/** How many of the moths are at his lantern now, 0 to 1: they gather, they are there, and something else takes them (the picture: render/company/things.ts; the light: render/lanternLife.ts). */
export const mothsNow = (g: Game): number => {
  const v = states.get(g)?.now;
  if (!v || v.over || v.kind !== 'moths') return 0;
  const { does, lasts } = COMPANY_DEFS.moths;
  const s = v.at / SIM.hz;
  return Math.max(0, Math.min(1, s / (does + 3), (does + lasts + 4 - s) / 3));
};

/** Whether the birds of the hills hold their peace: they have stopped, all at once, for the small one that goes by (render/fauna.ts, render/audio/ambience.ts). */
export const birdsHold = (g: Game): boolean => {
  const v = states.get(g)?.now;
  return !!v && !v.over && v.keeps === 'whippoorwills' && v.kind !== 'lamp' && v.kind !== 'dog';
};

/** Minutes to the next, in the mean, on a step and with so much of the mind left. */
export function companyMean(step: 2 | 3 | 4 | 5, sanity: number): number {
  const [sound, lost] = COMPANY.mean[step];
  return lost + (sound - lost) * Math.min(1, Math.max(0, sanity / 100));
}

const chance = (g: Game, k: number): number => hash2(g.frame, of(g).n * 31 + k, 0x6b17e);

/** Says a line of it, the first time in a life. */
function tell(g: Game, line: CompanyLine): boolean {
  const { told } = g.overworld!;
  if (told.has(companyKey(line))) return false;
  told.add(companyKey(line));
  g.events.emit('CareSeen', { words: t(`company.${line}`) });
  return true;
}

/** What the place he is in has, of all this. */
export const keepsHere = (me: V3): Keeps => (inDungeon(me.x, me.z) || coveredAt(me.x, me.y + 1, me.z) ? 'nothing' : keepsAt(realmAt(me.x, me.z)?.id));

/** Where a narrow way is before him: between two solid things, and through. */
function narrowBefore(g: Game, me: V3, yaw: number): { spot: V3; way: { x: number; z: number } } | null {
  const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
  const [from, to] = COMPANY.doorway;
  const y = me.y + 0.5;
  const free = (x: number, z: number, wx: number, wz: number, far: number): number => far * raycast(g.world, { x, y, z }, { x: x + wx * far, y, z: z + wz * far }, (c) => !c.fall);
  if (free(me.x, me.z, dx, dz, to) < to - 0.01) return null;
  for (let d: number = from; d <= to - 1; d += 0.4) {
    const [x, z] = [me.x + dx * d, me.z + dz * d];
    const [l, r] = [free(x, z, dz, -dx, 1.6), free(x, z, -dz, dx, 1.6)];
    if (l + r > 2.4 || l < 0.35 || r < 0.35) continue;
    const mid = (l - r) / 2;
    if (!bareAt(x + dz * mid, z - dx * mid)) continue; // (in the long grass nobody would see what he steps over)
    return { spot: { x: x + dz * mid, y: g.world.ground(x, z), z: z - dx * mid }, way: { x: dx, z: dz } };
  }
  return null;
}

type Found = Partial<Pick<Visit, 'spot' | 'way' | 'target' | 'thing' | 'sign'>>;

/** Whether there is a wall near by, for it to walk along. */
const walls = (me: V3): boolean => [-1, 0, 1].some((i) => [-1, 0, 1].some((k) => chunkContent(chunkOf(me.x) + i, chunkOf(me.z) + k).props.some((p) => p.kind === 'wall' && Math.hypot(p.x - me.x, p.z - me.z) < COMPANY.wall)));

/** What is about him that a kind needs; null where there is none. */
function finds(g: Game, kind: CompanyKind, me: V3, yaw: number, keeps: Keeps): Found | null {
  const c = g.ecs.c;
  const alive = keeps !== 'nothing' && keeps !== 'missing';
  const cats = alive && keeps !== 'penguin';
  switch (kind) {
    case 'walk':
      return alive && (keeps === 'penguin' || bareNear(me.x, me.z, COMPANY.bare) || walls(me)) ? {} : null; // (in the long grass it would not be seen)
    case 'stare': {
      if (!cats) return null;
      const near: [Entity, number][] = [];
      for (const [e, br] of c.brain) {
        if (br.state === 'engage' || br.def.archetype === 'ally' || isAbsent(g, e) || c.phantom.has(e) || c.combatant.get(e)?.faction !== 'enemy' || (c.health.get(e)?.hp ?? 0) <= 0) continue;
        const p = c.transform.get(e)!.pos;
        const d = distXZ(p, me);
        if (d < COMPANY.unseen[0] || d > COMPANY.unseen[1]) continue;
        if (hasLineOfSight(g.world, { x: me.x, y: me.y + 1.4, z: me.z }, { x: p.x, y: p.y + 1, z: p.z })) near.push([e, d]);
      }
      const target = nearestOf(near);
      return target === null ? null : { target, spot: { ...c.transform.get(target)!.pos } };
    }
    case 'wash': {
      if (!cats) return null;
      const near: [Entity, number][] = [];
      for (const list of [c.tome, c.loot] as const) for (const [e, it] of list) {
        if (isAbsent(g, e) || ('place' in it ? !it.place : list === c.loot)) continue; // (what lies at a place; not what a foe has just let fall)
        const d = distXZ(c.transform.get(e)!.pos, me);
        if (d > 3 && d < COMPANY.hidden && Math.abs(c.transform.get(e)!.pos.y - me.y) < 3) near.push([e, d]);
      }
      const target = nearestOf(near);
      return target === null ? null : { target, spot: { ...c.transform.get(target)!.pos } };
    }
    case 'leap': {
      if (!cats) return null;
      const near: [Entity, number][] = [];
      for (const e of targetsOf(g, hostId(g))) {
        const at = strikeAt(g, e, me);
        if (at && at.gap <= STIRS.strike.near && c.combatant.get(e)?.faction === 'enemy' && blindSide(leftOf(me, yaw, at)) && !walled(g, hostId(g), e, me.y + 1)) near.push([e, at.gap]);
      }
      const target = nearestOf(near);
      return target === null ? null : { target };
    }
    case 'rat': {
      if (!cats) return null;
      const again = g.overworld!.told.has(companyKey('rat')) && !g.overworld!.told.has(companyKey('button'));
      return { thing: again && chance(g, 7) < 0.5 ? 'button' : 'rat' };
    }
    case 'threshold':
      return cats ? narrowBefore(g, me, yaw) : null;
    case 'moths':
      return cats && lanternLit(g) ? {} : null;
    case 'lamp':
    case 'dog': {
      if (!alive || keeps === 'penguin' || (kind === 'dog' && keeps === 'many')) return null; // (Ulthar is the cats')
      const [from, to] = kind === 'lamp' ? COMPANY.window : [3, COMPANY.yard];
      let [best, far]: [V3 | null, number] = [null, to];
      for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const p of chunkContent(chunkOf(me.x) + i, chunkOf(me.z) + k).props) {
        if (p.kind !== 'house') continue;
        const d = Math.hypot(p.x - me.x, p.z - me.z) - Math.min(p.w, p.d) / 2;
        if (d < from || d >= far || Math.abs(leftOf(me, yaw, p)) > (kind === 'lamp' ? 42 : 100)) continue;
        if (kind === 'lamp' && (me.x - p.x) * Math.sin(p.yaw) + (me.z - p.z) * Math.cos(p.yaw) < p.d / 2 + 2) continue; // (a window he can see: the front's, before his eyes)
        [best, far] = [{ x: p.x, y: p.y, z: p.z }, d];
      }
      return best && { spot: best };
    }
    case 'strap':
      return (keeps === 'nothing' || chance(g, 9) < 0.5) && (hangs(g).length > 0 || (keeps === 'nothing' && !g.overworld!.told.has(companyKey('strap')))) ? {} : null;
  }
}

/** One that fits what is about him, or none. */
function choose(g: Game, step: number, last: string | null): [CompanyKind, Found, Keeps] | null {
  const id = hostId(g);
  const { pos: me, yaw } = g.ecs.c.transform.get(id)!;
  const a = g.ecs.c.actor.get(id)!;
  const m = g.ecs.c.mover.get(id);
  const fight = fighting(g, me);
  const stands = Math.hypot(m?.vx ?? 0, m?.vz ?? 0) < 0.3;
  const keeps = keepsHere(me);
  if (keeps === 'missing') { // (Innsmouth: nothing comes, and that is what one notices)
    tell(g, 'missing');
    return null;
  }
  const fits: [CompanyKind, Found, number][] = [];
  for (const kind of COMPANY_KINDS) {
    const d = COMPANY_DEFS[kind];
    if (kind === last || step < d.from || fight !== (kind === 'leap') || (!fight && (a.move || a.guard)) || (kind === 'rat' && !stands)) continue;
    const found = finds(g, kind, me, yaw, keeps);
    if (found) fits.push([kind, found, d.often]);
  }
  if (!fits.length && last && !fight) { // (where there is but one thing that would come, it comes again)
    const found = finds(g, last as CompanyKind, me, yaw, keeps);
    if (found && (keeps === 'penguin' || keeps === 'nothing') && COMPANY_KINDS.includes(last as CompanyKind)) return [last as CompanyKind, found, keeps];
  }
  if (!fits.length) return null;
  let left = chance(g, 1) * fits.reduce((n, [, , w]) => n + w, 0);
  for (const [kind, found, w] of fits) if ((left -= w) < 0) return [kind, found, keeps];
  return [fits.at(-1)![0], fits.at(-1)![1], keeps];
}

/** Has one of them come: the clock's doing, and the tools' (tests, photographs). */
export function comes(g: Game, kind: CompanyKind, found: Found = {}, keeps: Keeps = 'cats'): Visit {
  const s = of(g);
  s.n++;
  const [least, most] = COMPANY_DEFS[kind].stays;
  s.now = {
    kind, n: s.n, at: 0, lasts: Math.round((least + (most - least) * chance(g, 2)) * SIM.hz), seed: Math.floor(chance(g, 3) * 1e6), keeps,
    spot: null, way: null, target: null, thing: null, sign: false, ...found, errs: chance(g, 4) < STIRS.strike.errs, hit: false, over: false,
  };
  return s.now;
}
/** ...if what it needs is about him. */
export function comesIf(g: Game, kind: CompanyKind): Visit | null {
  const { pos, yaw } = g.ecs.c.transform.get(hostId(g))!;
  const keeps = keepsHere(pos);
  const found = finds(g, kind, pos, yaw, keeps);
  return found && comes(g, kind, found, keeps);
}

/** What is written down of it, once it has been seen to do it. */
function says(g: Game, v: Visit): void {
  const s = v.at / SIM.hz;
  if (v.kind === 'rat' && v.thing && s > 11) tell(g, v.thing);
  if (v.kind === 'strap' && s > 2) tell(g, 'strap');
  if (v.keeps === 'penguin' && v.kind === 'walk' && s > 14) tell(g, 'penguin');
  if (v.kind === 'walk' && v.keeps !== 'penguin' && grownTo(g) >= 2 && s > 12) tell(g, 'same');
}

/** One step of the one that is about him; false once its time is over. */
function step(g: Game, v: Visit, me: V3): boolean {
  v.at++;
  const fights = v.kind !== 'leap' && COMPANY_DEFS[v.kind].who === 'kitten' && v.at % 10 === 0 && fighting(g, me);
  if (fights || g.player.mount.active || (v.at % 30 === 0 && v.kind !== 'strap' && keepsHere(me) !== v.keeps)) v.over = true; // (it knows when a fight is no place for it; and it does not go under the earth)
  if (v.over) return false;
  if (v.kind === 'leap' && v.at === Math.round(COMPANY_DEFS.leap.does * SIM.hz)) v.hit = !v.errs && weakBlow(g, v.target);
  says(g, v);
  return v.at < v.lasts;
}

/** Its own step, once every blow of this frame has landed (game.ts), beside the limbs'. */
export function companySystem(g: Game): void {
  const ow = g.overworld;
  const on = standingAt(g);
  const s = states.get(g);
  if (on < 2 || !ow) {
    if (s?.now) [s.now.over, s.now] = [true, null];
    stopClock(g);
    return;
  }
  const st = of(g);
  const { pos } = g.ecs.c.transform.get(hostId(g))!;
  if (ow.claiming && st.now && st.now.kind !== 'leap' && COMPANY_DEFS[st.now.kind].who === 'kitten') return; // (the one that is about him as the thing in the night sky comes holds still with everything else, sits by him under it, and goes on with him afterwards)
  if (st.now && (g.cutscene || !step(g, st.now, pos))) [st.now.over, st.now] = [true, null];
  const clock = (ow.stirring ??= freshClock(chance(g, 5)));
  if (!inPlay(g) || holdsStill(g)) return; // (nobody comes into the middle of a song either)
  if (!runClock(clock, companyMean(on as 2 | 3 | 4 | 5, g.mind.sanity)) || st.now || ++st.waits % COMPANY.look) return; // (it runs on while one is about him: the minutes are from the one to the next)
  const found = choose(g, on, clock.last);
  if (!found) return;
  const [kind, what, keeps] = found;
  ow.stirring = freshClock(chance(g, 6), kind);
  comes(g, kind, what, keeps);
}

/** The step at which it first comes, and the step lost: call once per game. */
export function registerCompany(g: Game): void {
  if (!g.overworld) return;
  g.events.on('Rested', () => {
    if (g.overworld!.told.has(companyKey('button'))) tell(g, 'sewn');
  });
  g.events.on('Stands', ({ step: on, first }) => {
    if (on !== 2 || !first) return;
    const { pos } = g.ecs.c.transform.get(hostId(g))!;
    const keeps = keepsHere(pos);
    if (keeps !== 'cats' && keeps !== 'many' && keeps !== 'whippoorwills') return; // (it comes at the clock's first hour instead, in a land that has one)
    comes(g, 'walk', { sign: true }, keeps);
    g.overworld!.stirring = freshClock(chance(g, 6), 'walk');
  });
}
