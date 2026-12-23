/**
 * 2026-12-12, the light given its range (docs/DECISIONS.md): the picture holds more than white and is toned back (shaders/tone.ts), a
 * lamp's light keeps its own colour through the realm's grade (shaders/lightKeep.ts) without ever reading as an anomaly's, the bloom is a
 * pyramid of the picture's brightest (render/bloom.ts), and the palette has colours for lamplight to land on (render/realmPalette.ts).
 */
import { describe, expect, it } from 'vitest';
import { LOOKS } from '../src/data/looks';
import { FX, HDR, LANTERN, LIGHTING, LIGHTS } from '../src/data/tuning';
import { BLOOM_LEVELS, bloomSize } from '../src/render/bloom';
import { createPostPass } from '../src/render/postPass';
import { buildRealmPalette, gradeTint, gradeTints, matched, PLAIN_FROM } from '../src/render/realmPalette';
import { BLOOM_BRIGHT_FRAG, BLOOM_DOWN_FRAG, BLOOM_UP_FRAG } from '../src/render/shaders/bloom';
import { anomalyNear, keptLight, keptWhole, LIGHT_KEEP_GLSL } from '../src/render/shaders/lightKeep';
import { POST_FRAG } from '../src/render/shaders/post';
import { TONE_GLSL, toneScale } from '../src/render/shaders/tone';
import { WET_REFLECT_GLSL } from '../src/render/shaders/wetReflect';
import { WORLD_FRAG } from '../src/render/shaders/world';
import { worldUniforms } from '../src/render/worldMaterial';
import * as THREE from 'three';

type Rgb = readonly [number, number, number];
const lum = (c: Rgb): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const add = (a: Rgb, b: Rgb): Rgb => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Rgb, k: number): Rgb => [a[0] * k, a[1] * k, a[2] * k];
const times = (a: Rgb, b: Rgb): Rgb => [a[0] * b[0], a[1] * b[1], a[2] * b[2]];
const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The post pass's grade of a colour (its `isolate`, off the anomaly hues): a share of the way to the realm's tint at its brightness. */
const graded = (c: Rgb, share: number, tint: (l: number) => Rgb): Rgb => { const l = lum(c), t = tint(l); return [0, 1, 2].map((i) => c[i]! + (l * t[i]! - c[i]!) * share) as unknown as Rgb; };
/** How far the post pass takes a colour for an anomaly's (the mask of its `isolate`). */
const masked = (c: Rgb): number => {
  const mx = Math.max(...c), mn = Math.min(...c);
  return anomalyNear(c) * smooth(FX.minSaturation, FX.minSaturation + 0.15, (mx - mn) / Math.max(mx, 1e-5)) * smooth(0.03, 0.1, mx);
};
const sat = (c: Rgb): number => (Math.max(...c) - Math.min(...c)) / Math.max(Math.max(...c), 1e-5);
const SHARE = 0.42; // about the share of the picture a realm's grade takes of a steady mind

