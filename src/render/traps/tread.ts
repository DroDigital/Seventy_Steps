/**
 * A bed trodden on (2026-12-31): it goes down at once under the foot that found it and leans to it, breathes the dust of its joints, stays down while its trap plays,
 * and is ground up again before it can be sprung once more; a little lower than it lay, for whoever has learnt where it is. Render only.
 */

import { PLATE_LOOK } from '../../data/trapLooks';
import type { LiveTrap } from '../../systems/dungeonTraps';
import type { TrapMoment, TrapStage } from './made';
import { pressPlate } from './plates';
import { bits, dust, often } from './trapFx';

const P = PLATE_LOOK.press;

/** Plays the bed of `l`; `sunk()` is how far down it is now, in metres. */
export function treadOf(l: LiveTrap, s: TrapStage): { step(m: TrapMoment): void; sunk(): number } {
  const { at, bed, kind } = l.p;
  const deep = kind === 'spikes' ? P.spiked : P.deep;
  let [down, since, sprung, lx, lz, laid] = [0, Infinity, false, 0, 0, NaN];
  /** Somewhere along its edge. */
  const edge = (): { x: number; y: number; z: number } => {
    const [half, a] = [bed!.half, Math.floor(Math.random() * 4) * (Math.PI / 2) + bed!.turn];
    const along = (Math.random() * 2 - 1) * half;
    return { x: at.x + Math.cos(a) * half + Math.sin(a) * along, y: at.y, z: at.z - Math.sin(a) * half + Math.cos(a) * along };
  };
  return {
    sunk: () => down,
    step(m) {
      if (!bed) return;
      if (m.passed('warn', 0)) {
        since = 0;
        sprung = true;
        const foot = s.g.ecs.c.transform.get(s.g.player.id)?.pos;
        const [dx, dz] = foot ? [foot.x - at.x, foot.z - at.z] : [0, 0];
        const far = Math.max(0.2, Math.hypot(dx, dz));
        [lx, lz] = far < bed.half + 0.8 ? [(dx / far) * P.lean, (dz / far) * P.lean] : [0, 0]; // (a foe's, or the studio's: it goes down level)
        if (m.near) {
          for (let i = 0; i < 9; i++) dust(s.particles, edge(), { n: 1, r: 0.03, out: 0.22, up: 0.3, size: 0.14, alpha: 0.4, life: 1, color: s.dust });
          for (let i = 0; i < 5; i++) bits(s.particles, edge(), { n: 2, r: 0.02, out: 0.35, up: 0.9, size: 0.02, color: s.dust });
        }
      }
      since += m.dt;
      const { state, left } = l;
      if (state === 'warn' || state === 'on') {
        const k = Math.min(1, since / P.down);
        const knock = since < 0.3 ? 0.12 * Math.exp(-since * 16) * Math.sin(since * 70) : 0; // it strikes the bottom
        down = deep * (k * k + knock * k);
      } else if (state === 'rest' && sprung) {
        const up = Math.min(1, Math.max(0, 1 - left / 60 / P.up));
        const step = Math.floor(up * 7) / 7; // it is ground up, notch by notch
        const notch = up * 7 - Math.floor(up * 7);
        const risen = step + Math.min(1, notch * 2.2) / 7;
        down = P.stays + (deep - P.stays) * Math.max(0, 1 - risen);
        if (m.near && up > 0 && up < 1) for (let i = often(14, m.dt); i > 0; i--) bits(s.particles, edge(), { n: 1, r: 0.01, out: 0.1, up: 0.3, size: 0.016, color: s.dust });
      } else if (state === 'idle') down = sprung ? P.stays : 0;
      const lean = deep > 0 ? Math.max(0, (down - P.stays) / deep) : 0;
      const now = down + lean * 7;
      if (now === laid) return;
      laid = now;
      pressPlate(s.dungeon, s.piece, down, lx * lean, lz * lean);
    },
  };
}
