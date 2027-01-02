/**
 * What a bright thing does to a picture taken through glass (2026-12-26): of all the light that comes in a small share is scattered, most of it close by and a little of it right across.
 * The picture in light is halved seven times and brought back up, each size laid over the wider one; the print takes that share of it (shaders/filmFinish.ts). Nothing is
 * brighter than it was for it: a lamp has its glow and the black beside it is lifted by just that.
 */

export const GLARE_DOWN_FRAG = /* glsl */ `
uniform sampler2D tFrom;
uniform vec2 uTexel; // one pixel of what it is made from
uniform vec2 uRes;
uniform float uFirst;
vec4 weighed(vec3 c) { // (the first time a pixel is worth less the brighter it is, or one of them flashes as it crosses the grid)
  c = min(max(c, 0.0), vec3(24.0));
  float w = uFirst > 0.5 ? 1.0 / (1.0 + max(max(c.r, c.g), c.b)) : 1.0;
  return vec4(c, 1.0) * w;
}
vec4 at(vec2 uv, float x, float y) { return vec4(texture(tFrom, uv + vec2(x, y) * uTexel).rgb, 1.0); }
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec4 a = at(uv, -1.0, -1.0) + at(uv, 1.0, -1.0) + at(uv, -1.0, 1.0) + at(uv, 1.0, 1.0);
  vec4 tl = at(uv, -2.0, 2.0) + at(uv, 0.0, 2.0) + at(uv, -2.0, 0.0) + at(uv, 0.0, 0.0);
  vec4 tr = at(uv, 0.0, 2.0) + at(uv, 2.0, 2.0) + at(uv, 0.0, 0.0) + at(uv, 2.0, 0.0);
  vec4 bl = at(uv, -2.0, 0.0) + at(uv, 0.0, 0.0) + at(uv, -2.0, -2.0) + at(uv, 0.0, -2.0);
  vec4 br = at(uv, 0.0, 0.0) + at(uv, 2.0, 0.0) + at(uv, 0.0, -2.0) + at(uv, 2.0, -2.0);
  vec4 sum = 0.5 * weighed(a.rgb / 4.0) + 0.125 * (weighed(tl.rgb / 4.0) + weighed(tr.rgb / 4.0) + weighed(bl.rgb / 4.0) + weighed(br.rgb / 4.0));
  gl_FragColor = vec4(sum.rgb / sum.a, 1.0);
}
`;

export const GLARE_UP_FRAG = /* glsl */ `
uniform sampler2D tFrom; // this size
uniform sampler2D tWide; // the wider one
uniform vec2 uTexel; // one pixel of the wider one
uniform vec2 uRes;
uniform float uWide; // the share of it the wider one keeps
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 w = 4.0 * texture(tWide, uv).rgb;
  w += 2.0 * (texture(tWide, uv + vec2(uTexel.x, 0.0)).rgb + texture(tWide, uv - vec2(uTexel.x, 0.0)).rgb + texture(tWide, uv + vec2(0.0, uTexel.y)).rgb + texture(tWide, uv - vec2(0.0, uTexel.y)).rgb);
  w += texture(tWide, uv + uTexel).rgb + texture(tWide, uv - uTexel).rgb + texture(tWide, uv + vec2(uTexel.x, -uTexel.y)).rgb + texture(tWide, uv + vec2(-uTexel.x, uTexel.y)).rgb;
  gl_FragColor = vec4(mix(texture(tFrom, uv).rgb, w / 16.0, uWide), 1.0);
}
`;
