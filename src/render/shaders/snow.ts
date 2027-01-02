/**
 * 2026-12-23, snow that gives way (docs/SURFACE_MAPS.md): what the world shader asks of the snow (the define SNOW, on the open land's grounds with
 * snow among their layers: render/terrainMesh.ts; a layer that is snow has -2 for its relief's slot: render/worldMaterial.ts).
 *  - It is a surface and no picture: a fine white tile, and over it the wind's drifts (render/snowDrifts.ts) at two sizes, whose slopes the true
 *    lights are read by, so nothing repeats that the eye can find.
 *  - What has been pressed into it (render/snowField.ts) sinks it in truth within the near field (shaders/displace.ts `snowSunk`), straight down, and
 *    everywhere turns its slopes, throws the light's shadow into the print and lets some of that light through the snow, blue.
 *  - Its cost: untrodden snow asks the field once, of its coarse layer, and is done; only what lies within a few centimetres of a print is read
 *    finely (five looks, and six along the light's ray). It takes none of what other grounds do: no turned copies, no relief map, no march, no patches.
 */
import { SNOW } from '../../data/snowTuning';

const F = SNOW.field, D = SNOW.drift, L = SNOW.look;
const f = (x: number): string => x.toFixed(6);
const v3 = (c: readonly number[]): string => `vec3(${c.map((x) => x.toFixed(4)).join(', ')})`;
const NEAR = F.size * F.texel, FAR = NEAR * F.coarse; // metres across each layer of the field

/** Both stages: the field, where it lies, and a look into it. */
export const SNOW_SHARED_GLSL = /* glsl */ `
#ifdef SNOW
uniform highp sampler2DArray uSnowMap; // what is pressed, near and far, and the drifts (render/snow.ts)
uniform vec4 uSnowBox; // the window's middle (x, z), and how far the near and the far layer reach from it (metres; 0: nothing is pressed)

vec4 snowTap(vec2 p, float layer) { return textureLod(uSnowMap, vec3(p / (layer < 0.5 ? ${f(NEAR)} : ${f(FAR)}), layer), 0.0); }
float snowDeep(vec4 t) { return t.r * ${f(F.up + F.down)} - ${f(F.up)}; } // metres pressed in; below 0, pushed up
float snowOut(vec2 p) { vec2 o = abs(p - uSnowBox.xy); return max(o.x, o.y); } // how far from the window's middle a point lies

// how far the snow goes down at a point (metres), as finely as it is kept
float snowSunk(vec2 p) {
  if (snowOut(p) >= uSnowBox.z - 0.1 || snowTap(p, 1.0).a <= 0.0) return 0.0;
  return snowDeep(snowTap(p, 0.0));
}
#endif
`;

