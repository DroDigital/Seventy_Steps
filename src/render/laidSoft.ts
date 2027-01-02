/**
 * How what a blow throws off is laid over the picture (2027-01-02, asked: "eliminate all low-quality artifacts, such as the green dithering"). The tracks of limbs, the sheets of
 * water and matter, the beams, the marks on the ground were only partly there, and what was partly there was drawn by leaving out pixels in a 4 x 4 pattern: at 640 x 360 a net of
 * dots. All of it is laid now by as much as it is there. In two turns, for a thing that stands in the air: what is there by half or more hides what is behind it, as it did
 * (`whole`), and what is there by less is laid over that (`fringe`) and hides nothing. The picture's alpha says what each pixel is (render/blend.ts), and a thing's alpha says
 * here how much of it there is: so the mark it leaves is the blending's own constant, and what leaves another mark (fire) has turns of its own. Render only.
 */

import * as THREE from 'three';

const WHOLE = 0.5; // from so much on it hides what is behind it
const LEAST = 0.02; // and under this it is nothing

/** Laid over what is behind by its alpha; by as much, the picture's mark there goes over to `mark`. */
export const laidAs = (mark: number) => ({
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, blendAlpha: mark,
} as const);

/** For a fragment shader, before its `main`: `lay(there, mark)` once it knows how much of the thing is at this pixel and what mark it leaves. Its last word's alpha is then `there`. */
export const LAID_GLSL = /* glsl */ `
void lay(float there, float mark) {
  if (there < ${LEAST.toFixed(2)} || abs(mark - LAID_MARK) > 0.01) discard;
#if LAID_TURN == 1
  if (there < ${WHOLE.toFixed(2)}) discard;
#elif LAID_TURN == 2
  if (there >= ${WHOLE.toFixed(2)}) discard;
#endif
}
`;

const turned = (p: THREE.ShaderMaterialParameters, mark: number, turn: 0 | 1 | 2): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ ...p, ...laidAs(mark), defines: { ...p.defines, LAID_MARK: mark.toFixed(3), LAID_TURN: turn }, forceSinglePass: true, ...(turn === 2 && { transparent: true, depthWrite: false }) });

/** What stands in the air: for each of the marks it leaves, its whole and its fringe, in that order (a group of the geometry for each). The mesh wants `LAID_ORDER`. */
export const standing = (p: THREE.ShaderMaterialParameters, marks: readonly number[] = [1]): THREE.ShaderMaterial[] => marks.flatMap((m) => [turned(p, m, 1), turned(p, m, 2)]);

/** What lies on the ground, and hides nothing: one turn for each of the marks it leaves. It is drawn among the solid things (render/groundLayers.ts). */
export const lying = (p: THREE.ShaderMaterialParameters, marks: readonly number[] = [1]): THREE.ShaderMaterial[] => marks.map((m) => turned({ ...p, transparent: false, depthWrite: false }, m, 0));

/** When a mesh of `standing` materials is drawn: after all that is solid, which it is laid over, and after the waters. */
export const LAID_ORDER = 3;
