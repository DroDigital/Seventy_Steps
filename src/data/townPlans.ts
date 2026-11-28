/**
 * The towns of the waking world as the tales lay them out (2026-11-28; data/townTypes.ts): Arkham's gambrel-roofed grid above the
 * Miskatonic, the college beside it, Dunwich huddled under Round Mountain about its broken-steepled church, Innsmouth's square, its
 * three steeples and the Order's pillared hall, College Hill, Kingsport under Central Hill, and the hamlets the stories pass through.
 * Streets and buildings are named as Lovecraft named them; where he gave a town no map, the plan is drawn from what he said stood in
 * it. Metres from each town's centre, +x east, +z north; every line keeps off the sites (tests/towns.test.ts). Data only.
 */

import { civic, street, type TownPlan } from './townTypes';

const DW = 'The Dreams in the Witch House';
const CDW = 'The Case of Charles Dexter Ward';
const INN = 'The Shadow over Innsmouth';
const DUN = 'The Dunwich Horror';
const WHI = 'The Whisperer in Darkness';

/** Miskatonic University: the quadrangle between College Street and Church Street, West Street and Garrison Street, the library at its head. */
export const MISKATONIC: TownPlan = {
  name: 'Miskatonic University',
  streets: [
    street('College Street', [-150, -34], [150, -34]), street('Church Street', [-86, 62], [150, 62]), street('West Street', [-86, -110], [-86, 62]),
    street('Garrison Street', [86, -110], [86, 130]), street('Crane Street', [0, -110], [0, -34]),
  ],
  civics: [
    civic('medical_school', 'The School of Medicine', 'hall', -54, 16, 'Herbert West—Reanimator', { face: 90 }),
    civic('science_hall', 'The Hall of Geology', 'hall', 54, 16, 'At the Mountains of Madness', { face: 270 }),
    civic('crane_street', 'The Peaslee House in Crane Street', 'manse', 26, -60, 'The Shadow Out of Time', { face: 270 }),
    civic('armitage', "Dr. Armitage's House", 'manse', -122, -60, DUN, { face: 0 }),
  ],
  lot: 15,
};

/** Arkham: the old grid between the river and French Hill, its streets as the tales name them. */
export const ARKHAM: TownPlan = {
  name: 'Arkham',
  streets: [
    street('Main Street', [-86, 0], [68, 0]), street('Church Street', [-86, 40], [68, 40]), street('River Street', [-86, 84], [68, 84]),
    street('College Street', [-130, -42], [68, -42]), street('Lich Street', [-86, -84], [68, -84]), street('West Street', [-86, -84], [-86, 120]),
    street('Garrison Street', [0, -84], [0, 120]), street('Peabody Avenue', [-44, -42], [-44, 84]), street('Parsonage Street', [40, -84], [40, 120]),
  ],
  civics: [
    civic('st_stanislaus', "St. Stanislaus' Church", 'church', -65, 62, DW, { face: 180, style: 'brick' }),
    civic('christchurch', 'Christchurch', 'church', -22, -21, 'Herbert West—Reanimator', { face: 180 }),
    civic('st_marys', "St. Mary's Hospital", 'hall', 20, -63, DW, { face: 0, style: 'brick' }),
    civic('sanitarium', 'The Arkham Sanitarium', 'hall', -65, 20, 'The Thing on the Doorstep', { face: 180, style: 'brick' }),
    civic('crowninshield', 'The Crowninshield House', 'manse', -65, -63, 'The Thing on the Doorstep', { face: 0 }),
    civic('common', 'The Arkham Common', 'green', 20, 62, DW, { face: 0 }),
  ],
};

/** Dunwich: "the village huddled between the stream and the vertical slope of Round Mountain", most of it falling to ruin, its church a store. */
export const DUNWICH: TownPlan = {
  name: 'Dunwich',
  streets: [street('The Aylesbury Pike', [-75, -8], [70, -8]), street('The Hill Road', [-20, -8], [-34, 62]), street('Cold Spring Road', [36, -8], [48, -58])],
  civics: [
    civic('osborns', "Osborn's Store", 'church', -56, 12, DUN, { face: 180, style: 'hovel', steeple: 'broken' }),
    civic('bishops', "Mamie Bishop's Yard", 'cots', 12, 30, DUN, { face: 180, style: 'hovel' }),
  ],
  lot: 15,
};

