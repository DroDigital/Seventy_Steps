/**
 * The trial of the hints read under UNMADE (2026-12-29; data/bossMoves*.ts, data/foeMoves*.ts, data/deathLines.ts): one blow of one creature
 * is struck in the running simulation at an investigator who does exactly one thing, and what it takes of them is counted. A hint is a
 * beginner's only teacher, and one in five of them sent the reader into the blow ("step off its line", where the creature turns with whoever walks
 * until it strikes). tests/hintWords.ts reads what a hint tells one to do and says whether it held; tests/blowHints.test.ts asks it of them all.
 */

import type { Entity } from '../src/core/ecs';
import type { MoveDef } from '../src/data/moves';
import { emptyInput } from '../src/core/input';
import { ATTACKS, attackRange, compileAttack } from '../src/data/attacks';
import { getEntity, type Variant } from '../src/data/registry';
import type { AttackId } from '../src/data/schema';
import { PLAYER } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import type { Game } from '../src/systems/components';
import { creatureModel, reachOf } from '../src/systems/creatures';
import { createGame, stepGame } from '../src/systems/game';
import { applyLevels } from '../src/systems/levels';
import { partsPush } from '../src/systems/solid';
import { containRadius, type Collider } from '../src/world/colliders';
import { clearFor } from './botHelpers';
import { threats, type Threat } from './threats';

// --- What an investigator does ------------------------------------------------------------------------------------------------------------

/** What they see on one step. */
interface Sight {
  g: Game;
  boss: Entity;
  f: number; // frames since the blow began
  seen: readonly Threat[]; // what is about to land on them, the soonest first
  gap: number; // metres from the creature's edge to them
  last: boolean; // whether the last blow of its chain is the one under way
}

/** What they press on it: a way to go in metres right and forward (forward is toward the creature, which they face), and what with. */
interface Keys {
  go?: readonly [number, number];
  with?: 'roll' | 'run'; // else at a walk
  press?: 'back' | 'light' | 'shoot' | 'item'; // back: the dodge with no way pressed, a step back; item: the Laudanum
  guard?: boolean;
}

/** One who does one thing: made anew for each trial, for some remember what they did. */
export type Doer = () => (s: Sight) => Keys;

const LEFT = [-1, 0] as const;
const RIGHT = [1, 0] as const;
const BACK = [0, -1] as const;
const IN = [0, 1] as const;
type Way = readonly [number, number];

const SEE = 12; // frames, a fifth of a second: a person's time to see a thing and act on it
const BEGUN = 14; // frames after a blow begins at which one who saw it begin moves
const BODY = 0.45; // metres round their middle that they keep clear of a mark

/** Rolls that way as each blow is `at` frames off, or as the first `most` of them are. */
const rolls = (way: Way, at = 8, most = Infinity): Doer => () => {
  const met = new Set<string>();
  let n = 0;
  return ({ seen }) => {
    const due = seen.some((t) => t.in <= at && !met.has(t.key));
    if (!due || n >= most) return {};
    for (const t of seen) if (t.in <= at) met.add(t.key);
    n++;
    return { go: way, with: 'roll' };
  };
};

/** Takes the short step back (the dodge with no way pressed) as each blow is `at` frames off. */
const hops = (at: number): Doer => () => {
  const met = new Set<string>();
  return ({ seen }) => {
    if (!seen.some((t) => t.in <= at && !met.has(t.key))) return {};
    for (const t of seen) if (t.in <= at) met.add(t.key);
    return { press: 'back' };
  };
};

/** Walks (or runs) that way from when they see the blow begin, until `until`. */
const goes = (way: Way, how?: 'run', until = Infinity): Doer => () => ({ f }) => (f >= BEGUN && f < until ? { go: way, with: how } : {});

/** Waits, and goes aside only as the first blow is `at` frames off. */
const late = (at: number, how?: 'run'): Doer => () => {
  let off = false;
  return ({ seen }) => {
    off ||= seen.length > 0 && seen[0].in <= at;
    return off ? { go: LEFT, with: how } : {};
  };
};

