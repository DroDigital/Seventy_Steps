/**
 * What stands against each realm's sky, too far off to walk to (playtest round 12; made over 2026-12-31, asked: "Dramatically Improve the visuals of
 * the things seen at the horizon and/in the water, and consider adding more... as beautiful and awe-inspiring as possible to really convey the
 * dreamy lovecraftian atmosphere"; docs/HORIZON.md). Each is a solid body (tools/far makes them, public/far holds them) where it truly stands, at
 * its true size (render/skyline.ts); `at` is in metres from the region's south-west corner, like sites.ts, and may lie past its edge.
 * Round 32: every realm of the waking world sees its neighbours' towns on the horizon from where each truly stands; a far town gives way to the
 * real one as that comes within reach of the world's chunks. The tale's words that a body is made from stand beside it. Data only.
 */

import type { At } from './sites';

export interface FarBody {
  id: string; // its model: public/far/<id>.s7f
  at: At;
  turn?: number; // degrees it is turned from facing its realm's middle (to its own left)
  size?: number; // × the size it was made
  lift?: number; // metres it stands over its realm's foot (a city on a cloud), or sunk under it
  lit?: number; // × the windows it was made with
  light?: number; // × the light that falls on it (1)
  rim?: number; // 2027-01-02: how much of what shines in its realm's own sky behind it lies along its edge, × the horizon's light, moon or no moon (0: none)...
  through?: number; // ...and how much of that comes through it, on the side no light falls on: it is of crystal (0: none)
  glow?: keyof typeof GLOWS; // what light they show, and what else shines of itself on it
  dome?: number; // how strong a glow its lights lay over the sky above it (data/horizonLife.ts DOME), 0 for none
  town?: true; // the real one stands there: it gives way to it near by
  clear?: number; // the share of the far air it is seen through (1): less for what is to be made out so far off
  upside?: true; // hung head down in the air: a mirage
  veiled?: number; // 0..1: how much of it is never there (a mirage, a ghost)
  stark?: true; // seen only while the lightning lasts
  film?: true; // its face is a film of oil on water: every colour, and none (the globes); the moon goes through it, and it throws no shadow
  flat?: true; // the ground between here and there: nothing it could throw a shadow on, and the map of the moon's shadows is kept for what stands on it
  shifts?: number; // degrees it may have turned by the next time it is looked at: it has never been seen to move
  fires?: true; // in the rings on its hills, some nights (data/horizonLife.ts RING_FIRES)
  roof?: readonly [number, number]; // metres over its realm's foot between which it goes up into the murk and is lost
}

/** The light of windows, lamps and fires. */
export const GLOWS = { amber: [1, 0.78, 0.46], cyan: [0.5, 0.95, 1], gold: [1, 0.86, 0.5], ember: [1, 0.42, 0.16], pale: [0.82, 0.92, 1], rose: [1, 0.66, 0.62], sick: [0.72, 1, 0.62] } as const;

/** A bank or belt of cloud standing among the far bodies, facing its realm (shaders/farVeil.ts). */
export interface FarCloud {
  at: At;
  width: number; // metres
  height: number;
  lift: number; // metres its foot is over the realm's
  thick: number; // 0..1
  seed: number;
  heaped?: keyof typeof GLOWS; // cumulus, standing up in towers, and not a bank drawn out along the wind: and by what light of a city within it is lit
}

export interface FarRealm {
  bodies: readonly FarBody[];
  clouds: readonly FarCloud[];
  key?: number; // where the light that rakes across it stands: degrees round from the north, by +x (render/far/farKey.ts); none: the moon itself, which lies along what stands to the east and the west
}

const cloud = (x: number, z: number, width: number, height: number, lift: number, thick: number, seed: number): FarCloud => ({ at: [x, z], width, height, lift, thick, seed });

const WEST = -104; // from the right hand of one who looks north (where +x lies to the left), and a little from behind

