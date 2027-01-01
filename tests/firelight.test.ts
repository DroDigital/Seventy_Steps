import { describe, expect, it } from 'vitest';
import { LOOKS } from '../src/data/looks';
import { LANTERN_OIL_IDS, LANTERN_OILS } from '../src/data/lanternOils';
import { LIGHTS } from '../src/data/tuning';
import { FLAME_HUES, flameColour, flameShine, HUE_ORDER } from '../src/render/flameRamp';
import { hsvToRgb, luma, rgbToHsv, type Rgb } from '../src/render/palette';
import { ANOMALY_FROM, ANOMALY_LIT_FROM, ANOMALY_TO, buildRealmPalette, FIRE_FROM, FIRE_TO, matched, PLAIN_FROM, TONES_FROM } from '../src/render/realmPalette';
import { anomalyNear } from '../src/render/shaders/lightKeep';
import { toneScale } from '../src/render/shaders/tone';
import { apart, FLAMES, graded, LEVELS, lit, MATTER, PLAIN, shown, tintOff } from './litMatter';

// 2026-12-22: a brazier's flame came out a flat salmon, a parquet or a carpet in its light a scarlet patch with mauve edges, and the patch jumped about as
// the flame wavered: the palette held no colour of fire and one lone step of lit accent, so what a fire lit snapped to whatever lay least far. The lit world
// is taken here through the grade and the palette as the post pass takes it, for what the rooms are made of, in every realm.

