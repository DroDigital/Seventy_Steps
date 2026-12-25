/**
 * The chariot as it was modelled (docs/MOUNTS.md): the oak wagon (tools/mounts/bake_wagon.py) and the draft horse that draws it, hitched as
 * they would be. The horse stands between the shafts and leads them round; they are hinged at the fore axle and lie in its saddle's
 * tugs, so they rise and dip with its back; the fore-carriage comes round with them; the traces run to the singletree, which is drawn
 * about by each shoulder in turn; and the box rides on its springs over the axles (rigSprings.ts). With no models read,
 * mountCarriage.ts builds the chariot in code.
 */
import * as THREE from 'three';
import { DRAFT_PLACE } from './draftHorse';
import { modelledHorse } from './draftHorseModel';
import { createSway, stepSway } from './lanternSway';
import { SEAT_BACK } from './lanternCover';
import type { CreatureModel } from './models/modelFormat';
import { group, MOUNT_COLORS, tube, type MountBuilder } from './mountKit';
import { mountSkin } from './mountModels';
import { hold } from './mountSeats';
import type { ModelledMount } from './mounts';
import { tint } from './meshKit';
import type { Rgb } from './palette';
import { NO_CUE } from './reinLines';
import { reinRibbons } from './reinRibbons';
import { rigFlame } from './rigLamps';
import { createRigMotion, stepRig, trailing, WAGON } from './rigSprings';

const GLOSS = [0.55, 26, 0.6] as const; // of what the page says shines: brass, then iron, then varnish
const WICK = -0.069; // metres: the top of a lantern's burner under its middle (tools/mounts/bake_wagon.py)
const GLASS: Rgb = [0.88, 0.86, 0.78]; // clear, as every lamp's is (lampForms.ts)
const PACE = 1.1; // rad/s a whole `steer` is (mountViews.ts)
const DASH = { x: 0.14, y: 1.225, z: 1.03 } as const; // where the reins lie when nobody drives: over the dash's rail

