import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EFFECT_SETS } from '../src/data/effectSets';
import { HEARTH, type HearthKind } from '../src/data/lightSounds';
import { LIGHTS } from '../src/data/tuning';
import { AUDIO } from '../src/data/tuning';
import { createHearth, HEARTH_NOW } from '../src/render/audio/hearth';
import { hearthPlan, keyOf, lawOf } from '../src/render/audio/hearthPlan';
import { beginHeard, HEARD_LIGHTS, pushHeard, type HeardLight } from '../src/render/audio/heardLights';
import { manifest } from './effectManifest';
import { arrive, serve, soundStage } from './soundStage';

const db = (v: number): number => 20 * Math.log10(v);
const light = (kind: HeardLight['kind'], d: number, o: Partial<HeardLight> = {}): HeardLight => ({ x: d, y: 2, z: 0, kind, d, v: 1, flicker: 1, ...o });
const ear = { x: 0, y: 1.5, z: 0 };
const right = { x: 1, y: 0, z: 0 };

describe('the flames are recordings (round 80 drew them in code; 2026-12-31)', () => {
  it('each kind of flame and a Sign has two takes and more, quiet at two metres: about -40 dBFS, nowhere near a footfall', () => {
    for (const kind of Object.keys(HEARTH.kinds) as HearthKind[]) {
      const id = kind === 'sigil' ? 'bed/sigil' : (`bed/flame_${kind}` as const);
      expect(EFFECT_SETS[id].takes, kind).toBeGreaterThan(1);
      const level = manifest[id]!.loud + (manifest[id]!.trim ?? 0) + db(HEARTH.kinds[kind].gain);
      expect(level, kind).toBeLessThan(-34);
      expect(level, kind).toBeGreaterThan(-56);
    }
  });
});

describe('which lights are heard (round 80)', () => {
  it('hears no light beyond its range, and no more than the lights\' own range x 1.6', () => {
    for (const kind of Object.keys(HEARTH.kinds) as HearthKind[]) {
      expect(HEARTH.kinds[kind].range, kind).toBeLessThanOrEqual(LIGHTS.kinds[kind].range * 1.6 + 1e-9);
      expect(lawOf(HEARTH.kinds[kind].range, HEARTH.kinds[kind].range)).toBe(0);
      expect(hearthPlan([light(kind, HEARTH.kinds[kind].range + 0.5)], ear, right, () => 1)).toHaveLength(0);
      expect(hearthPlan([light(kind, HEARTH.kinds[kind].range - 0.5)], ear, right, () => 1)).toHaveLength(1);
    }
    expect(hearthPlan([light('window', 2)], ear, right, () => 1)).toHaveLength(0);
  });

  it('follows the game\'s law of distance: whole within AUDIO.near, then falling, never rising', () => {
    expect(lawOf(AUDIO.near - 0.5, 10)).toBe(1);
    let last = 1;
    for (let d = AUDIO.near; d < 10; d += 0.5) {
      const v = lawOf(d, 10);
      expect(v).toBeLessThanOrEqual(last);
      last = v;
    }
    let level = Infinity;
    for (let d = 1; d < 10; d += 1) {
      const p = hearthPlan([light('torch', d)], ear, right, () => 1)[0];
      if (!p) break;
      expect(p.level).toBeLessThanOrEqual(level);
      level = p.level;
    }
  });

  it('gives the voices to the loudest few, loudest first', () => {
    const lights = [light('torch', 8), light('torch', 2), light('fire', 5), light('torch', 4), light('torch', 6), light('lamp', 3), light('torch', 3)].map((l, i) => ({ ...l, x: l.x, z: i }));
    const plan = hearthPlan(lights, ear, right, () => 1);
    expect(plan.length).toBe(HEARTH.voices);
    for (let i = 1; i < plan.length; i++) expect(plan[i - 1]!.level).toBeGreaterThanOrEqual(plan[i]!.level);
  });

  it('hears a flame the eye cannot see dulled and quieter, not cut', () => {
    const seen = hearthPlan([light('torch', 2.5)], ear, right, () => 1)[0]!;
    const hidden = { ...hearthPlan([light('torch', 2.5)], ear, right, () => 0)[0]! };
    expect(hidden.level).toBeCloseTo(seen.level * HEARTH.floor, 6);
    expect(hidden.level).toBeGreaterThan(0);
    expect(hidden.cutoff).toBeCloseTo(HEARTH.dull, 0);
    expect(seen.cutoff).toBeGreaterThan(hidden.cutoff * 3);
  });

  it('sets a flame to the side it is on, and follows its flicker and the mind\'s gutter', () => {
    const [left, rightward] = [hearthPlan([light('torch', 3, { x: -3 })], ear, right, () => 1)[0]!.pan, hearthPlan([light('torch', 3, { x: 3 })], ear, right, () => 1)[0]!.pan];
    expect(left).toBeLessThan(-0.7);
    expect(rightward).toBeGreaterThan(0.7);
    expect(hearthPlan([light('torch', 3, { flicker: 0.25 })], ear, right, () => 1)[0]!.flick).toBe(0.25);
    expect(hearthPlan([light('torch', 3, { flicker: 9 })], ear, right, () => 1)[0]!.flick).toBe(1.6);
  });

  it('hisses a street lamp only as the dusk lights it, and a torch at any hour', () => {
    expect(hearthPlan([light('lamp', 2)], ear, right, () => 1, 0)).toHaveLength(0);
    const [dusk, night] = [hearthPlan([light('lamp', 2)], ear, right, () => 1, 0.4)[0]!.level, hearthPlan([light('lamp', 2)], ear, right, () => 1, 1)[0]!.level];
    expect(dusk).toBeCloseTo(night * 0.4, 6);
    expect(hearthPlan([light('torch', 2)], ear, right, () => 1, 0)).toHaveLength(1);
  });

  it('knows a light by its place: the same light is the same voice from frame to frame', () => {
    expect(keyOf({ x: 3, y: 2, z: 1 })).toBe(keyOf({ x: 3.001, y: 2, z: 1 }));
    expect(keyOf({ x: 3, y: 2, z: 1 })).not.toBe(keyOf({ x: 3, y: 2, z: 1.5 }));
  });

  it('lists the lights in earshot without making new objects, and no more than it holds', () => {
    beginHeard();
    for (let i = 0; i < HEARTH.listed + 3; i++) pushHeard({ x: i, y: 0, z: 0, kind: 'torch' }, i, 1, 1);
    expect(HEARD_LIGHTS).toHaveLength(HEARTH.listed);
    const first = HEARD_LIGHTS[0];
    beginHeard();
    expect(HEARD_LIGHTS).toHaveLength(0);
    pushHeard({ x: 9, y: 0, z: 0, kind: 'fire' }, 9, 1, 1);
    expect(HEARD_LIGHTS[0]).toBe(first);
  });
});

