/** A curved shell keeps the path finite at the horizon. Distances are in km, with a
 * compressed planet radius to suit the game's nearby horizon. The camera moves through
 * the weather horizontally, while the land's small changes of elevation are ignored. */
import { CLOUD_WIND } from '../../data/moonlight';
import { MIST_NOISE_GLSL } from '../mistNoise';

/** The clouds themselves: how thick they are at a point of the shell, seen from a place on the land. (render/skyMap.ts asks it for the shadows they throw there.) */
export const BILLOWS_GLSL = /* glsl */ `
${MIST_NOISE_GLSL}
const float planet = 64.0;
const float baseHeight = 0.85;
const float topHeight = 1.47;
float altitudeAt(vec3 p) {
  return length(p + vec3(0.0, planet, 0.0)) - planet;
}
// \`from\`: where on the land one stands (metres), \`p\` the point as seen from there (km). (render/moonOut.ts does this sum too, for the moon alone: change both.)
float billowsFrom(vec3 p, float cover, vec2 from) {
  float h = (altitudeAt(p) - baseHeight) / (topHeight - baseHeight);
  if (h <= 0.0 || h >= 1.0) return 0.0;
  vec3 q = p * vec3(1.35, 1.8, 1.35);
  q.xz += from * 0.00135 + uTime * vec2(${CLOUD_WIND[0].toFixed(4)}, ${CLOUD_WIND[1].toFixed(4)});
  float shape = smoothstep(0.0, 0.19, h) * (1.0 - smoothstep(0.52, 1.0, h));
  float field = 0.56 * fogNoise(q) + 0.28 * fogNoise(q * 2.4 + 8.3)
              + 0.16 * fogNoise(q * 5.7 - 3.2 + vec3(0.0, uTime * 0.011, 0.0));
  return shape * smoothstep(0.56, 0.82, field + 0.45 * (cover - 0.38) - (1.0 - shape) * 0.12);
}

float airDistance(float dy, float altitude) {
  float b = planet * dy;
  return sqrt(b * b + altitude * (2.0 * planet + altitude)) - b;
}

// The share of what is beyond them that comes through the clouds along d, seen from a place on the land: the alpha of cloudsAlong, without its light.
float cloudsBefore(vec3 d, float cover, float over, vec2 from) {
  float start = airDistance(d.y, baseHeight);
  float ds = (airDistance(d.y, topHeight) - start) / 14.0;
  float thick = 0.0;
  for (int i = 0; i < 14; ++i) thick += billowsFrom(d * (start + ds * (float(i) + 0.5)), cover, from);
  return 1.0 - (1.0 - exp(-ds * thick * (4.4 + 5.0 * over))) * smoothstep(0.0, 0.42, cover) * smoothstep(0.0, 0.16, d.y);
}
`;

export const CLOUDS_GLSL = /* glsl */ `
${BILLOWS_GLSL}
// Light scattered into the sky below the cloud deck. Leave the far silhouettes'
// horizon colour intact where the two meet.
vec3 airAlong(vec3 d, vec3 sky, float toCloud, float phase) {
  if (d.y <= 0.0 || uHaze <= 0.0) return sky;
  float ds = toCloud / 6.0;
  float through = 1.0;
  vec3 scatter = vec3(0.0);
  for (int i = 0; i < 6; i++) {
    float h = altitudeAt(d * ((float(i) + 0.5) * ds));
    float haze = exp(-h * 4.5);
    float keep = exp(-ds * uHaze * (0.055 + 0.24 * haze));
    vec3 source = mix(uZenith, uHorizon, haze) + 0.12 * uMoonColor * phase * step(0.001, uMoon);
    scatter += through * (1.0 - keep) * source;
    through *= keep;
  }
  return mix(sky, sky * through + scatter, smoothstep(0.0, 0.14, d.y));
}

float billows(vec3 p, float cover) {
  return billowsFrom(p, cover, cameraPosition.xz);
}

// RGB is premultiplied in-scattering, alpha the integrated opacity. March a second,
// short path toward the moon for the lit rims and shadowed undersides.
vec4 cloudsAlong(vec3 d, vec3 m, float start, float over, float bank, float phase, vec3 hours) {
  float cover = mix(uClouds, 1.0, max(over, bank));
  if (cover <= 0.001 || d.y <= 0.0) return vec4(0.0);
  float ds = (airDistance(d.y, topHeight) - start) / 14.0;
  float t = start + ds * 0.5;
  float through = 1.0;
  vec3 light = vec3(0.0);
  vec3 ambient = mix(uHorizon, uZenith, 0.38) * (0.83 - 0.26 * over) + hours * 0.7;
  vec3 silver = uMoonColor * step(0.001, uMoon) * (0.065 + 0.65 * phase) * (1.0 - 0.76 * over);
  float opacity = smoothstep(0.0, 0.42, cover) * smoothstep(0.0, 0.16, d.y);
  for (int i = 0; i < 14; ++i, t += ds) {
    vec3 p = d * t;
    float density = billows(p, cover);
    if (density <= 0.001) continue;
    float shadow = 0.0;
    if (uMoon > 0.0) {
      shadow = billows(p + 0.095 * m, cover) * 1.4 + billows(p + 0.28 * m, cover) * 1.9
             + billows(p + 0.55 * m, cover) * 2.3;
    }
    float keep = exp(-ds * density * (4.4 + 5.0 * over));
    vec3 source = ambient * (1.15 - 0.42 * density) + silver * exp(-shadow);
    source += vec3(0.8, 0.85, 1.0) * uFlash * over * (0.3 + 1.4 * density);
    light += through * (1.0 - keep) * source;
    through *= keep;
    if (through < 0.01) break;
  }
  return vec4(light, 1.0 - through) * opacity;
}
`;