/** The fragment stage: what is seen of the snow at a pixel, and the grain of it that catches a light. */
export const SNOW_FRAG = /* glsl */ `
${SNOW_SHARED_GLSL}
#ifdef SNOW
uniform float uWind;
uniform float uSnowRoad; // 1: the road over it is the same snow, trodden; 2: and what went along it is pressed into it, and not made here

struct Snow {
  vec2 rise; // the slope of its surface along x and z (up for each metre)
  float deep; // metres pressed in here
  float firm; // how trodden, 0..1
  float loose; // how much broken snow lies on it
  float lit; // the share of the key light that reaches it, through what stands of it before
  float stands; // how far it stands out of what is about it: above 0 a crest, below a hollow
};

// what many feet leave: old prints, one in each cell, turned its own way, 0..1 deep; and three such lays of them, one over another
float snowTrod(vec2 k) {
  vec2 id = floor(k);
  float h = hash12(id), a = h * 43.0;
  vec2 d = fract(k) - 0.5 - (vec2(h, fract(h * 57.31)) - 0.5) * 0.36, way = vec2(cos(a), sin(a));
  return (1.0 - smoothstep(0.1, 0.32, length(vec2(dot(d, way), 1.7 * dot(d, vec2(-way.y, way.x)))))) * (0.45 + 0.55 * fract(h * 91.7));
}
float snowTrampled(vec2 k) { return max(snowTrod(k), max(snowTrod(mat2(0.8, 0.6, -0.6, 0.8) * k * 0.93 + 7.3), snowTrod(mat2(0.45, 0.893, -0.893, 0.45) * k * 1.08 + 31.7))); }

// \`span\`: how long a pixel's reach over the ground is (metres); \`wide\`: the far layer there (nothing pressed: all 0); \`key\`: the way to the light most of what is here comes from; \`firm\`: trodden already (a road)
Snow snowAt(vec2 p, float span, vec4 wide, vec3 key, float firm) {
  Snow s = Snow(vec2(0.0), 0.0, firm, 0.0, 1.0, 0.0);
  // the wind's work, over the land at two sizes, each until a pixel is too wide for it
  float broad = 1.0 - smoothstep(${f(D.fades[0])}, ${f(D.fades[1])}, span), fine = 1.0 - smoothstep(${f(D.finer[0])}, ${f(D.finer[1])}, span);
  bool pressed = uSnowRoad > 1.5;
  float smoothed = 1.0 - (pressed ? ${f(L.way.smooth)} : 0.7) * firm;
  const vec2 wind = vec2(${f(D.wind[0])}, ${f(D.wind[1])});
  vec2 q = vec2(dot(p, wind), dot(p, vec2(-wind.y, wind.x)));
  if (broad > 0.0) {
    vec4 t = textureLod(uSnowMap, vec3(q / ${f(D.metres * (F.size / D.tile))}, 2.0), 0.0);
    vec2 r = (t.rg * 255.0 - 128.0) / 127.0 * ${f(D.slope)};
    s.stands = (t.a * 255.0 - 128.0) / 127.0 * broad * smoothed;
    if (fine > 0.0) {
      t = textureLod(uSnowMap, vec3((q.yx * vec2(-1.0, 1.0) * 0.17 + q * 0.985 + 1.7) / ${f(D.fine * (F.size / D.tile))}, 2.0), 0.0); // (turned a little from the other, so the two never fall in step)
      r += (t.rg * 255.0 - 128.0) / 127.0 * ${f(D.slope * D.share)} * fine;
      s.stands += (t.a * 255.0 - 128.0) / 127.0 * ${f(D.share)} * fine * smoothed;
      float crust = fine * (1.0 - smoothstep(${f(D.crust.fades[0])}, ${f(D.crust.fades[1])}, span)); // (2027-01-01: and at one's feet the crust the wind has left on it, which had been smooth as plaster)
      if (crust > 0.0) {
        t = textureLod(uSnowMap, vec3((q.yx * vec2(1.0, -1.0) * 0.42 + q * 0.91 + 0.6) / ${f(D.crust.metres * (F.size / D.tile))}, 2.0), 0.0);
        r += (t.rg * 255.0 - 128.0) / 127.0 * ${f(D.slope * D.crust.share)} * crust;
        s.stands += (t.a * 255.0 - 128.0) / 127.0 * ${f(D.crust.share)} * crust * smoothed;
      }
    }
    r *= broad * smoothed;
    s.rise = vec2(r.x * wind.x - r.y * wind.y, r.x * wind.y + r.y * wind.x);
  }
  // a road through it: trampled
  float feet = pressed ? 0.0 : firm * (1.0 - smoothstep(${f(L.trail.fades[0])}, ${f(L.trail.fades[1])}, span));
  if (feet > 0.01) {
    vec2 k = p / ${f(L.trail.step)};
    float h = snowTrampled(k);
    s.rise -= vec2(snowTrampled(k + vec2(0.06, 0.0)) - h, snowTrampled(k + vec2(0.0, 0.06)) - h) * ${f(L.trail.deep / (0.06 * L.trail.step))} * feet;
    s.stands -= ${f(L.trail.dark)} * h * feet;
  }
  // what is pressed into it
  if (wide.a <= 0.0) return s;
  float out1 = snowOut(p);
  float seen = 1.0 - smoothstep(${f(L.far[0])}, ${f(L.far[1])}, out1);
  float near = 1.0 - smoothstep(${f(L.prints[0])}, ${f(L.prints[1])}, out1);
  float layer = near > 0.5 ? 0.0 : 1.0;
  vec4 t = layer < 0.5 ? snowTap(p, 0.0) : wide;
  float e = layer < 0.5 ? clamp(0.5 * span, ${f(F.texel)}, ${f(F.texel * 3)}) : ${f(F.texel * F.coarse)};
  vec2 fall = vec2(snowDeep(snowTap(p + vec2(e, 0.0), layer)) - snowDeep(snowTap(p - vec2(e, 0.0), layer)), snowDeep(snowTap(p + vec2(0.0, e), layer)) - snowDeep(snowTap(p - vec2(0.0, e), layer))) / (2.0 * e);
  s.deep = snowDeep(t) * seen;
  float in1 = smoothstep(0.0, 0.025, abs(s.deep));
  s.rise = s.rise * (1.0 - 0.8 * in1) - fall * seen; // (what the wind had made there is gone)
  s.stands *= 1.0 - in1;
  s.firm = max(s.firm, t.g * seen);
  s.loose = t.b * seen;
  // the light's ray from there up through what stands about it
  float up = key.y;
  if (near > 0.0 && up > 0.02) {
    float rise = max(s.deep, 0.0) + ${f(F.up)}; // to over the highest lip
    float far1 = min(rise / up, 0.7 / max(length(key.xz), 0.05));
    float over = 0.0;
    float first = 0.5 + 0.5 * fract(dot(floor(p / ${f(F.texel)}), vec2(0.618, 0.382)));
    for (int i = 0; i < ${L.steps}; i++) {
      float d = far1 * (float(i) + first) / ${f(L.steps)};
      float ground = -snowDeep(snowTap(p + key.xz * d, 0.0));
      over = max(over, ground - (key.y * d - s.deep));
    }
    s.lit = 1.0 - near * (1.0 - ${f(L.lets)}) * smoothstep(0.0, ${f(L.soft)}, over);
  }
  return s;
}

// the facets of the snow that throw a light at the eye: one here and there, in cells no smaller than a pixel, each turned its own way
float snowGlint(vec2 p, float span, vec3 toLight, vec3 toEye) {
  float size = ${f(L.glint.cell)} * exp2(max(ceil(log2(max(span, 1e-4) / ${f(L.glint.cell)})), 0.0));
  vec2 id = floor(p / size);
  float h = hash12(id * 1.37 + size * 311.0);
  if (h > ${f(L.glint.share)}) return 0.0;
  float a = h * ${f((Math.PI * 2 * 37) / L.glint.share)}, tilt = 0.75 * hash12(id.yx * 2.11 + 9.0);
  vec3 facet = normalize(vec3(cos(a) * tilt, 1.0, sin(a) * tilt));
  return pow(max(dot(facet, normalize(toLight + toEye)), 0.0), ${f(L.glint.power)});
}

// powder racing over it before a gale (0: a calm)
float snowBlown(vec2 p, float blow) {
  if (blow <= 0.0) return 0.0;
  const vec2 wind = vec2(${f(D.wind[0])}, ${f(D.wind[1])});
  vec2 q = vec2(dot(p, wind) - uTime * ${f(L.blown.speed)}, dot(p, vec2(-wind.y, wind.x)));
  float streaks = vnoise(q / vec2(${f(L.blown.long)}, ${f(L.blown.wide)}) + 0.35 * sin(q.x * 0.23)) * (0.55 + 0.45 * vnoise(q / vec2(${f(L.blown.long * 2.7)}, ${f(L.blown.wide * 7)}) + 31.0));
  return smoothstep(0.38, 0.78, streaks) * blow * ${f(L.blown.share)};
}
#endif
`;

