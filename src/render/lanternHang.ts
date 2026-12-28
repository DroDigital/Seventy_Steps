/**
 * What hangs in the lantern and what the lantern hangs by (2026-12-28; docs/LANTERN.md "The body"): the oil slops in its font, and the lantern turns on its chain. Its swing is
 * render/lanternSwing.ts's; these are two springs more, driven by the same motion. Pure: no Three.js.
 */
import { LANTERN_FONT, LANTERN_TURN } from '../data/lanternLook';

/** A thing that swings about where it is drawn to: where it is, and how fast it goes. */
export interface Sway { x: number; v: number }
export interface LanternHang {
  /** The way the oil's face leans: how much it rises toward the lantern's left, and ahead. */
  slopX: Sway;
  slopZ: Sway;
  /** How far the lantern is turned on its chain, radians. */
  turn: Sway;
  /** How high the oil stands, a share of the font. */
  level: number;
}

export const newHang = (): LanternHang => ({ slopX: { x: 0, v: 0 }, slopZ: { x: 0, v: 0 }, turn: { x: LANTERN_TURN.rest, v: 0 }, level: LANTERN_FONT.level });

const STEP = 1 / 240;
const spring = (s: Sway, to: number, beat: number, zeta: number, h: number): void => {
  s.v += (beat * beat * (to - s.x) - 2 * zeta * beat * s.v) * h;
  s.x += s.v * h;
};
const held = (s: Sway, most: number, about = 0): void => { // (softly: what comes to its most loses its haste)
  if (Math.abs(s.x - about) <= most) return;
  s.x = about + Math.sign(s.x - about) * most;
  s.v *= -0.25;
};

export interface HangPull {
  /** Which way is up to what is in the lantern, in its own frame, by its pull: x its left, y its top, z ahead (m/s²). Hanging still: (0, 9.81, 0). */
  up: { x: number; y: number; z: number };
  /** The sideways pull at the belt, m/s²; how fast whoever carries it turns, radians a second. */
  side: number;
  spin: number;
  /** How high the oil is to stand. */
  level: number;
  /** How firmly his hand stills it, 0 to 1, and how far that turns it, radians. */
  held?: number;
  twist?: number;
}

/** `dt` seconds on. */
export function stepHang(hang: LanternHang, w: HangPull, dt: number): void {
  if (!(dt > 0)) return;
  const n = Math.min(60, Math.ceil(dt / STEP)), h = Math.min(dt / n, STEP * 2);
  const F = LANTERN_FONT, T = LANTERN_TURN;
  const down = Math.max(w.up.y, 2.5); // (weightless in a fall: it is not flung to the lid)
  const lean = (a: number): number => Math.min(F.most, Math.max(-F.most, a / down));
  // The oil's face stands across the pull: it rises on the side away from the way that is up to it.
  const [wx, wz] = [-lean(w.up.x), -lean(w.up.z)];
  const firm = Math.min(1, Math.max(0, w.held ?? 0)), free = 1 - 0.85 * firm;
  const pull = Math.max(-1, Math.min(1, w.side / 14)) * free;
  const [beat, zeta] = [T.beat * (1 + 2.2 * firm), T.zeta + (0.95 - T.zeta) * firm];
  for (let i = 0; i < n; i++) {
    spring(hang.slopX, wx, F.beat, F.zeta, h);
    spring(hang.slopZ, wz, F.beat, F.zeta, h);
    held(hang.slopX, F.most);
    held(hang.slopZ, F.most);
    hang.turn.v -= w.spin * T.lags * h * T.beat * free; // (he turns, and it is late)
    spring(hang.turn, T.rest + pull * 0.35 * T.swing + (w.twist ?? 0), beat, zeta, h);
    held(hang.turn, T.most, T.rest);
  }
  const rise = w.level - hang.level, most = F.fills * dt;
  hang.level += Math.max(-most, Math.min(most, rise));
}
