/**
 * The investigator's eyes as a film's lens comes close to them (2027-01-02, asked for: "the investigators eyes look crude and weird"; `PLAYER_EYES` in shaders/world.ts, in a film). His model has a brow and
 * a hollow under it, and no eye in that: in the world one is painted there (figureSkin.ts), a pixel or two across. From a hand's breadth what is painted on a flat face folds into a wedge as he turns away.
 * So near by the line of sight goes on into the face, to a form that is told of here and nowhere modelled: a ball with its clear dome, the iris a little way behind that, and two lids with an edge lying
 * over it, which shut. Each lamp's light comes to it past his lids, or not. His model and his page are as they were. Pure GLSL.
 *
 * Lengths are millimetres: `q` is a place on the face by the eye of its side, toward the temple and up, and how far it stands before `EYE.flat`.
 */

import { LAMP_SLOTS } from './common';

const EYE = {
  flat: 167, // his face at an eye, before the middle of his head
  lower: 1.3, // an eye lies that much under where the world paints it, or the upper lid would lie on the underside of the brow
  ball: 12, // the radius of it...
  out: 1.5, // ...and how far its front stands before the face there
  dome: [7.8, 5.3], // the clear part's radius, and how far before the ball's middle its own lies
  iris: [5.9, 10.2], // the radius of the iris, and how far before the ball's middle that lies
  lid: 1.7, // how thick a lid is
  about: [20, 13], // how far about it the face is made by this
  steps: 18,
} as const;
const f = (x: number): string => x.toFixed(3);

/** After `vBind`, `vFormX`, `uEyes`, `uGaze`, `uBlink` and the lamps are told of. */
export const FILM_EYES_HEAD = /* glsl */ `
#if defined(PLAYER_EYES) && defined(FILM) && defined(FIGURE_FORM)
#define EYE_MADE
vec3 eyeAt, eyeLean; // the place on his model that is drawn here (q), and how the model leans there (by q.x and q.y)
vec3 eyeLooks; // which way the eye looks
float eyeNear = 0.0; // how much of what is seen here is made by this
float eyeSoft; // how broad a pixel is there...
float eyeFine; // ...and across the line of sight
mat3 eyeTurn; // from q's directions to the world's

float eyeMost(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return max(a, b) + h * h * k * 0.25;
}

// How high the edges of his two lids are; a little lower at the nose, and the upper one highest before the middle. Shut, the upper one is down on the lower.
vec3 eyeLids(float x) {
  float k = (x + 1.3) / 14.4, arch = max(1.0 - k * k, 0.0);
  float line = 0.075 * x - 0.5, up = eyeLooks.y * ${f(EYE.ball)};
  float out_ = smoothstep(0.0, 1.0, k); // (round at the nose, and at the temple a point)
  float low = line - (4.5 - 0.22 * up) * pow(arch, mix(0.8, 1.15, out_)) * (1.0 + 0.2 * k);
  float high = line + (4.5 + 0.4 * up) * pow(arch, mix(0.7, 1.0, out_)) * (1.0 - 0.12 * k);
  return vec3(mix(high, low + 0.1, uBlink), low - 0.15 * uBlink, arch);
}

// How far the ball stands out, the dome before its iris on it.
float eyeBall(vec2 q) {
  float ball = sqrt(max(${f(EYE.ball ** 2)} - dot(q, q), 30.0));
  vec2 by = q - eyeLooks.xy * ${f(EYE.dome[1])};
  float dome = eyeLooks.z * ${f(EYE.dome[1])} + sqrt(max(${f(EYE.dome[0] ** 2)} - dot(by, by), 0.0));
  return eyeMost(ball, dome, 0.5) - ${f(EYE.ball - EYE.out)};
}

// How far whatever one sees of him there stands out: his face as it is modelled, his lids over the ball, and the ball between them (\`open\`: how much of it is that).
float eyeForm(vec2 q, out float open) {
  float face = eyeAt.z + dot(eyeLean.xy, q - eyeAt.xy);
  vec3 lids = eyeLids(q.x);
  float soft = 0.3 + 0.4 * eyeSoft;
  open = smoothstep(-soft, soft, min(lids.x - q.y, q.y - lids.y) - soft * (1.0 - smoothstep(0.0, 0.3, lids.z)));
  float ball = eyeBall(q);
  float skin = eyeMost(ball + ${f(EYE.lid)}, face, 3.4);
  float under = q.y - lids.y, over = q.y - lids.x;
  skin += lids.z * (0.5 * exp(-pow((under + 3.4) / 1.9, 2.0)) - 0.55 * exp(-pow((under + 7.0) / 1.7, 2.0)) - 0.7 * exp(-pow((over - mix(2.5, 6.2, uBlink)) / 0.75, 2.0))); // (what is slack under it, and the fold over it)
  float made = mix(skin, eyeMost(ball, face - ${f(EYE.lid)} * mix(0.2, 1.0, smoothstep(0.0, 0.4, lids.z)), 1.2), open); // (and no pit at its corners)
  vec2 by = (q - vec2(-0.5, -1.2)) / vec2(${f(EYE.about[0])}, ${f(EYE.about[1])});
  return mix(face, made, 1.0 - smoothstep(0.5, 1.0, dot(by, by)));
}

// How much of a light toward \`way\` comes to a place on it past the rest.
float eyeLets(vec3 q, vec3 way) {
  float lets = 1.0, far = 0.45, open;
  float grazes = max(0.18 - way.z + dot(eyeLean.xy, way.xy), 0.0); // (a light that goes along the face is shut off by what stands up from that, and not by the face)
  for (int i = 0; i < 7; i++) {
    vec3 p = q + way * far;
    lets = min(lets, 0.6 + 2.2 * ((p.z - eyeForm(p.xy, open)) / far + grazes));
    far *= 1.55;
  }
  return smoothstep(0.0, 1.0, lets);
}
#endif
`;

