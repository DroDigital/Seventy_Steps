/**
 * What is clear stands on its ground too (2026-12-28; asked: "the absence of contact shadows … causes many assets, walls, props, etc. to
 * appear detached"). A flask, a jar, an hourglass is drawn see-through and writes no depth, so the passes that seat everything else
 * (render/grounding.ts) do not know of it, and it was left out of every shadow map as well: it lay on a laboratory's floor like a paper
 * scrap. It is given both by its own form. `thinned`: into the shadow maps goes one in three of its faces, which stops some half of a light,
 * more where there is liquid in it, and as unevenly as glass does. `footOf`: the soft dark about its foot. Render only.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { worldUniforms } from './worldMaterial';

const ONE_IN = 3; // faces
const FINE = 300; // faces: what is made of fewer is panes, and one of them would throw a triangle
const FOOT = {
  band: 0.1, // the share of its height that is its foot
  least: 0.07, // the narrowest a foot is taken to be, metres from its middle
  reach: 0.5, // how far out from its rim the dark goes, of its height...
  most: 0.65, // ...and at most, metres
  lift: 0.014, // how far over what it stands on the dark lies, metres
  sunk: 0.2, // how deep in the land it may be set, metres
  dark: 0.72, // how much of the light is gone at its rim
} as const;

/** The part of a clear thing that stops the light, for the shadow maps; none where it is made of panes. */
export function thinned(geo: THREE.BufferGeometry): THREE.BufferGeometry | null {
  const at = geo.getAttribute('position');
  const faces = (geo.index?.count ?? at.count) / 3;
  if (faces < FINE) return null;
  const kept: number[] = [];
  for (let f = 0; f < faces; f += ONE_IN) for (let k = 0; k < 3; k++) kept.push(geo.index ? geo.index.getX(f * 3 + k) : f * 3 + k);
  return new THREE.BufferGeometry().setAttribute('position', at).setIndex(kept);
}

type Ground = (x: number, z: number) => number;

/**
 * The dark about a clear thing's foot: a square lying where it stands, darkest under it and up to its rim and gone a little way out, the farther
 * the taller it is, as the dark about a thing of stone is. `base` is the height its whole prop stands at: what is clear only higher up (the bell of
 * a still, a case on its plinth) has no foot of its own. `land` is the height of the open ground, for what is set down on that and not on a
 * built floor: the glass itself goes a little way in (world/propDrop.ts), the dark lies on top and slopes as the ground does.
 */
export function footOf(geo: THREE.BufferGeometry, base: number, land: Ground | null): THREE.BufferGeometry | null {
  const at = geo.getAttribute('position');
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox!;
  if (min.y > base + 0.02) return null;
  const top = min.y + (max.y - min.y) * FOOT.band;
  const [lo, hi] = [new THREE.Vector2(Infinity, Infinity), new THREE.Vector2(-Infinity, -Infinity)];
  for (let i = 0; i < at.count; i++) {
    if (at.getY(i) > top) continue;
    lo.set(Math.min(lo.x, at.getX(i)), Math.min(lo.y, at.getZ(i)));
    hi.set(Math.max(hi.x, at.getX(i)), Math.max(hi.y, at.getZ(i)));
  }
  const [x, z] = [(lo.x + hi.x) / 2, (lo.y + hi.y) / 2];
  const out = Math.min((max.y - min.y) * FOOT.reach, FOOT.most);
  const [rx, rz] = [Math.max((hi.x - lo.x) / 2, FOOT.least) + out, Math.max((hi.y - lo.y) / 2, FOOT.least) + out];
  const rim = 1 - (2 * out) / (rx + rz); // of the way from its middle to where the dark ends
  const under = land && Math.abs(land(x, z) - min.y) < FOOT.sunk ? land : null; // (a flask on a table stands on no land)
  const corners = ([[-1, -1], [-1, 1], [1, 1], [1, -1]] as const).map(([i, k]) => {
    const [cx, cz] = [x + i * rx, z + k * rz];
    return [cx, (under ? under(cx, cz) : min.y) + FOOT.lift, cz];
  });
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3))
    .setAttribute('uv', new THREE.Float32BufferAttribute([-1, -1, -1, 1, 1, 1, 1, -1], 2))
    .setAttribute('aRim', new THREE.Float32BufferAttribute([rim, rim, rim, rim], 1))
    .setIndex([0, 1, 2, 0, 2, 3]);
}

let material: THREE.ShaderMaterial | undefined;
const footMaterial = (): THREE.ShaderMaterial => (material ??= new THREE.ShaderMaterial({
  uniforms: { ...worldUniforms, uDark: { value: FOOT.dark } },
  vertexShader: /* glsl */ `
uniform float uFogNear;
uniform float uFogFar;
attribute float aRim;
varying vec2 vP;
varying float vRim;
varying float vFog;
void main() {
  vP = uv;
  vRim = aRim;
  vec4 vp = modelViewMatrix * vec4(position, 1.0);
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  gl_Position = projectionMatrix * vp;
}
`,
  fragmentShader: /* glsl */ `
uniform float uDark;
varying vec2 vP;
varying float vRim;
varying float vFog;
void main() {
  float a = (1.0 - smoothstep(vRim, 1.0, length(vP))) * uDark * (1.0 - vFog);
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}
`,
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, // (the land as it is drawn rises a finger's breadth over its plan here and there)
  blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // (the picture's alpha says what each pixel is)
}));

/** The feet of a chunk's or a hall's glass, drawn before the glass itself. */
export function footMesh(feet: readonly THREE.BufferGeometry[]): THREE.Mesh | null {
  if (!feet.length) return null;
  const mesh = new THREE.Mesh(mergeGeometries([...feet]), footMaterial());
  mesh.renderOrder = 0;
  return mesh;
}
