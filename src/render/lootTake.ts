/**
 * A find taken up (2026-12-10; render only): as the investigator touches it the simulation takes it at once (systems/insight.ts says so
 * with `Taken`), and its picture is left to go: it lifts off the ground and swells a little on a flare of its own light and a burst of
 * motes, then turns faster and faster as it is drawn into the investigator's chest, shrinking, shedding motes, dithered away; a soft
 * breath as it is taken in, or, for a common thing a foe left, the sound of its pocketing (foeLootViews.ts). A casket's Echoes are not its own: they leave it as wisps (echoFx.ts) and the counter waits for them.
 */
import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { isRare, type LootId } from '../data/foeLoot';
import { LOOT_GLINT, LOOT_HUES, LOOT_SIZE } from '../data/foeLootTuning';
import { LOOT_TAKE as T, TAKE_HUES } from '../data/lootTuning';
import { ECHO_FX } from '../data/tuning';
import type { Game } from '../systems/components';
import type { GameAudio } from './audio/gameAudio';
import { layReady } from './errandCarveAhead';
import { buildFigure, type Figure } from './figures';
import { carriedLight } from './flashLights';
import { poseFoeLoot } from './foeLootPose';
import { poseGroundPickup } from './groundPickups';
import { phaseAt } from './lootPose';
import { VIAL_BELOW } from './lootVial';
import type { Particles } from './particles';

export interface LootTake {
  update(time: number): void;
  /** Takings still being drawn in. */
  readonly count: number;
}

interface Taking { figure: Figure; from: THREE.Vector3; yaw: number; hue: readonly [number, number, number]; start: number | null; quiet: boolean; loot: LootId | null; by: Entity | undefined }

const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** The taking at share `u` of its time: how far it has risen, how large it is, how far it has turned, how far drawn in, how dithered and how bright. */
export function takeAt(u: number): { lift: number; scale: number; spin: number; drawn: number; ghost: number; glow: number } {
  const c = Math.min(1, Math.max(0, u));
  const up = smooth(c / T.rise);
  const k = Math.max(0, (c - T.rise) / (1 - T.rise));
  const drawn = k * k * (3 - 2 * k) * k; // slow to leave, quick to arrive
  const [a, b] = T.fade;
  return {
    lift: T.lift * up,
    scale: (1 + T.swell * up) * (1 - drawn * 0.92),
    spin: T.spin * k * k,
    drawn,
    ghost: smooth((c - a) / (b - a)),
    glow: T.glow * Math.sin(Math.PI * Math.min(1, c / (T.rise * 2))),
  };
}

/** What an ordinary foe left, by its model (`loot:rounds:3`; figures.ts); null for every other find. */
export const foeLootOf = (model: string): LootId | null => (model.startsWith('loot:') ? (model.split(':')[1] as LootId) : null);

export const hueOf = (model: string): readonly [number, number, number] => (foeLootOf(model) ? LOOT_HUES[foeLootOf(model)!] : undefined) ?? TAKE_HUES[model] ?? TAKE_HUES[model.split(':')[0]] ?? TAKE_HUES.keepsake;

/** How high over its own foot a find's middle hangs: a Silver Vial's (lootVial.ts); 0 for what stands on the ground. */
const hangOf = (f: Figure): number => (f.root.userData.hang as number | undefined) ?? 0;

