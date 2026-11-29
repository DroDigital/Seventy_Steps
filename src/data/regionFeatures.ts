/**
 * How each region is laid out between its sites (world/regionPlan.ts): the road network's ground
 * and width, its towns (houses along their streets, in the region's building style; 2026-11-28: each
 * by its own plan of named streets and buildings, data/townPlans*.ts), and how many groves, walled
 * graveyards, stone circles, ruins, rock outcrops and foes' camps it holds, the realms beyond their
 * own landmarks (round 12), and what fills the land between (round 32): copses, wayside stones and
 * farmsteads, not named places. Towns are in metres from the region's south-west corner, like
 * sites.ts. 2026-11-28 ("increase the density of all regions across every category"): every count
 * but the foes' camps is raised by half or more, and the hamlets the tales pass through are stood.
 */

import type { PropKind } from './regions';
import type { At } from './sites';
import { TOWN_PLANS } from './townPlans';
import { DREAM_PLANS } from './townPlansDream';
import type { HouseStyle, TownPlan } from './townTypes';

export type { HouseStyle } from './townTypes';
export type RoadTexture = 'cobble' | 'mud' | 'sand' | 'slab' | 'snow';

export interface Town {
  at: At;
  radius: number;
  style: HouseStyle;
  decay?: number; // 0..1: the share of houses fallen into ruin (Innsmouth)
  plan?: TownPlan; // its streets and named buildings (else streets radiate from its centre at random, as round 12 laid them)
  haven?: boolean; // no foe is posted in it (Ulthar, which the cats keep)
}

export interface RegionLayout {
  road: RoadTexture;
  width: number; // metres
  towns: readonly Town[];
  groves: number;
  graveyards: number;
  circles: number;
  ruins: number;
  outcrops: number;
  camps: number;
  walls: boolean; // New England field walls along the roads
  pines?: boolean; // groves of dark conifers rather than dead hardwood
  landmarks: number; // the realm's own landmarks (round 12)...
  landmark?: PropKind; // ...of this kind
  copses: number; // round 32: close stands of trees between the groves...
  waymarks: number; // ...a stone, cross or lamp by the way...
  farms: number; // ...and farmsteads (built in `farm`'s style)
  farm?: HouseStyle;
}

const layout = (road: RoadTexture, width: number, towns: readonly Town[], n: Partial<RegionLayout> = {}): RegionLayout => ({
  road, width, towns, groves: 0, graveyards: 0, circles: 0, ruins: 0, outcrops: 0, camps: 0, walls: false, landmarks: 0, copses: 0, waymarks: 0, farms: 0, ...n,
});
/** A town's plan, by its realm and key. */
const plan = (region: string, key: string): TownPlan | undefined => (TOWN_PLANS[region] ?? DREAM_PLANS[region])?.[key];
const town = (x: number, z: number, radius: number, style: HouseStyle, plan?: TownPlan, decay?: number): Town => ({ at: [x, z], radius, style, ...(decay && { decay }), ...(plan && { plan }) });