describe('the picture holds more than white, and is toned back to it', () => {
  it('leaves everything up to the knee as it was drawn', () => {
    for (let p = 0; p <= HDR.knee; p += 0.04) expect(toneScale(p)).toBe(1);
    expect(HDR.knee).toBeGreaterThanOrEqual(0.6); // the night's own picture is all below it
    expect(HDR.knee).toBeLessThan(1);
  });

  it('rolls what is brighter off toward white: ever brighter, never past it, and with no step at the knee', () => {
    let last = 0;
    for (let p = 0.02; p <= 24; p += 0.02) {
      const shown = p * toneScale(p);
      expect(shown).toBeGreaterThanOrEqual(last - 1e-12);
      expect(shown).toBeLessThanOrEqual(1);
      expect(shown - last).toBeLessThanOrEqual(0.0201); // (no brighter by a step than the scene is)
      last = shown;
    }
    expect(toneScale(1) * 1).toBeGreaterThan(0.8); // a white wall in lamplight is still bright
    expect(8 * toneScale(8)).toBeGreaterThan(0.99);
  });

  it('keeps a hue as it rolls off (one scale for the three channels), and only blanches a light\'s core', () => {
    const src = TONE_GLSL.replace(/\s+/g, ' ');
    expect(src).toContain('vec3 t = c * toneScale(c);');
    expect(src).toContain('mix(t, vec3(max(max(t.r, t.g), t.b)), hot)');
    expect(HDR.white[0]).toBeGreaterThan(1);
    expect(HDR.white[1]).toBeGreaterThan(HDR.white[0]);
    expect(HDR.blanch).toBeLessThan(1); // a flame's heart is pale, not white
  });

  it('tones every sample of the scene before it is graded, the mirrored ground\'s too', () => {
    const src = POST_FRAG.replace(/\s+/g, ' ');
    expect(src.indexOf('float toneScale(vec3 c)')).toBeGreaterThan(0);
    expect(src.indexOf('float toneScale(vec3 c)')).toBeLessThan(src.indexOf('vec3 isolate(vec3 c, float share)'));
    expect((src.match(/toneMap\(/g) ?? []).length).toBeGreaterThanOrEqual(8); // its own definition, and every read of tDiffuse that is shown
    expect(WET_REFLECT_GLSL).toContain('toneMap(');
  });

  it('gives what shines more than its drawn colour, and nothing less', () => {
    for (const [k, v] of Object.entries(HDR.emit)) {
      expect(v, k).toBeGreaterThanOrEqual(1);
      expect(v, k).toBeLessThanOrEqual(4);
    }
    expect(HDR.emit.flame).toBeGreaterThan(HDR.emit.halo); // the flame outshines its own glow
    expect(LANTERN.intensity * toneScale(LANTERN.intensity)).toBeLessThan(1);
  });
});

describe('a lamp\'s light keeps its own colour through the realm\'s grade', () => {
  const lantern = scale(LANTERN.color as Rgb, 0.5);

  it('is published to the world\'s shaders with the grade\'s own share and tints', () => {
    expect(worldUniforms.uGradeShare.value).toBe(0); // none until the post pass says what it grades
    expect(LIGHT_KEEP_GLSL).toMatch(/uniform vec3 uSpriteTints\[4\];/);
    const src = WORLD_FRAG.replace(/\s+/g, ' ');
    expect(src).toContain('col = keepWhole(max(col - warm, 0.0), warm, character);');
    expect(src.indexOf('float toneScale(vec3 c)')).toBeLessThan(src.indexOf('vec3 keepLight(vec3 x, vec3 whole, float person)'));
    expect(src).toContain('if (uEldritch <= 0.0 && uEmissive < 0.5)'); // an anomaly and a thing lit of itself are left as drawn
  });

  it('comes back from the grade as itself, by the share it keeps, while what the moon lit is graded as ever', () => {
    for (const [id, look] of Object.entries(LOOKS)) {
      const tints = gradeTints(look), tint = (l: number): Rgb => gradeTint(tints, l);
      for (const t of tints) expect(lum(t), id).toBeCloseTo(1, 6); // (the algebra rests on a tint of unit brightness)
      for (const cold of [[0, 0, 0], [0.04, 0.05, 0.07], [0.12, 0.13, 0.15]] as Rgb[]) {
        for (const albedo of [[0.5, 0.5, 0.5], [0.55, 0.45, 0.4], [0.4, 0.46, 0.38], [0.6, 0.58, 0.5]] as Rgb[]) {
          const x = times(albedo, lantern);
          const out = graded(add(cold, keptLight(x, add(cold, x), SHARE, tint)), SHARE, tint);
          const at = tint(lum(add(cold, x)));
          const moonlit = [0, 1, 2].map((i) => cold[i]! + (lum(cold) * at[i]! - cold[i]!) * SHARE); // the cold part, graded at the pixel's brightness
          const lampAsBefore = [0, 1, 2].map((i) => x[i]! + (lum(x) * at[i]! - x[i]!) * SHARE);
          const s = Math.min(SHARE, HDR.keepMost);
          for (const i of [0, 1, 2]) {
            const want = moonlit[i]! + HDR.keep * x[i]! + (1 - HDR.keep) * lampAsBefore[i]!;
            if (x[i]! >= s * lum(x) * at[i]!) expect(out[i], `${id} ${albedo} ch${i}`).toBeCloseTo(want, 2);
            else expect(out[i], `${id} ${albedo} ch${i}`).toBeGreaterThan(want - 0.005); // (a channel the realm's tint is strongest in cannot be written below nothing: there the grade keeps a little of its own)
          }
        }
      }
    }
    expect(HDR.keep).toBeGreaterThan(0.5); // warm against cold reads
    expect(HDR.keep).toBeLessThan(1); // and a trace of the realm stays in its lamplight
  });

  it('so a grey stone in the lantern\'s light is warm in every realm, where it was its realm\'s hue', () => {
    let warmer = 0;
    for (const look of Object.values(LOOKS)) {
      const tints = gradeTints(look), tint = (l: number): Rgb => gradeTint(tints, l);
      const x = times([0.5, 0.5, 0.5], lantern);
      const now = graded(keptLight(x, x, SHARE, tint), SHARE, tint), before = graded(x, SHARE, tint);
      expect(now[0] / now[2]).toBeGreaterThan(1.25); // red over blue: the lantern's own is about 1.4
      if (now[0] / now[2] > before[0] / before[2] + 0.05) warmer++;
    }
    expect(warmer).toBeGreaterThan(Object.keys(LOOKS).length * 0.6); // (a few realms grade warm of themselves)
  });

  it('gives way with a failing mind: past its most the grade takes the lamplight too', () => {
    const tints = gradeTints(LOOKS.hub!), tint = (l: number): Rgb => gradeTint(tints, l);
    const x = times([0.5, 0.5, 0.5], lantern);
    const steady = graded(keptLight(x, x, SHARE, tint), SHARE, tint), failing = graded(keptLight(x, x, 0.95, tint), 0.95, tint);
    expect(HDR.keepMost).toBeLessThan(0.95);
    expect(Math.abs(failing[0] / failing[2] - tint(lum(x))[0] / tint(lum(x))[2])).toBeLessThan(Math.abs(steady[0] / steady[2] - tint(lum(x))[0] / tint(lum(x))[2]));
    expect(sat(keptLight(x, x, 0, tint))).toBeCloseTo(sat(x), 9); // and with no grade, nothing is done
  });

  it('never makes an anomaly\'s colour of an ordinary thing: in no realm, under no lamp', () => {
    const lamps: Rgb[] = [LANTERN.color as Rgb, [1, 0.6, 0.3], [0.9, 0.95, 1], [0.75, 1, 0.8], [1, 0.75, 0.85]];
    const albedos: Rgb[] = [];
    for (let r = 0.15; r <= 0.9; r += 0.25) for (let g = 0.15; g <= 0.9; g += 0.25) for (let b = 0.15; b <= 0.9; b += 0.25) albedos.push([r, g, b]);
    let worst = 0, tried = 0, guarded = 0, kept = 0;
    for (const look of Object.values(LOOKS)) {
      const tints = gradeTints(look), tint = (l: number): Rgb => gradeTint(tints, l);
      for (const share of [SHARE, HDR.keepMost]) for (const lamp of lamps) for (const k of [0.15, 0.5, 1.2]) for (const albedo of albedos) {
        for (const cold of [[0, 0, 0], scale(albedo, 0.08)] as Rgb[]) {
          const x = times(albedo, scale(lamp, k)), was = add(cold, x);
          const out = keptWhole(cold, x, share, tint);
          for (const v of out) expect(Number.isFinite(v) && v >= 0).toBe(true);
          const plain = add(cold, keptLight(x, was, share, tint));
          if (masked(plain) > masked(was) + 0.05) guarded++;
          if (masked(out) > 0.15) { // what still reads as an anomaly's was drawn in an anomaly's hue, and is no more saturated than it was drawn
            expect(anomalyNear(was)).toBeGreaterThan(0);
            expect(sat(out) <= sat(was) + 0.02 || masked(out) <= masked(was) + 0.15).toBe(true);
            kept++;
          }
          worst = Math.max(worst, anomalyNear(was) > 0 ? 0 : masked(out)); // an ordinary thing: not an anomaly's, whatever lit it
          tried++;
        }
      }
    }
    expect(tried).toBeGreaterThan(10000);
    expect(kept).toBeGreaterThan(0); // (and things drawn in an anomaly's hue, which keep it)
    expect(guarded).toBeGreaterThan(0); // (the sweep does reach colours that proofing alone would carry into an anomaly's hue)
    expect(worst).toBeLessThan(0.15); // (the very edge of a hue's window, where the hold eases in)
  });
});

describe('the bloom is a pyramid of the picture\'s brightest', () => {
  it('halves the picture level by level, never to nothing', () => {
    expect(BLOOM_LEVELS).toBeGreaterThanOrEqual(4);
    let [w, h] = bloomSize(640, 360, 0);
    expect([w, h]).toEqual([320, 180]);
    for (let i = 1; i < BLOOM_LEVELS; i++) {
      const [nw, nh] = bloomSize(640, 360, i);
      expect(Math.abs(nw - w / 2)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(nh - h / 2)).toBeLessThanOrEqual(0.5);
      [w, h] = [nw, nh];
    }
    expect(w).toBeLessThanOrEqual(24); // the widest scale spreads a lamp's glow over a good part of the picture
    expect(bloomSize(3, 2, 6)).toEqual([2, 2]);
  });

  it('takes only what is bright, weighs a lone hot pixel down, and is read once by the post pass', () => {
    expect(BLOOM_BRIGHT_FRAG).toContain('smoothstep(uFrom.x, uFrom.x + uFrom.y');
    expect(BLOOM_BRIGHT_FRAG).toMatch(/1\.0 \/ \(1\.0 \+/); // (Karis: no firefly from one texel of a flame)
    expect(BLOOM_DOWN_FRAG).toContain('texture2D(tSrc');
    expect(BLOOM_UP_FRAG).toContain('uWide');
    expect(LIGHTING.bloom.from).toBeGreaterThan(HDR.knee); // nothing the night drew of itself blooms: only what shines
    expect(LIGHTING.bloom.wide).toBeGreaterThan(0);
    expect(LIGHTING.bloom.wide).toBeLessThan(1);
    const post = createPostPass(new THREE.Texture());
    expect(post.uniforms.tBloom).toBeDefined();
    expect(post.uniforms.uBloom.value.x).toBe(LIGHTING.bloom.strength);
    expect(POST_FRAG.replace(/\s+/g, ' ')).toContain('texture(tBloom, uv).rgb * uBloom.x');
  });
});

describe('the palette has colours for lamplight to land on', () => {
  it('is 64 colours of its own in every realm, some of them warm, and those every realm shares after them', () => {
    for (const [id, look] of Object.entries(LOOKS)) {
      expect(buildRealmPalette(look).length, id).toBeGreaterThan(PLAIN_FROM);
      const palette = buildRealmPalette(look).slice(0, PLAIN_FROM);
      expect(palette.length, id).toBe(64);
      const warm = palette.filter((c) => lum(c) > 0.05 && c[0] > c[2] * 1.3 && c[0] >= c[1]);
      expect(warm.length, id).toBeGreaterThanOrEqual(5); // the lantern's own ramp, at the least
    }
  });

  /**
   * 2026-12-23: between the lantern's steps at 0.16 and 0.3 the nearest colour a palette had was an accent's lit one, grass or brick by
   * lamplight, so stone wore a green ring about every torch of Miskatonic, R'lyeh and Innsmouth, and green patches at the lantern's edge.
   */
  it('shows plain stone as stone all the way out from a flame, in no accent\'s colour', () => {
    const lights = [LANTERN.color, LIGHTS.kinds.torch.color, LIGHTS.kinds.lamp.color, LIGHTS.kinds.fire.color] as const;
    const stones: readonly Rgb[] = [[1, 1, 1], [0.93, 1, 1.06], [1.06, 1, 0.92]];
    const lean = (c: Rgb): Rgb => scale([c[0] - c[1], c[1] - c[2], 0], 1 / lum(c)); // red over green and green over blue, for its brightness
    for (const [id, look] of Object.entries(LOOKS)) {
      const [palette, tints, share] = [buildRealmPalette(look), gradeTints(look), (1 - look.native) * (1 - HDR.keep)];
      const wrong = new Map<string, number>();
      let all = 0;
      for (const light of lights) for (const stone of stones) for (let l = 0.14; l < 0.5; l += 0.005) {
        const lit = times(light, stone);
        const c = graded(scale(lit, l / lum(lit)), share, (x) => gradeTint(tints, x));
        const shown = palette[matched(palette, c)]!;
        const [a, b] = [lean(c), lean(shown)];
        all++;
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.4) wrong.set(shown.map((v) => Math.round(v * 255)).join(), (wrong.get(shown.map((v) => Math.round(v * 255)).join()) ?? 0) + 1);
      }
      const share3 = [...wrong.values()].reduce((x, y) => x + y, 0) / all;
      expect(share3, `${id}: ${[...wrong].map(([k, n]) => `${k} (${n})`).join('  ')}`).toBeLessThan(0.02);
    }
  });
});
