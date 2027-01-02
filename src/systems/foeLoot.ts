/**
 * What the ordinary foes leave behind (2026-12-28; docs/LOOT.md). A kill that pays Echoes throws two dice: the first against the foe's
 * rank's chance, whether it leaves anything at all; the second on the weights of its purse, what (data/foeLoot.ts). What is left is thrown
 * clear of the body, comes to rest where it can be had, and is taken by touch; what there is no room for stays and says so. The common
 * things are gone at the next rest or death; a star-stone or a shard lies until it is taken, and is saved. The dice are this file's own
 * (`createRng`), so nothing else in the fight is thrown differently because of them. Pure: no Three.js.
 */

import { story, t } from '../core/i18n';
import type { Entity } from '../core/ecs';
import { distXZ, yawOf, type V3 } from '../core/geom';
import { createRng, type Rng } from '../core/rng';
import { isRare, isSupply, isTreasure, LOOT, LOOT_IDS, LOOT_OF, PURSES, TRINKET, type LootId, type LootRank, type SupplyId } from '../data/foeLoot';
import { flightOf } from '../data/foeLootTuning';
import { BLADE_OIL_CARRY, isBladeOil } from '../data/bladeOils';
import { isLanternOil, LANTERN_OIL_CARRY } from '../data/lanternOils';
import { isSalt, SALT_CARRY } from '../data/salts';
import { WARES } from '../data/wares';
import { PLAYER } from '../data/tuning';
import { hasLineOfSight, resolveCapsule } from '../world/colliders';
import { inlandWater } from '../world/inlandWater';
import { planGap } from '../world/storeys';
import { giveStones } from './arms';
import { hoverOf, type Game, type Loot, type Pilot } from './components';
import { creatureOf } from './creatures';
import { footingSafe } from './falls';
import { changeInsight } from './insight';
import { leadHeld, roundsMost } from './gun';
import { oilCarry } from './keepsakes';
import { lanternOilName, takeLanternOil } from './lanternOil';
import { laudanumMax } from './levels';
import { bountyOf } from './relics';
import { saltName } from './salts';
import { pilotOf, standingPilots } from './seats';

/** What was drawn: the thing, how many of it, and the Echoes it is worth (gold and rubies). */
export interface Drawn { id: LootId; n: number; worth: number }

/** The model of a thing left, for the picture of its taking (render/figures.ts): `loot:<id>`, and how many where that shows. */
export const lootModel = (id: LootId, n: number): string => `loot:${id}${id === 'rounds' ? `:${n}` : ''}`;

const between = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + rng() * (hi - lo);
const whole = (rng: Rng, [lo, hi]: readonly [number, number]): number => lo + Math.floor(rng() * (hi - lo + 1));

/** The first roll's threshold for a foe of `rank` after `dry` kills that left nothing. */
export const chanceOf = (rank: LootRank, dry = 0, eldritch = false): number =>
  Math.min(1, LOOT.chance[rank] * (eldritch ? LOOT.eldritch : 1) + Math.min(LOOT.mercy.most, dry * LOOT.mercy.step));

/** One draw on a purse's weights, among the things `may` lets through; null when none of them does. */
export function draw(rng: Rng, row: Readonly<Partial<Record<LootId, number>>>, may: (id: LootId) => boolean = () => true): LootId | null {
  const open = LOOT_IDS.filter((id) => (row[id] ?? 0) > 0 && may(id));
  if (!open.length) return null;
  let left = rng() * open.reduce((sum, id) => sum + row[id]!, 0);
  for (const id of open) {
    left -= row[id]!;
    if (left < 0) return id;
  }
  return open[open.length - 1];
}

/**
 * Both rolls for a kill of `foe`: nothing, one thing or two. `room` says whether a pocket can take another of a supply. What was drawn and
 * does not fit is drawn again among the supplies that do, and when none does it is the purse's trinket: a full pocket never costs a drop,
 * and never turns one into something rarer.
 */
