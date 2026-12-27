/**
 * Where an elbow falls (2026-12-26, asked for: "some of the characters' arm movements are still unnatural"). A hand that is where it is wanted leaves its elbow free to go round the line from the
 * shoulder to the wrist, and people always have it in much the same place there: as low as its weight takes it, but no lower than leaves the wrist straight and the forearm unwrung, and
 * not in their own ribs. Each place on that round is weighed by these, and the elbow goes to where they weigh least, over from one to the next without a leap. The shoulder goes with the hand as well:
 * up as it is raised, and forward as it reaches. Render only.
 */

import * as THREE from 'three';

/** One place of the elbow, in the frame the arm hangs in; the three are of length one, but for the elbow. */
export interface Bend {
  elbow: THREE.Vector3;
  /** The way the upper arm lies, and the forearm. */
  upper: THREE.Vector3;
  fore: THREE.Vector3;
}
export interface Ask {
  /** From the shoulder to the wrist. */
  to: THREE.Vector3;
  upper: number;
  fore: number;
  /** The way the palm looks, and the way the fingers are wanted to lie. */
  palm: THREE.Vector3;
  along?: THREE.Vector3;
  /** What is down for them, and the frame's own back and right side of the body (for a left arm, its left). */
  down: THREE.Vector3;
  back: THREE.Vector3;
  out: THREE.Vector3;
  /** How deep a place, from the shoulder, is in their own trunk and what they wear on it, metres: below nothing outside of it (girth.ts). */
  trunk: (p: THREE.Vector3) => number;
  sleeve: readonly number[]; // metres from the bone to the cloth over it: at the elbow, and three places down the forearm
  /** How deep a place, from the shoulder, is in what stands there (a table), metres: nothing outside it. */
  within?: (p: THREE.Vector3) => number;
}

const TRIES = 30;
/** What each thing weighs: a forearm's length of height; a wrist bent to its palm and to its side, a forearm turned over and an upper arm rolled in, each as a share of what is easy; and ribs in the way. */
const WEIGHT = { high: 2.1, nod: 0.8, lean: 1.3, turn: 0.9, roll: 0.9, behind: 1.1, table: 75, ribs: 620 } as const;
const EASY = { nod: 0.95, lean: 0.42, turn: 1.25, roll: 1.25, behind: 0.62 } as const; // radians
const TOUCH = 0.01; // metres: an arm lies against its own side, and both of them give
const SURE = 0.055; // how much less one place must weigh than another to be the one
/** The most a wrist weighs: past what is easy for it a hand gives way to its forearm, and nobody lifts an elbow to their ear for it. */
const GIVES = 1.1;
const upTo = (x: number, most: number): number => most * (1 - Math.exp(-x / most));

const [WAY, P, Q, E, U, F, FACE, SIDE, HINGE, REST, CROSS] = Array.from({ length: 11 }, () => new THREE.Vector3());

/** The elbow's place at `turn` round the line to the wrist, from the one its weight and its back would have it at. */
function placed({ to, upper, fore }: Ask, turn: number): number {
  const d = Math.min(Math.max(to.length(), Math.abs(upper - fore) + 0.01), (upper + fore) * 0.9985);
  const c = (upper * upper + d * d - fore * fore) / (2 * upper * d);
  const r = Math.sqrt(Math.max(0, 1 - c * c));
  U.copy(WAY).multiplyScalar(c).addScaledVector(P, r * Math.cos(turn)).addScaledVector(Q, r * Math.sin(turn));
  E.copy(U).multiplyScalar(upper);
  F.copy(WAY).multiplyScalar(d).sub(E).normalize();
  return r;
}

