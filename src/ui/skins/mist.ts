/**
 * Volumetric Obsidian Veil & Living Mist (full-viewport, zero box edges):
 * Pre-bakes organic multi-octave fBm smoke-plume sprites once offscreen and layers curling
 * violet-slate tendrils, elliptical organic shadows, candlelight rim haze, and softly drifting
 * dream motes across the entire viewport so no rectangular canvas edge or box can ever appear.
 */

import { fbm as noise2 } from '../../core/noise';
import type { PanelRect, Skin } from '../menuSkin';
import { easeOut, lerp, rng, say, smooth } from './skinKit';

const SPRITE_SIZE = 256;

/** Bakes a silky, multi-octave ridged fBm smoke plume with smooth radial falloff to zero. */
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
      // Domain-warped 4-octave fBm + ridged filaments for fine curling smoke tendrils
      const wx = noise2(nx * 2.0 + ox, ny * 2.0 + oy, 3, 2);
      const wy = noise2(nx * 2.0 + ox + 17.3, ny * 2.0 + oy + 9.1, 3, 2);
      const cloud = noise2(nx * 2.6 + wx * 1.15 + ox, ny * 2.6 + wy * 1.15 + oy, 4, 4);
      const ridge = 1 - Math.abs(noise2(nx * 4.2 - wy * 1.05 + ox + 5.2, ny * 4.2 + wx * 1.05 + oy + 3.7, 7, 3) * 2 - 1);
      const detail = cloud * 0.68 + ridge * ridge * 0.32;
      const edge = smooth(1, 0.06, r);
      const tendril = smooth(0.26, 0.88, detail) * edge * edge;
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

const PLUMES: readonly (readonly [number, readonly [number, number, number]])[] = [
  [3, [126, 110, 174]], // cool eldritch lavender smoke
  [11, [82, 74, 118]], // deep slate-indigo mist
  [23, [154, 134, 198]], // silver-violet wisp
  [37, [148, 132, 108]], // faint warm gaslight haze
];
const baked: HTMLCanvasElement[] = [];
const bakeOne = (i: number): HTMLCanvasElement => (baked[i] ??= makePlume(PLUMES[i][0], PLUMES[i][1]));

function plumes(): HTMLCanvasElement[] {
  return PLUMES.map((_, i) => bakeOne(i));
}

// The plumes take about a fifth of a second to bake (measured): one in each idle moment after the page loads, so the first menu finds them made.
if (typeof document !== 'undefined' && typeof requestIdleCallback === 'function') {
  const next = (i: number): void => void requestIdleCallback(() => (bakeOne(i), i + 1 < PLUMES.length && next(i + 1)));
  next(0);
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
    depth: i < 10 ? 0.65 : 1.0, // parallax layer for deep atmospheric drift
  }));
})();

const motes = (() => {
  const r = rng(53);
  return Array.from({ length: 36 }, (_, i) => ({
    u: r(),
    v: r(),
    rate: 0.000024 + r() * 0.000042,
    drift: 14 + r() * 24,
    phase: r() * 6.28,
    size: 0.8 + r() * 1.6,
    gold: i % 3 === 0,
  }));
})();