export function rollLoot(rng: Rng, foe: string, o: { bounty: number; dry?: number; eldritch?: boolean; room?: (id: SupplyId) => boolean }): Drawn[] {
  const own = LOOT_OF[foe];
  if (!own) return [];
  const [purse, rank] = own;
  if (rng() >= chanceOf(rank, o.dry, o.eldritch)) return []; // the first roll
  const row = PURSES[purse];
  const fits = o.room ?? (() => true);
  const out: Drawn[] = [];
  const add = (): void => {
    const free = (id: LootId): boolean => out.every((d) => d.id !== id);
    let id = draw(rng, row, free); // the second
    let spare = 1;
    if (id && isSupply(id) && !fits(id)) {
      id = draw(rng, row, (x) => isSupply(x) && free(x) && fits(x));
      if (!id) [id, spare] = [free(TRINKET[purse]) ? TRINKET[purse] : null, LOOT.treasure.spare];
    }
    if (!id) return;
    const n = id === 'rounds' ? whole(rng, LOOT.rounds[rank]) : 1;
    const worth = isTreasure(id) ? Math.max(LOOT.treasure.least, Math.round((o.bounty * spare * between(rng, LOOT.treasure.times)) / 10) * 10) : 0;
    out.push({ id, n, worth });
  };
  add();
  if (out.length && rng() < LOOT.second[rank]) add();
  return out;
}

/** The most of a supply a hand can carry, and how many it has. */
function pocket(g: Game, p: Pilot, id: SupplyId): [held: number, most: number] {
  if (id === 'reagent') return [p.reagent, p.reagentMax];
  if (id === 'laudanum') return [p.laudanum, laudanumMax(g)];
  if (id === 'oil') return [p.oil, oilCarry(g)];
  if (id === 'rounds') return [leadHeld(p), roundsMost(g)];
  if (isLanternOil(id)) return [p.lantern.flasks[id], LANTERN_OIL_CARRY];
  if (isBladeOil(id)) return [p.bladeOils[id], BLADE_OIL_CARRY];
  return [p.salts[id], SALT_CARRY];
}

const host = (g: Game): Pilot => g.coop?.host ?? g.player;

/** What is now held of a thing in the pockets of `whose` (the investigator's, unless said), and the most that can be (0: no limit); null for what is spent as it is taken. What the HUD's line says after its name. */
export function heldOf(g: Game, id: LootId, whose?: Entity): [held: number, most: number] | null {
  if (isSupply(id)) return pocket(g, pilotOf(g, whose) ?? host(g), id);
  if (id === 'star_stone') return [host(g).stones, 0];
  if (id === 'shard') return [host(g).shards, 0];
  return null;
}

/** What a thing is called: a salt by its crystals until its flame has been seen (salts.ts), an oil for the lantern by its look until it has burnt (lanternOil.ts); a weapon oil has its label. */
export const lootName = (g: Pick<Game, 'overworld'>, id: LootId): string =>
  isSalt(id) ? saltName(g, id) : isLanternOil(id) ? lanternOilName(g, id) : isBladeOil(id) ? story(WARES[id].name) : t(`loot.${id}`);

/** How many more of a supply go into a hand's pocket. */
function space(g: Game, p: Pilot, id: SupplyId): number {
  const [held, most] = pocket(g, p, id);
  return Math.max(0, most - held);
}

/** What a companion carries for itself (local co-op); everything else is the investigator's, whoever takes it up. */
const ownPocket = (id: LootId): id is 'reagent' | 'rounds' => id === 'reagent' || id === 'rounds';

/** Whose pocket a thing taken by `by` goes into: the investigator's; a companion keeps the doses and cartridges it has room for. */
function purseOf(g: Game, id: LootId, by: Entity): Pilot {
  const own = pilotOf(g, by);
  return own && ownPocket(id) && space(g, own, id) > 0 ? own : host(g);
}

/** Whether a thing touched by `by` has a pocket to go into. */
const takes = (g: Game, id: LootId, by: Entity): boolean => !isSupply(id) || space(g, purseOf(g, id, by), id) > 0;

