/**
 * Three players of the rebalance (docs/REBALANCE.md), each with a person's real health, stamina, Reagent and one life. The Masher strikes
 * whenever stamina allows and never dodges. The Learner has seen the horror once or twice: about half of its blows are read, some are
 * rolled from too early, and a string is overstayed now and then. The Adept reads nine blows in ten, strikes only where the blow is over
 * before the next can land, and drinks only in an opening. What they cannot do well is let off as it is for the balance bot (`waive`).
 */

import type { Entity } from '../src/core/ecs';
import { distXZ, type XZ } from '../src/core/geom';
import { emptyInput, type Button, type InputFrame } from '../src/core/input';
import { createRng, type Rng } from '../src/core/rng';
import type { Variant } from '../src/data/registry';
import { GUN, REAGENT, SIM, type LevelId } from '../src/data/tuning';
import { fightAction } from '../src/systems/fightActions';
import type { Game } from '../src/systems/components';
import { stepGame } from '../src/systems/game';
import { applyLevels } from '../src/systems/levels';
import { spawnCreature } from '../src/systems/creatures';
import { setLock } from '../src/systems/lockOn';
import { minionsOf } from '../src/systems/specials';
import { strikeAt } from '../src/systems/stance';
import { callsForLaudanum } from '../src/ui/mindHud';
import { bossGame } from './bossHelpers';
import { clearFor } from './botHelpers';
import { aroundBoss, groundEscape, lampCover } from './botMechanics';
import { quietFor, threats, type Threat } from './threats';

export type PersonaId = 'masher' | 'learner' | 'adept';

export interface Persona {
  reads: number; // the share of blows it rolls from in time
  early: number; // the share it rolls from too soon, as it sees them begin (the panicked roll a held blow catches)
  before: readonly [number, number]; // frames before a blow lands at which it rolls, and how far off that it may be
  clear: number; // frames free of any blow it wants before it swings...
  greed: number; // ...and the share of swings begun without looking
  heavy: number; // frames of quiet in which it takes the heavy blow (Infinity: never)
  drinkAt: number; // the share of health under which it drinks...
  patient: number; // ...frames of quiet it waits for to do so...
  desperate: number; // ...and the share under which it waits for nothing
  reserve: boolean; // keeps a roll's stamina in hand
  steps: boolean; // walks off marked and burning ground
}

export const PERSONAS: Readonly<Record<PersonaId, Persona>> = {
  masher: { reads: 0, early: 0, before: [0, 0], clear: 0, greed: 1, heavy: Infinity, drinkAt: 0.45, patient: 0, desperate: 1, reserve: false, steps: false },
  learner: { reads: 0.55, early: 0.2, before: [8, 4], clear: 14, greed: 0.25, heavy: Infinity, drinkAt: 0.5, patient: 30, desperate: 0.25, reserve: true, steps: true },
  adept: { reads: 0.9, early: 0.02, before: [8, 2], clear: 24, greed: 0.02, heavy: 46, drinkAt: 0.5, patient: 44, desperate: 0.15, reserve: true, steps: true },
};

/** What the player brings: its levels, the cane's reinforcement and the Reagent carried. */
export interface Kit {
  levels: Readonly<Record<LevelId, number>>;
  reinforced: number;
  doses: number;
}

export type Waiver = 'petrify' | 'roots' | 'void';

export interface FightRun {
  id: string;
  variant?: Variant;
  kit: Kit;
  persona: Persona;
  seed: number;
  frames?: number; // the most it lasts
  waive?: readonly Waiver[];
}

export interface Outcome {
  won: boolean;
  died: boolean; // neither: time ran out
  seconds: number;
  spent: number; // health lost, in lives: against all its health and the Reagent carried
  bar: number; // the same against its health alone
  left: number; // the share of that still in hand at the end (0 for the dead)
  foe: number; // the share of the foe's health left
  struck: number; // blows taken
  landed: number; // blows given
  doses: number; // drunk
  broken: number; // times the foe's stance broke
}

const REACH = { close: 2.1, strike: 2.6, crowd: 1.2 }; // metres past the body's edge: walk in from, swing from, step back from (as botHelpers.ts)
const UNDER = 3; // nearer than this to a wide body's middle it steps to the leg (botHelpers.ts)
const ELBOW = 2; // metres: a servant or a phantom this near is struck first
const EARLY_AT = 12; // frames after a blow begins at which the panicked roll comes: a person's time to see and press
const BUTTONS = ['light', 'heavy', 'dodge', 'shoot', 'interact', 'item', 'heal', 'block'] as const;
const LIMIT = 60 * 60 * 7;

