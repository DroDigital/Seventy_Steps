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
import { BOSS_STANDING } from '../src/data/bossStanding';
import { getEntity, type Variant } from '../src/data/registry';
import { GUN, MEASURE, REAGENT, SIM, type LevelId } from '../src/data/tuning';
import { fightAction } from '../src/systems/fightActions';
import type { Game } from '../src/systems/components';
import { stepGame } from '../src/systems/game';
import { applyLevels, laudanumMax } from '../src/systems/levels';
import { setArena } from '../src/systems/bossFight';
import { spawnCreature } from '../src/systems/creatures';
import { setLock } from '../src/systems/lockOn';
import { minionsOf } from '../src/systems/specials';
import { strikeAt } from '../src/systems/stance';
import { spentShare } from '../src/systems/measure';
import { bossRung } from '../src/systems/ngPlus';
import { callsForLaudanum } from '../src/ui/mindHud';
import { chunkContent } from '../src/world/chunks';
import { chunkOf } from '../src/world/worldMap';
import type { Stage } from '../src/data/asks/types';
import type { Standing } from '../src/data/standing';
import { restMends } from '../src/systems/bothRoads';
import { caseHolds } from '../src/systems/coatDose';
import { setStage } from '../src/systems/outsideLever';
import { createOverworld } from '../src/systems/overworld';
import { setSanity } from '../src/systems/sanity';
import { setStanding } from '../src/systems/standingLever';
import { bossGame } from './bossHelpers';
import { clearFor } from './botHelpers';
import { aroundBoss, foulAhead, groundEscape, lampCover } from './botMechanics';
import { quietFor, showers, threats, type Threat } from './threats';

export type PersonaId = 'masher' | 'learner' | 'adept';

export interface Persona {
  reads: number; // the share of blows it rolls from in time
  early: number; // the share it rolls from too soon, as it sees them begin (the panicked roll a held blow catches)
  fooled: number; // the share of held blows it rolls from as if they were not (data/heldBlows.ts)
  before: readonly [number, number]; // frames before a blow lands at which it rolls, and how far off that it may be
  clear: number; // frames free of any blow it wants before it swings...
  greed: number; // ...and the share of swings begun without looking
  heavy: number; // frames of quiet in which it takes the heavy blow (Infinity: never)
  drinkAt: number; // the share of health under which it drinks...
  patient: number; // ...frames of quiet it waits for to do so...
  desperate: number; // ...and the share under which it waits for nothing
  reserve: number; // the rolls it keeps stamina in hand for (a string of three asks for three)
  steps: boolean; // walks off marked and burning ground
  meets: boolean; // rolls into a swing that goes across, not along with it
}

export const PERSONAS: Readonly<Record<PersonaId, Persona>> = {
  masher: { reads: 0, early: 0, fooled: 0, before: [0, 0], clear: 0, greed: 1, heavy: Infinity, drinkAt: 0.45, patient: 0, desperate: 1, reserve: 0, steps: false, meets: false },
  learner: { reads: 0.55, early: 0.2, fooled: 0.5, before: [8, 4], clear: 14, greed: 0.25, heavy: Infinity, drinkAt: 0.5, patient: 30, desperate: 0.25, reserve: 1, steps: true, meets: false },
  adept: { reads: 0.9, early: 0.02, fooled: 0.1, before: [8, 2], clear: 24, greed: 0.02, heavy: 46, drinkAt: 0.5, patient: 44, desperate: 0.15, reserve: 3, steps: true, meets: true },
};

/** What the player brings: its levels, the cane's reinforcement and the Reagent carried. */
export interface Kit {
  levels: Readonly<Record<LevelId, number>>;
  reinforced: number;
  doses: number;
  rounds?: number; // spare rounds past what is carried with no keepsake
  draughts: number; // Laudanum past the start's doses
}

export type Waiver = 'petrify' | 'roots' | 'void';

/** A horror as it would be with so many times its health and its damage (tools/bands.mjs `--try`): how its numbers are found. */
export interface Tried {
  health: number;
  damage: number;
  mate?: Tried; // ...and its mate's (`MATES`)
}

/** The horrors met two together: Hydra beside Dagon from the first, Brown Jenkin out of the walls once Keziah is half spent, and dead when she is. Who fights the one fights the other. */
export const MATES: Readonly<Record<string, string>> = { father_dagon: 'mother_hydra', keziah_mason: 'brown_jenkin' };

