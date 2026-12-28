/**
 * The built things of the ways drawn and lit (round 62; systems/ways.ts holds their state, render/wayShapes.ts their shapes): the plates of a
 * hazard, each a hexagon in the ground with a rune glowing on it that brightens as it wakes and goes dark when it has burst; the tablet at a
 * field's head with the rune that is safe; and the lights of a rite, a faint cold gleam while they wait and, once taken, real fire (2026-12-23:
 * render/looseFires.ts `kindle`; it was a cone that swelled and shrank) and a halo in the rite's own colour. Made only while the camera is by a way and put away when it is not. Render only.
 */

import * as THREE from 'three';
import type { Game } from '../systems/components';
import { along } from '../world/arenaWay';
import { calmed, wayRuns, type Light, type WayRun } from '../systems/ways';
import { ownNumber } from './casterScene';
import { createHalos } from './halos';
import { kindle } from './looseFires';
import { tint } from './meshKit';
import { casting } from './moonShadow';
import { ANOMALY, type Rgb } from './palette';
import { lightShape, plateShape, tabletShape, type LightShape } from './wayShapes';
import { wayLook } from './wayFx';
import { createWorldMaterial } from './worldMaterial';

const MAKE = 100; // metres from a way within which its things are made...
const KEEP = 135; // ...and put away beyond
const SEEN = 55; // a halo is drawn this far
const RITE_SEEN = 95; // a rite's lights are drawn this far, so the candles of a court are found down its length
const COLD = [0.5, 0.55, 0.75] as const;
const FLAME: Rgb = [1, 0.8, 0.45];
const FOOT = { lamp: 0.1, torch: 0.2, fire: 0.45 } as const; // metres a fire's light stands over its flames' foot

export interface WayViews {
  update(eye: THREE.Vector3, time: number, hidden: boolean): void;
}

interface Made {
  group: THREE.Group;
  plates: { glow: THREE.ShaderMaterial; at: THREE.Vector3 }[];
  lights: { crystal: THREE.Mesh | null; shape: LightShape; own: number }[];
  own: THREE.Material[]; // the materials made for this run alone (the shared ones are the views' for good)
}

