/**
 * What hangs on the investigator and moves of itself (2026-12-22): the skirts of his coat, a cloth solved in the world about his legs (coatCloth.ts), the scarf's end on his chest
 * and the hat on his head, each on springs, and the satchel, the holster and the oil flask, each a weight that swings from its strap and lies on the coat, which holds it off as it
 * is thrown out by a stride. Render only, and one for each figure: called once a frame, after he is posed, eased and placed.
 */
import * as THREE from 'three';
import { carryCoat, COAT, COLUMNS, createCoat, dropCoat, NODES, POINTS, stepCoat, type CoatBed, type CoatFrame, type CoatSeat } from './coatCloth';
import { LAP, lapColumn } from './coatLap';
import type { Figure } from './figures';
import { HANGS } from './lanternBulk';
import { hangsNow } from './lanternSwing';
import { BONES, LEG } from './legBulk';
import { legsNow } from './legsNow';

const { clamp, smoothstep } = THREE.MathUtils;
const v = (): THREE.Vector3 => new THREE.Vector3();
interface Spring { angle: number; speed: number }
const spring = (): Spring => ({ angle: 0, speed: 0 });

function integrate(s: Spring, torque: number, stiffness: number, damping: number, min: number, max: number, h: number): void {
  s.speed += (torque - stiffness * s.angle - damping * s.speed) * h;
  s.angle = clamp(s.angle + s.speed * h, min, max);
  if ((s.angle === min && s.speed < 0) || (s.angle === max && s.speed > 0)) s.speed = 0;
}

/** His coat as he sits. */
const SAT = {
  tails: [0, 0.3, 0.8, 1, 1], // how far each node behind and beside him goes round with his thighs, from the belt down
  over: 0.118, // metres the front lies over the middle of a thigh
  edge: 0.22, // how far before his hips the seat ends...
  drop: 0.42, // ...and how far under it the hem may hang there
};

const [point, moved, along, hipsDown, axis] = [v(), v(), v(), v(), v()];
const swing = new THREE.Quaternion();
const turn = new THREE.Euler();
const place = new THREE.Matrix4();

/** What hangs at his belt by its top: how far down its weight is, how stiffly its leather holds it to where it hangs, how soon a swing dies, how far it may go out and aside. */
interface Weight { bone: string; long: number; wide: number; deep: number; stiff: number; aside: number; damping: number; out: number; way: number }
const WEIGHTS: readonly Weight[] = [
  { bone: 'satchel', long: 0.15, wide: 0.12, deep: 0.17, stiff: 6, aside: 60, damping: 4.6, out: 0.85, way: 0.22 },
  { bone: 'holster', long: 0.12, wide: 0.05, deep: 0.22, stiff: 95, aside: 230, damping: 10, out: 0.5, way: 0.12 },
  { bone: 'flask', long: 0.13, wide: 0.05, deep: 0.2, stiff: 22, aside: 80, damping: 5, out: 0.75, way: 0.28 },
];

/** Something hung from a joint by its top, or set on one: it lags, swings and settles. `rest`: how it is turned there of itself. `loft`: how much of its weight and of the air it feels. */
interface Hung {
  joint: THREE.Object3D;
  rest: THREE.Quaternion;
  loft: { weight: number; air: number; breeze: number };
  last: THREE.Vector3;
  velocity: THREE.Vector3;
  x: Spring;
  z: Spring;
  lay(drive: THREE.Vector3, h: number): void;
}

/** How a skirt of his coat lies that is thrown open beside him where he lies: by node from the belt down, how much of it is laid out so; and metres it hangs off the edge it goes over. */
const THROWN = { by: [0, 0.35, 0.85, 1, 1], off: 0.02, side: 3 }; // (`side`: the column under his arm, from which it is laid out)
const WEIGHS = 0.3; // the share of its weight that goes along his legs there, and not down (LAP.drawn is for a bed he lies drawn up straight in)

