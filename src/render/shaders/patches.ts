/**
 * Which ground lies in patches over the land's own, and where (2026-12-31; docs/GROUNDS.md): said once, for the pixels (shaders/world.ts) and for the points
 * of the near field (shaders/displace.ts). A realm has two of them in one picture, the one above the other (render/worldMaterial.ts pairTexture): the
 * first lies where the land's own noise is high; the other where it is low, and wherever the land is steep, so a hillside shows its bones.
 */
export const PATCHES_GLSL = /* glsl */ `
uniform vec4 uPatch; // where the first begins in the noise (2: nothing lies over the ground) and how soft its edge is (with 1 more if the first is combed one way, and 2 if the second is: bombed); the other: below what of the noise it lies (-2 and less: there is none, and by how much less, how the one there is hides that it is a tile: 'bombed'), and how much of that a slope adds
bool patched() { return uPatch.x < 1.5; }
float tileRow = -1.0; // which of a picture's two tiles is read (-1: it has but one)

// the share of the ground its patches take at \`p\`, whose normal's upright share is \`up\`; \`row\`: which of the two
float patchShare(vec3 p, float up, out float row) {
  float soft = fract(uPatch.y);
  float pn = 0.5 * vnoise(p.xz * 0.045 + 17.0) + 0.3 * vnoise(p.xz * 0.13 + 3.0) + 0.2 * vnoise(p.xz * 0.5);
  float a = smoothstep(uPatch.x, uPatch.x + soft, pn);
  row = -1.0;
  if (uPatch.z < -1.0) return a;
  pn += 0.10 * (vnoise(p.xz * 1.9 + 31.0) - 0.5) + 0.07 * (vnoise(p.xz * 5.3 + 7.0) - 0.5); // (a leaf here and a tuft there past the edge, or it runs straight for metres)
  a = smoothstep(uPatch.x, uPatch.x + soft, pn);
  float slope = sqrt(max(1.0 / max(up * up, 0.01) - 1.0, 0.0));
  float b = smoothstep(0.0, 2.0 * soft, uPatch.z + uPatch.w * max(slope - 0.1, 0.0) - pn);
  row = step(0.5, b);
  return b > 0.5 ? 2.0 * b - 1.0 : a * (1.0 - 2.0 * b); // (neither where the two would meet: the land's own ground lies between them)
}

float patchCombed() { return 1.0 + step(0.5, tileRow > 0.5 ? floor(uPatch.y * 0.5) : mod(floor(uPatch.y), 2.0)); }
vec2 inRow(vec2 uv) { return vec2(uv.x, (fract(uv.y) + tileRow) * 0.5); }
// the same, held as far inside its own tile as the pixel's reading of it reaches (\`gx\`, \`gy\`: its uv's derivatives): blended, the one tile's edge would take in the other's
vec2 inRow(vec2 uv, vec2 gx, vec2 gy) {
  float e = clamp(max(length(gx), length(gy)), 0.0005, 0.5);
  return vec2(uv.x, (clamp(fract(uv.y), e, 1.0 - e) + tileRow) * 0.5);
}
`;
