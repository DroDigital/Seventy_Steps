/**
 * The veil of a gate where it stands in the world (2026-12-24; docs/PORTALS.md). It was a flat pane of swirled colour; it is a window now, onto the land the gate opens
 * on (gateWindow.ts, which the water between two places draws too, when one has gone through).
 * Whoever goes in is seen in it, from the first of them that is past the pane (2026-12-29): that much of them is pictured before the world is drawn, as the same eye sees it (render/stepThrough.ts),
 * and is laid into the land beyond, bent by the skin as that is.
 * It is written as a thing that keeps its own colours (alpha 0.75, and proof against the realm's grade): it is another realm's light. It is opaque: the mist
 * before it lies over it, and its edge is cut, not faded.
 */

import { OWN_MARK, SPACE_GLSL } from './common';
import { WINDOW_GLSL } from './gateWindow';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

/** The lantern's flame as it is seen through the window (the world's own is hidden behind it): metres its foot is under the middle of its light, how tall it is, how far its haze goes, and how bright that is (render/lantern.ts, data/playTuning.ts `LIGHTS.lantern`). */
const WICK = { under: 0.062, tall: 0.2, halo: 0.34, haze: 0.78 } as const;

export const PORTAL_VERT = /* glsl */ `
${SPACE_GLSL}
uniform float uFogNear;
uniform float uFogFar;
varying vec2 vAt; // metres on the pane, across and up
varying vec3 vEye; // the eye, in the gate's own frame
varying float vFog;
void main() {
  vAt = position.xy;
  vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vec4 vp = viewMatrix * vec4(displace(wp.xyz), 1.0);
  gl_Position = projectionMatrix * vp;
  vFog = clamp((-vp.z - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
}
`;

export const PORTAL_FRAG = /* glsl */ `
uniform vec3 uFogColor;
varying vec2 vAt;
varying vec3 vEye;
varying float vFog;
${WINDOW_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
uniform float uThem; // 1: something of whoever walks into this gate is past it
uniform sampler2D tThem; // what of them that is, as they are seen from here, and how far off it is
uniform highp sampler2D tThemDepth;
uniform mat4 uThemTo; // the gate's own room to the picture, and back
uniform mat4 uThemFrom;

/** How many metres past the pane they are at a pixel of their picture (nobody there: below 0). */
float themPastAt(ivec2 px, vec2 size, float front) {
  float deep = texelFetch(tThemDepth, px, 0).r;
  if (deep > 0.99999) return -1.0;
  vec4 v = uThemFrom * vec4((vec2(px) + 0.5) / size * 2.0 - 1.0, deep * 2.0 - 1.0, 1.0);
  return max(-front * v.z / v.w, 0.0);
}
vec4 themAt(vec3 o, vec3 d, float front) {
  vec4 them = vec4(0.0);
  float hides = 1e3; // how far past the pane it is that hides what is behind it
  if (uThem > 0.5) {
    vec2 size = vec2(textureSize(tThem, 0));
    float past = themPastAt(ivec2(gl_FragCoord.xy), size, front); // (as if there were no skin; beside them, as far off as they stand: a thing as thin as a cane is bent as what is about it, or it falls between the two)
    vec3 to = o + d * (past < 0.0 ? max(uSoles.z, 0.0) : past) / max(d.z, 0.05);
    vec4 c = uThemTo * vec4(-front * to.x, to.y, -front * to.z, 1.0);
    ivec2 px = clamp(ivec2(floor((c.xy / c.w * 0.5 + 0.5) * size)), ivec2(2), ivec2(size) - 3);
    past = themPastAt(px, size, front);
    if (past >= 0.0) {
      them = vec4(texelFetch(tThem, px, 0).rgb, 1.0);
      hides = past;
      if (past < 0.1) { // a thread of light where they go through: along the edge of what is through, and not all over a back that is flat to it
        float by = 0.0;
        for (int i = 0; i < 4; i++) {
          ivec2 step_ = i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : ivec2(0, -1);
          if (texelFetch(tThemDepth, px + step_, 0).r > 0.99999) by = 1.0;
          else if (texelFetch(tThemDepth, px + 2 * step_, 0).r > 0.99999) by = max(by, 0.4);
        }
        closes = by * smoothstep(0.1, 0.01, past);
      }
    }
  }
  if (uWick.w > 0.0 && uWick.z > 0.0) { // their lantern's flame, and the haze of its light
    vec3 by = o + d * dot(uWick.xyz - o, d) - uWick.xyz; // from the wick to the ray, where that goes by it
    float aside = dot(by, normalize(vec3(d.z, 0.0, -d.x))), up = by.y, r = length(by) / ${WICK.halo.toFixed(3)};
    vec3 warm = uLanternColor / max(max(uLanternColor.r, uLanternColor.g), max(uLanternColor.b, 0.01));
    float before = clamp((hides - uWick.z) / ${WICK.halo.toFixed(3)} + 1.0, 0.0, 1.0);
    if (r < 1.0) burns += warm * (pow(1.0 - r, 2.5) * 0.85 + pow(1.0 - r, 6.0) * 0.35) * before * uWick.w * ${WICK.haze.toFixed(3)};
    float k = (up + ${WICK.under.toFixed(3)}) / ${WICK.tall.toFixed(3)}; // 0 at the wick, 1 at the flame's point
    aside += sin(uTime * 9.0 + k * 4.0) * 0.012 * k * k + sin(uTime * 23.0 + k * 7.0) * 0.005 * k;
    float wide = 0.034 * sqrt(clamp(k * 5.0, 0.0, 1.0)) * (1.0 - clamp(k, 0.0, 1.0));
    burns += mix(warm, vec3(1.0), 0.25) * smoothstep(wide + 0.010, wide * 0.4, abs(aside)) * step(0.0, k) * step(k, 1.0) * step(uWick.z, hides) * uWick.w * 1.9;
  }
  return them;
}

void main() {
  float d = inside(vAt), lick = lickAt(vAt);
  if (d + lick < 0.015) discard;
  vec3 look = normalize(vec3(vAt, 0.0) - vEye);
  vec3 col = windowAt(vAt, look, look.z < 0.0 ? 1.0 : -1.0, d, lick, 1.0, 1.0, 0.0);
  col = mix(col, uFogColor, vFog * 0.45);
  theirs.rgb *= 1.0 - vFog * 0.45;
  gl_FragColor = vec4(keepWhole(theirs.rgb, col, 1.0), mix(${(0.75 - OWN_MARK).toFixed(2)}, 0.75, theirs.a)); // (0.75: it keeps its colour through the realm's grade, as a body does; and whoever is seen in it is one)
}
`;
