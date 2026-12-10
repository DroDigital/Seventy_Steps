/**
 * The mist: the menu has no frame at all. The words stand on a dark ground with no edge, feathered out into
 * nothing, and a drift of cold mist with a purple cast turns slowly about them, thicker beyond the words than
 * behind them. It opens as the mist rolls in from beyond and settles, the words coming clear out of a blur.
 */

import type { Skin } from '../menuSkin';
import { easeOut, lerp, rng, say, smooth } from './skinKit';

const BLEED = 200; // the canvas reaches this far past the words; the mist and the ground are lost long before its edge
const FEATHER = 96; // how far the dark ground fades out beyond the words
const EDGE = 110; // how far in from the canvas's edge everything on it is faded out, so the canvas itself is never seen

/** A dark rectangle whose edge is lost: solid inside, fading to nothing over `f` pixels outside, sides and corners alike. */
function feathered(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, f: number, rgb: string, a: number): void {
  const fade = (grd: CanvasGradient): CanvasGradient => {
    for (const [k, v] of [[0, 1], [0.25, 0.8], [0.5, 0.45], [0.75, 0.16], [1, 0]] as const) grd.addColorStop(k, `rgba(${rgb},${a * v})`);
    return grd;
  };
  g.fillStyle = `rgba(${rgb},${a})`;
  g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const side = (gx0: number, gy0: number, gx1: number, gy1: number, rx: number, ry: number, rw: number, rh: number): void => {
    const grd = g.createLinearGradient(gx0, gy0, gx1, gy1);
    for (const [k, v] of [[0, 0], [0.25, 0.16], [0.5, 0.45], [0.75, 0.8], [1, 1]] as const) grd.addColorStop(k, `rgba(${rgb},${a * v})`);
    g.fillStyle = grd;
    g.fillRect(rx, ry, rw, rh);
  };
  side(0, y0 - f, 0, y0, x0, y0 - f, x1 - x0, f); // top
  side(0, y1 + f, 0, y1, x0, y1, x1 - x0, f); // bottom
  side(x0 - f, 0, x0, 0, x0 - f, y0, f, y1 - y0); // left
  side(x1 + f, 0, x1, 0, x1, y0, f, y1 - y0); // right
  for (const [cx, cy, rx, ry] of [[x0, y0, x0 - f, y0 - f], [x1, y0, x1, y0 - f], [x0, y1, x0 - f, y1], [x1, y1, x1, y1]] as const) {
    g.fillStyle = fade(g.createRadialGradient(cx, cy, 0, cx, cy, f));
    g.fillRect(rx, ry, f, f);
  }
}

/** One mask for the whole canvas: solid within, fading to nothing before its edge (so no cut of the mist is ever seen). */
function edgeMask(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w + BLEED * 2, h + BLEED * 2];
  const g = c.getContext('2d')!;
  g.translate(BLEED, BLEED);
  feathered(g, -BLEED + EDGE, -BLEED + EDGE, w + BLEED - EDGE, h + BLEED - EDGE, EDGE, '255,255,255', 1);
  return c;
}

// The mist is one weather, kept as the pages change: a new page is another size of the same mist, not a new mist.
const banks = (() => {
  const r = rng(11);
  return Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2 + r() * 0.45;
    return {
      a,
      ring: 0.92 + r() * 0.28,
      rad: 68 + r() * 96,
      al: 0.042 + r() * 0.078,
      spin: (r() - 0.5) * 0.00012,
      sway: r() * 6.28,
      warm: i % 5 === 0,
    };
  });
})();
const motes = (() => {
  const r = rng(37);
  return Array.from({ length: 28 }, (_, i) => ({
    u: r(),
    v: r(),
    rate: 0.000032 + r() * 0.000048,
    drift: (r() - 0.5) * 18,
    phase: r() * 6.28,
    size: 0.9 + r() * 1.5,
    gold: i % 3 === 0,
  }));
})();
const size = { w: 0, h: 0, at: -1 }; // the ground's size as drawn: it eases to each page's