/** Room for another of a supply: in the investigator's pocket and, of what it carries for itself, in a standing companion's, less what already lies about waiting for them. */
export function roomFor(g: Game, id: SupplyId): boolean {
  const pockets = ownPocket(id) ? standingPilots(g).map((e) => pilotOf(g, e)!) : [host(g)];
  let room = pockets.reduce((sum, p) => sum + space(g, p, id), 0);
  for (const l of g.ecs.c.loot.values()) if (l.id === id && !l.place) room -= l.n;
  return room > 0;
}

interface Dice { rng: Rng | null; dry: number }
const DICE = new WeakMap<Game, Dice>();
const diceOf = (g: Game): Dice => {
  let d = DICE.get(g);
  if (!d) DICE.set(g, (d = { rng: null, dry: 0 }));
  return d;
};

/** The dice, seeded at the first kill from how the run stands, so that a game taken up again does not throw what it threw before; the same run throws the same. */
function rngOf(g: Game): Rng {
  const d = diceOf(g);
  const run = g.overworld?.tally;
  d.rng ??= createRng(Math.imul((run?.frames ?? 0) + 1, 0x9e3779b1) ^ Math.imul((run?.kills ?? 0) + 7, 0x85ebca6b) ^ Math.imul(g.frame + 13, 0xc2b2ae35) ^ (run?.echoes ?? 0));
  return d.rng;
}

/** Whether a foe that has fallen is one of the ordinary: not a horror or what serves in its fight, not a phantom, a friend or a showcase creature. */
function ordinary(g: Game, e: Entity): { id: string; eldritch: boolean } | null {
  const c = g.ecs.c;
  if (c.fight.has(e) || c.minion.has(e) || c.phantom.has(e) || c.journey.get(e)?.servant || c.combatant.get(e)?.showcase) return null;
  const who = creatureOf(g, e);
  return who && who.variant !== 'boss' && LOOT_OF[who.id] ? { id: who.id, eldritch: who.variant === 'eldritch' } : null;
}

/** Subscribes the rolls to deaths, and the clearing of the ground to a rest and a rising. Call once per game, after the Echo rules. */
export function registerFoeLoot(g: Game): void {
  g.events.on('Died', ({ entity, killer, at }) => {
    if (killer === null || killer !== g.player.id || entity === g.player.id) return;
    const bounty = g.ecs.c.combatant.get(entity)?.bounty ?? 0;
    const foe = bounty > 0 ? ordinary(g, entity) : null;
    if (!foe) return;
    const dice = diceOf(g);
    const drawn = rollLoot(rngOf(g), foe.id, { bounty: bountyOf(g, bounty), dry: dice.dry, eldritch: foe.eldritch, room: (id) => roomFor(g, id) });
    dice.dry = drawn.length ? 0 : dice.dry + 1;
    const body = g.ecs.c.body.get(entity);
    const from = { x: at.x, y: at.y + hoverOf(g.ecs.c.brain.get(entity)) + (body?.aimHeight ?? 1), z: at.z };
    drawn.forEach((d, i) => leaveLoot(g, d, at, { from, radius: body?.radius ?? 0.4, delay: LOOT.delay + i * LOOT.stagger }));
  });
  g.events.on('Rested', () => clearCommon(g));
  g.events.on('Respawned', () => clearCommon(g));
}

/** Everything common on the ground goes; a star-stone or a shard stays, and so does what lies at a place of its own. */
function clearCommon(g: Game): void {
  for (const [e, l] of [...g.ecs.c.loot]) if (!isRare(l.id) && !l.place) g.ecs.despawn(e);
}

const SMALL = { radius: 0.24, height: 0.5 }; // the room a thing needs to lie in

