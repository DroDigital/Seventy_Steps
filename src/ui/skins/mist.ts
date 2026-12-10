/**
 * Volumetric Obsidian Veil & Living Mist (full-viewport, zero box edges):
 * Pre-bakes organic multi-octave fBm smoke-plume sprites once offscreen and layers curling
 * violet-slate tendrils, elliptical organic shadows, candlelight rim haze, and softly drifting
 * dream motes across the entire viewport so no rectangular canvas edge or box can ever appear.
 */

import { fbm as noise2 } from '../../core/noise';
import type { PanelRect, Skin } from '../menuSkin';
import { easeOut, lerp, rng, say, smooth } from './skinKit';

const SPRITE_SIZE = 192;

/** Bakes a wispy, irregular multi-octave fBm smoke plume with smooth radial falloff to zero. */
function makePlume(seed: number, rgb: readonly [number, number, number]): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = SPRITE_SIZE;
  const g = c.getContext('2d')!;
  const img = g.createImageData(SPRITE_SIZE, SPRITE_SIZE);
  const d = img.data;
  const half = SPRITE_SIZE / 2;
  const ox = (seed * 13.7) % 97;
  const oy = (seed * 29.3) % 83;
  for (let y = 0; y < SPRITE_SIZE; y++) {
    for (let x = 0; x < SPRITE_SIZE; x++) {
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const r = Math.hypot(nx, ny);
      if (r >= 1) continue;
      // Domain-warped fBm for genuine wispy tendrils instead of uniform circles
      const wx = noise2(nx * 2.1 + ox, ny * 2.1 + oy, 3, 2);
      const wy = noise2(nx * 2.1 + ox + 17.3, ny * 2.1 + oy + 9.1, 3, 2);
      const cloud = noise2(nx * 2.6 + wx * 0.9 + ox, ny * 2.6 + wy * 0.9 + oy, 4, 2);
      const edge = smooth(1, 0.08, r);
      const tendril = smooth(0.24, 0.88, cloud) * edge * edge;
      const idx = (y * SPRITE_SIZE + x) * 4;
      d[idx] = rgb[0];
      d[idx + 1] = rgb[1];
      d[idx + 2] = rgb[2];
      d[idx + 3] = Math.round(tendril * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

let cachedPlumes: HTMLCanvasElement[] | null = null;
function plumes(): HTMLCanvasElement[] {
  if (!cachedPlumes) {
    cachedPlumes = [
      makePlume(3, [126, 110, 174]),  // cool eldritch lavender smoke
      makePlume(11, [82, 74, 118]),   // deep slate-indigo mist
      makePlume(23, [154, 134, 198]), // silver-violet wisp
      makePlume(37, [148, 132, 108]), // faint warm gaslight haze
    ];
  }
  return cachedPlumes;
}

/** Draws a pure organic elliptical radial gradient (zero straight lines or rectangular corners). */
function ellipseGlow(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, stops: readonly (readonly [number, string])[]): void {
  if (rx <= 1 || ry <= 1) return;
  g.save();
  g.translate(cx, cy);
  g.scale(rx, ry);
  const grd = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [k, col] of stops) grd.addColorStop(k, col);
  g.fillStyle = grd;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

const wisps = (() => {
  const r = rng(19);
  return Array.from({ length: 24 }, (_, i) => ({
    sprite: i % 4,
    u: r(),
    v: r(),
    scale: 0.28 + r() * 0.42, // fraction of max(vw, vh)
    aspect: 0.72 + r() * 0.56,
    rot: r() * Math.PI * 2,
    spin: (r() - 0.5) * 0.00009,
    vx: (r() - 0.32) * 0.000018,
    vy: (r() - 0.5) * 0.00001,
    sway: r() * 6.28,
    alpha: 0.075 + r() * 0.105,
    ring: i < 14, // inner ring gathers around the menu; outer drapes the edges
  }));
})();

const motes = (() => {
  const r = rng(53);
  return Array.from({ length: 34 }, (_, i) => ({
    u: r(),
    v: r(),
    rate: 0.000024 + r() * 0.000042,
    drift: 14 + r() * 24,
    phase: r() * 6.28,
    size: 0.8 + r() * 1.6,
    gold: i % 3 === 0,
  }));
})();

const smoothRect = { x: 0, y: 0, w: 0, h: 0, at: -1 };

export const mist: Skin = {
  id: 'mist',
  name: 'Obsidian Veil',
  bleed: 0,
  fullViewport: true,
  pad: '38px 44px 32px',
  openMs: 820,
  maxRatio: 1,
  build(vw, vh) {
    const sprites = plumes();
    return {
      draw(g, ms, open, stir, pulse = 0, panel?: PanelRect) {
        const roll = easeOut(open);
        const target = panel && panel.w > 0 ? panel : { x: vw * 0.2, y: vh * 0.15, w: vw * 0.6, h: vh * 0.7 };
        const full = target.w >= vw * 0.92 && target.h >= vh * 0.92;
        if (ms < 40 || !smoothRect.w) Object.assign(smoothRect, target, { at: -1 });
        const k = smoothRect.at < 0 ? 1 : 1 - Math.exp(-Math.max(0, ms - smoothRect.at) / 100);
        smoothRect.at = ms;
        smoothRect.x = lerp(smoothRect.x, target.x, k);
        smoothRect.y = lerp(smoothRect.y, target.y, k);
        smoothRect.w = lerp(smoothRect.w, target.w, k);
        smoothRect.h = lerp(smoothRect.h, target.h, k);

        const cx = smoothRect.x + smoothRect.w / 2;
        const cy = smoothRect.y + smoothRect.h / 2;
        const veilAlpha = smooth(0, 0.55, open);

        // 1. Organic elliptical dark veils (never rectangular)
        g.globalAlpha = veilAlpha;
        if (full) {
          // Asymmetric full-viewport Pause menu: feathered obsidian veils on left and right, open window in the middle
          ellipseGlow(g, vw * 0.14, vh * 0.5, vw * 0.42, vh * 0.82, [
            [0, 'rgba(5,4,9,0.92)'],
            [0.52, 'rgba(6,5,11,0.68)'],
            [1, 'rgba(6,5,11,0)'],
          ]);
          ellipseGlow(g, vw * 0.88, vh * 0.5, vw * 0.36, vh * 0.76, [
            [0, 'rgba(5,4,9,0.86)'],
            [0.55, 'rgba(6,5,11,0.52)'],
            [1, 'rgba(6,5,11,0)'],
          ]);
        } else {
          // Centered Sanctuary / Sub-menu: lush soft elliptical shadow with zero straight sides
          ellipseGlow(g, cx, cy, smoothRect.w * 0.76 + 90, smoothRect.h * 0.72 + 85, [
            [0, 'rgba(6,5,10,0.86)'],
            [0.52, 'rgba(6,5,11,0.72)'],
            [0.78, 'rgba(7,6,12,0.34)'],
            [1, 'rgba(7,6,12,0)'],
          ]);
          // Subtle luminous violet-silver crown glow behind the page title
          ellipseGlow(g, cx, smoothRect.y + 44, smoothRect.w * 0.56, 170, [
            [0, `rgba(154,132,208,${0.14 + pulse * 0.16})`],
            [0.55, `rgba(110,94,158,${0.05 + pulse * 0.06})`],
            [1, 'rgba(0,0,0,0)'],
          ]);
        }

        // 2. Layered volumetric fBm smoke plumes drifting and curling across the full viewport
        const span = Math.max(vw, vh);
        for (const w of wisps) {
          const sp = sprites[w.sprite];
          const px = ((w.u + ms * w.vx) % 1.3 + 1.3) % 1.3 - 0.15;
          const py = ((w.v + ms * w.vy) % 1.3 + 1.3) % 1.3 - 0.15;
          let x = px * vw + Math.sin(ms * 0.00042 + w.sway) * 28;
          let y = py * vh + Math.cos(ms * 0.00035 + w.sway) * 18;
          if (w.ring && !full) {
            // Pull inner plumes softly toward the sanctuary perimeter so they cradle the text
            x = lerp(x, cx + (px - 0.5) * (smoothRect.w * 1.15), 0.45);
            y = lerp(y, cy + (py - 0.5) * (smoothRect.h * 1.1), 0.45);
          }
          const drawW = span * w.scale * lerp(1.22, 1.0 - stir * 0.06, roll);
          const drawH = drawW * w.aspect;
          const al = w.alpha * roll * (1 + stir * 0.18 + pulse * 0.25);
          g.save();
          g.globalAlpha = Math.min(0.45, al);
          g.translate(x, y);
          g.rotate(w.rot + ms * w.spin + stir * 0.16);
          g.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
          g.restore();
        }

        // 3. Soft expanding gossamer veil ring on ritual pulse (level-up, reinforcement, rest)
        if (pulse > 0.01) {
          const prog = 1 - pulse;
          const ringR = lerp(42, Math.hypot(smoothRect.w, smoothRect.h) * 0.55, easeOut(prog));
          g.save();
          g.globalAlpha = pulse * 0.34;
          g.strokeStyle = 'rgba(190,168,236,1)';
          g.lineWidth = 1.3;
          g.beginPath();
          g.arc(cx, cy, ringR, 0, Math.PI * 2);
          g.stroke();
          g.restore();
        }

        // 4. Rising atmospheric silver-violet & candlelight motes across the veil
        for (const m of motes) {
          const yFrac = 1 - ((m.v + ms * m.rate) % 1);
          const x = m.u * vw + Math.sin(ms * 0.00075 + m.phase) * m.drift;
          const y = yFrac * vh;
          const edge = Math.sin(yFrac * Math.PI);
          const twinkle = 0.4 + 0.6 * Math.sin(ms * 0.002 + m.phase);
          const alpha = edge * twinkle * (0.36 + pulse * 0.38) * roll;
          if (alpha < 0.02) continue;
          g.globalAlpha = alpha;
          g.fillStyle = m.gold ? '#dec68c' : '#bca6eb';
          g.beginPath();
          g.arc(x, y, m.size * (1 + pulse * 0.3), 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
      },
      words(panel, open, base) {
        const k = smooth(0.16, 1, open);
        say(panel, base, open >= 1 ? {} : { opacity: k, filter: `blur(${(1 - k) * 6}px)` });
      },
    };
  },
};
