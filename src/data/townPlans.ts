/**
 * The towns of the waking world as the tales lay them out (2026-11-28; data/townTypes.ts): Arkham's gambrel-roofed grid above the
 * Miskatonic, the college beside it, Dunwich huddled under Round Mountain about its broken-steepled church, Innsmouth's square, its
 * three steeples and the Order's pillared hall, College Hill, Kingsport under Central Hill, and the hamlets the stories pass through.
 * Streets and buildings are named as Lovecraft named them; where he gave a town no map, the plan is drawn from what he said stood in
 * it. Metres from each town's centre, +x east, +z north; every line keeps off the sites (tests/towns.test.ts). Data only.
 */

import { civic, street, type TownPlan } from './townTypes';

/** A cross-roads hamlet: a road, a lane across it, and the one or two things the tale says stood there. */
const hamlet = (name: string, road: string, lane: string, civics: TownPlan['civics'], reach = 44): TownPlan => ({
  name, streets: [street(road, [-reach, 0], [reach, 0]), street(lane, [0, -reach * 0.8], [0, reach * 0.8])], civics, lot: 14,
});

/**
 * Every town's plan, by its realm and then by its own key (data/regionFeatures.ts names each where its town stands). Written inside the one
 * table, so the demo's pruning cuts a realm's towns whole (tools/demo/rules/world.ts): a plan left as a constant of its own stayed in the bundle.
 */