export function createWayViews(scene: THREE.Scene, g: Game): WayViews {
  const halos = createHalos(48, 0.5);
  scene.add(halos.mesh);
  const stone = createWorldMaterial({ texture: 'hewn', seed: 5, vertexColors: true, vary: 0.3 });
  const body = createWorldMaterial({ texture: 'cloth', seed: 7, vertexColors: true, vary: 0.3, neutralCloth: true });
  const shine = (): THREE.ShaderMaterial => createWorldMaterial({ texture: 'cloth', seed: 5, vertexColors: true, emissive: 1 });
  const crystalMat = createWorldMaterial({ texture: 'cloth', seed: 5, vertexColors: true, emissive: 1 });
  const made = new Map<WayRun, Made>();

  const make = (run: WayRun): Made => {
    const group = new THREE.Group();
    const m: Made = { group, plates: [], lights: [], own: [] };
    for (const p of run.plates) {
      const shape = plateShape(p.rune);
      const glowMat = shine();
      const hue = wayLook(p.look).look.danger;
      const at = new THREE.Group();
      at.position.set(p.x, p.y - 0.06, p.z);
      at.add(new THREE.Mesh(shape.stone, stone), new THREE.Mesh(tint(shape.rune.clone(), hue), glowMat));
      group.add(at);
      m.plates.push({ glow: glowMat, at: at.position });
      m.own.push(glowMat);
    }
    if (run.tablet) {
      const t = tabletShape(run.tablet.rune);
      const hue = wayLook(run.plates[0]?.look ?? 'sign').look.line;
      const at = new THREE.Group();
      at.position.set(run.tablet.x, run.tablet.y - 0.05, run.tablet.z);
      at.rotation.y = run.tablet.yaw;
      const glow = shine();
      at.add(casting(new THREE.Mesh(t.stone, stone)), new THREE.Mesh(tint(t.rune.clone(), hue), glow));
      m.own.push(glow);
      group.add(at);
    }
    const rite = run.plan.way.rite;
    for (const l of run.lights) {
      const shape = lightShape(rite!.look, l.height);
      const at = new THREE.Group();
      at.position.set(l.x, l.y - 0.04, l.z);
      const own = ownNumber(); // (its own flame shines past it: a way's light is there to be seen by)
      shape.body.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(shape.body.getAttribute('position').count).fill(own), 1));
      at.add(casting(new THREE.Mesh(shape.body, body))); // keep the pale wax and stone distinct from the dark iron supports
      const crystal = shape.crystal && new THREE.Mesh(shape.crystal, crystalMat);
      if (crystal) at.add(crystal);
      group.add(at);
      m.lights.push({ crystal, shape, own });
    }
    scene.add(group);
    return m;
  };

  /** What burns at a light taken: its flames, its coals and its light (its halo is the rite's own, below); null: it is out. */
  const burn = (l: Light, fire: LightShape['fire'], own?: number): void =>
    kindle(l, fire && l.lit ? { x: l.x, y: l.y - 0.04 + fire.foot + FOOT[fire.kind], z: l.z, kind: fire.kind, seat: -FOOT[fire.kind], flame: fire.flame, bed: fire.bed, haloGain: 0, power: 1, own } : null);

  /** A run's views put away: out of the scene, and their geometry and their own materials given back (three.js keeps a buffer until it is told, and a way walked past again is made anew). */
  const drop = (run: WayRun): void => {
    const m = made.get(run);
    for (const l of run.lights) burn(l, null);
    if (m) {
      scene.remove(m.group);
      m.group.traverse((o) => void (o instanceof THREE.Mesh && o.geometry.dispose()));
      for (const mat of m.own) mat.dispose();
    }
    made.delete(run);
  };

  return {
    update(eye, time, hidden) {
      halos.begin();
      const runs = hidden ? [] : wayRuns(g);
      for (const run of [...made.keys()]) if (hidden || !runs.includes(run)) drop(run);
      for (const run of runs) {
        const empty = run.plates.length === 0 && run.lights.length === 0;
        if (empty) continue;
        const far = along(run.plan, eye.x, eye.z).dist;
        if (far > KEEP) {
          if (made.has(run)) drop(run);
          continue;
        }
        let m = made.get(run);
        if (!m) {
          if (far > MAKE) continue;
          m = make(run);
          made.set(run, m);
        }
        const calm = calmed(g, run);
        run.plates.forEach((p, i) => {
          const view = m!.plates[i]!;
          const warn = p.state === 'warn' ? 1 - p.left / Math.max(1, p.warn) : 0;
          const flicker = p.state === 'warn' ? 0.6 + 0.4 * Math.sin(time * (18 + 30 * warn)) : 0;
          view.glow.uniforms.uEmissive.value = calm ? 0.12 : p.state === 'cool' ? 0.1 : 0.85 + 0.2 * Math.sin(time * 1.4 + i) + 1.4 * warn * (0.5 + 0.5 * flicker);
          if (!calm && p.state === 'idle' && Math.hypot(p.x - eye.x, p.z - eye.z) < 30) halos.put(p.x, p.y + 0.15, p.z, 0.9, wayLook(p.look).look.danger, 0.2); // a faint glow on the ground about it
          if (p.state === 'warn' && Math.hypot(p.x - eye.x, p.z - eye.z) < SEEN) halos.put(p.x, p.y + 0.3, p.z, 1.2 + warn, wayLook(p.look).look.danger, 0.3 + 0.5 * warn);
        });
        const rite = run.plan.way.rite;
        run.lights.forEach((l, i) => {
          const view = m!.lights[i]!;
          if (view.crystal) view.crystal.visible = l.lit;
          burn(l, view.shape.fire, view.own);
          const y = l.y + view.shape.top;
          if (Math.hypot(l.x - eye.x, l.z - eye.z) > (rite ? RITE_SEEN : SEEN)) return;
          const hue = rite ? ANOMALY[rite.glow] : FLAME;
          if (l.lit) halos.put(l.x, y, l.z, 2.1 + 0.2 * Math.sin(time * 7 + i), hue, 0.95);
          else if (l.rank === run.progress) halos.put(l.x, y, l.z, 1.3 + 0.35 * Math.sin(time * 3.2), hue, 0.45 + 0.25 * Math.sin(time * 3.2)); // the next light beckons from the outset, so the first candle can be found too
          else halos.put(l.x, y, l.z, 0.95, COLD, 0.3 + 0.08 * Math.sin(time * 1.4 + i));
        });
      }
      halos.end();
    },
  };
}
