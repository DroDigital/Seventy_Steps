/**
 * The afflictions in the demo's own build of the sources (`vitest --mode demo`): every one of them and every weapon oil is whole, Dr. Muñoz keeps his
 * room as cold as in the game, and no realm the demo has not is named among the cold ones.
 */

import { describe, expect, it } from 'vitest';
import { AFFLICTION_IDS } from '../../src/data/afflictions.ts';
import { BLADE_OIL_IDS } from '../../src/data/bladeOils.ts';
import { BLOW_AFFLICTIONS } from '../../src/data/blowAfflictions.ts';
import { COLD } from '../../src/data/placeAfflictions.ts';
import { WARES } from '../../src/data/wares.ts';
import { coldOn } from '../../src/systems/cold.ts';
import { createWorldGame } from '../../src/systems/game.ts';
import { worldLayout } from '../../src/world/placements.ts';
import { goTo } from '../worldHelpers.ts';

describe("the demo's afflictions", () => {
  it('has the five oils, each sold by somebody, and blows for every affliction', () => {
    for (const id of BLADE_OIL_IDS) expect(WARES[id], id).toBeDefined();
    const kinds = new Set([...BLOW_AFFLICTIONS.values()].map((a) => a.kind));
    expect([...kinds].sort()).toEqual([...AFFLICTION_IDS].sort());
  });

  it("is as cold in Dr. Muñoz's room as the game is, and names no land it has not", () => {
    expect(Object.keys(COLD.realms)).toEqual([]);
    const g = createWorldGame();
    const room = worldLayout().dungeons.find(({ layout }) => layout.def.id === 'munoz_rooms')!.layout.rooms.find((r) => r.def.boss)!;
    goTo(g, room.x, room.z);
    expect(coldOn(g, g.player.id)).toBeGreaterThan(0.5);
  });
});
