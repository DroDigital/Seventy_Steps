/**
 * The kinds of thing the far land and the sea's sights are drawn with, by three points each (render/kindsAhead.ts asks for their programs before the menu):
 * the bodies themselves come from their files as a realm is neared, and would each else be waited for at the first sight of it. Render only.
 */

import * as THREE from 'three';
import { LAMPS } from '../../data/horizonLife';
import { createMoonBridge } from '../sights/bridge';
import { createFarSpray } from '../sights/spray';
import { createCurtain } from './curtain';
import { farBodyMesh, farCaster } from './farBodyMesh';
import type { FarModel } from './farFormat';
import { farShapeOf } from './farLibrary';
import { domeLight, lampLight } from './farLights';
import { farVeil } from './farVeils';

const POINTS = 3;
const shape = (jointed: boolean, painted: boolean): FarModel => ({
  id: 'kind', verts: POINTS, tris: 1, box: [0, 0, 0, 1, 1, 1], place: new Uint16Array(POINTS * 4), normal: new Int8Array(POINTS * 4), matter: new Uint8Array(POINTS * 4),
  joints: jointed ? new Uint8Array(POINTS * 4) : null, page: painted ? new Uint16Array(POINTS * 2) : null, index: new Uint32Array([0, 1, 2]), drawn: new Uint32Array([0, 1, 2]), wears: painted ? 'kind' : null, bones: [], marks: [],
});

/** What is seen of them, and what the moon sees. */
export function farKinds(): { seen: THREE.Mesh[]; cast: THREE.Mesh[] } {
  const [seen, cast] = [[] as THREE.Mesh[], [] as THREE.Mesh[]];
  const alpha = { value: 1 };
  for (const [jointed, painted, film] of [[false, false], [true, false], [false, true], [true, true], [true, false, true]] as const) {
    const one = farShapeOf(shape(jointed, painted), painted ? new THREE.Texture() : null);
    const body = farBodyMesh('hub', 0, { value: new THREE.Vector4() }, { id: 'kind', at: [0, 0], film }, one, alpha);
    seen.push(body.mesh);
    if (!painted && !film) cast.push(farCaster(one, body.cast));
  }
  seen.push(createCurtain(), domeLight([1, 1, 1], 1, 1, alpha).mesh, lampLight(Object.values(LAMPS)[0]!, alpha).mesh, farVeil({ at: [0, 0], width: 1, height: 1, lift: 0, thick: 1, seed: 1 }, [0, 0, 0], [0, 1], [0, 0], 0, alpha).mesh, createFarSpray(1).mesh);
  createMoonBridge().group.traverse((o) => void (o instanceof THREE.Mesh && seen.push(o)));
  return { seen, cast };
}
