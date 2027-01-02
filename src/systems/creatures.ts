/**
 * Registry entries as combatants: body size from the sprite's silhouette (or the assembly's
 * scale), moves compiled from the attack library, a brain from the archetype, and the creature's
 * hold on the mind (Dread). Spawned creatures carry their VariantSwap and HiddenLayer data, and
 * `morph` rebuilds a living one as another variant. Pure: no Three.js.
 */

import type { Entity } from '../core/ecs';
import { ATTACKS, compileAttack, pacedAttack } from '../data/attacks';
import { quickWeight, strikesDirect } from '../data/bossPace';
import { bandOf, blowWeight, type PunishBand } from '../data/bossPunish';
import { EVADE } from './bossArena';
import type { Place } from '../data/arena';
import { assetAt } from '../data/modelAssets';
import { REACTIONS, type MoveDef } from '../data/moves';
import { REVIEWED_BODY } from '../data/reviewedLook';
import { REEL, turnShare } from '../data/heft';
import { capFor, landScale } from '../data/regionPress';
import { BOSS } from '../data/tuning';
import { realmAt } from '../world/worldMap';
import type { CombatantDef } from '../data/placeholders';
import { getEntity, variantOf, type Variant } from '../data/registry';
import type { AssemblyRecipe, AttackId, EntityDef } from '../data/schema';
import { BODY, bodyOf } from '../data/bodies';
import { paidFor } from './bounty';
import type { Dread, Game } from './components';
import { phaseBrain } from './fightPhase';
import { newFight } from './fightTypes';
import { addLayer } from './hiddenLayer';
import { atOrBelow } from './sanity';
import { setDown } from './placed';
import { spawnCombatant } from './spawn';
import { foeBounty, foeHealth } from './cycles';
import { bossRung, homeProfile } from './ngPlus';

export const MODEL_PREFIX = 'creature:';

/** `creature:<id>` or `creature:<id>#<variant>`: what creatureViews draws. */
export const creatureModel = (id: string, variant?: Variant): string => `${MODEL_PREFIX}${id}${variant ? `#${variant}` : ''}`;

export { bodyOf }; // (its body's height and radius: data/bodies.ts, where the world's spawn places read it too)

/** The height its blows are scaled by: its silhouette's, whatever capsule its art was fitted to (a `body` moves what is struck, not how far a blow reaches). */
export function reachOf(def: EntityDef): number {
  return def.sprite ? def.sprite.scale * BODY[def.sprite.silhouette][0] : bodyOf(def).height;
}

/** Every attack the entity may use: its own list plus its boss script's. */
export function attacksOf(def: EntityDef): AttackId[] {
  const ids = new Set<AttackId>(def.behavior.attacks);
  for (const ph of def.bossScript?.phases ?? []) for (const a of ph.attacks) ids.add(a.id);
  for (const id of [...ids]) for (let f = ATTACKS[id].follow; f && !ids.has(f); f = ATTACKS[f].follow) ids.add(f); // and the chains they run into
  return [...ids];
}

/** A lathed colossus's recipe with the breadth its picture paints (a body of spheres or a mound keeps its own). */
const painted = (recipe: AssemblyRecipe, id: string): AssemblyRecipe =>
  recipe.body === 'lathe' && REVIEWED_BODY[id] ? { ...recipe, painted: REVIEWED_BODY[id] } : recipe;

/** A horror's blow that is still quick when paced weighs less (data/bossPace.ts, 2026-11-27); its heaviest is held where it is met. */
function quicker(id: AttackId, reach: number, band: PunishBand, top: number): number {
  const a = pacedAttack(id, reach, band);
  return a.power >= top || !strikesDirect(a) ? 1 : quickWeight(a.windup);
}