/** The player's memory from one frame to the next. */
interface Mind {
  rng: Rng;
  decided: Map<string, number>; // each blow seen → frames before its landing at which it rolls (-1: it does not; Infinity: at once, too early)
  held: Set<Button>;
  side: number;
  focus: Entity;
  hiding: boolean;
  drank: number; // the frame of its last Laudanum
}

const propsOf = (g: Game, boss: Entity, kind: string): Entity[] =>
  (g.ecs.c.fight.get(boss)?.props ?? []).filter((p) => g.ecs.c.prop.get(p)?.kind === kind && (kind !== 'root' || (g.ecs.c.health.get(p)?.hp ?? 0) > 0));

/** Behind the nearest standing stone, seen from the horror. */
function behindStone(g: Game, boss: Entity, me: XZ): XZ | null {
  const at = g.ecs.c.transform.get(boss)?.pos;
  const stones = propsOf(g, boss, 'monolith');
  if (!at || !stones.length) return null;
  const spots = stones.map((s) => {
    const p = g.ecs.c.transform.get(s)!.pos;
    const d = distXZ(p, at) || 1;
    return { x: p.x + ((p.x - at.x) / d) * 1.6, z: p.z + ((p.z - at.z) / d) * 1.6 };
  });
  return spots.reduce((a, b) => (distXZ(a, me) <= distXZ(b, me) ? a : b));
}

/** What it strikes at: a servant or a phantom at its elbow, then the spawning roots, then the horror. */
function focusOn(g: Game, boss: Entity, m: Mind): void {
  const c = g.ecs.c;
  const me = c.transform.get(g.player.id)!.pos;
  const away = (e: Entity): number => distXZ(c.transform.get(e)!.pos, me);
  const nearest = (list: Entity[]): Entity => list.reduce((a, b) => (away(a) <= away(b) ? a : b));
  const near = [...minionsOf(g, boss), ...c.phantom.keys()].filter((e) => c.transform.has(e) && away(e) - (c.body.get(e)?.radius ?? 0.5) < ELBOW);
  const roots = propsOf(g, boss, 'root');
  const next = near.length ? nearest(near) : roots.length ? nearest(roots) : boss;
  if (next !== m.focus || g.lock.target !== next) setLock(g, (m.focus = next));
}

/** Where the fight itself sends it: behind a stone from a gaze, to the Alert's helm, to a lamp. */
function wayTo(g: Game, boss: Entity, m: Mind, me: XZ): XZ | null {
  const c = g.ecs.c;
  if (g.reality.petrify > 0.3) m.hiding = true;
  else if (g.reality.petrify < 0.02) m.hiding = false;
  const ship = c.fight.get(boss)?.sig.sailing ? undefined : c.transform.get(propsOf(g, boss, 'ship')[0] ?? -1)?.pos;
  const to = m.hiding ? behindStone(g, boss, me) : ship ? { x: ship.x, z: ship.z } : lampCover(g, boss);
  return to && aroundBoss(g, boss, to);
}

/** Walks `f` along a world vector, whatever way the camera looks. */
function steer(f: InputFrame, yaw: number, way: XZ): void {
  const d = Math.hypot(way.x, way.z) || 1;
  f.moveY = (way.x * Math.sin(yaw) + way.z * Math.cos(yaw)) / d;
  f.moveX = (way.x * -Math.cos(yaw) + way.z * Math.sin(yaw)) / d;
}

/** Whether a roll is called for now: each blow is decided about once, as it is first seen. */
function rolls(p: Persona, m: Mind, seen: readonly Threat[]): boolean {
  let now = false;
  for (const t of seen) {
    let at = m.decided.get(t.key);
    if (at === undefined) {
      const coin = m.rng();
      at = coin < p.reads ? p.before[0] + Math.round((m.rng() * 2 - 1) * p.before[1]) : coin < p.reads + p.early ? Infinity : -1;
      m.decided.set(t.key, at);
    }
    if (at < 0) continue;
    const due = at === Infinity ? t.since >= EARLY_AT || t.in <= p.before[0] : t.in <= at;
    if (!due) continue;
    m.decided.set(t.key, -1);
    now = true;
  }
  return now;
}

