/**
 * What he lets go of and takes up again (2026-12-24). The revolver is loaded with both hands: what he had in his right is stood up in the crook of his left arm, or, a razor, put in his pocket, from the one
 * frame to the other that his clip says (`Stowed`, tools/player/clips/reload.py), and it hangs on his ribs for as long, not on his hand. The revolver itself is drawn out of its holster to his left and goes
 * back into it. Whichever a thing goes to, it begins where it was the picture before: his hand is on it as he lets it go and as he takes it up, and where a blow breaks a reload off, his weapon comes to
 * his fist over a few frames. Nothing of the game reads it.
 */

import * as THREE from 'three';
import type { Figure } from './figures';

const { smoothstep } = THREE.MathUtils;

/** Seconds in which a thing comes from where it was to where it is to be; the revolver out of its leather sooner, for he is about to fire it, and home into it under his palm, which stays for as long
 *  (tools/player/clips/items.py `HOMED`). Where a dodge or a blow cuts a shot short, he has it in his hand still, till that is at the holster (`there`, metres) or for so many seconds (`along`); if it is
 *  farther off then than `near`, his hand wanted elsewhere, it is simply in the leather. `leave`: the seconds in which his arm comes away from there. */
export const STOW = { ease: 0.1, draw: 0.05, home: 4 / 60, there: 0.12, along: 8 / 60, near: 0.3, leave: 0.12 } as const;

/** The middle of the revolver's lock by its own frame, which is where the grip that stands out of its holster has its (tools/player/model_revolver.py `in_holster`). */
const LOCK = new THREE.Vector3(0, -0.12, 0.02);
const IN_LEATHER = new THREE.Matrix4().makeTranslation(-LOCK.x, -LOCK.y, -LOCK.z);

type Place = readonly [on: THREE.Object3D, lies?: readonly number[]]; // what it hangs on, and where on that, x y z and its turn x y z w: at its middle where that is not said

interface Hung {
  at: Place;
  since: number; // when it came there...
  over: number; // ...the seconds it takes to...
  off: THREE.Vector3; // ...how far it then was from its place, and how it was turned from it
  turn: THREE.Quaternion;
}

const weapons = new WeakMap<Figure, Hung>();
interface Gun extends Hung {
  hand: Place;
  leather: Place;
  taken: number; // when he last drew it...
  done: number; // ...and when he was done with it: Infinity as long as he is not
  out: boolean; // and whether it was then out before him, a shot of his cut short
}
const guns = new WeakMap<Figure, Gun>();
const [at, turn, home, own] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Quaternion()];
const [seen, back, size, still] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion()];

const hangs = (place: Place): Hung => ({ at: place, since: -Infinity, over: 0, off: new THREE.Vector3(), turn: new THREE.Quaternion() });

/** Its place on what it hangs on, into `home` and `own`; and into `at` and `turn` with what is left at `time` of the way there. */
function placed(h: Hung, time: number): void {
  const [, lies] = h.at;
  if (lies) (home.fromArray(lies), own.fromArray(lies, 3).normalize());
  else (home.set(0, 0, 0), own.identity());
  const k = time < h.since + h.over ? 1 - smoothstep(time - h.since, 0, h.over) : 0;
  at.copy(home).addScaledVector(h.off, k);
  turn.copy(own).multiply(still.identity().slerp(h.turn, k));
}

/** It hangs there from now on, and gets there over so many seconds from where it is. */
function goes(h: Hung, to: Place, time: number, over: number): void {
  const [from, on] = [h.at[0], to[0]];
  for (const o of [from, on]) o.updateWorldMatrix(true, false);
  placed(h, time);
  seen.compose(at, turn, size.setScalar(1)).premultiply(from.matrixWorld).premultiply(back.copy(on.matrixWorld).invert());
  [h.at, h.since, h.over] = [to, time, over];
  placed(h, Infinity);
  seen.decompose(at, turn, size);
  h.off.copy(at).sub(home);
  h.turn.copy(own).invert().multiply(turn);
}

