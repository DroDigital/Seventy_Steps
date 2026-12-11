import { describe, expect, it } from 'vitest';
import { claspSvg, hpDecaySvg, sanityCracksSvg } from '../src/ui/vitalsArt';
import { buildVitalsCss } from '../src/ui/vitalsCss';
import { vitalsTextures } from '../src/ui/vitalsTextures';

describe('vitals reliquary artwork, decay textures, and stylesheet', () => {
  it('generates unique gradient IDs per medallion instance and includes all structural layers', () => {
    const a = claspSvg();
    const b = claspSvg();
    expect(a.uid).not.toBe(b.uid);
    for (const cls of ['v-ferrules', 'v-eye-ring', 'v-clasp-cracks', 'v-lid', 'v-iris-hi', 'v-iris-mid', 'v-iris-lo', 'v-pupil']) {
      expect(a.html).toContain(cls);
    }
  });

  it('provides 3-stage organic Sanity glass fractures and rim-hugging Health decay filigree', () => {
    const cracks = sanityCracksSvg();
    expect(cracks).toContain('viewBox="0 0 184 9"');
    expect(cracks).toContain('v-ck-a');
    expect(cracks).toContain('v-ck-b');
    expect(cracks).toContain('v-ck-c');

    const hp = hpDecaySvg();
    expect(hp).toContain('v-hp-veins');
    expect(hp).toContain('v-hp-bleed');
  });

  it('builds complete CSS rules for every progressive decay state and reduced-motion accessibility', () => {
    const css = buildVitalsCss();
    for (const sel of [
      '[data-hp=wounded]',
      '[data-hp=critical]',
      "[data-bleed='1']",
      '[data-st=winded]',
      '[data-st=spent]',
      '[data-mind=uneasy]',
      '[data-mind=fractured]',
      '[data-mind=unmoored]',
      "[data-mending='1']",
      "[data-jolt='1']",
      'prefers-reduced-motion:reduce',
    ]) {
      expect(css).toContain(sel);
    }
  });

  it('degrades gracefully in non-canvas Node environments', () => {
    const tex = vitalsTextures();
    expect(tex).toEqual({ fluid: '', corrosion: '', frost: '', patina: '' });
  });
});
