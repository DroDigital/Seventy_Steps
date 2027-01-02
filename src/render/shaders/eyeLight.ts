/**
 * The light of an eye in the mist (2027-01-01; docs/EYES.md). A light was drawn into the world's picture, and the mist laid over it by the depth of what
 * stood behind: eyes before the open sky were hidden as if they hung as far off as it. Here each is dimmed by the mist that lies between it and the
 * lens and by no more, looked up along the way to it in the same moving banks the picture shows, so that a bank going by puts it out and lets it
 * through again; and what the mist takes from it, it scatters: a small light in clear air, a dim wide one in a thick one. All of it is reckoned at the
 * corners of its own square (four marches a light); a pixel has only the shape to draw. Laid over the mist by the post pass (render/eyeLights.ts).
 */

import { FORMATION } from '../../data/fogBanks';
import { EYE_LIGHT } from '../../data/eyeLights';
import { FOG } from '../../data/playTuning';
import { FOG_GLSL } from './fog';

const n = (x: number): string => x.toFixed(4);
const { glare, mist, near } = EYE_LIGHT;

/** The share of a light at `to` that the mist lets through to the lens (shaders/fogShaft.ts marches the same for the scene behind). */
const MIST_TO_GLSL = /* glsl */ `
float mistTo(vec3 to) {
  if (max(uFog.x, uCrypt.x) <= 0.0) return 1.0;
  vec3 ray = to - cameraPosition;
  float len = length(ray);
  vec3 dir = ray / max(len, 1e-4);
  float reach = min(len, ${n(FOG.far)});
  float start = mix(uFogStart.x, 1.15, uFlow.w);
  float stepLen = max(0.0, reach - start) / ${n(mist.steps)};
  float depth = 0.0;
  float silver, filament, body, under;
  for (int i = 0; i < ${mist.steps} && stepLen > 0.0; i++) {
    float t = start + stepLen * (float(i) + 0.5);
    depth += fogDensity(cameraPosition + dir * t, t, stepLen, 0.0, silver, filament, body, under) * stepLen;
  }
  float tailLen = (min(len, ${n(FORMATION.tail)}) - reach) / ${n(mist.tail)};
  if (tailLen > 0.0 && (uBank.x > 0.0 || uDeck.x > 0.0)) {
    for (int i = 0; i < ${mist.tail}; i++) {
      float t = reach + tailLen * (float(i) + 0.5);
      vec3 p = cameraPosition + dir * t;
      vec2 roof = roofOver(p);
      depth += formations(p, t, vec2(0.0), 0.0, body) * formationSky(dir, t) * overLand(roof.x, p.y - roof.y) * tailLen;
    }
  }
  return exp(-depth);
}
`;

