/**
 * The sleeves of the people of the films (2026-12-25): a lent hand (filmHands.ts) comes out of a sleeve that was painted closed about another one, and what is
 * left of that one's edge is torn. So the sleeve ends in a turned-up end of its own cloth, as wide as it is there, and out of that comes a shirt's
 * cuff. Both turn with the forearm and not with the hand, and hang from it (drape.ts). The investigator's coat has an end of its own; what was missing in it was the shirt.
 * Render only.
 */

import * as THREE from 'three';
import { boundTo, figureMeshes } from '../figureModels';
import type { Figure } from '../figures';
import type { Rgb } from '../palette';
import { drape, type Falls } from './drape';
import type { Hand } from './filmHands';
import { cutAway } from './finer';
import { paintedTone } from './redress';
import { casts, matter } from './setKit';

const SHIRT = { along: [[0.029, 0.0365]], cloth: 0.0016, from: 0.014, to: 0.075, crease: 0.0009, flare: 0.04 } as const; // a cuff, buttoned: a finger goes in it, no more
const GLOVED = { along: [[0.0262, 0.0332], [0.02, 0.021]], cloth: 0.0018, from: 0.036, to: 0.13, crease: 0.0011, flare: 0.02 } as const; // his, over the ends of his gloves and as far up the coat's sleeve as anyone sees
const HEM = { cloth: 0.0032, from: 0.016, to: 0.12, over: 0.0052, crease: 0.0019, flare: 0.03 };
const TAKEN = { by: 0.13, from: 0.114, to: 0.15 }; // the old sleeve is taken in by so much under the hem's upper edge, and not at all higher up: the arm turns it another way than it turns the hem
const WOOL = 1.9; // the hem's tone over the sleeve's painted one: the cloth it is drawn with takes about half away

/** The investigator's shirt sleeves, buttoned over the ends of his gloves. */
export function shirted(hands: Readonly<Record<'R' | 'L', Hand>>, linen: Rgb): void {
  for (const [side, seed] of [['R', 1.3], ['L', 4.1]] as const) hands[side].fore?.add(casts(drape(GLOVED, linen, matter('cloth'), seed)));
}

const [LOW, HIGHEST, RINGS, RAYS] = [0.05, HEM.to + 0.004, 5, 48]; // (lower than that the old sleeve was drawn in about a fist)
/** The outline of a sleeve from `LOW` metres over the wrist up, a hem's stand off it: where the farthest of its faces is, every way round. `is`: whether a corner is the sleeve's; it leaves in `p` where
 *  that lies from the wrist. */
function outline(g: THREE.BufferGeometry, is: (v: number) => boolean, p: THREE.Vector3): (y: number, turn: number) => readonly [x: number, z: number] {
  const index = g.index!.array;
  const rings = Array.from({ length: RINGS }, (_, r) => {
    const y = LOW + ((HIGHEST - LOW) * r) / (RINGS - 1);
    const cuts: [ax: number, az: number, bx: number, bz: number][] = []; // the faces, cut through at that height
    for (let i = 0; i < index.length; i += 3) {
      const face: THREE.Vector3[] = [];
      for (let k = 0; k < 3 && is(index[i + k]); k++) face.push(p.clone());
      if (face.length < 3 || Math.min(face[0].y, face[1].y, face[2].y) > y || Math.max(face[0].y, face[1].y, face[2].y) < y) continue;
      const ends = [0, 1, 2].flatMap((k) => {
        const [a, b] = [face[k], face[(k + 1) % 3]];
        if (a.y < y === b.y < y) return [];
        const part = (y - a.y) / (b.y - a.y);
        return [[a.x + (b.x - a.x) * part, a.z + (b.z - a.z) * part]];
      });
      if (ends.length === 2) cuts.push([...ends[0], ...ends[1]] as [number, number, number, number]);
    }
    const far = Array.from({ length: RAYS }, (_, i) => {
      const [c, s] = [Math.cos((i / RAYS) * Math.PI * 2), Math.sin((i / RAYS) * Math.PI * 2)];
      let most = 0;
      for (const [ax, az, bx, bz] of cuts) {
        const [sa, sb] = [az * c - ax * s, bz * c - bx * s]; // how far each end is to a side of the ray
        if (sa < 0 === sb < 0) continue;
        const part = sa / (sa - sb);
        most = Math.max(most, (ax + (bx - ax) * part) * c + (az + (bz - az) * part) * s);
      }
      return most;
    });
    const seen = far.filter((x) => x > 0);
    const mean = seen.length ? seen.reduce((a, b) => a + b, 0) / seen.length : 0.04;
    const whole = far.map((x) => x || mean);
    return whole.map((x, i) => Math.max(x, (whole[(i + 1) % RAYS] + whole[(i + RAYS - 1) % RAYS] + 2 * x) / 4) + HEM.over);
  });
  return (y, turn) => {
    const at = Math.min(1, Math.max(0, (y - LOW) / (HIGHEST - LOW))) * (RINGS - 1);
    const way = (((turn % 1) + 1) % 1) * RAYS;
    const [r, i] = [Math.min(RINGS - 2, Math.floor(at)), Math.floor(way)];
    const ring = (k: number): number => rings[k][i % RAYS] + (rings[k][(i + 1) % RAYS] - rings[k][i % RAYS]) * (way - i);
    const far = ring(r) + (ring(r + 1) - ring(r)) * (at - r);
    return [Math.cos(turn * Math.PI * 2) * far, Math.sin(turn * Math.PI * 2) * far];
  };
}

