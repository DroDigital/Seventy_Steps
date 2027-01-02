/**
 * The limbs on the investigator, in a fight (2027-01-02; docs/OUTSIDENESS.md 7.3; the numbers: data/limbBlows.ts; what they look like:
 * render/growthBlows.ts). One strikes by itself after a heavy blow of his that landed (the Mark); from the Name on `limb` asks for one, and
 * which it is goes by what he has locked on: within reach, or nobody, A Hand That Is Not a Hand; a lesser foe farther off, Beckoning; a greater
 * one, Shadows Came Out; and held, at the last stage, the Walpurgis-Rhythm. Each has a clock of its own, apart from his move: it is called off
 * with him while it has not landed, and after that it comes back in its own time.
 * They are his own body's: a companion has none, and is never asked. Nothing here draws from the game's chance, and whoever has no limb
 * fights to the last draw as before. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { t } from '../core/i18n';
import { distXZ } from '../core/geom';
import { FORMATIONS, KIN, LIMB_BLOWS, LIMBS, type LimbKind, type LimbWhy } from '../data/limbBlows';
import type { HitDef } from '../data/moves';
import { MORE_LIMBS, STAGE_ROWS } from '../data/outside';
import { WEAPONS } from '../data/weapons';
import { startMove } from './actions';
import { edge } from './arms';
import { bladeGap, hitCentre, shove, strike } from './combat';
import { isAbsent, isHorror, type Actor, type Brain, type Game, type Mover, type Transform } from './components';
import { bufferPress } from './inputBuffer';
import { formsUp, marches, marchSeen, type Band } from './limbMarch';
import { open } from './openings';
import { outsideness, outsideStage } from './outsideness';
import { loseSanity } from './sanity';
import { hostId, isCompanion } from './seats';
import { strikeAt } from './stance';
import { walk } from './tactics';
import { live, targetsOf } from './targets';
import { walled } from './walled';
import type { InputFrame } from '../core/input';

/** One of them under way. */
export interface LimbAct {
  kind: LimbKind;
  at: number; // frames since it was begun, his blow's stop not counted
  target: Entity | null;
  seed: number; // no two go out alike
  hits: Set<Entity>; // whom it has struck in the beat it is at
  landed: boolean; // it has struck: from here on it comes back whatever becomes of him
}

interface Limbs {
  acts: LimbAct[]; // the one he asked for, and the one that asked nobody
  again: number; // the frame from which one strikes by itself again
  rhythm: number; // ...and from which the rhythm can be kept again
  held: number; // frames the button has been down, -1 while up
  count: number;
  called: Map<Entity, number>; // who comes because it was beckoned, until which frame
  down: Map<Entity, number>; // who is held down, until which frame
  band: Band;
}

const MOVE_OF = { lash: 'hand', beckon: 'beckon', raise: 'shadows', score: 'rhythm' } as const;
export type LimbMove = keyof typeof MOVE_OF;
export const isLimbMove = (move: string | null | undefined): move is LimbMove => !!move && Object.hasOwn(MOVE_OF, move);

const limbs = new WeakMap<Game, Limbs>();

function of(g: Game): Limbs {
  let l = limbs.get(g);
  if (!l) limbs.set(g, (l = { acts: [], again: 0, rhythm: 0, held: -1, count: 0, called: new Map(), down: new Map(), band: { who: [], until: 0, again: 0 } }));
  return l;
}

/** What they are at now: for the picture of them, and the sound. */
export const limbActs = (g: Game): readonly LimbAct[] => limbs.get(g)?.acts ?? [];
/** Who is coming because one of them beckoned. */
export const isCalled = (g: Game, e: Entity): boolean => (limbs.get(g)?.called.get(e) ?? 0) > g.frame;
/** Who is held down by what came out of the dark. */
export const isHeldDown = (g: Game, e: Entity): boolean => (limbs.get(g)?.down.get(e) ?? 0) > g.frame;
/** Who walks in a line. */
export const inLine = (g: Game): readonly Entity[] => limbs.get(g)?.band.who ?? [];
/** Seconds until the rhythm can be kept again. */
export const rhythmRests = (g: Game): number => Math.max(0, Math.ceil(((limbs.get(g)?.rhythm ?? 0) - g.frame) / 60));

/** How many of them are on him. */
function many(g: Game): number {
  const stage = outsideStage(g);
  return STAGE_ROWS[stage].limbs + (stage === 4 ? MORE_LIMBS.filter((w) => outsideness(g) >= w).length : 0);
}

