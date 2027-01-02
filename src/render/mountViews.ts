/** Keeps the active mount aligned with the interpolated investigator and seats the driver. */
import * as THREE from 'three';
import { wrapAngle } from '../core/geom';
import { MOUNT_TURNING, type MountId } from '../data/mounts';
import { SIM } from '../data/tuning';
import type { Game } from '../systems/components';
import type { Figure } from './figures';
import { slabCover } from './lanternCover';
import { raycast } from '../world/colliders';
import { carriedLight } from './flashLights';
import { createMount, riderCue, type MountVisual } from './mounts';
import { afoot, benchOf, cushionOf, lampOf, poseDriver, poseMate, REIN, stow } from './mountSeats';
import { groundWalked } from '../systems/gateWalk';
import { lowAbout, riseOver } from '../systems/mountJolts';
import { poseJoints } from './poseBlend';
import { aboard } from './riderPose';
import { rollOn } from './rolling';
import { burnRigLamps } from './rigLamps';
import { rutOf } from './snowPrints';
import { worldUniforms } from './worldMaterial';

export interface MountViews {
  /** `place` and `mate` say how high the cushion they sit on is, in the world, while there is one: what the skirts of a coat lie on. */
  place(f: Figure, time: number, dt: number, alpha?: number): number | undefined;
  mate(f: Figure, time: number, rides: boolean): number | undefined;
  /** What carries them, as it stands in the world (null: nothing does). */
  readonly root: THREE.Object3D | null;
  /** How much of a light at `lamp` the seat back takes from `eye`, 0 to 1 (the lantern's halo is drawn by what it leaves). */
  cover(eye: THREE.Vector3, lamp: THREE.Vector3): number;
}

