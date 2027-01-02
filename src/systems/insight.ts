/**
 * Insight (spec §3A): gained from the first sight of named and boss horrors and from tomes, and
 * spent on upgrades — which re-hides whatever that insight revealed, since the HiddenLayer hook
 * listens to `InsightChanged`. First sight also shocks sanity, by tier, from greater horrors up. Round 61: the insight
 * that nothing asks for (the upgrades bought, every passage kept open) can be offered at an Elder Sign for Echoes.
 * Pure: no Three.js.
 */

import { t as tr } from '../core/i18n';
import type { Entity } from '../core/ecs';
import { dist3, distXZ } from '../core/geom';
import { KEPT_VIAL } from '../data/vialTuning';
import { LORE, PLAYER, REAGENT, SANITY, SIM, UPGRADES, type UpgradeId } from '../data/tuning';
import { hasLineOfSight } from '../world/colliders';
import { isAbsent, isConcealed, isSheltered, isUnseen, type Game, type GameEvents, type Tome } from './components';
import { aimPoint, playerEye, viewAngle } from './lockOn';
import { giveStones, takeUp } from './arms';
import { takeErrand } from './errands';
import { grantKeepsake, oilCarry } from './keepsakes';
import { giveRounds } from './gun';
import { isBared } from './lanternLight';
import { addVial } from './reagent';
import { loseSanity, tollOnce } from './sanity';
import { PASSAGE_NEED } from './veil';

const DEG = Math.PI / 180;

/** What `overworld.told` keeps of a creature beheld in its other body: the one a failing mind gives it, or the one under its first (variantSwap.ts). */
export const OTHER_BODY = 'other:';

/** Adds (or with a negative `change`, takes) insight, never below 0, announcing the change. */
export function changeInsight(g: Pick<Game, 'mind' | 'events'>, change: number, cause: GameEvents['InsightChanged']['cause'], source: string): void {
  const m = g.mind;
  const insight = Math.max(0, Math.round(m.insight + change));
  if (insight === m.insight) return;
  const delta = insight - m.insight;
  m.insight = insight;
  g.events.emit('InsightChanged', { insight, change: delta, cause, source });
}

/**
 * Whether the investigator sees `id` now: it is in the world and not lying in wait (an invisible
 * stalker only while it moves to strike), within sight range, on screen (inside the cone around
 * the camera's forward) and in line of sight of the investigator's eye.
 */
export function inSight(g: Game, id: Entity): boolean {
  const c = g.ecs.c;
  if (isAbsent(g, id) || isConcealed(g, id) || isUnseen(g, id)) return false;
  if (c.brain.get(id)?.def.params.hide === 'invisible' && c.actor.get(id)?.move === null && !isBared(g, id)) return false;
  const from = playerEye(g);
  const to = aimPoint(g, id)!;
  if (dist3(from, to) > SANITY.sightRange) return false;
  if (Math.abs(viewAngle({ x: g.camera.pos.x, z: g.camera.pos.z, yaw: g.camera.yaw }, to)) > SANITY.sightCone * DEG) return false;
  return hasLineOfSight(g.world, from, to);
}

