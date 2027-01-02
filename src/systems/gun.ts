/**
 * The investigator's revolver (round 22): a cylinder of six and spare rounds carried. A shot spends a
 * round (revolver.ts); a reload, a move of its own, loads what the cylinder has room for from the spare
 * rounds on its `item` frame, and so does resting at an Elder Sign or rising again. An empty cylinder
 * pressed to fire reloads, when there is anything to load it with, and clicks when there is not. Rounds
 * are found in boxes and caches (insight.ts reads them like tomes) and bought (trade.ts). A shot is
 * whole up close and falls away with distance in damage and in aim, the small foes escaping most of
 * it far off; levels set into the gun at an Elder Sign, in star-stones, put that off. 2026-12-27 (asked: "silver ammunition for enhanced
 * damage against specific enemies"): the rounds are of lead or of silver, a cylinder of one kind at a time. A reload with the cylinder
 * full, or with no more of its kind to spare, changes it for the other. 2026-12-31: what is loaded counts toward what is carried, of lead as of silver. What silver weighs, and on what, is revolver.ts's. Pure: no Three.js.
 */

import { t } from '../core/i18n';
import { GUN } from '../data/tuning';
import { moveDef } from './actions';
import { silverBurns } from './bothRoads';
import type { Game, Pilot } from './components';
import { roundsCarry } from './keepsakes';

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const RAD = Math.PI / 180;

/** The metres a shot stays whole to, and where it has fallen to its floor, for a gun of `level`. */
const reachOf = (level: number): { near: number; far: number } => ({ near: GUN.reach.near + level * GUN.level.reach, far: GUN.reach.far + level * GUN.level.reach });

/** The share of its damage a shot keeps `d` metres from the muzzle. */
export function falloff(d: number, level = 0): number {
  const { near, far } = reachOf(level);
  return d <= near ? 1 : Math.max(GUN.reach.floor, (1 - clamp01((d - near) / (far - near))) ** GUN.reach.curve);
}

/** The half-angle, in radians, of the cone a bullet may stray in at `d` metres. */
export function scatterAt(d: number, level = 0): number {
  const deg = (GUN.scatter.base + GUN.scatter.perMetre * Math.max(0, d - reachOf(level).near)) * (1 - GUN.level.scatter * level);
  return deg * RAD;
}

/** The share a gun of `level` adds to a shot's damage: 1 at none. */
export const gunEdge = (level: number): number => 1 + GUN.level.damage * level;

/** What a shot of `base` damage does at `d` metres from a gun of `level`, before the investigator's Might and mind. */
export const shotDamage = (base: number, d: number, level: number): number => base * gunEdge(level) * falloff(d, level);

const notice = (g: Game, text: string, must?: boolean): void => g.events.emit('Notice', { text, mark: 'rounds', ...(must && { must }) });

type Rounds = Pick<Pilot, 'ammo' | 'rounds' | 'silver' | 'silvered'>;

/** The spare rounds of the kind that is in the cylinder, and those of the other kind. */
export const spare = (p: Rounds): number => (p.silvered ? p.silver : p.rounds);
const other = (p: Rounds): number => (p.silvered ? p.rounds : p.silver);

/** `n` rounds of the kind in the cylinder go to the pocket (less than nothing: out of it). */
function pocket(p: Rounds, n: number): void {
  if (p.silvered) p.silver += n;
  else p.rounds += n;
}

/** Loads the cylinder with what it has room for of its own kind; an empty one with none of its kind to spare takes the other. How many went in. */
export function loadRounds(g: Game): number {
  const p = g.player;
  if (p.ammo === 0 && spare(p) === 0 && other(p) > 0) p.silvered = !p.silvered;
  const n = Math.min(GUN.chamber - p.ammo, spare(p));
  p.ammo += n;
  pocket(p, -n);
  return n;
}

/** Whether a reload would change lead for silver, or silver for lead: the other kind is carried, and the cylinder is full or has none of its own to take. */
export const changes = (p: Rounds): boolean => other(p) > 0 && (p.ammo >= GUN.chamber || spare(p) === 0);

