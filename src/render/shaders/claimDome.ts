/**
 * How the sky shows the thing in it (docs/OUTSIDENESS.md 4): the night's shader (shaders/sky.ts) reads the square it was drawn into
 * (render/claimSky.ts) by direction, and what stays of it in later nights it draws itself (`claimBud`). Its pixels are the second thing in
 * the game that no realm's palette has colours for: they leave the grade by their mark in the picture's alpha (under a half, as the Colour's do:
 * shaders/post.ts), and so are dithered and snapped here, to its own few colours, after they have been read, which keeps its edges as sharp as
 * the picture. The curve the post pass still lays over them, its shoulder and the default brightness, is undone beforehand, so what is painted is
 * what is seen. In a water's or a mirror's picture (`uClaimPlain`) it is laid in plain: those are graded with the rest of what is before them.
 */

import { HDR } from '../../data/fxTuning';
import { BRIGHTNESS_BASE } from '../../data/tuning';
import { CLAIM_BUD_GLSL, CLAIM_COLOURS, CLAIM_GRAIN } from './claimLook';

/** The mark its pixels carry: far enough under a half that a thin glow before it does not lift it over, and not the Colour's 0.31. */
export const CLAIM_MARK = 0.12;

const f = (n: number): string => n.toFixed(4);

export const CLAIM_DOME_GLSL = /* glsl */ `
uniform sampler2D tClaim;
uniform vec3 uClaim; // how much of it there is, the tangent of its square's half reach, how far the stars have dimmed for it
uniform float uClaimPlain; // 1 in a mirrored picture
uniform mat3 uClaimTo; // from the world to its frame: right, up, toward its middle
uniform vec4 uClaimBud; // what stays of it: its radius, how much is shown, its colour, its clock
uniform mat3 uClaimBudTo;

const vec3 CLAIM_COLOURS[${CLAIM_COLOURS.length}] = vec3[${CLAIM_COLOURS.length}](${CLAIM_COLOURS.map((c) => `vec3(${c.map(f).join(', ')})`).join(', ')});

float claimBayer(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0,
                                3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}

vec3 claimSnap(vec3 c) {
  vec3 best = CLAIM_COLOURS[0];
  float least = 1e9;
  for (int i = 0; i < ${CLAIM_COLOURS.length}; i++) {
    vec3 d = c - CLAIM_COLOURS[i];
    float dist = dot(d * d, vec3(0.3, 0.5, 0.2));
    if (dist < least) {
      least = dist;
      best = CLAIM_COLOURS[i];
    }
  }
  return best;
}

// what must be written for the post pass to show c at the default brightness
vec3 claimShown(vec3 c) {
  c = pow(c, vec3(${f(BRIGHTNESS_BASE)}));
  float p = max(max(c.r, c.g), c.b);
  if (p <= ${f(HDR.knee)}) return c;
  float over = -log(max(1.0 - (p - ${f(HDR.knee)}) / ${f(1 - HDR.knee)}, 0.02)) / ${f(HDR.rate)};
  return c * (${f(HDR.knee)} + over * ${f(1 - HDR.knee)}) / p;
}

${CLAIM_BUD_GLSL}

// what there is of it toward d: its colour, and its presence
vec4 claimToward(vec3 d) {
  vec4 seen = vec4(0.0);
  if (uClaim.x > 0.001) {
    vec3 e = uClaimTo * d;
    if (e.z > 0.05) {
      vec2 p = e.xy / (e.z * uClaim.y);
      if (dot(p, p) < 1.0) {
        vec4 t = textureLod(tClaim, 0.5 + 0.5 * p, 0.0);
        if (t.a > 0.002) seen = vec4(t.rgb / t.a, t.a * uClaim.x);
      }
    }
  }
  if (uClaimBud.y > 0.001 && uClaimBud.x > 0.0) {
    vec3 e = uClaimBudTo * d;
    vec2 q = e.xy / max(e.z, 0.05) / tan(uClaimBud.x);
    if (e.z > 0.05 && dot(q, q) < 6.25) {
      vec4 b = claimBud(q, uClaimBud.x, uClaimBud.z, uClaimBud.w);
      b.a *= uClaimBud.y;
      if (b.a > seen.a) seen = b;
    }
  }
  return seen;
}

// how far a star or the moon toward d has dimmed for it
float claimHush(vec3 d) {
  return uClaim.z <= 0.0 ? 1.0 : 1.0 - uClaim.z * mix(0.35, 0.95, smoothstep(-0.1, 0.75, dot(d, vec3(uClaimTo[0].z, uClaimTo[1].z, uClaimTo[2].z))));
}

// the sky toward d with it laid in: the colour, and the pixel's mark
vec4 claimOver(vec3 d, vec3 sky) {
  vec4 c = claimToward(d);
  c.a *= smoothstep(-0.02, 0.13, d.y);
  if (c.a <= 0.0) return vec4(sky, 1.0);
  if (uClaimPlain > 0.5) return vec4(mix(sky, claimShown(clamp(c.rgb, 0.0, 0.94)), c.a), 1.0);
  vec2 cell = floor(gl_FragCoord.xy);
  if (c.a <= claimBayer(cell)) return vec4(sky, 1.0);
  return vec4(claimShown(claimSnap(c.rgb + (claimBayer(cell + vec2(2.0, 1.0)) - 0.5) * ${f(CLAIM_GRAIN)})), ${f(CLAIM_MARK)});
}
`;
