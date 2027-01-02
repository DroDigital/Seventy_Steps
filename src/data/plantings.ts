/**
 * How a realm's land is planted (2027-01-01; docs/FLORA.md, "Planting a realm"): its places (a meadow, a hillside, a wood's floor, a road's edge, the water's), what grows in each and in what company,
 * its glades, its groves of real trees and what climbs its walls. World/planting.ts reads it and says what grows at any point; render/planting/ draws it, out of the realm's own
 * forms (render/planting/forms/). Every realm has a file of its own in data/plantings/, and a line here. Metres throughout. Data only.
 */

import type { PropKind } from './regions';
import type { PlantWay } from './plantWays';
import type { StandId } from './stands';
import type { Work } from './works';
import { ARKHAM } from './plantings/arkham';
import { BEYOND } from './plantings/beyond';
import { BLACK_WOOD } from './plantings/black_wood';
import { CLOUD_SUMMIT } from './plantings/cloud_summit';
import { DREAMLANDS } from './plantings/dreamlands';
import { DUNWICH } from './plantings/dunwich';
import { HUB } from './plantings/hub';
import { INNSMOUTH } from './plantings/innsmouth';
import { KN_YAN } from './plantings/kn_yan';
import { PROVIDENCE } from './plantings/providence';
import { RLYEH } from './plantings/rlyeh';
import { MOUNTAINS } from './plantings/mountains';
import { COURT_CENTRE } from './plantings/court_centre';
import { PIPING_DARK } from './plantings/piping_dark';
import { PALE_LATTICE } from './plantings/pale_lattice';
import { PNAKOTUS } from './plantings/pnakotus';
import { SPHERES } from './plantings/spheres';
import { VERMONT } from './plantings/vermont';
import { YUGGOTH } from './plantings/yuggoth';

/**
 * What is measured of a point of the land (world/plantSheet.ts):
 * - `slope`: metres it rises in one; `shade`: how deep it lies under trees (0..1); `wall`: how near to what stands built (1 at its foot, 0 from `PLANTED.wall` metres);
 * - `road`: metres from a road's edge; `over`: metres over the nearest water; `high`: metres over the sea;
 * - `hollow`: metres it lies under the land ten metres about it (a valley's line, where a spring comes down; less than nothing on a crest);
 * - `creek`: metres from the middle of the nearest of the runnels that wind over flat land and part (they are not in the ground: what likes or shuns them draws them);
 * - `trace`: metres from the nearest wall of the town that lies under the land (`Planting.traces`), where one does;
 * - `off`: metres from the middle of what the whole realm is laid round (`Planting.heart`), where it is.
 */
export type Measure = 'slope' | 'shade' | 'wall' | 'road' | 'over' | 'high' | 'hollow' | 'creek' | 'trace' | 'off';

/** How a place likes a measure: nothing at the first number, wholly at the second; and, where four are given, wholly up to the third and no more at the fourth. */
export type Like = readonly [none: number, all: number] | readonly [none: number, all: number, still: number, over: number];

/** One kind of plant in a company: its form (render/planting/forms), its share of the ground it is given, how tall it grows from the thin edge of its drift to its middle. `form: ''` is ground left open. */
export interface Grown {
  readonly form: string;
  readonly share: number;
  readonly tall?: readonly [low: number, high: number];
  /** How thick it stands there, of all the places it could (1). */
  readonly thick?: number;
  /** In a floor, for what ought not to cover the whole of its band: the share of its places that are its own. The rest have what is written after it, so that it lies or stands among that. */
  readonly few?: number;
}

/** A few tall ones together: a leader and the rest about it, lower. */
export interface Group extends Grown {
  readonly many: readonly number[];
  /** Metres from the leader to the others. */
  readonly spread: number;
}

/**
 * A place. Of all of them the one that likes a point best has it, a little uneven at their borders.
 * The kinds of `floor` and `drifts` lie beside each other on the land in the order they are written in, each in long bands along the slope.
 */
