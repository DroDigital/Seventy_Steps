/**
 * The pool of light the investigator's lantern lays on the world (2026-12-28; docs/LANTERN.md "The light"). Its light on ground, walls and people turns as it goes, from the
 * flame's own gold to an ember's red at the rim of the pool. And where the flame outshines the moon and the sky, their cold light gives way to it, as bright as it was: the
 * moon and the mist lay so much blue on the same ground that the sum was grey from two metres on, and nothing of the lantern's warmth was left of it but on wood and brick.
 * It gives way by the lantern's light that arrives, so in the shadows in the pool the night stays as cold as it was. (And what stands in the pool is shown in its own
 * colours, not in the realm's few: shaders/post.ts.) After LANTERN_GLSL (shaders/common.ts); a creature takes neither (its own colours are kept: shaders/sprite.ts).
 */
import { LANTERN_POOL } from '../../data/lanternLook';

export const LANTERN_POOL_GLSL = /* glsl */ `
uniform vec3 uLanternFar; // what the lantern's light is multiplied by at the rim of its pool (render/lantern.ts)
vec3 lanternHue(float away) {
  return uLanternColor * mix(vec3(1.0), uLanternFar, smoothstep(${LANTERN_POOL.turns[0].toFixed(3)}, ${LANTERN_POOL.turns[1].toFixed(3)}, away));
}
`;

/** In a pixel's light: `lit` all of it, `lamp` what of it is the lantern's and the lamps', `flame` the lantern's alone; `vGlow` an anomaly's, which keeps its colour. */
export const LANTERN_OVER = /* glsl */ `
  if (falloff > 0.0 && character < 0.5 && uEmissive < 0.5) {
    vec3 night = max(lit - lamp - vGlow, 0.0);
    float own = dot(flame, vec3(0.2126, 0.7152, 0.0722)), cold = dot(night, vec3(0.2126, 0.7152, 0.0722));
    float over = ${LANTERN_POOL.over.toFixed(3)} / max(own + cold, 1e-4);
    vec3 gain = flame * cold * over;
    lit += gain - night * own * over;
    lamp += gain; // (it is lamplight, and written proof against the realm's grade as that is)
  }
`;
