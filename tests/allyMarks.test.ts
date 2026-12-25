/**
 * What comes down on the ground an ally marks (2026-12-24, Phase 21b): the clan's leap (render/clanCats.ts) and the ghouls' javelins
 * (render/fallenJavelins.ts). Each is where it strikes on the frame its mark does, has come from somewhere, and is gone again.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { MarkLook } from '../src/data/moves';
import { CLAN, createClanCats, leapAt } from '../src/render/clanCats';
import { createFallenJavelins, FALLEN_JAVELIN, javelinAt } from '../src/render/fallenJavelins';
import { clanAtlas, CLAN_COATS, LEAP_FRAMES } from '../src/render/sprites/clanCats';
import { CRITTER_CELL } from '../src/render/sprites/critters';
import type { Game } from '../src/systems/components';

function marked(look: MarkLook, delay: number, ids: readonly number[]): Game {
  const mark = new Map(ids.map((id) => [id, { look, delay, owner: 1, radius: 0.7 }]));
  const transform = new Map([1, ...ids].map((id) => [id, { pos: { x: id, y: 0, z: 2 } }]));
  return { frame: 0, ecs: { c: { mark, transform, creature: new Map(), model: new Map() } }, world: { ground: () => 0 } } as unknown as Game;
}

describe('the clan at a throat', () => {
  it('comes from beyond the ring, is at throat height as its mark strikes, and is gone after', () => {
    expect(leapAt(-CLAN.before).along).toBeLessThan(-3);
    expect(leapAt(-CLAN.before).seen).toBe(0);
    expect(leapAt(0)).toEqual({ along: 0, up: CLAN.throat, seen: 1 });
    expect(leapAt(CLAN.after).up).toBeCloseTo(0);
    expect(leapAt(CLAN.after).seen).toBe(0);
  });

  it('draws two frames for each of its five coats, inside their cells', () => {
    const { data, width, height } = clanAtlas();
    expect([width, height]).toEqual([CLAN_COATS.length * LEAP_FRAMES * CRITTER_CELL, CRITTER_CELL]);
    for (let cell = 0; cell < CLAN_COATS.length * LEAP_FRAMES; cell++) {
      let drawn = 0;
      for (let y = 0; y < CRITTER_CELL; y++) for (let x = 0; x < CRITTER_CELL; x++) if (data[(y * width + cell * CRITTER_CELL + x) * 4 + 3]) drawn++;
      expect(drawn, `cell ${cell}`).toBeGreaterThan(50);
    }
  });

  it('sends one cat for each mark, and none for another look of marked ground', () => {
    const g = marked('cats', 10, [5, 6, 7]);
    const clan = createClanCats(new THREE.Scene(), g);
    clan.update(new THREE.PerspectiveCamera(), 0);
    expect(clan.count()).toBe(3);
    g.ecs.c.mark.clear();
    clan.update(new THREE.PerspectiveCamera(), 0); // struck: they go on over
    expect(clan.count()).toBe(3);
    (g as { frame: number }).frame = CLAN.after + 1;
    clan.update(new THREE.PerspectiveCamera(), 0);
    expect(clan.count()).toBe(0);
    const other = createClanCats(new THREE.Scene(), marked('stone', 10, [5]));
    other.update(new THREE.PerspectiveCamera(), 0);
    expect(other.count()).toBe(0);
  });
});

describe('javelins out of the dark', () => {
  it('fall to their mark, stand shivering and sink', () => {
    expect(javelinAt(-FALLEN_JAVELIN.falls).back).toBeGreaterThan(5);
    expect(javelinAt(0)).toEqual({ back: 0, sunk: 0, shiver: 0 });
    expect(Math.abs(javelinAt(2).shiver)).toBeGreaterThan(Math.abs(javelinAt(60).shiver));
    expect(javelinAt(FALLEN_JAVELIN.stands + FALLEN_JAVELIN.sinks).sunk).toBe(1);
  });

  it('fall one for each mark, and are cleared away', () => {
    const g = marked('javelin', 4, [5, 6]);
    const fallen = createFallenJavelins(new THREE.Scene(), g);
    fallen.update(0);
    expect(fallen.count()).toBe(2);
    g.ecs.c.mark.clear();
    fallen.update(0);
    (g as { frame: number }).frame = FALLEN_JAVELIN.stands + FALLEN_JAVELIN.sinks + 1;
    fallen.update(0);
    expect(fallen.count()).toBe(0);
  });
});
