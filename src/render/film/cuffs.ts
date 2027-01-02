/**
 * The sleeves of the people of the films (2026-12-25): a lent hand (filmHands.ts) comes out of a sleeve that was painted closed about another one, and what is
 * left of that one's edge is torn. So the sleeve ends in a turned-up end of its own cloth, as wide as it is there, and out of that comes a shirt's sleeve (2026-12-27: a whole one, and
 * the turned-up end is sewn on: it is a part of the skin and painted with the sleeve's own spot of its page, or it was another cloth in another light). Both turn with the forearm and not
 * with the hand, and hang from it (drape.ts). The investigator's coat has an end of its own; what was missing in it was the shirt. Render only.
 */

import * as THREE from 'three';
import { boundTo, figureMeshes } from '../figureModels';
import { hanging } from './armsOut';
import type { Figure } from '../figures';
import type { Rgb } from '../palette';
import { drape } from './drape';
import type { Hand } from './filmHands';
import { cutAway } from './finer';
import { lightOf, repaint, wholeOf } from './redress';
import { casts, matter } from './setKit';
import { sleeveSpot } from './woollen';

const SHIRT = { along: [[0.03, 0.0372], [0.0325, 0.0385], [0.036, 0.041]], cloth: 0.0016, from: 0.008, to: 0.2, crease: 0.0009, flare: 0.03, seam: 0.003, shown: 0.04 } as const; // buttoned at the wrist: a finger goes in it, no more; and up there no wider than the arm the coat's sleeve lies on (tools/film_lay.page.js THICK)
const GLOVED = { along: [[0.0278, 0.0358], [0.02, 0.021]], cloth: 0.0018, from: 0.0145, to: 0.13, crease: 0.0016, flare: 0.02, hem: 0.0058 } as const; // his, over the ends of his gloves and as far up the coat's sleeve as anyone sees (2027-01-02: over them indeed; it began a finger's breadth behind, and bare skin lay between)
export const HEM = { cloth: 0.0032, from: 0.02, to: 0.12, over: 0.0018, crease: 0.0007, flare: 0 };
const TAKEN = { by: 0.13, from: 0.114, to: 0.15 }; // the old sleeve is taken in by so much under the hem's upper edge, and not at all higher up: the arm turns it another way than it turns the hem
const LINEN = { drawn: [0.85, 0.84, 0.81], plain: [0.8, 0.77, 0.7], least: 24 } as const; // the mean of the picture a shirt is drawn with (tools/film/scans.py 'sheeting'); what it is where nobody painted one; and how many texels tell of one

/** The investigator's shirt sleeves, buttoned over the ends of his gloves. */
export function shirted(hands: Readonly<Record<'R' | 'L', Hand>>, linen: Rgb): void {
  for (const [side, seed] of [['R', 1.3], ['L', 4.1]] as const) hands[side].fore?.add(casts(drape(GLOVED, linen, matter('cloth'), seed)));
}

const [LOW, HIGHEST, RINGS, RAYS] = [0.05, HEM.to + 0.004, 5, 48]; // (lower than that the old sleeve was drawn in about a fist)
/** The outline of a sleeve from `LOW` metres over the wrist up, a hem's stand off it: where the farthest of its faces is, every way round. `is`: whether a corner is the sleeve's; it leaves in `p` where
 *  that lies from the wrist. */