/** Whether a thing can lie at (x, z) and be had there: ground that holds, about as high as `about`, out of deep water and of every wall, in sight of it, apart from what lies there. */
function canLie(g: Game, about: V3, x: number, z: number): V3 | null {
  const p = { x, y: g.world.ground(x, z, about.y), z };
  if (Math.abs(p.y - about.y) > LOOT.step || !footingSafe(g, p, SMALL.radius, SMALL.height)) return null;
  const water = inlandWater(x, z);
  if (water !== null && water - p.y > 0.3) return null;
  const q = { ...p };
  resolveCapsule(g.world, q, SMALL.radius, SMALL.height);
  if (Math.hypot(q.x - x, q.z - z) > 0.02) return null;
  if (!hasLineOfSight(g.world, { x: about.x, y: Math.max(about.y, p.y) + 0.7, z: about.z }, { x, y: p.y + 0.35, z })) return null;
  for (const e of g.ecs.c.loot.keys()) if (planGap(g.world, g.ecs.c.transform.get(e)!.pos, p) < LOOT.apart) return null;
  return p;
}

/** The turns off the line from the body to whoever killed it that are tried, first to last: aside of the blow and on their side of the body, then wherever there is room. */
const ASIDE = [0.95, 0.5, 1.45, 2.1, 0.1, 2.8];

/** Where a thing thrown from a body of `radius` at `at` comes to rest; at the feet of whoever killed it when nowhere about the body will do. */
export function restingPlace(g: Game, at: V3, radius: number, rng: Rng): V3 {
  const me = g.ecs.c.transform.get(g.player.id)!.pos;
  const toward = distXZ(at, me) > 0.05 ? yawOf(me.x - at.x, me.z - at.z) : rng() * Math.PI * 2;
  const side = rng() < 0.5 ? 1 : -1;
  const [near, far] = LOOT.clear;
  const about = (c: V3, r: number, reach: readonly number[]): V3 | null => {
    for (const k of reach) for (const turn of ASIDE) for (const s of [side, -side]) {
      const [a, d] = [toward + s * turn, r + k];
      const p = canLie(g, c, c.x + Math.sin(a) * d, c.z + Math.cos(a) * d);
      if (p) return p;
    }
    return null;
  };
  return about(at, radius, [near + rng() * (far - near), near, 0.25]) ?? about(me, PLAYER.radius, [0.5, 0.9]) ?? { ...me };
}

/** Leaves a thing by a body at `at`: it is thrown from `from` after `delay` frames and lands where there is room. `rng`: dice of the caller's own (what a broken thing held, breakLoot.ts), so that the foes' are thrown as they were. */
export function leaveLoot(g: Game, d: Drawn, at: V3, o: { from?: V3; radius?: number; delay?: number; rng?: Rng } = {}): Entity {
  const rng = o.rng ?? rngOf(g);
  const p = restingPlace(g, at, o.radius ?? 0.4, rng);
  const born = g.frame + (o.delay ?? 0);
  return place(g, p, { id: d.id, n: d.n, worth: d.worth, from: o.from ?? { ...at, y: at.y + 1 }, born, land: born + flightOf(d.id) }, rng() * Math.PI * 2);
}

function place(g: Game, p: V3, l: Loot, yaw: number): Entity {
  const e = g.ecs.spawn();
  g.ecs.c.transform.set(e, { pos: { ...p }, prev: { ...p }, yaw, prevYaw: yaw });
  g.ecs.c.loot.set(e, l);
  return e;
}

/** Puts a thing into the pockets of `hand` (what is no supply is the investigator's: the one purse); how many of it went in. */
function pocketLoot(g: Game, l: Loot, hand: Pilot): number {
  const p = host(g);
  if (isSupply(l.id)) {
    const n = Math.min(l.n, space(g, hand, l.id));
    if (isSalt(l.id)) hand.salts[l.id] += n;
    else if (isLanternOil(l.id)) for (let i = 0; i < n; i++) takeLanternOil(g, l.id, LANTERN_OIL_CARRY);
    else if (isBladeOil(l.id)) hand.bladeOils[l.id] += n;
    else hand[l.id] += n;
    return n;
  }
  if (l.id === 'star_stone') giveStones(g, l.n);
  else if (l.id === 'shard') {
    p.shards += l.n;
    g.events.emit('Notice', { text: t('n.shard', { n: p.shards }), mark: 'shard' });
  } else if (l.id === 'leaf') changeInsight(g, l.n * LOOT.leaf, 'leaf', l.id);
  else {
    p.echoes += l.worth;
    g.events.emit('Echoes', { change: 'earned', amount: l.worth, total: p.echoes, on: 'foe' });
  }
  return l.n;
}