/** Innsmouth: the square with the Gilman House, the refinery on the river, New Church Green with the Order's hall, and the three steeples. */
export const INNSMOUTH: TownPlan = {
  name: 'Innsmouth',
  streets: [
    street('Federal Street', [-16, -88], [-16, 112]), street('Main Street', [24, -88], [24, 112]), street('Washington Street', [-56, -70], [-56, 112]),
    street('Marsh Street', [66, -70], [66, 112]), street('South Street', [-56, -70], [66, -70]), street('Eliot Street', [-88, -36], [66, -36]),
    street('State Street', [-56, 4], [66, 4]), street('Paine Street', [-88, 44], [66, 44]), street('Church Street', [-56, 84], [66, 84]),
  ],
  civics: [
    civic('town_square', 'The Town Square', 'green', 4, -16, INN, { face: 0 }),
    civic('gilman_house', 'The Gilman House', 'inn', 4, -54, INN, { face: 0 }),
    civic('marsh_refinery', 'The Marsh Refinery', 'mill', 46, -16, INN, { face: 270 }),
    civic('dagon_hall', "The Order of Dagon's Hall", 'hall', 4, 64, INN, { face: 180, style: 'brick' }),
    civic('new_church_green', 'New Church Green', 'green', -36, 64, INN, { face: 180 }),
    civic('baptist', 'The Baptist Church', 'church', 46, 64, INN, { face: 180, steeple: 'holed' }),
    civic('congregational', 'The Congregational Church', 'church', -36, 23, INN, { face: 0, steeple: 'broken' }),
    civic('stone_church', 'The Squat-Towered Church', 'church', -78, 64, INN, { face: 90, style: 'stone', steeple: 'holed' }),
    civic('marsh_mansion', 'The Marsh Mansion', 'manse', -78, 20, INN, { face: 90 }),
    civic('waite_mansion', 'The Waite Mansion in Washington Street', 'manse', -78, -18, INN, { face: 90 }),
  ],
};

/** The waterfront: Water Street, the fish-packing houses and the rotted wharves, with the reef beyond. */
export const INNSMOUTH_HARBOUR: TownPlan = {
  name: 'Innsmouth Harbour',
  streets: [street('Water Street', [26, -46], [26, 46]), street('Fish Street', [-46, 0], [26, 0])],
  civics: [
    civic('packing_house', 'The Fish-Packing House', 'mill', 2, 26, INN, { face: 180 }),
    civic('north_wharf', 'The North Wharf', 'wharf', 38, 26, INN, { face: 90 }),
    civic('south_wharf', 'The Rotted Wharves', 'wharf', 38, -24, INN, { face: 90 }),
  ],
  lot: 14,
};

/** Providence: Benefit Street along the hill, Prospect Street above it, the Baptist steeple and St. John's hidden churchyard. */
export const PROVIDENCE: TownPlan = {
  name: 'Providence',
  streets: [
    street('Benefit Street', [-6, -92], [-6, 78]), street('Prospect Street', [40, -92], [40, 78]), street('South Main Street', [-46, -92], [-46, 78]),
    street('College Street', [-62, -40], [74, -40]), street('Meeting Street', [-62, 10], [74, 10]), street('Olney Street', [-62, 56], [74, 56]),
    street('Power Street', [-46, -86], [74, -86]),
  ],
  civics: [
    civic('first_baptist', 'The First Baptist Meeting House', 'church', -26, -15, CDW, { face: 270, style: 'clapboard' }),
    civic('john_hay', 'The John Hay Library', 'hall', 17, -63, CDW, { face: 270 }),
    civic('ward_house', 'The Ward House in Prospect Street', 'manse', 58, -15, CDW, { face: 270 }),
    civic('olney_court', "Curwen's House in Olney Court", 'manse', 10, 33, CDW, { face: 0, style: 'clapboard' }),
    civic('st_johns', "St. John's Churchyard", 'church', -26, 33, 'The Shunned House', { face: 90, style: 'stone' }),
    civic('golden_ball', 'The Golden Ball Inn', 'inn', 17, -15, 'The Shunned House', { face: 270 }),
  ],
  lot: 10,
};