/** In the lighting (shaders/world.ts), once the layers of the ground are met: `snow`, how much of what a pixel shows is snow. */
export const SNOW_APPLY_GLSL = /* glsl */ `
#ifdef SNOW
  float snowSpark = 0.0, snowIce = 0.0;
  float span = max(length(dpx), length(dpy));
  if (snow > 0.003) {
    vec4 wide = snowOut(vWorld.xz) < min(uSnowBox.w, ${f(L.far[1])}) ? snowTap(vWorld.xz, 1.0) : vec4(0.0);
    vec3 key = wide.a > 0.0 ? reliefKeyLight(n, lanternVis, moonVis, 0.92) : vec3(0.0, 1.0, 0.0);
    Snow s = snowAt(vWorld.xz, span, wide, normalize(key + vec3(0.0, 1e-5, 0.0)), snowFirm);
    snowIce = smoothstep(${f(L.glaze.from)}, ${f(L.glaze.to)}, 0.55 * vnoise(vWorld.xz * 0.04 + 8.0) + 0.3 * vnoise(vWorld.xz * 0.13 + 21.0) + 0.15 * vnoise(vWorld.xz * 0.9 + 3.0)) * (1.0 - s.firm) * (1.0 - smoothstep(0.0, 0.02, s.deep)) * snow;
    s.rise *= 1.0 - ${f(1 - L.glaze.drifts)} * snowIce;
    vec3 slope = vec3(s.rise.x, 0.0, s.rise.y);
    slope -= n * dot(slope, n);
    grad = mix(grad, slope, snow);
    nl = n - grad;
    nh = normalize(nl);
    relief = hollowed = true;
    keyLit = mix(keyLit, s.lit, snow);
    float hole = clamp(s.deep / ${f(F.down)}, 0.0, 1.0);
    cav = mix(cav, clamp(1.0 + 0.16 * s.stands, 0.8, 1.2) * (1.0 - ${f(L.hollow)} * sqrt(hole)), snow);
    float shade = clamp(max((1.0 - s.lit) * 0.9, 0.75 * sqrt(hole)) - 0.35 * min(s.stands, 0.0), 0.0, 1.0);
    vec3 look = mix(mix(vec3(1.0), ${v3(L.packed)}, s.firm * (1.0 - 0.7 * s.loose)), uSnowRoad > 1.5 ? ${v3(L.way.tint)} : ${v3(L.trail.tint)}, snowFirm) * mix(vec3(1.0), ${v3(L.blue)}, shade) * (1.0 + 0.09 * clamp(s.stands, -1.0, 1.0)) * mix(vec3(1.0), ${v3(L.glaze.tint)}, snowIce);
    float blown = snowBlown(vWorld.xz, clamp((uWind - 1.0) * 0.5, 0.0, 1.0)) * (1.0 - hole);
    look *= 1.0 + ${f(L.grain.tone)} * (hash12(floor(vWorld.xz / ${f(L.grain.cell)})) - 0.5) * (1.0 - smoothstep(${f(L.grain.fades[0])}, ${f(L.grain.fades[1])}, span)); // (its grains)
    tex = mix(tex, mix(tex * look, vec3(${f(0.6)}, ${f(0.65)}, ${f(0.73)}), blown), snow);
    snowSpark = snow * (1.0 - smoothstep(${f(L.glint.fades[0])}, ${f(L.glint.fades[1])}, distance(cameraPosition, vWorld))) * (1.0 - 0.8 * s.firm) * (1.0 - blown);
  }
#endif
`;