/** One step: what lies about is taken by touch, and what is common and far off is gone. */
export function foeLootSystem(g: Game): void {
  const { loot, transform, actor } = g.ecs.c;
  if (!loot.size) return;
  const hands = standingPilots(g).filter((id) => actor.get(id)?.move !== 'death');
  const me = transform.get(host(g).id)!.pos;
  for (const [e, l] of [...loot]) {
    const tr = transform.get(e)!;
    if (!isRare(l.id) && !l.place && distXZ(tr.pos, me) > LOOT.forget) {
      g.ecs.despawn(e);
      continue;
    }
    if (g.frame < l.land + LOOT.settle) continue;
    const near = hands.filter((id) => {
      const p = transform.get(id)!.pos;
      return planGap(g.world, p, tr.pos) <= LOOT.reach && Math.abs(p.y - tr.pos.y) < 2.5;
    });
    if (!near.length) continue;
    const by = near.find((id) => takes(g, l.id, id)) ?? near[0]; // (with both of them over it, whoever has room: it is refused only when neither has)
    const hand = purseOf(g, l.id, by);
    const at = { ...tr.pos };
    const n = pocketLoot(g, l, hand);
    if (n <= 0) {
      if (g.frame - (l.warned ?? -Infinity) <= LOOT.warn) continue;
      l.warned = g.frame;
      g.events.emit('LootRefused', { item: l.id, by });
      continue;
    }
    g.events.emit('Looted', { item: l.id, n, worth: l.worth, by, into: hand.id, at, ...(l.place && { found: true as const }) });
    if (n < l.n) {
      l.n -= n; // the rest lies where it is
      l.warned = g.frame;
      continue;
    }
    if (l.place) g.overworld?.read.add(l.place); // taken for good
    g.events.emit('Taken', { model: lootModel(l.id, n), at, yaw: tr.yaw, ...(l.worth > 0 && { echoes: l.worth }), by });
    g.ecs.despawn(e);
  }
}

/** Lays a thing at a place of its own, at rest: it is no foe's leaving, so neither a rest nor the distance takes it away, and once taken it is gone for good under `name` (systems/pois.ts). */
export const layFind = (g: Game, d: { id: LootId; x: number; y?: number; z: number; yaw: number; name: string }): Entity => {
  const p = { x: d.x, y: g.world.ground(d.x, d.z, d.y), z: d.z };
  return place(g, p, { id: d.id, n: 1, worth: 0, from: { ...p }, born: -1e6, land: -1e6, place: d.name }, d.yaw);
};

/** A star-stone or a shard lying in the world, as the save holds it. */
export interface KeptLoot { id: string; x: number; y: number; z: number }

/** The rare things not yet taken, for the save. */
export const lootKept = (g: Game): KeptLoot[] => [...g.ecs.c.loot].flatMap(([e, l]) => {
  const p = g.ecs.c.transform.get(e)!.pos;
  return isRare(l.id) ? [{ id: l.id, x: p.x, y: p.y, z: p.z }] : [];
});

/** Puts back what a save kept, at rest; a thing the game no longer knows, or that is not of the kept kind, is left out. */
export function restoreLoot(g: Game, kept: readonly KeptLoot[]): void {
  for (const { id, x, y, z } of kept) {
    if (!(LOOT_IDS as readonly string[]).includes(id) || !isRare(id as LootId)) continue;
    const p = { x, y: g.world.ground(x, z, y), z };
    place(g, p, { id: id as LootId, n: 1, worth: 0, from: { x, y, z }, born: -1e6, land: -1e6 }, 0);
  }
}
