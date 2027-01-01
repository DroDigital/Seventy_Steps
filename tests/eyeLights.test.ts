import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { blinkOpen, EYE_LIGHT, EYE_LIGHTS, eyeLightOf, thrownBack } from '../src/data/eyeLights';
import { assetsOf } from '../src/data/modelAssets';
import { getEntity } from '../src/data/registry';
import { eyesNow, litEyesOf, type EyeSeen } from '../src/render/models/modelEyes';
import { parseModel, type CreatureModel } from '../src/render/models/modelFormat';
import { morphNames } from '../src/render/models/modelMorphs';
import { ANOMALY_HUES } from '../src/render/palette';
import { FX } from '../src/data/tuning';

// Whose eyes are lit, and where a model has them (docs/EYES.md).
const read = (asset: string): CreatureModel => {
  const bytes = readFileSync(join('public', 'creatures', 'models', `${asset}.s7m`));
  return parseModel(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
};
const lit = Object.entries(EYE_LIGHTS).flatMap(([key, def]) => (def ? [[key, def] as const] : []));
const PIXEL = 0.0033; // a pixel of the picture a metre off, metres
const FAR = { x: 0, y: 1.6, z: 40 };

/** A model's bones as they were built, standing at the origin; `turn` turns one of them about x by so many radians. */
function atRest(model: CreatureModel, size = 1, turn?: { bone: number; by: number }): Float32Array {
  const mats = new Float32Array(model.bones.length * 12);
  model.bones.forEach((b, i) => {
    const a = turn?.bone === i ? turn.by : 0;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    mats.set([size, 0, 0, b.at[0] * size, 0, c * size, -s * size, b.at[1] * size, 0, s * size, c * size, b.at[2] * size], i * 12);
  });
  return mats;
}

const seenOf = (model: CreatureModel, key: string, mats = atRest(model), shapes = new Float32Array(16), time = 0, lens = FAR, pixel = PIXEL): EyeSeen[] => {
  const out: EyeSeen[] = [];
  eyesNow(model, eyeLightOf(key)!, mats, shapes, { x: 0, z: 0 }, 1, 1, time, pixel, lens, (e) => out.push({ ...e }));
  return out;
};

/** A time at which creature 1 does not blink. */
const awake = Array.from({ length: 200 }, (_, i) => i * 0.05).find((t) => blinkOpen(1, t) === 1)!;

describe('the eyes that are lit', () => {
  it.each(lit)('%s: each of its models has the eyes its line lights, and what closes them', (key, def) => {
    const d = getEntity(key.split('#')[0]!);
    expect(d?.model, `${key} is a creature with a model`).toBeTruthy();
    for (const asset of assetsOf(d!)) {
      const model = read(asset);
      const { eyes } = litEyesOf(model, def);
      expect(eyes.length, asset).toBeGreaterThan(0);
      if (def.lids) expect(eyes.every((e) => e.lid), `${asset}: a lid to each`).toBe(true);
      for (const e of eyes) for (const v of e.at) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it.each(lit)("%s: no colour that reads as an anomaly's, but where the thing is one", (key, def) => {
    if (key === 'haunter_of_the_dark') return; // (its three-lobed eye is the game's magenta: it is the anomaly)
    for (const [r, g, b] of [def.rgb, ...(def.right ? [def.right] : [])]) {
      const [mx, mn] = [Math.max(r, g, b), Math.min(r, g, b)];
      if ((mx - mn) / mx < 0.3) continue; // (a colour so pale has no hue to speak of)
      const h = (mx === r ? (g - b) / (mx - mn) : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4) / 6;
      const off = Math.min(...ANOMALY_HUES.map((a) => { const t = Math.abs((((h - a) % 1) + 1) % 1); return Math.min(t, 1 - t); }));
      expect(off, `${key} ${[r, g, b]}`).toBeGreaterThan(FX.hueWidth * 0.5);
    }
  });

  it('no light hangs in the air before a face: each touches the skin, or stands on what is behind it', () => {
    for (const [key, def] of lit.filter(([, d]) => !d.bones)) {
      for (const asset of assetsOf(getEntity(key.split('#')[0]!)!)) {
        const model = read(asset);
        const { pos, verts } = model.lods[0]!;
        for (const { at } of litEyesOf(model, def).eyes) {
          let [skin, near] = [-Infinity, Infinity];
          for (let v = 0; v < verts; v++) {
            const aside = Math.hypot(pos[v * 3]! - at[0], pos[v * 3 + 1]! - at[1]);
            if (aside < def.size) skin = Math.max(skin, pos[v * 3 + 2]!);
            near = Math.min(near, Math.hypot(aside, pos[v * 3 + 2]! - at[2]));
          }
          if (near > Math.max(def.size * 1.25, 0.02)) expect(at[2] - skin, `${asset}: ${at.join(', ')}`).toBeLessThanOrEqual(def.size * 0.2);
        }
      }
    }
  });

  it('a form takes its own line, or its kind\'s; a creature with none has none', () => {
    expect(eyeLightOf('deep_one#eldritch')).toBe(EYE_LIGHTS.deep_one);
    expect(eyeLightOf('serpent_man#eldritch')).not.toBe(EYE_LIGHTS.serpent_man);
    expect(eyeLightOf('black_man')).toBeNull();
    expect(eyeLightOf('byakhee')).toBeUndefined();
    for (const key of Object.keys(EYE_LIGHTS)) expect(getEntity(key.split('#')[0]!), key).toBeTruthy();
    expect(existsSync('docs/EYES.md')).toBe(true);
  });

  it('a blink is short and now and then, and no two creatures keep the same time', () => {
    const shut = (id: number): number[] => Array.from({ length: 6000 }, (_, i) => i / 100).filter((t) => blinkOpen(id, t) < 0.5);
    for (const id of [1, 2, 3, 40]) {
      const times = shut(id);
      const blinks = times.filter((t, i) => i === 0 || t - times[i - 1]! > 0.5);
      expect(blinks.length).toBeGreaterThanOrEqual(6);
      expect(blinks.length).toBeLessThanOrEqual(10);
      for (let i = 1; i < blinks.length; i++) expect(blinks[i]! - blinks[i - 1]!).toBeGreaterThan(EYE_LIGHT.blink.every[0] * 0.95);
      expect(times.length / 100).toBeLessThan(blinks.length * EYE_LIGHT.blink.shut);
    }
    expect(shut(1)).not.toEqual(shut(2));
  });

  it("an eye throws the lantern back when it looks at it, from near, to one who stands by the flame", () => {
    expect(thrownBack(2, 1, 0)).toBeGreaterThan(0.9);
    expect(thrownBack(20, 1, 0)).toBeLessThan(0.3);
    expect(thrownBack(20, 1, 0)).toBeGreaterThan(0.1);
    expect(thrownBack(2, 0.2, 0)).toBe(0);
    expect(thrownBack(2, 1, 1)).toBeLessThan(0.02);
  });
});

describe("a model's eyes as they stand", () => {
  it('a pair far off is drawn apart enough to be two, about its own middle; near by it is where it is', () => {
    const model = read('ghoul');
    const near = seenOf(model, 'ghoul', undefined, undefined, awake, { x: 0, y: 1.6, z: 3 });
    const far = seenOf(model, 'ghoul', undefined, undefined, awake);
    expect([near.length, far.length]).toEqual([2, 2]);
    const gap = (e: EyeSeen[]): number => Math.hypot(e[0]!.x - e[1]!.x, e[0]!.y - e[1]!.y, e[0]!.z - e[1]!.z);
    expect(gap(far)).toBeGreaterThan(1.5 * gap(near));
    expect(gap(far)).toBeLessThanOrEqual(EYE_LIGHT.pair.most * gap(near) + 1e-6);
    expect((far[0]!.y + far[1]!.y) / 2).toBeCloseTo((near[0]!.y + near[1]!.y) / 2, 5);
    for (const e of far) expect(e.ahead.z).toBeCloseTo(1, 5); // (a head at rest looks along +z)
  });

  it('a lid that comes down puts the light out: a bone that turns, a shape of the face', () => {
    const toad = read('tsathoggua');
    const def = eyeLightOf('tsathoggua')!;
    const { eyes } = litEyesOf(toad, def);
    const lid = eyes[0]!.lid as { bone: number; shut: number };
    expect(seenOf(toad, 'tsathoggua')).toHaveLength(2);
    expect(seenOf(toad, 'tsathoggua', atRest(toad, 1, { bone: lid.bone, by: lid.shut }))).toHaveLength(1);
    const half = seenOf(toad, 'tsathoggua', atRest(toad, 1, { bone: lid.bone, by: lid.shut / 2 }));
    expect(half[0]!.open).toBeCloseTo(0.5, 2);
    const sleeper = read('hypnos');
    const shapes = new Float32Array(16);
    expect(seenOf(sleeper, 'hypnos', undefined, shapes, awake)).toHaveLength(2);
    shapes[morphNames(sleeper).indexOf('lids')] = 1;
    expect(seenOf(sleeper, 'hypnos', undefined, shapes, awake)).toHaveLength(0);
  });

  it("a shoggoth's eyes each look out of it, and one that has not formed gives no light", () => {
    const model = read('shoggoth');
    const mats = atRest(model);
    const all = seenOf(model, 'shoggoth', mats);
    expect(all.length).toBeGreaterThan(10);
    for (const e of all) expect(e.ahead.x * e.x + e.ahead.z * e.z).toBeGreaterThan(0);
    const bone = litEyesOf(model, eyeLightOf('shoggoth')!).eyes[0]!.bone;
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) mats[bone * 12 + i]! *= 0.05;
    expect(seenOf(model, 'shoggoth', mats)).toHaveLength(all.length - 1);
  });
});
