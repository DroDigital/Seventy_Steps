/**
 * The light of fires that do not move, baked into the stones about them (2026-12-22; render/yaddithGho/mason.ts `bakeGlow`), in the world
 * material's two stages (`BAKED_GLOW`): each corner has a vector toward where the light comes from, as long as it is strong, so that a
 * face, and whatever is carved on it, is lit from its own side; `uEmber` is the fire's colour now, which breathes and flares
 * (render/yaddithGho/embers.ts). And a relief carved on a face (`CARVED`): a picture of heights, the face's normal turned by its slopes a
 * texel at a time.
 */

export const EMBER_VERT_HEAD = /* glsl */ `
#ifdef BAKED_GLOW
attribute vec3 aGlow;
varying vec3 vBaked;
#endif
`;
export const EMBER_VERT = /* glsl */ `
#ifdef BAKED_GLOW
  vBaked = aGlow;
#endif
`;

export const EMBER_FRAG_HEAD = /* glsl */ `
uniform vec3 uEmber;
uniform vec4 uPit; // where a great fire burns under the floor (its middle, and w how far it lights a body: 0, there is none)
uniform vec2 uPitLight; // how far from its middle it burns, and how strongly it lights a body
#ifdef BAKED_GLOW
varying vec3 vBaked;
#endif
#ifdef CARVED
uniform sampler2D uCarving; // heights, 0 the deepest cut: its texels are the stone's own
uniform float uCarvedBy; // how deep, in texels
float cutAt(ivec2 p, int lod) {
  return texelFetch(uCarving, clamp(p, ivec2(0), textureSize(uCarving, lod) - 1), lod).r;
}
vec3 carved(vec3 n, vec2 texels, vec2 gx, vec2 gy, out float sunk) {
  int lod = int(clamp(floor(0.5 * log2(max(max(dot(gx, gx), dot(gy, gy)), 1.0)) + 0.5), 0.0, 5.0)); // afar, a coarser copy: no line of it crawls
  float wide = float(1 << lod);
  ivec2 at = ivec2(floor(texels / wide));
  float h = cutAt(at, lod), l = cutAt(at - ivec2(1, 0), lod), r = cutAt(at + ivec2(1, 0), lod), d = cutAt(at - ivec2(0, 1), lod), u = cutAt(at + ivec2(0, 1), lod);
  sunk = clamp(1.0 - 0.45 * (0.25 * (l + r + d + u) - h) * uCarvedBy, 0.35, 1.25) * mix(0.6, 1.0, h); // a cut's bottom keeps less of the light
  vec3 px = dFdx(vWorld), py = dFdy(vWorld);
  float turn = sign(gx.x * gy.y - gx.y * gy.x);
  vec3 east = normalize((px * gy.y - py * gx.y) * turn), north = normalize((py * gx.x - px * gy.x) * turn); // which way the picture runs across the face
  return normalize(n - (east * (r - l) + north * (u - d)) * uCarvedBy * 0.5 / wide);
}
#endif
`;

/** After the face's normal is known, and what stands between it and each light has been looked up by it: from here on `n`, and `fn` beside it, are the carving's. */
export const CARVED_FRAG = /* glsl */ `
#ifdef CARVED
  float sunk;
  vec3 faced = n;
  vec2 grain = vec2(textureSize(uMap, 0));
  n = fn = carved(n, uv * grain, gx * grain, gy * grain, sunk);
  tex *= sunk;
#endif
`;

/** After the light is gathered. */
export const EMBER_FRAG = /* glsl */ `
#ifdef CARVED
  lit += vMoon * (max(dot(n, uLightDir), 0.0) / max(dot(faced, uLightDir), 0.12) - 1.0) * step(0.02, dot(faced, uLightDir)) * 0.8;
#endif
#ifdef BAKED_GLOW
  float baked = length(vBaked);
  if (baked > 1e-4) {
    vec3 from = vBaked / baked;
    float faces = max(dot(n, from), 0.0);
    lit += uEmber * baked * (faces * turnedShare(n, nl, from, 1.0 / max(faces, 0.05)) + 0.14) * vTint; // (the stone's own relief takes it as it takes the lantern's: shaders/relief.ts)
  }
#else
  if (uPit.w > 0.0 && uCharacter > 0.5) { // a body by the fire under the floor is lit by it from below: from without if it stands in the midst of it, else from its side
    vec3 off = vWorld - uPit.xyz;
    float from = length(off.xz);
    float near = max(1.0 - from / uPit.w, 0.0);
    vec2 way = off.xz / max(from, 0.01) * mix(1.0, -1.0, smoothstep(uPitLight.x - 2.0, uPitLight.x + 1.0, from));
    float side = dot(n, normalize(vec3(way.x, -1.1, way.y)));
    lit += uEmber * near * near * exp(-max(off.y, 0.0) / 6.0) * uPitLight.y * (0.18 + max(side, 0.0)) * vTint;
  }
#endif
`;