/** One step: the first sight of each horror not yet beheld, and of its other body, and tomes read by touch. */
export function insightSystem(g: Game): void {
  const { dread, swap, tome, transform, combatant, actor } = g.ecs.c;
  const told = g.overworld?.told;
  const calm = isSheltered(g); // a horror beheld in a talk or at peace on arriving is beheld once they are free: the shock of it is not forfeited (round 88)
  for (const [id, d] of dread) {
    if (calm || combatant.get(id)?.showcase) continue;
    const [known, other] = [g.mind.seen.has(d.id), swap.get(id)?.eldritch && told?.has(OTHER_BODY + d.id) === false];
    if ((known && !other) || !inSight(g, id)) continue;
    if (other) told!.add(OTHER_BODY + d.id);
    if (known) continue;
    g.mind.seen.add(d.id);
    const name = combatant.get(id)?.name ?? d.id;
    const sanity = tollOnce(g.mind.beheld, g.frame, SANITY.firstSight[d.tier], SANITY.together); // horrors beheld together: the greatest counts
    loseSanity(g, sanity);
    changeInsight(g, d.insight, 'sight', name);
    g.events.emit('FirstSight', { entity: id, name, sanity, insight: d.insight });
  }
  if (actor.get(g.player.id)!.move === 'death') return;
  const pp = transform.get(g.player.id)!.pos;
  for (const [id, t] of tome) {
    if (distXZ(transform.get(id)!.pos, pp) > PLAYER.pickupRadius) continue;
    if (t.rose !== undefined && g.frame - t.rose < KEPT_VIAL.ready) continue; // a vial still rising (keptVials.ts)
    if (t.note && [...g.ecs.c.fight].some(([e, f]) => f.engaged && !g.ecs.c.dead.has(e))) continue; // nobody reads a page with a horror upon them: it lies there until that is over (2027-01-02)
    if (t.rounds && !takeRounds(g, t)) continue; // more than they can carry: it lies where it is
    if (t.oil !== undefined) { // lamp oil: taken whole when the pockets hold all of it, else left where it lies (round 106)
      if (!takeOil(g, t)) continue;
      takeAway(g, id, t);
      g.overworld?.read.add(t.name); // taken for good
      continue;
    }
    takeAway(g, id, t);
    if (t.errand) {
      takeErrand(g, t.errand);
    } else if (t.keep) {
      grantKeepsake(g, t.keep);
      g.overworld?.read.add(t.name); // taken for good
    } else if (t.weapon) {
      takeUp(g, t.weapon);
      g.overworld?.read.add(t.name); // taken for good
    } else if (t.rounds) {
      g.overworld?.read.add(t.name); // taken for good
    } else if (t.echoes) {
      g.player.echoes += t.echoes;
      g.overworld?.read.add(t.name); // taken for good
      g.events.emit('Echoes', { change: 'earned', amount: t.echoes, total: g.player.echoes });
      g.events.emit('Notice', { text: tr('n.cache', { n: t.echoes }), mark: 'echo' });
      if (t.stones) giveStones(g, t.stones); // a reliquary's star-stones (2026-11-29)
      if (t.shard) { // a shard of the Shining Trapezohedron lay with them (2026-11-29): a weapon's level past its fifth, at an Elder Sign
        g.player.shards++;
        g.events.emit('Notice', { text: tr('n.shard', { n: g.player.shards }), mark: 'shard' });
      }
    } else if (!t.vial) {
      if (t.insight > 0) changeInsight(g, t.insight, 'tome', t.name);
      g.overworld?.read.add(t.name);
      g.events.emit('Read', { name: t.name });
    } else {
      const held = addVial(g);
      g.overworld?.read.add(t.name);
      g.events.emit('Notice', { text: held ? tr('n.vial', { n: g.player.reagentMax }) : tr('n.vialSold', { n: REAGENT.surplus }), mark: 'reagent' });
    }
  }
}

export const upgradeName = (id: UpgradeId): string => tr(`up.${id}`); // in the language chosen (1.5.0)

/**
 * The insight that is kept (round 61): what the hidden passages want, so every one stays open, and the cost of each upgrade not yet
 * bought, so that what is offered for Echoes is never what a purchase would have taken.
 */
export function insightKept(g: Pick<Game, 'mind'>): number {
  const owed = (Object.keys(UPGRADES) as UpgradeId[]).reduce((n, id) => n + (UPGRADES[id].max - g.mind.upgrades[id]) * UPGRADES[id].cost, 0);
  return PASSAGE_NEED + owed;
}

/** The insight held beyond what is kept: all that nothing asks for, and which may be offered at an Elder Sign for Echoes. */
export const surplusInsight = (g: Pick<Game, 'mind'>): number => Math.max(0, g.mind.insight - insightKept(g));

/** The Echoes `n` points of insight are worth offered at an Elder Sign. */
export const loreWorth = (n: number): number => n * LORE.echoes;

/**
 * Offers up to `n` points of the surplus insight (all of it by default) for Echoes; the Echoes given. Never takes what is kept, so no
 * hidden passage shuts and no upgrade is put out of reach by it.
 */
export function offerInsight(g: Game, n = Infinity): number {
  const sold = Math.min(Math.max(0, Math.floor(n)), surplusInsight(g));
  if (sold <= 0) return 0;
  const echoes = loreWorth(sold);
  changeInsight(g, -sold, 'sale', 'offered');
  g.player.echoes += echoes;
  g.events.emit('Echoes', { change: 'earned', amount: echoes, total: g.player.echoes });
  return echoes;
}

/** Spends insight on one level of an upgrade (spec §3A); false when short of insight or at the top level. */
export function buyUpgrade(g: Game, id: UpgradeId): boolean {
  const u = UPGRADES[id];
  const m = g.mind;
  if (m.insight < u.cost || m.upgrades[id] >= u.max) return false;
  m.upgrades[id]++;
  if (u.doses) g.player.laudanum += u.doses; // the new dose is carried at once
  changeInsight(g, -u.cost, 'upgrade', upgradeName(id));
  return true;
}