/** What is in the cylinder goes back in the pocket, and the other kind goes in. How many did. */
function changeRounds(g: Game): number {
  const p = g.player;
  pocket(p, p.ammo);
  p.ammo = 0;
  p.silvered = !p.silvered;
  return loadRounds(g);
}

/**
 * What a press of the revolver's button or the reload's comes to: a shot needs a round in the cylinder
 * (an empty one reloads instead, if there are rounds to load it with), a reload needs room and rounds, or the
 * other kind of round to change to. Null when nothing can be done: a full cylinder is left alone, and a trigger
 * pulled with nothing to fire or to load clicks and says so.
 */
export function gunAction(g: Game, action: 'shoot' | 'reload'): 'shoot' | 'reload' | null {
  const p = g.player;
  if (action === 'shoot' && p.ammo > 0) return 'shoot';
  if (changes(p)) return 'reload';
  if (action === 'reload' && p.ammo >= GUN.chamber) return null;
  if (spare(p) > 0) return 'reload';
  g.events.emit('DryFire', { entity: p.id });
  notice(g, t('n.noRounds'));
  return null;
}

type Pockets = Pick<Game, 'player' | 'overworld'>;

/** All the lead carried, in the pocket and in the cylinder. */
export const leadHeld = (p: Rounds): number => p.rounds + (p.silvered ? 0 : p.ammo);

/** All the silver carried, in the pocket and in the cylinder: it is counted together, or a box bought after each loading would make a horror's fight one of shooting. */
export const silverHeld = (p: Rounds): number => p.silver + (p.silvered ? p.ammo : 0);

/** The most rounds of a kind carried, those in the cylinder counted: a cylinder of lead and what the keepsakes make room for, or a cylinder of silver. */
export const roundsMost = (g: Pockets, silver = false): number => (silver ? GUN.silver.carry : GUN.chamber + roundsCarry(g));

/** How many more rounds of lead, or of silver, can be carried. */
export const roundsRoom = (g: Pockets, silver = false): number => Math.max(0, roundsMost(g, silver) - (silver ? silverHeld(g.player) : leadHeld(g.player)));

/** The most spare rounds of a kind the pocket can hold beside what is in the cylinder now. */
export const pocketHolds = (g: Pockets, silver = false): number => roundsMost(g, silver) - (g.player.silvered === silver ? g.player.ammo : 0);

/** Takes up as many of `n` rounds found or given as there is room for. How many were. */
export function giveRounds(g: Game, n: number, silver = false): number {
  const taken = Math.min(n, roundsRoom(g, silver));
  if (taken <= 0) return 0;
  g.player[silver ? 'silver' : 'rounds'] += taken;
  notice(g, t(silver ? 'n.silverFound' : 'n.roundsFound', { n: taken }), silver);
  return taken;
}

/** Star-stones the gun's next level costs; undefined once it is fully set. */
export const gunCost = (g: Pick<Game, 'player'>): number | undefined => GUN.level.cost[g.player.gun];

export const canUpgradeGun = (g: Pick<Game, 'player'>): boolean => {
  const cost = gunCost(g);
  return cost !== undefined && g.player.stones >= cost;
};

/** Sets star-stones into the revolver for one more level; false when it is at the most or they are short. */
export function upgradeGun(g: Game): boolean {
  if (!canUpgradeGun(g)) return false;
  g.player.stones -= gunCost(g)!;
  g.player.gun++;
  return true;
}

/** One step: a reload loads the cylinder on its `item` frame, or changes what is in it. */
export function gunSystem(g: Game): void {
  const a = g.ecs.c.actor.get(g.player.id)!;
  const def = moveDef(a);
  if (a.frozen || def?.use !== 'rounds' || a.frame !== def.item) return;
  const loaded = changes(g.player) ? changeRounds(g) : loadRounds(g);
  if (loaded > 0) g.events.emit('Reloaded', { entity: g.player.id, loaded });
  if (loaded > 0 && g.player.silvered) silverBurns(g);
}

/** Rising again after a fall loads the cylinder (resting does too: checkpoints.ts). */
export function registerGun(g: Game): void {
  g.events.on('Respawned', ({ entity }) => {
    if (entity === g.player.id) loadRounds(g);
  });
}