/** Whether `e` has such limbs itself. */
export const isKin = (g: Game, e: Entity): boolean => KIN.has(g.ecs.c.dread.get(e)?.id ?? '');

/** Silver is against it: while there is a round of it in the cylinder, they keep to themselves. */
const silvered = (g: Game): boolean => g.player.silvered && g.player.ammo > 0;

/** Says once in a journey what a limb can do, in the tale's words, as it is first seen. */
function named(g: Game, what: LimbKind | 'mouths' | 'march'): void {
  const told = g.overworld?.told;
  const key = `limb:${what}`;
  if (!told || told.has(key)) return;
  told.add(key);
  g.events.emit('Notice', { text: `${t(`limb.${what}`)} · ${t(`limb.${what}.line`)}`, mark: 'hand', tale: true, must: true });
}

const refuse = (g: Game, why: LimbWhy): null => {
  g.events.emit('Refused', { entity: g.player.id, want: 'limb', why });
  return null;
};

/** The button of the other hand: pressed, one of them; held, at the last stage, all of them. There a press is told from a hold as it rises. */
export function limbHand(g: Game, input: InputFrame): void {
  const p = g.player;
  const { limb } = input.pressed;
  const l = limbs.get(g);
  if (!limb && (l?.held ?? -1) < 0) return;
  if (limb && p.mount.active) return void refuse(g, outsideStage(g) < LIMB_BLOWS.own.stage ? 'none' : 'saddle');
  if (outsideStage(g) < LIMB_BLOWS.rhythm.stage) {
    if (l) l.held = -1;
    return void (limb && bufferPress(p.buffer, 'limb'));
  }
  const s = of(g);
  if (limb) s.held = 0;
  else if (input.held.limb) s.held++;
  if (s.held >= LIMBS.hold) {
    bufferPress(p.buffer, 'rhythm');
    s.held = -1;
  } else if (!input.held.limb || input.released.limb) {
    bufferPress(p.buffer, 'limb');
    s.held = -1;
  }
}

/** The move he makes for what he asked of them; null where they do not do it, and why has been said. */
export function limbMove(g: Game, action: 'limb' | 'rhythm'): LimbMove | null {
  const stage = outsideStage(g);
  if (isCompanion(g, g.player.id)) return null;
  if (stage < LIMB_BLOWS.own.stage) return refuse(g, 'none');
  if (stage < LIMB_BLOWS.hand.stage) return refuse(g, 'wild');
  if (silvered(g)) return refuse(g, 'silver');
  if (action === 'rhythm') return of(g).rhythm > g.frame ? refuse(g, 'rest') : 'score';
  const { target } = g.lock;
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const at = target === null ? null : strikeAt(g, target, me);
  if (target === null || !at || at.gap <= LIMBS.near) return 'lash';
  if (at.gap > LIMBS.far) return refuse(g, 'far');
  if (isKin(g, target)) return refuse(g, 'kin');
  if (g.ecs.c.dread.get(target)?.tier !== 'lesser' || isHorror(g, target)) return many(g) < LIMBS.third ? refuse(g, 'far') : 'raise';
  return g.ecs.c.brain.get(target)?.def.params.mobile ? 'beckon' : refuse(g, 'stays');
}

/** It goes: what it costs is paid now. Where the mind is too low for it, his body makes up the rest, and it comes all the same. */
export function limbGoes(g: Game, move: LimbMove): void {
  const kind = MOVE_OF[move];
  const l = of(g);
  const cost = LIMB_BLOWS[kind].mind;
  const short = Math.max(0, cost - g.mind.sanity);
  loseSanity(g, cost);
  if (short > 0) {
    const h = g.ecs.c.health.get(g.player.id)!;
    h.hp = Math.max(Math.min(h.hp, LIMBS.least), h.hp - Math.ceil(short * LIMBS.short * h.max));
  }
  if (kind === 'rhythm') l.rhythm = g.frame + LIMBS.rest;
  begin(g, l, kind, g.lock.target, short > 0);
  named(g, kind);
}

function begin(g: Game, l: Limbs, kind: LimbKind, target: Entity | null, paid = false): void {
  l.acts = l.acts.filter((x) => (x.kind === 'own') !== (kind === 'own')); // (one he asked for, and one he did not)
  l.acts.push({ kind, at: 0, target, seed: ++l.count, hits: new Set(), landed: false });
  g.events.emit('LimbGoes', { entity: g.player.id, kind, target, ...(paid && { paid: true }) });
}