/**
 * Lamp oil taken up whole, if all its flasks fit the pockets, as the rounds are (round 106): a cache the pockets cannot hold all of stays where
 * it lies and is said of now and then. Never part-taken: a save keeps the oil carried but not a remainder, so a part would come back doubled on a
 * load (Codex's review of PR #264). True once taken.
 */
function takeOil(g: Game, t: { oil?: number; warned?: number }): boolean {
  const n = t.oil ?? 0;
  if (n <= oilCarry(g) - g.player.oil) {
    g.player.oil += n;
    g.events.emit('Notice', { text: tr('n.oil', { n: g.player.oil, most: oilCarry(g) }), mark: 'oil' });
    return true;
  }
  if (g.frame - (t.warned ?? -Infinity) > 3 * SIM.hz) {
    t.warned = g.frame;
    g.events.emit('Notice', { text: tr('n.oilFull'), mark: 'oil' });
  }
  return false;
}

/** Takes a find off the ground; a thing of the loot (not a tome or a note) says so as it goes, for its picture to be drawn in (render/lootTake.ts; 2026-12-10). */
function takeAway(g: Game, id: Entity, t: Tome): void {
  const at = g.ecs.c.transform.get(id);
  const loot = !!(t.keep || t.errand || t.weapon || t.rounds || t.echoes || t.vial || t.oil !== undefined);
  if (loot && at) g.events.emit('Taken', { model: g.ecs.c.model.get(id) ?? '', at: { ...at.pos }, yaw: at.yaw, echoes: t.echoes });
  g.ecs.despawn(id);
}

/** What was left in a box of cartridges they could not carry all of, among what was told (so the save holds it): this and how many. */
const leftIn = (name: string): string => `left:${name}:`;

/** The boxes some rounds were taken from before the save hold what was left in them. */
export function boxesAsLeft(g: Game): void {
  for (const t of g.ecs.c.tome.values()) {
    for (let k = 1; k < (t.rounds ?? 0); k++) if (g.overworld?.told.has(leftIn(t.name) + k)) t.rounds = k;
  }
}

/** As many rounds of a box as can be carried are taken; true once it is empty. What is left stays in it, and it says so now and then. */
function takeRounds(g: Game, t: { name: string; rounds?: number; silver?: boolean; warned?: number }): boolean {
  const all = t.rounds ?? 0;
  const taken = giveRounds(g, all, t.silver);
  if (taken === all) return true;
  if (taken > 0) {
    t.rounds = all - taken;
    t.warned = g.frame;
    g.overworld?.told.add(leftIn(t.name) + t.rounds);
    return false;
  }
  if (g.frame - (t.warned ?? -Infinity) > 3 * SIM.hz) {
    t.warned = g.frame;
    g.events.emit('Notice', { text: tr(t.silver ? 'n.silver' : 'n.rounds'), mark: 'rounds' });
  }
  return false;
}

/** Puts a tome in the world. */
export function spawnTome(g: Pick<Game, 'ecs' | 'world'>, t: { x: number; z: number; yaw: number; name: string; insight: number; vial?: boolean; note?: boolean; echoes?: number; stones?: number; shard?: boolean; weapon?: string; rounds?: number; silver?: boolean; oil?: number; keep?: string; errand?: string }): Entity {
  const e = g.ecs.spawn();
  const pos = { x: t.x, y: g.world.ground(t.x, t.z), z: t.z };
  g.ecs.c.transform.set(e, { pos, prev: { ...pos }, yaw: t.yaw, prevYaw: t.yaw });
  g.ecs.c.tome.set(e, { name: t.name, insight: t.insight, vial: t.vial, note: t.note, echoes: t.echoes, stones: t.stones, shard: t.shard, weapon: t.weapon, rounds: t.rounds, silver: t.silver, oil: t.oil, keep: t.keep, errand: t.errand });
  g.ecs.c.model.set(e, t.errand ? `errand:${t.errand}` : t.keep ? 'keepsake' : t.vial ? 'vial' : t.echoes ? (t.shard ? 'shardCache' : 'cache') : t.rounds ? (t.silver ? 'silverAmmo' : 'ammo') : t.oil !== undefined ? 'flask' : t.weapon ? `arm:${t.weapon}` : t.note ? 'note' : 'tome');
  return e;
}
