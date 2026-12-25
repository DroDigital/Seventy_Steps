/**
 * Volumetric Obsidian Veil & Living Mist (full-viewport, zero box edges):
 * Pre-bakes organic multi-octave fBm smoke-plume sprites once offscreen and layers curling
 * slate tendrils, a dark ground feathered away on every side, and softly drifting
 * dream motes across the entire viewport so no rectangular canvas edge or box can ever appear.
 * 2026-12-23: the plumes are drawn first and the ground over them, so the words stand on a calm dark and the mist moves about them and beyond
 * (it washed over the words, and everything read as one violet grey); the plumes are cooler; under reduced motion the mist hangs still.
 */

import { fbm as noise2 } from '../../core/noise';
import type { PanelRect, Skin } from '../menuSkin';
import { reducedMotion } from '../menuFx';
import { drawOffering } from './offering';
import { easeOut, lerp, rng, say, smooth } from './skinKit';

/** Bakes a smoke plume with a smooth radial falloff. The opening uses the earlier, softer plume texture. */
function makePlume(seed: number, rgb: readonly [number, number, number], soft: boolean): HTMLCanvasElement {
  const size = soft ? 192 : 256;
  const warpScale = soft ? 2.1 : 2;
  const warpStrength = soft ? 0.9 : 1.15;
  const octaves = soft ? 2 : 4;
  const falloff = soft ? 0.08 : 0.06;
  const threshold = soft ? 0.24 : 0.26;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const img = g.createImageData(size, size);
  const d = img.data;
  const half = size / 2;
  const ox = (seed * 13.7) % 97;
  const oy = (seed * 29.3) % 83;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x - half) / half;
      const ny = (y - half) / half;
      const r = Math.hypot(nx, ny);
      if (r >= 1) continue;
      const wx = noise2(nx * warpScale + ox, ny * warpScale + oy, 3, 2);
      const wy = noise2(nx * warpScale + ox + 17.3, ny * warpScale + oy + 9.1, 3, 2);
      const cloud = noise2(nx * 2.6 + wx * warpStrength + ox, ny * 2.6 + wy * warpStrength + oy, 4, octaves);
      let detail = cloud;
      if (!soft) {
        const ridge = 1 - Math.abs(noise2(nx * 4.2 - wy * 1.05 + ox + 5.2, ny * 4.2 + wx * 1.05 + oy + 3.7, 7, 3) * 2 - 1);
        detail = cloud * 0.68 + ridge * ridge * 0.32;
      }
      const edge = smooth(1, falloff, r);
      const tendril = smooth(threshold, 0.88, detail) * edge * edge;
      const idx = (y * size + x) * 4;
      d[idx] = rgb[0];
      d[idx + 1] = rgb[1];
      d[idx + 2] = rgb[2];
      d[idx + 3] = Math.round(tendril * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

type Plume = readonly [number, readonly [number, number, number]];
const PLUMES: readonly Plume[] = [
  [3, [112, 116, 152]], // cool silver smoke
  [11, [74, 78, 112]], // deep slate-indigo mist
  [23, [142, 134, 184]], // silver-violet wisp
  [37, [150, 134, 108]], // faint warm gaslight haze
];
const INTRO_PLUMES: readonly Plume[] = [
  [3, [126, 110, 174]], // cool eldritch lavender smoke
  [11, [82, 74, 118]], // deep slate-indigo mist
  [23, [154, 134, 198]], // silver-violet wisp
  [37, [148, 132, 108]], // faint warm gaslight haze
];
const menuPlumes: HTMLCanvasElement[] = [];
const introPlumes: HTMLCanvasElement[] = [];

function bakeOne(i: number, soft = false): HTMLCanvasElement {
  const cache = soft ? introPlumes : menuPlumes;
  const [seed, rgb] = (soft ? INTRO_PLUMES : PLUMES)[i]!;
  return cache[i] ??= makePlume(seed, rgb, soft);
}

// The plumes take about a fifth of a second to bake (measured): one in each idle moment after the page loads, so the first menu finds them made.
if (typeof document !== 'undefined' && typeof requestIdleCallback === 'function') {
  const next = (i: number): void => void requestIdleCallback(() => (bakeOne(i), i + 1 < PLUMES.length && next(i + 1)));
  next(0);
}

let darkGround: HTMLCanvasElement | null = null;
/** The dark under a panel's words, on a square: whole over a panel's own shape (its corners hold a title and a way back) and feathered away all round it. */
function ground(): HTMLCanvasElement {
  if (darkGround) return darkGround;
  const n = 160;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const img = g.createImageData(n, n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const [u, v] = [Math.abs((x + 0.5) / n - 0.5) * 2, Math.abs((y + 0.5) / n - 0.5) * 2];
      const r = (u ** 3.4 + v ** 3.4) ** (1 / 3.4);
      const at = (y * n + x) * 4;
      [img.data[at], img.data[at + 1], img.data[at + 2]] = [6, 5, 10];
      img.data[at + 3] = Math.round(255 * smooth(1, GROUND_HELD, r));
    }
  }
  g.putImageData(img, 0, 0);
  return (darkGround = c);
}
const GROUND_HELD = 0.62; // the share of its half-width the ground is whole over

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
  const skinMotes = isIntro ? motes.slice(0, 34) : motes;
  return {
    id: isIntro ? 'intro-mist' : 'mist',
    name: isIntro ? 'Obsidian Veil (Narration)' : 'Obsidian Veil',
    bleed: 0,
    fullViewport: true,
    pad: '34px 46px 26px',
    openMs: 820,
    maxRatio: 0.6, // (soft smoke: a coarse canvas shows no less of it, and is a third of the work: 2026-12-25)
    restFps: 30,
    build(vw, vh) {
      const sprites = PLUMES.map((_, i) => bakeOne(i, isIntro));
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

          const cx = smoothRect.x + smoothRect.w / 2;
          const cy = smoothRect.y + smoothRect.h / 2;
          const veilAlpha = smooth(0, 0.55, open);
          const swell = Math.sin(Math.min(1, pulse) * Math.PI); // the crown's swell: up as the offering gathers, down as it fades
          const still = !isIntro && reducedMotion();
          const at = still ? 41000 : ms; // (it hangs where it is, for one who asked that nothing drift)

          const veils = (): void => {
            if (fullBlend > 0.004) {
              // The pause menu, laid over the whole view: dark at the left and the right, where its words are, and the world between them
              g.globalAlpha = veilAlpha * fullBlend;
              ellipseGlow(g, vw * 0.1, vh * 0.5, vw * 0.45, vh * 0.86, [[0, 'rgba(5,4,9,0.95)'], [0.56, 'rgba(6,5,10,0.8)'], [1, 'rgba(6,5,11,0)']]);
              ellipseGlow(g, vw * 0.92, vh * 0.5, vw * 0.41, vh * 0.86, [[0, 'rgba(5,4,9,0.93)'], [0.56, 'rgba(6,5,10,0.74)'], [1, 'rgba(6,5,11,0)']]);
            }
            if (1 - fullBlend <= 0.004) return;
            if (isIntro) {
              g.globalAlpha = veilAlpha;
              ellipseGlow(g, cx, cy, smoothRect.w * 0.76 + 90, smoothRect.h * 0.72 + 85, [[0, 'rgba(6,5,10,0.86)'], [0.52, 'rgba(6,5,11,0.72)'], [0.78, 'rgba(7,6,12,0.34)'], [1, 'rgba(7,6,12,0)']]);
              ellipseGlow(g, cx, smoothRect.y + 44, smoothRect.w * 0.56, 170, [[0, 'rgba(154,132,208,0.14)'], [0.55, 'rgba(110,94,158,0.05)'], [1, 'rgba(0,0,0,0)']]);
              return;
            }
            const [gw, gh] = [smoothRect.w / GROUND_HELD * 0.92, smoothRect.h / GROUND_HELD * 0.96];
            g.globalAlpha = veilAlpha * (1 - fullBlend) * 0.9;
            g.drawImage(ground(), cx - gw / 2, cy - gh / 2, gw, gh);
          };
          if (isIntro) veils();

          // Layered volumetric fBm smoke plumes drifting and curling across the full viewport
          const span = Math.max(vw, vh);
          const ringWeight = 0.45 * (1 - fullBlend);
          for (const w of wisps) {
            const sp = sprites[w.sprite];
            const px = ((w.u + at * w.vx) % 1.3 + 1.3) % 1.3 - 0.15;
            const py = ((w.v + at * w.vy * (isIntro ? 1 : w.depth)) % 1.3 + 1.3) % 1.3 - 0.15;
            let x = px * vw + Math.sin(at * 0.00042 + w.sway) * 28;
            let y = py * vh + Math.cos(at * 0.00035 + w.sway) * 18;
            if (w.ring && ringWeight > 0.002) {
              // Pull inner plumes smoothly toward the panel's edge (gliding seamlessly from the pause menu to a page of it)
              x = lerp(x, cx + (px - 0.5) * (smoothRect.w * 1.15), ringWeight);
              y = lerp(y, cy + (py - 0.5) * (smoothRect.h * 1.1), ringWeight);
            }
            const drawW = span * w.scale * lerp(1.22, 1.0 - stir * 0.06, roll);
            const drawH = drawW * w.aspect;
            const al = w.alpha * roll * (1 + stir * 0.24 + swell * 0.12) * (isIntro ? 1 : 1.25);
            g.save();
            g.globalAlpha = Math.min(0.42, al);
            g.translate(x, y);
            g.rotate(w.rot + at * w.spin + stir * 0.2);
            g.drawImage(sp, -drawW / 2, -drawH / 2, drawW, drawH);
            g.restore();
          }
          if (!isIntro) veils();
          g.globalAlpha = 1;

          // 3. The offering taken (a level, a stone, a rite, a rest): the veil's motes drawn to the crown, the Elder Sign kindled there
          if (!isIntro && pulse > 0.01) {
            const crown = panel?.crown;
            const [ox, oy] = crown ? [smoothRect.x + crown.x, smoothRect.y + crown.y] : [cx, smoothRect.y + 60];
            g.globalAlpha = roll; // it comes and goes with the veil: kindled as the mist opens, gone with it if the menu closes on it
            drawOffering(g, ox, oy, smoothRect.w, 1 - pulse, reducedMotion(), crown?.unit ?? 1.07);
            g.globalAlpha = 1;
          }

          // 4. Rising atmospheric silver-violet & candlelight motes across the veil (soft halo + core)
          for (const m of skinMotes) {
            const yFrac = 1 - ((m.v + at * m.rate) % 1);
            const x = m.u * vw + Math.sin(at * 0.00075 + m.phase) * m.drift;
            const y = yFrac * vh;
            const edge = Math.sin(yFrac * Math.PI);
            const twinkle = 0.4 + 0.6 * Math.sin(at * 0.002 + m.phase);
            const alpha = edge * twinkle * ((isIntro ? 0.36 : 0.38) + swell * 0.16) * roll;
            if (alpha < 0.02) continue;
            const r = m.size * (1 + swell * 0.15);
            g.fillStyle = m.gold ? '#dec68c' : '#bca6eb';
            if (!isIntro && r > 1.25) {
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
          say(panel, base, open >= 1 ? {} : panel.dataset?.full !== undefined ? { opacity: k } : { opacity: k, filter: `blur(${(1 - k) * 6}px)` }); // (a page over the whole window only fades: to blur all of it anew each frame is what a slow computer waits for)
        },
      };
    },
  };
}

export const mist: Skin = createMistSkin('menu');
export const introMist: Skin = createMistSkin('intro');