/** A blow of theirs. `from` is given where it does not stop him too. */
function wound(g: Game, kind: LimbKind, target: Entity, by: HitDef | null): void {
  const me = g.player.id;
  const d = LIMB_BLOWS[kind];
  const heavy = (WEAPONS[g.player.weapon].moves.heavy1 as { hit: HitDef }).hit;
  const horror = isHorror(g, target);
  const sharp = edge(g, me);
  const c = g.ecs.c;
  const at = c.transform.get(me)!.pos;
  const { hp } = c.health.get(target)!;
  const outcome = strike(
    g, me, target,
    {
      damage: heavy.damage * sharp * (horror ? d.horror : d.weight), edge: sharp, poise: Math.max(LIMBS.bears, heavy.poise) * (horror ? d.sway : d.poise), guard: heavy.guard,
      hitstop: d.hitstop, parryable: false, interrupts: false, limb: kind, move: `limb.${kind}`, ...(kind !== 'hand' && { unblockable: true }),
    },
    kind === 'hand' ? undefined : at,
  );
  if (outcome === 'dodged' || outcome === 'blocked') return;
  drink(g, target, Math.max(0, hp - (c.health.get(target)?.hp ?? 0)));
  if (outcome === 'kill') return;
  if (outcome === 'stagger' || outcome === 'guardBreak') open(g, target, LIMBS.open);
  if (by && !horror) shove(g, target, at, 0.6);
  if (kind === 'shadows' && !horror && !isKin(g, target)) {
    of(g).down.set(target, g.frame + LIMBS.held);
    startMove(c.actor.get(target)!, 'guardBreak'); // (bowed under it, and some time getting up)
    open(g, target, LIMBS.held + LIMBS.open);
  }
}

/** Red Mouths: a little of what they take is his, and never past half of what he has in all. */
function drink(g: Game, target: Entity, taken: number): void {
  if (outsideStage(g) < LIMB_BLOWS.hand.stage || taken <= 0 || isKin(g, target)) return;
  const h = g.ecs.c.health.get(g.player.id)!;
  const most = h.max * LIMBS.half;
  if (h.hp >= most || h.hp <= 0) return;
  h.hp = Math.min(most, h.hp + taken * LIMBS.drinks);
  named(g, 'mouths');
}

/** The hand's way across, as a blade's: from his left, where it comes out, to his right. */
const HAND: HitDef = {
  window: LIMB_BLOWS.hand.lands[0]!, damage: 0, poise: 0, guard: 0, hitstop: 0, reach: LIMB_BLOWS.hand.reach - LIMBS.thick, radius: LIMBS.thick, height: LIMBS.high, arc: [-LIMBS.sweep, LIMBS.sweep], thrust: true,
};

/** One frame of one of them. False once it hangs where it hung. */
function step(g: Game, l: Limbs, x: LimbAct, a: Actor): boolean {
  const d = LIMB_BLOWS[x.kind];
  const c = g.ecs.c;
  const me = g.player.id;
  if (x.kind !== 'own' && !x.landed && !(isLimbMove(a.move) && MOVE_OF[a.move] === x.kind)) return false; // (he was struck, or went another way, before it came to anything)
  if (a.move === 'death') return false;
  if (!a.frozen) x.at++;
  const beat = d.lands.findIndex(([from, to]) => x.at >= from && x.at < to);
  if (beat < 0) return x.at < d.back;
  const [from, to] = d.lands[beat]!;
  const first = x.at === from && !a.frozen;
  const tr = c.transform.get(me)!;
  if (first) {
    x.hits.clear();
    x.landed = true;
  }
  const there = x.target !== null && c.transform.has(x.target) && (c.health.get(x.target)?.hp ?? 0) > 0 ? x.target : null;
  const gap = there === null ? Infinity : strikeAt(g, there, tr.pos)?.gap ?? Infinity;
  if (x.kind === 'hand') {
    if (a.frozen) return true;
    const n = to - from;
    const k = x.at - from;
    const [s0, s1] = [hitCentre(tr.pos, tr.yaw, HAND, k / n), hitCentre(tr.pos, tr.yaw, HAND, (k + 1) / n)];
    for (const t of live(g, targetsOf(g, me))) {
      if (x.hits.has(t)) continue;
      const best = bladeGap(g, t, tr.pos, HAND, s0, s1);
      if (best.gap2 > (HAND.radius + best.radius) ** 2 || walled(g, me, t, s1.y)) continue;
      x.hits.add(t);
      wound(g, 'hand', t, HAND);
    }
  } else if (!first) return true;
  else if (x.kind === 'own') {
    if (there !== null && gap <= d.reach) wound(g, 'own', there, null);
  } else if (x.kind === 'beckon') {
    if (there !== null && gap <= LIMBS.far + 2) call(g, l, there);
  } else if (x.kind === 'shadows') {
    if (there !== null && gap <= LIMBS.far + 2) wound(g, 'shadows', there, null);
  } else {
    for (const t of live(g, targetsOf(g, me))) {
      const near = strikeAt(g, t, tr.pos);
      if (near && near.gap <= d.reach && Math.abs(c.transform.get(t)!.pos.y - tr.pos.y) < 4 && !walled(g, me, t, tr.pos.y + LIMBS.high)) wound(g, 'rhythm', t, HAND);
    }
  }
  return true;
}

