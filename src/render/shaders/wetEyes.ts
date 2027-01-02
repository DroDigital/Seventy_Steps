/**
 * The investigator's eyes in a film's light (2027-01-02, asked for: "the investigators eyes look crude and weird", and then: "especially bad from the side and afar … find out why and fix"; `EYES_MADE` in
 * shaders/world.ts). What stands there is made in render/film/eyes.ts: a ball between two lids, by the numbers of render/film/eyeForm.ts. Here the ball is painted and lit by the same ones: the iris a little
 * way behind its clear dome, the white with its veins, the flesh in the corner, and each lamp's light that comes to it past his lids, or not. Pure GLSL.
 *
 * Lengths are millimetres: `q` is a place by the middle of the eye of its side, toward the temple and up, and how far it stands before `EYE.flat`.
 */

import { EYE, EYES_AT, FLESH, OVER, UNDER } from '../film/eyeForm';
import { LAMP_SLOTS } from './common';

const f = (x: number): string => x.toFixed(4);
const [NOSE, TEMPLE] = [EYE.nose, EYE.temple];

/** In the vertex stage: what of his eyes a corner is (0 his skin, 1 the ball, 2 a lash, 3 the edge of a lid), and how much of his face there was made for them. */
export const FILM_EYES_VERT = /* glsl */ `
#ifdef EYES_MADE
attribute vec2 aEye;
varying vec2 vEye;
#endif
`;
export const FILM_EYES_PLACE = /* glsl */ `
#ifdef EYES_MADE
  vEye = aEye;
#endif
`;

/** After `vBind`, `vFormX`, `uBlink` and the lamps are told of. */
export const FILM_EYES_HEAD = /* glsl */ `
#ifdef EYES_MADE
varying vec2 vEye;
uniform vec4 uLooks; // which way his right eye looks, and his left: the sines of how far toward the temple, and how far up
vec3 eyeLooks; // ...the one that is drawn here
vec3 eyeAt; // the place on his face that is drawn here (q)
float eyeSoft; // how broad a pixel is there
mat3 eyeTurn; // from q's directions to the world's

float eyeMost(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}

// How high the edge of his upper lid is, and that of the lower.
vec2 eyeEdges(float x) {
  float s = clamp((x - ${f(NOSE[0])}) / ${f(TEMPLE[0] - NOSE[0])}, 0.0, 1.0);
  float line = mix(${f(NOSE[1])}, ${f(TEMPLE[1])}, s), up = eyeLooks.y * ${f(EYE.ball)};
  float open = line + (${f(EYE.rise)} + ${f(EYE.goes[0])} * up) * ${f(OVER[0])} * pow(s, ${f(OVER[1])}) * pow(1.0 - s, ${f(OVER[2])});
  float low = line - (${f(EYE.sink)} - ${f(EYE.goes[1])} * up - 0.9 * uBlink) * ${f(UNDER[0])} * pow(s, ${f(UNDER[1])}) * pow(1.0 - s, ${f(UNDER[2])});
  return vec2(mix(open, low + 0.05, uBlink), low);
}

// How far the ball stands out.
float eyeBall(vec2 q) {
  vec2 by = vec2(q.x / (q.x < 0.0 ? ${f(EYE.wide[0])} : ${f(EYE.wide[1])}), q.y / ${f(EYE.ball)});
  float white = ${f(EYE.ball)} * sqrt(max(1.0 - dot(by, by), 0.02));
  vec2 off = q - eyeLooks.xy * ${f(EYE.dome[1])};
  float dome = eyeLooks.z * ${f(EYE.dome[1])} + sqrt(max(${f(EYE.dome[0] ** 2)} - dot(off, off), 0.0));
  vec2 flesh = (q - vec2(${f(NOSE[0] + FLESH.at[0])}, ${f(NOSE[1] + FLESH.at[1])})) / vec2(${f(FLESH.wide[0])}, ${f(FLESH.wide[1])});
  return eyeMost(white, dome, 0.5) + ${f(EYE.out - EYE.ball)} + ${f(FLESH.high)} * exp(-dot(flesh, flesh));
}

// How much of a light toward \`way\` comes to the ball at q past his lids.
float eyeLets(vec3 q, vec3 way) {
  float lets = 1.0, far = 0.45;
  for (int i = 0; i < 6; i++) {
    vec3 p = q + way * far;
    vec2 edges = eyeEdges(p.x);
    float open = min(edges.x - p.y, p.y - edges.y); // (between them...
    float over = p.z - eyeBall(p.xy) - ${f(EYE.lid)}; // ...or over them)
    lets = min(lets, 0.5 + max(open, over) / (0.35 + 0.35 * far));
    far *= 1.6;
  }
  return smoothstep(0.0, 1.0, lets);
}
#endif
`;

