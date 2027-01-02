/**
 * The small eyes in the skin of the last of the dial's eyes (docs/HUD.md "The four eyes"; 2026-12-29): each looks about for itself, and shuts, and opens, and none of them with another. It knows the
 * time and nothing else (render/instrument/eyeShaders.ts sets them in the skin).
 */

import { WATCHERS } from '../data/eyeTuning';

export interface Watchers {
  /** Three numbers for each: which way it looks (right, up, -1..1), how far it is open (0..1). */
  readonly winks: Float32Array;
  update(now: number): void;
}

export function createWatchers(count: number, rng: () => number = Math.random): Watchers {
  const between = ([least, most]: readonly number[]): number => (least + (most - least) * rng()) * 1000;
  const winks = new Float32Array(count * 3);
  const each = Array.from({ length: count }, () => ({ x: 0, y: 0, toX: 0, toY: 0, looks: 0, open: true, turns: between(WATCHERS.open), lid: 1 }));
  let last = 0;
  return {
    winks,
    update(now) {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      each.forEach((e, i) => {
        if (now >= e.looks) {
          const [a, far] = [rng() * Math.PI * 2, 0.35 + 0.65 * rng()];
          [e.toX, e.toY, e.looks] = [Math.cos(a) * far, Math.sin(a) * far, now + between(WATCHERS.holds)];
        }
        if (now >= e.turns) [e.open, e.turns] = [!e.open, now + between(e.open ? WATCHERS.shut : WATCHERS.open)];
        const k = 1 - Math.exp(-dt / 0.03);
        e.x += (e.toX - e.x) * k;
        e.y += (e.toY - e.y) * k;
        e.lid = Math.min(1, Math.max(0, e.lid + ((e.open ? 1 : -1) * dt) / WATCHERS.lid));
        winks.set([e.x, e.y, e.lid], i * 3);
      });
    },
  };
}