export function toCombatant(def: EntityDef, variant?: Variant): CombatantDef {
  const { height, radius } = bodyOf(def);
  const reach = reachOf(def);
  const reel = REEL[variant ? `${def.id}#${variant}` : def.id];
  const moves: Record<string, MoveDef> = { ...REACTIONS, death: { frames: reel?.death ?? 80, hold: true }, ...(reel?.stagger && { stagger: { frames: reel.stagger } }) }; // (a great body reels and comes down by its weight: data/heft.ts)
  const band = def.bossScript && bandOf(def.id); // a horror is held longer after a blow, the earlier it is met, and its lighter blows strike the harder for it (round 83)
  const ids = attacksOf(def);
  const top = Math.max(...ids.map((id) => ATTACKS[id].power));
  for (const id of ids) {
    const weight = band ? blowWeight(band, ATTACKS[id].power, top) * quicker(id, reach, band, top) : 1; // and its lighter blows strike the harder for it, the heaviest as they were
    moves[id] = compileAttack(id, weight === 1 ? def.stats : { ...def.stats, damage: def.stats.damage * weight }, reach, band || undefined);
  }
  const own = phaseBrain(def, 0, reach); // a boss starts in its script's first phase (bossFight.ts moves it on)
  const brain = { ...own, params: { ...own.params, turnRate: own.params.turnRate * turnShare(reach) } }; // (a great body comes round slowly: data/heft.ts)
  if (brain.params.evade > 0) moves.evade = EVADE;
  if (def.bossScript) moves.parried = { frames: BOSS.opening }; // a horror gathers itself sooner than a common foe (round 60)
  for (const p of def.bossScript?.phases ?? []) { // (2026-12-19) what a phase that changes its body begins with: a move of the body's own, no blow's
    const o = p.opening;
    if (o) moves[o.move] = { frames: o.frames, iframes: [0, o.untouched], ...(o.advance && { motion: { window: o.advance.window, distance: o.advance.distance, dir: 'facing' as const } }) };
  }
  return {
    name: def.name,
    model: creatureModel(def.id, variant),
    hp: def.stats.hp,
    poise: def.stats.poise,
    speed: def.stats.speed,
    radius,
    height,
    ...(reach !== height && { reach }),
    aimHeight: Math.min(6, reach * 0.6), // by the blows' height, not the capsule's: a body fitted to the picture does not move where shots and lock-on aim
    ...(def.assembly && { assembly: painted(def.assembly, def.id) }),
    ...(def.model && { hurt: assetAt(def) }), // struck where its model's parts are, whichever picture is drawn (hurtParts.ts); its variant's own body where it names one (data/modelAssets.ts)
    ...(def.squeeze && { squeeze: def.squeeze }),
    bounty: paidFor(def),
    brain,
    moves,
  };
}

/** The roster id and variant a creature is drawn and fought as (its model names them). */
export function creatureOf(g: Game, e: Entity): { id: string; variant?: Variant } | undefined {
  const model = g.ecs.c.model.get(e);
  if (!model?.startsWith(MODEL_PREFIX)) return undefined;
  const [id, variant] = model.slice(MODEL_PREFIX.length).split('#') as [string, Variant | undefined];
  return { id, variant };
}

export function defOf(g: Game, e: Entity): EntityDef | undefined {
  const k = creatureOf(g, e);
  return k && resolveCreature(k.id, k.variant);
}

/** Resolves a roster id (and optional variant) to the definition that should appear. */
export function resolveCreature(id: string, variant?: Variant): EntityDef | undefined {
  const def = getEntity(id);
  return def && variant ? variantOf(def, variant) : def;
}

/** The land's press on this body: 1 for a boss, and for anything stood off the land or in no harder place than its home. */
const landOf = (def: EntityDef, at: { x: number; z: number }): number =>
  def.bossScript ? 1 : landScale(def.regions, realmAt(at.x, at.z)?.id, def.tier, capFor(def.id, def.tier));

export const dreadOf = (def: EntityDef, land = 1): Dread => ({
  id: def.id,
  tier: def.tier,
  aura: def.stats.sanityAura,
  blow: def.stats.sanityDamage,
  insight: def.insightOnSight,
  glow: (def.sprite?.glow ?? def.assembly?.glow) !== undefined,
  land,
});

/**
 * Spawns a roster creature; allies join the player's side. Undefined for an unknown id or variant.
 * Without a requested variant, one with an eldritch variant swaps with the sanity band (and starts
 * swapped if the mind is already Fractured or lower); a `hidden` entry goes on its hidden layer; one
 * with a boss script holds a fight over the arena around where it stands (bossFight.ts).
 */
