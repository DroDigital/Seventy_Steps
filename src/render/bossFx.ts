/**
 * Everything that makes a boss's attacks readable (render only, spec §3E): the ground telegraphs,
 * the beams and the attack particles, and the fog closed about an engaged ring (round 12), updated
 * together each frame. Read-only on the simulation.
 */

import type * as THREE from 'three';
import { FX } from '../data/fxReworked';
import type { Game } from '../systems/components';
import { createAttackFx } from './attackFx';
import { createAzathothFloor } from './azathothFloor';
import { createBeams, type Beams } from './beams';
import { createBlowAir } from './blowAir';
import { createBodyFx } from './bodyFx';
import { createBodyTrails } from './bodyTrails';
import { createBodyCues } from './bodyCues';
import { createBossArrivalFx } from './bossArrivalFx';
import { createBossFallFx } from './bossFallFx';
import { createBossPhaseFx } from './bossPhaseFx';
import { createCallFx } from './callFx';
import { createCastFx } from './castFx';
import { createClanCats } from './clanCats';
import { createBurntGround } from './burntGround';
import { createDecals } from './decals';
import { createFallenJavelins } from './fallenJavelins';
import { createFlaskFx } from './flaskFx';
import { createFogGates } from './fogGates';
import { createFoeFallFx } from './foeFallFx';
import { createFoeFx } from './foeFx';
import { createFxChips, type FxChips } from './fxChips';
import { createFxSheets } from './fxSheets';
import type { PointOf } from './gazes';
import type { GroundFx } from './groundFx';
import { createGroundLie } from './groundLie';
import { createMatterForms, type MatterForms } from './matterForms';
import { createMatterFx } from './matterFx';
import { createMeleeFx } from './meleeFx';
import { createBodyPoints, type BodyPoints, type Posed } from './models/bodyPoints';
import type { Particles } from './particles';
import { createShotFx, eyeOf } from './shotFx';
import { createStanceFx } from './stanceFx';
import { createStrikeArms } from './strikeArms';
import { createStrikePedestals } from './strikePedestals';
import { createCourtPlays } from './courtPlays';
import { createPoolFire, type PoolFire } from './poolFire';
import { createStrikeTentacles } from './strikeTentacles';
import { createRidgeView } from './ridgeView';
import { createRifts } from './rifts';
import { createSurgeView } from './surgeView';
import { createTelegraphs } from './telegraphs';
import type { Entity } from '../core/ecs';

export interface BossFx {
  update(alpha: number, time: number, camera: THREE.Camera): void;
  /** The beams, whose ribbons also draw a bolt of lightning (render/worldLife.ts). */
  beams: Beams;
  /** The pools that burn, where a death may leave one (render/bossDeathFx.ts). */
  pools: PoolFire;
  /** The points of a body drawn as its model, and what matter does: a death lets go of its own (render/bossDeathFx.ts). */
  points: BodyPoints;
  forms: MatterForms;
  chips: FxChips;
}

