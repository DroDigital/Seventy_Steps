/**
 * The small signs a surveyor puts down for what grows and stands (2026-12-25, with the map's ground: they were dots): a wood is its crowns,
 * lit from the upper left with their shadow on the grass; a conifer is drawn from the side, as old maps draw them; a rock has its lit face
 * and its dark one. Each kind is drawn a few ways once, on a small canvas, and stamped wherever one stands. Sizes are in the sheet's
 * pixels (mapGround.ts ART_PX).
 */

import type { GroundTexture } from '../data/regions';

type Ink = CanvasRenderingContext2D;
export type Rgb = readonly [number, number, number];

export const css = (c: Rgb, a = 1): string => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const INK: Rgb = [34, 25, 20];

/** A small seeded random: the same map every time. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The colour a wood is washed with on each kind of ground. */
const LEAF: Readonly<Record<GroundTexture, Rgb>> = {
  grass: [82, 88, 56], mud: [78, 76, 54], sand: [104, 100, 62], snow: [108, 118, 112], slab: [82, 84, 86], stone: [74, 88, 78],
  flesh: [104, 70, 68], water: [74, 76, 104], rot: [76, 76, 50], dirt: [92, 82, 54], gravel: [86, 84, 68], leaves: [134, 80, 42],
};

const WAYS = 6; // how many ways each is drawn
const FINE = 2; // the stamps are drawn this much finer than the sheet
const stamps = new Map<string, HTMLCanvasElement>();

/** A stamp `size` sheet pixels across, drawn by `draw` about its middle the first time it is asked for. */
function stamp(key: string, size: number, draw: (g: Ink, r: () => number) => void, seed: number): HTMLCanvasElement {
  let c = stamps.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = Math.ceil(size * FINE);
    const g = c.getContext('2d')!;
    g.scale(FINE, FINE);
    g.translate(size / 2, size / 2);
    g.lineJoin = g.lineCap = 'round';
    draw(g, rng(seed));
    stamps.set(key, c);
  }
  return c;
}

/** A closed outline about the middle, its edge in `n` lobes. */
function crown(g: Ink, r: () => number, radius: number, n: number, deep: number): void {
  g.beginPath();
  const from = r() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + (i / n) * Math.PI * 2, from + ((i + 1) / n) * Math.PI * 2];
    const at = (t: number, k: number): [number, number] => [Math.cos(t) * k, Math.sin(t) * k];
    if (!i) g.moveTo(...at(a, radius * (1 - deep)));
    g.quadraticCurveTo(...at((a + b) / 2, radius * (1 + deep + r() * deep)), ...at(b, radius * (1 - deep)));
  }
  g.closePath();
}

/** A broad tree from above. */
function broadleaf(g: Ink, r: () => number, leaf: Rgb): void {
  const wash = mix(leaf, r() < 0.5 ? [150, 128, 74] : [54, 62, 46], r() * 0.28);
  g.save();
  g.translate(1.5, 1.8);
  crown(g, rng(7), 5.4, 7, 0.16);
  g.fillStyle = css(INK, 0.3);
  g.fill();
  g.restore();
  crown(g, r, 4.7 + r() * 0.9, 6 + Math.floor(r() * 3), 0.2);
  const light = g.createRadialGradient(-2, -2.2, 0.4, 0, 0, 6.4);
  light.addColorStop(0, css(mix(wash, [214, 198, 142], 0.24)));
  light.addColorStop(0.62, css(wash));
  light.addColorStop(1, css(mix(wash, INK, 0.36)));
  g.fillStyle = light;
  g.fill();
  g.strokeStyle = css(INK, 0.8);
  g.lineWidth = 0.6;
  g.stroke();
  g.strokeStyle = css(INK, 0.55);
  g.lineWidth = 0.5;
  g.beginPath();
  for (let i = 0; i < 6; i++) { // the boughs on its dark side
    const a = -0.3 + r() * 2.1;
    const k = 1.4 + r() * 2.4;
    g.moveTo(Math.cos(a) * k, Math.sin(a) * k);
    g.arc(Math.cos(a) * k - 0.8, Math.sin(a) * k - 0.8, 1.1, 0.2, 1.7);
  }
  g.stroke();
}

