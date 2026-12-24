import { describe, expect, it } from 'vitest';
import { LOOKS } from '../src/data/looks';
import { ANOMALY, type Rgb } from '../src/render/palette';
import { buildRealmPalette } from '../src/render/realmPalette';
import { anomalyNear } from '../src/render/shaders/lightKeep';
import { graded, MATTER, PLAIN, shown, tintOff } from './litMatter';
import { lab } from './oklab';

// 2026-12-23: the palette held the anomalies' magenta, purple and green at their full strength alone, and dear, so nothing else would snap to them. Where their light lies on something it is neither: the
// violet about the strokes of an Elder Sign came out slate and cream, the green of a secret's ring on the grass olive, a gate's glow in the mist grey. They are the only strong colours the game has.

const of255 = (c: Rgb): string => c.map((v) => Math.round(v * 255)).join(', ');
/** How strong a colour's tint is, and which way it lies, in OKLab. */
const tint = (c: Rgb): number => Math.hypot(lab(c)[1], lab(c)[2]);
const way = (c: Rgb): number => Math.atan2(lab(c)[2], lab(c)[1]);

describe('an anomaly\'s light keeps its hue where it lies on the world', () => {
  // Read off the game's own picture before the palette, at the Elder Signs, the gates and the secrets of the realms; each was off by 0.041 to 0.089.
  it('in the pictures it was found wrong in', () => {
    const drawn: Readonly<Record<string, readonly Rgb[]>> = {
      hub: [[78, 53, 112], [183, 139, 181], [220, 147, 242]],
      arkham: [[69, 34, 44], [103, 18, 52], [240, 206, 229]],
      innsmouth: [[44, 99, 72], [162, 133, 175]],
      dunwich: [[213, 166, 196], [226, 154, 254]],
      vermont: [[119, 44, 84], [157, 35, 98], [141, 67, 104], [71, 46, 101]],
      providence: [[82, 165, 119], [68, 136, 93], [180, 139, 189], [24, 8, 44]],
      mountains: [[188, 153, 193], [222, 155, 237]],
      kn_yan: [[189, 145, 182], [237, 194, 249]],
      pnakotus: [[206, 151, 230], [217, 175, 204]],
      dreamlands: [[53, 19, 80], [93, 50, 128], [46, 82, 72]],
      rlyeh: [[63, 21, 42]],
      beyond: [[186, 146, 191], [223, 144, 237]],
      cloud_summit: [[209, 174, 206], [192, 151, 204], [70, 33, 87]],
      black_wood: [[196, 135, 167], [166, 113, 128]],
      piping_dark: [[71, 16, 39]],
      spheres: [[49, 97, 81], [217, 153, 233]],
    };
    const wrong: string[] = [];
    for (const [id, colours] of Object.entries(drawn)) for (const bytes of colours) {
      const c = bytes.map((v) => v / 255) as unknown as Rgb, q = shown(buildRealmPalette(LOOKS[id as keyof typeof LOOKS]!), c), off = tintOff(c, q);
      if (off > 0.035) wrong.push(`${id}: ${bytes} is shown ${of255(q)} (${off.toFixed(3)})`);
    }
    expect(wrong).toEqual([]);
  });

  for (const [id, look] of Object.entries(LOOKS)) {
    it(`${id}: laid thin or thick on wood, stone, snow, sand or grass in the realm's night`, () => {
      const palette = buildRealmPalette(look), off: number[] = [];
      let grey = 0;
      for (const matter of [...Object.values(MATTER), ...Object.values(PLAIN)]) for (const night of [0.3, 0.8]) {
        const ground = graded(look, matter.map((v, i) => v * (look.ambient[i] + look.moon[i] * 0.5) * night) as unknown as Rgb);
        for (const a of Object.values(ANOMALY)) for (const k of [0.12, 0.2, 0.3, 0.45, 0.6, 0.8]) {
          const c = ground.map((v, i) => Math.min(1, v + a[i]! * k)) as unknown as Rgb;
          if (anomalyNear(c) < 0.8 || tint(c) < 0.03) continue; // (its hue is lost in the ground's own)
          const q = shown(palette, c);
          off.push(tintOff(c, q));
          if (tint(q) < tint(c) * 0.5 || Math.cos(way(q) - way(c)) < 0.5) grey++;
        }
      }
      expect(off.length).toBeGreaterThan(100);
      off.sort((a, b) => a - b);
      expect(off.reduce((a, b) => a + b, 0) / off.length, 'on the whole').toBeLessThan(0.029); // (0.028 to 0.049 before)
      expect(off[Math.floor(off.length * 0.95)], 'nearly all').toBeLessThan(0.06); // (0.06 to 0.1 before)
      expect(grey / off.length, 'of another hue, or gone grey').toBeLessThan(0.08); // (up to 0.38 before)
    });
  }
});