/** `head`, `eyes`, `mouth`: where a body drawn as its model has its head, its eyes and the point its beams leave by now (a light that falls on one, a look that leaves by the others: beams.ts); `posed`: that body, its bones as drawn (its blows are drawn from them: bodyFx.ts). */
export function createBossFx(scene: THREE.Scene, g: Game, particles: Particles, ground: GroundFx, head?: PointOf, eyes?: PointOf, mouth?: PointOf, posed: (id: Entity) => Posed | undefined = () => undefined): BossFx {
  const telegraphs = createTelegraphs(g, createDecals(scene, createGroundLie(g)), ground);
  const floor = createAzathothFloor(scene, g);
  const beams = createBeams(scene, g, head, eyes, mouth);
  const fx = createAttackFx(g, particles, ground, eyes);
  const air = createBlowAir(g, particles); // what comes in to a horror as a blow of its winds up: vapour, lights under the water (2026-12-22, Phase 16d)
  const burnt = createBurntGround(scene, (x, z) => g.world.ground(x, z)); // 2026-12-22: what a fire leaves of the ground it stood on
  const matter = createMatterFx(g, particles, ground, beams, burnt); // round 70: falling stars, lightning, flame and clouds
  const tentacles = createStrikeTentacles(scene, g); // the tentacles that rise from marked ground
  const arms = createStrikeArms(scene, g); // the webbed arms of Mother Hydra's children, breaking the water (2026-12-07)
  const clan = createClanCats(scene, g); // the cats of Ulthar that answer the old general's call (2026-12-24, Phase 21b)
  const javelins = createFallenJavelins(scene, g); // the javelins Pickman's ghouls throw out of the dark
  const stones = createStrikePedestals(scene, g); // the six-sided stones of the Ancient Ones, up through the floor (2026-12-24, Phase 20c)
  const court = __DEMO__ ? null : createCourtPlays(scene, g); // the dancers, the flutes and the drums of Azathoth's court (2026-12-24, Phase 20d)
  const rifts = createRifts(scene, g);
  const surge = createSurgeView(scene, g, particles); // the wall of water of a tidal surge
  const ridge = createRidgeView(scene, g, particles); // the ridge of earth a bhole sends out (2026-12-21, Phase 16b)
  const melee = createMeleeFx(g, particles, ground);
  const [points, trails, sheets, chips] = [createBodyPoints(posed), createBodyTrails(scene), createFxSheets(scene), createFxChips(scene)];
  const forms = createMatterForms(g, particles, sheets, chips); // 2026-12-25, the effects rework: every matter blows, casts and shots are made of
  const cues = createBodyCues(g, points, trails, forms); // what a horror's body does in an act of its own...
  const change = createBossPhaseFx(g, cues); // ...its change of phase...
  const arrival = createBossArrivalFx(g, cues); // ...its arrival...
  const fall = createBossFallFx(g, cues); // ...and its fall...
  const bodies = createBodyFx(g, particles, points, trails, forms); // ...the horrors' blows, from their own hands (in `melee`'s place)...
  const casts = createCastFx(g, particles, points, forms, eyes); // ...what they cast (in `fx`'s)...
  const calls = createCallFx(g, points, forms); // ...and what they call up (an ordinary caller's too)...
  const stances = FX.old ? null : createStanceFx(scene, g, points, chips, forms); // a guard or a stance broken, and the opening to strike in: any creature's
  const shots = createShotFx(g, trails, forms, points); // ...and every shot, a horror's and an ordinary creature's, as it leaves, flies and lands
  const foes = createFoeFx(g, particles, ground, { mouth, eyes, body: { points, trails, forms } }); // round 90: every creature that is not a horror draws its blow quietly, in a mark of its own
  const fallen = createFoeFallFx(g, points, forms); // ...and comes down dead
  const fog = createFogGates(g, particles);
  const flasks = createFlaskFx(scene, g, particles); // round 29: a flask of lamp oil, in flight and as it breaks
  const pools = createPoolFire(g, particles, burnt); // 2026-12-22: the pools that burn, a flask's and a horror's
  return {
    beams,
    pools,
    points,
    forms,
    chips,
    update(alpha, time, camera) {
      floor.update(time);
      telegraphs.update(alpha, time);
      beams.update(alpha, time, camera);
      fx.update(alpha);
      air.update();
      matter.update(alpha, time);
      tentacles.update(time);
      arms.update(time);
      clan.update(camera, alpha);
      javelins.update(alpha);
      stones.update(time);
      court?.update(time, camera.position);
      rifts.update(time, camera);
      surge.update(alpha);
      ridge.update(alpha, time);
      melee.update(alpha);
      change.update(time);
      arrival.update(time);
      fall.update(alpha, time);
      cues.update(time);
      bodies.update(alpha, time);
      casts.update(alpha, time);
      calls.update(time);
      stances?.update(alpha, time);
      shots.update(alpha, time, eyeOf(camera));
      foes.update(alpha, time);
      fallen.update(alpha, time);
      trails.update(time); // (once all that is thrown in this picture is)
      sheets.update(time);
      chips.update(time);
      fog.update(time);
      flasks.update(alpha, time);
      pools.update(time);
      burnt.update(time);
    },
  };
}
