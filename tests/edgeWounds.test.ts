// The wounds a weapon's edge opens (2027-01-02, asked: "bleeding should be induced by sharp weapons, with varying probabilities based on the weapon type"): systems/edgeWounds.ts.
import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { WEAPON_IDS, WEAPONS, WOUND, type WeaponId } from '../src/data/weapons';
import { edgeWound, woundOf } from '../src/systems/edgeWounds';
import type { GameEvents } from '../src/systems/components';
import { temperOf } from '../src/systems/affinity';
import { createGame } from '../src/systems/game';
import { ENTITIES } from '../src/data/registry';
import { place, press, scriptedGame, steps } from './helpers';

const always = (): number => 0;
const never = (): number => 0.999;

describe('the wounds a weapon opens', () => {
  it('come as often as the weapon is keen and its edge draws: most of the razor, then the cutlass, the axe, the sword-cane, the espada', () => {
    const order: WeaponId[] = ['razor', 'cutlass', 'axe', 'cane', 'rapier'];
    expect([...WEAPON_IDS].sort()).toEqual([...order].sort());
    for (let i = 1; i < order.length; i++) expect(WEAPONS[order[i - 1]].wound.chance, order[i]).toBeGreaterThan(WEAPONS[order[i]].wound.chance);
    expect(Math.max(...WEAPON_IDS.map((w) => WEAPONS[w].wound.load))).toBe(WEAPONS.axe.wound.load); // the widest
    for (const w of WEAPON_IDS) {
      expect(woundOf(w, true).chance, w).toBeCloseTo(woundOf(w, false).chance * WOUND.heavy.chance, 9);
      expect(woundOf(w, true).load, w).toBeGreaterThan(woundOf(w, false).load);
      expect(woundOf(w, true).load, `${w}: none brings it on alone`).toBeLessThan(75);
    }
  });

  it('fall by chance, on the stream that deals the critical strikes, and always where the blow is sure', () => {
    const { g, deepOne } = scriptedGame();
    expect(edgeWound(g, deepOne, 'razor', 'light1', true)).toBeUndefined(); // (a game without that stream opens none)
    g.luck = createRng(11);
    for (const w of WEAPON_IDS) for (const move of ['light1', 'heavy1']) {
      let opened = 0;
      for (let i = 0; i < 3000; i++) if (edgeWound(g, deepOne, w, move, false)) opened++;
      expect(Math.abs(opened / 3000 - woundOf(w, move === 'heavy1').chance), `${w} ${move}`).toBeLessThan(0.035);
    }
    g.luck = never;
    expect(edgeWound(g, deepOne, 'cane', 'light1', false)).toBeUndefined();
    expect(edgeWound(g, deepOne, 'cane', 'light1', true)).toEqual({ kind: 'bleed', load: WEAPONS.cane.wound.load });
  });

  it('are none in what has no blood', () => {
    const dry = ENTITIES.find((e) => e.immune?.includes('bleed') && e.tier !== 'ally')!;
    const g = createGame({ creature: dry.id });
    const foe = [...g.ecs.c.model].find(([, m]) => m === `creature:${dry.id}`)![0];
    g.luck = always;
    expect(temperOf(g, foe, 'bleed')).toBe('immune');
    expect(edgeWound(g, foe, 'razor', 'light1', true)).toBeUndefined();
  });

  it('fill the gauge of whoever is cut, blow by blow, until it bleeds', () => {
    const { g, deepOne } = scriptedGame();
    const seen: GameEvents['Hit'][] = [];
    let bled = 0;
    g.events.on('Hit', (e) => void (e.target === deepOne && seen.push(e)));
    g.events.on('Afflicted', (e) => void (e.entity === deepOne && e.kind === 'bleed' && bled++));
    g.ecs.c.health.get(deepOne)!.hp = g.ecs.c.health.get(deepOne)!.max = 1e6;
    g.ecs.c.brain.delete(deepOne);
    g.luck = () => 0.2; // (under the cane's chance of a wound, and over that of a critical strike)
    const cut = (): void => {
      g.ecs.c.stamina.get(g.player.id)!.value = 1e6;
      const me = g.ecs.c.transform.get(g.player.id)!;
      place(g, deepOne, me.pos.x + Math.sin(me.yaw) * 1.3, me.pos.z + Math.cos(me.yaw) * 1.3, me.yaw + Math.PI);
      steps(g, 1, press('light'));
      steps(g, 40);
    };
    cut();
    expect(seen.length).toBe(1);
    expect(seen[0].wound).toBe(true);
    expect(g.ecs.c.ail.get(deepOne)!.load.bleed).toBeGreaterThan(20);
    for (let i = 0; i < 6 && !bled; i++) cut();
    expect(bled).toBe(1);
    expect(seen.length).toBeLessThan(6);
  });
});
