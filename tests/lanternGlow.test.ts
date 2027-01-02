/** The light each oil gives (2026-12-28; docs/LANTERN.md "The light"): as bright as the wick's own, of no anomaly's hue, told from the others on plain ground, and as far under a roof as what it does there. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { LANTERN_FRIEZE, LANTERN_LIGHTS, LANTERN_POOL } from '../src/data/lanternLook';
import { LANTERN_OIL_IDS, LANTERN_OILS, LANTERN_WORK, type LanternOilId } from '../src/data/lanternOils';
import { LOOKS } from '../src/data/looks';
import { FX, HDR, LANTERN } from '../src/data/tuning';
import { createDungeonLantern } from '../src/render/dungeonLantern';
import { easeLight, lightOf, PLAIN_POOL, type PoolLight } from '../src/render/lanternPool';
import { ANOMALY_HUES, luma, rgbToHsv, type Rgb } from '../src/render/palette';
import { toneScale } from '../src/render/shaders/tone';
import { worldUniforms as u } from '../src/render/worldMaterial';
import { createGame } from '../src/systems/game';
import { carriedBy, reachOf } from '../src/systems/lanternLight';
import { fillLantern } from '../src/systems/lanternOil';
import { worldLayout } from '../src/world/placements';
import { MATTER, PLAIN, tintOff } from './litMatter';

const OILS: readonly (LanternOilId | null)[] = [null, ...LANTERN_OIL_IDS];
const named = (oil: LanternOilId | null): string => oil ?? 'plain';
/** The light `away` metres from the flame, as shaders/lanternPool.ts mixes it: 0 by it, 1 at the rim. */
const at = (l: PoolLight, rim: number): Rgb => l.near.map((v, i) => v * (1 + (l.far[i]! - 1) * rim)) as unknown as Rgb;
/** A matter in that light, a step or two off, under a night's sky; as it is shown: in its own colours. */
const on = (matter: Rgb, light: Rgb, level = 0.7): Rgb => {
  const c = matter.map((v, i) => v * light[i]! * level) as unknown as Rgb;
  const k = toneScale(Math.max(...c));
  return c.map((v) => v * k) as unknown as Rgb;
};

describe('the light an oil gives', () => {
  it('is the lantern\'s own while no oil burns, to the last digit', () => {
    expect(lightOf(null)).toBe(PLAIN_POOL);
    PLAIN_POOL.near.forEach((v, i) => expect(v).toBeCloseTo(LANTERN.color[i]!, 10));
    expect(PLAIN_POOL).toMatchObject({ casts: 1, soft: 1, frieze: 0, special: 0 });
  });

  it('is as bright as the wick\'s own, by the flame and at the rim, times what the oil is said to give', () => {
    for (const oil of OILS) {
      const l = lightOf(oil), { gain } = LANTERN_LIGHTS[oil ?? 'plain'];
      for (const rim of [0, 0.5, 1]) expect(luma(at(l, rim)) / luma(LANTERN.color as Rgb), `${named(oil)} at ${rim}`).toBeCloseTo(gain, 2);
      expect(gain, named(oil)).toBeGreaterThan(0.85);
      expect(gain, named(oil)).toBeLessThan(1.15);
      expect(LANTERN.intensity * gain * toneScale(LANTERN.intensity * gain), 'it never burns out what it lies on').toBeLessThan(HDR.white[1]);
      expect(Math.min(...at(l, 1))).toBeGreaterThan(0.1);
    }
  });

  it('never reads as an anomaly\'s, by the flame or at the rim, on anything pale', () => {
    const gap = (a: number, b: number): number => Math.min(Math.abs(a - b), 1 - Math.abs(a - b));
    for (const oil of OILS) for (const rim of [0, 1]) for (const [matter, c] of [['itself', [1, 1, 1] as Rgb], ...Object.entries(PLAIN)] as [string, Rgb][]) {
      const lies = on(c, at(lightOf(oil), rim));
      const [h, s, v] = rgbToHsv(lies);
      const taken = s > FX.minSaturation && v > 0.08 && ANOMALY_HUES.some((a) => gap(h, a) < 0.1);
      expect(taken, `${named(oil)} on ${matter}, ${rim ? 'at the rim' : 'by the flame'}: ${lies.map((x) => x.toFixed(2))}`).toBe(false);
    }
  });

  it('is told from the others where it lies on stone, and turns to an ember\'s as it goes, but the two that are no healthy flame\'s', () => {
    const lies = OILS.map((oil) => [named(oil), on(MATTER.stone!, at(lightOf(oil), 0.4))] as const);
    for (const [i, [a, p]] of lies.entries()) for (const [b, q] of lies.slice(i + 1)) {
      const least = [a, b].includes('plain') && [a, b].some((x) => x === 'sanctuary' || x === 'dothur') ? 0.008 : 0.012; // (an altar's light and a torch's are near kin to a wick's: their flames tell them)
      expect(tintOff(p, q), `${a} and ${b}`).toBeGreaterThan(least);
    }
    for (const oil of OILS) {
      const [r, , b] = at(lightOf(oil), 0), [r1, , b1] = at(lightOf(oil), 1);
      if (oil === 'river' || oil === 'ghazi') continue;
      expect(r / b, named(oil)).toBeGreaterThan(1.3);
      expect(r1 / b1, `${named(oil)}, at the rim`).toBeGreaterThan(r / b);
    }
    const [river, ghazi] = [at(lightOf('river'), 0), at(lightOf('ghazi'), 0)];
    expect(river[1]).toBe(Math.max(...river));
    expect(ghazi[2]).toBe(Math.max(...ghazi));
  });

  it('throws the shadows its tale gives it: the river\'s none, petrol\'s the hardest; and one oil alone shows a procession', () => {
    expect(lightOf('river').casts).toBe(0);
    for (const oil of OILS) if (oil !== 'river') expect(lightOf(oil).casts, named(oil)).toBeGreaterThanOrEqual(1);
    expect(lightOf('petrol').soft).toBe(Math.min(...OILS.map((oil) => lightOf(oil).soft)));
    expect(OILS.filter((oil) => lightOf(oil).frieze > 0)).toEqual(['dothur']);
  });

  it('eases from one to the next, every part of it between the two', () => {
    const [a, b] = [lightOf(null), lightOf('dothur')], half = easeLight(a, b, 0.5);
    for (const key of ['near', 'far'] as const) half[key].forEach((v, i) => expect(v).toBeCloseTo((a[key][i]! + b[key][i]!) / 2, 10));
    for (const key of ['range', 'casts', 'soft', 'frieze', 'special'] as const) expect(half[key]).toBeCloseTo((a[key] + b[key]) / 2, 10);
    expect(easeLight(a, b, 1)).toBe(b);
  });
});

