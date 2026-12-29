/**
 * How the open ground between a realm's places is peopled (2026-12-29, asked: "a more dispersed distribution across regions to increase the
 * challenge while preserving the enjoyment of exploration", "meticulously reasoned"; docs/LEVEL_DESIGN.md, "The open ground"): one creature at
 * a time, about its own business, seen from afar and possible to go round, spaced so that a road or a way across country asks for attention
 * every so often and rests between. The groups stay at the places and the camps. Laid by world/openGround.ts; held by tests/openGround.test.ts.
 *
 * `apart` is the least distance between one of them and any other creature out of doors. On ground so filled a walk meets one about every
 * apart² / 28 metres (whoever passes within twenty metres is met): 40 m of it is a meeting every 57 m, 14 seconds at a walk; 50 m, every 90.
 */

export interface OpenGround {
  apart: number; // metres
  bare: number; // times that, on ground nobody of the realm would rather keep to: the wastes between its woods, ruins and streets
  greater: number; // of the greater ones, how many more the land may be given beyond those it had
  beside: number; // the share of its pack creatures (data/habitats.ts) that go two together
}

export const OPEN_GROUND: Readonly<Record<string, OpenGround>> = {
  // The waking world: New England's roads by night, never far from the next lamp
  hub: { apart: 58, bare: 1.15, greater: 0, beside: 0 }, // the first hours: a rat or a corpse on the lawns, and long rests between
  arkham: { apart: 46, bare: 1.2, greater: 0, beside: 0 }, // the first realm past the university: the heath is shunned, and what is out on it is alone
  dunwich: { apart: 43, bare: 1.2, greater: 1, beside: 0 }, // a lonely, decaying hill country of few farms, with something in its glens
  providence: { apart: 43, bare: 1.2, greater: 0, beside: 0.35 }, // an old seaport's lanes and burying grounds: what is about keeps to them
  vermont: { apart: 40, bare: 1.15, greater: 2, beside: 0 }, // wooded hills one does not see far in, watched from their tops
  innsmouth: { apart: 40, bare: 1.4, greater: 0, beside: 0.3 }, // a town that watches the stranger from its houses, and along its road to the reef; the salt marsh behind it is "desolate and unpeopled"
  // The realms the waking world's gates open on
  mountains: { apart: 54, bare: 1.25, greater: 0, beside: 0 }, // the plateau: "sterile", and what lives on it is seen a long way off across the snow
  pnakotus: { apart: 48, bare: 1.35, greater: 0, beside: 0 }, // the desert: empty between its stones, and it is by the stones that something lies
  kn_yan: { apart: 40, bare: 1.2, greater: 0, beside: 0 }, // a peopled land under the earth: its roads are walked, its slaves work the fields
  dreamlands: { apart: 41, bare: 1.2, greater: 0, beside: 0.35 }, // the widest land and the most kinds: another at every turn
  rlyeh: { apart: 38, bare: 1.1, greater: 0, beside: 0.3 }, // risen, and coming awake: the thickest ground of the earth
  yuggoth: { apart: 40, bare: 1.15, greater: 0, beside: 0 }, // the garden of a busy race, which goes about its work
  // Past the Gate and in the Outer Dark: what is there is mostly great, so it stands wide apart
  beyond: { apart: 50, bare: 1.2, greater: 2, beside: 0 },
  cloud_summit: { apart: 48, bare: 1.2, greater: 0, beside: 0.3 }, // a bare summit above the clouds, and wings over it
  black_wood: { apart: 36, bare: 1.05, greater: 4, beside: 0 }, // a wood that is a body: worse than Vermont, and all through it things run
  pale_lattice: { apart: 58, bare: 1.3, greater: 7, beside: 0 }, // stilled time: a figure far off in the pale, and nothing between
  piping_dark: { apart: 48, bare: 1.2, greater: 0, beside: 0.3 }, // a dark that is a sound, and what comes to it on wings
  spheres: { apart: 54, bare: 1.2, greater: 0, beside: 0 },
  court_centre: { apart: 54, bare: 1.2, greater: 2, beside: 0 }, // the court is Azathoth's, and few are bid to it
};

/** The rules every one of them is posted by. */
export const POSTING = {
  guard: 30, // metres from a place's own guard, at the least...
  place: 8, // ...and from the edge of the place itself: who comes to look at it is not fought over it
  sign: 45, // from where one rises at an Elder Sign, or stands having come through a gate
  door: 22, // from a dungeon's door
  lit: 22, // from a lit door, or the trader at the lamps
  arena: 26, // past the rim of a horror's floor
  middle: 16, // from the middle of a town, where one looks about
  border: 20, // from the line to the next realm, whose own stand as far from it
  slope: 0.5, // the steepest ground, as a rise over a run
  verge: [3, 11] as const, // metres from a road's edge one of the road stands
  hidden: [2.5, 5] as const, // ...and one that lies in wait, which springs at five
  greatRoad: 16, // metres a greater one keeps from a road's edge: one may go by
  greatApart: 70, // ...and from the next greater one
  greatSight: 0.4, // ...and it stands where the wood is no thicker than this (0 to 1): it is seen from far
  camp: 3, // heads about a camp's fire, and no heavier than a place's guard
  held: 2, // ...and at a ruin, a ring or a graveyard
};

/** What one of them is doing at its post, and how far it strays from it, in metres (systems/brain.ts; without, its archetype's `roam`). */
export const STRAYS = { watch: 0, feed: 0, cross: 12 } as const;
export type Doing = keyof typeof STRAYS;