/** Which way it looks there: once \`fn\`, the face's own way by the page of his forms, is known, and before any light falls on it. */
export const FILM_EYES_FORM = /* glsl */ `
#ifdef EYES_MADE
  bool eyeWhite = vEye.x > 0.5 && vEye.x < 1.5;
  vec2 eyeLids = vec2(0.0);
  if (vEye.y > 0.0) {
    fn = normalize(mix(fn, n, vEye.y)); // (what was made there has no place on that page)
    float side = vBind.x < ${f((EYES_AT[0][0] + EYES_AT[1][0]) / 2000)} ? -1.0 : 1.0;
    vec3 at = vBind * 1000.0;
    eyeSoft = max(length(dFdx(at)), length(dFdy(at)));
    eyeAt = side < 0.0 ? vec3(${f(EYES_AT[0][0])} - at.x, at.y - ${f(EYES_AT[0][1])}, 0.0) : vec3(at.x - ${f(EYES_AT[1][0])}, at.y - ${f(EYES_AT[1][1])}, 0.0);
    eyeAt.z = at.z - ${f(EYE.flat)};
    eyeLooks = vec3(side < 0.0 ? uLooks.xy : uLooks.zw, 0.0);
    eyeLooks.z = sqrt(max(1.0 - dot(eyeLooks.xy, eyeLooks.xy), 0.05));
    eyeLids = eyeEdges(eyeAt.x);
    if (eyeWhite) {
      vec3 x = normalize(vFormX), y = normalize(vFormY), z = cross(x, y);
      if (dot(z, n) < 0.0) z = -z; // (in a looking glass)
      eyeTurn = mat3(x * side, y, z);
      eyeAt.z = eyeBall(eyeAt.xy);
      vec2 leans = vec2(eyeBall(eyeAt.xy + vec2(0.1, 0.0)) - eyeBall(eyeAt.xy - vec2(0.1, 0.0)), eyeBall(eyeAt.xy + vec2(0.0, 0.1)) - eyeBall(eyeAt.xy - vec2(0.0, 0.1))) / 0.2;
      fn = eyeTurn * normalize(vec3(-leans, 1.0));
    }
  }
#endif
`;