export const EYE_LIGHT_VERT = /* glsl */ `
attribute vec4 aEye; // where it is, and the lit eye's radius
attribute vec4 aLight; // its colour, and how bright it is, in whites
attribute vec3 aGlow; // the soft glow about it: its radius, metres, and how bright; and how tall the eye stands open against its width
uniform float uPixel; // how large a pixel is a metre off, metres
varying vec2 vAt; // metres from its middle, across the eye's sight
varying vec3 vSize; // the radii drawn: the eye, its glare, the aureole in the mist
varying vec4 vPower; // how bright each is: the eye, its glare, its soft glow, the aureole
varying vec3 vTint;
varying float vTall; // how tall it stands open, 1 as wide
varying float vNear; // 0..1: how far it is near enough to be seen as an eye, and not as a point of light
varying vec3 vDeep; // how far before the lens it is, the soft glow's radius, and how soft the eye's edge is: a pixel at the least, or it would wink as it crossed from one to the next
${FOG_GLSL}
${MIST_TO_GLSL}
void main() {
  vec4 mv = viewMatrix * vec4(aEye.xyz, 1.0);
  float d = length(mv.xyz);
  float through = mistTo(aEye.xyz);
  float pixel = max(-mv.z, 0.0) * uPixel;
  float size = max(aEye.w, ${n(EYE_LIGHT.least)} * pixel);
  float spent = aEye.w > 0.0 ? pow(aEye.w / size, ${n(EYE_LIGHT.spent)}) : 0.0;
  float nigh = smoothstep(${n(near[0])}, ${n(near[1])}, d / max(1.0, aEye.w * 12.0));
  float veil = 1.0 - through;
  float wide = min(${n(mist.most)} + aEye.w * 2.0, size + veil * (${n(mist.wide[0])} + ${n(mist.wide[1])} * d));
  float glare = min(size * ${n(glare.wide)}, size + ${n(glare.most)});
  float whole = aLight.w * spent * nigh;
  vSize = vec3(size, glare, wide);
  // The eye itself may be brighter than white; what is scattered about it is not.
  float shed = min(whole, ${n(EYE_LIGHT.burn)} * 1.3);
  vNear = smoothstep(${n(EYE_LIGHT.shape.from)}, ${n(EYE_LIGHT.shape.to)}, aEye.w / max(pixel, 1e-4));
  vTall = mix(1.0, aGlow.z, vNear);
  vPower = vec4(whole * through * mix(1.0, ${n(EYE_LIGHT.shape.power)}, vNear), shed * through * ${n(glare.share)}, aGlow.y * through * nigh, shed * ${n(mist.gain)} * veil * sqrt(through));
  vTint = aLight.rgb;
  float glow = max(aGlow.x, 1.2 * pixel);
  float half_ = max(max(glare, glow * step(0.001, aGlow.y)), wide);
  vDeep = vec3(-mv.z, glow, max(0.19 * size, 0.5 * pixel));
  vAt = position.xy * 2.0 * half_;
  mv.xy += vAt;
  gl_Position = projectionMatrix * mv;
  if (max(max(vPower.x, vPower.y), max(vPower.z, vPower.w)) < 0.003) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // nothing of it is left to see
}
`;

export const EYE_LIGHT_FRAG = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uProjInv;
uniform float uLaid; // 1: drawn into its own picture, against the world's depth; 0: in a mirror's, whose own depth hides it
varying vec2 vAt;
varying vec3 vSize;
varying vec4 vPower;
varying vec3 vTint;
varying float vNear;
varying float vTall;
varying vec3 vDeep;
// The share of a ball of light, this thick about its middle, that is before what stands at the pixel.
float before(float metres, float thick) {
  return clamp((metres - vDeep.x) / max(thick, 0.001) + 1.0, 0.0, 1.0);
}
void main() {
  float r = length(vAt);
  float metres = 1e6;
  if (uLaid > 0.5) {
    vec2 uv = gl_FragCoord.xy / vec2(textureSize(tDepth, 0));
    float depth = texture(tDepth, uv).x;
    vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    metres = depth >= 0.99999 ? 1e6 : -v.z / v.w;
  }
  float lidded = length(vAt / vec2(1.0, max(vTall, 0.15)));
  float eye = vPower.x * (1.0 - smoothstep(0.81 * vSize.x - vDeep.z, 0.81 * vSize.x + vDeep.z, lidded)) * before(metres, vSize.x + 0.045);
  eye *= mix(1.0, pow(max(0.0, 1.0 - lidded / vSize.x), 0.7), vNear); // (near by it burns from within: its own painted ball is seen through the light, not a disc of it)
  float glare = vPower.y * pow(max(0.0, 1.0 - r / vSize.y), 2.0) * before(metres, vSize.y + 0.045);
  float a = max(0.0, 1.0 - r / vDeep.y);
  float soft = vPower.z * (pow(a, 2.5) * 0.85 + pow(a, 6.0) * 0.35) * before(metres, vDeep.y * sqrt(max(0.0, 1.0 - r * r / (vDeep.y * vDeep.y))));
  float w = max(0.0, 1.0 - r / vSize.z);
  float mist = vPower.w * (w * w * 0.55 + pow(w, 6.0) * 0.45) * before(metres, vSize.z * sqrt(max(0.0, 1.0 - r * r / (vSize.z * vSize.z))));
  // Each comes up toward white and never past its own colour; the heart of a fierce one pales.
  float heart = 1.0 - exp(-eye);
  vec3 light = mix(vTint, vec3(1.0), mix(0.3, 0.12, vNear) * heart * heart) * heart + vTint * (1.0 - exp(-(glare + mist))) + vTint * soft;
  if (max(max(light.r, light.g), light.b) < 0.004) discard;
  gl_FragColor = vec4(light, 0.0); // (no alpha: it hides nothing of what the picture has there)
}
`;