/** Goes aside by `frames` of walking once the bolts are loosed, into the gap between them, and stands. */
const gaps = (way: Way, frames: number): Doer => () => {
  let loosed = -1;
  return ({ g, f }) => {
    if (loosed < 0 && [...g.ecs.c.bolt.values()].some((b) => b.faction === 'enemy')) loosed = f;
    return loosed >= 0 && f >= loosed + 4 && f < loosed + 4 + frames ? { go: way } : {};
  };
};

/** The ground that is marked or burning and that they have had time to see: where, and how wide. */
function foul(g: Game): { x: number; z: number; r: number }[] {
  const c = g.ecs.c;
  const out: { x: number; z: number; r: number }[] = [];
  const add = (e: Entity, r: number): void => {
    const p = c.transform.get(e)!.pos;
    out.push({ x: p.x, z: p.z, r: r + BODY });
  };
  for (const [e, m] of c.mark) if (m.faction === 'enemy' && m.total - m.delay >= SEE) add(e, m.radius);
  for (const [e, h] of c.hazard) if (h.faction === 'enemy') add(e, h.radius);
  return out;
}

/** Leaves the ground that is marked, or burns, for the nearest that is clean, and stands there until that is marked too. */
const leaves = (how?: 'run' | 'roll'): Doer => () => {
  let rolled = -Infinity;
  return ({ g, boss, f }) => {
    const bad = foul(g);
    const me = g.ecs.c.transform.get(g.player.id)!.pos;
    const clean = (x: number, z: number): boolean => bad.every((b) => Math.hypot(x - b.x, z - b.z) > b.r);
    if (clean(me.x, me.z)) return {};
    for (let d = 0.4; d < 9; d += 0.4)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const [x, z] = [Math.sin(a), Math.cos(a)];
        if (!clean(me.x + x * d, me.z + z * d) || partsPush(g, boss, me.x + x * d, me.y, me.z + z * d, PLAYER.radius, PLAYER.height)) continue; // (nor is it clean where the horror itself stands or lies)
        const yaw = g.camera.yaw;
        const go = [-x * Math.cos(yaw) + z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)] as const;
        if (how !== 'roll') return { go, with: how };
        if (f - rolled < 48) return { go };
        rolled = f;
        return { go, with: 'roll' };
      }
    return { go: BACK };
  };
};

/** Keeps moving that way, and rolls on as a blow is about to land. */
const goesThenRolls = (way: Way, how?: 'run', at = 8): Doer => () => {
  const roll = rolls(way, at)();
  return (s) => {
    const r = roll(s);
    return r.with ? r : s.f >= BEGUN ? { go: way, with: how } : {};
  };
};

/** Holds the guard until the last blow of the chain, and rolls that. */
const guardsThenRolls = (way: Way): Doer => () => {
  const roll = rolls(way)();
  return (s) => {
    if (!s.last) return { guard: true };
    const r = roll(s);
    return r.with ? r : { guard: s.f < 2 };
  };
};

/** Rolls the first blow of the chain, and guards what follows. */
const rollsThenGuards = (way: Way): Doer => () => {
  const roll = rolls(way, 8, 1)();
  let rolled = -1;
  return (s) => {
    const r = roll(s);
    if (r.with) rolled = s.f;
    return r.with ? r : { guard: rolled >= 0 && s.f > rolled + 40 };
  };
};

/** Goes round it at a run, to its back. */
const circles: Doer = () => ({ f, gap }) => (f < BEGUN ? {} : { go: gap > 1.4 ? [-0.6, 0.8] : LEFT, with: 'run' });

/** Goes at it while it winds up, and strikes. */
const strikes = (how?: 'run'): Doer => () => ({ f, gap }) => (f < 6 ? {} : gap < 1.8 && f % 5 === 0 ? { press: 'light' } : gap > 1.5 ? { go: IN, with: how } : {});

const shoots: Doer = () => ({ f }) => (f >= 20 && f % 12 === 8 ? { press: 'shoot' } : {});

/** Takes the Laudanum as it begins: the swallow steadies the mind against what follows. */
const doses: Doer = () => ({ f }) => (f === BEGUN ? { press: 'item' } : {});

