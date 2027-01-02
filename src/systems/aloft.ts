/**
 * How high a body is over its ground while its move holds it aloft (MoveDef's `aloft`): it is drawn there (render/aloft.ts), and (2026-12-31) its parts are
 * there for the investigator under it, who stands in nobody's way (solidPose.ts). Pure: no Three.js.
 */
import { ALOFT } from '../data/tuning';
import { moveDef } from './actions';
import type { Actor } from './components';

const smooth = (x: number): number => x * x * (3 - 2 * x);

/** Metres above its ground `a` is drawn at, `alpha` of the way to its next step: held up by its move, or risen with somebody it has hold of (grapple.ts). */
export function aloftLift(a: Actor | undefined, alpha = 0): number {
  const risen = a?.risen ? a.risen.was + (a.risen.now - a.risen.was) * alpha : 0;
  const w = a?.move ? moveDef(a)?.aloft : undefined;
  if (!a || !w) return risen;
  const f = a.frame + alpha;
  if (f <= w[0] || f >= w[1]) return risen;
  const up = smooth(Math.min(1, (f - w[0]) / ALOFT.rise));
  const down = Math.min(1, (w[1] - f) / ALOFT.fall);
  return risen + ALOFT.height * Math.min(up, 1 - (1 - down) * (1 - down));
}