describe('what a flame lights keeps its colour through the realm\'s palette', () => {
  for (const [id, look] of Object.entries(LOOKS)) {
    const palette = buildRealmPalette(look);

    it(`${id}: wood, brick, carpet, stone and plaster in a fire's light come out near their own colours`, () => {
      const off: number[] = [];
      for (const matter of Object.values(MATTER)) for (const light of FLAMES) for (const level of LEVELS) {
        const c = lit(look, matter, light, level), i = matched(palette, c);
        off.push(apart(c, palette[i]));
        expect(i >= ANOMALY_FROM && i < ANOMALY_TO, 'an anomaly\'s colour').toBe(false); // (a red carpet by a torch was Eldritch Magenta in five realms)
      }
      off.sort((a, b) => a - b);
      expect(off.reduce((a, b) => a + b, 0) / off.length, 'on the whole').toBeLessThan(0.033); // (0.035 to 0.05 before)
      expect(off[Math.floor(off.length * 0.95)], 'nearly all').toBeLessThan(0.065); // (up to 0.11 before)
    });

    it(`${id}: does not leap from one colour to another as the flame wavers`, () => {
      const leaps: number[] = [];
      for (const matter of Object.values(MATTER)) for (const light of FLAMES) {
        let last = shown(palette, lit(look, matter, light, 0.1));
        for (let level = 0.1; level < 1.8; level *= 1.04) {
          const now = shown(palette, lit(look, matter, light, level));
          leaps.push(apart(last, now));
          last = now;
        }
      }
      leaps.sort((a, b) => a - b);
      expect(leaps.at(-1), 'the worst').toBeLessThan(0.09); // (0.17 before)
      expect(leaps[Math.floor(leaps.length * 0.99)], 'nearly all').toBeLessThan(0.045); // (0.058 before)
    });

    // 2026-12-23: a realm's own colours are its tints and the fires' are warm, so what has little colour of its own had none to land on where the lantern's light met the moon's: snow
    // and pale stone wore rings of tan, teal, mint and light blue, K'n-yan's slabs patches of purple, Pnakotus's sand of coral, and grass went grey.
    it(`${id}: snow, stone, slate, bone, sand, grass and moss keep their tint where the lantern's light meets the moon's`, () => {
      const off: number[] = [];
      for (const matter of Object.values(PLAIN)) for (const night of [0.3, 0.7, 1.1]) for (const level of LEVELS) {
        if (level > 1.2) continue; // (the lantern lays no more on the ground at his feet)
        const c = lit(look, matter, LIGHTS.lantern.color as Rgb, level, night);
        off.push(tintOff(c, shown(palette, c)));
      }
      off.sort((a, b) => a - b);
      expect(off.reduce((a, b) => a + b, 0) / off.length, 'on the whole').toBeLessThan(0.0165); // (up to 0.022 before)
      expect(off[Math.floor(off.length * 0.95)], 'nearly all').toBeLessThan(0.041); // (up to 0.05 before)
    });

    // 2026-12-23: a flame was written proof against the grade before the tone curve, which burnt it out to lemon and white with a salmon rim, and only the warm one had
    // colours to land on: a blue jet in Vermont came out lilac. Its body is left ungraded now, and is held to the colours of fire alone, every hue's.
    it(`${id}: a flame itself is its own colours from its rim to its heart, whatever its hue: never salmon, lemon, khaki or lilac`, () => {
      for (const hue of HUE_ORDER) for (let heat = 0.2; heat <= 1; heat += 0.04) {
        const own = flameColour(hue, heat), shine = own.map((v) => v * flameShine(heat)) as unknown as Rgb;
        const k = toneScale(Math.max(...shine));
        const q = shown(palette, shine.map((v) => v * k) as unknown as Rgb, true);
        const [h, s, v] = rgbToHsv(q), [hOwn, sOwn, vOwn] = rgbToHsv(own);
        if (sOwn > 0.15) expect(Math.min(Math.abs(h - hOwn), 1 - Math.abs(h - hOwn)) * 360, `${hue}: the hue at ${heat.toFixed(2)}`).toBeLessThan(12);
        expect(s, `${hue}: the strength of it at ${heat.toFixed(2)}`).toBeGreaterThan(sOwn - 0.2);
        expect(s, `${hue}: and no more of it at ${heat.toFixed(2)}`).toBeLessThan(sOwn + 0.2);
        expect(v, `${hue}: how bright at ${heat.toFixed(2)}`).toBeGreaterThan(vOwn - 0.12);
      }
    });

    // An anomaly's magenta, purple and green are its own: a deep blue light, a flame's thin edge or what it threw on a wall, was nearest to its purple in the dark.
    it(`${id}: nothing whose hue is no anomaly's is shown in an anomaly's colour`, () => {
      const wrong = new Set<string>();
      for (let hue = 0; hue < 360; hue += 5) for (let sat = 0.2; sat <= 1; sat += 0.1) for (let value = 0.04; value <= 1; value += 0.04) {
        const c = hsvToRgb(hue / 360, sat, value), i = matched(palette, c);
        if (anomalyNear(c) === 0 && ((i >= ANOMALY_FROM && i < ANOMALY_TO) || (i >= ANOMALY_LIT_FROM && i < FIRE_FROM))) wrong.add(`hue ${hue}`);
      }
      expect([...wrong]).toEqual([]);
    });

    // Where flames burn through one another the light of them adds up past white: a blue jet in Vermont had a spot of that realm's own palest colour, a yellow, in its heart.
    it(`${id}: the heart of many flames is white, whatever the realm's own palest colour`, () => {
      for (const c of [[1, 1, 1], [1.15, 1.2, 1.3], [1.4, 1.38, 1.3]] as Rgb[]) expect(shown(palette, c, true), `${c}`).toEqual([1, 1, 1]);
    });

    it(`${id}: the moonlit night still takes its realm's own colours`, () => {
      let [taken, all] = [0, 0];
      for (const matter of Object.values(MATTER)) for (const ambient of [0.5, 0.8, 1]) for (const moon of [0, 0.15, 0.35, 0.6, 1]) {
        const c = graded(look, matter.map((v, i) => v * (look.ambient[i] * ambient + look.moon[i] * moon)) as unknown as Rgb);
        all++;
        const m = matched(palette, c);
        if (m >= PLAIN_FROM && !(m >= TONES_FROM && m < ANOMALY_LIT_FROM)) taken++; // (its tones are its own: snow in the snow's light)
      }
      expect(taken / all).toBeLessThanOrEqual(0.3); // (only where one is nearer the truth: Pnakotus's sand is warm of itself, and carpet, brick and gilt have a colour few realms do)
    });
  }

  // 2026-12-23: read off the game's own picture before the palette, the lantern in hand; each was off by 0.035 to 0.061 (a grey flagstone lilac or teal, snow tan, grass blue-grey, rose fungus orange).
  it('shows the pale and the plain ground of the realms, as the lantern lights it, in the colour it is', () => {
    const drawn: Readonly<Record<string, readonly Rgb[]>> = { // by realm
      hub: [[84, 78, 82], [83, 81, 85]],
      providence: [[85, 99, 65], [74, 91, 64], [93, 107, 68], [125, 136, 114]],
      mountains: [[136, 132, 120], [85, 89, 80], [154, 148, 139], [113, 162, 201], [132, 157, 190], [66, 85, 114]], // (the last three: the moonlit mist over the snow, which was teal with a violet rim)
      kn_yan: [[126, 137, 148], [70, 77, 92], [42, 33, 44]],
      dreamlands: [[87, 92, 86], [89, 86, 79]],
      yuggoth: [[196, 115, 96], [147, 86, 78]],
      beyond: [[87, 83, 91], [82, 78, 88]],
      cloud_summit: [[182, 179, 170], [206, 202, 190], [213, 206, 192]],
      pale_lattice: [[163, 154, 133], [137, 132, 119], [175, 174, 154]],
      spheres: [[45, 55, 66]],
    };
    const wrong: string[] = [];
    for (const [id, colours] of Object.entries(drawn)) for (const bytes of colours) {
      const c = bytes.map((v) => v / 255) as unknown as Rgb, q = shown(buildRealmPalette(LOOKS[id as keyof typeof LOOKS]!), c), off = tintOff(c, q);
      if (off > 0.02) wrong.push(`${id}: ${bytes} is shown ${q.map((v) => Math.round(v * 255))} (${off.toFixed(3)})`);
    }
    expect(wrong).toEqual([]);
  });

  it('has the plain colours after the realm\'s own, none of an anomaly\'s hue, then the anomalies\' light, every one of theirs, then those of fire, warm every one, and last those of the flames that are not', () => {
    const palette = buildRealmPalette(LOOKS.hub);
    expect(ANOMALY_LIT_FROM - PLAIN_FROM).toBeGreaterThan(16);
    for (const c of palette.slice(PLAIN_FROM, ANOMALY_LIT_FROM)) expect(anomalyNear(c), `${c}`).toBe(0);
    for (const c of palette.slice(ANOMALY_LIT_FROM, FIRE_FROM)) expect(anomalyNear(c), `${c}`).toBeGreaterThan(0.75);
    expect(FIRE_TO - FIRE_FROM).toBeGreaterThan(16);
    for (const c of palette.slice(FIRE_FROM, FIRE_TO)) expect(c[0]).toBeGreaterThan(c[2]);
    expect(palette.length - FIRE_TO).toBeGreaterThanOrEqual(3 * 6);
  });

  it('gives the colours of a strange flame to flames alone: no night, no lamplight and no moon takes one', () => {
    for (const look of Object.values(LOOKS)) {
      const palette = buildRealmPalette(look);
      for (const hue of HUE_ORDER) for (let heat = 0.2; heat <= 1; heat += 0.08) expect(matched(palette, flameColour(hue, heat))).toBeLessThan(FIRE_TO);
    }
  });
});