/** What is there, once the colour of his skin is known (\`tex\`) and what stands between him and each light (\`lampShade\`, \`moonVis\`). */
export const FILM_EYES_FRAG = /* glsl */ `
  float wetEye = 0.0; // how much of what is seen here is the wet of an open eye
  if (vEye.x > 1.5 && vEye.x < 2.5) { // a lash
    tex = vec3(0.034, 0.025, 0.02);
    sheen = vec2(0.0, 30.0);
  } else if (vEye.y > 0.0 && !eyeWhite) { // at the roots of his lashes a lid is dark, the more so the less of each is made out
    float root = (eyeAt.y - eyeLids.x - 0.25) / (0.35 + 0.3 * eyeSoft);
    tex *= 1.0 - 0.6 * exp(-root * root) * step(0.5, vEye.y) * smoothstep(${f(NOSE[0])}, ${f(NOSE[0] + 6)}, eyeAt.x) * smoothstep(${f(TEMPLE[0] + 1)}, ${f(TEMPLE[0] - 1)}, eyeAt.x);
  } else if (eyeWhite) {
    float over = eyeAt.y - eyeLids.x, under = eyeAt.y - eyeLids.y;
    // each light past his lids
    vec3 start = eyeAt + (fn * eyeTurn) * 0.1, mean = vec3(0.0);
    for (int i = 0; i < ${LAMP_SLOTS}; i++) {
      vec3 to = uLamps[i].xyz - vWorld;
      float d = length(to);
      if (uLamps[i].w <= 0.0 || d >= uLamps[i].w || lampShade[i] < 0.01) continue;
      vec3 way = (to / d) * eyeTurn;
      if (way.z < -0.35) continue;
      float lets = eyeLets(start, way);
      lampShade[i] *= lets;
      mean += way * lets * dot(uLampColors[i], vec3(0.333)) / (1.0 + lampDecay(i) * d * d);
    }
    if (moonVis > 0.01) moonVis *= eyeLets(start, uLightDir * eyeTurn);

    // through the dome to the iris, which lies behind it
    vec3 on = vec3(eyeAt.xy, eyeAt.z + ${f(EYE.ball - EYE.out)});
    vec3 side_ = normalize(vec3(eyeLooks.z, 0.0, -eyeLooks.x)), up_ = cross(eyeLooks, side_);
    float off = length(vec2(dot(on, side_), dot(on, up_)));
    vec3 sight = normalize(vWorld - cameraPosition) * eyeTurn;
    vec3 into = refract(sight, normalize(on - eyeLooks * ${f(EYE.dome[1])}), 0.749);
    vec3 met = on + into * max(0.0, (dot(on, eyeLooks) - ${f(EYE.iris[1])}) / max(-dot(into, eyeLooks), 0.25));
    vec2 iris = vec2(dot(met, side_), dot(met, up_));
    float r = length(iris), round = atan(iris.y, iris.x);
    float thread = mix(0.6 * vnoise(vec2(round * 11.0 + 40.0, r * 0.45)) + 0.4 * vnoise(vec2(round * 27.0 + 90.0, r * 0.8)), 0.5, smoothstep(0.4, 1.4, eyeSoft));
    vec3 colour = mix(vec3(0.23, 0.142, 0.077), vec3(0.125, 0.085, 0.057), smoothstep(2.6, 5.0, r)) * (0.5 + thread);
    colour = mix(colour, vec3(0.03, 0.024, 0.02), smoothstep(4.6, 5.9, r)); // (its dark rim)
    colour *= 1.0 + 1.1 * smoothstep(0.5, 4.5, -dot(iris, normalize(mean + vec3(0.0, 0.0, 1e-3)).xy)); // (light that goes in on one side of an eye shines in the other)
    colour *= smoothstep(2.4 - 0.3 * eyeSoft, 3.0 + 0.3 * eyeSoft, r) + 0.012; // (and the pupil, wide as in the dark)

    // the white, which is none: veined, redder and duller toward its corners
    float aside = eyeAt.x < 0.0 ? eyeAt.x / ${f(NOSE[0])} : eyeAt.x / ${f(TEMPLE[0])};
    vec3 white = mix(vec3(0.43, 0.378, 0.332), vec3(0.34, 0.185, 0.15), 0.75 * smoothstep(0.5, 1.0, aside));
    float veins = vnoise(eyeAt.xy * vec2(0.55, 2.1) + 7.0) * vnoise(eyeAt.xy * vec2(1.3, 3.7) + 31.0);
    white = mix(white, vec3(0.36, 0.14, 0.11), 0.45 * smoothstep(0.34, 0.6, veins) * smoothstep(0.25, 0.8, aside));
    vec2 flesh = (eyeAt.xy - vec2(${f(NOSE[0] + FLESH.at[0])}, ${f(NOSE[1] + FLESH.at[1])})) / vec2(${f(FLESH.wide[0] * 1.15)}, ${f(FLESH.wide[1] * 1.3)});
    white = mix(white, vec3(0.38, 0.19, 0.155), smoothstep(0.1, 0.6, exp(-dot(flesh, flesh)))); // (the flesh in the corner by the nose)
    tex = mix(colour, white, smoothstep(${f(EYE.iris[0] - 0.55)} - 0.35 * eyeSoft, ${f(EYE.iris[0] + 0.5)} + 0.35 * eyeSoft, off));

    // it lies in a hollow, under a lid with its lashes
    float gap = max(eyeLids.x - eyeLids.y, 0.01);
    tex *= mix(0.2, 1.0, smoothstep(-0.2, 1.0, -over / min(3.6, 0.75 * gap))) * mix(0.5, 1.0, smoothstep(-0.2, 1.1, under)) * mix(1.0, 0.62, smoothstep(0.55, 1.0, aside));
    tex = mix(tex, vec3(0.3, 0.165, 0.135), 0.5 * smoothstep(0.7, 0.1, under)); // (and is wet where it lies on the other)
    wetEye = (1.0 - smoothstep(0.55, 0.8, aside)) * smoothstep(0.1, 1.2, -over) * smoothstep(0.1, 0.9, under); // (at its edges it would hold a light as a line)
    sheen = vec2(0.0, 340.0);
  }
`;
/** ...and the lights that stand in them, once \`streak\` is known. */
export const FILM_EYES_LIGHT = `
  col += 5.0 * wetEye * streak;`;
