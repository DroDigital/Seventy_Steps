/**
 * The oil as it falls from a flask into the investigator's lantern (2026-12-28; docs/LANTERN.md; render/lanternPour.ts): a thread of it, leaving the lip as the neck is tipped, thinner the faster it falls,
 * its foot in the mouth of the tank; it wavers, it breaks off, and its last drops go after it. It is a rod of clear oil beside a flame: light goes through it and is brought together to a line down its
 * middle. From afar it is kept most of a pixel wide, or it would come and go in dots.
 */
import { LANTERN_POUR as P } from '../../data/lanternLook';
import { SPACE_GLSL } from './common';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

const f = (n: number): string => n.toFixed(4);

export const LANTERN_POUR_VERT = /* glsl */ `
${SPACE_GLSL}
uniform vec3 uLip; // where it leaves the flask, and where it lands
uniform vec3 uLands;
uniform vec4 uRuns; // its foot and its head along the way (0 the lip, 1 the tank), how much of its fall it has at the lip, and the seconds it has run
uniform vec3 uDrops; // where its last drops are along the way (under 0: not yet)
varying float vAcross;
varying float vThere;
varying vec3 vWorld;
vec3 falls(float t) {
  vec3 p = mix(uLip, uLands, t);
  p.y = mix(uLip.y, uLands.y, t * mix(t, 1.0, uRuns.z));
  p.xz += ${f(P.wavers)} * t * vec2(sin(t * 7.0 - uRuns.w * 23.0), cos(t * 5.0 - uRuns.w * 17.0));
  return p;
}
void main() {
  float t = position.x;
  float far = distance(uLip, uLands);
  float r = mix(${f(P.thick[0])}, ${f(P.thick[1])}, sqrt(t)) * (1.0 + 0.22 * sin(t * 31.0 - uRuns.w * 40.0)) * 0.5;
  r *= smoothstep(uRuns.y - 0.02, uRuns.y + 0.03, t) * (1.0 - smoothstep(uRuns.x - 0.03, uRuns.x + 0.005, t));
  for (int k = 0; k < 3; k++) {
    float off = (t - uDrops[k]) * far / ${f(P.drop)};
    if (uDrops[k] >= 0.0 && uDrops[k] <= 1.0) r = max(r, ${f(P.drop * 0.62)} * sqrt(max(0.0, 1.0 - off * off)));
  }
  vec3 p = falls(t), way = normalize(falls(min(t + 0.02, 1.0)) - falls(max(t - 0.02, 0.0)));
  float pixel = -2.0 * (viewMatrix * vec4(p, 1.0)).z / (projectionMatrix[1][1] * uRes.y);
  vThere = step(1e-5, r);
  r = max(r, ${f(P.least / 2)} * pixel) * vThere;
  vAcross = position.y;
  p += normalize(cross(way, cameraPosition - p)) * position.y * r;
  vWorld = p;
  gl_Position = snap(projectionMatrix * viewMatrix * vec4(p, 1.0));
}
`;

export const LANTERN_POUR_FRAG = /* glsl */ `
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
uniform vec3 uAmbient;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uFire; // the lantern's flame: its light, and where it is
uniform vec3 uFlameAt;
uniform vec3 uOilColour;
uniform float uMark;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
varying float vAcross;
varying float vThere;
varying vec3 vWorld;
void main() {
  if (vThere < 0.5 || dot(vWorld, uGone.xyz) > uGone.w) discard;
  vec3 to = uFlameAt - vWorld;
  float near = 0.0036 / (dot(to, to) + 0.0013); // (the flame is a hand's breadth away at the most)
  float edge = vAcross * vAcross;
  vec3 clear = mix(uOilColour, vec3(1.0), 0.18); // (so thin a thread of it takes little of the light)
  vec3 warm = clear * uFire * near * (1.5 - 0.7 * edge) + uFire * near * 0.8 * (1.0 - smoothstep(0.0, 0.5, abs(vAcross - 0.15)));
  vec3 cold = uOilColour * (uAmbient * 1.3 + uLightColor * uMoonRound * 0.3) * (1.0 - 0.4 * edge);
  gl_FragColor = vec4(keepWhole(cold, warm, 1.0), uMark);
}
`;