/** One solver per actor. Call once after pose blending and placement, never per draw call. `floor`: what he sits on, when he does; `snow`: metres of it over the ground he stands on, whose face his skirts lie on; `striking`: he is in a blow; `bed`: what he lies on, where his coat goes over its edge. */
export function createPlayerCloth(f: Figure, near = false): ((time: number, paused?: boolean, sheltered?: boolean, floor?: number, snow?: number, striking?: boolean, bed?: CoatBed) => void) | undefined {
  const skin = f.skin;
  const coat = skin?.coat;
  if (!skin?.fitted || !coat) return;
  const bone = (name: string): THREE.Object3D => skin.bones[skin.names.indexOf(name)];
  const cloth = createCoat(coat.rest);
  const cut = coat.rest.slice();
  const legs = new Float32Array(BONES * LEG);
  const hangs = new Float32Array(HANGS);
  const wind: [number, number, number] = [0, 0, 0];
  const fall: [number, number, number] = [0, -1, 0];
  const frame: CoatFrame = { cut, legs, floor: 0, fall, wind, time: 0 };
  // sat down, his skirts go with his thighs: the front lies along them and over the knees; the tails come round under them, and he sits on them
  const front = Float32Array.from({ length: POINTS }, (_, i) => smoothstep(cloth.home[2 * i + 1], 0.05, 0.75));
  const tails = Uint8Array.from({ length: POINTS }, (_, i) => Number(i % NODES > 1 && cloth.home[2 * i + 1] < -0.3));
  const lies = Float32Array.from({ length: POINTS }, (_, i) => (i % NODES > 1 ? Math.max(front[i], SAT.tails[i % NODES]) : 0));
  const seat: CoatSeat = {
    lap: new Float32Array(POINTS),
    under: new Uint8Array(POINTS),
    sat: new Float32Array(POINTS),
    edge: [0, 0, 0, 1],
    drop: SAT.drop,
  };

  const hung = (name: string, loft: Hung['loft'], lay: (s: Hung, drive: THREE.Vector3, h: number) => void): Hung => {
    const joint = bone(name);
    const s: Hung = { joint, rest: (joint.userData.rest ??= joint.quaternion.clone()) as THREE.Quaternion, loft, last: v(), velocity: v(), x: spring(), z: spring(), lay: (d, h) => lay(s, d, h) };
    return s;
  };
  const scarf = { weight: 1, air: 1.65, breeze: 1.15 };
  /** How far the coat holds each of `WEIGHTS` off, radians. */
  const held = WEIGHTS.map(() => 0);
  const loose = [
    hung('hat', { weight: 0, air: 0.3, breeze: 0 }, (s, d, h) => {
      integrate(s.x, d.z, 730, 34, -0.047, 0.047, h);
      integrate(s.z, -d.x, 730, 34, -0.036, 0.036, h);
    }),
    // the scarf's end lies on his chest: it can lift off it, not go into it
    hung('scarf0', scarf, (s, d, h) => {
      integrate(s.x, -3.4 * d.z, 260, 17, -0.5, 0.02, h);
      integrate(s.z, 2.8 * d.x, 240, 15, -0.3, 0.3, h);
    }),
    hung('scarf1', scarf, (s, d, h) => {
      integrate(s.x, -3.6 * d.z, 150, 11, -0.8, 0.03, h);
      integrate(s.z, 3 * d.x, 150, 10, -0.42, 0.42, h);
    }),
    // a weight on its strap: a pendulum each way, its foot out from him (x, below nothing) and aside along the belt (z)
    ...WEIGHTS.map((w, i) => hung(w.bone, { weight: 1, air: 0.35, breeze: 0 }, (s, d, h) => {
      const [cx, sx, cz, sz] = [Math.cos(s.x.angle), Math.sin(s.x.angle), Math.cos(s.z.angle), Math.sin(s.z.angle)];
      integrate(s.x, (d.y * sx - d.z * cx) / w.long, w.stiff, w.damping, -w.out, Math.max(-w.out, -held[i]), h);
      integrate(s.z, (d.x * cz + d.y * sz) / w.long, w.aside, w.damping, -w.way, w.way, h);
    })),
  ];
  /** The nodes of the coat each of those lies on, and how far off it they are at rest, in its own place. */
  const under = WEIGHTS.map((w) => {
    const joint = bone(w.bone);
    const rest = place.compose(joint.position, (joint.userData.rest ??= joint.quaternion.clone()) as THREE.Quaternion, axis.set(1, 1, 1)).clone().invert();
    const nodes: { node: number; off: number }[] = [];
    for (let node = 0; node < 2 * COLUMNS * NODES; node++) {
      if (node % NODES === 0) continue; // (the top row goes with the belt)
      point.fromArray(coat.rest, 3 * node).applyMatrix4(rest);
      if (Math.abs(point.x) < w.wide && -point.y > 0.03 && -point.y < w.deep + 0.06 && Math.abs(point.z) < 0.12) nodes.push({ node, off: point.z });
    }
    return nodes;
  });
  const [drive, down, origin, inverse] = [v(), v(), v(), new THREE.Quaternion()];
  let [timeWas, measured, frozen] = [-Infinity, false, false];

  const level = [0, 0]; // how far each thigh, right and left, has come up from hanging to lying on a seat
  const within = [new THREE.Matrix4(), new THREE.Matrix4()]; // from the world into each thigh's frame
  /** ...and as he sits, near a lens: the whole of it laid about his thighs. */
  function layLap(floor: number): void {
    for (let top = 0; top < POINTS; top += NODES) {
      const s = top < POINTS / 2 ? 0 : 1, [leg, knee] = s ? [f.legL, f.kneeL] : [f.legR, f.kneeR];
      moved.fromArray(cut, 3 * top).applyMatrix4(within[s]);
      const laid = lapColumn(moved, (top / NODES) % COLUMNS, s ? 1 : -1, cloth.down.subarray(top, top + NODES), leg, knee, leg.matrixWorld.elements[13] - floor);
      for (let k = 1; k < NODES; k++) point.copy(laid[k]).applyMatrix4(leg.matrixWorld).toArray(cut, 3 * (top + k));
    }
  }

  /** ...and as he lies on a bench, the right front of it thrown open: from under his arm out over the bench, and down past its edge. `point` is one of its nodes as it was cut, in the body's frame. */
  function layOut(i: number, bed: CoatBed): void {
    const [k, column] = [i % NODES, Math.floor(i / NODES)];
    if (!bed.open || !k || column <= THROWN.side || column >= COLUMNS) return;
    const from = 3 * (THROWN.side * NODES + k);
    const x = coat!.rest[from];
    let wide = 0;
    for (let c = THROWN.side; c < column; c++) wide += cloth.across[c * NODES + k];
    const on = Math.min(wide, Math.max(0, bed.half + THROWN.off + x));
    const under = f.body.matrixWorld.elements[13] - frame.floor;
    point.lerp(moved.set(x - on, point.y, -under - (wide - on)), THROWN.by[k] * bed.open);
  }

  /** Where the cut has the cloth, and where his legs are, now. */
  function measure(seated: boolean, floor?: number, bed?: CoatBed): void {
    const { rest } = coat!;
    if (seated)
      [f.legR, f.legL].forEach((leg, s) => {
        level[s] = 1 - smoothstep(-along.set(0, -1, 0).applyQuaternion(leg.quaternion).y, 0.4, 0.95);
        within[s].copy(leg.matrixWorld).invert();
      });
    for (let i = 0; i < POINTS; i++) {
      const k = i % NODES;
      point.fromArray(rest, 3 * i);
      if (seated && k) {
        const s = i < POINTS / 2 ? 0 : 1, leg = s ? f.legL : f.legR;
        const laid = front[i] * level[s];
        point.sub(leg.position);
        const across = point.x;
        point.applyQuaternion(swing.identity().slerp(leg.quaternion, SAT.tails[k] * (1 - laid)));
        if (laid) { // from the belt on to the top of the thigh, and on along it, each length its own
          moved.fromArray(cut, 3 * (i - k)).applyMatrix4(within[s]);
          const high = moved.z - SAT.over, first = cloth.down[i - k];
          let y = moved.y - Math.sqrt(Math.max(0, first * first - high * high));
          for (let j = i - k + 1; j < i; j++) y -= cloth.down[j];
          point.lerp(moved.set(across, y, Math.max(SAT.over, moved.z - first)).applyQuaternion(leg.quaternion), laid);
        }
        point.add(leg.position);
      }
      if (bed) layOut(i, bed);
      point.applyMatrix4(k ? f.body.matrixWorld : f.torso.matrixWorld).toArray(cut, 3 * i); // (the top row goes with the belt)
    }
    if (seated && near) layLap(floor!);
    const hips = f.body.matrixWorld.elements;
    hipsDown.set(-hips[4], -hips[5], -hips[6]).normalize();
    // upright it falls down; heels over head the turn he is in throws it along his legs, or it would hang about his ears and be about his waist when he is up again
    // (in a film nobody goes over: on one who lies there it lies drawn down over his legs, and rests on them)
    axis.set(0, -1, 0).lerp(hipsDown, (bed ? WEIGHS : near ? LAP.drawn : 1) * smoothstep(1 + hipsDown.y, 0.12, 0.6)).normalize().toArray(fall);
    legsNow(f, legs);
    frame.hangs = hangsNow(f, hangs) ? hangs : undefined; // the lantern that lies on it, once that has swung to where it hangs now (lanternSwing.ts)
  }

  return (time, paused = false, sheltered = false, floor, snow = 0, striking = false, bed) => {
    const dt = time - timeWas;
    if (dt === 0) return;
    timeWas = time;
    f.root.updateWorldMatrix(true, true);
    frame.floor = (floor ?? f.root.matrixWorld.elements[13] + snow) + 0.012;
    frame.bed = bed;
    measure(floor !== undefined, floor, bed);
    frame.seat = floor === undefined ? undefined : seat;
    if (frame.seat) {
      const m = f.root.matrixWorld.elements, flat = Math.hypot(m[8], m[10]) || 1;
      const [ax, az] = [m[8] / flat, m[10] / flat];
      const hips = f.body.matrixWorld.elements;
      seat.edge = [hips[12] + ax * SAT.edge, hips[14] + az * SAT.edge, ax, az];
      for (let i = 0; i < POINTS; i++) { // (taken up little by little as he comes down on them, and let go as he gets up)
        const up = level[i < POINTS / 2 ? 0 : 1];
        seat.lap[i] = lies[i] * up;
        seat.under[i] = Number(tails[i] * up > 0.5);
        if (i % NODES === 2) seat.sat[i] = tails[i] * up ** 6;
        else if (i % NODES === 1 && front[i] > 0.5) seat.sat[i] = up ** 6; // (and the crease of his lap)
        if (near && i % NODES) seat.sat[i] = Math.max(seat.sat[i], LAP.held * up);
      }
    }
    frame.time = time;
    frame.striking = striking;
    wind[0] = sheltered ? 0 : 0.5 * Math.sin(1.1 * time) + 0.22 * Math.sin(2.7 * time + 1);
    wind[2] = sheltered ? 0 : 0.36 * Math.sin(0.83 * time + 2);
    point.setFromMatrixPosition(f.body.matrixWorld);
    const reset = !(dt > 0 && dt <= 0.125) || point.distanceToSquared(origin) > 2.25;
    origin.copy(point);
    if (reset) dropCoat(cloth, frame);
    else if (paused) carryCoat(cloth, frame); // (a blow that lands holds him, and he still goes the rest of that step's way: up to 20 cm at his belt)
    else stepCoat(cloth, frame, dt);
    if (reset) skin.sleeves?.drop();
    else if (paused) skin.sleeves?.wait();
    else skin.sleeves?.step(dt);
    coat.now.set(cloth.p);
    coat.live = true;
    if (paused && !reset) {
      frozen = true;
      return;
    }

    // what the coat has under each weight now, against what it has at rest: a stride throws the skirt out and what lies on it goes with it
    WEIGHTS.forEach((w, i) => {
      const { joint, rest } = loose[loose.length - WEIGHTS.length + i];
      place.compose(joint.position, rest, axis.set(1, 1, 1)).premultiply(joint.parent!.matrixWorld).invert();
      let most = 0;
      for (const n of under[i]) {
        point.fromArray(coat.now, 3 * n.node).applyMatrix4(place);
        most = Math.max(most, (point.z - n.off) / Math.max(0.07, -point.y)); // (a fold thrown up comes nearer its strap, and holds it off the more)
      }
      held[i] = Math.min(w.out, Math.atan(most) * 0.92);
    });

    // Measure the actual anchors after all posing, including camera-independent root movement and turns, in metres per second.
    const steps = reset ? 0 : Math.ceil(dt * 180);
    const h = steps ? dt / steps : 0;
    for (const s of loose) {
      const { joint, rest, loft, last, velocity, x, z } = s;
      point.setFromMatrixPosition(joint.matrixWorld);
      if (reset) x.angle = x.speed = z.angle = z.speed = 0;
      if (reset || frozen) moved.set(0, 0, 0);
      else moved.subVectors(point, last).divideScalar(dt);
      last.copy(point);
      if (measured && !frozen && !reset) drive.subVectors(velocity, moved).divideScalar(dt).clampLength(0, 32);
      else drive.set(0, 0, 0);
      velocity.copy(moved);
      joint.parent!.getWorldQuaternion(inverse).multiply(rest).invert();
      drive.addScaledVector(moved, -loft.air).applyQuaternion(inverse);
      if (loft.weight) drive.addScaledVector(down.set(0, -1, 0).applyQuaternion(inverse), loft.weight * COAT.gravity);
      if (!sheltered) drive.x += loft.breeze * Math.sin(2.3 * time);
      for (let i = 0; i < steps; i++) s.lay(drive, h);
      joint.quaternion.copy(rest).multiply(swing.setFromEuler(turn.set(x.angle, 0, z.angle)));
    }
    measured = !reset && !frozen;
    frozen = false;
  };
}