export function modelledChariot(b: MountBuilder, root: THREE.Group, wagon: CreatureModel, horseModel: CreatureModel): ModelledMount {
  const rig = new THREE.Group();
  rig.name = 'plain-chariot';
  root.add(rig);
  const horse = modelledHorse(b, rig, horseModel, DRAFT_PLACE, { x: 0, z: WAGON.fore.z });
  const { bones, anchors, at } = mountSkin(b, rig, wagon, GLOSS);
  const box = new THREE.Group(); // the box's own frame, with the mount's origin: what is known of its seat back is told in it
  box.name = 'chariot-box';
  box.position.set(-at.body[0], -at.body[1], -at.body[2]);
  bones.body.add(box);
  const seat = anchors.seat;
  seat.name = 'rider-seat-feet-origin';

  // the driver's boots against the footboard; one who comes along sits sideways on the bench behind, a hand on its rail
  const slope = [new THREE.Vector3(0, 0.82, -0.57), new THREE.Vector3(0, 0.57, 0.82)] as const;
  const feet = { L: hold(box, [0.15, 0.83, 0.68], ...slope), R: hold(box, [-0.15, 0.83, 0.66], ...slope) };
  const mate = anchors.mate;
  mate.rotation.y = Math.PI / 2;
  const [upright, across] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
  const boots = { L: hold(mate, [0.12, 0.1, 0.47], upright, across), R: hold(mate, [-0.15, 0.1, 0.52], upright, across) };
  const rail = hold(box, [-0.755, 1.545, -0.5], new THREE.Vector3(0.5, 0.86, 0), new THREE.Vector3(0, 0, -1));
  // a forged hook over the arm rail at the driver's left, between its pad and its brass knob: their own lantern hangs from it, clear of the seat
  const [railX, railY, railZ] = [0.672, 1.468, 0.262];
  b.add(box, [tube(([[-0.024, -0.012], [-0.021, 0.014], [0, 0.026], [0.036, 0.012], [0.074, -0.026], [0.1, -0.04], [0.121, -0.031], [0.126, -0.008]] as const).map(([x, y]) => [railX + x, railY + y, railZ] as const), 0.0052, MOUNT_COLORS.iron)]).name = 'lantern-hook';
  const hook = group(box, railX + 0.104, railY - 0.037, railZ);

  const lamps = (['L', 'R'] as const).map((side, i) => {
    const middle = anchors[`flame${side}`], seed = (i ? -1 : 1) * 1.7 + 3;
    b.addGlass(middle, [tint(new THREE.CylinderGeometry(0.056, 0.06, 0.19, 16, 1, true).translate(0, -0.003, 0), GLASS)]).name = 'lantern-glass';
    return { bone: bones[`lamp${side}`], flame: rigFlame(group(middle, 0, WICK, 0), 0.43, 0.4, 'warm', seed), sway: createSway(), seed };
  });
  for (const lamp of lamps) lamp.bone.name = 'side-lantern';
  const reins = reinRibbons(b, root);

  const motion = createRigMotion(WAGON);
  const rest = Math.atan2(anchors.tugL.position.y, anchors.tugL.position.z); // the shafts' own rise from their hinge to the tugs
  const come = new THREE.Quaternion();
  const [near, off] = [new THREE.Vector3(), new THREE.Vector3()];
  const ends: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  const lines = [0, 1].map(() => [0, 1, 2, 3].map(() => new THREE.Vector3()));
  const place = (object: THREE.Object3D, into: THREE.Vector3): THREE.Vector3 => root.worldToLocal(object.getWorldPosition(into));
  const thread = (): void => (['L', 'R'] as const).forEach((side, i) => horse.terrets[side].forEach((terret, k) => place(terret, lines[i][3 - k])));

  let [accel, before, hang] = [0, 0, 0];
  const shown = { time: 0, pace: 0 };

  return {
    seat, back: { at: box, slab: SEAT_BACK },
    holds: { feet, top: 0.467, lamp: { hook } },
    mate: { at: mate, sideways: true, hands: { R: rail }, feet: boots, top: 0.47, lamp: { left: 0.35, top: 0.39 } }, // (on the bare end of the bench, past its cushion)
    wheels: ([['FL', WAGON.fore], ['FR', WAGON.fore], ['RL', WAGON.hind], ['RR', WAGON.hind]] as const).map(([k, w]) => ({ hub: bones[`wheel${k}`], radius: w.radius, half: 0.034, rubber: false, hind: w === WAGON.hind })),
    hooves: ['FL', 'FR', 'HL', 'HR'].map((k) => horse.skin.bones[`hoof${k}`]),
    flames: lamps.map((l) => l.flame),
    holdReins(hands, cue) {
      lines[0][0].set(...hands.left);
      lines[1][0].set(...hands.right);
      reins.draw(lines[0], lines[1], shown.time, shown.pace, cue);
    },
    ride({ time, step, pace, steer, bend, distance, cycle, ground, cue, idleToss, rider }) {
      Object.assign(shown, { time, pace });
      if (step > 0) hang += (trailing(pace, steer * PACE, -WAGON.hind.z) - hang) * Math.min(1, step * 7);
      rig.rotation.y = -hang; // the box hangs back in a turn, so that its hind wheels roll; the horse is as far round as it was
      const lead = bend + hang;
      const [hs, hc] = [Math.sin(-hang), Math.cos(hang)];
      const land = (x: number, z: number): number => ground?.(x * hc + z * hs, z * hc - x * hs) ?? 0;
      const [s, c] = [Math.sin(lead), Math.cos(lead)];
      const { fore, hind } = WAGON;
      const pose = stepRig(motion, {
        dt: step, distance, speed: pace, yaw: steer * PACE, cycle,
        land: { fl: land(fore.x * c, fore.z - fore.x * s), fr: land(-fore.x * c, fore.z + fore.x * s), hl: land(hind.x, hind.z), hr: land(-hind.x, hind.z) },
      });
      bones.body.position.y = at.body[1] + pose.heave + pose.pitch * at.body[2];
      bones.body.rotation.set(pose.pitch, 0, pose.roll);
      bones.axle.position.y = at.axle[1] + pose.hind.y;
      bones.axle.rotation.z = pose.hind.roll;
      bones.fore.position.y = at.fore[1] + pose.fore.y;
      bones.fore.rotation.set(0, lead, pose.fore.roll, 'ZYX');
      // the fifth wheel's upper half goes with the box over it, and comes round with the axle
      bones.perch.position.set(at.perch[0] - at.body[0], at.perch[1] - at.body[1], at.perch[2] - at.body[2]).applyQuaternion(bones.body.quaternion).add(bones.body.position);
      bones.perch.quaternion.copy(bones.body.quaternion).multiply(come.setFromAxisAngle(upright, lead));
      bones.wheelFL.rotation.x = pose.spin.fl;
      bones.wheelFR.rotation.x = pose.spin.fr;
      bones.wheelRL.rotation.x = pose.spin.hl;
      bones.wheelRR.rotation.x = pose.spin.hr;
      bones.tree.rotation.y = pose.tree;

      horse.update(time, cycle, pace, steer, ground && land, lead, { check: cue.pull, urge: cue.arrive }, idleToss);
      root.updateMatrixWorld(true);
      // the shafts lie where its tugs hold them
      bones.fore.worldToLocal(horse.skin.anchors.tugL.getWorldPosition(near)).sub(bones.shafts.position);
      bones.fore.worldToLocal(horse.skin.anchors.tugR.getWorldPosition(off)).sub(bones.shafts.position);
      bones.shafts.rotation.set(rest - Math.atan2((near.y + off.y) / 2, (near.z + off.z) / 2), Math.atan2((near.x + off.x) / 2, (near.z + off.z) / 2), Math.atan2(near.y - off.y, near.x - off.x) * 0.6);
      rig.worldToLocal(anchors.singleL.getWorldPosition(ends[0]));
      rig.worldToLocal(anchors.singleR.getWorldPosition(ends[1]));
      horse.hitch(ends);

      if (step > 0) {
        accel += ((pace - before) / step - accel) * Math.min(1, step * 10);
        before = pace;
        for (const lamp of lamps) { // plumb while the box speeds up, brakes, comes round and tilts about them
          stepSway(lamp.sway, step, { accel, lateral: pace * steer * PACE, pitch: pose.pitch, roll: pose.roll, speed: Math.min(1, pace / 10.5), time, cycle, seed: lamp.seed });
          lamp.bone.rotation.set(lamp.sway.x, 0, lamp.sway.z);
        }
      }
      root.updateMatrixWorld(true);
      thread();
      if (!rider) {
        lines.forEach((line, i) => bones.body.localToWorld(line[0].set((i ? -1 : 1) * DASH.x - at.body[0], DASH.y - at.body[1], DASH.z - at.body[2])));
        lines.forEach((line) => root.worldToLocal(line[0]));
        reins.draw(lines[0], lines[1], time, pace, NO_CUE, false);
      }
    },
  };
}
