import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rgbToHsv } from '../src/render/palette';
import { hasForm, formField } from '../src/render/reliefForm';
import { trueUv } from '../src/render/trueUv';
import { generateTexture, PATTERN_SHIFT, texelsOf, TEXTURE_KINDS, TEXTURE_SIZE, type TextureKind } from '../src/render/textures';

const S = TEXTURE_SIZE;
const lumaAt = (px: Uint8Array, x: number, y: number, S = TEXTURE_SIZE): number => {
  const i = (((y + S) % S) * S + ((x + S) % S)) * 4;
  return (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
};

/** Mean luma step between horizontal and vertical neighbours, across the wrap seam or inside. */
function meanStep(px: Uint8Array, seam: boolean, S: number): number {
  let sum = 0;
  for (let k = 0; k < S; k++) {
    if (seam) {
      sum += Math.abs(lumaAt(px, S - 1, k, S) - lumaAt(px, 0, k, S)) + Math.abs(lumaAt(px, k, S - 1, S) - lumaAt(px, k, 0, S));
    } else {
      for (let j = 0; j < S - 1; j++) {
        sum += (Math.abs(lumaAt(px, j, k, S) - lumaAt(px, j + 1, k, S)) + Math.abs(lumaAt(px, k, j, S) - lumaAt(px, k, j + 1, S))) / (S - 1);
      }
    }
  }
  return sum / (2 * S);
}

describe.each(TEXTURE_KINDS)('%s texture', (kind) => {
  const px = generateTexture(kind, 1);
  const S = texelsOf(kind); // (2026-12-23: what is painted has 256, the rest 128)

  it('is square, opaque RGBA and deterministic', () => {
    expect(px.length).toBe(S * S * 4);
    for (let i = 3; i < px.length; i += 4) expect(px[i]).toBe(255);
    expect(generateTexture(kind, 1)).toEqual(px);
    expect(generateTexture(kind, 2)).not.toEqual(px);
  });

  it('has visible detail', () => {
    const lumas = Array.from({ length: S * S }, (_, i) => lumaAt(px, i % S, Math.floor(i / S), S));
    const mean = lumas.reduce((a, b) => a + b, 0) / lumas.length;
    const sd = Math.sqrt(lumas.reduce((a, b) => a + (b - mean) ** 2, 0) / lumas.length);
    expect(sd).toBeGreaterThan(0.02);
  });

  it('tiles without a visible seam', () => {
    expect(meanStep(px, true, S)).toBeLessThan(meanStep(px, false, S) * 3 + 0.02);
  });

  it('stays muted: the world is coloured by its realm and its light, and only anomalies are saturated (round 32: natural grounds carry their own colours now)', () => {
    for (let i = 0; i < px.length; i += 4) {
      expect(rgbToHsv([px[i] / 255, px[i + 1] / 255, px[i + 2] / 255])[1]).toBeLessThan(0.72);
    }
  });
});

describe('a texture shifted along its own pattern (render/textures.ts PATTERN_SHIFT)', () => {
  /** How far the low tenth of a form (its joints) lies on low ground of the same form shifted: 0 where it falls as anywhere, 1 where joint lies on joint. */
  const agreement = (kind: TextureKind, dx: number, dy: number): number => {
    const h = formField(kind, 1)!;
    const n = Math.sqrt(h.length);
    const sorted = Float32Array.from(h).sort();
    const low = sorted[Math.floor(h.length * 0.1)];
    const mean = h.reduce((a, b) => a + b, 0) / h.length;
    let [here, there, count] = [0, 0, 0];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = h[y * n + x];
        if (v > low) continue;
        here += mean - v;
        there += mean - h[((y + Math.round(dy * n) + n) % n) * n + ((x + Math.round(dx * n) + n) % n)];
        count++;
      }
    }
    return count ? there / here : 0;
  };

  it.each(['slab', 'tile', 'brick', 'plaster', 'panel', 'clapboard', 'shingle', 'octa', 'rosette', 'keyed', 'encaustic', 'tomette', 'parquet'] as const)('%s lays its joints on its joints', (kind) => {
    const [dx, dy] = PATTERN_SHIFT[kind]!;
    expect(hasForm(kind)).toBe(true);
    expect(agreement(kind, dx, dy)).toBeGreaterThan(agreement(kind, dx + 0.043, dy + 0.047) + 0.12); // (against the same shift, some eleven texels off)
  });
});

describe('a built face at its true size (render/trueUv.ts)', () => {
  const span = (g: THREE.BufferGeometry, from: number): [number, number] => {
    const uv = g.getAttribute('uv');
    const [us, vs] = [[0, 1, 2, 3].map((k) => uv.getX(from + k)), [0, 1, 2, 3].map((k) => uv.getY(from + k))];
    return [Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs)];
  };

  it('lays a box two metres to the UV unit on every face, and leaves one that was laid right', () => {
    const g = trueUv(new THREE.BoxGeometry(3, 0.5, 1));
    expect(span(g, 0)[0]).toBeCloseTo(0.5); // (+x: a metre deep, half a metre high)
    expect(span(g, 0)[1]).toBeCloseTo(0.25);
    expect(span(g, 8)[0]).toBeCloseTo(1.5); // (+y: three metres by one)
    expect(span(g, 8)[1]).toBeCloseTo(0.5);
    const laid = [...g.getAttribute('uv').array];
    expect([...trueUv(g).getAttribute('uv').array]).toEqual(laid);
  });

  it("runs a rail's grain along it, and cuts it from one board", () => {
    const g = trueUv(new THREE.BoxGeometry(2, 0.1, 0.1), 6);
    const [across, along] = span(g, 16); // (+z: the long side)
    expect(along).toBeCloseTo(1);
    expect(across).toBeLessThan(0.08);
  });
});

describe('cloth texture', () => {
  it('keeps its broad folds while gaining fine surface detail', () => {
    const px = generateTexture('cloth', 1);
    const base = generateTexture('cloth', 1, false);
    let change = 0;
    for (let i = 0; i < px.length; i += 4) change += Math.abs(px[i] - base[i]);
    expect(change / (S * S)).toBeGreaterThan(1);
    expect(change / (S * S)).toBeLessThan(12);
    // The four-by-eight blocks carry the authored folds; keep their value
    // relationships even though the new relief varies within each block.
    const blocks: [number, number][] = [];
    for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 4) {
      let b = 0, d = 0;
      for (let dy = 0; dy < 8; dy++) for (let dx = 0; dx < 4; dx++) {
        b += lumaAt(base, x + dx, y + dy); d += lumaAt(px, x + dx, y + dy);
      }
      blocks.push([b / 32, d / 32]);
    }
    const mean = (j: number): number => blocks.reduce((sum, a) => sum + a[j], 0) / blocks.length;
    const a = mean(0), b = mean(1);
    const covariance = blocks.reduce((sum, p) => sum + (p[0] - a) * (p[1] - b), 0);
    const va = blocks.reduce((sum, p) => sum + (p[0] - a) ** 2, 0);
    const vb = blocks.reduce((sum, p) => sum + (p[1] - b) ** 2, 0);
    expect(covariance / Math.sqrt(va * vb)).toBeGreaterThan(0.9);
  });
});
