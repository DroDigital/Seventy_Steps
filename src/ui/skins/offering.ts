/**
 * The offering taken: what the mist does when a level, a stone or a rite is bought at an Elder Sign
 * (and as a rest opens the menu). Motes of the veil are drawn inward to the panel's crown, where the
 * branch of the Elder Sign traces itself in candle-light, holds a breath and lets a few embers rise
 * as it fades. Pure canvas drawing over `p`, the share of the pulse gone (0..1); nothing here keeps state.
 */

import { easeOut, rng, smooth } from './skinKit';

const VIOLET = [188, 166, 235] as const;
const GOLD = [222, 198, 140] as const;
const rgba = (c: readonly number[], a: number): string => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})`;

/** The Elder Sign's branch, in elderAstrolabeSvg's own units, so it kindles exactly over the astrolabe's: each stroke traced from its first point. */
const BRANCH: readonly (readonly [number, number, number, number])[] = [
  [0, 17, 0, -18], // the stem, from its root up
  [0, -5.5, 8.6, -16],
  [0, -5.5, -8.6, -16],
  [0, 5.2, 9.2, -3.2],
  [0, 5.2, -9.2, -3.2],
];
const TIPS: readonly (readonly [number, number])[] = [[0, -18], [8.6, -16], [-8.6, -16], [9.2, -3.2], [-9.2, -3.2], [0, 17]];

/** The motes drawn in: a start bearing, a delay, the turn of their spiral, their size and light. */
const GATHER = (() => {
  const r = rng(71);
  return Array.from({ length: 18 }, (_, i) => ({ a: (i / 18) * Math.PI * 2 + r() * 0.3, lag: r() * 0.16, turn: 0.6 + r() * 0.7, reach: 0.75 + r() * 0.4, size: 0.9 + r() * 1.1, gold: i % 3 === 0 }));
})();
/** The embers let go as the sign fades. */
const EMBERS = (() => {
  const r = rng(83);
  return Array.from({ length: 7 }, () => ({ x: (r() - 0.5) * 22, lag: r() * 0.12, rise: 26 + r() * 34, sway: r() * 6.28, size: 0.8 + r() * 0.9 }));
})();

export const OFFERING_MS = 1650; // the whole of it: gathering, kindling, a held breath, the fading

/**
 * Draws the offering about (x, y), the centre of the panel's astrolabe, for a panel `w` wide; `p` 0..1 is the share gone,
 * `still` asks for the quiet form (reduced motion: the sign glows in place, nothing travels), `unit` the astrolabe's pixels to one of its units.
 */
export function drawOffering(g: CanvasRenderingContext2D, x: number, y: number, w: number, p: number, still = false, unit = 1): void {
  if (p <= 0 || p >= 1) return;
  const kindle = smooth(0.34, 0.52, p) * (1 - smooth(0.62, 1, p)); // the sign's light: up as the motes arrive, a breath held, a long fade
  const trace = still ? 1 : easeOut(smooth(0.3, 0.56, p)); // how much of the branch is drawn
  g.save();
  g.globalCompositeOperation = 'lighter';

  // 1. The motes of the veil drawn in on a slow spiral, quickening as they come.
  if (!still) {
    const span = Math.min(260, w * 0.5);
    for (const m of GATHER) {
      const e = Math.min(1, Math.max(0, (p - m.lag) / 0.4));
      if (e <= 0 || e >= 1) continue;
      const pull = e * e * e;
      const ang = m.a + m.turn * pull * 2.2;
      const rad = span * m.reach * (1 - pull) + 3;
      const mx = x + Math.cos(ang) * rad;
      const my = y + Math.sin(ang) * rad * 0.62;
      const a = Math.sin(e * Math.PI) * 0.7;
      const c = m.gold ? GOLD : VIOLET;
      g.fillStyle = rgba(c, a * 0.22);
      g.beginPath();
      g.arc(mx, my, m.size * 2.6, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = rgba(c, a);
      g.beginPath();
      g.arc(mx, my, m.size, 0, Math.PI * 2);
      g.fill();
    }
  }

  if (kindle > 0.005) {
    // 2. A low bloom of candle-light under the sign, warm at its heart, violet at its edge.
    const glow = 40 * unit;
    const bloom = g.createRadialGradient(x, y, 0, x, y, glow);
    bloom.addColorStop(0, rgba(GOLD, 0.15 * kindle));
    bloom.addColorStop(0.45, rgba(VIOLET, 0.08 * kindle));
    bloom.addColorStop(1, rgba(VIOLET, 0));
    g.fillStyle = bloom;
    g.beginPath();
    g.arc(x, y, glow, 0, Math.PI * 2);
    g.fill();

    // 3. A broken ward about it, two arcs and their ticks, settling inward onto the astrolabe's own ring as it turns.
    const ward = (28 - 5.5 * easeOut(smooth(0.35, 0.8, p))) * unit;
    const turn = p * 0.7;
    g.strokeStyle = rgba(VIOLET, 0.42 * kindle);
    g.lineWidth = 0.8;
    for (const from of [turn, turn + Math.PI]) {
      g.beginPath();
      g.arc(x, y, ward, from + 0.32, from + Math.PI - 0.32);
      g.stroke();
    }
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = turn + i * (Math.PI / 2);
      g.moveTo(x + Math.cos(a) * (ward - 2.2), y + Math.sin(a) * (ward - 2.2));
      g.lineTo(x + Math.cos(a) * (ward + 2.2), y + Math.sin(a) * (ward + 2.2));
    }
    g.stroke();
  }

  // 4. The branch traced in light, stem first, then each pair of boughs; a soft halo pass, then the line.
  if (trace > 0 && kindle > 0.005) {
    const s = unit * (1 + 0.05 * (1 - smooth(0.4, 0.75, p))); // a hair larger as it kindles, settling onto the drawing under it
    const segs = BRANCH.map(([x0, y0, x1, y1], i) => {
      const from = i === 0 ? 0 : 0.35 + Math.floor((i - 1) / 2) * 0.3;
      const f = Math.min(1, Math.max(0, (trace - from) / (i === 0 ? 0.45 : 0.35)));
      return [x0, y0, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, f] as const;
    });
    for (const [width, alpha, colour] of [[3.8, 0.16, GOLD], [1.45, 0.6, [236, 224, 196]]] as const) {
      g.strokeStyle = rgba(colour, alpha * kindle);
      g.lineWidth = width * unit;
      g.lineCap = 'round';
      g.beginPath();
      for (const [x0, y0, x1, y1, f] of segs) {
        if (f <= 0) continue;
        g.moveTo(x + x0 * s, y + y0 * s);
        g.lineTo(x + x1 * s, y + y1 * s);
      }
      g.stroke();
    }
    if (trace >= 1) {
      g.fillStyle = rgba(GOLD, 0.55 * kindle);
      for (const [tx, ty] of TIPS) {
        g.beginPath();
        g.arc(x + tx * s, y + ty * s, 1.1 * unit, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // 5. The embers it lets go, rising and thinning as the light goes out of it.
  if (!still) {
    for (const m of EMBERS) {
      const e = Math.min(1, Math.max(0, (p - 0.56 - m.lag) / 0.36));
      if (e <= 0 || e >= 1) continue;
      const ex = x + m.x * unit * 0.7 + Math.sin(e * 3.4 + m.sway) * 3;
      const ey = y - 18 * unit - m.rise * easeOut(e);
      g.fillStyle = rgba(GOLD, Math.sin(e * Math.PI) * 0.55);
      g.beginPath();
      g.arc(ex, ey, m.size * (1 - e * 0.5), 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}