export const TOWN_PLANS: Readonly<Record<string, Readonly<Record<string, TownPlan>>>> = {
  hub: {
    miskatonic: {
      name: 'Miskatonic University',
      streets: [
        street('College Street', [-150, -34], [150, -34]), street('Church Street', [-86, 62], [150, 62]), street('West Street', [-86, -110], [-86, 62]),
        street('Garrison Street', [86, -110], [86, 130]), street('Crane Street', [0, -110], [0, -34]),
      ],
      civics: [
        civic('medical_school', 'The School of Medicine', 'hall', -54, 16, 'Herbert West—Reanimator', { face: 90 }),
        civic('science_hall', 'The Hall of Geology', 'hall', 54, 16, __DEMO__ ? 'An Arkham Tale' : 'At the Mountains of Madness', { face: 270 }),
        civic('crane_street', 'The Peaslee House in Crane Street', 'manse', 26, -60, 'The Shadow Out of Time', { face: 270 }),
        civic('armitage', "Dr. Armitage's House", 'manse', -122, -60, __DEMO__ ? 'An Arkham Tale' : 'The Dunwich Horror', { face: 0 }),
      ],
      open: [[-9, 22, 9, 84]], // the quadrangle's walk, from the Quad to the library's door
      lamps: [[12.83, 13.8], [-3.59, 27.83]], // the Quad's two lamps, where they have stood since round 39: Peaslee reads by the one, Morgan leans on the other (data/npcActs.ts)
      lot: 15,
    },
  },
  arkham: {
    // Arkham: the old grid between the river and French Hill, its streets as the tales name them.
    arkham: {
      name: 'Arkham',
      streets: [
        street('Main Street', [-86, 0], [68, 0]), street('Church Street', [-86, 40], [68, 40]), street('River Street', [-86, 84], [68, 84]),
        street('College Street', [-86, -42], [68, -42]), street('Lich Street', [-86, -84], [68, -84]), street('West Street', [-86, -84], [-86, 120]),
        street('Garrison Street', [0, -84], [0, 120]), street('Peabody Avenue', [-44, -42], [-44, 84]), street('Parsonage Street', [40, -84], [40, 120]),
      ],
      civics: [
        civic('st_stanislaus', "St. Stanislaus' Church", 'church', -65, 62, 'The Dreams in the Witch House', { face: 180, style: 'brick' }),
        civic('christchurch', 'Christchurch', 'church', -22, -21, 'Herbert West—Reanimator', { face: 180 }),
        civic('st_marys', "St. Mary's Hospital", 'hall', 20, -63, 'The Dreams in the Witch House', { face: 0, style: 'brick' }),
        civic('sanitarium', 'The Arkham Sanitarium', 'hall', -65, 20, 'The Thing on the Doorstep', { face: 180, style: 'brick' }),
        civic('crowninshield', 'The Crowninshield House', 'manse', -65, -63, 'The Thing on the Doorstep', { face: 0 }),
        civic('common', 'The Arkham Common', 'green', 20, 62, 'The Dreams in the Witch House', { face: 0 }),
      ],
    },
    clarks_corners: hamlet("Clark's Corners", 'The Old Road', 'The Heath Road', [civic('pierce_house', "Ammi Pierce's House", 'manse', -24, 22, 'The Colour Out of Space', { face: 180 })]),
    bolton: hamlet('Bolton', 'The Arkham Road', 'Mill Lane', [
      civic('worsted_mills', 'The Bolton Worsted Mills', 'mill', 24, 24, 'Herbert West—Reanimator', { face: 180 }),
      civic('west_cottage', 'The Cottage by the Potter\'s Field', 'cots', -26, -24, 'Herbert West—Reanimator', { face: 0, style: 'clapboard' }),
    ]),
  },
  dunwich: {
    // Dunwich: "the village huddled between the stream and the vertical slope of Round Mountain", most of it falling to ruin, its church a store.
    dunwich: {
      name: 'Dunwich',
      streets: [street('The Aylesbury Pike', [-75, -8], [70, -8]), street('The Hill Road', [-20, -8], [-34, 62]), street('Cold Spring Road', [36, -8], [48, -58])],
      civics: [
        civic('osborns', "Osborn's Store", 'church', -56, 12, 'The Dunwich Horror', { face: 180, style: 'hovel', steeple: 'broken' }),
        civic('bishops', "Mamie Bishop's Yard", 'cots', 12, 30, 'The Dunwich Horror', { face: 180, style: 'hovel' }),
      ],
      lot: 15,
    },
    deans_corners: hamlet("Dean's Corners", 'The Aylesbury Pike', 'The Wrong Fork', [civic('deans_church', 'The Shut Meeting House', 'church', -24, 24, 'The Dunwich Horror', { face: 180, style: 'hovel' })]),
  },
  innsmouth: {
    // Innsmouth: the square with the Gilman House, the refinery on the river, New Church Green with the Order's hall, and the three steeples.
    innsmouth: {
      name: 'Innsmouth',
      streets: [
        street('Federal Street', [-16, -88], [-16, 112]), street('Main Street', [24, -88], [24, 112]), street('Washington Street', [-56, -70], [-56, 112]),
        street('Marsh Street', [66, -70], [66, 112]), street('South Street', [-56, -70], [66, -70]), street('Eliot Street', [-88, -36], [66, -36]),
        street('State Street', [-56, 4], [66, 4]), street('Paine Street', [-88, 44], [66, 44]), street('Church Street', [-56, 84], [66, 84]),
      ],
      civics: [
        civic('town_square', 'The Town Square', 'green', 4, -16, 'The Shadow over Innsmouth', { face: 0 }),
        civic('gilman_house', 'The Gilman House', 'inn', 4, -54, 'The Shadow over Innsmouth', { face: 0 }),
        civic('marsh_refinery', 'The Marsh Refinery', 'mill', 46, -16, 'The Shadow over Innsmouth', { face: 270 }),
        civic('dagon_hall', "The Order of Dagon's Hall", 'hall', 4, 64, 'The Shadow over Innsmouth', { face: 180, style: 'brick' }),
        civic('new_church_green', 'New Church Green', 'green', -36, 64, 'The Shadow over Innsmouth', { face: 180 }),
        civic('baptist', 'The Baptist Church', 'church', 46, 64, 'The Shadow over Innsmouth', { face: 180, steeple: 'holed' }),
        civic('congregational', 'The Congregational Church', 'church', -36, 23, 'The Shadow over Innsmouth', { face: 0, steeple: 'broken' }),
        civic('methodist', 'The Methodist Church', 'church', -78, 64, 'The Shadow over Innsmouth', { face: 90, steeple: 'holed' }), // (the squat-towered stone church is no steeple of the three: it is a monument of its own, #325)
        civic('marsh_mansion', 'The Marsh Mansion', 'manse', -78, 20, 'The Shadow over Innsmouth', { face: 90 }),
        civic('waite_mansion', 'The Waite Mansion in Washington Street', 'manse', -78, -18, 'The Shadow over Innsmouth', { face: 90 }),
      ],
    },
    // The waterfront: Water Street, the fish-packing houses and the rotted wharves, with the reef beyond.
    harbour: {
      name: 'Innsmouth Harbour',
      streets: [street('Water Street', [26, -46], [26, 46]), street('Fish Street', [-46, 0], [26, 0])],
      civics: [
        civic('packing_house', 'The Fish-Packing House', 'mill', 2, 26, 'The Shadow over Innsmouth', { face: 180 }),
        civic('north_wharf', 'The North Wharf', 'wharf', 38, 26, 'The Shadow over Innsmouth', { face: 90 }),
        civic('south_wharf', 'The Rotted Wharves', 'wharf', 38, -24, 'The Shadow over Innsmouth', { face: 90 }),
      ],
      lot: 14,
    },
  },
  providence: {
    // Providence: Benefit Street along the hill, Prospect Street above it, the Baptist steeple and St. John's hidden churchyard.
    providence: {
      name: 'Providence',
      streets: [
        street('Benefit Street', [-6, -92], [-6, 78]), street('Prospect Street', [40, -92], [40, 78]), street('South Main Street', [-46, -92], [-46, 78]),
        street('College Street', [-62, -40], [74, -40]), street('Meeting Street', [-62, 10], [74, 10]), street('Olney Street', [-62, 56], [74, 56]),
        street('Power Street', [-46, -86], [74, -86]),
      ],
      civics: [
        civic('first_baptist', 'The First Baptist Meeting House', 'church', -26, -15, 'The Case of Charles Dexter Ward', { face: 270, style: 'clapboard' }),
        civic('john_hay', 'The John Hay Library', 'hall', 17, -63, 'The Case of Charles Dexter Ward', { face: 270 }),
        civic('ward_house', 'The Ward House in Prospect Street', 'manse', 58, -15, 'The Case of Charles Dexter Ward', { face: 270 }),
        civic('olney_court', "Curwen's House in Olney Court", 'manse', 10, 33, 'The Case of Charles Dexter Ward', { face: 0, style: 'clapboard' }),
        civic('st_johns', "St. John's Churchyard", 'church', -26, 33, 'The Shunned House', { face: 90, style: 'stone' }),
        civic('golden_ball', 'The Golden Ball Inn', 'inn', 17, -15, 'The Shunned House', { face: 270 }),
      ],
      lot: 10,
    },
    // Kingsport: Water Street and Ship Street under Central Hill, its old church over the town, Green Lane and its seventh house.
    kingsport: {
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
    },
    pawtuxet: hamlet('Pawtuxet Village', 'The Pawtuxet Road', 'Fenner Lane', [
      civic('fenner_house', 'The Fenner House', 'manse', 24, 22, 'The Case of Charles Dexter Ward', { face: 180, style: 'clapboard' }),
      civic('pawtuxet_church', 'The Village Meeting House', 'church', -24, -26, 'The Case of Charles Dexter Ward', { face: 0, style: 'clapboard' }),
    ]),
  },
  vermont: {
    // Townshend, in the Vermont hills: a white meeting house, a common, and the road Akeley's letters came down.
    townshend: {
      name: 'Townshend',
      streets: [street('The Brattleboro Road', [-70, -22], [60, -22]), street('The West River Road', [-16, -60], [-16, 50])],
      civics: [
        civic('meeting_house', 'The Townshend Meeting House', 'church', -42, 2, 'The Whisperer in Darkness', { face: 180 }),
        civic('townshend_common', 'Townshend Common', 'green', -42, -46, 'The Whisperer in Darkness', { face: 0 }),
      ],
      lot: 14,
    },
    newfane: hamlet('Newfane', 'The County Road', 'Court Lane', [
      civic('court_house', 'The County Court House', 'hall', 24, 22, 'The Whisperer in Darkness', { face: 180, style: 'clapboard' }),
      civic('newfane_common', 'Newfane Common', 'green', -24, -22, 'The Whisperer in Darkness', { face: 0 }),
    ]),
    brattleboro: hamlet('Brattleboro', 'The Station Road', 'Elm Street', [
      civic('station', 'The Brattleboro Station', 'hall', 24, 22, 'The Whisperer in Darkness', { face: 180, style: 'brick' }),
      civic('brattleboro_inn', 'The Station Hotel', 'inn', -24, 20, 'The Whisperer in Darkness', { face: 180, style: 'brick' }),
    ]),
  },
};
