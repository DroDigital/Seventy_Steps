/**
 * How high a body is drawn above the ground while its move holds it aloft (2026-12-04, MoveDef's `aloft`; in the simulation a blade passes
 * beneath it there, combat.ts): it rises over `ALOFT.rise` frames to `ALOFT.height`, hangs there on its wings, and in the window's last
 * `ALOFT.fall` frames drops, slowly at first and then fast, onto where it strikes. Its shadow stays on the ground, smaller the higher it
 * is (shadows.ts). Pure.
 */
import { HOP } from '../data/tuning';
import { aloftLift } from '../systems/aloft';
import { hoverOf, type Brain, type Mover } from '../systems/components';

export { aloftLift };

/** (2026-12-04) How high a creature that cannot fly where it is (`Brain.hover` 0, its archetype's above it: the Mi-Go on Earth) is drawn as it goes:
 * on the ground, but moving it hops, a clumsy hop-flight of its poor wings, each hop its own height and a pause between. */
export function hopLift(br: Brain | undefined, m: Mover | undefined, time: number, id: number): number {
  if (!br || br.hover !== 0 || br.def.params.hover <= 0 || !m || Math.hypot(m.vx, m.vz) < HOP.moving) return 0;
  const phase = time * HOP.rate + id * 1.7;
  const n = Math.floor(phase / Math.PI);
  const up = Math.sin(phase);
  return n % 2 === 0 && up > 0 ? HOP.height * (0.6 + 0.4 * Math.abs(Math.sin(n * 2.3 + id))) * up : 0; // (every other half-beat a hop: the rest it walks)
}

/** (2026-12-21) How high a creature that flies where it is (`hoverOf`) is drawn, bobbing on its wings; `dead` seconds since it died, none while it lives: its
 * bob eases out then, since its death falls to the ground (the night-gaunt), where a bob would lift and sink the body. */
export function hoverLift(br: Brain | undefined, time: number, id: number, dead?: number): number {
  const hover = hoverOf(br);
  if (hover <= 0) return 0;
  const bob = dead === undefined ? 1 : Math.max(0, 1 - dead / 0.5);
  return hover + 0.2 * Math.sin(time * 2 + id) * bob;
}
