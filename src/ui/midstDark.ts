/**
 * The dark before he finds himself among them (docs/OUTSIDENESS.md 8.3, V): two green eyes, then ten, then a hundred, each pair where a cat will be seen sitting as the night comes back
 * behind them. A canvas of the game's own coarse pixels over the picture, under the bars and the words of a scene; it takes no click and is gone when the scene is.
 */

import { PICTURE_LAYER } from './uiScale';

/** A pair of eyes: where on the picture, 0..1 each way, how far apart and how large, in the coarse picture's pixels, and how bright. */
export interface Eyes { x: number; y: number; apart: number; size: number; bright: number }

const [W, H] = [640, 360];
const HALO = [[3.4, 0.05], [2.2, 0.09], [1.3, 0.2]] as const; // how far about an eye its light is seen, of the eye's own size, and how much of it

export interface MidstDark {
  /** `black`: how much of the picture is dark, 0..1. */
  show(black: number, eyes: readonly Eyes[]): void;
  hide(): void;
  /** The canvas, for the tools; none while there is no dark. */
  readonly canvas: () => HTMLCanvasElement | null;
}

export function createMidstDark(): MidstDark {
  let canvas: HTMLCanvasElement | null = null;
  const make = (): HTMLCanvasElement => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [W, H];
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = `${PICTURE_LAYER};pointer-events:none;image-rendering:pixelated;z-index:4`;
    document.body.appendChild(c);
    return (canvas = c);
  };
  return {
    canvas: () => canvas,
    show(black, eyes) {
      const x = (canvas ?? make()).getContext('2d')!;
      x.clearRect(0, 0, W, H);
      x.fillStyle = `rgba(0,0,0,${Math.min(1, Math.max(0, black)).toFixed(3)})`;
      x.fillRect(0, 0, W, H);
      for (const { x: ex, y: ey, apart, size, bright } of eyes) {
        if (bright <= 0.02) continue;
        const r = Math.max(1, Math.round(size));
        for (const s of [-1, 1]) {
          const [px, py] = [Math.round(ex * W + (s * Math.max(r * 2 + 2, apart)) / 2), Math.round(ey * H)];
          for (const [w, a] of HALO) { // (in steps, as the picture's own lights fall off)
            x.fillStyle = `rgba(120,190,70,${(a * bright).toFixed(3)})`;
            x.beginPath();
            x.arc(px + r / 2, py + r / 2, r * w, 0, Math.PI * 2);
            x.fill();
          }
          x.fillStyle = `rgba(206,250,132,${bright.toFixed(3)})`; // (whole, without a slit: in the dark it is wide open, and it is the back of the eye that shines)
          if (r < 4) x.fillRect(px, py, r, r);
          else { // near, it is round
            x.fillRect(px + 1, py, r - 2, r);
            x.fillRect(px, py + 1, r, r - 2);
          }
        }
      }
    },
    hide() {
      canvas?.remove();
      canvas = null;
    },
  };
}
