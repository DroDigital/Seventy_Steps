/** Every monument's blueprint, by its form (data/monuments.ts `MONUMENT_FORMS`): what a kit is given to raise it (world/monumentKit.ts). */

import type { MonumentForm } from '../../data/monuments';
import type { Kit } from '../monumentKit';
import { bellFrame, domedPalace, guardianStair, polygonTemple, skyStair, throne, twinBeacons } from './dream';
import { alienWorks, citadel, greatBridge, hypostyle, needleTowers, pedestalCourt, terracedTower, titanArch, twistedSpire } from './farDeep';
import { arena, bridgeTowers, elderSpires, greatDome, pylonAvenue, serpentShrine, starTower, temple, ziggurat } from './farElder';
import { blackPyramid, congeries, dancers, orrery, ringGate, spiralCourt } from './outerFar';
import { chimeHenge, crystalNave, effigy, gnomon, greatHorn, greatOrgan, lattice, motherTree, ribVault } from './outerNear';
import { arcade, barrow, coveredBridge, furnace, greatBarn, mill, minehead, shipwreck, windmill } from './wakingCountry';
import { abbey, campanile, chapel, gallowsHill, lighthouse, mausoleum, observatory, rotunda, theatre } from './wakingTown';

export const BLUEPRINTS: Readonly<Record<MonumentForm, (k: Kit) => void>> = {
  observatory, rotunda, campanile, theatre, gallows_hill: gallowsHill, mausoleum, abbey, covered_bridge: coveredBridge, great_barn: greatBarn, mill, lighthouse, shipwreck,
  chapel, windmill, arcade, minehead, barrow, furnace,
  star_tower: starTower, bridge_towers: bridgeTowers, elder_spires: elderSpires, great_dome: greatDome, ziggurat, pylon_avenue: pylonAvenue, temple, arena, serpent_shrine: serpentShrine,
  citadel, hypostyle, twisted_spire: twistedSpire, great_bridge: greatBridge, terraced_tower: terracedTower, alien_works: alienWorks, pedestal_court: pedestalCourt, titan_arch: titanArch, needle_towers: needleTowers,
  twin_beacons: twinBeacons, domed_palace: domedPalace, polygon_temple: polygonTemple, guardian_stair: guardianStair, sky_stair: skyStair, throne, bell_frame: bellFrame,
  rib_vault: ribVault, mother_tree: motherTree, effigy, crystal_nave: crystalNave, gnomon, lattice, great_organ: greatOrgan, great_horn: greatHorn, chime_henge: chimeHenge,
  orrery, ring_gate: ringGate, congeries, dancers, black_pyramid: blackPyramid, spiral_court: spiralCourt,
};
