/**
 * A body that is only half there (2027-01-02; data/creatureFx.ts `HALF_SEEN`): a flying polyp, the Unnamable, what swims about us From Beyond. It was drawn
 * whole and sieved by the 4 x 4 dither, and at the game's resolution that is a screen of dots and not a body one sees through. It is laid over the land
 * instead, once that is drawn (render/softParticles.ts), in three steps: its own depth, so that its far side does not show through its near one; its colour,
 * over what is behind it by as much as it is there; and a depth between the two, by which the mist takes both for as far off as they are (render/veilDepth.ts).
 * A body that merely comes into view or goes is sieved still: that is over in a moment, and most of them are whole.
 */

import * as THREE from 'three';
import { FORM_FX } from '../data/formTuning';
import { VEILED } from './blend';
import { DEPTH_BETWEEN } from './shaders/formRibbon';
import { drawnSoftly } from './softParticles';
import { depthOnly, lensOf, mist } from './veilDepth';

/** A body dying goes texel by texel (shaders/skin.ts), and lays no depth of its own where it may be gone. */
const FIRST_FRAG = /* glsl */ `
varying vec4 vBody;
void main() {
  if (vBody.y > 0.985 || vBody.z > 0.0) discard;
  gl_FragColor = vec4(0.0);
}
`;

const LAST_FRAG = /* glsl */ `
#include <packing>
varying vec4 vBody;
varying vec3 vWorld;
${DEPTH_BETWEEN}
void main() {
  if (uSoft <= 0.0 || vBody.y > 0.985 || vBody.z > 0.0) discard; // (a mirror's picture, and a page's: nothing there can be read behind it)
  float mine = -(viewMatrix * vec4(vWorld, 1.0)).z;
  float behind = sceneMetres();
  if (behind < mine) discard; // (something stands before it: the depth it lays is tried against no other)
  gl_FragDepth = depthBetween(mine, behind, 1.0 - pow(vBody.y, ${FORM_FX.veil.deep.toFixed(2)})); // (nearer than its share, as a veil's: the mist is laid over both at once, and would else take the body for half as thick as it is)
}
`;

/** The order of what is drawn over the finished world: bodies, the veils over them, the depths of both, and then the particles (0). */
const ORDER = { first: -5, body: -4, veil: -3, last: -2 } as const;

/** Has `m` lay what it draws over what is behind it, by as much as it is there. Every material of such a body goes through it. */
export function halfSeen<M extends THREE.ShaderMaterial>(m: M): M {
  m.defines = { ...m.defines, HALF_SEEN: '' };
  return Object.assign(m, { transparent: true, ...VEILED, depthWrite: false, forceSinglePass: true });
}

/** ...or, before no land (a portrait), sieved as it was. */
export function sieved(m: THREE.ShaderMaterial): void {
  const { HALF_SEEN: _, ...defines } = m.defines;
  m.defines = defines;
  Object.assign(m, { transparent: false, blending: THREE.NoBlending, depthWrite: true });
}

/** Draws `mesh`, a half-seen body of the vertices `geo` in the material `m`, when the world is done. */
export function drawnHalf(mesh: THREE.Mesh, geo: THREE.BufferGeometry, m: THREE.ShaderMaterial): void {
  const first = depthOnly(geo, m, FIRST_FRAG, { uniforms: m.uniforms, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); // (a hair behind, for its own colour to lie on)
  const last = depthOnly(geo, m, LAST_FRAG, { transparent: true, depthFunc: THREE.AlwaysDepth, uniforms: { ...m.uniforms, ...mist, uSoftDepth: { value: null }, uSoft: { value: 0 } } });
  (last.material as THREE.ShaderMaterial).uniforms.uVeilLens = lensOf(last);
  [first.name, last.name] = ['half-seen: its depth', 'half-seen: the mist\'s'];
  [first.renderOrder, mesh.renderOrder, last.renderOrder] = [ORDER.first, ORDER.body, ORDER.last];
  mesh.add(first, last);
  drawnSoftly(mesh);
}

/**
 * Veils, whether worn over a body, half seen or whole, or all there is of one, are drawn when the world is done. They lay no depth as they are drawn, so
 * that whatever one sees through (a wall of mist, the sea) would else be laid over them by its place in the order, though it stood behind them.
 */
export function veilsLast(mesh: THREE.Mesh): void {
  mesh.renderOrder = ORDER.veil;
  drawnSoftly(mesh);
}
