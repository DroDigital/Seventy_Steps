/**
 * Where each creature of the open ground keeps, and what it does there (2026-12-29; docs/LEVEL_DESIGN.md, "The open ground"), from its tale:
 * how much rather it stands on each kind of ground than on bare land (1), read off the map by world/habitat.ts, and whether it is found
 * keeping watch, feeding, or crossing the land. `pack`: its kind goes about together, so two of them may be met at once.
 */

import type { Doing } from './openGround';

/** The kinds of ground a creature may keep to. `road` is a road's verge; `shore`, near the sea; `low`, a hollow. */
export const GROUNDS = ['wood', 'graves', 'ruins', 'stones', 'houses', 'road', 'shore', 'high', 'low', 'open'] as const;
export type Ground = (typeof GROUNDS)[number];

export interface Habitat {
  on: Partial<Record<Ground, number>>; // what is added to 1 where the ground is wholly that
  does: Partial<Record<Doing, number>>; // weights
  pack?: boolean;
}

export const HABITATS: Readonly<Record<string, Habitat>> = {
  // New England by night
  rat_swarm: { on: { houses: 3, ruins: 3, graves: 1, road: 1 }, does: { feed: 2, cross: 1 } }, // the lean, filthy, ravenous army that swept out of the priory: walls, cellars and what is dead
  reanimated_corpse: { on: { graves: 4, houses: 1.5, road: 2 }, does: { cross: 3, feed: 1 } }, // West's subjects, back out of the potter's field and into the town
  exham_troglodyte: { on: { ruins: 3, low: 2, stones: 1.5, wood: 1 }, does: { feed: 3, watch: 1 } }, // kept in pits, fed and fed upon; it does not know the sky
  moon_bog_wraith: { on: { low: 4, shore: 1, open: 1, ruins: 1 }, does: { cross: 3, watch: 1 } }, // over the still water and the low ground, never on the hill
  ghoul: { on: { graves: 6, ruins: 1.5, houses: 0.5 }, does: { feed: 4, watch: 1 }, pack: true }, // the burying grounds, and the tunnels between them
  martense_degenerate: { on: { wood: 4, ruins: 1.5, low: 1, high: 1 }, does: { feed: 2, cross: 2, watch: 1 } }, // the thickets under Tempest Mountain, honeycombed with its burrows
  winged_hybrid: { on: { graves: 2, shore: 2, high: 1.5, road: 1 }, does: { cross: 2, watch: 2 } }, // it flopped along from the churchyard hill to the oily water
  cthulhu_cultist: { on: { ruins: 2.5, shore: 2.5, stones: 2.5, road: 1.5, low: 0.5 }, does: { watch: 3, cross: 1 } }, // the ring about the stone in the swamp, and the wharf-side men who keep a lookout
  // Innsmouth and the sea
  deep_one: { on: { shore: 5, low: 1, road: 1.5 }, does: { cross: 3, watch: 1 }, pack: true }, // out of the water and along the road, hopping
  innsmouth_hybrid: { on: { houses: 4, road: 3, shore: 1 }, does: { watch: 4, cross: 1 } }, // at the doors and on the road, watching who goes by
  dagon_priest: { on: { houses: 2, shore: 2.5, stones: 2, road: 1 }, does: { watch: 1 } }, // between the hall and the water
  star_spawn: { on: { high: 3, stones: 2, open: 1 }, does: { watch: 1 } },
  // The hills
  mi_go: { on: { high: 4, stones: 2, open: 1 }, does: { watch: 2, cross: 1 } }, // on the lonely hilltops, by the rings of stone and at their mines
  thousand_young: { on: { wood: 2, stones: 2, high: 1 }, does: { feed: 1, watch: 1 } }, // the woods' brood, about the standing stones
  // The south
  albino_penguin: { on: { ruins: 2, low: 2, open: 1 }, does: { cross: 1 } }, // blind, up out of the tunnels under the city
  gnoph_keh: { on: { open: 2, high: 2 }, does: { cross: 2, watch: 1 } }, // the hairy thing of the ice, alone on it
  elder_thing: { on: { ruins: 2, stones: 2, high: 1 }, does: { watch: 1 } },
  shoggoth: { on: { low: 2, open: 2 }, does: { cross: 1 } },
  // The desert
  nameless_city_reptile: { on: { ruins: 4, stones: 3, low: 1, road: 1 }, does: { watch: 1 } }, // among the low altars; it lies and waits (it is an ambusher)
  hybrid_mummy: { on: { stones: 3, ruins: 2, road: 2, open: 1 }, does: { cross: 3, watch: 1 } }, // the composite dead, still walking in their procession
  yithian: { on: { stones: 3, ruins: 2, open: 1 }, does: { watch: 3, cross: 1 } }, // a student of whatever is written on a stone
  // Under the earth
  serpent_man: { on: { stones: 3, ruins: 2, road: 1 }, does: { watch: 2, cross: 1 } }, // the carven halls of an elder reptile race
  kn_yan_dweller: { on: { road: 4, ruins: 1, open: 1 }, does: { cross: 2, watch: 2 } }, // the roads and the sentries of Tsath
  ym_bhi: { on: { road: 1.5, open: 2, stones: 1 }, does: { cross: 3, feed: 1 } }, // the dead labourers, at their work in the fields
  gyaa_yothn: { on: { open: 3, low: 1.5 }, does: { feed: 3, cross: 1 } }, // herds on the plain
  beast_in_the_cave: { on: { low: 3, ruins: 1, stones: 1 }, does: { feed: 1 } },
  child_of_yig: { on: { ruins: 2, stones: 2, open: 1, low: 1 }, does: { feed: 1, cross: 1 } }, // among the warm stones
  // The dream
  zoog: { on: { wood: 6 }, does: { feed: 3, watch: 2 }, pack: true }, // in burrows and the trunks of the great trees, small brown eyes at the path's edge
  ghast: { on: { low: 3, ruins: 2, stones: 1 }, does: { feed: 2, cross: 2 }, pack: true }, // it cannot bear light: hollows, and the mouths of vaults
  night_gaunt: { on: { high: 5, stones: 1, open: 1 }, does: { cross: 2, watch: 2 }, pack: true }, // the peaks they keep, in flocks
  moon_beast: { on: { shore: 3, open: 2, ruins: 1 }, does: { watch: 2, cross: 1 } }, // landed from the black galleys
  man_of_leng: { on: { road: 3, stones: 1.5, high: 1, houses: 1 }, does: { cross: 2, watch: 2 } }, // merchants of the road, fires and dances on the plateau
  cat_from_saturn: { on: { open: 2, high: 1.5 }, does: { cross: 2, watch: 2 } },
  wamp: { on: { ruins: 3, graves: 4, low: 1 }, does: { feed: 1 } }, // spawned in dead cities, and at the graveyards of the upper dream
  gnorri: { on: { shore: 5, low: 2 }, does: { feed: 1, cross: 1 } }, // builders in the twilight sea
  being_of_ib: { on: { shore: 4, low: 2.5, ruins: 1.5 }, does: { watch: 1, cross: 2 } }, // the grey stone city by the still lake
  gug: { on: { stones: 3, open: 1 }, does: { watch: 1 } },
  shantak: { on: { high: 4, open: 2 }, does: { watch: 1 } },
  // Beyond
  venusian_man_lizard: { on: { wood: 1, open: 1.5, road: 1.5, stones: 1 }, does: { watch: 2, cross: 2 } }, // in the open mud, at their distance, waving
  yekubian: { on: { stones: 2.5, open: 1.5 }, does: { watch: 1, cross: 1 }, pack: true }, // about the cube on its pillar
};
