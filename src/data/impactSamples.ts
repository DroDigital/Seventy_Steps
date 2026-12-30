/**
 * The recordings of hits and blows (2026-12-28; docs/IMPACT.md §6, docs/SOUND.md): what strikes, what it lands on, a guard, a swing, a
 * fall, a breakage, the blows the investigator takes and the revolver. A set is placed by how loud it is to be, not by hand: `at` gives it
 * the gain that brings its takes' mean to that many dBFS (data/sampleLevels.ts), and no more than full scale; what plays it says how much of
 * that a given blow is worth (data/blowSounds.ts, struckSounds.ts, fallSounds.ts, gunSounds.ts). Cut by tools/impact_sounds.py, made by
 * tools/swing_sounds.py and tools/revolver_sounds.py. Data only.
 */

import { SAMPLE_LEVELS } from './sampleLevels';

interface Placed {
  files: readonly string[];
  gain: number;
  pitch: readonly [number, number];
}

const NEAR: readonly [number, number] = [0.94, 1.07]; // how far a take's rate strays from one play to the next
const WIDE: readonly [number, number] = [0.88, 1.12]; // a set of few takes, or one often heard

/** `n` takes of `name`, their mean level at `db` dBFS. */
export function at(name: string, n: number, db: number, pitch: readonly [number, number] = NEAR): Placed {
  const files = Array.from({ length: n }, (_, k) => `${name}${k + 1}`);
  const mean = files.reduce((sum, f) => sum + (SAMPLE_LEVELS[`sfx/${f}`]?.rms ?? -20), 0) / n;
  return { files, gain: Math.min(1, Math.round(10 ** ((db - mean) / 20) * 1000) / 1000), pitch };
}

// The axe, the cutlass and the rapier are the full game's (`__DEMO__` below): the demo has them not, and its build ships none of their sounds (tools/demo/assets.ts).

const hitCane = at('hit_cane', 8, -17, WIDE);
const hitRazor = at('hit_razor', 7, -18);
const swingCane = at('swing_cane', 5, -24);
const swingRazor = at('swing_razor', 5, -26.5);

