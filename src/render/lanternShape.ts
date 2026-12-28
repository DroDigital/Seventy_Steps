/**
 * The lantern's outline in the moon's and the lamps' shadow maps (2026-12-28; docs/LANTERN.md "The light"): it swings on the ground beside whoever carries it. Its own fifty
 * thousand triangles would be drawn again for every one of those maps, whose points are centimetres wide; so a few turned shapes stand for it there, with its two tubes, its
 * bail and its chain, and the globe left open to the light. In the light of its own flame it never stands: that burns inside it, and its shadow is drawn by the way the flame
 * sees it (render/lanternCast.ts). In the lantern's own frame, metres, the end of its chain at the origin; the outline is the model's (tools/lantern/shapes.py). Render only.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAMP_CASTER } from './casterScene';
import { CASTER } from './moonShadow';

type Outline = readonly (readonly [across: number, up: number])[];

const TANK: Outline = [[0, -0.352], [0.058, -0.352], [0.062, -0.332], [0.06, -0.3], [0.05, -0.289], [0.024, -0.281], [0.024, -0.268], [0.036, -0.258], [0.036, -0.25], [0, -0.25]];
const HOOD: Outline = [[0, -0.186], [0.034, -0.186], [0.026, -0.17], [0.043, -0.158], [0.034, -0.147], [0.032, -0.112], [0.026, -0.108], [0.036, -0.094], [0.014, -0.082], [0.006, -0.062], [0, -0.056]];
const TUBE: Outline = [[0.045, -0.288], [0.066, -0.274], [0.066, -0.25], [0.06, -0.2], [0.055, -0.165], [0.035, -0.142]]; // one goes up on either side of the globe
const BAIL: Outline = [[0.066, -0.165], [0.067, -0.13], [0.054, -0.085], [0.018, -0.058], [0, -0.05], [-0.018, -0.058], [-0.054, -0.085], [-0.067, -0.13], [-0.066, -0.165]];
const CHAIN: Outline = [[0, -0.05], [0, 0]];
const [SIDES, ROUND] = [10, 5]; // corners of what is turned, and of what is drawn along a line
const THICK = { tube: 0.009, bail: 0.004, chain: 0.004 };

const turnedOf = (o: Outline): THREE.BufferGeometry => new THREE.LatheGeometry(o.map(([r, y]) => new THREE.Vector2(r, y)), SIDES);
const alongOf = (o: Outline, thick: number, side = 1): THREE.BufferGeometry =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(o.map(([x, y]) => new THREE.Vector3(x * side, y, 0))), o.length * 2, thick, ROUND);

let shape: THREE.BufferGeometry | undefined;
/** The outline itself: one for every lantern. */
export function lanternShape(): THREE.BufferGeometry {
  if (shape) return shape;
  shape = mergeGeometries([turnedOf(TANK), turnedOf(HOOD), alongOf(TUBE, THICK.tube), alongOf(TUBE, THICK.tube, -1), alongOf(BAIL, THICK.bail), alongOf(CHAIN, THICK.chain)])!;
  shape.deleteAttribute('uv');
  shape.computeBoundingSphere();
  return shape;
}

const UNSEEN = new THREE.MeshBasicMaterial(); // of the maps alone, which draw it in a material of their own

/** One lantern's outline, to hang with it: seen by the moon and by the lamps, never by the investigator's eye. */
export function lanternCaster(): THREE.Mesh {
  const mesh = new THREE.Mesh(lanternShape(), UNSEEN);
  mesh.name = 'lantern-cast';
  mesh.userData.lantern = true;
  mesh.layers.set(CASTER);
  mesh.layers.enable(LAMP_CASTER);
  return mesh;
}
