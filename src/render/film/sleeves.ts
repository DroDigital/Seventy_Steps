/**
 * The coat sleeves of the people of the films, as they lie on an arm (2026-12-26; drape.ts). As a body was made a sleeve is a tube stiff about the forearm, its mouth where a fist
 * hangs at a side; a lens at the hands sees a wrist beside the middle of a wide hoop. Here its lower half is drawn in about the arm and given to a bone of its own, which falls.
 * Render only.
 */

import * as THREE from 'three';
import { boundTo, figureMeshes } from '../figureModels';
import type { Figure } from '../figures';
import { armAt, downOf, fallAt, HANG, reaches, type Down, type Falls } from './drape';

type Side = 'R' | 'L';
const WIDE = 0.9; // what is left of a sleeve's width at its mouth
const NARROWEST = 0.94; // of the breadths its creases stand out to, what is clear inside
const BIN = 0.02;
const IN_IT = 0.009; // what a glove's end, a shirt's cuff and their creases take up about the arm
const ABOUT = 0.035; // metres of sleeve its middle is found by

/** Where the middle of a sleeve is at each height over the wrist, and half its breadths at its mouth, in the forearm's frame at rest. */
function middles(points: readonly THREE.Vector3[]): { at(y: number): readonly [x: number, z: number]; mouth: readonly [thick: number, wide: number] } {
  const spans = Array.from({ length: Math.ceil(HANG.from / BIN) + 1 }, (_, i) => {
    const s = [9, -9, 9, -9];
    for (const p of points) {
      if (Math.abs(p.y - i * BIN) > ABOUT) continue;
      [s[0], s[1], s[2], s[3]] = [Math.min(s[0], p.x), Math.max(s[1], p.x), Math.min(s[2], p.z), Math.max(s[3], p.z)];
    }
    return s;
  });
  const mid = spans.map((s) => (s[0] > s[1] ? [0, 0] : [(s[0] + s[1]) / 2, (s[2] + s[3]) / 2]));
  const low = spans[Math.round(0.06 / BIN)];
  return {
    at(y) {
      const k = Math.min(mid.length - 1.001, Math.max(0, y / BIN));
      const [a, b, part] = [mid[Math.floor(k)], mid[Math.floor(k) + 1], k % 1];
      return [a[0] + (b[0] - a[0]) * part, a[1] + (b[1] - a[1]) * part];
    },
    mouth: [((low[1] - low[0]) / 2) * NARROWEST, ((low[3] - low[2]) / 2) * NARROWEST],
  };
}

/** Gives both sleeves their fall, and says how far each goes. Their own hands must have been taken off them (filmHands.ts): a sleeve's bone is the one a palm had. */
export function hungSleeves(f: Figure): Record<Side, Falls> {
  const skin = f.skin!;
  const [r, l] = [hung(f, 'R'), hung(f, 'L')];
  const was = skin.grip;
  skin.grip = () => {
    was?.();
    r.lay();
    l.lay();
  };
  return { R: r.falls, L: l.falls };
}

function hung(f: Figure, side: Side): { falls: Falls; lay(): void } {
  const skin = f.skin!;
  const place = (names: readonly string[]): number => names.map((n) => skin.names.indexOf(n + side)).find((i) => i >= 0)!;
  const [fore, own, hand] = [place(['forearmRoll', 'forearm']), place(['palm']), place(['hand'])]; // (a body made for the game's own frame, and the investigator's)
  const [into, out] = [skin.inverseBind[hand], skin.inverseBind[hand].clone().invert()];
  const share = boundTo(f, (name) => /^(elbow|forearm|hand|palm)/.test(name) && name.endsWith(side));
  const p = new THREE.Vector3();
  let middle: ReturnType<typeof middles> | null = null; // (the finest form's, for every one of them)
  for (const mesh of figureMeshes(f)) {
    const g = mesh.geometry.clone();
    const [arm, pos] = [share(g), g.getAttribute('position').clone()];
    const [bones, weights] = [g.getAttribute('aSkinIndex').clone(), g.getAttribute('aSkinWeight').clone()];
    const used = new Set(g.index!.array as Iterable<number>);
    const its = [...used].filter((v) => arm(v) > 0.5 && p.fromBufferAttribute(pos, v).applyMatrix4(into).y < HANG.from);
    middle ??= middles(its.map((v) => new THREE.Vector3().fromBufferAttribute(pos, v).applyMatrix4(into)));
    for (const v of its) {
      p.fromBufferAttribute(pos, v).applyMatrix4(into);
      const k = fallAt(p.y);
      const [x, z] = middle.at(p.y);
      const narrow = 1 - (1 - WIDE) * k;
      p.set((p.x - x) * narrow + x * (1 - k), p.y, (p.z - z) * narrow + z * (1 - k)).applyMatrix4(out);
      pos.setXYZ(v, p.x, p.y, p.z);
      const [ids, raw] = [bones.array, weights.array];
      const slots = [0, 1, 2, 3].map((s) => v * 4 + s);
      const from = slots.find((s) => ids[s] === fore && raw[s] > 0);
      if (from === undefined) continue;
      const given = Math.round(raw[from] * k);
      const to = slots.reduce((least, s) => (s !== from && raw[s] < raw[least] ? s : least), slots.find((s) => s !== from)!);
      raw[from] += raw[to] - given; // (the least of its four gives way, and the forearm has that share too)
      ids[to] = own;
      raw[to] = given;
    }
    for (const [name, a] of [['position', pos], ['aSkinIndex', bones], ['aSkinWeight', weights]] as const) g.setAttribute(name, a);
    mesh.geometry = g;
  }
  const arm = skin.bones[fore];
  const bone = new THREE.Object3D(); // (it stands in no scene: its place is found when the skin's bones are)
  (skin.bones as THREE.Object3D[])[own] = bone; // (a skin's lists are its own: figureGrip.ts, playerBody.ts)
  (skin.inverseBind as THREE.Matrix4[])[own] = skin.inverseBind[fore].clone();
  const [mouth, filled] = [middle!.mouth.map((x) => x * WIDE), armAt(0.05).map((x) => x + IN_IT)] as unknown as [thick: number, wide: number][];
  const falls: Falls = (x, z) => Math.max(0.001, reaches(mouth, x, z) - reaches(filled, x, z)); // until its top rests on what is in it
  const down: Down = { x: 0, z: 0, slide: 0 };
  return {
    falls,
    lay() {
      downOf(arm.matrixWorld, down);
      const lies = Math.hypot(down.x, down.z) || 1;
      const slack = falls(down.x / lies, down.z / lies);
      bone.matrixWorld.copy(arm.matrixWorld).multiply(shift.makeTranslation(down.x * slack, down.slide, down.z * slack));
    },
  };
}
const shift = new THREE.Matrix4();
