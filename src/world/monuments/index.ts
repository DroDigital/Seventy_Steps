/** Every monument's blueprint, by its form (data/monuments.ts `MONUMENT_FORMS`): what a kit is given to raise it (world/monumentKit.ts). */

import type { MonumentForm } from '../../data/monuments';
import type { Kit } from '../monumentKit';
import { bellFrame, domedPalace, guardianStair, hermitage, polygonTemple, skyStair, twinBeacons } from './dream';
import { alienWorks, copperTemple, greatBridge, greatClock, hypostyle, needleTowers, terracedTower, titanArch, twistedSpire } from './farDeep';
import { arena, bridgeTowers, elderSpires, greatDome, pylonAvenue, sealedGate, starTower, temple, ziggurat } from './farElder';
import { darkChambers, greatKey, mirrorRing, spiralCourt, threeAges, vortexPit } from './outerFar';
import { crystalNave, effigy, gnomon, greatHarp, greatHorn, lattice, motherTree, ribVault, soundMirror } from './outerNear';
import { arcade, barrow, coveredBridge, depot, furnace, greatBarn, mill, minehead, shipwreck, windmill } from './wakingCountry';
import { abbey, campanile, gallowsHill, lighthouse, mausoleum, observatory, rotunda, theatre } from './wakingTown';

export const BLUEPRINTS: Readonly<Record<MonumentForm, (k: Kit) => void>> = {
  observatory, rotunda, campanile, theatre, gallows_hill: gallowsHill, mausoleum, abbey, covered_bridge: coveredBridge, great_barn: greatBarn, mill, lighthouse, shipwreck,
  depot, windmill, arcade, minehead, barrow, furnace,
  star_tower: starTower, bridge_towers: bridgeTowers, elder_spires: elderSpires, great_dome: greatDome, ziggurat, pylon_avenue: pylonAvenue, temple, arena, sealed_gate: sealedGate,
  copper_temple: copperTemple, hypostyle, twisted_spire: twistedSpire, great_bridge: greatBridge, terraced_tower: terracedTower, alien_works: alienWorks, great_clock: greatClock, titan_arch: titanArch, needle_towers: needleTowers,
  twin_beacons: twinBeacons, domed_palace: domedPalace, polygon_temple: polygonTemple, guardian_stair: guardianStair, sky_stair: skyStair, hermitage, bell_frame: bellFrame,
  rib_vault: ribVault, mother_tree: motherTree, effigy, crystal_nave: crystalNave, gnomon, lattice, sound_mirror: soundMirror, great_horn: greatHorn, great_harp: greatHarp,
  great_key: greatKey, three_ages: threeAges, mirror_ring: mirrorRing, vortex_pit: vortexPit, dark_chambers: darkChambers, spiral_court: spiralCourt,
};