export function createLootTake(scene: THREE.Scene, g: Game, o: { particles: Particles; audio: Pick<GameAudio, 'stinger'> }): LootTake {
  const takings: Taking[] = [];
  const chest = new THREE.Vector3();

  function remove(t: Taking): void {
    scene.remove(t.figure.root);
    if (!t.loot) t.figure.root.traverse((m) => m instanceof THREE.Mesh && m.geometry.dispose()); // (what a foe left is made once for all of its kind)
    for (const m of t.figure.materials) m.dispose();
  }

  g.events.on('Taken', ({ model, at, yaw, echoes, by }) => {
    if (!model) return;
    if (model.startsWith('errand:') && !layReady(model.slice(7))) return; // (one that was never drawn on the ground leaves no picture, and none is made for it now)
    const figure = buildFigure(model);
    const loot = foeLootOf(model);
    for (const name of VIAL_BELOW) figure.root.getObjectByName(name)?.removeFromParent(); // (a vial's light stays on the floor, and goes out)
    figure.root.position.set(at.x, at.y, at.z);
    figure.root.rotation.y = yaw;
    scene.add(figure.root);
    takings.push({ figure, from: new THREE.Vector3(at.x, at.y, at.z), yaw, hue: hueOf(model), start: null, quiet: !!echoes || (!!loot && !isRare(loot)), loot, by });
    while (takings.length > T.most) remove(takings.shift()!);
  });
  g.events.on('Respawned', () => {
    for (const t of takings) remove(t);
    takings.length = 0;
  });

  function burst(t: Taking): void {
    for (let i = 0; i < T.burst; i++) {
      const a = (i / T.burst) * Math.PI * 2 + Math.random() * 0.4;
      const r = 0.15 + Math.random() * 0.25;
      o.particles.spawn({
        x: t.from.x + Math.cos(a) * r, y: t.from.y + hangOf(t.figure) + 0.1 + Math.random() * 0.2, z: t.from.z + Math.sin(a) * r,
        vx: Math.cos(a) * 0.4, vy: 0.9 + Math.random() * 0.9, vz: Math.sin(a) * 0.4, drag: 2.2,
        life: 0.7 + Math.random() * 0.5, size: 0.05 + Math.random() * 0.04, grow: 0.3, color: t.hue, colorEnd: [1, 0.95, 0.85],
        alpha: 0.9, glow: true, shape: i % 3 === 0 ? 'spark' : 'wisp', drift: 1,
      });
    }
    o.particles.spawn({ x: t.from.x, y: t.from.y + hangOf(t.figure) + 0.05, z: t.from.z, life: 0.5, size: 0.5, grow: 2.2, color: t.hue, alpha: 0.45, glow: true, shape: 'ring', thick: 0.12 });
  }

  return {
    get count() {
      return takings.length;
    },
    update(time) {
      for (let i = takings.length - 1; i >= 0; i--) {
        const t = takings[i];
        const me = (g.ecs.c.transform.get(t.by ?? g.player.id) ?? g.ecs.c.transform.get(g.player.id))?.pos; // whoever touched it (local co-op)
        if (!me) return;
        chest.set(me.x, me.y + ECHO_FX.chest, me.z);
        if (t.start === null) {
          t.start = time;
          burst(t);
        }
        const u = (time - t.start) / T.seconds;
        if (u >= 1) {
          if (!t.quiet) o.audio.stinger('absorb', { pitch: 0.8 + 0.25 * Math.random(), gain: 0.55 }); // (a casket's breath is its wisps', and a common thing a foe left has the sound of its pocketing: foeLootViews.ts)
          o.particles.spawn({ x: chest.x, y: chest.y, z: chest.z, life: 0.35, size: 0.25, grow: 1.8, color: t.hue, alpha: 0.5, glow: true, shape: 'ring', thick: 0.15 });
          remove(t);
          takings.splice(i, 1);
          continue;
        }
        const s = takeAt(u);
        const f = t.figure;
        if (t.loot) poseFoeLoot(f, 1e6, time + phaseAt(t.from)); // its light keeps its own life as it goes
        else poseGroundPickup(f, time);
        f.root.position.lerpVectors(t.from, chest, s.drawn);
        f.root.position.y += s.lift * (1 - s.drawn) - hangOf(f) * s.scale * s.drawn; // (what hangs is drawn in by its middle, not by the floor under it)
        f.root.rotation.y = t.yaw + s.spin;
        f.root.scale.setScalar(Math.max(1e-3, s.scale * (t.loot ? LOOT_SIZE : 1)));
        if (t.loot && i < LOOT_GLINT.lamp.most) carriedLight(`loot:take:${i}`, { x: f.root.position.x, y: f.root.position.y + 0.3, z: f.root.position.z }, t.hue, LOOT_GLINT.lamp.strength * (1 - s.ghost), LOOT_GLINT.lamp.range, undefined, LOOT_GLINT.lamp.steps); // (its lamp goes with it into the coat)
        for (const m of f.materials) {
          m.uniforms.uGhost.value = s.ghost;
          m.uniforms.uEmissive.value = (m.userData.emissive as number) + s.glow;
        }
        if (s.drawn > 0) for (let k = 0; k < T.trail; k++) {
          const p = f.root.position;
          o.particles.spawn({ x: p.x + (Math.random() - 0.5) * 0.15, y: p.y + hangOf(f) * s.scale + 0.1 + (Math.random() - 0.5) * 0.15, z: p.z + (Math.random() - 0.5) * 0.15, life: 0.45, size: 0.035, grow: 0.2, color: t.hue, alpha: 0.8, glow: true, shape: 'spark', drag: 3 });
        }
      }
    },
  };
}
