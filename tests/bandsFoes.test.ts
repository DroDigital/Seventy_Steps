/** The ordinary enemies fought by three players where each is first met and where it is hardest, and held to their bands (docs/REBALANCE.md; bands.ts). */

import { describe, expect, it } from 'vitest';
import { VERMIN_PRESS } from '../src/data/regionPress';
import { tally } from './bandRuns';
import { barsOf, COMMON, COMMON_EACH } from './bands';
import { foePlaces, measureFoe } from './foeRuns';
import type { PersonaId } from './personas';

const FIGHTS = 12;
const TIMEOUT = 240_000; // ms: one creature's fights, on a slow machine
const WHO: readonly PersonaId[] = ['masher', 'learner', 'adept'];

interface Row {
  tier: 'lesser' | 'greater';
  pack: 'alone' | 'three';
  who: PersonaId;
  bars: number;
}

describe('the ordinary enemies, fought by three players', () => {
  const all: Row[] = [];
  const places = foePlaces().filter((f) => !VERMIN_PRESS.has(f.id));

  it.each([...new Set(places.map((f) => f.id))])('%s', (id) => {
    const out: string[] = [];
    for (const f of places.filter((x) => x.id === id)) {
      const [tier, pack] = [f.tier as Row['tier'], f.count > 1 ? ('three' as const) : ('alone' as const)];
      for (const who of WHO) {
        const bars = barsOf(tally(f.key, who, 'standing', measureFoe(f, who, FIGHTS)));
        all.push({ tier, pack, who, bars });
        const band = COMMON_EACH[tier][pack]?.[who];
        if (band && (bars < band[0] || bars > band[1])) out.push(`${f.key}, the ${who}: ${bars.toFixed(2)} bars, of ${band.join(' to ')}`);
      }
    }
    expect(out).toEqual([]);
  }, TIMEOUT);

  it('cost what the plan says, each rank as a whole', () => {
    const out: string[] = [];
    for (const [tier, packs] of Object.entries(COMMON)) {
      for (const [pack, bands] of Object.entries(packs)) {
        for (const who of WHO) {
          const rows = all.filter((r) => r.tier === tier && r.pack === pack && r.who === who);
          const bars = rows.reduce((n, r) => n + r.bars, 0) / rows.length;
          if (!(bars >= bands[who][0] && bars <= bands[who][1])) out.push(`${tier}, ${pack}, the ${who}: ${bars.toFixed(2)} bars, of ${bands[who].join(' to ')}`);
        }
      }
    }
    expect(out).toEqual([]);
  });
});