function weight(ask: Ask): number {
  const { palm, along, down, back, out } = ask;
  let sum = -WEIGHT.high * E.dot(down) / ask.upper;
  // the wrist: how far the fingers would have to go from the forearm's own way, toward the palm and to a side
  FACE.copy(palm).addScaledVector(F, -palm.dot(F));
  const sees = FACE.length();
  if (sees > 1e-3) FACE.divideScalar(sees);
  SIDE.crossVectors(FACE, F);
  if (along) {
    const nod = Math.atan2(along.dot(FACE), along.dot(F));
    const lean = Math.asin(THREE.MathUtils.clamp(along.dot(SIDE), -1, 1));
    sum += upTo(WEIGHT.nod * (nod / EASY.nod) ** 2 + WEIGHT.lean * (lean / EASY.lean) ** 2, GIVES);
  }
  // the forearm: with the elbow bent, a palm looks across it (the thumb up) when it is not turned
  HINGE.crossVectors(U, F);
  const bent = HINGE.length();
  if (bent > 1e-3) {
    HINGE.divideScalar(bent); // (the elbow's axis: to the right of a right arm that is bent forward)
    const over = out.dot(HINGE) >= 0 ? HINGE : HINGE.negate();
    const turned = Math.acos(THREE.MathUtils.clamp(-over.dot(FACE), -1, 1)) * Math.min(1, sees * 2);
    sum += upTo(WEIGHT.turn * ((turned / EASY.turn) ** 4 * 0.5 + 0.12 * turned * turned), 2 * GIVES) * Math.min(1, bent * 3);
    // the upper arm rolled about its own length: from the elbow bending straight forward
    REST.copy(back).negate().addScaledVector(U, back.dot(U));
    if (REST.lengthSq() > 0.02) {
      CROSS.copy(F).addScaledVector(U, -F.dot(U)).normalize();
      const roll = Math.acos(THREE.MathUtils.clamp(REST.normalize().dot(CROSS), -1, 1));
      const inward = CROSS.dot(out) < 0;
      sum += WEIGHT.roll * (roll / (EASY.roll * (inward ? 1.25 : 0.75))) ** 4 * Math.min(1, bent * 3) * Math.min(1, REST.lengthSq());
    }
  }
  const gone = Math.asin(THREE.MathUtils.clamp(U.dot(back), -1, 1)); // (an upper arm goes a little way behind the back, and no further)
  if (gone > EASY.behind) sum += WEIGHT.behind * ((gone - EASY.behind) / 0.4) ** 2;
  for (const share of [0.7, 1, 1.3, 1.6]) { // their own ribs: down the upper arm, at the elbow, and along the forearm
    const into = ask.trunk(share <= 1 ? CROSS.copy(E).multiplyScalar(share) : CROSS.copy(E).addScaledVector(F, ask.fore * (share - 1))) + ask.sleeve[share <= 1 ? 0 : share < 1.5 ? 1 : 2];
    if (into > TOUCH) sum += WEIGHT.ribs * (into - TOUCH) ** 2 * (share < 1 ? 0.5 : 1);
  }
  if (ask.within) for (const share of [1, 0.5]) sum += WEIGHT.table * ask.within(CROSS.copy(E).addScaledVector(F, ask.fore * (1 - share))); // (a table: the elbow lies on it, and not in it)
  return sum;
}

type Axes = Pick<Ask, 'down' | 'back' | 'out'>;
/** The two ways across the line to the wrist that a turn of the elbow round it is told by. */
function across({ down, back, out }: Axes, to: THREE.Vector3): void {
  WAY.copy(to).normalize();
  P.copy(down).addScaledVector(back, 0.4).addScaledVector(out, 0.16);
  P.addScaledVector(WAY, -P.dot(WAY)).normalize();
  Q.crossVectors(WAY, P);
}
/** The way out to the elbow at a turn, with the wrist at `to`; and the turn of an elbow that is there. */
export function poleAt(axes: Axes, to: THREE.Vector3, turn: number): THREE.Vector3 {
  across(axes, to);
  return new THREE.Vector3().addScaledVector(P, Math.cos(turn)).addScaledVector(Q, Math.sin(turn));
}
export function turnOf(axes: Axes, to: THREE.Vector3, elbow: THREE.Vector3): number {
  across(axes, to);
  return Math.atan2(elbow.dot(Q), elbow.dot(P));
}

/** The way from the line between shoulder and wrist to where the elbow falls, in the frame the arm hangs in. `hint`: where it is wanted besides, and `much` what that weighs. `known`: its turn, where
 *  it was found ahead of time (elbowTrack.ts). `heard`: told what each place round weighs. */
export function elbowOf(ask: Ask, hint?: THREE.Vector3, much?: number, known?: number, heard?: (all: readonly number[]) => void): THREE.Vector3 {
  across(ask, ask.to);
  return poleAt(ask, ask.to, known ?? fallen(ask, hint, much, heard));
}

/** The turn it falls to by itself. */
function fallen(ask: Ask, hint?: THREE.Vector3, much = 0.35, heard?: (all: readonly number[]) => void): number {
  const all: number[] = [];
  const toward = hint ? Math.atan2(hint.dot(Q), hint.dot(P)) : 0;
  for (let i = 0; i < TRIES; i++) {
    const turn = (i / TRIES) * 2 * Math.PI;
    const r = placed(ask, turn);
    all.push(weight(ask) + (hint ? much * (1 - Math.cos(turn - toward)) * Math.min(1, r * 2.5) : 0) + 0.05 * (1 - Math.cos(turn)));
  }
  heard?.(all);
  const least = Math.min(...all);
  let [x, y] = [0, 0];
  for (const [i, e] of all.entries()) {
    const k = Math.exp(-(e - least) / SURE);
    const turn = (i / TRIES) * 2 * Math.PI;
    x += k * Math.cos(turn);
    y += k * Math.sin(turn);
  }
  return Math.atan2(y, x);
}

/** How a shoulder goes with its hand, radians: up, and forward. `to`: from the shoulder to the hand, in the chest's frame; `long`: the arm. */
export function shoulderOf(to: THREE.Vector3, long: number): readonly [up: number, forward: number] {
  const d = Math.max(to.length(), 1e-4);
  const reach = THREE.MathUtils.smoothstep(d / long, 0.55, 1.05);
  const high = Math.asin(THREE.MathUtils.clamp(to.y / d, -1, 1)); // (-90 degrees: it hangs)
  const up = 0.1 * THREE.MathUtils.smoothstep(high, -1.0, 0.1) + 0.3 * THREE.MathUtils.smoothstep(high, 0, 1.45);
  return [up, 0.2 * reach * THREE.MathUtils.clamp(to.z / d, -0.6, 1)];
}
