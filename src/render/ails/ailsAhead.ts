/**
 * The programs of what wraps and grows on a body in the hold of an affliction, asked for before the menu (2027-01-02): it is made when the first of its kind falls ill, which is in a fight, and a program made there stops the picture. One asking for each kind of skin there is: soft or not, with
 * bones that swell or not, a figure's. Render only.
 */

import * as THREE from 'three';
import type { Ask } from '../programsAhead';
import { allOn } from './bodyAils';
import { createGroundIce } from './groundIce';
import { createAilMarks } from './groundMarks';
import type { AilSkin } from './layers';
import { createReek } from './reek';
import { createSquatters } from './squatter';

/** Three points of a body, that lie as all of its do. */
function sample(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const own = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(geo.attributes)) {
    const from = a as THREE.BufferAttribute;
    const to = new THREE.BufferAttribute(from.array.slice(0, 3 * from.itemSize), from.itemSize, from.normalized);
    to.gpuType = from.gpuType;
    own.setAttribute(name, to);
  }
  return own.setIndex([0, 1, 2]);
}

const kindOf = (skin: AilSkin): string => JSON.stringify([Object.entries(skin.defines).sort(), Object.keys(skin.geo.attributes).sort()]);

/** What of the bodies of `skins` is asked for: each kind of them once. */
export function* ailsAhead(skins: Iterable<AilSkin>): Generator<Ask> {
  const known = new Set<string>();
  for (const skin of skins) {
    const kind = kindOf(skin);
    if (known.has(kind)) continue;
    known.add(kind);
    for (const like of allOn(new THREE.Object3D(), { ...skin, geo: sample(skin.geo) })) yield { like, into: ['world'] };
  }
}

/** And what of it stands on the ground or over a head. */
export function* ailsAbout(): Generator<Ask> {
  const loose = new THREE.Scene();
  createGroundIce(loose, () => 0);
  createAilMarks(loose, () => 0);
  createSquatters(loose);
  createReek(loose);
  for (const like of loose.children) yield { like: like as THREE.Mesh, into: ['world'] };
}
