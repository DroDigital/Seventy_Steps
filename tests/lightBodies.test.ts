/**
 * A baked body of light (a globe, a ring, a helix, a pod) is the light it was made as, through the tint of the place it stands in (2026-12-23). Until then a place's tint reached a model's stone,
 * wood and cloth alone and what shone took the lamps' warm white: Azathoth's globes, "a mass of dark light", the serpent's yellow-green eyes and the Black Goat's pods all stood as blank white discs.
 */
import type * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { MODEL_INFO } from '../src/data/models/index';
import { KIND, loadModels, modelPiecesOf, ofLight, readModel } from '../src/render/modelKit';
import type { Rgb } from '../src/render/palette';
import { anomalyNear } from '../src/render/shaders/lightKeep';
import type { Prop } from '../src/world/props';
import { worldLayout } from '../src/world/placements';

const STONE: Rgb = [0.6, 0.6, 0.58];
type Look = NonNullable<Prop['set']>;
const mean = (n: number, at: (i: number) => Rgb): Rgb => { const m: [number, number, number] = [0, 0, 0]; for (let i = 0; i < n; i++) { const c = at(i); for (let k = 0; k < 3; k++) m[k]! += c[k]! / n; } return m; };

/** The mean colour of what shines on a model, face by face: as it was baked, and as a place's look has it drawn. */
const baked = (id: string): Rgb => { const m = readModel(id)!; const lit = [...m.kind.keys()].filter((t) => m.kind[t] === KIND.glow).flatMap((t) => (m.both[t] ? [t, t] : [t])); return mean(lit.length, (i) => [0, 1, 2].map((k) => m.colour[lit[i]! * 3 + k]! / 255) as unknown as Rgb); };
const drawn = (look: Look): Rgb => { const col = modelPiecesOf(look, STONE).find((p) => p.mat === 'glow')!.geo.getAttribute('color') as THREE.BufferAttribute; return mean(col.count, (i) => [col.getX(i), col.getY(i), col.getZ(i)]); };

/** Every body of light that stands in a horror's court, by its look. */
const inCourts = (): { boss: string; look: Look }[] => worldLayout().arenas.flatMap((a) => (a.house?.props ?? []).flatMap((p) => (p.set && MODEL_INFO[p.set.id] && ofLight(p.set.id) ? [{ boss: a.bosses[0]!, look: p.set }] : [])));

describe('a baked body of light', () => {
  beforeAll(loadModels);

  it('is told from a thing with a lamp or a glyph on it', () => {
    expect(Object.keys(MODEL_INFO).filter(ofLight).sort()).toEqual(['px_armillary', 'px_globes', 'px_helix', 'px_pod', 'px_sphere']);
  });

  it('shines in its place\'s tint', () => {
    const all = inCourts().filter(({ look }) => look.tint && !look.dye?.glow);
    expect(new Set(all.map((a) => a.boss)).size).toBeGreaterThan(3);
    for (const { boss, look } of all) { const [was, is] = [baked(look.id), drawn(look)]; for (let k = 0; k < 3; k++) expect(is[k], `${look.id} in the court of ${boss}`).toBeCloseTo(was[k]! * look.tint![k]!, 2); }
  });

  it('is as dark, as green or as red as its place asks', () => {
    const of = (boss: string, id: string): Rgb => drawn(inCourts().find((a) => a.boss === boss && a.look.id === id)!.look);
    const [r, g, b] = of('yig', 'px_sphere');
    expect(g).toBeGreaterThan(r); expect(g, 'the serpent\'s eyes').toBeGreaterThan(2 * b);
    const dark = of('azathoth', 'px_globes');
    expect(dark[2], 'a mass of dark light').toBeGreaterThan(1.5 * dark[0]); expect(Math.max(...dark)).toBeLessThan(0.75);
    const pod = of('shub_niggurath', 'px_pod');
    expect(anomalyNear(pod), 'a pod of flesh, not of the anomaly\'s magenta').toBe(0); expect(pod[0]).toBeGreaterThan(2 * pod[1]);
  });

  it('is of one light all over: a mass of globes is in the anomaly\'s violet or out of it, not half and half', () => {
    const { look } = inCourts().find((a) => a.look.id === 'px_globes')!;
    const col = modelPiecesOf(look, STONE).find((p) => p.mat === 'glow')!.geo.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < col.count; i += 3) expect(anomalyNear([col.getX(i), col.getY(i), col.getZ(i)])).toBeGreaterThan(0.5);
  });

  it('is not the stone it grew on: of Kenney\'s rocks with crystals in them only the crystals shine', () => {
    for (const id of ['wk_crystal', 'wk_crystals']) {
      const mats = modelPiecesOf({ id } as Look, STONE).map((p) => [p.mat, p.geo.getAttribute('position').count] as const);
      expect(mats.map(([m]) => m).sort(), id).toEqual(['glow', 'rock']);
      expect(mats.find(([m]) => m === 'rock')![1], id).toBeGreaterThan(300);
    }
  });

  it('leaves a lamp on a thing of stone the lamps\' own warm light', () => {
    const [plain, tinted] = [drawn({ id: 'px_dais' } as Look), drawn({ id: 'px_dais', tint: [0.2, 0.3, 0.9] } as Look)];
    for (let k = 0; k < 3; k++) expect(tinted[k]).toBeCloseTo(plain[k]!, 5);
  });
});