function hang(thing: THREE.Object3D, h: Hung, time: number): void {
  placed(h, time);
  if (thing.parent !== h.at[0]) h.at[0].add(thing);
  thing.position.copy(at);
  thing.quaternion.copy(turn);
}

/** Hangs the weapon he has (`shown`, a key of `f.arms`) where it is to be, by how he is posed now; the others wait in his hand. */
export function hangWeapon(f: Figure, shown: string, time: number): void {
  if (!f.arms || !f.hold || !f.chest) return;
  const lies = f.held?.stow?.lies;
  const to: Place = lies ? [f.chest, lies] : [f.hold];
  let h = weapons.get(f);
  if (!h) weapons.set(f, (h = hangs(to)));
  if (h.at[0] !== to[0]) goes(h, to, time, STOW.ease);
  for (const [name, mesh] of Object.entries(f.arms)) {
    if (name === shown) hang(mesh, h, time);
    else {
      if (mesh.parent !== f.hold) f.hold.add(mesh);
      mesh.position.set(0, 0, 0);
      mesh.quaternion.identity();
    }
  }
}

/** Seconds his left hand has had the revolver since he drew it. */
export const gunHeld = (f: Figure, time: number): number => time - (guns.get(f)?.taken ?? Infinity);

/** The share of his left arm that is wanted at the holster, by the revolver he is done with: brought there, if a shot was cut short with it out before him, and kept there while it goes home under his
 *  palm. */
export function atHolster(f: Figure, time: number): number {
  const h = guns.get(f);
  if (!h || time < h.done) return 0;
  const [since, there] = [time - h.done, h.out ? STOW.along : 0];
  return (h.out ? smoothstep(since, 0, there) : 1) * (1 - smoothstep(since, there + STOW.home, there + STOW.home + STOW.leave));
}

/** Whether that hand is not free yet for anything else: the gun is in it, or on its way home under it. */
export const gunOut = (f: Figure, time: number): boolean => guns.get(f)?.at[0] === f.handL || atHolster(f, time) > 0;

/** The revolver in his left hand (`has`), or in its holster, where only its grip is seen. About to draw it (`f.held.yet`) with his hand still at it, for he has just fired it, he keeps it. */
export function hangGun(f: Figure, has: boolean, time: number): void {
  const { gun, holstered } = f;
  if (!gun || !holstered) return;
  let h = guns.get(f);
  if (!h) {
    const [hand, leather] = [gun.matrix.compose(gun.position, gun.quaternion, gun.scale), holstered.matrix.compose(holstered.position, holstered.quaternion, holstered.scale).clone().multiply(IN_LEATHER)].map((m) => {
      m.decompose(at, turn, size);
      return [...at.toArray(), ...turn.toArray()];
    });
    h = { ...hangs([holstered.parent!, leather]), hand: [gun.parent!, hand], leather: [holstered.parent!, leather], taken: Infinity, done: -Infinity, out: false };
    guns.set(f, h);
  }
  const [held, going] = [h.at[0] === h.hand[0], h.at[0] === h.leather[0] && time < h.since + h.over];
  const wants = has || ((held || going) && f.held?.yet === 'gun');
  if (wants) {
    if (!held && !going) h.taken = time;
    h.done = Infinity;
  }
  let to = wants ? h.hand : h.leather;
  if (!wants && held) {
    gun.updateWorldMatrix(true, false);
    holstered.updateWorldMatrix(true, false);
    const off = gun.localToWorld(at.copy(LOCK)).distanceTo(holstered.getWorldPosition(home));
    if (h.done > time) [h.done, h.out] = [time, off > STOW.there];
    if (off > STOW.there && time - h.done < STOW.along) to = h.hand;
  }
  if (h.at[0] !== to[0]) {
    goes(h, to, time, to === h.hand ? STOW.draw : STOW.home);
    if (to === h.leather && h.off.length() > STOW.near) h.over = 0;
  }
  hang(gun, h, time);
  gun.visible = to === h.hand || time < h.since + h.over;
  holstered.visible = !gun.visible;
}
