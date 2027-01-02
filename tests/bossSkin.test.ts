/**
 * Every great adversary's drawn skin held against the parts it holds the investigator off with (docs/BOSS_SOLID.md; the author, 2026-12-31: "Every part of the boss should have collision, so the
 * investigator can't clip through"): as it stands, comes up to him, makes each blow of each of its phases and reels. Nowhere at his height is there skin that he could stand in for want of a part
 * beneath it, and nowhere is he stopped by the air before it. The parts are fitted to the skin as the hurt shape is baked (tools/creatures/body_fit.mjs); this reads the finished body as it is
 * played, its cloth, its feet and its swellings where the life laid over its clips has them, and knows nothing of how they came to lie there (tests/skinMeasure.ts). What is no body to
 * be met is named, with why, in data/hurt/policy.ts (`LOOSE`); what falls short all the same is named here. An audit: some fifty bodies, each looked at in every blow.
 */

import { describe, expect, it } from 'vitest';
import { LOOSE } from '../src/data/hurt/policy';
import { capsulesOf } from '../src/render/models/bodyCapsules';
import { loadedOf } from './lifeRig';
import { skinOf, STATES } from './skinMeasure';
import { FIGHTS } from './solidMeasure';

/** Of the skin at his height, as much as may lie bare in any state; and the metres of air he may be stopped by, on half the sides and on nine in ten. */
const HELD = { bare: 0.01, half: 0.15, most: 0.35, sunk: 0.05 } as const;

/** Those that fall short of it, in what, and why it is let be. */
const SHORT: Readonly<Record<string, Partial<Record<keyof typeof HELD, number>> & { why: string }>> = {
  azathoth: { most: 0.65, why: 'its rim, as broad as a hall, folds over upon itself in a blow as it never does at rest: on a tenth of its sides he is stopped two feet short of it, and on half of them nowhere' },
};

const looseOf = (model: string): readonly string[] => LOOSE[model]?.parts ?? [];
/** Those with a body: the Colour is a light, and is met as a round (data/hurt/policy.ts). */
const BODIES = FIGHTS.filter(({ key }) => key !== 'colour_out_of_space').map(({ key }) => key);

describe('a great adversary is solid where its skin is drawn, and nowhere else', () => {
  it.each(BODIES)('%s', (key) => {
    const may = { ...HELD, ...SHORT[key] };
    const skin = skinOf(key, looseOf);
    const all = STATES.flatMap((state) => skin[state] ?? []);
    if (SHORT[key]) expect(all.some((s) => s.bare > HELD.bare || s.air[0] > HELD.half || s.air[1] > HELD.most || s.sunk > HELD.sunk), `${key} is said to fall short, and does not any more: take it out of SHORT`).toBe(true);
    for (const state of STATES) {
      const s = skin[state];
      if (!s) continue;
      expect(s.bare, `${state}: ${(s.bare * 100).toFixed(1)}% of its skin at his height has no part beneath it: ${s.where}`).toBeLessThanOrEqual(may.bare);
      expect(s.air[0], `${state}: metres of air before it on half its sides; most before ${s.before}`).toBeLessThanOrEqual(may.half);
      expect(s.air[1], `${state}: metres of air before it on a tenth of its sides; most before ${s.before}`).toBeLessThanOrEqual(may.most);
      expect(s.sunk, `${state}: the share of its sides where it is drawn more than a fifth of a metre within him`).toBeLessThanOrEqual(may.sunk);
    }
  }, 240_000);

  it('and what is said to need no part, and to fall short, is there and does', () => {
    for (const [id, { parts }] of Object.entries(LOOSE)) {
      const model = loadedOf(id);
      const { part } = capsulesOf(model);
      for (const name of parts) {
        const at = model.parts.findIndex((p) => p.name === name);
        expect(at, `${id} has no part ${name}`).toBeGreaterThanOrEqual(0);
        expect(model.parts[at].capsules.length === part.filter((p) => p === at).length, `${id}: ${name} is loose, and the bake filled it`).toBe(true);
      }
    }
    for (const key of Object.keys(SHORT)) expect(BODIES, key).toContain(key);
  });
});