function createMistSkin(mode: 'menu' | 'intro'): Skin {
  const isIntro = mode === 'intro';
  return {
    id: isIntro ? 'intro-mist' : 'mist',
    name: isIntro ? 'Obsidian Veil (Narration)' : 'Obsidian Veil',
    bleed: 0,
    fullViewport: true,
    pad: isIntro ? '34px 44px 30px' : '38px 44px 32px',
    openMs: isIntro ? 1100 : 820,
    maxRatio: 1,
    build(vw, vh) {
      const sprites = plumes();
      const smoothRect = { x: 0, y: 0, w: 0, h: 0, at: -1 };
      let fullBlend = -1;
      return {
        draw(g, ms, open, stir, pulse = 0, panel?: PanelRect) {
          const roll = easeOut(open);
          const target = panel && panel.w > 0 ? panel : { x: vw * 0.2, y: vh * 0.15, w: vw * 0.6, h: vh * 0.7 };
          const targetFull = !isIntro && (panel?.full ?? (target.w >= vw * 0.92 && target.h >= vh * 0.92));
          const goalFull = targetFull ? 1 : 0;
          const reset = smoothRect.at < 0 || ms < smoothRect.at || ms < 40 || !smoothRect.w;
          if (reset) Object.assign(smoothRect, target, { at: -1 });
          else if (!targetFull && fullBlend > 0.98) Object.assign(smoothRect, { x: target.x, y: target.y, w: target.w, h: target.h });
          const dtMs = smoothRect.at < 0 ? 0 : Math.max(0, ms - smoothRect.at);
          const k = smoothRect.at < 0 ? 1 : 1 - Math.exp(-dtMs / 100);
          smoothRect.at = ms;
          if (!targetFull || fullBlend < 0) {
            smoothRect.x = lerp(smoothRect.x, target.x, k);
            smoothRect.y = lerp(smoothRect.y, target.y, k);
            smoothRect.w = lerp(smoothRect.w, target.w, k);
            smoothRect.h = lerp(smoothRect.h, target.h, k);
          }
          fullBlend = reset || fullBlend < 0 ? goalFull : lerp(fullBlend, goalFull, 1 - Math.exp(-dtMs / 140));
          if (Math.abs(fullBlend - goalFull) < 0.003) fullBlend = goalFull;

          const cx = isIntro ? vw * 0.5 : smoothRect.x + smoothRect.w / 2;
          const cy = isIntro ? vh * 0.5 : smoothRect.y + smoothRect.h / 2;
          const veilAlpha = smooth(0, 0.55, open);

          // 1. Organic atmospheric ground & elliptical obsidian veils (smoothly crossfaded between full & centered)
          if (isIntro) {
            g.globalAlpha = veilAlpha;
            const breath = 0.5 + 0.5 * Math.sin(ms * 0.00048);
            ellipseGlow(g, cx, cy, vw * 0.78, vh * 0.84, [[0, `rgba(18,14,31,${0.86 + breath * 0.08})`], [0.48, 'rgba(10,8,18,0.88)'], [1, 'rgba(4,4,8,0.96)']]);
            ellipseGlow(g, vw * 0.22 + Math.sin(ms * 0.00024) * 34, vh * 0.34, vw * 0.46, vh * 0.52, [[0, `rgba(92,76,144,${0.14 + stir * 0.06})`], [0.6, 'rgba(54,44,88,0.06)'], [1, 'rgba(0,0,0,0)']]);
            ellipseGlow(g, vw * 0.8 + Math.cos(ms * 0.0002) * 28, vh * 0.72, vw * 0.44, vh * 0.48, [[0, `rgba(128,108,88,${0.09 + pulse * 0.05})`], [0.58, 'rgba(72,58,104,0.045)'], [1, 'rgba(0,0,0,0)']]);
          } else {
            if (fullBlend > 0.004) {
              // Asymmetric full-viewport Pause menu: feathered obsidian veils on left and right, open window in the middle
              g.globalAlpha = veilAlpha * fullBlend;
              ellipseGlow(g, vw * 0.14, vh * 0.5, vw * 0.42, vh * 0.82, [[0, 'rgba(5,4,9,0.92)'], [0.52, 'rgba(6,5,11,0.68)'], [1, 'rgba(6,5,11,0)']]);
              ellipseGlow(g, vw * 0.88, vh * 0.5, vw * 0.36, vh * 0.76, [[0, 'rgba(5,4,9,0.86)'], [0.55, 'rgba(6,5,11,0.52)'], [1, 'rgba(6,5,11,0)']]);
            }
            if (1 - fullBlend > 0.004) {
              // Centered Sanctuary / Sub-menu: lush soft elliptical shadow + crown glow
              g.globalAlpha = veilAlpha * (1 - fullBlend);
              ellipseGlow(g, cx, cy, smoothRect.w * 0.76 + 90, smoothRect.h * 0.72 + 85, [[0, 'rgba(6,5,10,0.86)'], [0.52, 'rgba(6,5,11,0.72)'], [0.78, 'rgba(7,6,12,0.34)'], [1, 'rgba(7,6,12,0)']]);
              ellipseGlow(g, cx, smoothRect.y + 44, smoothRect.w * 0.56, 170, [[0, `rgba(154,132,208,${0.14 + pulse * 0.16})`], [0.55, `rgba(110,94,158,${0.05 + pulse * 0.06})`], [1, 'rgba(0,0,0,0)']]);
            }
          }

          // 2. Layered volumetric fBm smoke plumes drifting and curling across the full viewport
          const span = Math.max(vw, vh);
          const ringWeight = !isIntro ? 0.45 * (1 - fullBlend) : 0;
          for (const w of wisps) {
            const sp = sprites[w.sprite];
            const driftX = w.vx * (isIntro ? 1.15 * w.depth : 1);
            const px = ((w.u + ms * driftX) % 1.3 + 1.3) % 1.3 - 0.15;
            const py = ((w.v + ms * w.vy * w.depth) % 1.3 + 1.3) % 1.3 - 0.15;
            let x = px * vw + Math.sin(ms * 0.00042 + w.sway) * 28 + (isIntro ? stir * 22 * w.depth : 0);
            let y = py * vh + Math.cos(ms * 0.00035 + w.sway) * 18;
            if (w.ring && ringWeight > 0.002) {
              // Pull inner plumes smoothly toward the sanctuary perimeter (gliding seamlessly on Pause <-> Submenu)
              x = lerp(x, cx + (px - 0.5) * (smoothRect.w * 1.15), ringWeight);
              y = lerp(y, cy + (py - 0.5) * (smoothRect.h * 1.1), ringWeight);
            }
            const baseScale = isIntro ? w.scale * lerp(1.12, 0.92, w.depth - 0.5) : w.scale;
            const drawW = span * baseScale * lerp(1.22, 1.0 - stir * 0.06, roll);
            const drawH = drawW * w.aspect;
            const al = w.alpha * (isIntro ? 1.12 : 1) * roll * (1 + stir * 0.24 + pulse * 0.26);
            g.save();
            g.globalAlpha = Math.min(0.42, al);
            g.translate(x, y);
            g.rotate(w.rot + ms * w.spin + stir * 0.2);
            g.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
            g.restore();
          }

          if (isIntro) {
            // Velvety obsidian reading heart + delicate crown aura behind the narration card
            g.globalAlpha = veilAlpha;
            ellipseGlow(g, cx, cy, Math.max(smoothRect.w * 0.72, vw * 0.34), Math.max(smoothRect.h * 0.85, vh * 0.32), [
              [0, 'rgba(6,5,11,0.58)'],
              [0.62, 'rgba(6,5,11,0.28)'],
              [1, 'rgba(6,5,11,0)'],
            ]);
            ellipseGlow(g, cx, cy - 18, Math.max(smoothRect.w * 0.62, vw * 0.28), 190, [
              [0, `rgba(154,132,208,${0.095 + pulse * 0.14 + stir * 0.04})`],
              [0.55, `rgba(110,94,158,${0.035 + pulse * 0.05})`],
              [1, 'rgba(0,0,0,0)'],
            ]);
            // Soft outer vignette framing the edges like the Pause / Sanctuary screens
            const vig = g.createRadialGradient(cx, cy, Math.min(vw, vh) * 0.32, cx, cy, Math.hypot(vw, vh) * 0.58);
            vig.addColorStop(0, 'rgba(0,0,0,0)');
            vig.addColorStop(0.72, 'rgba(4,3,7,0.38)');
            vig.addColorStop(1, 'rgba(2,2,5,0.82)');
            g.fillStyle = vig;
            g.fillRect(0, 0, vw, vh);
          }

          // 3. Soft expanding gossamer veil ring on ritual pulse (level-up, reinforcement, rest, card turn)
          if (pulse > 0.01) {
            const prog = 1 - pulse;
            const ringR = lerp(42, Math.hypot(smoothRect.w, smoothRect.h) * (isIntro ? 0.62 : 0.55), easeOut(prog));
            g.save();
            g.globalAlpha = pulse * (isIntro ? 0.22 : 0.34);
            g.strokeStyle = 'rgba(190,168,236,1)';
            g.lineWidth = 1.25;
            g.beginPath();
            g.arc(cx, cy, ringR, 0, Math.PI * 2);
            g.stroke();
            g.restore();
          }

          // 4. Rising atmospheric silver-violet & candlelight motes across the veil (soft halo + core)
          for (const m of motes) {
            const yFrac = 1 - ((m.v + ms * m.rate) % 1);
            const x = m.u * vw + Math.sin(ms * 0.00075 + m.phase) * m.drift;
            const y = yFrac * vh;
            const edge = Math.sin(yFrac * Math.PI);
            const twinkle = 0.4 + 0.6 * Math.sin(ms * 0.002 + m.phase);
            const alpha = edge * twinkle * ((isIntro ? 0.44 : 0.38) + pulse * 0.38) * roll;
            if (alpha < 0.02) continue;
            const r = m.size * (1 + pulse * 0.3);
            g.fillStyle = m.gold ? '#dec68c' : '#bca6eb';
            if (r > 1.25) {
              g.globalAlpha = alpha * 0.22;
              g.beginPath();
              g.arc(x, y, r * 2.5, 0, Math.PI * 2);
              g.fill();
            }
            g.globalAlpha = alpha;
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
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
}

export const mist: Skin = createMistSkin('menu');
export const introMist: Skin = createMistSkin('intro');