export const mist: Skin = {
  id: 'mist',
  name: 'Obsidian Veil',
  bleed: BLEED,
  pad: '38px 44px 32px',
  openMs: 880,
  maxRatio: 1, // soft all through: drawn at the layout's own size
  build(w, h) {
    const mask = edgeMask(w, h);
    if (!size.w) [size.w, size.h] = [w, h];
    return {
      draw(g, ms, open, stir, pulse = 0) {
        const roll = easeOut(open);
        if (ms < 40) [size.w, size.h, size.at] = [w, h, -1]; // a menu opened anew starts at its own size
        const k = size.at < 0 ? 1 : 1 - Math.exp(-Math.max(0, ms - size.at) / 95);
        size.at = ms;
        [size.w, size.h] = [lerp(size.w, w, k), lerp(size.h, h, k)];
        const [sw, sh] = [size.w, size.h];
        const [cx, cy] = [w / 2, h / 2];

        // Feathered obsidian ground with no harsh edge
        g.globalAlpha = smooth(0, 0.55, open);
        feathered(g, (w - sw) / 2 + 4, (h - sh) / 2 + 4, (w + sw) / 2 - 4, (h + sh) / 2 - 4, FEATHER, '7,6,11', 0.78);

        // Subtle upper crown illumination behind the page header
        const crown = g.createRadialGradient(cx, (h - sh) / 2 + 34, 0, cx, (h - sh) / 2 + 34, Math.max(sw * 0.58, 220));
        crown.addColorStop(0, `rgba(154,132,202,${0.12 + pulse * 0.14})`);
        crown.addColorStop(0.55, `rgba(110,94,152,${0.045 + pulse * 0.05})`);
        crown.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = crown;
        g.fillRect(cx - sw, cy - sh, sw * 2, sh * 2);

        // Living curling violet-silver mist banks
        g.globalAlpha = roll;
        for (const b of banks) {
          const a = b.a + ms * b.spin + stir * 0.34;
          const out = lerp(1.85, b.ring - stir * 0.11, roll);
          const x = cx + Math.cos(a) * (sw / 2) * out + Math.sin(ms * 0.00058 + b.sway) * 11;
          const y = cy + Math.sin(a) * (sh / 2) * out + Math.cos(ms * 0.00048 + b.sway) * 9;
          const al = b.al * (1 + stir * 0.14 + pulse * 0.22);
          const grd = g.createRadialGradient(x, y, 0, x, y, b.rad);
          if (b.warm) {
            grd.addColorStop(0, `rgba(168,148,118,${al * 0.65})`);
            grd.addColorStop(0.5, `rgba(116,102,138,${al * 0.35})`);
          } else {
            grd.addColorStop(0, `rgba(146,126,188,${al})`);
            grd.addColorStop(0.5, `rgba(98,88,132,${al * 0.45})`);
          }
          grd.addColorStop(1, 'rgba(60,56,80,0)');
          g.fillStyle = grd;
          g.fillRect(x - b.rad, y - b.rad, b.rad * 2, b.rad * 2);
        }

        // Expanding gossamer veil ring on ritual pulse (level-up, reinforcement, rest)
        if (pulse > 0.01) {
          const prog = 1 - pulse;
          const ringR = lerp(36, Math.hypot(sw, sh) * 0.56, easeOut(prog));
          g.save();
          g.strokeStyle = `rgba(186,162,232,${pulse * 0.36})`;
          g.lineWidth = 1.4;
          g.beginPath();
          g.arc(cx, cy, ringR, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        // Gently rising silver-violet and pale antique-gold motes along the veil
        for (const m of motes) {
          const yFrac = (1 - ((m.v + ms * m.rate) % 1));
          const x = (w - sw) / 2 - 44 + m.u * (sw + 88) + Math.sin(ms * 0.0009 + m.phase) * m.drift;
          const y = (h - sh) / 2 - 36 + yFrac * (sh + 72);
          const edgeFade = Math.sin(yFrac * Math.PI);
          const shimmer = 0.45 + 0.55 * Math.sin(ms * 0.0022 + m.phase);
          const alpha = edgeFade * shimmer * (0.34 + pulse * 0.38) * roll;
          if (alpha < 0.02) continue;
          g.fillStyle = m.gold ? `rgba(218,194,136,${alpha})` : `rgba(184,162,230,${alpha})`;
          g.beginPath();
          g.arc(x, y, m.size * (1 + pulse * 0.35), 0, Math.PI * 2);
          g.fill();
        }

        g.globalAlpha = 1;
        g.globalCompositeOperation = 'destination-in';
        g.drawImage(mask, -BLEED, -BLEED, w + BLEED * 2, h + BLEED * 2);
        g.globalCompositeOperation = 'source-over';
      },
      words(panel, open, base) {
        const k = smooth(0.18, 1, open);
        say(panel, base, open >= 1 ? {} : { opacity: k, filter: `blur(${(1 - k) * 7}px)` });
      },
    };
  },
};
