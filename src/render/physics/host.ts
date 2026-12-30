/**
 * Holds the physics of the fallen for the picture (fallen.ts): its WebAssembly is read beside the scene, and until it is there (or where it
 * cannot run) `fallen` is absent and everything that would have used it does as it did without. A rest, a death or a journey clears the
 * ground: the foes stand again.
 */

import type { Game } from '../../systems/components';
import type { Fallen } from './fallen';

type Kit = typeof import('./kit');

export interface PhysicsHost {
  readonly fallen: Fallen | undefined;
  /** What makes the things that fall in it; there when `fallen` is. */
  readonly kit: Kit | undefined;
  /** Settled once it is there, or never will be. */
  readonly ready: Promise<void>;
  /** Hears when the ground is cleared: whoever draws what lay there lets go of it. */
  onClear(f: () => void): void;
  update(time: number): void;
}

export function createPhysicsHost(g: Game): PhysicsHost {
  let fallen: Fallen | undefined;
  let kit: Kit | undefined;
  const cleared: (() => void)[] = [];
  const clear = (): void => {
    for (const f of cleared) f();
    fallen?.clear();
  };
  g.events.on('Travelled', clear);
  g.events.on('Rested', clear);
  g.events.on('Respawned', (e) => {
    if (e.entity === g.player.id) clear();
  });
  const ready = import('./kit').then((k) => {
    k.rehearse(); // (while the world is still being made: or the first kill would wait for it)
    fallen = k.createFallen(g);
    kit = k;
  }).catch((err) => console.warn('The physics of the fallen is unavailable', err));
  return {
    get fallen() { return fallen; },
    get kit() { return kit; },
    ready,
    onClear: (f) => void cleared.push(f),
    update: (time) => fallen?.update(time),
  };
}