export function createMountViews(scene: THREE.Scene, g: Game): MountViews {
  const visuals = new Map<string, MountVisual>();
  let current: MountVisual | null = null;
  let shown = 0;
  let seat: MountId | null = null;
  // During a summon the seat rises over 0.35 seconds. Fold the limbs
  // over the same interval and unfold them again on an ordinary dismount.
  const standing = new THREE.Vector3();
  const turns: THREE.Quaternion[] = [];
  const sat = { at: new THREE.Vector3(), turns: [] as THREE.Quaternion[] }; // how the driver sat in the last picture of the ride: what they get down from
  const seatOffset = new THREE.Vector3();
  const seatTurn = new THREE.Quaternion();
  const fist = new THREE.Vector3(); // where a rein leaves a hand: the front of the fist, in the wrist's own frame
  const [eyeIn, lampIn] = [new THREE.Vector3(), new THREE.Vector3()];
  // One who comes along (local co-op): the ride's figures for them, and where they stood when it came.
  const ride = { speed: 0, turn: 0, cycle: 0 };
  const from = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  const mateAt = new THREE.Vector3(); // (their own: the driver gets down by `seatOffset`)
  const mateTurn = new THREE.Quaternion();
  const [beam, far] = [new THREE.Vector3(), new THREE.Vector3()];
  /** Lays the light of the mount's lamps on the world: as far before each as nothing stands in its way. */
  const shine = (visual: MountVisual, there: number): void => {
    visual.lamps?.forEach((l, i) => {
      l.from.getWorldPosition(beam);
      if (l.ahead > 0) {
        l.from.localToWorld(far.set(0, 0, l.ahead)).y += l.up;
        far.y = Math.max(far.y, g.world.ground(far.x, far.z, far.y) + 0.7);
        beam.lerp(far, Math.max(0, Math.min(1, raycast(g.world, beam, far)) - 0.12));
      }
      carriedLight(`mount:${i}`, beam, l.rgb, l.strength * there, l.range);
    });
  };
  const slabOff = (): void => { worldUniforms.uLSlab.value.x = 0; }; // no seat back stands between the lantern and anything
  const clear = (): void => {
    if (current) {
      current.root.visible = false;
      burnRigLamps(current.flames, 0);
    }
    current = null; shown = 0; seat = null;
    slabOff();
    rollOn([], [], 0, 0, 0);
  };
  g.events.on('Died', ({ entity }) => { if (entity === g.player.id) clear(); });
  g.events.on('Teleported', ({ entity }) => { if (entity === g.player.id) clear(); });
  g.events.on('Respawned', ({ entity }) => { if (entity === g.player.id) clear(); });
  g.events.on('Travelled', () => { if (!g.player.mount.active) clear(); }); // (a ride taken through a gate comes out of it as it went in, and does not come together about its driver again: systems/mountPortal.ts)
  return {
    place(f, time, dt, alpha = 0) {
      const id = g.player.mount.active;
      if (id) {
        let visual = visuals.get(id);
        if (!visual) { visual = createMount(id); visuals.set(id, visual); scene.add(visual.root); }
        if (current !== visual) {
          if (current) {
            current.root.visible = false;
            burnRigLamps(current.flames, 0);
          }
          current = visual;
          shown = 0;
        }
        if (!seat) shown = 0;
        seat = id;
        current.root.position.copy(f.root.position);
        current.root.rotation.set(0, f.root.rotation.y, 0);
      } else {
        slabOff();
        afoot(f);
        // An action can dismiss a mount immediately. Let its own pose and
        // root take over, even if the empty carriage is still fading out.
        const a = g.ecs.c.actor.get(g.player.id);
        if (a?.move || a?.guard || g.player.falling || g.player.kneeling || g.cutscene) seat = null;
      }
      if (!current) return;
      shown = Math.max(0, Math.min(1, shown + (id ? 1 : -1) * dt / 0.35));
      current.root.visible = shown > 0;
      if (!current.root.visible) {
        burnRigLamps(current.flames, 0);
        if (!id) seat = null;
        return;
      }
      const tr = g.ecs.c.transform.get(g.player.id)!;
      const rate = id ? g.player.mount.yawRate : wrapAngle(tr.yaw - tr.prevYaw) * SIM.hz; // the turn the rig is in, in rad/s
      const turn = Math.max(-1, Math.min(1, rate / 1.1));
      const bend = id ? Math.max(-0.32, Math.min(0.32, rate * MOUNT_TURNING[id].lead)) : 0; // a horse leads a turn, the carriage comes after
      const [rx, ry, rz, yaw] = [current.root.position.x, current.root.position.y, current.root.position.z, current.root.rotation.y];
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      const speed = id ? Math.min(22, Math.hypot(tr.pos.x - tr.prev.x, tr.pos.z - tr.prev.z) * SIM.hz) : 0;
      const cue = id ? riderCue(g.player.mount.reins, alpha / SIM.hz) : undefined;
      const low = id ? lowAbout(g, rx, rz) : [];
      current.update({ time, dt, speed, turn, bend, cue, idleToss: id === 'grey' && g.player.mount.speed < 0.5 ? g.player.mount.idleToss : null, rider: !!id, cycle: g.player.mount.phase, ground: (x, z) => {
        const [wx, wz] = [rx + x * c + z * s, rz - x * s + z * c];
        const y = groundWalked(g, wx, wz, ry) - rutOf(g, wx, wz, id === 'automobile'); // (2026-12-23: down in the snow, as deep as its ruts: snowPrints.ts)
        return Math.max(-3.2, Math.min(3.2, y + (low.length ? riseOver(low, wx, wz, y) : 0) - ry)); // (its wheels and hooves go up over what is knee-high)
      } });
      for (const material of current.materials) if (material.uniforms.uGhost) material.uniforms.uGhost.value = 1 - shown;
      Object.assign(ride, { speed, turn, cycle: g.player.mount.phase });
      current.root.updateMatrixWorld(true);
      shine(current, shown);
      rollOn(id && shown > 0.6 ? current.wheels : [], current.hooves ?? [], yaw, speed, current.brake ?? 0, current.gone ?? 0);
      burnRigLamps(current.flames, shown); // (where the rig stands now, and its lamps on their hooks)
      if (!seat) return;
      if (id) {
        current.seat.getWorldPosition(seatOffset).sub(f.root.position);
        current.seat.getWorldQuaternion(seatTurn);
      }
      // Carry any new ground motion through the descent without pulling
      // the driver back toward the fading carriage.
      const blend = shown * shown * (3 - 2 * shown);
      f.root.position.addScaledVector(seatOffset, blend);
      f.root.quaternion.slerp(seatTurn, blend);
      const joints = poseJoints(f);
      const between = !id || blend < 1;
      if (between) {
        standing.copy(f.body.position);
        joints.forEach((j, i) => (turns[i] ??= new THREE.Quaternion()).copy(j.quaternion));
      }
      if (id) {
        poseDriver(f, current, id, time, speed, turn, cue, g.player.mount.phase);
        sat.at.copy(f.body.position);
        joints.forEach((j, i) => (sat.turns[i] ??= new THREE.Quaternion()).copy(j.quaternion));
      } else {
        // The rig stands where it was left. Boots and hands still put to its footboard and reins would be drawn
        // out after it, knees and all, as the driver comes down and walks on (2026-12-27).
        aboard(f);
        f.body.position.copy(sat.at);
        joints.forEach((j, i) => j.quaternion.copy(sat.turns[i]));
      }
      if (between) {
        joints.forEach((j, i) => j.quaternion.slerp(turns[i], 1 - blend));
        f.body.position.lerp(standing, 1 - blend);
        stow(f, lampOf(seat, current.holds), blend); // (the lantern goes from the belt to its hook as they sit down)
      }
      if (!id) {
        f.root.updateMatrixWorld(true);
        return f.root.matrixWorld.elements[13] + blend * cushionOf(seat, current.holds); // (the ground comes back under them as they step down)
      }
      const back = current.back; // the seat back stands between the lantern at the driver's hip and what lies behind it: the shaders take the lantern's light off that
      if (back) {
        const { halfX, y0, y1, z } = back.slab;
        worldUniforms.uLSlab.value.set(halfX, y0, y1, z);
        worldUniforms.uLSlabInv.value.copy(back.at.matrixWorld).invert();
      } else slabOff();
      f.root.updateMatrixWorld(true); // the hands are where they are posed: the reins are drawn from them
      const hold = (hand: THREE.Object3D): [number, number, number] => { current!.root.worldToLocal(hand.localToWorld(fist.copy(REIN))); return [fist.x, fist.y, fist.z]; };
      current.holdReins({ left: hold(f.handL), right: hold(f.handR) }, cue!);
      return f.root.matrixWorld.elements[13] + blend * cushionOf(id, current.holds);
    },
    /** Seats one who comes along (their figure posed standing already), or keeps where they stand for when the mount comes. */
    mate(f, time, rides) {
      if (!rides || !current) {
        from.at.copy(f.root.position);
        from.turn.copy(f.root.quaternion);
        afoot(f);
        return;
      }
      const blend = shown * shown * (3 - 2 * shown);
      const { at } = current.mate;
      at.getWorldPosition(mateAt);
      at.getWorldQuaternion(mateTurn);
      f.root.position.copy(from.at).lerp(mateAt, blend);
      f.root.quaternion.copy(from.turn).slerp(mateTurn, blend);
      const joints = blend < 1 ? poseJoints(f) : undefined;
      if (joints) {
        standing.copy(f.body.position);
        joints.forEach((j, i) => (turns[i] ??= new THREE.Quaternion()).copy(j.quaternion));
      }
      poseMate(f, current.mate, time, ride.speed, ride.turn, ride.cycle);
      if (joints) {
        joints.forEach((j, i) => j.quaternion.slerp(turns[i], 1 - blend));
        f.body.position.lerp(standing, 1 - blend);
        stow(f, current.mate.lamp ?? null, blend, current.mate.sideways);
      }
      f.root.updateMatrixWorld(true);
      return f.root.matrixWorld.elements[13] + blend * benchOf(current.mate);
    },
    /** What carries them, as it stands in the world (null: nothing does). */
    get root() {
      return current?.root.visible ? current.root : null;
    },
    /** How much of a light at `lamp` the seat back takes from `eye`, 0 to 1 (the lantern's halo is drawn by what it leaves). */
    cover(eye, lamp) {
      const back = g.player.mount.active ? current?.back : null;
      if (!back || !current?.root.visible) return 0;
      return slabCover(back.slab, back.at.worldToLocal(eyeIn.copy(eye)), back.at.worldToLocal(lampIn.copy(lamp)));
    },
  };
}
