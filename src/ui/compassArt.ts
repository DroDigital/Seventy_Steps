/**
 * The compass at the upper right, painted (docs/HUD.md; 2026-12-29): the ground about the investigator lies in its glass (ui/minimap.ts paints that), round it runs a ring of dark enamel with
 * the four winds and a graduation at every ten degrees, and over it the moon goes its way through the night in an arch, as on the moon dials of the old longcase clocks: up as the moon in the sky
 * goes up, and down as it goes down, past the marks where the deep of the night begins and where it wanes. It is of one make with the mind's dial (ui/caseArt.ts).
 * It paints and knows nothing of the game. Units are the HUD's pixels, from the compass's middle; an angle is measured clockwise from the top.
 */

import { COMPASS } from '../data/hudTuning';
import { band, BRASS, circle, darkBed, innerLine, lit, rgb, rimLine, TAU, type Ctx } from './caseArt';

const { PI, sin, cos, min, max, abs } = Math;
const { glass, ring, rim, night } = COMPASS;
const MIDDLE = (ring.from + ring.to) / 2; // where the letters stand on the ring

/** The dark the glass and the ring lie on, and the shadow they cast. */
export function paintBed(ctx: Ctx): void {
  const shadow = ctx.createRadialGradient(0, 2, rim - 3, 0, 2, rim + 9);
  shadow.addColorStop(0, 'rgba(0,0,0,.72)');
  shadow.addColorStop(0.4, 'rgba(0,0,0,.34)');
  shadow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadow;
  circle(ctx, rim + 9, 0, 2);
  ctx.fill();
  darkBed(ctx, rim);
}

/** What lies over the ground: the enamel about it, the shade the case throws on it, the light on the glass, and the brass. */
export function paintFace(ctx: Ctx): void {
  const shade = ctx.createRadialGradient(0, 0, glass * 0.78, 0, 0, glass);
  shade.addColorStop(0, 'rgba(6,4,8,0)');
  shade.addColorStop(0.6, 'rgba(6,4,8,.2)');
  shade.addColorStop(1, 'rgba(6,4,8,.62)');
  ctx.fillStyle = shade;
  circle(ctx, glass);
  ctx.fill();
  const light = ctx.createRadialGradient(glass * 0.3, glass * 0.4, glass * 0.7, glass * 0.3, glass * 0.4, glass * 1.5); // the window's light on the glass, along its upper left, as on the mind's dial
  light.addColorStop(0, 'rgba(230,236,255,0)');
  light.addColorStop(0.6, 'rgba(230,236,255,.02)');
  light.addColorStop(1, 'rgba(230,236,255,.17)');
  ctx.fillStyle = light;
  circle(ctx, glass);
  ctx.fill();
  band(ctx, MIDDLE, ring.to - ring.from, lit(ctx, ring.to, 'rgb(37,32,43)', 'rgb(22,18,27)', 'rgb(13,10,17)'));
  band(ctx, ring.to - 0.5, 1, 'rgba(0,0,0,.6)'); // the ring lies under the case's edge
  rimLine(ctx, rim);
  innerLine(ctx, glass + 0.4);
}

/** The ring's graduations, north at the top: a mark at every tenth degree, a longer one at every thirtieth, none where a wind's letter stands. The ring is laid on turned. */
export function paintRose(ctx: Ctx): void {
  ctx.lineCap = 'butt';
  for (let i = 0; i < 36; i++) {
    if (i % 9 === 0) continue;
    const a = (i / 36) * TAU;
    const long = i % 3 === 0;
    ctx.lineWidth = long ? 1.1 : 0.8;
    ctx.strokeStyle = rgb(BRASS.light, long ? 0.86 : 0.5);
    ctx.beginPath();
    ctx.moveTo(sin(a) * (ring.to - 1.2), -cos(a) * (ring.to - 1.2));
    ctx.lineTo(sin(a) * (ring.to - (long ? 6 : 3.8)), -cos(a) * (ring.to - (long ? 6 : 3.8)));
    ctx.stroke();
  }
}

/** How a letter is set: its face, its size, and the stroke that thickens a face with no bold of its own. */
export interface Hand {
  font: string;
  stroke: number;
}