/** Ends both sleeves in cloth of their own that hangs and puts a cuff of `linen` in each. `falls`: how far the sleeves themselves do (sleeves.ts); `rests`: the height of a table they lie on. */
export function cuffed(f: Figure, linen: Rgb, falls: Readonly<Record<'R' | 'L', Falls>>, coat: 'wool' | 'cloth', rests?: number): void {
  const skin = f.skin;
  if (!skin) return;
  f.root.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  for (const [hand, side, seed] of [[f.handR, 'R', 0.7], [f.handL, 'L', 3.2]] as const) {
    const at = skin.names.indexOf(`forearmRoll${side}`);
    if (at < 0) continue;
    const roll = skin.bones[at];
    const wrist = roll.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
    const bound = boundTo(f, (name) => /^(elbow|forearm|hand|palm)/.test(name) && name.endsWith(side));
    /** Whether a corner is of this sleeve; where it lies from the wrist is left in `p`. */
    const sleeve = (g: THREE.BufferGeometry): ((v: number) => boolean) => {
      const [arm, pos] = [bound(g), g.getAttribute('position')];
      return (v) => {
        p.fromBufferAttribute(pos, v).applyMatrix4(skin.inverseBind[at]).sub(wrist);
        return arm(v) >= 0.6;
      };
    };
    const finest = skin.mesh.geometry;
    const is = sleeve(finest);
    const about = outline(finest, is, p);
    const mouth = Array.from({ length: 48 }, (_, i) => about(HEM.from, i / 48));
    const along = [[Math.max(...mouth.map(([x]) => Math.abs(x))), Math.max(...mouth.map(([, z]) => Math.abs(z)))]] as const;
    cutAway(f, (g) => {
      const of = sleeve(g);
      return (v) => (of(v) ? p.y - HEM.to + 0.012 : 1); // (all of the old end that the new one covers: its torn edge, and what closed it about the fist)
    });
    const middle = Array.from({ length: 48 }, (_, i) => about(HEM.to, i / 48)).reduce(([x, z], [a, b]) => [x + a / 48, z + b / 48], [0, 0]);
    const out = skin.inverseBind[at].clone().invert();
    for (const { geometry } of figureMeshes(f)) {
      const [of, pos] = [sleeve(geometry), geometry.getAttribute('position')];
      for (const v of new Set(geometry.index!.array as Iterable<number>)) {
        if (!of(v) || p.y > TAKEN.to) continue;
        const left = 1 - TAKEN.by * (1 - THREE.MathUtils.smoothstep(p.y, TAKEN.from, TAKEN.to));
        p.set(middle[0] + (p.x - middle[0]) * left, p.y, middle[1] + (p.z - middle[1]) * left).add(wrist).applyMatrix4(out);
        pos.setXYZ(v, p.x, p.y, p.z);
      }
    }
    const [thick, wide] = SHIRT.along[0];
    const least = Math.min(1, ...mouth.map(([x, z]) => Math.hypot(x / thick, z / wide) - (HEM.cloth + SHIRT.cloth + 0.003) / wide)); // (what of it goes into the narrowest of the sleeve)
    const cuff = casts(drape({ ...SHIRT, along: [[thick * least, wide * least]], rests }, linen, matter('cloth'), seed));
    const tone = paintedTone(skin, /^(elbow|forearm)/).map((x) => x * WOOL) as unknown as Rgb;
    const end = casts(drape({ ...HEM, along, about, rests, falls: falls[side], turned: () => 2 * Math.atan2(roll.quaternion.y, roll.quaternion.w), over: SHIRT.cloth + 0.0045 }, tone, matter(coat), seed + 1));
    for (const o of coat === 'cloth' ? [end] : [cuff, end]) { // (nobody wears a shirt under a nightshirt)
      o.position.copy(wrist);
      roll.add(o);
    }
  }
}