export interface FightRun {
  id: string;
  variant?: Variant;
  kit: Kit;
  persona: Persona;
  seed: number;
  frames?: number; // the most it lasts
  waive?: readonly Waiver[];
  tried?: Tried;
  cycle?: number; // the journey it is met on (0: the first)
  road?: Road; // what has become of him by then (2027-01-02)
}

/** One of the two roads, and how far he has gone on it (docs/OUTSIDENESS.md 7.2, 8.2); `none`: in the same world, on neither. */
export interface Road { way: 'none' | 'limbs' | 'midst'; step: number }

/** Puts whoever fights on a road: all it gives and takes, and the clock of what stirs in his sleeve at a moment of its own. Nobody of the world comes into the arena. */
export function setRoad(g: Game, { way, step }: Road, rng: Rng): void {
  const ow = (g.overworld = createOverworld('arkham'));
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const s of chunkContent(chunkOf(at.x) + i, chunkOf(at.z) + j).spawns) ow.killed.add(s.id);
  if (way === 'limbs') setStage(g, step as Stage);
  if (way === 'midst') setStanding(g, step as Standing);
  setSanity(g, restMends(g));
  g.player.reagent = caseHolds(g);
  if (way === 'limbs' && step >= 3) ow.stirring = { since: rng() * 200, gone: rng() * 2, due: 2 * rng(), last: null };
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
  by: Record<string, number>; // the health each of its blows took, in bars
}

const REACH = { close: 2.1, strike: 2.6, crowd: 1.2, shower: 7, wave: 4 }; // metres past the body's edge: walk in from, swing from, step back from, be clear of where bolts go every way, and meet a wave from (as botHelpers.ts)
const AHEAD = 0.8; // metres ahead it looks for ground that burns
const COMMON = { reserve: 1, clear: 14 }; // the most of either that anyone asks for before an ordinary creature
const LUNGE = 1.6; // metres a blow's step carries one forward
const UNDER = 3; // nearer than this to a wide body's middle it steps to the leg (botHelpers.ts)
const ELBOW = 2; // metres: a servant or a phantom this near is struck first
const ASIDE = 45; // frames off at which a bolt is stepped away from
const EARLY_AT = 12; // frames after a blow begins at which the panicked roll comes: a person's time to see and press
const BUTTONS = ['light', 'heavy', 'dodge', 'shoot', 'interact', 'item', 'heal', 'block'] as const;
const LIMIT = 60 * 60 * 10;