/** One frame's buttons and stick, against `foes` (a horror, or a pack: `boss` is the one it fights now). */
function play(g: Game, foes: readonly Entity[], p: Persona, m: Mind, frame: number): InputFrame {
  const c = g.ecs.c;
  const f = emptyInput();
  const want = new Set<Button>();
  const me = c.transform.get(g.player.id)!.pos;
  const body = c.health.get(g.player.id)!;
  const actor = c.actor.get(g.player.id)!;
  const boss = foes.length > 1 ? foes.reduce((a, b) => (distXZ(c.transform.get(a)!.pos, me) <= distXZ(c.transform.get(b)!.pos, me) ? a : b)) : foes[0];
  focusOn(g, boss, m);
  const at = (c.transform.get(m.focus) ?? c.transform.get(boss)!).pos;
  const part = c.body.has(m.focus) ? strikeAt(g, m.focus, me) : null;
  const reach = (part?.gap ?? distXZ(at, me) - (c.body.get(m.focus)?.radius ?? 0.5)) + 0.5;
  const aim = part && reach > REACH.close && distXZ(at, me) < UNDER ? part : at;
  const yaw = Math.atan2(aim.x - me.x, aim.z - me.z);
  g.camera.yaw = g.camera.prevYaw = yaw;
  f.moveY = reach > REACH.close ? 1 : reach < REACH.crowd ? -0.5 : 0;
  f.moveX = Math.sin(frame / 90) * 0.5;

  const to = wayTo(g, boss, m, me);
  if (to) {
    if (distXZ(to, me) < 0.3) [f.moveX, f.moveY] = [0, 0];
    else steer(f, yaw, { x: to.x - me.x, z: to.z - me.z });
  }
  const off = p.steps ? groundEscape(g) : undefined;
  if (off) steer(f, yaw, off);

  const seen = threats(g);
  const next = seen[0]?.in ?? Infinity;
  const quiet = Math.min(next, ...foes.map((e) => quietFor(g, e)));
  const stamina = c.stamina.get(g.player.id)?.value ?? Infinity;
  const kept = p.reserve ? actor.moves.roll?.stamina ?? 0 : 0;
  const afford = (move: string): boolean => stamina >= (actor.moves[move]?.stamina ?? 0) + kept;

  const hurt = body.hp / body.max;
  const drinks = g.player.reagent > 0 && hurt < p.drinkAt && (quiet >= p.patient || hurt < p.desperate);
  if (drinks && actor.move === null) want.add('heal');
  if (!to && !off && !drinks && reach < REACH.strike && frame % 4 === 0) {
    if (quiet >= p.heavy && afford('heavy1')) want.add('heavy');
    else if ((next >= p.clear || m.rng() < p.greed) && afford('light3')) want.add('light');
  }
  const flying = (c.brain.get(m.focus)?.def.params.hover ?? 0) > 0 || at.y - me.y > 1.5;
  if ((reach > 4 || flying) && frame % 90 === 45) want.add('shoot');
  if (fightAction(g)) want.add('interact');
  if (callsForLaudanum(g) && frame - m.drank > 60 && (quiet >= p.patient || p.patient === 0)) want.add('item');
  if (rolls(p, m, seen) && stamina >= (actor.moves.roll?.stamina ?? 0)) {
    want.add('dodge');
    m.side = m.rng() < 0.5 ? -1 : 1;
  }
  if (g.player.helm) { // at the Alert's wheel she comes round by herself; the bow gun as it is loaded
    Object.assign(f, { moveX: 0, moveY: 0 });
    want.clear();
    if (frame % 30 === 0) want.add('light');
  }
  const dodging = want.has('dodge') || m.held.has('dodge') || g.player.buffer.action === 'dodge';
  if (dodging) {
    f.moveX = m.side;
    for (const b of ['light', 'heavy', 'shoot', 'item', 'heal'] as const) want.delete(b);
  }
  if (want.has('item') && !m.held.has('item')) m.drank = frame;
  for (const b of BUTTONS) {
    f.held[b] = want.has(b);
    f.pressed[b] = want.has(b) && !m.held.has(b);
    f.released[b] = m.held.has(b) && !want.has(b);
  }
  m.held = want;
  return f;
}

/** The player as the fight finds them: their levels, the cane, the Reagent, the revolver as it is first carried. */
function equipFor(g: Game, kit: Kit): void {
  Object.assign(g.player.levels, kit.levels);
  applyLevels(g);
  g.player.reinforced[g.player.weapon] = kit.reinforced;
  g.player.reagent = g.player.reagentMax = kit.doses;
  g.player.rounds = GUN.carry;
  const h = g.ecs.c.health.get(g.player.id)!;
  h.hp = h.max;
}