/** It looks up, as if it had been called. */
function call(g: Game, l: Limbs, e: Entity): void {
  const br = g.ecs.c.brain.get(e);
  if (!br || g.ecs.c.fight.has(e)) return;
  l.called.set(e, g.frame + LIMBS.called.frames);
  Object.assign(br, { state: 'engage', target: g.player.id, aware: 1, lost: 0, rearing: 0 });
}

/** One that is called comes, and one that is held stays where it is. True while it has no mind of its own. */
export function limbMind(g: Game, id: Entity, br: Brain, a: Actor, m: Mover, tr: Transform): boolean {
  const l = limbs.get(g);
  if (!l) return false;
  if ((l.down.get(id) ?? 0) > g.frame) return true;
  if (l.band.who.includes(id)) return marches(g, l.band, id, br, a, m, tr);
  const until = l.called.get(id);
  if (until === undefined) return false;
  const me = g.player.id;
  const at = strikeAt(g, me, tr.pos);
  const to = g.ecs.c.transform.get(me)?.pos;
  if (until <= g.frame || !to || !at || isAbsent(g, id) || (g.ecs.c.health.get(me)?.hp ?? 0) <= 0) return l.called.delete(id), false;
  if (a.move !== null) return true; // (what it was at, it finishes first)
  const gap = distXZ(tr.pos, to) - (g.ecs.c.body.get(id)?.radius ?? 0.4) - (g.ecs.c.body.get(me)?.radius ?? 0.3);
  if (gap > LIMBS.called.stop) return walk(m, tr.pos, to, Math.max(br.speed, LIMBS.called.pace)), true;
  l.called.delete(id);
  startMove(a, 'stagger'); // it wakes off its balance, and too near
  br.cooldown = Math.max(br.cooldown, LIMBS.open);
  open(g, id, LIMBS.open);
  return true;
}

/** The limbs' own step, once every blow of this frame has landed (game.ts). */
export function limbSystem(g: Game): void {
  const l = limbs.get(g);
  const stage = outsideStage(g);
  if (!l && stage < FORMATIONS.stage) return;
  const s = l ?? of(g);
  const a = g.ecs.c.actor.get(g.player.id)!;
  if (stage < LIMB_BLOWS.own.stage) { // (what he had of it has let go of him)
    limbs.delete(g);
    return;
  }
  s.acts = s.acts.filter((x) => step(g, s, x, a));
  for (const m of [s.called, s.down]) for (const [e, until] of m) if (until <= g.frame || !g.ecs.c.transform.has(e)) m.delete(e);
  formsUp(g, s.band);
  if (s.band.who.length && g.frame % 20 === 0 && marchSeen(g, s.band)) named(g, 'march');
}

/** A heavy blow of his that lands wakes the one in his sleeve; and whoever is struck is called no longer. */
export function registerLimbs(g: Game): void {
  g.events.on('Hit', (e) => {
    if (e.lingering) return;
    limbs.get(g)?.called.delete(e.target);
    if (e.limb || e.attacker !== hostId(g) || e.attacker !== g.player.id || e.damage <= 0 || e.outcome === 'dodged' || e.outcome === 'parried' || e.outcome === 'blocked') return;
    const a = g.ecs.c.actor.get(e.attacker);
    if (!a?.move?.startsWith('heavy') || e.move || outsideStage(g) < LIMB_BLOWS.own.stage || silvered(g)) return;
    const l = of(g);
    if (g.frame < l.again) return;
    l.again = g.frame + LIMBS.again;
    begin(g, l, 'own', e.target);
    named(g, 'own');
  });
}