describe('how far it holds', () => {
  const foyer = worldLayout().dungeons.find((d) => d.layout.def.id === 'library')!.layout.rooms[0]!;
  const inside = { x: foyer.x, y: foyer.level, z: foyer.z };
  /** The lantern's light where he stands in the unlit foyer. */
  const under = (special: boolean, range: number = LANTERN.range): { range: number; bright: number } => {
    for (const lamp of u.uLamps.value) lamp.setScalar(0);
    u.uLanternColor.value.set(...LANTERN.color).multiplyScalar(LANTERN.intensity);
    u.uLanternRange.value = range;
    createDungeonLantern()(0, inside, special);
    return { range: u.uLanternRange.value, bright: u.uLanternColor.value.dot(new THREE.Vector3(0.2126, 0.7152, 0.0722)) };
  };

  /** How much of a light is left so far from the flame, as every shader has it (shaders/common.ts `lanternFalloff`). */
  const falls = (d: number, range: number): number => Math.max(0, 1 - (d / range) ** 4) ** 2 / (1 + LANTERN.decay * d * d);

  it('is as far as what the oil does, in the open and under a roof: there still, and soon gone past it', () => {
    const [plain, oiled] = [under(false), under(true)];
    expect(oiled.range).toBeGreaterThan(plain.range * 1.2);
    expect(oiled.bright).toBeGreaterThan(plain.bright * 1.2);
    expect(lightOf(null).range).toBe(LANTERN.range);
    for (const id of LANTERN_OIL_IDS) {
      const { reach } = LANTERN_OILS[id], open = lightOf(id).range, room = under(true, open).range;
      expect(open, id).toBeCloseTo(reach * LANTERN_POOL.past, 10);
      for (const [where, range] of [['in the open', open], ['in a room', room]] as const) {
        expect(falls(reach, range), `${id}, ${where}: seen where it still works`).toBeGreaterThan(0.018);
        expect(falls(reach, range), `${id}, ${where}: and near its end there`).toBeLessThan(falls(reach * 0.6, range) * 0.35);
        expect(range - reach, `${id}, ${where}: nothing of it a stride and a half past that`).toBeLessThan(1.6);
      }
    }
    expect(Math.max(...LANTERN_OIL_IDS.map((id) => lightOf(id).range)), 'the night stays dark').toBeLessThanOrEqual(9);
  });

  it('it draws in by as much as what the oil does as that fails, and the lens and the darkness move both alike', () => {
    const g = createGame();
    const flask = LANTERN_OILS.sanctuary.seconds * 60;
    const both = (): number[] => [reachOf(g) * LANTERN_POOL.past, lightOf('sanctuary', g.player.lantern.left / flask).range * carriedBy(g)];
    fillLantern(g, 'sanctuary');
    const [whole] = both();
    for (const seconds of [60, LANTERN_WORK.wanes, 4, 1, 0.1]) {
      g.player.lantern.left = seconds * 60;
      const [works, shines] = both();
      expect(shines, `${seconds} s left`).toBeCloseTo(works!, 10);
    }
    expect(both()[0]).toBeLessThan(whole! * 0.5);
    g.player.lantern.left = flask;
    g.reality.darkness = 1;
    expect(both()[0]).toBeLessThan(whole! * 0.6);
    expect(both()[1]).toBeCloseTo(both()[0]!, 10);
  });

  it('the procession walks within it, taller than no man and never at his feet', () => {
    expect(LANTERN_FRIEZE.near[0]).toBeGreaterThan(0.5);
    expect(LANTERN_FRIEZE.far[1], 'a share of the way to where the light ends').toBeLessThan(1);
    expect(LANTERN_FRIEZE.tall).toBeGreaterThan(1.6);
    expect(LANTERN_FRIEZE.tall).toBeLessThan(1.95);
  });
});

describe('it, in each realm', () => {
  it('lies on ground of the realm\'s night without a colour the night there hasn\'t: every realm\'s own sky is left where the lantern does not reach', () => {
    for (const [id, look] of Object.entries(LOOKS)) {
      const cold = MATTER.stone!.map((v, i) => v * look.ambient[i]! * 0.4) as unknown as Rgb;
      for (const oil of OILS) {
        const lies = on(MATTER.stone!, at(lightOf(oil), 0.2)), both = cold.map((v, i) => v + lies[i]!) as unknown as Rgb;
        expect(Math.max(...both), `${id}: ${named(oil)}`).toBeLessThan(1);
        expect(luma(both) / luma(cold), `${id}: ${named(oil)} is a light in its dark`).toBeGreaterThan(1.8);
      }
    }
  });
});