/** And with the highlights: the glitter of it, by the moon and by the lantern. */
export const SNOW_GLINT_GLSL = /* glsl */ `
#ifdef SNOW
  if (snow > 0.003) { // (as film takes it: past a light the white grows slower, so the brightest of it is still a surface)
    float white = max(max(col.r, col.g), max(col.b, 1e-4));
    float held = white > ${f(L.white.from)} ? ${f(L.white.from)} + ${f(L.white.room)} * (1.0 - exp((${f(L.white.from)} - white) / ${f(L.white.room)})) : white;
    col = mix(col, mix(col * held / white, vec3(held), 0.75 * (1.0 - held / white)), snow); // (and paler, not yellower)
    float warm = clamp((col.r - col.b) / max(col.r, 1e-3), 0.0, 1.0); // (2027-01-01: by a flame too it is snow, and no dune: what goes in comes out again from deep in it, and whiter)
    col = mix(col, vec3(dot(col, vec3(0.3, 0.55, 0.15))) * ${v3(L.byFlame.tint)}, snow * min(warm * ${f(L.byFlame.gain)}, ${f(L.byFlame.most)}));
  }
  if (snowSpark > 0.01) {
    vec3 spark = uLightColor * moonVis * moonDisc() * snowGlint(vWorld.xz, span, uLightDir, toEye) * 2.0;
    if (falloff > 0.0) spark += uLanternColor * falloff * lanternVis * snowGlint(vWorld.xz, span, toLamp / max(ld, 0.001), toEye);
    col += spark * keyLit * snowSpark * ${f(L.glint.strength)};
  }
#endif
`;