export const REGION_LAYOUTS: Readonly<Record<string, RegionLayout>> = {
  hub: layout('cobble', 5, [town(256, 210, 160, 'brick', plan('hub', 'miskatonic'))], { groves: 6, graveyards: 2, ruins: 3, outcrops: 3, camps: 3, copses: 26, waymarks: 14, farms: 2 }),
  arkham: layout('cobble', 5, [town(440, 256, 150, 'clapboard', plan('arkham', 'arkham')), town(272, 208, 50, 'clapboard', plan('arkham', 'clarks_corners')), town(220, 452, 50, 'brick', plan('arkham', 'bolton'))],
    { groves: 5, graveyards: 3, ruins: 7, outcrops: 5, camps: 4, walls: true, copses: 24, waymarks: 14, farms: 7 }),
  dunwich: layout('mud', 3.5, [town(430, 70, 82, 'clapboard', plan('dunwich', 'dunwich'), 0.45), town(200, 340, 50, 'hovel', plan('dunwich', 'deans_corners'), 0.3)],
    { groves: 7, graveyards: 2, circles: 5, ruins: 7, outcrops: 6, camps: 4, walls: true, copses: 24, waymarks: 12, farms: 9, farm: 'hovel' }),
  innsmouth: layout('cobble', 5, [town(96, 96, 132, 'clapboard', plan('innsmouth', 'innsmouth'), 0.35), town(466, 320, 54, 'clapboard', plan('innsmouth', 'harbour'), 0.55)],
    { groves: 2, graveyards: 2, ruins: 9, outcrops: 5, camps: 4, copses: 12, waymarks: 10, farms: 2 }),
  providence: layout('cobble', 5, [town(70, 250, 118, 'brick', plan('providence', 'providence')), town(440, 130, 92, 'clapboard', plan('providence', 'kingsport')), town(330, 456, 50, 'clapboard', plan('providence', 'pawtuxet'))],
    { groves: 5, graveyards: 3, ruins: 5, outcrops: 4, camps: 4, walls: true, copses: 20, waymarks: 14, farms: 6 }),
  vermont: layout('mud', 3.5, [town(256, 70, 80, 'clapboard', plan('vermont', 'townshend')), town(110, 170, 50, 'clapboard', plan('vermont', 'newfane')), town(446, 330, 50, 'clapboard', plan('vermont', 'brattleboro'))],
    { groves: 11, graveyards: 1, ruins: 4, outcrops: 8, camps: 4, walls: true, pines: true, copses: 34, waymarks: 10, farms: 7, farm: 'hovel' }),
  mountains: layout('snow', 4, [], { ruins: 8, circles: 2, outcrops: 11, camps: 3, landmarks: 7, landmark: 'cone', waymarks: 10 }),
  pnakotus: layout('slab', 4, [], { ruins: 11, circles: 3, outcrops: 6, camps: 4, landmarks: 8, landmark: 'block', waymarks: 10 }),
  kn_yan: layout('slab', 4.5, [], { ruins: 10, circles: 4, outcrops: 7, camps: 4, landmarks: 7, landmark: 'pyramid', waymarks: 10 }), // no New England town under the earth (round 12)
  dreamlands: layout('cobble', 4.5, [town(740, 700, 96, 'stone', plan('dreamlands', 'ilarnek')), { ...town(400, 240, 92, 'stone', plan('dreamlands', 'ulthar')), haven: true }, town(500, 170, 50, 'stone', plan('dreamlands', 'nir')), town(720, 150, 50, 'stone', plan('dreamlands', 'hatheg')), town(580, 70, 84, 'stone', plan('dreamlands', 'dylath_leen'))],
    { groves: 18, graveyards: 2, circles: 4, ruins: 12, outcrops: 8, camps: 6, pines: true, copses: 64, waymarks: 24, farms: 10, farm: 'stone' }),
  rlyeh: layout('slab', 5, [], { ruins: 12, circles: 4, outcrops: 7, camps: 3, landmarks: 8, landmark: 'spire', waymarks: 10 }),
  yuggoth: layout('slab', 5, [], { ruins: 9, circles: 4, outcrops: 6, camps: 4, landmarks: 9, landmark: 'tower', waymarks: 10 }),
  beyond: layout('slab', 4, [], { circles: 7, ruins: 6, outcrops: 4, camps: 2, landmarks: 9, landmark: 'globe', waymarks: 8 }),
  // The Outer Dark (round 73): each of its own matter, and thin beside the earth's realms still
  cloud_summit: layout('snow', 3.5, [], { circles: 3, ruins: 5, outcrops: 6, camps: 2, landmarks: 5, landmark: 'cone', waymarks: 6 }),
  black_wood: layout('mud', 3, [], { groves: 11, graveyards: 2, circles: 3, ruins: 4, outcrops: 3, camps: 3, pines: true, copses: 44, waymarks: 5 }),
  pale_lattice: layout('slab', 4, [], { circles: 5, ruins: 6, outcrops: 5, camps: 2, landmarks: 8, landmark: 'pyramid', waymarks: 6 }),
  piping_dark: layout('slab', 3.5, [], { circles: 5, ruins: 5, outcrops: 5, camps: 3, landmarks: 6, landmark: 'tower', waymarks: 5 }),
  spheres: layout('slab', 4, [], { circles: 6, ruins: 5, outcrops: 3, camps: 2, landmarks: 8, landmark: 'globe', waymarks: 6 }),
  court_centre: layout('slab', 4, [], { circles: 3, ruins: 5, outcrops: 3, camps: 2, landmarks: 6, landmark: 'block', waymarks: 5 }),
};
