/**
 * The investigator's, a person's and a mount's own shape in the shadow maps (2026-12-27). A figure of plain boxes stood for them, its legs
 * together whatever theirs did: the moon's map alone drew the investigator's, and a lamp drew none, so nobody's shadow lay at their
 * feet in a lit hall. Now that every lamp casts all round, the body casts itself: the coarsest of its skin's levels, posed by the very joints it
 * is drawn with (render/figureBones.ts), as each light sees it. It is drawn by its far faces, as the creatures' models are, so no fold of its
 * own shades it, and joins their scene (render/silhouetteCasters.ts), for the passes' one material would lay it out at rest. What hangs on it
 * and is a part of its own (a weapon, a hat, a chair) is solid, and casts with the solids. Render only.
 */

import * as THREE from 'three';
import { LAMP_CASTER, LANTERN_CASTER } from './casterScene';
import { writeBones } from './figureBones';
import type { FigureSkin } from './figureSkin';
import { BONE_FLOATS } from './figureSkinMath';
import type { Figure } from './figures';
import { CASTER } from './moonShadow';
import { FIGURE_SKIN_VERT } from './shaders/figureSkin';
import { SKIN_HEADER } from './shaders/skin';
import { castSilhouettes } from './silhouetteCasters';

const VERT = /* glsl */ `
${FIGURE_SKIN_VERT}
void main() {
  vec3 at, unused;
  skinBlend(position, vec3(0.0, 1.0, 0.0), 0, aSkinIndex, aSkinWeight, 1.0, at, unused);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}
`;

/** Puts a skin among what casts, for as long as `shown` says so. `carries`: the lantern is theirs, and they stand behind it, not before it. What it returns takes it out again. */
export function castSkin(skin: FigureSkin, shown: () => boolean, carries: boolean): () => void {
  const levels = skin.mesh.parent instanceof THREE.LOD ? skin.mesh.parent.levels : [];
  const body = (levels[levels.length - 1]?.object ?? skin.mesh) as THREE.Mesh;
  const uBones = (skin.mesh.material as THREE.ShaderMaterial).uniforms.uBones as { value: THREE.DataTexture };
  const joints = (uBones.value.image.data as Float32Array).subarray(SKIN_HEADER * 4, (SKIN_HEADER + skin.names.length * 2) * 4);
  if (joints.length !== skin.names.length * BONE_FLOATS) throw new Error('a skin’s joints are laid out otherwise than its shadow reads them');
  const material = new THREE.ShaderMaterial({ uniforms: { uBones }, vertexShader: VERT, fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: THREE.BackSide, colorWrite: false });
  const mesh = new THREE.Mesh(body.geometry, material);
  mesh.name = 'person-cast';
  mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
  mesh.matrixWorld = body.matrixWorld; // (the drawn body's own: wherever it stands, this does)
  let posed = -1;
  mesh.onBeforeRender = () => { // the shadows are drawn before the picture is, whose drawing would lay the joints
    if (posed === castSilhouettes.turn) return;
    posed = castSilhouettes.turn;
    if (writeBones(skin, joints)) uBones.value.needsUpdate = true;
  };
  const leave = castSilhouettes.enlist(mesh, shown, carries);
  return () => {
    leave();
    material.dispose(); // (its points and its joints are the body's)
  };
}

/** Puts what hangs on a figure and is drawn as a part of its own among the solids that cast: all but what shines and what is clear. A lantern has an outline of its own for it (render/lanternShape.ts), and stands in no light of its own flame. */
export function castParts(f: Figure, carries: boolean): void {
  const skins = new Set<THREE.Object3D>(f.skin ? [f.skin.mesh, ...(f.skin.mesh.parent instanceof THREE.LOD ? f.skin.mesh.parent.children : [])] : []);
  const walk = (o: THREE.Object3D): void => {
    if (o === f.lantern || o === f.flash || skins.has(o)) return;
    if (o instanceof THREE.Mesh) {
      const m = o.material as THREE.ShaderMaterial;
      if (!m.transparent && !((m.userData.emissive as number | undefined) ?? 0)) {
        o.layers.enable(CASTER);
        o.layers.enable(carries ? LAMP_CASTER : LANTERN_CASTER);
      }
    }
    for (const c of o.children) walk(c);
  };
  walk(f.root);
  if (!carries) f.lamp?.cast?.layers.enable(LANTERN_CASTER);
}
