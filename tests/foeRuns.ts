/**
 * The ordinary enemies' fights the bands are measured on (docs/REBALANCE.md): each creature alone and, where the world stands it so, three
 * at once, in the first realm a person meets it in and in the hardest it lives in, at the standing they have halfway through that realm's ring.
 * One that flies only in some realms (`fliesIn`: the Mi-Go on Yuggoth) is fought in the air of those too.
 */

import { ENTITIES, type Variant } from '../src/data/registry';
import { capFor, landScale, pressOf } from '../src/data/regionPress';
import { bosses, kitAt } from './bandRuns';
import { RINGS } from './balanceModel';
import { foeFight, PERSONAS, type Kit, type Outcome, type PersonaId, type Road, type Tried } from './personas';

export interface FoePlace {
  key: string; // id[#variant]@region x count
  id: string;
  variant?: Variant;
  tier: string;
  region: string;
  ring: number;
  land: number;
  count: number;
  kit: Kit;
  flies: boolean; // in this realm it flies, and on the ground of the others it walks
}

/** What a person carries halfway through each ring: what they bring to the middle one of its horrors. */
export function ringKit(ring: number): Kit {
  const here = bosses().filter((s) => RINGS[ring].some((r) => ENTITIES.find((e) => e.id === s.id)!.regions.includes(r)) && ringOf(ENTITIES.find((e) => e.id === s.id)!.regions) === ring);
  const list = here.length ? here : bosses().slice(0, 1);
  return kitAt(list[Math.floor(list.length / 2)], 'standing');
}

const ringOf = (regions: readonly string[]): number => RINGS.findIndex((r) => regions.some((x) => r.includes(x)));

/** Those met three together somewhere (the world's plan: nine in ten of their posts have no more of their kind within a call). */
const PACK = new Set(
  'albino_penguin being_from_beyond being_of_ib cthulhu_cultist deep_one elder_thing exham_troglodyte ghoul gnoph_keh gnorri gyaa_yothn hybrid_mummy innsmouth_hybrid kn_yan_dweller man_of_leng martense_degenerate mi_go nameless_city_reptile night_gaunt rat_swarm reanimated_corpse serpent_man thousand_young venusian_man_lizard wamp winged_hybrid yekubian yithian zoog child_of_yig'.split(' '),
);
export const HARMLESS = new Set(['albino_penguin']);

export function foePlaces(): FoePlace[] {
  const out: FoePlace[] = [];
  for (const e of ENTITIES) {
    if (!['lesser', 'greater'].includes(e.tier) || HARMLESS.has(e.id) || e.bossScript) continue;
    const lands = e.regions.filter((r) => RINGS.some((x) => x.includes(r))).sort((a, b) => pressOf(a) - pressOf(b));
    if (!lands.length) continue;
    const at = [...new Set([lands[0], lands[lands.length - 1], ...(e.fliesIn ?? [])])];
    for (const region of at) {
      const ring = RINGS.findIndex((r) => r.includes(region));
      const land = landScale(e.regions, region, e.tier, capFor(e.id, e.tier));
      for (const count of PACK.has(e.id) ? [1, 3] : [1]) out.push({ key: `${e.id}@${region}${count > 1 ? ` x${count}` : ''}`, id: e.id, tier: e.tier, region, ring, land, count, kit: ringKit(ring), flies: !!e.fliesIn?.includes(region) });
    }
  }
  return out;
}

export function measureFoe(f: FoePlace, who: PersonaId, fights: number, from = 0, tried?: Tried, road?: Road): Outcome[] {
  return Array.from({ length: fights }, (_, i) => foeFight({ id: f.id, variant: f.variant, kit: f.kit, persona: PERSONAS[who], seed: from + i, count: f.count, land: f.land, flies: f.flies, frames: 60 * 180, tried, road }));
}