/** A conifer from the side, its foot at the middle. */
function conifer(g: Ink, r: () => number, leaf: Rgb): void {
  const wash = mix(leaf, [40, 56, 50], 0.5 + r() * 0.2);
  const high = 12 + r() * 2.5;
  g.fillStyle = css(INK, 0.28);
  g.beginPath();
  g.ellipse(2.2, 0.6, 4, 1.4, 0.25, 0, Math.PI * 2);
  g.fill();
  const tiers = 4;
  for (const [side, shade] of [[-1, 0.12], [1, 0.42]] as const) {
    g.beginPath();
    g.moveTo(0, -high);
    for (let i = 1; i <= tiers; i++) {
      const y = -high + (high * i) / tiers;
      const wide = 0.9 + (3.6 * i) / tiers;
      g.lineTo(side * wide, y + 0.4);
      if (i < tiers) g.lineTo(side * wide * 0.46, y - 0.5);
    }
    g.lineTo(0, -0.3);
    g.closePath();
    g.fillStyle = css(mix(side < 0 ? mix(wash, [208, 200, 150], 0.22) : wash, INK, shade));
    g.fill();
    g.strokeStyle = css(INK, 0.62);
    g.lineWidth = 0.45;
    g.stroke();
  }
}

function shrub(g: Ink, r: () => number, leaf: Rgb): void {
  for (let i = 0; i < 3; i++) {
    const [x, y, k] = [(r() - 0.5) * 3, (r() - 0.5) * 2.2, 0.9 + r() * 0.8];
    g.fillStyle = css(mix(leaf, INK, 0.28 + r() * 0.2), 0.9);
    g.beginPath();
    g.arc(x, y, k, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = css(INK, 0.4);
    g.lineWidth = 0.4;
    g.stroke();
  }
}

/** A boulder, or a horn of rock: its lit face and its dark one. */
function boulder(g: Ink, r: () => number, stone: Rgb): void {
  const n = 6 + Math.floor(r() * 2);
  const pts = Array.from({ length: n }, (_, i): [number, number] => {
    const a = (i / n) * Math.PI * 2 + r() * 0.3;
    const k = 6 * (0.72 + r() * 0.32);
    return [Math.cos(a) * k, Math.sin(a) * k * 0.86];
  });
  const outline = (): void => {
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
    g.closePath();
  };
  g.save();
  g.translate(1.6, 1.8);
  outline();
  g.fillStyle = css(INK, 0.32);
  g.fill();
  g.restore();
  outline();
  g.fillStyle = css(mix(stone, [226, 214, 184], 0.25));
  g.fill();
  g.save();
  g.clip();
  g.beginPath(); // the face away from the light, below a broken ridge
  g.moveTo(-7, 3.4);
  g.lineTo(-1.6, 0.4 + r());
  g.lineTo(1.2 + r(), -1.6);
  g.lineTo(3, -7);
  g.lineTo(8, -7);
  g.lineTo(8, 8);
  g.lineTo(-7, 8);
  g.closePath();
  g.fillStyle = css(mix(stone, INK, 0.52));
  g.fill();
  g.restore();
  outline();
  g.strokeStyle = css(INK, 0.8);
  g.lineWidth = 0.8;
  g.stroke();
}

function stump(g: Ink): void {
  g.fillStyle = css([146, 120, 84]);
  g.strokeStyle = css(INK, 0.7);
  g.lineWidth = 0.6;
  g.beginPath();
  g.arc(0, 0, 1.3, 0, Math.PI * 2);
  g.fill();
  g.stroke();
}

function tomb(g: Ink, r: () => number, crossed: boolean): void {
  g.lineWidth = 0.9;
  g.strokeStyle = css(INK, 0.86);
  if (crossed || r() < 0.3) {
    g.beginPath();
    g.moveTo(0, -2.6);
    g.lineTo(0, 1.8);
    g.moveTo(-1.5, -1.2);
    g.lineTo(1.5, -1.2);
    g.stroke();
    return;
  }
  g.beginPath(); // a headstone, its top round
  g.moveTo(-1.2, 1.4);
  g.lineTo(-1.2, -1);
  g.arc(0, -1, 1.2, Math.PI, 0);
  g.lineTo(1.2, 1.4);
  g.closePath();
  g.fillStyle = css([196, 186, 160]);
  g.fill();
  g.lineWidth = 0.6;
  g.stroke();
}

function flame(g: Ink, big: boolean): void {
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, big ? 7 : 4.6);
  glow.addColorStop(0, 'rgba(255,212,128,.72)');
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  g.fillStyle = glow;
  g.fillRect(-8, -8, 16, 16);
  g.fillStyle = big ? '#a4482a' : '#6a4a22';
  g.beginPath();
  g.arc(0, 0, big ? 1.7 : 1, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#ffe2a0';
  g.beginPath();
  g.arc(0, 0, big ? 0.9 : 0.55, 0, Math.PI * 2);
  g.fill();
}

/** The dark a wood lays on the ground under and about it: a wash as broad as three crowns, so that trees near each other read as one wood. */
export function pressShade(g: Ink, ground: GroundTexture, x: number, y: number, k = 1): void {
  const img = stamp(`shade|${ground}`, 48, (ink) => {
    const soft = ink.createRadialGradient(0, 0, 0, 0, 0, 24);
    const c = mix(LEAF[ground], [44, 40, 30], 0.35);
    soft.addColorStop(0, css(c, 0.3));
    soft.addColorStop(0.5, css(c, 0.17));
    soft.addColorStop(1, css(c, 0));
    ink.fillStyle = soft;
    ink.fillRect(-24, -24, 48, 48);
  }, 1);
  g.drawImage(img, x - 24 * k, y - 24 * k, 48 * k, 48 * k);
}

const STONE: Rgb = [128, 122, 112];
const DARK: Rgb = [70, 64, 74];

const ROUND_SIGNS = {
  tree: { size: 20, draw: broadleaf },
  pine: { size: 34, draw: conifer },
  bush: { size: 10, draw: shrub },
  rock: { size: 22, draw: (g: Ink, r: () => number) => boulder(g, r, STONE) },
  spire: { size: 22, draw: (g: Ink, r: () => number) => boulder(g, r, [92, 108, 100]) },
  cone: { size: 22, draw: (g: Ink, r: () => number) => boulder(g, r, [176, 174, 168]) },
  tower: { size: 22, draw: (g: Ink, r: () => number) => boulder(g, r, DARK) },
  stump: { size: 6, draw: (g: Ink) => stump(g) },
  log: { size: 6, draw: (g: Ink) => stump(g) },
  grave: { size: 10, draw: (g: Ink, r: () => number) => tomb(g, r, false) },
  cross: { size: 10, draw: (g: Ink, r: () => number) => tomb(g, r, true) },
  lamp: { size: 12, draw: (g: Ink) => flame(g, false) },
  firepit: { size: 16, draw: (g: Ink) => flame(g, true) },
} as const;
export type StampKind = keyof typeof ROUND_SIGNS;
export const isStamp = (kind: string): kind is StampKind => kind in ROUND_SIGNS;

/** Stamps one of `kind` at (x, y) on a sheet of `ground`, `k` times its own size; `seed` chooses which of the ways it is drawn. */
export function press(g: Ink, kind: StampKind, ground: GroundTexture, x: number, y: number, seed: number, k = 1): void {
  const { size, draw } = ROUND_SIGNS[kind];
  const way = seed % WAYS;
  const img = stamp(`${kind}|${ground}|${way}`, size, (ink, r) => draw(ink, r, LEAF[ground]), way * 977 + 13);
  const s = size * k;
  g.drawImage(img, x - s / 2, y - s / 2, s, s);
}