export const IMPACT_SETS = {
  // what strikes: its own crack
  hitCane,
  hitAxe: __DEMO__ ? hitCane : at('hit_axe', 6, -16),
  hitRazor,
  hitCutlass: __DEMO__ ? hitRazor : at('hit_cutlass', 6, -17),
  hitRapier: __DEMO__ ? hitRazor : at('hit_rapier', 7, -17),
  hitBullet: at('hit_bullet', 7, -16),
  // what it lands on, crushed or opened
  fleshCrush: at('flesh_crush', 6, -17),
  hideCut: at('hide_cut', 5, -18),
  hideCrush: at('hide_crush', 5, -16.5),
  wetCut: at('wet_cut', 5, -19),
  wetCrush: at('wet_crush', 5, -18.6),
  boneCut: at('bone_cut', 5, -18),
  boneCrush: at('bone_crush', 5, -18),
  chitinCut: at('chitin_cut', 7, -18.5),
  chitinCrush: at('chitin_crush', 5, -18),
  dryCut: at('dry_cut', 4, -19),
  dryCrush: at('dry_crush', 4, -19),
  slimeCut: at('slime_cut', 4, -19, WIDE),
  slimeCrush: at('slime_crush', 7, -18),
  // the last blow
  killFlesh: at('kill_flesh', 5, -18),
  killBone: at('kill_bone', 4, -24),
  killChitin: at('kill_chitin', 4, -23),
  killDry: at('kill_dry', 4, -22),
  killSlime: at('kill_slime', 4, -19),
  // a limb taken off (docs/IMPACT.md §7): with a bone in it, without one, a shell's, a husk's
  severFlesh: at('sever_flesh', 6, -18),
  severSoft: at('sever_soft', 4, -19.5),
  severShell: at('sever_shell', 4, -20),
  severDry: at('sever_dry', 4, -21),
  // the weight of it: what is left of a blow far off
  blowBody: at('blow_body', 5, -17, WIDE),
  // a guard, a parry, a guard broken; a wall struck
  guardWood: at('guard_wood', 6, -18),
  guardSteel: at('guard_steel', 6, -20),
  parryWood: at('parry_wood', 6, -20),
  parrySteel: at('parry_steel', 5, -20),
  guardBreak: at('guard_break', 4, -17),
  wallWood: at('wall_wood', 6, -21),
  wallSteel: at('wall_steel', 5, -23),
  wallTimber: at('wall_timber', 5, -20),
  // what goes through the air
  swingCane,
  swingAxe: __DEMO__ ? swingCane : at('swing_axe', 4, -22),
  swingRazor,
  swingCutlass: __DEMO__ ? swingRazor : at('swing_cutlass', 4, -24.5),
  swingRapier: __DEMO__ ? swingRazor : at('swing_rapier', 5, -25.5),
  // the revolver: the crack, the push, the place it rings in
  gunCrack: at('gun_crack', 5, -17, [0.97, 1.03]),
  gunBody: at('gun_body', 5, -13.5, [0.96, 1.04]),
  gunOpen: at('gun_open', 3, -21, [0.95, 1.05]),
  gunWood: at('gun_wood', 3, -20, [0.95, 1.05]),
  gunStreet: at('gun_street', 3, -19, [0.95, 1.05]),
  gunRoom: at('gun_room', 3, -18, [0.95, 1.05]),
  gunCellar: at('gun_cellar', 3, -18, [0.95, 1.05]),
  gunCave: at('gun_cave', 3, -19, [0.95, 1.05]),
  silverSear: at('silver_sear', 3, -22), // a silver round in what silver hurts
  // ...and its small iron
  gunCock: at('gun_cock', 3, -30, WIDE),
  gunDry: at('gun_dry', 5, -27),
  gunRound: at('gun_round', 6, -30, WIDE),
  gunOut: at('gun_out', 3, -28, WIDE),
  gunShut: at('gun_shut', 4, -26),
  gunEject: at('gun_eject', 3, -29, WIDE),
  brassStone: at('brass_stone', 6, -34, WIDE),
  brassWood: at('brass_wood', 4, -35, WIDE),
  brassEarth: at('brass_earth', 3, -38, WIDE),
  // what a bullet finds
  shotWood: at('shot_wood', 4, -20),
  shotStone: at('shot_stone', 5, -21),
  shotEarth: at('shot_earth', 4, -22),
  shotWater: at('shot_water', 4, -23),
  ricochet: at('ricochet', 4, -30, WIDE),
  // the blows he takes, heard from inside
  himCloth: at('him_cloth', 3, -25, WIDE),
  himRibs: at('him_ribs', 3, -18, WIDE),
  himBelly: at('him_belly', 2, -18, WIDE),
  himHead: at('him_head', 3, -18, WIDE),
  himCut: at('him_cut', 4, -23, WIDE),
  breathOut: at('breath_out', 4, -26, WIDE),
  breathIn: at('breath_in', 4, -25, NEAR),
  breathTeeth: at('breath_teeth', 2, -29, WIDE),
  // what falls
  fallBody: at('fall_body', 4, -17),
  fallLimb: at('fall_limb', 3, -21, WIDE),
  fallGobbet: at('fall_gobbet', 3, -25, WIDE),
  fallBone: at('fall_bone', 3, -26, WIDE),
  fallShell: at('fall_shell', 3, -24, WIDE),
  fallPlank: at('fall_plank', 3, -24, WIDE),
  fallShard: at('fall_shard', 3, -27, WIDE),
  fallGlass: at('fall_glass', 3, -28, WIDE),
  fallIron: at('fall_iron', 4, -25, WIDE),
  splashBig: at('splash_big', 4, -22),
  splashSmall: at('splash_small', 3, -27, WIDE),
  // what breaks
  crackWood: at('crack_wood', 5, -19),
  crackPot: at('crack_pot', 3, -24, WIDE),
  crackGlass: at('crack_glass', 3, -24, WIDE),
  crackWicker: at('crack_wicker', 5, -23),
  breakWood: at('break_wood', 4, -17),
  breakPot: at('break_pot', 4, -20),
  breakGlass: at('break_glass', 4, -23),
  breakWicker: at('break_wicker', 4, -22),
  spillLoot: at('spill_loot', 4, -28),
} satisfies Record<string, Placed>;