/** Every one of them, by name: at each hint only those are tried that do as it says. */
export const DOERS = {
  stand: () => () => ({}),
  guard: () => () => ({ guard: true }),
  rollL: rolls(LEFT), rollR: rolls(RIGHT), rollB: rolls(BACK), rollF: rolls(IN),
  rollLlate: rolls(LEFT, 4), rollBlate: rolls(BACK, 4), rollFlate: rolls(IN, 4),
  rollLearly: rolls(LEFT, 12), rollBearly: rolls(BACK, 12), rollFearly: rolls(IN, 12),
  onceL: rolls(LEFT, 8, 1), onceB: rolls(BACK, 8, 1), onceF: rolls(IN, 8, 1),
  hop: hops(4), hopEarly: hops(8),
  walkL: goes(LEFT), walkR: goes(RIGHT), walkB: goes(BACK), walkF: goes(IN),
  stepL: goes(LEFT, undefined, 50), stepR: goes(RIGHT, undefined, 50), stepB: goes(BACK, undefined, 50),
  runL: goes(LEFT, 'run'), runR: goes(RIGHT, 'run'), runB: goes(BACK, 'run'), runF: goes(IN, 'run'),
  late: late(24), later: late(14), lateRun: late(30, 'run'),
  gapA: gaps(LEFT, 8), gapB: gaps(LEFT, 14), gapC: gaps(LEFT, 20), gapD: gaps(LEFT, 28), gapE: gaps(RIGHT, 14), gapF: gaps(RIGHT, 20),
  leave: leaves(), leaveRun: leaves('run'), leaveRoll: leaves('roll'),
  walkRollL: goesThenRolls(LEFT), walkRollB: goesThenRolls(BACK), runRollB: goesThenRolls(BACK, 'run'), runRollL: goesThenRolls(LEFT, 'run'),
  guardRollL: guardsThenRolls(LEFT), guardRollB: guardsThenRolls(BACK), guardRollF: guardsThenRolls(IN),
  rollGuardL: rollsThenGuards(LEFT), rollGuardB: rollsThenGuards(BACK), rollGuardF: rollsThenGuards(IN),
  circle: circles,
  strike: strikes(), strikeRun: strikes('run'), shoot: shoots, dose: doses,
  stone: () => () => ({}), // (they stand behind a pillar: see `trial`)
} satisfies Record<string, Doer>;
export type DoerId = keyof typeof DOERS;

// --- One blow, struck at one of them ------------------------------------------------------------------------------------------------------

/** What a blow took: of the body and of the mind, and how often it struck. */
export interface Took {
  hp: number;
  mind: number;
  where: string; // the frame, the move and its frame at each loss, for whoever reads the report
}

/** A blow as its owner has it: in which of its bodies, the chain it begins, and the distances from the body's edge it is struck from. */
export interface Blow {
  id: string;
  who: string;
  variant?: Variant;
  chain: readonly string[];
  range: readonly [number, number];
  lent?: Readonly<Record<string, MoveDef>>; // the library's own, lent to a body that does not have it
}

const LONGEST = 600; // frames a trial may take
const FARTHEST = 16; // metres: nobody fights from further
const PILLAR = 1.5; // metres before them that the pillar stands

const bodyOf = (g: Game, b: Pick<Blow, 'who' | 'variant'>): Entity | undefined => [...g.ecs.c.model].find(([, m]) => m === creatureModel(b.who, b.variant))?.[0];
const BROAD = 4; // metres: the radius of a body that cannot stand between the arena's pillars
const arenaOf = (b: Pick<Blow, 'who' | 'variant'>): Game => createGame({ creature: b.who, variant: b.variant });

/**
 * Open ground for a colossus (2027-01-02): the arena's pillars, its rim and the stones its own fight raises stood within its breadth, and shoved it four metres aside as its
 * blow began, over him or off him, and its own roots held Shub-Niggurath fast as she charged. None is so cramped in its own place. `but`: what the trial has set up itself.
 */
function makeRoom(g: Game, boss: Entity, but: Collider | undefined): void {
  if ((g.ecs.c.body.get(boss)?.radius ?? 0) <= BROAD) return;
  const all = g.world.colliders;
  if (all.length > (but ? 1 : 0)) all.splice(0, Infinity, ...(but ? [but] : []));
  g.world.contain = containRadius(200);
  for (const [e] of g.ecs.c.prop) if (g.ecs.c.body.has(e)) g.ecs.c.body.delete(e);
}

