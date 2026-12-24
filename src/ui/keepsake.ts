/**
 * What a player may keep and show (round 26: nothing left the game): a picture of the dream as the
 * player sees it, taken with P (the canvas read the frame it is drawn, so the grade, mist and
 * sanity's warp are in it, the HUD not), scaled up whole-number times with hard edges; and the run's
 * card, its numbers drawn on a plate. Both are saved as PNGs (a download; the desktop shell too).
 */

import { canvasSerif } from './hudKit';
import { buildLogoArt } from './logoArt';
import { LOGO, SETTLED } from './logoPlan';
import { ACCENT, BRASS, BRIGHT, DIM } from './menuCss';
import { SIGNS } from './signs';

/** Offers `canvas` as a PNG named `name`. */
export function savePng(canvas: HTMLCanvasElement, name: string): void {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${name}.png` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }, 'image/png');
}

/** A copy of `src` scaled by a whole number of times, edges hard: a low-res picture kept large. */
export function enlarge(src: HTMLCanvasElement, times: number): HTMLCanvasElement {
  const out = Object.assign(document.createElement('canvas'), { width: src.width * times, height: src.height * times });
  const c = out.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  c.drawImage(src, 0, 0, out.width, out.height);
  return out;
}

/** Whole-number scale that brings a picture `w` wide to about 1600 pixels (1 when already as wide). */
export const scaleFor = (w: number): number => Math.max(1, Math.round(1600 / Math.max(1, w)));

/** The run's plate (2026-12-24, drawn anew): the ending's sign and its name, the run's numbers, and the game's own wordmark at the foot. */
export function runCard(name: string, rows: readonly [string, string][], sign: string = SIGNS.elder): HTMLCanvasElement {
  const [w, side, step, top] = [1000, 190, 48, 318];
  const [lw, lh] = LOGO.size;
  const h = top + rows.length * step + lh + 96;
  const cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = cv.getContext('2d')!;
  c.fillStyle = '#050506';
  c.fillRect(0, 0, w, h);
  const light = c.createRadialGradient(w / 2, 150, 0, w / 2, 150, 460);
  light.addColorStop(0, `${ACCENT}3a`);
  light.addColorStop(1, `${ACCENT}00`);
  c.fillStyle = light;
  c.fillRect(0, 0, w, h);
  c.textAlign = 'center';
  c.shadowColor = `${BRASS}aa`;
  c.shadowBlur = 30;
  c.fillStyle = BRASS;
  c.font = `92px ${canvasSerif()}`;
  c.fillText(sign, w / 2, 150);
  c.shadowBlur = 0;
  c.fillStyle = BRIGHT;
  c.font = `52px 'Seventy Titling',${canvasSerif()}`;
  c.fillText(name, w / 2, 232, w - 120);
  const rule = c.createLinearGradient(side - 60, 0, w - side + 60, 0);
  for (const [at, a] of [[0, '00'], [0.5, '99'], [1, '00']] as const) rule.addColorStop(at, `${ACCENT}${a}`);
  c.fillStyle = rule;
  c.fillRect(side - 60, 264, w - 2 * side + 120, 1.5);
  rows.forEach(([k, v], i) => {
    const y = top + i * step;
    c.textAlign = 'left';
    c.fillStyle = DIM;
    c.font = `25px ${canvasSerif()}`;
    c.fillText(k, side, y);
    c.textAlign = 'right';
    c.fillStyle = BRIGHT;
    c.font = `600 25px ${canvasSerif()}`;
    c.fillText(v, w - side, y);
  });
  const mark = Object.assign(document.createElement('canvas'), { width: lw, height: lh });
  const m = mark.getContext('2d')!;
  const image = m.createImageData(lw, lh);
  buildLogoArt().paint(image.data, SETTLED);
  m.putImageData(image, 0, 0);
  c.globalCompositeOperation = 'lighten'; // (the wordmark is drawn on black)
  c.drawImage(mark, (w - lw) / 2, h - lh - 40);
  return cv;
}