export const SKYLINES: Readonly<Record<string, FarRealm>> = {
  hub: {
    key: WEST,
    bodies: [
      { id: 'town_arkham', at: [-72, 256], glow: 'amber', dome: 1, town: true },
      { id: 'town_providence', at: [582, 250], glow: 'amber', dome: 1, town: true },
      { id: 'hamlet', at: [952, 130], glow: 'amber', dome: 0.5, town: true }, // Kingsport beyond it...
      { id: 'kingsport_head', at: [1420, 130], turn: -8, glow: 'gold', dome: 0.5 }, // ...and its crag, where it stands from Providence and from Innsmouth too
      { id: 'town_innsmouth', at: [608, 608], glow: 'sick', dome: 0.3, town: true },
      { id: 'hamlet', at: [256, 582], glow: 'amber', dome: 0.6, town: true },
      { id: 'hills_miskatonic', at: [256, 1260], light: 0.5 }, // "West of Arkham the hills rise wild, and there are valleys with deep woods that no axe has ever cut"
      { id: 'ridges_vermont', at: [260, 1650], light: 0.45 }, // and behind them, where it lies, 'the wild, half-deserted hills of Vermont'
      { id: 'lighthouse', at: [330, -560], glow: 'gold' }, // "I am Basil Elton, keeper of the North Point light"
      { id: 'strider', at: [100, -1300], size: 2.1, clear: 0.34, stark: true }, // what goes along the horizon while the lightning lasts
      { id: 'thalarion', at: [-330, -2750], glow: 'pale', dome: 0.7, clear: 0.5, roof: [800, 1650] }, // "Thalarion, the City of a Thousand Wonders... its spires reached into the sky, so that none might behold their peaks": where the White Ship goes
    ],
    clouds: [cloud(300, 1550, 1900, 110, 10, 0.85, 1), cloud(150, 1850, 1900, 120, 60, 0.7, 2)],
  },
  arkham: {
    key: 52,
    bodies: [
      { id: 'town_arkham', at: [768, 210], turn: 12, glow: 'amber', dome: 1, town: true },
      { id: 'hamlet', at: [430, 582], glow: 'amber', dome: 0.6, town: true },
      { id: 'hills_miskatonic', at: [-430, 330], size: 0.8, light: 0.5 },
      { id: 'kneeling', at: [-1000, 860], turn: 8, size: 1.45, lift: 26, light: 1.9, clear: 0.5 }, // beyond the blasted heath: "the trees grew too thickly, and their trunks were too big for any healthy New England wood"
    ],
    clouds: [cloud(-720, 720, 1200, 62, -4, 0.6, 4)],
  },
  dunwich: {
    key: WEST,
    bodies: [
      { id: 'hills_dunwich', at: [250, 1120], light: 0.3, glow: 'ember', fires: true }, // "the queer circles of tall stone pillars with which most of them are crowned"
      { id: 'ridges_vermont', at: [500, 2500], size: 1.3, light: 0.6 },
      { id: 'town_arkham', at: [440, -256], turn: 20, glow: 'amber', dome: 1, town: true },
      { id: 'hamlet', at: [768, 70], glow: 'amber', dome: 0.6, town: true },
    ],
    clouds: [cloud(260, 820, 1100, 34, -4, 0.55, 5), cloud(250, 1180, 1500, 60, 10, 0.75, 6), cloud(300, 1390, 1900, 90, 24, 0.8, 11)],
  },
  innsmouth: {
    key: -50,
    bodies: [
      { id: 'devil_reef', at: [900, 170], glow: 'gold', clear: 0.5 },
      { id: 'wreck', at: [778, 104], turn: 40, size: 1.3, light: 2.3, clear: 0.3 }, // what the reef took
      { id: 'drowned_steeples', at: [760, 330], glow: 'sick' },
      { id: 'kingsport_head', at: [908, -382], turn: -48, glow: 'gold', dome: 0.5 },
      { id: 'hills_miskatonic', at: [-1454, -182], turn: 20, size: 0.8, light: 0.5 }, // the same that stand behind Arkham
      { id: 'embracing', at: [2050, 680], size: 1.2, light: 0.95, clear: 1.3, glow: 'sick' }, // "Vast, Polyphemus-like, and loathsome, it darted like a stupendous monster of nightmares to the monolith, about which it flung its gigantic scaly arms"
    ],
    clouds: [cloud(1700, 200, 1500, 90, 60, 0.5, 7), cloud(1950, 650, 1500, 300, -30, 0.8, 21), cloud(1900, 640, 1100, 120, 210, 0.5, 22)],
  },
  providence: {
    key: 5, // along the face of the crag, which looks this way: a light from before it left it a flat wall
    bodies: [
      { id: 'town_arkham', at: [-256, 210], glow: 'amber', dome: 1, town: true },
      { id: 'town_innsmouth', at: [96, 608], glow: 'sick', dome: 0.3, town: true },
      { id: 'kingsport_head', at: [908, 130], turn: -15, glow: 'gold', dome: 0.6 }, // "the crag that... juts out over the sea... and on it the ancient house"
    ],
    clouds: [cloud(1260, 320, 900, 70, 60, 0.55, 8)], // "in the morning mist comes up from the sea by the cliffs beyond Kingsport"
  },
  vermont: {
    key: WEST,
    bodies: [
      { id: 'ridges_vermont', at: [260, 1100], light: 0.08, clear: 0.6 }, // "the wild, half-deserted hills of Vermont"
      { id: 'hills_dunwich', at: [-1250, 1180], turn: -52, size: 0.9, light: 0.25 },
      { id: 'town_arkham', at: [256, -302], glow: 'amber', dome: 1, town: true },
      { id: 'hamlet', at: [-82, 70], glow: 'amber', dome: 0.6, town: true },
      { id: 'town_innsmouth', at: [608, 96], glow: 'sick', dome: 0.3, town: true },
    ],
    clouds: [cloud(240, 800, 1100, 36, -4, 0.6, 10), cloud(160, 1085, 1500, 150, 4, 1, 9), cloud(200, 1400, 1900, 210, 30, 1, 12), cloud(100, 2300, 4200, 620, 60, 0.7, 14)],
  },
  mountains: {
    key: WEST,
    bodies: [
      { id: 'madness', at: [250, 1500] }, // "tall mountains of madness... whose farther slopes looked out over some accursed ultimate abyss"
      { id: 'old_cubes', at: [250, 1500] }, // "regular cubes and ramparts... clinging to the highest peaks"
      { id: 'violet_range', at: [1700, 4400], size: 1.2 }, // "higher than all the rest... beyond which no one of them had ever gone"
      { id: 'mirage', at: [1900, 1700], lift: 1250, size: 1.4, upside: true, veiled: 0.45 }, // "a seething labyrinth of fabulous walls and towers and minarets... loomed out of the troubled ice-vapours"
    ],
    clouds: [cloud(-200, 860, 1500, 110, 70, 0.7, 3), cloud(800, 960, 1300, 90, 130, 0.6, 5), cloud(1500, 2600, 3200, 260, 160, 0.75, 11)],
  },
  pnakotus: {
    key: WEST,
    bodies: [
      { id: 'dunes', at: [300, 1000], lift: -40 },
      { id: 'yith', at: [480, 2150], size: 1.3, light: 0.45, lit: 0.8, clear: 0.8 }, // "almost limitless leagues of giant buildings, each in its garden"
      { id: 'elder_basalt', at: [-380, 1400], light: 0.3 }, // "dark, windowless, cylindrical towers... of great age"
      { id: 'elder_basalt', at: [1420, 1500], turn: 150, size: 1.15, light: 0.25 },
    ],
    clouds: [cloud(560, 1500, 2600, 120, 0, 0.8, 12), cloud(600, 2000, 3000, 160, 20, 0.7, 17)],
  },
  kn_yan: {
    key: WEST,
    bodies: [
      { id: 'cavern_floor', at: [256, 1880], flat: true, light: 0.5 }, // the floor of "blue-litten K'n-yan", out to where they stand
      { id: 'tsath', at: [330, 1900], lit: 0.45, light: 2.4, glow: 'cyan', dome: 2.6 }, // "the gold-spired bulk of Tsath"
      { id: 'tulu', at: [-240, 1010], turn: 14, size: 0.62, light: 1.3 }, // "even Yig and Tulu they keep only as a habit": what is left of an image of it
      { id: 'columns', at: [250, 2600], size: 1.6, roof: [330, 900], clear: 1.5 },
      { id: 'columns', at: [1500, 620], roof: [240, 640], turn: 8 },
      { id: 'columns', at: [-1000, 760], roof: [240, 640], turn: 188 },
    ],
    clouds: [cloud(300, 1700, 2000, 160, 60, 0.6, 13)],
  },
  dreamlands: { // (the tale's west is where the game's map has it: +x, ui/mapView.ts)
    key: -WEST,
    bodies: [
      { id: 'kadath', at: [520, 2650], size: 1.25, glow: 'gold', dome: 0.25 }, // "unknown Kadath, in the cold waste"
      // "those dog-like mountains carven into monstrous watching statues... squatted there in a hellish half circle, and their right hands were raised"
      { id: 'carven', at: [-420, 1980], size: 0.62 },
      { id: 'carven', at: [-60, 2260], size: 0.66 },
      { id: 'carven', at: [1100, 2260], size: 0.66 },
      { id: 'carven', at: [1460, 1980], size: 0.62 },
      { id: 'celephais', at: [-956, 420], size: 1.25, glow: 'gold', dome: 0.8 }, // "the marble walls and bronze statues... and the galleys from far places over the sea"
      ...([[-536, 250, -70], [-616, 560, -118], [-476, 700, -40]] as const).map(([x, z, turn]): FarBody => ({ id: 'galley_moored', at: [x, z], turn, size: 1.5, light: 3.8, glow: 'gold', clear: 0.15 })), // "the harbour where the galleys lie"
      { id: 'aran', at: [-1876, 1050], size: 1.3 }, // "Mount Aran, its snowy peak overlooking the sea"
      { id: 'serannian', at: [-2076, -260], lift: 790, size: 1.35, light: 1.35, glow: 'rose', dome: 0.5 }, // "the pink marble city of the clouds"
      { id: 'basalt_pillars', at: [2274, 520], glow: 'pale', dome: 1, light: 0.8 }, // "the Basalt Pillars of the West"
      { id: 'ngranek', at: [420, -1500], size: 1.25, light: 1.5 }, // "the graven face on hidden Ngranek"
    ],
    clouds: [cloud(520, 2050, 2600, 170, 40, 0.75, 14), cloud(2504, 520, 1500, 420, -20, 0.8, 15), cloud(2374, 520, 760, 190, -10, 0.8, 16), cloud(-1476, 700, 1700, 110, 120, 0.55, 17), cloud(420, -1150, 1700, 130, 90, 0.6, 18), { ...cloud(-2276, -276, 1900, 620, 580, 0.95, 20), heaped: 'rose' }, { ...cloud(-1836, -236, 1700, 300, 505, 0.97, 23), heaped: 'rose' }],
  },
  rlyeh: {
    key: WEST,
    bodies: [
      // (2027-01-01: no one stands over it any more; who lies here is in its stars, and hardly there: render/skyFace.ts. And what is not looked at is not as it was: "a second glance shewed concavity after the first shewed convexity")
      { id: 'rlyeh', at: [330, 1950], turn: -14, size: 1.75, light: 1.9, clear: 0.45, shifts: 7 }, // "the hideous monolith-crowned citadel"
      { id: 'rlyeh_shore', at: [-560, 1500], turn: 150, size: 1.5, light: 2.3, clear: 0.6, shifts: 11 },
      { id: 'rlyeh_shore', at: [1250, 1480], turn: -20, size: 1.25, light: 2.3, clear: 0.6, shifts: 11 },
      { id: 'rlyeh_shore', at: [-900, 560], turn: 62, size: 1.1, light: 2.3, clear: 0.6, shifts: 11 },
      { id: 'monolith', at: [40, 1120], turn: 20, size: 0.34, light: 1.5, clear: 0.7, shifts: 5 }, // "a mere chaos of monoliths"
      { id: 'monolith', at: [-250, 2500], turn: 70, size: 1.25, light: 1.5, clear: 0.75, shifts: 5 },
      { id: 'monolith', at: [760, 2150], turn: -40, size: 0.8, light: 1.5, clear: 0.75, shifts: 5 },
      { id: 'monolith', at: [-1150, 960], turn: 130, size: 0.9, light: 1.5, clear: 0.75, shifts: 5 },
    ],
    clouds: [cloud(900, 2500, 2600, 210, 30, 0.75, 19), cloud(-300, 1500, 1500, 100, 60, 0.5, 20)],
  },
  yuggoth: {
    key: WEST,
    bodies: [
      { id: 'yuggoth', at: [300, 1450], glow: 'rose', dome: 1.1, light: 0.8 }, // "great tiers of terraced towers built of black stone"
      { id: 'yuggoth_range', at: [900, 2700], size: 1.5 },
      { id: 'yuggoth_range', at: [1700, 200], turn: 180 },
    ],
    clouds: [cloud(400, 1900, 2000, 130, 20, 0.7, 21)],
  },
  beyond: {
    key: WEST,
    bodies: [
      { id: 'beyond_arch', at: [400, 1850], size: 1.15, glow: 'pale', dome: 0.8 }, // "a titanic arch... and over it a vast sculptured hand"
      // "cloaked shapes on their hexagonal pedestals"
      { id: 'seated', at: [-380, 1050], size: 0.85, light: 1.4, glow: 'pale' },
      { id: 'seated', at: [-150, 1330], size: 0.85, light: 1.4, glow: 'pale' },
      { id: 'seated', at: [950, 1330], size: 0.85, light: 1.4, glow: 'pale' },
      { id: 'seated', at: [1180, 1050], size: 0.85, light: 1.4, glow: 'pale' },
    ],
    clouds: [cloud(400, 1500, 2000, 120, 0, 0.7, 22)],
  },
  // The Outer Dark (round 73): the sky does most of the work (data/cosmos.ts); a few far shapes stand against it
  cloud_summit: {
    key: WEST,
    bodies: [{ id: 'summits', at: [260, 1750], light: 0.45 }, { id: 'summits', at: [-1350, 1000], size: 0.5, turn: 160, light: 0.45 }, { id: 'summits', at: [1750, 800], size: 0.5, turn: 200, light: 0.45 }], // from Hatheg-Kla, where one stands: "Men have felt the tears of the gods on white-capped Thurai", and lesser peaks
    clouds: [cloud(260, 1300, 2400, 190, -30, 0.9, 23), cloud(260, 1900, 2800, 260, 40, 0.8, 24), cloud(-700, 850, 1500, 130, -30, 0.85, 25), cloud(1250, 760, 1500, 130, -30, 0.85, 26)],
  },
  black_wood: { key: WEST, bodies: [{ id: 'wood_body', at: [420, 1950], turn: -24, size: 1.3, light: 2, glow: 'ember', clear: 0.5 }], clouds: [cloud(250, 1100, 1900, 66, -10, 0.65, 27)] }, // a wood that is a body
  pale_lattice: { key: WEST, bodies: [{ id: 'lattice', at: [260, 1300], light: 1.05, rim: 0.6, through: 0.55, shifts: 5 }], clouds: [cloud(260, 1250, 1800, 80, 0, 0.6, 28)] },
  piping_dark: { key: WEST, bodies: [{ id: 'pipers', at: [240, 1250], size: 1.2, light: 2.1, rim: 5 }], clouds: [cloud(240, 1000, 1500, 80, -4, 0.7, 29)] }, // "the thin monotonous piping of a daemoniac flute"
  spheres: { key: WEST, bodies: [{ id: 'spheres', at: [250, 1700], size: 1.1, film: true }], clouds: [cloud(250, 1400, 1900, 120, -10, 0.6, 30)] }, // "a congeries of iridescent globes"
};

/** Every far body there is, for the loader and the tests. */
export const farIds = (region: string): string[] => [...new Set((SKYLINES[region]?.bodies ?? []).map((b) => b.id))];

/** The false city a failing mind sees, and how far off. */
export const FALSE_CITY = { id: 'mirage', far: 1500, size: 1.5 } as const;