describe('a flame\'s ramp', () => {
  const STRANGE: readonly string[] = ['cold', 'sickly', 'violet', 'magenta', 'corpse'];
  it('brightens from its rim to its heart in every hue, black where it has gone out, and only the strange ones are not red', () => {
    for (const hue of Object.keys(FLAME_HUES) as (keyof typeof FLAME_HUES)[]) {
      expect(luma(flameColour(hue, 0))).toBe(0);
      let last = -1;
      for (let heat = 0; heat <= 1; heat += 0.05) {
        const l = luma(flameColour(hue, heat));
        expect(l, `${hue} at ${heat.toFixed(2)}`).toBeGreaterThanOrEqual(last);
        last = l;
      }
      const body = flameColour(hue, 0.5);
      expect(body[0] > 1.3 * Math.max(body[1], body[2]), hue).toBe(!STRANGE.includes(hue)); // (a magenta one is as blue as it is red)
    }
  });

  // 2026-12-28: what burns in the lantern is told by its flame (data/lanternOils.ts), a few pixels of it at his hip.
  it('is told from every other that burns in the lantern, in its body and in its heart', () => {
    const burnt = ['warm', ...LANTERN_OIL_IDS.map((id) => LANTERN_OILS[id].hue)] as (keyof typeof FLAME_HUES)[];
    expect(new Set(burnt).size).toBe(burnt.length);
    for (const a of burnt) for (const b of burnt) if (a < b) {
      const apart = [0.42, 0.55, 0.7].map((heat) => tintOff(flameColour(a, heat), flameColour(b, heat)));
      expect(Math.max(...apart), `${a} and ${b}`).toBeGreaterThan(0.03);
    }
  });
});
