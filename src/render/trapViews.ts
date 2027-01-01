/**
 * The dungeons' traps drawn and moved (2026-11-27; systems/dungeonTraps.ts holds their state). 2026-12-31 (asked: the plates "nearly invisible", and "improve the
 * graphics, effects and models of all other traps"): a trap was one model to a kind, the same in every dungeon, with a glow hung over it for its warning and a bright
 * sign on its plate. What is stepped on is now a piece of the floor (render/traps/plates.ts), and every mechanism is built as its own dungeon would have built it
 * (data/dungeonTraps.ts `form`), warns by what it does itself and strikes with its own matter: a file to a kind in render/traps/. This stands them while the
 * investigator is in a trapped dungeon and puts them away after. Render only.
 */

import * as THREE from 'three';
import type { TrapKind } from '../data/dungeonTraps';
import type { V3 } from '../core/geom';
import { hash2 } from '../core/rng';
import type { Game } from '../systems/components';
import { trapRun, type LiveTrap, type TrapRun } from '../systems/dungeonTraps';
import { kitOfRoom } from '../world/dungeonKit';
import { worldLayout } from '../world/placements';
import type { GroundFx } from './groundFx';
import type { Particles } from './particles';
import { makeBlades } from './traps/blades';
import { makeDarts } from './traps/darts';
import { makeWatcher } from './traps/eyes';
import { makeFlames } from './traps/jets';
import type { MakeTrap, TrapMade, TrapMoment } from './traps/made';
import { makeBoulder } from './traps/rollers';
import { makeCrusher } from './traps/slabs';
import { makeSpikes } from './traps/spikes';
import { makeTide } from './traps/tides';
import { dustOf } from './traps/trapFx';
import { makeGas } from './traps/vents';

export interface TrapViews {
  update(eye: THREE.Vector3, time: number, hidden: boolean): void;
}

/** What the traps reach beyond themselves: the marks on the ground, and the camera's jolt (render/presence.ts). */
export interface TrapReach {
  ground: GroundFx;
  felt(p: V3, strength: number, reach: number): void;
}

const MAKE: Readonly<Record<TrapKind, MakeTrap>> = {
  spikes: makeSpikes, darts: makeDarts, blades: makeBlades, flames: makeFlames, crusher: makeCrusher, boulder: makeBoulder, gas: makeGas, watcher: makeWatcher, tide: makeTide,
};
const [NEAR, SEEN] = [30, 60]; // metres: its particles are thrown, it is drawn

interface View {
  l: LiveTrap;
  made: TrapMade;
  was: { state: LiveTrap['state']; t: number };
}

export function createTrapViews(scene: THREE.Scene, g: Game, particles: Particles, { ground, felt }: TrapReach): TrapViews {
  let built: TrapRun | null = null;
  let views: View[] = [];
  let last = 0;

  const drop = (): void => {
    for (const { made } of views) {
      made.drop?.();
      scene.remove(made.root);
      made.root.traverse((o) => void (o instanceof THREE.Mesh && o.geometry.dispose()));
    }
    views = [];
    built = null;
  };

  const stand = (run: TrapRun): void => {
    const layout = worldLayout().dungeons.find((d) => d.layout.def.id === run.plan.dungeon)!.layout;
    views = run.live.map((l, piece) => {
      const kit = kitOfRoom(layout, layout.rooms[l.p.room]!);
      const made = MAKE[l.p.kind](l, { g, particles, ground, felt, dungeon: run.plan.dungeon, piece, kit, dust: dustOf(kit.floor), rug: l.p.bed?.floor === 'rug', seed: Math.floor(hash2(l.p.room, piece, 5147) * 1e6) });
      made.root.position.set(l.p.at.x, l.p.at.y, l.p.at.z);
      scene.add(made.root);
      return { l, made, was: { state: l.state, t: l.t } };
    });
    built = run;
  };

  return {
    update(eye, time, hidden) {
      const run = hidden ? null : trapRun(g);
      if (run !== built) {
        drop();
        if (run) stand(run);
      }
      const dt = Math.min(0.1, Math.max(0, time - last));
      last = time;
      for (const { l, made, was } of views) {
        const far = Math.hypot(l.p.at.x - eye.x, l.p.at.z - eye.z);
        made.root.visible = far < SEEN;
        const moment: TrapMoment = {
          time, dt, near: far < NEAR,
          warn: l.state === 'warn' ? l.t / Math.max(1, l.left + l.t) : 0,
          passed: (state, t) => l.state === state && l.t >= t && !(was.state === state && was.t >= t && was.t <= l.t),
        };
        if (made.root.visible) made.step(moment);
        was.state = l.state;
        was.t = l.t;
      }
    },
  };
}