/** Finds a blow on the creature that owns it, in the body that strikes it; undefined where none does. */
export function blowOf(id: string, who: string): Blow | undefined {
  for (const variant of [undefined, 'boss', 'eldritch'] as const) {
    let g: Game;
    try {
      g = arenaOf({ who, variant });
    } catch {
      continue; // (it has no such variant)
    }
    const boss = bodyOf(g, { who, variant });
    const moves = boss === undefined ? undefined : g.ecs.c.actor.get(boss)?.moves;
    if (!moves?.[id]) continue;
    const chain: string[] = [];
    for (let m: string | undefined = id; m && chain.length < 8; m = moves[m]?.then) chain.push(m);
    return { id, who, variant, chain, range: attackRange(id as AttackId, g.ecs.c.body.get(boss!)?.height ?? 1.8) };
  }
  return undefined;
}

const LENT_TO = 'deep_one';

/** A blow of the library that no creature strikes now, lent to a man-sized body with what it runs into: its hint must hold for whoever is given it next. */
export function lend(id: string): Blow {
  const def = getEntity(LENT_TO)!;
  const height = reachOf(def);
  const chain: string[] = [];
  for (let m: string | undefined = id; m && chain.length < 8; m = ATTACKS[m as AttackId].follow) chain.push(m);
  return { id, who: LENT_TO, chain, range: attackRange(id as AttackId, height), lent: Object.fromEntries(chain.map((m) => [m, compileAttack(m as AttackId, def.stats, height)])) };
}

/** Near, middling and far of where a blow is struck from (metres from the body's edge). */
export function distancesOf(b: Blow): number[] {
  const lo = Math.max(0.6, b.range[0]);
  const hi = Math.max(lo + 0.3, Math.min(b.range[1], FARTHEST));
  return [0.12, 0.5, 0.88].map((k) => Number((lo + (hi - lo) * k).toFixed(2)));
}