function outline(g: THREE.BufferGeometry, is: (v: number) => boolean, p: THREE.Vector3): (y: number, turn: number) => readonly [x: number, z: number] {
  const index = g.index!.array;
  const faces: THREE.Vector3[][] = [];
  for (let i = 0; i < index.length; i += 3) {
    const face: THREE.Vector3[] = [];
    for (let k = 0; k < 3 && is(index[i + k]); k++) face.push(p.clone());
    if (face.length === 3) faces.push(face);
  }
  const rings = Array.from({ length: RINGS }, (_, r) => {
    const y = LOW + ((HIGHEST - LOW) * r) / (RINGS - 1);
    const cuts: [ax: number, az: number, bx: number, bz: number][] = []; // the faces, cut through at that height
    for (const face of faces) {
      if (Math.min(face[0].y, face[1].y, face[2].y) > y || Math.max(face[0].y, face[1].y, face[2].y) < y) continue;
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

/** The linen somebody's shirt was painted, at the throat: what comes out of their sleeves is the same shirt. */
export function linenOf(skin: NonNullable<Figure['skin']>): Rgb {
  const sum = [0, 0, 0, 0];
  repaint(skin, (torso) => torso.every((s) => s > 0.4), /^(torso|chest|head)/, (was, x, y, z) => {
    const [most, least] = [Math.max(...was), Math.min(...was)];
    if (z < 0.03 || y < 1.25 || y > 1.52 || Math.abs(x) > 0.07 || lightOf(was) < 0.4 || least / most < 0.72) return null;
    was.forEach((c, k) => (sum[k] += c));
    sum[3]++;
    return null;
  });
  return (sum[3] < LINEN.least ? LINEN.plain : LINEN.drawn.map((c, k) => Math.min(1, sum[k] / sum[3] / c))) as Rgb;
}

/** Something to be sewn to a skin: its form, the one spot of the skin's page it wears, and the joint it goes with. */
interface Sewn {
  its: THREE.BufferGeometry;
  spot: readonly [number, number];
  joint: number;
}
/** `g` with their corners and faces too. */
function sewnOn(g: THREE.BufferGeometry, ends: readonly Sewn[]): THREE.BufferGeometry {
  const count = g.getAttribute('position').count;
  const more = ends.reduce((sum, { its }) => sum + its.getAttribute('position').count, 0);
  const out = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    const was = g.getAttribute(name) as THREE.BufferAttribute;
    const array = new (was.array.constructor as new (n: number) => THREE.TypedArray)((count + more) * was.itemSize);
    array.set(was.array.subarray(0, count * was.itemSize) as never);
    const now = new THREE.BufferAttribute(array, was.itemSize, was.normalized);
    out.setAttribute(name, now);
    let v = count;
    for (const { its, spot, joint } of ends) {
      const of = its.getAttribute(name);
      for (let i = 0; i < its.getAttribute('position').count; i++, v++) for (let k = 0; k < was.itemSize; k++) {
        if (name === 'aSkinIndex') array[v * was.itemSize + k] = joint;
        else if (name === 'aSkinWeight') array[v * was.itemSize + k] = k ? 0 : wholeOf(was);
        else now.setComponent(v, k, name === 'uv' ? spot[k] : of && k < of.itemSize ? of.getComponent(i, k) : 0);
      }
    }
  }
  const [index, faces] = [g.index!.array, ends.map(({ its }) => its.index!.array)];
  const all = new Uint32Array(faces.reduce((sum, f) => sum + f.length, index.length));
  all.set(index);
  let [at, first] = [index.length, count];
  ends.forEach(({ its }, n) => {
    for (const v of faces[n]) all[at++] = v + first;
    first += its.getAttribute('position').count;
  });
  out.setIndex(new THREE.BufferAttribute(all, 1));
  [out.boundingSphere, out.boundingBox] = [g.boundingSphere, g.boundingBox];
  return out;
}

/** Ends both sleeves in their own cloth, and puts a shirt's in each, unless they are `bare` under it. `linen`: its colour, if not the one at their throat; `rests`: the height of a table they lie on.
 *  It gives back from which of the skin's corners on they are what was sewn to it. */
export function cuffed(f: Figure, bare: boolean, linen?: Rgb, rests?: number): number {
  const skin = f.skin;
  if (!skin) return Infinity;
  f.root.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  const shirt = linen ?? linenOf(skin);
  const ends: [its: THREE.BufferGeometry, side: 'R' | 'L', joint: number][] = [];
  for (const [hand, side, seed] of [[f.handR, 'R', 0.7], [f.handL, 'L', 3.2]] as const) {
    const at = skin.names.indexOf(`forearmRoll${side}`);
    if (at < 0) continue;
    const roll = skin.bones[at];
    const wrist = roll.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
    const bound = boundTo(f, (name) => /^(elbow|forearm|hand|palm)/.test(name) && name.endsWith(side));
    /** Whether a corner is of this sleeve; if it is, where it lies from the wrist is left in `p`. */
    const sleeve = (g: THREE.BufferGeometry): ((v: number) => boolean) => {
      const [arm, pos] = [bound(g), g.getAttribute('position')];
      return (v) => {
        if (arm(v) < 0.6) return false;
        p.fromBufferAttribute(pos, v).applyMatrix4(skin.inverseBind[at]).sub(wrist);
        return true;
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
    if (!bare) {
      const its = casts(drape({ ...SHIRT, rests }, shirt, matter('cloth'), seed));
      its.position.copy(wrist);
      its.userData.shirt = true;
      roll.add(its);
    }
    const end = drape({ ...HEM, along, about, still: true }, [1, 1, 1], matter('cloth'), seed + 1).geometry;
    end.translate(wrist.x, wrist.y, wrist.z).applyMatrix4(out);
    const places = end.getAttribute('position');
    end.setAttribute('aHung', new THREE.Float32BufferAttribute(Array.from({ length: places.count }, (_, v) => hanging(f, side, p.fromBufferAttribute(places, v)).toArray()).flat(), 3));
    ends.push([end, side, at]);
  }
  const first = skin.mesh.geometry.getAttribute('position').count;
  skin.mesh.geometry = sewnOn(skin.mesh.geometry, ends.map(([its, side, joint]) => ({ its, spot: sleeveSpot(skin, side), joint })));
  return first;
}
