/**
 * How the investigator's coat lies on him as he sits, for a lens a metre from him (2026-12-26: the films; from behind his shoulder, where the world is seen, playerCloth.ts needs less).
 * Each column of the cloth is laid at its own length from the belt: down to his thigh, along it, round the knee and down the shin. The front columns lie over the top of the thigh, the
 * next go down its outer side to the seat, and the tails lie under him. In the thigh's own frame: x across it, −y along it to the knee, z up from it.
 */
import * as THREE from 'three';
import { COLUMNS, NODES } from './coatCloth';

export const LAP = {
  thick: 0.136, // metres from the bone to the cloth, all round the thigh and the knee
  round: [0.41, 0.337, 0.24, 0.14, 0.055, -0.03, -0.1], // metres round the thigh from its top, outward, by column from the vent behind to the front edge
  shut: [0, 0, 0, 0, 0.3, 0.6, 0.85], // how much of the way his knees part each is drawn back over his lap
  held: 0.4, // how firmly the cloth is kept there, each pass (0 to 1)
  drawn: 0.75, // the share of its weight that goes along the legs of one who lies, and not down
} as const;

const SIDE = (Math.PI / 2) * LAP.thick;

/** Where a column goes along the thigh: [across it, outward; up from it], with the seat `under` metres below the bone. */
function across(round: number, under: number): [number, number] {
  const a = Math.abs(round);
  if (a <= SIDE) return [Math.sin(round / LAP.thick) * LAP.thick, Math.cos(round / LAP.thick) * LAP.thick];
  const down = Math.min(a - SIDE, under);
  return [Math.sign(round) * (LAP.thick - (a - SIDE - down)), -down];
}

/** A point beside the thigh carried on round the knee, the whole of its section turning with the shin. */
function pastKnee(at: THREE.Vector3, knee: THREE.Vector3, bent: number): void {
  const past = knee.y - at.y;
  if (past <= 0) return;
  const turn = Math.min(bent, past / LAP.thick);
  const down = past - turn * LAP.thick;
  const up = at.z - knee.z;
  at.y = knee.y - up * Math.sin(turn) - down * Math.cos(turn);
  at.z = knee.z + up * Math.cos(turn) - down * Math.sin(turn);
}

const at = new THREE.Vector3();
const ahead = new THREE.Vector3();
const out = Array.from({ length: NODES }, () => new THREE.Vector3());

/**
 * One column of his right (`side` −1) or left (1) skirt, from its node at the belt, `belt`, in the thigh's frame. `lengths`: from each node to the next. The nodes, from the belt down, in the
 * same frame, are the function's own: copy them.
 */
export function lapColumn(belt: THREE.Vector3, column: number, side: 1 | -1, lengths: ArrayLike<number>, leg: THREE.Object3D, knee: THREE.Object3D, under: number): readonly THREE.Vector3[] {
  const c = side < 0 ? column : COLUMNS - 1 - column; // (the left sheet is counted from its front edge)
  const [x, z] = across(LAP.round[c], under);
  const bent = 2 * Math.acos(Math.min(1, Math.abs(knee.quaternion.w)));
  ahead.set(0, -1, 0).applyQuaternion(leg.quaternion);
  const parted = Math.atan2(ahead.x, Math.max(0.2, ahead.z)); // how far the thigh goes out to its side, radians
  out[0].copy(belt);
  at.copy(belt);
  for (let k = 1; k < NODES; k++) {
    const long = lengths[k - 1];
    const [dx, dz] = [side * x - at.x, z - at.z];
    const off = Math.hypot(dx, dz);
    if (off >= long) at.set(at.x + (dx / off) * long, at.y, at.z + (dz / off) * long);
    else at.set(side * x, at.y - Math.sqrt(long * long - off * off), z);
    out[k].copy(at);
  }
  for (let k = 1; k < NODES; k++) {
    const shut = LAP.shut[c] * Math.tan(parted) * Math.max(0, Math.min(-knee.position.y, -out[k].y));
    pastKnee(out[k], knee.position, bent);
    out[k].x -= shut;
  }
  return out;
}