/** Where the line of sight meets it, and which way it looks there: once \`fn\`, the face's own way, is known, and before any light falls on it. */
export const FILM_EYES_FORM = /* glsl */ `
#ifdef EYE_MADE
  vec3 eyeMet = vec3(0.0), eyeWay = fn;
  float eyeOpen = 0.0;
  {
    vec3 acrossB = dFdx(vBind), upB = dFdy(vBind);
    eyeSoft = max(length(acrossB), length(upB)) * 1000.0;
    eyeFine = min(length(acrossB), length(upB)) * 1000.0;
    eyeNear = (1.0 - smoothstep(5.0, 11.0, eyeSoft)) * step(0.12, vBind.z) * step(vBind.z, 0.2);
    float side = vBind.x < 0.5 * (uEyes.x + uEyes.z) ? -1.0 : 1.0;
    vec2 eye = side < 0.0 ? uEyes.xy : uEyes.zw;
    eyeAt = vec3((vBind.x - eye.x) * 1000.0 * side, (vBind.y - eye.y) * 1000.0 + ${f(EYE.lower)}, vBind.z * 1000.0 - ${f(EYE.flat)});
    vec2 by = (eyeAt.xy - vec2(-0.5, -1.2)) / vec2(${f(EYE.about[0])}, ${f(EYE.about[1])});
    eyeNear *= 1.0 - smoothstep(0.75, 1.0, dot(by, by));
    if (eyeNear > 0.0) {
      vec3 flat_ = cross(acrossB, upB);
      eyeLean = vec3(clamp(-flat_.xy / (abs(flat_.z) < 1e-12 ? 1e-12 : flat_.z), -1.6, 1.6) * vec2(side, 1.0), 0.0);
      vec3 x = normalize(vFormX), y = normalize(vFormY), z = cross(x, y);
      if (dot(z, n) < 0.0) z = -z; // (in a looking glass)
      eyeTurn = mat3(x * side, y, z);
      eyeLooks = vec3(uGaze * vec2(side, 1.0) * ${f(1000 / EYE.ball)}, 0.0);
      eyeLooks.z = sqrt(max(1.0 - dot(eyeLooks.xy, eyeLooks.xy), 0.05));
      vec3 sight = normalize(vWorld - cameraPosition) * eyeTurn;
      float into = max(-sight.z, 0.22);
      float from = -min(5.5 / into, 13.0), step_ = (min(5.5 / into, 13.0) + min(6.0 / into, 13.0)) / ${f(EYE.steps)};
      float far = from, open;
      for (int i = 0; i < ${EYE.steps}; i++) {
        vec3 p = eyeAt + sight * far;
        if (p.z < eyeForm(p.xy, open)) break;
        far += step_;
      }
      float a = max(far - step_, from), b = far;
      for (int i = 0; i < 5; i++) {
        float c = 0.5 * (a + b);
        vec3 p = eyeAt + sight * c;
        if (p.z < eyeForm(p.xy, open)) b = c;
        else a = c;
      }
      eyeMet = eyeAt + sight * b;
      float here = eyeForm(eyeMet.xy, eyeOpen), e = 0.12 + 0.35 * eyeSoft;
      eyeMet.z = here;
      vec2 skinAt = eyeMet.xy;
      if (eyeOpen > 0.0) { // how narrowly it has gone past a lid on its way to the ball: by less than a pixel is that lid's edge
        float in_ = b, out_ = from;
        for (int i = 0; i < 6; i++) {
          float c = 0.5 * (in_ + out_);
          vec2 q = (eyeAt + sight * c).xy;
          vec3 lids = eyeLids(q.x);
          if (min(lids.x - q.y, q.y - lids.y) > -0.45) in_ = c;
          else out_ = c;
        }
        vec3 p = eyeAt + sight * out_;
        float clear = out_ > from ? smoothstep(0.0, 1.0, (p.z - eyeForm(p.xy, open)) / (eyeFine + 0.02)) : 1.0;
        eyeOpen *= clear;
        if (clear < 1.0) skinAt = p.xy;
      }
      vec2 leans = vec2(eyeForm(skinAt + vec2(e, 0.0), open) - eyeForm(skinAt - vec2(e, 0.0), open), eyeForm(skinAt + vec2(0.0, e), open) - eyeForm(skinAt - vec2(0.0, e), open)) / (2.0 * e);
      vec3 made = eyeTurn * normalize(vec3(-leans, 1.0)), was = eyeTurn * normalize(vec3(-eyeLean.xy, 1.0));
      vec2 rounds = vec2(eyeBall(eyeMet.xy + vec2(0.1, 0.0)) - eyeBall(eyeMet.xy - vec2(0.1, 0.0)), eyeBall(eyeMet.xy + vec2(0.0, 0.1)) - eyeBall(eyeMet.xy - vec2(0.0, 0.1))) / 0.2;
      eyeWay = normalize(mix(normalize(fn + made - was), eyeTurn * normalize(vec3(-rounds, 1.0)), eyeOpen));
      fn = normalize(mix(fn, eyeWay, eyeNear));
    }
  }
#endif
`;