describe('the hearth\'s voices (round 80)', () => {
  const lights = (...xs: number[]): HeardLight[] => xs.map((x, i) => ({ x, y: 2, z: i, kind: 'torch', d: x, v: 1, flicker: 1 }));
  const frame = (h: ReturnType<typeof createHearth>, heard: HeardLight[], paused = false): void => h.update(heard, ear, right, () => 1, paused);

  const sounding = (of: ReturnType<typeof soundStage>['of']): number => of('src').filter((s) => s.started > s.stopped).length;
  beforeEach(() => void serve());
  afterEach(() => void vi.unstubAllGlobals());

  it('takes a voice for each light in earshot (no more than it has), two heads to a voice, and follows it', async () => {
    const { engine, of, advance } = soundStage();
    const hearth = createHearth(engine);
    frame(hearth, lights(2, 4, 5, 6, 7, 8));
    expect(HEARTH_NOW.sounding).toBe(HEARTH.voices);
    await arrive();
    expect(sounding(of)).toBe(HEARTH.voices * 2);
    advance(0.1);
    frame(hearth, lights(2, 4, 5, 6, 7, 8));
    expect(of('src')).toHaveLength(HEARTH.voices * 2); // the same lights are the same voices
    expect(HEARTH_NOW.kind).toBe('torch');
    expect(HEARTH_NOW.d).toBe(2);
  });

  it('lets a voice fade out when its light goes, and lets it go after the release, never on the frame it is told', async () => {
    const { engine, of, advance } = soundStage();
    const hearth = createHearth(engine);
    frame(hearth, lights(2));
    await arrive();
    expect(HEARTH_NOW.sounding).toBe(1);
    advance(0.1);
    frame(hearth, []);
    expect(HEARTH_NOW.sounding).toBe(1);
    expect(sounding(of)).toBe(2);
    expect(of('gain').some((n) => n.gain.asked.at(-1) === 0)).toBe(true); // told to glide to nothing
    advance(HEARTH.release + 0.1);
    frame(hearth, []);
    expect(HEARTH_NOW.sounding).toBe(0);
    expect(sounding(of)).toBe(0);
  });

  it('fades every voice when paused, and has none to take for a light beyond its range', () => {
    const { engine, advance } = soundStage();
    const hearth = createHearth(engine);
    frame(hearth, lights(2, 3));
    advance(0.1);
    frame(hearth, lights(2, 3), true);
    advance(HEARTH.release + 0.1);
    frame(hearth, lights(2, 3), true);
    expect(HEARTH_NOW.sounding).toBe(0);
    frame(hearth, lights(HEARTH.kinds.torch.range + 1));
    expect(HEARTH_NOW.sounding).toBe(0);
  });

  it('hums a Sign with its own recording, both heads in one take so the chord does not beat, and with nothing made in code', async () => {
    const { engine, of } = soundStage();
    const hearth = createHearth(engine);
    frame(hearth, [{ x: 3, y: 2, z: 0, kind: 'sigil', d: 3, v: 1, flicker: 1 }]);
    await arrive();
    const files = of('src').map((s) => s.buffer!.file);
    expect(files).toHaveLength(2);
    expect(new Set(files).size).toBe(1);
    expect(files[0]).toMatch(/^made\/bed\/sigil/);
    expect(of('osc')).toHaveLength(0);
  });
});

describe('what worldLights lists in earshot (round 80)', () => {
  it('lists the nearest lights, nearest first, leaves a window out, and sets what the eye sees of each', async () => {
    const THREE = await import('three');
    const { createWorldLights } = await import('../src/render/worldLights');
    const lights = createWorldLights();
    lights.add(1, [{ x: 9, y: 1, z: 0, kind: 'fire' }, { x: 3, y: 1, z: 0, kind: 'torch' }, { x: 2, y: 1, z: 0, kind: 'window' }, { x: 200, y: 1, z: 0, kind: 'lamp' }, { x: 5, y: 1, z: 0, kind: 'lamp' }]);
    lights.update(new THREE.Vector3(0, 1, 0), 1, null);
    expect(HEARD_LIGHTS.map((h) => h.kind)).toEqual(['torch', 'lamp', 'fire']);
    expect(HEARD_LIGHTS.map((h) => Math.round(h.d))).toEqual([3, 5, 9]);
    expect(HEARD_LIGHTS.every((h) => h.v === 1 && h.flicker > 0.5 && h.flicker < 1.5)).toBe(true);
    lights.remove(1);
    lights.update(new THREE.Vector3(0, 1, 0), 2, null);
    expect(HEARD_LIGHTS).toHaveLength(0);
  });
});
