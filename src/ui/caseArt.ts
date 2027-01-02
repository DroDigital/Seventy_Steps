/**
 * What the HUD's two instruments have of one maker (docs/HUD.md; 2026-12-29), for whatever of them is painted on a plain canvas: the compass (ui/compassArt.ts) and, where the graphics card does not
 * draw it, the vitals' (ui/plainInstrument.ts) are of the same brass, lit from the same side, with the same line about the case and the same dark in it. Units are the HUD's pixels, from the
 * instrument's middle.
 */

export type Ctx = CanvasRenderingContext2D;
export type Rgb = readonly [number, number, number];

export const TAU = Math.PI * 2;

export const rgb = (c: Rgb, a = 1): string => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`;

export const BRASS: { light: Rgb; mid: Rgb; dark: Rgb } = { light: [222, 196, 142], mid: [142, 115, 70], dark: [48, 37, 24] };

/** An arc's gradient from the lit side of the case (upper left) to the far one. */
export function lit(ctx: Ctx, r: number, near: string, mid: string, far: string): CanvasGradient {
  const g = ctx.createLinearGradient(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7);
  g.addColorStop(0, near);
  g.addColorStop(0.45, mid);
  g.addColorStop(1, far);
  return g;
}

export function circle(ctx: Ctx, r: number, x = 0, y = 0): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
}

/** A ring `wide` across, drawn along its middle `r`. */
export function band(ctx: Ctx, r: number, wide: number, style: string | CanvasGradient): void {
  ctx.lineWidth = wide;
  ctx.strokeStyle = style;
  circle(ctx, r);
  ctx.stroke();
}

/** The dark an instrument lies on, out to `rim`. */
export function darkBed(ctx: Ctx, rim: number): void {
  const dark = ctx.createRadialGradient(0, 0, 0, 0, 0, rim + 1.6);
  dark.addColorStop(0, 'rgba(9,7,12,.94)');
  dark.addColorStop(0.95, 'rgba(9,7,12,.9)');
  dark.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = dark;
  circle(ctx, rim + 1.6);
  ctx.fill();
}

/** The line of brass about the case, its outer edge at `rim`. */
export const rimLine = (ctx: Ctx, rim: number): void => band(ctx, rim - 0.6, 1.35, lit(ctx, rim, rgb(BRASS.light), rgb(BRASS.mid), rgb(BRASS.dark)));

/** The thinner one about what lies in the middle of it, at `r`. */
export const innerLine = (ctx: Ctx, r: number): void => band(ctx, r, 0.8, lit(ctx, r, rgb(BRASS.light, 0.72), rgb(BRASS.mid, 0.5), rgb(BRASS.dark, 0.95)));
