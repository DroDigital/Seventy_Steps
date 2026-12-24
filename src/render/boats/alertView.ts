/**
 * The Alert as the fight has her (systems/signatures/alert.ts): the yacht (alert.ts) where the simulation puts her, rolling and heeling as it says,
 * her wheel turned as far as her rudder lies, her bow gun trained and thrown back as it fires, the ball it sends, her wake and her bow wave. When the
 * fight is over she does not wink out: she steams off into the fog. Smoke, spray and splinters are alertFx.ts. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../../core/ecs';
import { ALERT } from '../../data/alertTuning';
import { breadthAt, deckPoint, type Boat, type Lie } from '../../systems/boat';
import type { Fight, Game } from '../../systems/components';
import { trained } from '../../systems/signatures/alert';
import { tint } from '../meshKit';
import { BASE } from '../palette';
import type { Particles } from '../particles';
import type { LightSpot, WorldLights } from '../worldLights';
import { createWorldMaterial } from '../worldMaterial';
import { buildAlert, GLASS, type AlertModel } from './alert';
import { createAlertFx } from './alertFx';
import { createBowWave, createWake, type BowWave, type Wake } from './wake';

export interface AlertViews {
  update(alpha: number, time: number): void;
}

interface Afloat extends AlertModel {
  wake: Wake;
  bow: BowWave;
  lamps: LightSpot[];
  aim: { train: number; lift: number };
  gone: number; // seconds since her fight ended (she steams off), 0 while it goes on
  last: { x: number; y: number; z: number; yaw: number; speed: number };
}

const LEAVES = 16; // seconds until she is let go of
const LAMPS_KEY = -7100; // the world lights' key for hers (a chunk's is never negative)
const RECOIL = 14; // frames her gun runs back and out again

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const turnTo = (a: number, b: number, k: number): number => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k;

export function createAlertViews(scene: THREE.Scene, g: Game, particles: Particles, lights?: Pick<WorldLights, 'add' | 'remove'>): AlertViews {
  const ships = new Map<Entity, Afloat>();
  const fx = createAlertFx(scene, g, particles);
  const ball = new THREE.InstancedMesh(tint(new THREE.IcosahedronGeometry(1, 2), BASE.charcoal), createWorldMaterial({ texture: 'cloth', finish: 'metal', neutralCloth: true, vertexColors: true, instanced: true }), 4); // (`instanced`: or the world's shader does not place it, and the ball was never seen where it flew)
  ball.frustumCulled = false;
  ball.count = 0;
  scene.add(ball);
  const m = new THREE.Matrix4();
  let before = 0;

  function launch(id: Entity): Afloat {
    const model = buildAlert();
    model.root.rotation.order = 'YXZ';
    const bow = createBowWave(ALERT.stem - 1.9, 1.5, (z) => breadthAt(z + 0.6) * 0.86);
    const wake = createWake(ALERT.beam);
    model.root.add(bow.mesh);
    scene.add(model.root, wake.mesh);
    const lamps = GLASS.map(([x, y, z]): LightSpot => ({ x, y, z, kind: 'ship' }));
    lights?.add(LAMPS_KEY - id, lamps);
    const ship: Afloat = { ...model, wake, bow, lamps, aim: { train: 0, lift: 0.03 }, gone: 0, last: { x: 0, y: 0, z: 0, yaw: 0, speed: 0 } };
    ships.set(id, ship);
    return ship;
  }

  function scrap(id: Entity, s: Afloat): void {
    scene.remove(s.root, s.wake.mesh);
    s.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    s.wake.dispose();
    lights?.remove(LAMPS_KEY - id);
    ships.delete(id);
  }

  /** Her lanterns swing with her. */
  function carry(s: Afloat, lie: Lie): void {
    for (const [i, lamp] of s.lamps.entries()) {
      const [x, y, z] = GLASS[i]!;
      Object.assign(lamp, s.root.visible ? deckPoint(s.last, s.last.y - lie.heave, s.last.yaw, lie, { x, y, z }) : { x: 0, y: -999, z: 0 });
    }
  }

  /** Where she is drawn this frame, and all of hers that moves. */
  function pose(id: Entity, s: Afloat, b: Boat, owner: Entity, f: Fight | undefined, alpha: number): void {
    const tr = g.ecs.c.transform.get(id)!;
    const yaw = turnTo(tr.prevYaw, tr.yaw, alpha);
    s.last = { x: mix(tr.prev.x, tr.pos.x, alpha), y: mix(tr.prev.y, tr.pos.y, alpha), z: mix(tr.prev.z, tr.pos.z, alpha), yaw, speed: b.speed };
    s.root.position.set(s.last.x, s.last.y, s.last.z);
    s.root.rotation.set(-mix(b.was.pitch, b.lie.pitch, alpha), yaw, mix(b.was.roll, b.lie.roll, alpha));
    s.wheel.rotation.z = b.rudder * 5.2; // some three quarters of a turn from amidships to hard over
    const aim = f && b.way === 'steered' && g.ecs.c.transform.has(owner) ? trained(g, owner, f, id) : { train: 0, lift: 0.03 };
    s.aim.train += (aim.train - s.aim.train) * 0.12;
    s.aim.lift += (aim.lift - s.aim.lift) * 0.12;
    s.gun.rotation.set(-s.aim.lift, s.aim.train, 0, 'YXZ');
    const since = ALERT.reload - b.reload;
    const back = b.reload > 0 && since < RECOIL ? Math.sin((since / RECOIL) * Math.PI) ** 0.6 * 0.5 : 0;
    s.gun.position.set(-Math.sin(s.aim.train) * back, ALERT.gun[0], ALERT.gun[1] - Math.cos(s.aim.train) * back);
    s.root.visible = s.wake.mesh.visible = b.way !== 'gone';
    carry(s, b.lie);
  }

  return {
    update(alpha, time) {
      const c = g.ecs.c;
      const dt = Math.min(0.1, Math.max(0, time - before));
      before = time;
      for (const [id, p] of c.prop) {
        if (!p.boat) continue;
        const s = ships.get(id) ?? launch(id);
        pose(id, s, p.boat, p.owner, c.fight.get(p.owner), alpha);
        if (p.boat.way !== 'gone') fx.steam(s.last, p.boat, dt, time);
      }
      for (const [id, s] of ships) {
        if (!c.prop.get(id)?.boat) { // his fight is over: she steams off as she is headed, into the fog
          s.gone += dt;
          s.last.speed = mix(s.last.speed, 7, Math.min(1, dt * 0.6));
          s.last.x += Math.sin(s.last.yaw) * s.last.speed * dt;
          s.last.z += Math.cos(s.last.yaw) * s.last.speed * dt;
          s.root.position.set(s.last.x, s.last.y, s.last.z);
          carry(s, { heave: 0, roll: 0, pitch: 0 });
          if (s.gone > LEAVES) {
            scrap(id, s);
            continue;
          }
        }
        const [sx, sz] = [Math.sin(s.last.yaw), Math.cos(s.last.yaw)];
        const end = s.last.speed >= 0 ? ALERT.stern + 1.6 : ALERT.stem - 1;
        if (s.root.visible) s.wake.lay(s.last.x + sx * end, s.last.y, s.last.z + sz * end, s.last.yaw, s.last.speed, time);
        s.bow.set(Math.min(1, Math.max(0, s.last.speed) / 12));
      }
      let n = 0;
      for (const [id, b] of c.bolt) { // the ball her gun sends
        if (b.owner !== g.player.id || b.pool || n >= 4) continue;
        const tr = c.transform.get(id)!;
        m.makeScale(b.radius * 0.7, b.radius * 0.7, b.radius * 0.7).setPosition(mix(tr.prev.x, tr.pos.x, alpha), mix(tr.prev.y, tr.pos.y, alpha), mix(tr.prev.z, tr.pos.z, alpha));
        ball.setMatrixAt(n++, m);
        fx.trail(tr.pos);
      }
      fx.update(dt);
      ball.count = n;
      ball.instanceMatrix.needsUpdate = true;
    },
  };
}