/** Plays `foes` out to the end of all of them, or of the player. */
function fightOut(g: Game, foes: readonly Entity[], run: Pick<FightRun, 'kit' | 'persona' | 'frames' | 'waive'>, rng: Rng): Outcome {
  const c = g.ecs.c;
  const body = c.health.get(g.player.id)!;
  const pool = body.max * (1 + run.kit.doses * REAGENT.heal);
  const out: Outcome = { won: false, died: false, seconds: 0, spent: 0, bar: 0, left: 0, foe: 1, struck: 0, landed: 0, doses: 0, broken: 0 };
  let ended = false;
  let taken = 0;
  g.events.on('Ending', () => void (ended = true));
  g.events.on('Died', (e) => void (e.entity === g.player.id && (out.died = true)));
  g.events.on('Hit', (e) => {
    if (e.target === g.player.id && e.damage > 0) [taken, out.struck] = [taken + e.damage, out.struck + 1];
    if (e.attacker === g.player.id && foes.includes(e.target) && e.damage > 0) out.landed++;
    if (foes.includes(e.target) && e.outcome === 'stagger') out.broken++;
  });
  const stands = (e: Entity): boolean => !c.dead.has(e) && c.transform.has(e) && (c.health.get(e)?.hp ?? 0) > 0;
  const m: Mind = { rng, decided: new Map(), held: new Set(), side: 1, focus: foes[0], hiding: false, drank: -Infinity };
  const most = run.frames ?? LIMIT;
  let frame = 0;
  for (; frame < most; frame++) {
    if (run.waive?.includes('petrify')) g.reality.petrify = 0;
    if (run.waive?.includes('roots') && frame === 3) for (const r of propsOf(g, foes[0], 'root')) c.health.get(r)!.hp = 0;
    if (out.died || body.hp <= 0) {
      out.died = true;
      break;
    }
    const left = foes.filter(stands);
    if (ended || !left.length) {
      out.won = true;
      break;
    }
    stepGame(g, play(g, left, run.persona, m, frame));
  }
  const [hp, all] = foes.reduce(([a, b], e) => [a + (stands(e) ? c.health.get(e)!.hp : 0), b + (c.health.get(e)?.max ?? 0)], [0, 0]);
  out.seconds = frame / SIM.hz;
  out.spent = taken / pool;
  out.bar = taken / body.max;
  out.doses = g.player.reagentMax - g.player.reagent;
  out.left = out.died ? 0 : (body.hp + g.player.reagent * REAGENT.heal * body.max) / pool;
  out.foe = out.won || !all ? 0 : hp / all;
  return out;
}

const hunts = (g: Game, e: Entity): void => void Object.assign(g.ecs.c.brain.get(e) ?? {}, { state: 'engage', target: g.player.id, cooldown: 0, aware: 1 });

/** One fight with a horror, from a start of the seed's own, to its end. */
export function personaFight(run: FightRun): Outcome {
  const rng = createRng(run.seed * 7919 + 77);
  const { g, boss } = bossGame(run.id, run.variant, 6 + rng() * 8);
  g.rng = createRng(run.seed * 104729 + 5);
  clearFor(g, boss);
  equipFor(g, run.kit);
  hunts(g, boss);
  const fight = g.ecs.c.fight.get(boss);
  if (fight && run.waive?.includes('void')) fight.script = { ...fight.script, phases: fight.script.phases.map((x) => ({ ...x, realityHooks: x.realityHooks?.filter((h) => h !== 'hidden_platforms') })) };
  return fightOut(g, [boss], run, rng);
}

/** One fight with `count` of an ordinary creature that comes on together, as hard as `land` presses it (data/regionPress.ts). */
export function foeFight(run: FightRun & { count: number; land: number }): Outcome {
  const rng = createRng(run.seed * 7919 + 77);
  const { g, boss: first } = bossGame(run.id, run.variant, 7 + rng() * 3);
  g.rng = createRng(run.seed * 104729 + 5);
  const c = g.ecs.c;
  const at = c.transform.get(first)!.pos;
  const more = Array.from({ length: run.count - 1 }, (_, i) => spawnCreature(g, run.id, { x: at.x + (i % 2 ? -1 : 1) * (2 + i), z: at.z - 1.5, yaw: 0 }, run.variant)!);
  const foes = [first, ...more];
  for (const e of foes) {
    const h = c.health.get(e)!;
    h.hp = h.max = Math.round(h.max * run.land);
    c.dread.set(e, { ...c.dread.get(e)!, land: run.land });
    hunts(g, e);
  }
  equipFor(g, run.kit);
  return fightOut(g, foes, run, rng);
}
