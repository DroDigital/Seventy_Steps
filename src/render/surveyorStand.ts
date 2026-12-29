/**
 * The surveyor's instrument where it stands, five paces beyond the blasted well (2026-12-29; docs/IN_YOUR_CARE.md 4.1): he is at it, or is on somebody's arm and has left it standing;
 * once he is safe it has been fetched, and there are three holes; if he is lost it stands there for good, level, with nobody at it. Render only.
 */

import * as THREE from 'three';
import { THEODOLITE } from '../data/careMotion';
import { isKept } from '../systems/careKept';
import type { Game } from '../systems/components';
import { personSpots } from '../world/personAt';
import type { Figure } from './figures';
import { lootSkeleton, put } from './lootKit';
import { INSTRUMENT, theodoliteForm, theodoliteHoles } from './theodolite';

const BUILT = 60; // metres from it within which it is there
const CHANGES = 24; // ...and beyond which it may be fetched: by night nobody sees it from there

export interface SurveyorStand {
  update(): void;
}

export function createSurveyorStand(scene: THREE.Scene, g: Game): SurveyorStand {
  const spot = personSpots('surveyor')[0];
  let shown: { figure: Figure; fetched: boolean } | undefined;

  function build(fetched: boolean): void {
    if (!spot) return;
    const [s, c] = [Math.sin(spot.yaw), Math.cos(spot.yaw)];
    const [x, z] = [spot.x + s * THEODOLITE.ahead, spot.z + c * THEODOLITE.ahead];
    const y = g.world.ground(spot.x, spot.z);
    const lie = (left: number, ahead: number): number => g.world.ground(x + left * c + ahead * s, z - left * s + ahead * c) - y;
    const f = lootSkeleton();
    if (fetched) put(f, f.root, theodoliteHoles(lie), 'cloth', 0);
    else {
      const form = theodoliteForm(lie);
      put(f, f.root, form.wood, 'wood');
      put(f, f.root, form.brass, 'cloth', 0.06);
    }
    f.root.position.set(x, y, z);
    f.root.rotation.y = spot.yaw;
    scene.add(f.root);
    shown = { figure: f, fetched };
  }

  function clear(): void {
    if (shown) scene.remove(shown.figure.root);
    shown = undefined;
  }

  return {
    update() {
      const me = g.ecs.c.transform.get(g.player.id)?.pos;
      const far = me && spot && g.overworld ? Math.hypot(me.x - spot.x, me.z - spot.z) : Infinity;
      INSTRUMENT.built = far < BUILT;
      if (!INSTRUMENT.built) return clear();
      const fetched = isKept(g, 'surveyor');
      if (shown && shown.fetched !== fetched && far > CHANGES) clear();
      if (!shown) build(fetched);
    },
  };
}