/** What is there, once the colour of his skin is known (\`tex\`) and what stands between him and each light (\`lampShade\`, \`moonVis\`). */
export const FILM_EYES_FRAG = /* glsl */ `
  float wetEye = 0.0; // how much of what is seen here is the wet of an open eye...
  vec3 wetFace = fn; // ...and which way that looks
#ifdef EYE_MADE
  if (eyeNear > 0.0) {
    vec3 lids = eyeLids(eyeMet.x);
    float over = eyeMet.y - lids.x, under = eyeMet.y - lids.y;
    // each light past his lids
    vec3 start = eyeMet + normalize(eyeWay * eyeTurn) * 0.25, mean = vec3(0.0);
    for (int i = 0; i < ${LAMP_SLOTS}; i++) {
      vec3 to = uLamps[i].xyz - vWorld;
      float d = length(to);
      if (uLamps[i].w <= 0.0 || d >= uLamps[i].w || lampShade[i] < 0.01) continue;
      vec3 way = (to / d) * eyeTurn;
      if (way.z < -0.35) continue;
      float lets = mix(1.0, eyeLets(start, way), eyeNear);
      lampShade[i] *= lets;
      mean += way * lets * dot(uLampColors[i], vec3(0.333)) / (1.0 + lampDecay(i) * d * d);
    }
    if (moonVis > 0.01) moonVis *= mix(1.0, eyeLets(start, uLightDir * eyeTurn), eyeNear);

    // the skin of the lids: thin, and redder at its edge; lashes along the upper one
    vec3 skin = tex;
    float edge = exp(-pow(max(over, 0.0) / 1.1, 2.0)) * step(0.0, over) + exp(-pow(min(under, 0.0) / 1.0, 2.0)) * step(under, 0.0);
    skin = mix(skin, skin * vec3(0.86, 0.66, 0.6), 0.55 * clamp(edge, 0.0, 1.0) * smoothstep(0.0, 0.3, lids.z));
    float hairs = vnoise(vec2(eyeMet.x * 2.6, 3.0)), lash = (0.35 + 0.4 * hairs) * exp(-pow((over - 0.55 - 0.3 * hairs) / (0.38 + 0.25 * eyeSoft), 2.0));
    lash = max(lash, 0.55 * uBlink * exp(-pow(under / 0.6, 2.0))) * smoothstep(0.0, 0.25, lids.z);

    // the ball: where the line of sight meets it, and then, through the dome, the iris that lies behind that
    vec3 on = vec3(eyeMet.xy, eyeMet.z + ${f(EYE.ball - EYE.out)});
    vec3 side_ = normalize(vec3(eyeLooks.z, 0.0, -eyeLooks.x)), up_ = cross(eyeLooks, side_);
    float off = length(vec2(dot(on, side_), dot(on, up_)));
    vec3 sight = normalize(vWorld - cameraPosition) * eyeTurn;
    vec3 into = refract(sight, normalize(on - eyeLooks * ${f(EYE.dome[1])}), 0.749);
    vec3 met = on + into * max(0.0, (dot(on, eyeLooks) - ${f(EYE.iris[1])}) / max(-dot(into, eyeLooks), 0.25));
    vec2 iris = vec2(dot(met, side_), dot(met, up_));
    float r = length(iris), round = atan(iris.y, iris.x);
    float thread = 0.6 * vnoise(vec2(round * 11.0 + 40.0, r * 0.45)) + 0.4 * vnoise(vec2(round * 27.0 + 90.0, r * 0.8));
    vec3 colour = mix(vec3(0.27, 0.165, 0.088), vec3(0.15, 0.1, 0.066), smoothstep(2.6, 5.0, r)) * (0.5 + thread);
    colour = mix(colour, vec3(0.03, 0.024, 0.02), smoothstep(4.5, 5.7, r)); // (its dark rim)
    colour *= 1.0 + 1.3 * smoothstep(0.5, 4.5, -dot(iris, normalize(mean + vec3(0.0, 0.0, 1e-3)).xy)); // (light that goes in on one side of an eye shines in the other)
    colour *= smoothstep(2.35, 2.95, r) + 0.012; // (and the pupil, wide as in the dark)
    float aside = abs(eyeMet.x + 1.3) / 14.4;
    vec3 white = mix(vec3(0.5, 0.44, 0.39), vec3(0.4, 0.2, 0.165), 0.8 * smoothstep(0.5, 1.0, aside));
    float veins = vnoise(eyeMet.xy * vec2(0.55, 2.1) + 7.0) * vnoise(eyeMet.xy * vec2(1.3, 3.7) + 31.0);
    white = mix(white, vec3(0.42, 0.16, 0.13), 0.4 * smoothstep(0.34, 0.6, veins) * smoothstep(0.3, 0.8, aside));
    white = mix(white, vec3(0.42, 0.22, 0.18), smoothstep(-11.0, -13.2, eyeMet.x)); // (the flesh in the corner by the nose)
    vec3 ball = mix(colour, white, smoothstep(${f(EYE.iris[0] - 0.5)} - 0.35 * eyeSoft, ${f(EYE.iris[0] + 0.45)} + 0.35 * eyeSoft, off));
    ball *= mix(0.26, 1.0, smoothstep(0.0, 1.0, -over / (0.5 + 3.2 * lids.z))) * mix(0.55, 1.0, smoothstep(0.0, 0.3 + lids.z, under)) * mix(1.0, 0.75, smoothstep(0.55, 1.0, aside)); // (it lies in a hollow)
    float rim = smoothstep(1.15, 0.45, under) * (1.0 - uBlink);
    ball = mix(ball, vec3(0.4, 0.22, 0.18), 0.55 * rim); // (the wet edge of the lower lid)
    vec3 seen = mix(skin, ball, eyeOpen) * (1.0 - 0.8 * lash);
    tex = mix(tex, seen, eyeNear);
    wetFace = eyeWay;
    wetEye = eyeOpen * eyeNear * (1.0 - 0.9 * lash) * (1.0 - smoothstep(0.55, 0.8, aside)) * smoothstep(0.2, 1.3, -over) * smoothstep(0.1, 0.9, under); // (at its edges it would hold a light as a line)
    sheen = mix(sheen, vec2(0.0, 340.0), wetEye);
  }
#endif
`;
/** ...once `nh`, by which highlights fall, is known; and the lights that stand in them, when `streak` is. */
export const FILM_EYES_WET = `
  nh = normalize(mix(nh, wetFace, wetEye));`;
export const FILM_EYES_LIGHT = `
  col += 5.0 * wetEye * streak;`;