export interface Place {
  readonly id: string;
  /** How strongly it holds its ground against the others, where it likes it wholly (the meadow, which likes anything, has the least). */
  readonly weight: number;
  readonly likes: Readonly<Partial<Record<Measure, Like>>>;
  /** What closes the ground: ankle to shin. */
  readonly floor: readonly Grown[];
  /** What stands in it, knee to chest. */
  readonly drifts?: readonly Grown[];
  /**
   * In place of `drifts`, where a place is a long edge (a road's, a wall's, the water's): rows, the first at the edge itself and the last `by.to` metres (of the measure) from it. Each of `runs` is one such
   * planting, and holds for some tens of metres along it, on both sides of a road alike. Runs without a `by` stand beside `drifts`, each of them in its stead for some tens of metres.
   */
  readonly runs?: readonly (readonly Grown[])[];
  readonly by?: { readonly of: Measure; readonly from: number; readonly to: number };
  /**
   * In place of `floor` and `drifts`, where the land's bands are one (`Planting.bands`): each band is a bed, planted whole from its edge to its middle, and the next along the slope has the next of these, so
   * that one kind lies against another.
   */
  readonly beds?: readonly { readonly floor: readonly Grown[]; readonly stand?: readonly Grown[] }[];
  /**
   * What stands over it all, here and there, by threes and fives: the share of the ground's cells (`PLANTED.group` metres) that has a group at all, and which. `gathered`: not strewn evenly but in stands so many
   * metres from one to the next, each for the most part of one kind, with open ground between them: what gives a wide land its middle and its back.
   */
  readonly tall?: { readonly share: number; readonly of: readonly Group[]; readonly gathered?: number };
  /** What of it bows to the wind bows to the realm's `heart` instead. */
  readonly toward?: boolean;
}

/** A bed of a glade that is laid in rings: its breadth (a share of the glade's radius), what closes its ground, and what stands on it in ranks. */
export interface GladeRing {
  readonly wide: number;
  readonly floor: readonly Grown[];
  readonly stand?: readonly Grown[];
}

/** A round of low flowers with one thing in its middle and tall growth about it, open on one side. */
export interface Glades {
  /** The land is looked over by squares of this many metres; this share of them has one, if its middle is fit for it. */
  readonly every: number;
  readonly share: number;
  /** How many places are looked at for it in its square before there is none (1). */
  readonly tries?: number;
  readonly radius: readonly [number, number];
  /** Steeper than this the ground is no glade's. */
  readonly slope: number;
  readonly floor: readonly Grown[];
  readonly rim: readonly Grown[];
  /** How wide that rim is. */
  readonly deep: number;
  readonly hearts: readonly Group[];
  /** How far from the realm's `heart` they lie. */
  readonly off?: Like;
  /** Laid out instead in beds round its middle, told from there outward, their breadths 1 together; `floor` is then what its `ways` in are made of, which run straight to the middle and part the rim too. */
  readonly rings?: readonly GladeRing[];
  readonly ways?: number;
}

/** Real trees, over those the realm's plan has (world/groves.ts): they have trunks that stop one, and stand where nothing else does. */
export interface Groves {
  /** To a square kilometre: how many groves, and trees that stand by themselves. */
  readonly groves: number;
  readonly lone: number;
  readonly radius: readonly [number, number];
  /** Metres from trunk to trunk, so that a grove can be walked and fought through. */
  readonly apart: number;
  /** The forms of the library (render/floraKit.ts), by weight; how tall; how stout the trunk is for its height (the prop's own, 1). */
  readonly kinds: readonly { readonly kind: 'tree' | 'pine'; readonly form: string; readonly weight: number; readonly tall: readonly [number, number]; readonly stout?: number }[];
  /** How far from the realm's `heart` they stand. */
  readonly off?: Like;
  /** Planted by a rule and not by the wind: trunk behind trunk and beside trunk, square, all of a height, `apart` metres between them. */
  readonly rows?: true;
  /** Each such thing of the land has a grove of these about it, besides those that lie by chance. */
  readonly about?: readonly PropKind[];
  /** And they stand by pairs along every road of the land, this far from its edge (metres), two to each so many metres of it. */
  readonly avenue?: { readonly off: number; readonly every: number };
}