/** Strikes `b` once at one who does as `who` does, `gap` metres from the body's edge, and counts what it takes; undefined where the trial cannot be set up (a pillar needs room). */
export function trial(b: Blow, gap: number, who: DoerId): Took | undefined {
  if (who === 'stone' && gap < PILLAR + 0.9) return undefined;
  const g = arenaOf(b);
  const c = g.ecs.c;
  const boss = bodyOf(g, b)!;
  const me = g.player.id;
  const actor = c.actor.get(boss)!;
  if (b.lent) actor.moves = { ...actor.moves, ...b.lent };
  const at = { ...c.transform.get(boss)!.pos };
  const radius = c.body.get(boss)?.radius ?? 0.5;
  Object.assign(g.player.levels, { vigour: 20, endurance: 12, might: 8 });
  applyLevels(g);
  clearFor(g, boss);
  const put = (e: Entity, x: number, z: number, yaw: number): void => {
    const t = c.transform.get(e)!;
    t.pos = { x, y: t.pos.y, z };
    t.prev = { ...t.pos };
    t.yaw = t.prevYaw = yaw;
  };
  // Nobody else takes a hand: whoever stands by is sent off.
  for (const [e] of [...c.combatant]) {
    if (e === me || e === boss) continue;
    Object.assign(c.brain.get(e) ?? {}, { cooldown: 1e6, speed: 0 });
    c.transform.get(e)!.pos.x += 300;
  }
  let pillar: Collider | undefined;
  const still = (): void => {
    makeRoom(g, boss, pillar);
    Object.assign(c.brain.get(boss) ?? {}, { state: 'engage', target: me, cooldown: 1e6, speed: 0 });
    for (const [e] of c.phantom) if (c.transform.get(e)!.pos.x < at.x + 200) c.transform.get(e)!.pos.x += 300; // (a decoy that joins the fight meanwhile, and strikes at the mind: it is not the blow's)
  };
  put(me, at.x, at.z + radius + gap, Math.PI);
  g.camera.yaw = g.camera.prevYaw = Math.PI;
  g.lock.target = boss;
  still();
  stepGame(g, emptyInput());
  still();
  put(boss, at.x, at.z, 0);
  put(me, at.x, at.z + radius + gap, Math.PI);
  const inside = partsPush(g, boss, at.x, c.transform.get(me)!.pos.y, at.z + radius + gap, PLAYER.radius, PLAYER.height); // (a horror's arms lie out past its circle, and he cannot walk into them: he stands at their skin there)
  if (inside) put(me, at.x + inside.x, at.z + radius + gap + inside.z, Math.PI);
  const health = c.health.get(me)!;
  const stamina = c.stamina.get(me)!;
  health.hp = health.max;
  stamina.value = stamina.max;
  g.mind.sanity = 100;
  c.layer.delete(boss); // (what only a failing mind sees is there for this one)
  const dread = c.dread.get(boss);
  if (dread) Object.assign(dread, { aura: 0, blow: 0 }); // (what is taken of the mind is then the blow's own, not its being near)
  for (const [, d] of c.dread) g.mind.seen.add(d.id); // (nor the shock of beholding it, which comes late where it hid until it struck)
  if (who === 'stone') g.world.colliders.push((pillar = { kind: 'cylinder', x: at.x, z: at.z + radius + gap - PILLAR, radius: 0.8, y0: -1, y1: 6 }));

  const out: Took = { hp: 0, mind: 0, where: '' };
  startMove(actor, b.id);
  const lastOf = b.chain[b.chain.length - 1];
  const act: (s: Sight) => Keys = DOERS[who]();
  let hp = health.hp;
  let mind = g.mind.sanity;
  let quiet = 0;
  let running = false;
  let rolling: Way | undefined; // the way held while a roll begins
  let rollFor = 0;
  for (let f = 0; f < LONGEST && quiet <= 30 && c.transform.has(boss); f++) {
    const p = c.transform.get(me)!.pos;
    const q = c.transform.get(boss)!.pos;
    const off = Math.hypot(q.x - p.x, q.z - p.z);
    if (off > 0.3) g.camera.yaw = g.camera.prevYaw = Math.atan2(q.x - p.x, q.z - p.z);
    const keys = act({ g, boss, f, seen: threats(g).filter((t) => t.in < 200), gap: off - radius, last: actor.move === lastOf || actor.move === null });
    const i = emptyInput();
    let go = keys.go;
    if (keys.with === 'roll' || keys.press === 'back') {
      i.pressed.dodge = i.held.dodge = true;
      rolling = keys.go;
      rollFor = 6;
      running = false;
    } else if (rollFor > 0) {
      i.released.dodge = rollFor === 6;
      rollFor--;
      go = rolling;
    } else if (keys.with === 'run') {
      i.pressed.dodge = !running;
      i.held.dodge = running = true;
    } else running = false;
    if (go) [i.moveX, i.moveY] = go;
    if (keys.guard) {
      i.held.block = true;
      i.pressed.block = f === 0;
    }
    if (keys.press === 'light') i.pressed.light = i.held.light = true;
    if (keys.press === 'shoot') i.pressed.shoot = i.held.shoot = true;
    if (keys.press === 'item') i.pressed.item = i.held.item = true;
    stepGame(g, i);
    still();
    if (health.hp < hp) {
      out.hp += hp - health.hp;
      out.where += ` ${f}:${actor.move ?? '-'}@${actor.frame}`;
    }
    if (health.hp <= 20) health.hp = health.max; // (they live, to see the rest of it)
    hp = health.hp;
    out.mind += Math.max(0, mind - g.mind.sanity);
    if (g.mind.sanity < 40) g.mind.sanity = 100; // (nor do they lose it)
    mind = g.mind.sanity;
    const enemy = (x: { faction: string }): boolean => x.faction === 'enemy';
    const now = c.transform.get(me)!.pos;
    const inFoul = [...c.hazard].some(([e, h]) => enemy(h) && Math.hypot(c.transform.get(e)!.pos.x - now.x, c.transform.get(e)!.pos.z - now.z) < h.radius + 0.4);
    const busy = actor.move !== null || inFoul || [...c.bolt.values()].some(enemy) || [...c.mark.values()].some(enemy) || [...c.wave.values()].some(enemy);
    quiet = busy ? 0 : quiet + 1;
  }
  return out;
}
