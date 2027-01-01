/**
 * A mount ridden on the spot, for the coach house (`?mounts`) and its photographs (tools/mount_shots.mjs): the picture's own mount, the
 * investigator on its seat, and the simulation's hands (systems/mountReins.ts) and gait count stepped as a ride steps them, with nothing
 * else of the game. It gathers and loses speed as the ride does, so a start, a turn and a halt are seen as they are in the open world.
 */
import * as THREE from 'three';
import { MOUNT_TRAVERSAL, MOUNT_TURNING, type MountId } from '../data/mounts';
import { buildFigure, type Figure } from '../render/figures';
import { driveLantern, newLanternState } from '../render/lanternView';
import { createMount, riderCue, type MountVisual } from '../render/mounts';
import { poseDriver, poseMate, REIN } from '../render/mountSeats';
import { cyclesFor } from '../systems/mountGait';
import { createReins, stepReins } from '../systems/mountReins';

export interface RideInPlace {
  visual: MountVisual;
  driver: Figure;
  mate: Figure;
  readonly speed: number;
  /** One step of the ride toward `want` m/s, coming round at `turn` (-1 right to 1 left). `ground`: the land's height in the mount's own frame. */
  step(dt: number, want: number, turn?: number, ground?: (x: number, z: number) => number): void;
  show(on: boolean): void;
  seat(on: boolean): void;
  /** One who comes along (local co-op), or not. */
  bring(on: boolean): void;
  dispose(): void;
}

const fist = new THREE.Vector3();

export function rideInPlace(id: MountId, scene: THREE.Scene): RideInPlace {
  const visual = createMount(id);
  const [driver, mate] = [buildFigure('player'), buildFigure('companion')];
  scene.add(visual.root, driver.root, mate.root);
  const reins = createReins();
  const lamps = [newLanternState(0.37), newLanternState(0.71)] as const; // (their lanterns burn as in the game)
  let [time, speed, cycle, rate, seated, shown, along] = [0, 0, 0, 0, true, true, false];
  const hold = (hand: THREE.Object3D): [number, number, number] => { visual.root.worldToLocal(hand.localToWorld(fist.copy(REIN))); return [fist.x, fist.y, fist.z]; };
  const place = (): void => { visual.root.visible = shown; driver.root.visible = shown && seated; mate.root.visible = shown && along; };
  const sit = (f: Figure, at: THREE.Object3D): void => { at.getWorldPosition(f.root.position); at.getWorldQuaternion(f.root.quaternion); };
  place();
  return {
    visual, driver, mate,
    get speed() { return speed; },
    step(dt, want, turn = 0, ground) {
      time += dt;
      speed = want > speed ? Math.min(want, speed + MOUNT_TRAVERSAL.acceleration * dt) : Math.max(want, speed - MOUNT_TRAVERSAL.braking * dt);
      rate += (turn * 1.1 - rate) * Math.min(1, dt * MOUNT_TURNING[id].accel);
      cycle += cyclesFor(speed * dt, speed);
      stepReins(reins, dt, speed, rate, want > MOUNT_TRAVERSAL.cruise + 0.5, want);
      const cue = riderCue(reins);
      const lean = rate / 1.1;
      visual.update({ time, dt, speed, turn: lean, bend: Math.max(-0.32, Math.min(0.32, rate * MOUNT_TURNING[id].lead)), cue, cycle, ground, rider: seated });
      visual.root.updateMatrixWorld(true);
      if (along) {
        sit(mate, visual.mate.at);
        poseMate(mate, visual.mate, time, speed, lean, cycle);
        driveLantern(mate, lamps[1], time);
        mate.skin?.sleeves?.follow(time, mate.root);
      }
      if (!seated) return;
      sit(driver, visual.seat);
      poseDriver(driver, visual, id, time, speed, lean, cue, cycle);
      driver.root.updateMatrixWorld(true);
      driveLantern(driver, lamps[0], time);
      driver.skin?.sleeves?.follow(time, driver.root);
      visual.holdReins({ left: hold(driver.handL), right: hold(driver.handR) }, cue);
    },
    show(on) { shown = on; place(); },
    seat(on) { seated = on; place(); },
    bring(on) { along = on; place(); },
    dispose() {
      visual.dispose();
      for (const f of [driver, mate]) {
        f.root.removeFromParent();
        f.lamp?.dispose();
        f.root.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.lantern) o.geometry.dispose(); });
        for (const m of f.materials) m.dispose();
      }
    },
  };
}