/** Kingsport: Water Street and Ship Street under Central Hill, its old church over the town, Green Lane and its seventh house. */
export const KINGSPORT: TownPlan = {
  name: 'Kingsport',
  streets: [
    street('Water Street', [-58, -12], [68, -12]), street('Green Lane', [-26, -70], [-26, 52]), street('Back Street', [-58, 28], [68, 28]),
    street('Ship Street', [30, -70], [30, 52]), street('Circle Court', [-58, -52], [68, -52]),
  ],
  civics: [
    civic('central_hill', 'The Church on Central Hill', 'church', 2, -33, 'The Festival', { face: 0 }),
    civic('seventh_house', 'The Seventh House in Green Lane', 'manse', -44, -32, 'The Festival', { face: 90 }),
    civic('market_house', 'The Market House', 'hall', 50, -32, 'The Festival', { face: 270 }),
    civic('ship_wharf', 'The Old Wharves', 'wharf', 56, 42, 'The Terrible Old Man', { face: 90 }),
  ],
};

/** Townshend, in the Vermont hills: a white meeting house, a common, and the road Akeley's letters came down. */
export const TOWNSHEND: TownPlan = {
  name: 'Townshend',
  streets: [street('The Brattleboro Road', [-70, -22], [60, -22]), street('The West River Road', [-16, -60], [-16, 50])],
  civics: [
    civic('meeting_house', 'The Townshend Meeting House', 'church', -42, 2, WHI, { face: 180 }),
    civic('townshend_common', 'Townshend Common', 'green', -42, -46, WHI, { face: 0 }),
  ],
  lot: 14,
};

/** A cross-roads hamlet: a road, a lane across it, and the one or two things the tale says stood there. */
const hamlet = (name: string, road: string, lane: string, civics: TownPlan['civics'], reach = 46): TownPlan => ({
  name, streets: [street(road, [-reach, 0], [reach, 0]), street(lane, [0, -reach * 0.8], [0, reach * 0.8])], civics, lot: 14,
});

export const CLARKS_CORNERS = hamlet("Clark's Corners", 'The Old Road', 'The Heath Road', [civic('pierce_house', "Ammi Pierce's House", 'manse', -24, 22, 'The Colour Out of Space', { face: 180 })]);
export const BOLTON = hamlet('Bolton', 'The Arkham Road', 'Mill Lane', [
  civic('worsted_mills', 'The Bolton Worsted Mills', 'mill', 24, 24, 'Herbert West—Reanimator', { face: 180 }),
  civic('west_cottage', 'The Cottage by the Potter\'s Field', 'cots', -26, -24, 'Herbert West—Reanimator', { face: 0, style: 'clapboard' }),
]);
export const DEANS_CORNERS = hamlet("Dean's Corners", 'The Aylesbury Pike', 'The Wrong Fork', [civic('deans_church', 'The Shut Meeting House', 'church', -24, 24, DUN, { face: 180, style: 'hovel' })]);
export const PAWTUXET = hamlet('Pawtuxet Village', 'The Pawtuxet Road', 'Fenner Lane', [
  civic('fenner_house', 'The Fenner House', 'manse', 24, 22, CDW, { face: 180, style: 'clapboard' }),
  civic('pawtuxet_church', 'The Village Meeting House', 'church', -24, -26, CDW, { face: 0, style: 'clapboard' }),
]);
export const NEWFANE = hamlet('Newfane', 'The County Road', 'Court Lane', [
  civic('court_house', 'The County Court House', 'hall', 24, 22, WHI, { face: 180, style: 'clapboard' }),
  civic('newfane_common', 'Newfane Common', 'green', -24, -22, WHI, { face: 0 }),
]);
export const BRATTLEBORO = hamlet('Brattleboro', 'The Station Road', 'Elm Street', [
  civic('station', 'The Brattleboro Station', 'hall', 24, 22, WHI, { face: 180, style: 'brick' }),
  civic('brattleboro_inn', 'The Station Hotel', 'inn', -24, 20, WHI, { face: 180, style: 'brick' }),
]);
