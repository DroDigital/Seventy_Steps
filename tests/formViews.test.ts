/**
 * The bodiless plan (docs/CREATURE_MODELS.md "The formats": `form`; docs/creature_models/moon_bog_wraith.md): its ribbons laid out
 * as strips from the file (render/models/formRibbons.ts), and what it has beside them (formViews.ts): a blow parts its veils where it
 * passed and they close again, nothing cut and nothing bled; no light of its own (2026-12-04: its tale gives it none); and all of it gone up as mist when it dies.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/systems/components';
import { FORM_FX } from '../src/data/formTuning';
import { SKIN_WOUNDS } from '../src/render/shaders/skin';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { formOf, hasVeils, isForm } from '../src/render/models/formRibbons';
import { createFormViews, type FormDraw } from '../src/render/models/formViews';
import { boneMatrices, createPose, createScratch } from '../src/render/models/modelPose';
import type { Particles } from '../src/render/particles';
import type { Look } from '../src/render/creatureLook';

const load = (id: string): CreatureModel => {
  const bytes = readFileSync(join(__dirname, '..', 'public', 'creatures', 'models', `${id}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
};
const model = load('moon_bog_wraith');

describe('the bodiless plan', () => {
  it('a form is strips of rows of two points, each on its bones, with its veil, how far along and a seed', () => {
    expect(isForm(model)).toBe(true);
    expect(model.lods).toHaveLength(0);
    const laid = formOf(model);
    const ribs = (model.meta.form as { ribbons: { rows: number }[] }).ribbons;
    expect(laid.ribbons).toBe(ribs.length);
    expect(laid.lod.verts).toBe(ribs.reduce((s, r) => s + r.rows * 2, 0));
    expect(laid.lod.tris).toBe(ribs.reduce((s, r) => s + (r.rows - 1) * 2, 0));
    for (let i = 0; i < laid.lod.index.length; i++) expect(laid.lod.index[i]).toBeLessThan(laid.lod.verts);
    for (let v = 0; v < laid.lod.verts; v++) {
      const [veil, along, seed] = laid.form.subarray(v * 3, v * 3 + 3);
      expect(veil).toBeGreaterThanOrEqual(0);
      expect(veil).toBeLessThanOrEqual(1);
      expect(along).toBeGreaterThanOrEqual(0);
      expect(along).toBeLessThanOrEqual(1);
      expect(seed).toBeLessThan(1);
    }
    expect(laid.tips.length, 'its hems and sleeves shed its mist').toBeGreaterThanOrEqual(8);
  });

  it('a blow parts its veils where it passed and they close again; it has no light of its own; it dies into mist', () => {
    const on: Record<string, (e: unknown) => void> = {};
    const c = {
      transform: new Map([[1, { pos: { x: 0, y: 0, z: -3 }, yaw: 0 }], [2, { pos: { x: 0, y: 0, z: 0 }, yaw: 0 }]]),
      body: new Map([[2, { aimHeight: 1.1, radius: 0.15 }]]),
      actor: new Map(),
    };
    const g = { events: { on: (name: string, f: (e: unknown) => void) => { on[name] = f; return () => undefined; } }, ecs: { c }, player: { id: 1 } } as unknown as Game;
    const halos: number[][] = [];
    let motes = 0;
    const fx = { spawn: () => void motes++ } as unknown as Particles;
    const views = createFormViews(g, (x, y, z, _r, rgb) => void halos.push([x, y, z, ...Array.from(rgb)]), fx);
    const mats = new Float32Array(model.bones.length * 12);
    boneMatrices(model, createPose(model.bones.length), { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(model.bones.length), mats, 0);
    const rows = new Float32Array(256);
    const look = { opacity: 1 } as Look;
    const draw = (time: number, dissolve = 0): void => {
      views.begin();
      views.draw({ id: 2, model, mats, scale: 1, rows, o: 0, time, dt: 1 / 60, eye: { x: 0, y: 1.6, z: -3 }, look, out: 0, dissolve } as FormDraw);
    };
    const gap = (): number => rows[SKIN_WOUNDS.at * 4 + 3];

    draw(1); // (a form is known once drawn)
    expect(halos.length, 'no light of its own: its tale gives it none (2026-12-04)').toBe(0);
    expect(gap()).toBe(0);
    on.Hit({ attacker: 1, target: 2, outcome: 'hit', damage: 20, lingering: false });
    draw(1.02); // (the frame that sees the blow lays the gap, opening from nothing)
    draw(1.02 + FORM_FX.part.open);
    expect(gap(), 'the veils part at once').toBeGreaterThan(0.5 * FORM_FX.part.width * 0.8);
    expect(rows[SKIN_WOUNDS.at * 4 + 7], 'marked as a gap, not a wound').toBe(9);
    draw(1.02 + FORM_FX.part.open + FORM_FX.part.close * 2);
    expect(gap(), 'and close again').toBe(0);

    motes = 0;
    draw(5, 0.1);
    expect(motes, 'it unravels into mist as it dies').toBeGreaterThanOrEqual(FORM_FX.mist.death);
  });

  it('a body whose veils shed no mist dies without any (2026-12-24: the window of Erich Zann stopped the game on the frame it died)', () => {
    const window_ = load('zann_window_thing');
    expect(hasVeils(window_)).toBe(true);
    expect(formOf(window_).tips).toHaveLength(0);
    let motes = 0;
    const g = { events: { on: () => () => undefined }, ecs: { c: {} }, player: { id: 1 } } as unknown as Game;
    const views = createFormViews(g, () => undefined, { spawn: () => void motes++ } as unknown as Particles);
    const n = window_.bones.length;
    const mats = new Float32Array(n * 12);
    boneMatrices(window_, createPose(n), { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, createScratch(n), mats, 0);
    const d = { id: 2, model: window_, mats, scale: 1, rows: new Float32Array(256), o: 0, time: 5, dt: 1 / 60, eye: { x: 0, y: 1.6, z: -3 }, look: { opacity: 1 } as Look, out: 0, dissolve: 0.1, gaps: false };
    views.begin();
    expect(() => views.draw(d as FormDraw)).not.toThrow();
    expect(motes).toBe(0);
  });
});
