/** Every secret's scene, by the secret's id (data/pois.ts): what a kit is given to set it (world/sceneKit.ts; docs/POI_SCENES.md). */

import type { SceneKit } from '../sceneKit';
import { blastedWell, brownJenkin, crowninshieldDoor, ghoulWarren, meadowHill } from './arkham';
import { blueTerrace, caveBeasts, countingHouse, cylinderVault, dreamingChamber, johansensLanding, lightlessTower, openDoor, pitchCliffs, ringOfFungi, sunkenNave, wingedRoost, wrongStreets, bayouRite, yigsAltar } from './deeps';
import { barzaisLedge, catsCircle, catsOfSaturn, cloudSeaEdge, dancingFloor, ghoulFeast, gulfEdge, hathegLedge, ibShore, kuranesHollow, lengEdge, marchersRoad, moonbeastQuay, ngranekFace, onyxStair, pipersRing, wampFen, zoogCouncil } from './dreamlands';
import { blackAltar, dancersRoad, firstFacet, fluteRest, globeChoir, muteChoir, ringOfHours, stilledCourt, theHall, theUnnoticed, thousandYoung, threshold, woodThatCounts, wormiusStone, zannsStair } from './outer';
import { bishopFarm, hopYard, roundStones, sentinelAltar, whateleysPlot, whippoorwills } from './dunwich';
import { dagonHall, devilReef, gilmanHouse, marshRefinery, zadoksSlip } from './innsmouth';
import { danforthsVista, pipingPeaks, sculpturedHall, shoggothTunnel, wreckedCamp } from './mountains';
import { basaltTrapdoor, crawlways, cylinderArchive, lowDoors, mummiesRest, polypPit } from './pnakotus';
import { coppsHillWarrens, curwenVault, festivalCrypt, highHouse, pawtuxetFarm, starryWisdom } from './providence';
import { burnedLaboratory, pottersField } from './university';
import { blackStone, brookOfBodies, lonelyFarm, martenseMansion, roundHillCache } from './vermont';

export const SCENES: Readonly<Record<string, (k: SceneKit) => void>> = {
  hub_potters_field: pottersField, hub_laboratory: burnedLaboratory,
  arkham_meadow_hill: meadowHill, arkham_blasted_well: blastedWell, arkham_ghoul_warren: ghoulWarren, arkham_brown_jenkin: brownJenkin, arkham_doorstep: crowninshieldDoor,
  dunwich_sentinel_altar: sentinelAltar, dunwich_hop_yard: hopYard, dunwich_farmhouse: bishopFarm, dunwich_old_plot: whateleysPlot, dunwich_whippoorwills: whippoorwills, dunwich_round_stones: roundStones,
  innsmouth_devil_reef: devilReef, innsmouth_gilman: gilmanHouse, innsmouth_dagon_hall: dagonHall, innsmouth_refinery: marshRefinery, innsmouth_slip: zadoksSlip,
  providence_catacombs: curwenVault, providence_chapel: starryWisdom, providence_high_house: highHouse, providence_pawtuxet: pawtuxetFarm, providence_warren: coppsHillWarrens, providence_festival: festivalCrypt,
  vermont_cache: roundHillCache, vermont_martense: martenseMansion, vermont_brook: brookOfBodies, vermont_black_stone: blackStone, vermont_farm: lonelyFarm,
  mountains_wrecked_camp: wreckedCamp, mountains_piping_peaks: pipingPeaks, mountains_sculptured_hall: sculpturedHall, mountains_shoggoth_tunnel: shoggothTunnel, mountains_danforth: danforthsVista,
  pnakotus_archive: cylinderArchive, pnakotus_trapdoor: basaltTrapdoor, pnakotus_low_doors: lowDoors, pnakotus_maze: crawlways, pnakotus_mummies: mummiesRest, pnakotus_polyp_pit: polypPit,
  knyan_blue_terrace: blueTerrace, knyan_counting_house: countingHouse, knyan_yig_altar: yigsAltar, knyan_cave_beasts: caveBeasts,
  rlyeh_wrong_streets: wrongStreets, rlyeh_open_door: openDoor, rlyeh_landing: johansensLanding, rlyeh_bayou_rite: bayouRite, rlyeh_sunken_nave: sunkenNave, rlyeh_dreaming: dreamingChamber,
  yuggoth_pitch_cliffs: pitchCliffs, yuggoth_cylinder_vault: cylinderVault, yuggoth_roost: wingedRoost, yuggoth_fungus_ring: ringOfFungi, yuggoth_tower: lightlessTower,
  beyond_pipers_ring: pipersRing, beyond_marchers: marchersRoad, beyond_cats_stair: catsOfSaturn, beyond_gulf_edge: gulfEdge,
  dream_zoog_council: zoogCouncil, dream_hatheg_ledge: hathegLedge, dream_cats_circle: catsCircle, dream_ghoul_feast: ghoulFeast, dream_ngranek_face: ngranekFace, dream_ib_shore: ibShore,
  dream_onyx_stair: onyxStair, dream_leng_edge: lengEdge, dream_moonbeast_quay: moonbeastQuay, dream_wamp_fen: wampFen, dream_sleepers_hollow: kuranesHollow,
  cloud_barzai_ledge: barzaisLedge, cloud_dancing_floor: dancingFloor, cloud_sea_edge: cloudSeaEdge,
  wood_thousand_young: thousandYoung, wood_black_altar: blackAltar, wood_that_counts: woodThatCounts,
  lattice_first_facet: firstFacet, lattice_ring_of_hours: ringOfHours, lattice_stilled_court: stilledCourt,
  flute_rest: fluteRest, flute_zann_stair: zannsStair, flute_mute_choir: muteChoir,
  spheres_wormius_stone: wormiusStone, spheres_globe_choir: globeChoir, spheres_threshold: threshold,
  court_dancers_road: dancersRoad, court_the_hall: theHall, court_the_unnoticed: theUnnoticed,
};