/** What was sculpted and is solid (data/stands.ts), and stands among the land's trees and stones: how many to a square kilometre, by how many together, how tall, and where it likes to be. */
export interface Solid {
  readonly form: StandId;
  readonly per: number;
  readonly many?: readonly number[];
  readonly tall: readonly [number, number];
  readonly likes?: Readonly<Partial<Record<'slope' | 'shade' | 'over' | 'high' | 'off', Like>>>;
  /** Those of one company stand in a line, so many metres one from the next: along a wall of what lies under the land (`Planting.traces`), where there is any. */
  readonly rows?: number;
  /** And they stand by pairs along every road of the land (`Groves.avenue`); this share of them is there still. */
  readonly avenue?: { readonly off: number; readonly every: number; readonly left: number };
  /** The bearing its front is turned to, and how far from that it may stand (radians): what a wind has made looks one way. Without it each its own. */
  readonly turn?: { readonly at: number; readonly wander: number };
}

/**
 * What a strange land is built up of, over the stones its plan strews (2027-01-02, asked: "why do all the regions look so empty ?"; docs/FLORA_OUTER.md): things of its own (render/ownStones.ts), by companies
 * that were one thing once, and not one by one. World/companies.ts lays them, before the groves and the sculpts.
 */
export interface Company {
  /** As what the world holds it (its solid, its tread, its sound), and what it is drawn as. */
  readonly kind: 'pillar' | 'monolith' | 'rock' | 'log' | 'tower';
  readonly form: string;
  /**
   * Where a company stands: beside the roads, now on the one hand and now on the other, one to every so many metres of them, its middle so far from their edge; or on rounds about the realm's `heart`, from
   * the first radius to the last (each so much farther out than the one before), that share of each round, in long stretches; or so many of them round every gate and sign, so far from it (what one sees first);
   * or anywhere, so many companies to a square kilometre.
   */
  readonly by: { readonly roads: number; readonly off: readonly [number, number] } | { readonly about: number; readonly off: readonly [number, number] } | { readonly rounds: readonly [first: number, last: number, apart: number]; readonly share: number } | { readonly per: number };
  /** How many to a company: in a row, each taller than the one before (`rank`); in a curve open to what it faces (`bow`); close about the first, which is the tallest (`heap`); what lies, side by side (`raft`). */
  readonly many: readonly number[];
  readonly set: 'rank' | 'bow' | 'heap' | 'raft';
  /** Metres from one to the next. */
  readonly step: number;
  /** How tall, from the lowest to the tallest; half its breadth, and half its depth (none: it is round), for each metre of that, and the least and the most of the breadth. */
  readonly tall: readonly [number, number];
  readonly wide: number;
  readonly deep?: number;
  readonly within?: readonly [number, number];
  /** What its front is turned to: the realm's `heart`, or the nearest road. Without it each its own way. */
  readonly faces?: 'heart' | 'road';
}

/**
 * What of the land's own stones stands gathered, as one thing that was whole once or was thrown down together (world/massForms.ts has the plan of each; built by render/masses/): a cliff of columns, a ship's
 * ribs, a row of pillars caught as it falls. Where a land's own ruins are few and strewn evenly, these are the middle and the back of its picture (docs/FLORA_OUTER.md, "They are empty").
 */
export interface Mass {
  readonly form: string;
  /** How many to a square kilometre stand where chance sets them; and how large (times the plan's own size). */
  readonly per: number;
  readonly size: readonly [number, number];
  /** And how they stand along the roads, now on one side and now on the other: one to so many metres of it, its middle so far from the road's edge. */
  readonly road?: { readonly every: number; readonly off: readonly [number, number] };
  readonly likes?: Readonly<Partial<Record<'slope' | 'high' | 'off', Like>>>;
  /** Metres from its middle to that of any other. */
  readonly apart: number;
  /** The bearing it faces, and how far from that it may (radians): without it each its own. */
  readonly turn?: { readonly at: number; readonly wander: number };
}

/**
 * What lies under the land and is told by what grows over it, as a field tells where a wall stood: a town's blocks, square, all turned one way, a street between each two and the next. Of their walls a share is
 * seen, and of each of those not every metre (world/traces.ts).
 */
export interface Traces {
  /** The bearing its streets run on (radians), and square to it. */
  readonly turn: number;
  /** Metres from the middle of a street to the next one's, and how broad a street is. */
  readonly block: number;
  readonly street: number;
  readonly shown: number;
}