/** The letters of the four winds (north, east, south, west) upright where the ring, turned by `yaw`, has them; one gives way to a point of `points` that lies on it. */
export function paintWinds(ctx: Ctx, letters: readonly string[], yaw: number, points: readonly number[], hand: Hand): void {
  ctx.save();
  ctx.font = hand.font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  letters.forEach((letter, i) => {
    const a = yaw + (i * PI) / 2;
    const near = points.reduce((least, p) => min(least, abs(((((p - a) % TAU) + TAU + PI) % TAU) - PI)), PI);
    ctx.globalAlpha = max(0, min(1, (near - 0.1) / 0.1));
    if (ctx.globalAlpha <= 0) return;
    ctx.fillStyle = ctx.strokeStyle = i ? '#cdc3b0' : '#f3d79a';
    const [x, y] = [sin(a) * MIDDLE, -cos(a) * MIDDLE + COMPASS.letter * 0.325]; // (half the height of a capital, so that it stands in the middle of the ring)
    ctx.fillText(letter, x, y);
    if (hand.stroke) {
      ctx.lineWidth = hand.stroke;
      ctx.strokeText(letter, x, y);
    }
  });
  ctx.restore();
}

/** The mark at the case's edge for where the investigator looks: at the top while the ring turns, going about where north is kept up. */
export function paintLubber(ctx: Ctx, turn: number): void {
  ctx.save();
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.moveTo(0, -(rim + 0.4));
  ctx.lineTo(-3.4, -(rim + 5.4));
  ctx.lineTo(3.4, -(rim + 5.4));
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(8,6,10,.85)';
  ctx.stroke();
  ctx.fillStyle = rgb(BRASS.light);
  ctx.fill();
  ctx.restore();
}

/** A point on the ring toward something that lies beyond the glass. */
export function paintPoint(ctx: Ctx, angle: number, colour: string): void {
  const [tip, back, half] = [ring.to - 0.4, ring.from + 1.4, 4.6];
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, -tip);
  ctx.lineTo(-half, -back);
  ctx.lineTo(0, -(back + 2.4));
  ctx.lineTo(half, -back);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(8,6,10,.92)';
  ctx.stroke();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

/** The night's arch and the moon on its way along it. `phase`: how much of the night is gone, 0..1; `parts`: where its hours begin. */
export function paintNight(ctx: Ctx, phase: number, parts: readonly number[]): void {
  const at = (p: number): number => (p - 0.5) * 2 * night.half;
  const place = (p: number): [number, number] => [sin(at(p)) * night.at, -cos(at(p)) * night.at];
  const edges = [...parts, 1];
  const run = (from: number, to: number, wide: number, colour: string): void => {
    ctx.lineWidth = wide;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.arc(0, 0, night.at, at(from) - PI / 2, at(to) - PI / 2);
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  run(0, 1, 3.4, 'rgba(8,6,10,.5)');
  ctx.lineCap = 'butt';
  parts.forEach((from, i) => {
    const now = phase >= from && phase < edges[i + 1];
    run(from + (i ? 0.014 : 0), edges[i + 1] - (i < parts.length - 1 ? 0.014 : 0), now ? 1.5 : 1, rgb(BRASS.light, now ? 0.95 : 0.42));
  });
  for (const p of [0, ...parts.slice(1), 1]) {
    const [x, y] = place(p);
    circle(ctx, p > 0 && p < 1 ? 1.7 : 1.4, x, y);
    ctx.fillStyle = rgb(BRASS.light, 0.9);
    ctx.fill();
  }
  const [x, y] = place(phase);
  const halo = ctx.createRadialGradient(x, y, night.moon * 0.8, x, y, night.moon * 2.3);
  halo.addColorStop(0, 'rgba(236,232,214,.42)');
  halo.addColorStop(1, 'rgba(236,232,214,0)');
  ctx.fillStyle = halo;
  circle(ctx, night.moon * 2.3, x, y);
  ctx.fill();
  circle(ctx, night.moon + 0.9, x, y);
  ctx.fillStyle = 'rgba(10,8,14,.9)';
  ctx.fill();
  const disc = ctx.createRadialGradient(x - 1.4, y - 1.6, 0.4, x, y, night.moon * 1.1);
  disc.addColorStop(0, '#fffaf0');
  disc.addColorStop(0.62, '#e8e0cc');
  disc.addColorStop(1, '#a79e90');
  ctx.fillStyle = disc;
  circle(ctx, night.moon, x, y);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,112,118,.42)'; // its seas
  for (const [dx, dy, r] of [[-1.1, -1, 1.25], [1.2, 0.3, 1], [-0.4, 1.9, 0.8]] as const) {
    circle(ctx, r, x + dx, y + dy);
    ctx.fill();
  }
}
