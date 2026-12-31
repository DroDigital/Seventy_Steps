/** The rain (2026-12-31; docs/RAIN.md): what the processor has of it. What the graphics card draws: tests/rainWebGL.test.ts. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { RAIN, RINGS } from '../src/data/rainTuning';
import type { Particles } from '../src/render/particles';
import { CellField } from '../src/render/rainPass';
import { rainState } from '../src/render/rainState';
import { createWeatherFx } from '../src/render/weather';
import { worldUniforms } from '../src/render/worldMaterial';
import { createWorldGame } from '../src/systems/game';
import { isRoofed, openingsOf } from '../src/world/openings';
import { worldLayout } from '../src/world/placements';

describe('the cells the drops land in', () => {
  it('asks the ground only of the cells that come in sight, a few a frame, each of the world\'s cells once', () => {
    const field = new CellField(6);
    const asked: string[] = [];
    const tell = (_: number, i: number, j: number): void => void asked.push(`${i},${j}`);
    let frames = 0;
    while (field.update(0, 0, 10, tell) > 0) expect(++frames).toBeLessThan(10);
    expect(asked).toHaveLength(36);
    expect(new Set(asked).size).toBe(36);
    expect(field.update(0, 0, 10, tell)).toBe(0); // standing still costs nothing
    asked.length = 0;
    field.update(1, 0, 99, tell);
    expect(asked).toHaveLength(6); // one column on
    asked.length = 0;
    field.update(-1000, 400, 99, tell); // a journey
    expect(asked).toHaveLength(36);
    field.clear();
    expect(field.update(-1000, 400, 99, tell)).toBe(36);
  });

  it('are the puddles\' own rings\' cells: a drop that is seen to land is one that rings', () => {
    for (const k of RAIN.land.grids) expect(RINGS.layers[k]).toBeDefined();
  });

  it('keep each ring whole inside its cell', () => {
    for (const l of RINGS.layers) expect(l.reach).toBeLessThan(0.5);
  });
});

describe('the weather\'s word to the rain', () => {
  const sky = (kind: 'rain' | 'storm' | 'gale' | 'clear', region = 'arkham') => {
    const g = createWorldGame();
    g.overworld!.region = region;
    const fx = createWeatherFx(new THREE.Scene(), g, { spawn: () => {} } as unknown as Particles);
    Object.assign(g.overworld!.weather, { kind, want: kind, amount: kind === 'clear' ? 0 : 1 });
    const camera = new THREE.PerspectiveCamera();
    let t = 0;
    return (seconds: number, hidden = false, under = hidden) => {
      for (let i = 0; i < seconds * 60; i++) fx.update(camera, (t += 1 / 60), hidden, under);
      return { fall: rainState.fall, rings: worldUniforms.uRain.value as number, wet: worldUniforms.uWet.value as number };
    };
  };

  it('falls out of doors still, seen from within through a doorway, and rings nothing on the floor there', () => {
    const run = sky('rain');
    expect(run(8)).toMatchObject({ fall: 1 });
    const within = run(4, false, true);
    expect(within.fall).toBe(1);
    expect(within.rings).toBeLessThan(0.02);
    expect(run(1, true).fall).toBe(0); // and deep under a roof there is none to see
  });

  it('rings stop with the rain, though the ground is wet for long after', () => {
    const g = createWorldGame();
    const fx = createWeatherFx(new THREE.Scene(), g, { spawn: () => {} } as unknown as Particles);
    const camera = new THREE.PerspectiveCamera();
    const w = g.overworld!.weather;
    Object.assign(w, { kind: 'rain', want: 'rain', amount: 1 });
    let t = 0;
    for (let i = 0; i < 600; i++) fx.update(camera, (t += 1 / 60), false);
    Object.assign(w, { kind: 'clear', want: 'clear', amount: 0 });
    for (let i = 0; i < 60; i++) fx.update(camera, (t += 1 / 60), false);
    expect(worldUniforms.uRain.value).toBe(0);
    expect(rainState.fall).toBe(0);
    expect(worldUniforms.uWet.value).toBeGreaterThan(0.6);
  });

  it('lands on nothing under a dungeon\'s roof, nor on the roof, which is seen from within alone; and lands before its door', () => {
    createWeatherFx(new THREE.Scene(), createWorldGame(), { spawn: () => {} } as unknown as Particles);
    const land = rainState.land!;
    let before = 0;
    for (const { layout } of worldLayout().dungeons) {
      for (const r of layout.rooms) {
        if (isRoofed(layout, r)) expect(land((r.rect.x0 + r.rect.x1) / 2, (r.rect.z0 + r.rect.z1) / 2), `${layout.def.id}/${r.def.id}`).toBeNull();
      }
      for (const o of openingsOf(layout)) before += land(o.x - o.ix * 4, o.z - o.iz * 4) ? 1 : 0;
    }
    expect(before).toBeGreaterThan(10);
  });

  it('is none where snow or sand is what falls', () => {
    for (const region of ['mountains', 'pnakotus']) expect(sky('storm', region)(3), region).toMatchObject({ fall: 0, rings: 0 });
  });
});