/** What climbs, and what hangs (render/planting/climbers.ts): the form, and the share of such things that bear it. */
export interface Climbs {
  /** Up a pillar, a ruin, a garden wall, a house's side, a trunk. */
  readonly up: readonly {
    readonly on: 'pillar' | 'ruin' | 'wall' | 'house' | 'tree' | 'rock' | 'monolith' | 'obelisk';
    readonly form: string;
    readonly share: number;
    readonly tall: readonly [number, number];
    /** On a house: the share of its faces that are hung with it from corner to corner, clear of their windows, and the front's two corners. Without it there is one mass, on one side. */
    readonly rich?: number;
    /** On a stone or a pillar: not one mass up one side of it, but round the whole of it, as what the water or the damp has set there. */
    readonly about?: true;
  }[];
  /** From a tree's boughs: how many strings at the most, how long. */
  readonly down: readonly { readonly form: string; readonly share: number; readonly many: number; readonly long: readonly [number, number] }[];
}

export interface Planting {
  readonly region: string;
  /** The open boss in whose court the middle of this land is, or the dungeon under whose hill, where everything in it is laid by how far off that is; and how many metres the edges of it wander. */
  readonly heart?: ({ readonly boss: string } | { readonly dungeon: string }) & { readonly uneven: number };
  readonly places: readonly Place[];
  /** How it moves, where the wind is not what moves it (data/plantWays.ts). */
  readonly way?: PlantWay;
  /** Where one wind has made all of it what it is: the bearing that what bows is bowed to (radians, 0 is +z), and how far from one drift to another that wanders. */
  readonly combed?: { readonly to: number; readonly wander: number };
  /** Where it was water that laid it, drawing off: what bows lies the way the land falls; and where that is level, away from the realm's `heart`, if it has one. */
  readonly falls?: true;
  readonly traces?: Traces;
  /**
   * How broad its bands are: metres from a crest of the noise they follow to the next, for the floor and for what stands in it; and how many of them a metre's rise crosses. `one`: the floor keeps to the
   * bands of what stands in it, so that each is a bed. `swirl`: they follow no slope, but run about the realm's `heart` as the arms of a whirl do, so many of them, `apart` metres from each to the next outward.
   */
  readonly bands: { readonly floor: number; readonly drift: number; readonly rise: number; readonly one?: true; readonly swirl?: { readonly arms: number; readonly apart: number } };
  readonly glades?: Glades;
  /** One planting of trees, or several of different kinds and places. */
  readonly groves?: Groves | readonly Groves[];
  readonly solids?: readonly Solid[];
  readonly companies?: readonly Company[];
  /** The great thing in the sky that nothing of the `companies` may hide from a road, a gate or a sign: its bearing (radians), how far to either side of that, and how high over the eye its lower edge is (metres to one). */
  readonly sight?: { readonly at: number; readonly half: number; readonly low: number };
  readonly masses?: readonly Mass[];
  /** What stands on it in company, composed (data/works.ts): laid before its groves and its solids, by the roads first. */
  readonly works?: readonly Work[];
  readonly climbs?: Climbs;
  /** What its growth takes of a lamp, where that is not what every other realm's does (`PLANTED.lamp`): ice and stone have no green to lose by it. */
  readonly lamp?: { readonly hue: readonly [number, number]; readonly share: number };
  /** Metres what grows stands at the most on the way up to an open boss's gate, in islands to either side of where that is walked (none: the way is bare). */
  readonly trodden?: number;
  /** How much of its shore is marsh, grown over down into the shallows, and not sand (0: none of it). */
  readonly marsh?: number;
  /** What lets go of its petals in a gust (a form), what colours they are, and how many each lets go in a second, at a gust's height. `up`: with no gust, and they go up, so
   * many metres a second. */
  readonly sheds?: { readonly form: string; readonly colours: readonly (readonly [number, number, number])[]; readonly rate: number; readonly up?: number };
}

/** Whether a realm asks for a measure at all: three of them are worked out only where they are wanted. */
export const measures = (p: Planting, m: Measure): boolean => p.places.some((q) => m in q.likes || q.by?.of === m);