export function spawnCreature(g: Game, id: string, at: Place, variant?: Variant, owner?: Entity, placedRegion?: string): Entity | undefined {
  const swaps = variant === undefined && getEntity(id)?.eldritchVariant !== undefined;
  const v = swaps && !getEntity(id)?.variantByPhase && atOrBelow(g.mind, 'fractured') ? 'eldritch' : variant; // (one whose variant is its fight's later body begins as its first)
  const def = resolveCreature(id, v);
  if (!def) return undefined;
  const cd = toCombatant(def, v);
  const foe = def.tier !== 'ally';
  const inherited = owner === undefined ? undefined : g.ecs.c.journey.get(owner);
  const home = { profile: inherited?.profile ?? homeProfile(at, id, !!g.overworld, placedRegion), encounter: inherited?.encounter ?? (owner === undefined && def.bossScript ? id : undefined), servant: owner !== undefined, creature: id };
  const land = inherited?.encounter ? 1 : landOf(def, at);
  if (foe && def.bossScript && owner === undefined) cd.hp = Math.round(cd.hp * bossRung(id, g.player.cycle, home.profile).health);
  else if (foe && !def.bossScript) cd.hp = Math.round(cd.hp * foeHealth(g, home) * land);
  if (foe && g.player.cycle > 0) cd.bounty = Math.round(cd.bounty * foeBounty(g));
  const e = spawnCombatant(g, cd, at, foe ? 'enemy' : 'player');
  const br = g.ecs.c.brain.get(e);
  if (br && def.fliesIn && !def.fliesIn.includes(realmAt(at.x, at.z)?.id ?? '')) br.hover = 0; // (2026-12-04) out of the air it flies in, it goes on the ground
  if (def.model?.posted) g.ecs.c.body.get(e)!.post = at.yaw; // (2026-12-14) held at its post: drawn and struck at the yaw it was set down at (hurtParts.ts, render/models/modelTrack.ts)
  if (foe && def.bossScript) g.ecs.c.body.get(e)!.solid = true; // (2026-12-31: a horror's every part, a summoned one's and its likeness's too)
  setDown(g.ecs.c.body.get(e)!, def, at.yaw); // (2026-12-28) and one that cannot walk stays where it was set
  if (foe) g.ecs.c.journey.set(e, home);
  g.ecs.c.dread.set(e, dreadOf(def, land));
  if (swaps) g.ecs.c.swap.set(e, { id, eldritch: v === 'eldritch' });
  if (def.hidden) addLayer(g, e, def.hidden);
  if (def.bossScript && owner === undefined) g.ecs.c.fight.set(e, newFight(id, def.bossScript, { x: at.x, z: at.z, radius: BOSS.arena }));
  if (def.bossScript?.unseen && owner === undefined) g.ecs.c.unseen.set(e, { revealed: 0 });
  return e;
}

/**
 * (2026-12-19) A body whose forms differ in being held at a post (the Whisperer: the man in his chair, the Mi-Go that leaves it): one
 * that takes the posted form goes back to where it was set down, at that yaw; one that leaves it faces as the post did and is free.
 */
function repost(g: Game, e: Entity, posted: boolean): void {
  const c = g.ecs.c;
  const body = c.body.get(e)!;
  if (posted === (body.post !== undefined)) return;
  const tr = c.transform.get(e)!;
  const home = c.home.get(e);
  if (!posted) {
    tr.yaw = body.post!;
    body.post = undefined;
    return;
  }
  if (home) Object.assign(tr.pos, { x: home.x, z: home.z });
  if (home) Object.assign(tr.prev, { x: home.x, z: home.z });
  body.post = home?.yaw ?? tr.yaw;
}

/** Rebuilds a living creature as its roster entry in `variant` (undefined: the base form): look, name, body, moves, brain, dread. Health and poise keep their fractions. */
export function morph(g: Game, e: Entity, id: string, variant: Variant | undefined): void {
  const def = resolveCreature(id, variant);
  if (!def) return;
  const cd = toCombatant(def, variant);
  const c = g.ecs.c;
  const home = c.journey.get(e);
  if (home) c.journey.set(e, { ...home, creature: id });
  c.model.set(e, cd.model);
  const bounty = c.phantom.has(e) || c.minion.has(e) || home?.servant || c.combatant.get(e)?.showcase ? 0 : Math.round(cd.bounty * (def.tier === 'ally' ? 1 : foeBounty(g)));
  Object.assign(c.combatant.get(e)!, { name: cd.name, bounty });
  Object.assign(c.body.get(e)!, { radius: cd.radius, height: cd.height, reach: cd.reach, aimHeight: cd.aimHeight, assembly: cd.assembly, hurt: def.model && assetAt(def, c.fight.get(e)?.phase), squeeze: def.squeeze }); // (in the phase its fight is in: a phase may name a body of its own)
  repost(g, e, !!def.model?.posted);
  setDown(c.body.get(e)!, def, c.body.get(e)!.post ?? c.transform.get(e)!.yaw); // (one that leaves its chair is free again)
  const h = c.health.get(e)!;
  const land = c.dread.get(e)?.land ?? landOf(def, c.transform.get(e)!.pos);
  const hp = def.tier === 'ally' ? cd.hp
    : c.fight.has(e) ? Math.round(cd.hp * bossRung(home?.encounter ?? id, g.player.cycle, home?.profile).health)
      : def.bossScript ? cd.hp : Math.round(cd.hp * foeHealth(g, home) * land);
  [h.hp, h.max] = [(h.hp / h.max) * hp, hp];
  const po = c.poise.get(e)!;
  [po.value, po.max] = [(po.value / po.max) * cd.poise, cd.poise];
  c.actor.get(e)!.moves = cd.moves; // a move the new form lacks simply ends
  const br = c.brain.get(e);
  const fight = c.fight.get(e);
  if (fight && def.bossScript) fight.script = def.bossScript; // bossFight.ts rebuilds its brain for the phase it is in
  if (br && cd.brain) [br.def, br.speed] = [cd.brain, cd.speed];
  const m = c.mover.get(e);
  if (m && cd.brain) m.turnRate = cd.brain.params.turnRate;
  if (c.dread.has(e)) c.dread.set(e, dreadOf(def, land));
}