/** The player's memory from one frame to the next. */
interface Mind {
  rng: Rng;
  decided: Map<string, number>; // each blow seen → frames before its landing at which it rolls (-1: it does not; Infinity: at once, too early)
  held: Set<Button>;
  side: number;
  into: boolean; // its roll goes at the horror, through a wave, not to the side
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

/** The way along the world that `f` walks. */
const wayOf = (f: InputFrame, yaw: number): XZ => ({ x: f.moveY * Math.sin(yaw) - f.moveX * Math.cos(yaw), z: f.moveY * Math.cos(yaw) + f.moveX * Math.sin(yaw) });

/** Turns `f` aside from ground that burns, by as little as clears it, `side` first; it waits where there is no way round. */
function goRound(g: Game, f: InputFrame, yaw: number, side: number): void {
  const way = wayOf(f, yaw);
  if (!foulAhead(g, way, AHEAD)) return;
  for (const turn of [35, -35, 70, -70, 105, -105]) {
    const [s, c] = [Math.sin((turn * side * Math.PI) / 180), Math.cos((turn * side * Math.PI) / 180)];
    const to = { x: way.x * c + way.z * s, z: way.z * c - way.x * s };
    if (!foulAhead(g, to, AHEAD)) return steer(f, yaw, to);
  }
  [f.moveX, f.moveY] = [0, 0];
}

/** Whether a roll is called for now: each blow is decided about once, as it is first seen. */
function rolls(p: Persona, m: Mind, seen: readonly Threat[]): boolean {
  let now = false;
  for (const t of seen) {
    let at = m.decided.get(t.key);
    if (at === undefined) {
      const coin = m.rng();
      const fooled = t.drawn && m.rng() < p.fooled ? t.drawn : 0; // it rolls where the blow would have landed, had it not been held
      at = coin < p.reads ? p.before[0] + fooled + Math.round((m.rng() * 2 - 1) * p.before[1]) : coin < p.reads + p.early ? Infinity : -1;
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
  const seen = threats(g);
  const off = p.steps ? groundEscape(g) : undefined;
  const backs = p.steps && !to && showers(g, boss) && reach < REACH.shower;
  if (off) steer(f, yaw, off);
  else if (backs || (p.steps && !to && seen[0]?.runs && reach < REACH.wave)) f.moveY = -1; // out to where its bolts spread, and there is room between them; or for room to roll into a wave
  else if (p.steps && !to && seen.some((t) => t.flies && t.in < ASIDE)) f.moveX = m.side; // off its line
  if (p.steps && !off) goRound(g, f, yaw, m.side);
  const next = seen[0]?.in ?? Infinity;
  const quiet = Math.min(next, ...foes.map((e) => quietFor(g, e)));
  const stamina = c.stamina.get(g.player.id)?.value ?? Infinity;
  const common = !c.fight.has(m.focus); // (no horror, or a horror's servant at its elbow: its blows are light and its body gives way, so it is struck in the gaps a horror would punish, and a pack thinned before it closes round)
  const kept = Math.min(p.reserve, common ? COMMON.reserve : Infinity) * (actor.moves.roll?.stamina ?? 0) * spentShare(g);
  const clear = Math.min(p.clear, common ? COMMON.clear : Infinity);
  const afford = (move: string): boolean => stamina >= (actor.moves[move]?.stamina ?? 0) * spentShare(g) + kept;

  const hurt = body.hp / body.max;
  const drinks = g.player.reagent > 0 && hurt < p.drinkAt && (quiet >= p.patient || hurt < p.desperate);
  if (drinks && actor.move === null) want.add('heal');
  const foul = p.steps && foulAhead(g, { x: aim.x - me.x, z: aim.z - me.z }, LUNGE); // (a blow's own step would carry it into what burns)
  if (!to && !off && !backs && !drinks && !foul && reach < REACH.strike && frame % 4 === 0) {
    if (quiet >= p.heavy && afford('heavy1')) want.add('heavy');
    else if ((next >= clear || m.rng() < p.greed) && afford('light3')) want.add('light');
  }
  const flying = (c.brain.get(m.focus)?.def.params.hover ?? 0) > 0 || at.y - me.y > 1.5;
  if ((reach > 4 || flying) && frame % 90 === 45) want.add('shoot');
  if (fightAction(g)) want.add('interact');
  if (callsForLaudanum(g) && frame - m.drank > 60 && (quiet >= p.patient || p.patient === 0)) want.add('item');
  if (rolls(p, m, seen) && stamina >= (actor.moves.roll?.stamina ?? 0)) {
    want.add('dodge');
    const either = m.rng() < 0.5 ? -1 : 1;
    m.side = (p.meets && seen[0]?.from) || either;
    m.into = !!(seen[0]?.runs || (seen[0]?.flies && !showers(g, boss))); // (a fan is passed through: whoever rolls away from it, or aside, goes along with its next bolt; not a shower, which is thickest at its source)
  }
  if (g.player.helm) { // at the Alert's wheel she comes round by herself; the bow gun as it is loaded
    Object.assign(f, { moveX: 0, moveY: 0 });
    want.clear();
    if (frame % 30 === 0) want.add('light');
  }
  const dodging = want.has('dodge') || m.held.has('dodge') || g.player.buffer.action === 'dodge';
  if (dodging) {
    [f.moveX, f.moveY] = m.into ? [0, 1] : [m.side, f.moveY];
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

/** A hand that plays as `p` against whoever is given it, frame after frame: for whoever has more to do than one fight (tests/careBots.ts). */
export function handOf(p: Persona, rng: Rng): (g: Game, foes: readonly Entity[], frame: number) => InputFrame {
  let m: Mind | null = null;
  return (g, foes, frame) => {
    m ??= { rng, decided: new Map(), held: new Set(), side: 1, into: false, focus: foes[0]!, hiding: false, drank: -Infinity };
    if (!g.ecs.c.transform.has(m.focus)) m.focus = foes[0]!;
    return play(g, foes, p, m, frame);
  };
}

/** The player as the fight finds them: their levels, the cane, the Reagent, the revolver as it is first carried. */
/** What `doses` heal against a horror met with `own` of them, in doses: those past its own heal less each time (systems/measure.ts). */
const worthOf = (doses: number, own = doses): number => Array.from({ length: doses }, (_, i) => MEASURE.dose ** Math.max(0, i + 1 - own)).reduce((a, b) => a + b, 0);

function equipFor(g: Game, kit: Kit): void {
  Object.assign(g.player.levels, kit.levels);
  applyLevels(g);
  g.player.reinforced[g.player.weapon] = kit.reinforced;
  g.player.reagent = g.player.reagentMax = kit.doses;
  g.mind.upgrades.draught = kit.draughts;
  g.player.laudanum = laudanumMax(g);
  g.player.rounds = GUN.carry + (kit.rounds ?? 0);
  const h = g.ecs.c.health.get(g.player.id)!;
  h.hp = h.max;
}

/** Plays `foes` out to the end of all of them, or of the player. */
function fightOut(g: Game, foes: readonly Entity[], run: Pick<FightRun, 'id' | 'kit' | 'persona' | 'frames' | 'waive'>, rng: Rng, mind = 100): Outcome {
  const c = g.ecs.c;
  const body = c.health.get(g.player.id)!;
  const pool = body.max * (1 + worthOf(run.kit.doses, BOSS_STANDING[run.id]?.[4]) * REAGENT.heal);
  const out: Outcome = { won: false, died: false, seconds: 0, spent: 0, bar: 0, left: 0, foe: 1, struck: 0, landed: 0, doses: 0, broken: 0, by: {} };
  let ended = false;
  let taken = 0;
  g.events.on('Ending', () => void (ended = true));
  g.events.on('Died', (e) => void (e.entity === g.player.id && (out.died = true)));
  g.events.on('Hit', (e) => {
    if (e.target === g.player.id && e.damage > 0) {
      [taken, out.struck] = [taken + e.damage, out.struck + 1];
      const blow = `${c.minion.has(e.attacker) ? `${c.dread.get(e.attacker)?.id}: ` : ''}${c.actor.get(e.attacker)?.move ?? c.brain.get(e.attacker)?.recent?.[0] ?? '?'}${e.lingering ? ' (lingering)' : ''}`;
      out.by[blow] = (out.by[blow] ?? 0) + e.damage / body.max;
    }
    if (e.attacker === g.player.id && foes.includes(e.target) && e.damage > 0) out.landed++;
    if (foes.includes(e.target) && e.outcome === 'stagger') out.broken++;
  });
  const stands = (e: Entity): boolean => !c.dead.has(e) && c.transform.has(e) && (c.health.get(e)?.hp ?? 0) > 0;
  const m: Mind = { rng, decided: new Map(), held: new Set(), side: 1, into: false, focus: foes[0], hiding: false, drank: -Infinity };
  const most = run.frames ?? LIMIT;
  let frame = 0;
  for (; frame < most; frame++) {
    g.mind.sanity = Math.min(g.mind.sanity, mind);
    if (run.waive?.includes('petrify')) g.reality.petrify = 0;
    if (run.waive?.includes('roots') && frame === 3) for (const r of propsOf(g, foes[0], 'root')) c.health.get(r)!.hp = 0;
    if (out.died || body.hp <= 0) {
      out.died = true;
      break;
    }
    const left = foes.filter(stands);
    const met = left.filter((e) => c.brain.get(e)?.state !== 'hidden'); // (one that waits to join is not there yet)
    if (ended || !left.length) {
      out.won = true;
      break;
    }
    stepGame(g, play(g, met.length ? met : left, run.persona, m, frame));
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

interface Numbers {
  hp: number;
  damage: number;
}

/** Runs `fn` with the roster's own numbers for `id` changed as `tried` says (every form of it is made from them), and puts them back. */
function trying<T>(id: string, tried: Tried | undefined, fn: () => T): T {
  const def = getEntity(id) as { stats: Numbers; bossVariant?: { stats?: Numbers } } | undefined;
  if (!tried || !def) return fn();
  const of = [def, def.bossVariant].filter((x): x is { stats: Numbers } => !!x?.stats);
  const own = of.map((x) => x.stats);
  for (const x of of) x.stats = { ...x.stats, hp: Math.round(x.stats.hp * tried.health), damage: x.stats.damage * tried.damage };
  try {
    return fn();
  } finally {
    of.forEach((x, i) => (x.stats = own[i]));
  }
}

/** One fight with a horror, from a start of the seed's own, to its end. */
export function personaFight(run: FightRun): Outcome {
  const mate = MATES[run.id];
  return trying(run.id, run.tried, () => trying(mate, run.tried?.mate, () => {
    const rng = createRng(run.seed * 7919 + 77);
    const { g, boss } = bossGame(run.id, run.variant, 6 + rng() * 8);
    g.rng = createRng(run.seed * 104729 + 5);
    g.luck = createRng(run.seed * 15485863 + 11); // critical strikes fall in a measured fight as they do in the game (systems/keen.ts)
    clearFor(g, boss);
    equipFor(g, run.kit);
    if (run.road) setRoad(g, run.road, createRng(run.seed * 32452843 + 3));
    hunts(g, boss);
    const foes = mate ? [boss, mateOf(g, boss, mate)] : [boss];
    if (run.cycle) onJourney(g, foes, run.cycle);
    const fight = g.ecs.c.fight.get(boss);
    if (fight && run.waive?.includes('void')) fight.script = { ...fight.script, phases: fight.script.phases.map((x) => ({ ...x, realityHooks: x.realityHooks?.filter((h) => h !== 'hidden_platforms') })) };
    return fightOut(g, foes, run, rng);
  }));
}

/** The fight moved to a later journey: `foes` made as hardy as they are there (systems/ngPlus.ts); the weight of their blows is asked of the journey as they land. */
function onJourney(g: Game, foes: readonly Entity[], cycle: number): void {
  g.player.cycle = cycle;
  for (const e of foes) {
    const h = g.ecs.c.health.get(e)!;
    h.hp = h.max = Math.round(h.max * bossRung(g.ecs.c.fight.get(e)!.id, cycle).health);
  }
}

/** The horror `id` set beside the one it is met with, in its arena: hunting at once, or, where it joins, waiting until it may. */
function mateOf(g: Game, boss: Entity, id: string): Entity {
  const c = g.ecs.c;
  const at = c.transform.get(boss)!.pos;
  const mate = spawnCreature(g, id, { x: at.x + 6, z: at.z, yaw: 0 })!;
  const arena = c.fight.get(boss)!.arena;
  if (arena) setArena(g, mate, arena);
  if (!c.fight.get(mate)!.script.joins) hunts(g, mate);
  return mate;
}

/** One fight with `count` of an ordinary creature that comes on together, as hard as `land` presses it (data/regionPress.ts). */
export const foeFight = (run: FightRun & { count: number; land: number; flies?: boolean }): Outcome => trying(run.id, run.tried, () => foeFightNow(run));

function foeFightNow(run: FightRun & { count: number; land: number; flies?: boolean }): Outcome {
  const rng = createRng(run.seed * 7919 + 77);
  const { g, boss: first } = bossGame(run.id, run.variant, 7 + rng() * 3);
  g.rng = createRng(run.seed * 104729 + 5);
  g.luck = createRng(run.seed * 15485863 + 11);
  const c = g.ecs.c;
  const at = c.transform.get(first)!.pos;
  const more = Array.from({ length: run.count - 1 }, (_, i) => spawnCreature(g, run.id, { x: at.x + (i % 2 ? -1 : 1) * (2 + i), z: at.z - 1.5, yaw: 0 }, run.variant)!);
  const foes = [first, ...more];
  for (const e of foes) {
    const h = c.health.get(e)!;
    h.hp = h.max = Math.round(h.max * run.land);
    c.dread.set(e, { ...c.dread.get(e)!, land: run.land });
    if (run.flies) delete c.brain.get(e)!.hover; // (2026-12-25) in the air it flies in: the arena is no realm's, and grounds it (creatures.ts)
    hunts(g, e);
  }
  equipFor(g, run.kit);
  if (run.road) setRoad(g, run.road, createRng(run.seed * 32452843 + 3));
  const seenBelow = getEntity(run.id)!.hidden?.maxSanity; // (the being from beyond is there for a sunken mind alone)
  return fightOut(g, foes, run, rng, seenBelow === undefined ? 100 : seenBelow - 1);
}