/** What is the same for every planted realm. */
export const PLANTED = {
  wall: 5, // metres from a wall's foot within which a point is by it
  road: 14, // metres from a road's edge within which a point knows how far it is
  group: 8, // metres a cell that may hold a group of tall ones
  margin: 4, // metres a chunk's sheet reaches past it
  /** How near the eye each of the three drawings ends (metres), and over how many metres it gives way to the next. */
  near: 15, nearFade: 4,
  mid: 48, midFade: 9,
  far: 132, farFade: 22,
  hollow: { step: 4, reach: 3 }, // metres between the heights a hollow is judged by, and how many of them to each side
  /** The runnels: metres from one to the next of the great and of the small, which only part from a great one within `arm` metres of it. */
  creek: { great: 58, small: 21, arm: 17 },
  sliceMs: 1.4, // milliseconds a frame for laying it, while one walks
  /** Metres of growth allowed at a distance `d` past an edge that is kept open: this at the edge, and this much more for each metre. */
  room: {
    road: [0.05, 0.3], // beside a way
    pad: [0.1, 0.45], // beside a site's own ground
    court: { clear: 1.8, past: 0.42, half: 5, way: 24, wander: [-0.9, 2] }, // about an open boss's court: bare so far from its wall's middle line, higher by so much a metre; and the way up to its gate, half as wide and as long as this, and its edges so far in or out of there (2027-01-02: they were two ruled lines, a full bed to one side and bare ground to the other)
    post: { radius: 5, tall: 0.5, past: 0.5 }, // about a foe's post
    camp: { tall: 0.35, past: 0.5 }, // about a camp
    thing: { radius: 1.4, tall: 0.1, past: 0.5 }, // about what is to be found or read
    view: { long: 42, wide: 0.27, half: 1.6, tall: [0.85, 0.02], past: 0.45 }, // 2027-01-02: what one sees on rising at a sign: so far before it, so much wider to either side with each metre, nothing stands higher than this and so much more with each metre
    door: { half: 1.3, deep: 4, tall: 0.1 }, // before a door
    wood: { radius: 0.7, tall: 0.34, past: 0.6 }, // about a stump or a fallen trunk, past its own length: it lies in the growth, and is not lost in it
    trunk: { half: 1.3, deep: 10, wider: 0.3, tall: 0.13, past: 0.4 }, // before a great one laid by a road, as far as the road: what shines on it at night is seen from there (world/deadwood.ts)
  },
  /** What a fight does to it: laid to this height, from its middle outward at this pace (metres a second), to this reach past the farthest of those in it, and risen again over this many seconds. */
  fight: { tall: 0.17, pace: 15, reach: 7, most: 17, rise: 3.2 },
  /** About a foe that is not yet after anyone: so far about it nothing stands higher than that. */
  seen: { reach: 1.5, tall: 0.3, within: 26 },
  /** Between the lens and the investigator: this far to either side nothing stands higher. */
  lens: { half: 0.9, soft: 1.1, tall: 0.45 },
  /** How much of a lamp's hue a plant takes, where it has a colour of its own and where it is pale; and how much of its brightness (`Planting.lamp`: a realm's own). */
  lamp: { hue: [0.2, 0.72], share: 0.68 },
} as const;

/** The realms that are planted. */
export const PLANTINGS: Readonly<Partial<Record<string, Planting>>> = {
  hub: HUB,
  arkham: ARKHAM,
  ...(__DEMO__ ? {} : { beyond: BEYOND, spheres: SPHERES, dreamlands: DREAMLANDS, dunwich: DUNWICH, providence: PROVIDENCE, vermont: VERMONT, innsmouth: INNSMOUTH, kn_yan: KN_YAN, yuggoth: YUGGOTH, rlyeh: RLYEH, black_wood: BLACK_WOOD, pnakotus: PNAKOTUS, mountains: MOUNTAINS, piping_dark: PIPING_DARK, court_centre: COURT_CENTRE, cloud_summit: CLOUD_SUMMIT, pale_lattice: PALE_LATTICE }),
};

/** How much of a place's liking a measure of `v` has (0..1). */
export function liked(l: Like, v: number): number {
  const ease = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const up = ease((v - l[0]) / (l[1] - l[0]));
  return l.length === 4 ? up * (1 - ease((v - l[2]) / (l[3] - l[2]))) : up;
}

/** A realm's plantings of trees. */
export const grovesOf = (p: Planting): readonly Groves[] => (!p.groves ? [] : 'kinds' in p.groves ? [p.groves] : p.groves);

/** Whether a realm is planted: it then needs none of the strewn cover (render/groundCover.ts, baseCover.ts, nearGrass.ts). */
export const isPlanted = (region: string | undefined): boolean => region !== undefined && region in PLANTINGS;
