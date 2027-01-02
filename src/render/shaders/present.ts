/**
 * The last pass (2026-11-03): the post pass's low-res picture put onto the canvas. Even pixels (render/evenPixels.ts, the same
 * sum in TypeScript): each picture pixel is drawn flat over its span on the screen's own pixels but for the one it shares with
 * its neighbour, which the bilinear filter weighs by coverage, so every picture pixel is drawn the same size. Off: a copy, one
 * picture pixel to one canvas pixel, which the browser blows up nearest-neighbour as before.
 * 2026-12-25: behind an open menu the picture is softened here (`uSoft`), once, in the picture's own pixels: it was a filter of the page's over the
 * whole window (backdrop-filter), blurred anew for every frame of the mist that moves above it.
 */

export const PRESENT_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const PRESENT_FRAG = /* glsl */ `
uniform sampler2D tPicture;
uniform vec2 uSrc; // the picture's size, in its own pixels
uniform vec2 uOut; // the canvas's, in the screen's
uniform float uEven;
uniform float uSoft; // the radius of the softening, in picture pixels; 0: none

void main() {
  vec2 texel = gl_FragCoord.xy * uSrc / uOut; // where this screen pixel's middle falls on the picture, in its pixels
  if (uSoft > 0.0) {
    vec4 sum = texture(tPicture, texel / uSrc) * 2.0; // (with its alpha: as a journey is made the world is clear where it does not stand, render/passage.ts)
    float weight = 2.0;
    for (int i = 0; i < 24; i++) { // (a golden spiral: even over the disc, and no two on a line)
      float k = sqrt((float(i) + 0.5) / 24.0);
      float a = float(i) * 2.399963;
      float w = 1.0 - 0.7 * k * k;
      sum += texture(tPicture, (texel + vec2(cos(a), sin(a)) * k * uSoft) / uSrc) * w;
      weight += w;
    }
    gl_FragColor = sum / weight;
    return;
  }
  if (uEven < 0.5) {
    gl_FragColor = texelFetch(tPicture, ivec2(min(floor(texel), uSrc - 1.0)), 0);
    return;
  }
  vec2 scale = uOut / uSrc;
  vec2 base = floor(texel);
  vec2 f = texel - base - 0.5;
  vec2 hold = max(0.5 - 0.5 / scale, 0.0);
  gl_FragColor = texture(tPicture, (base + 0.5 + (f - clamp(f, -hold, hold)) * scale) / uSrc);
}
`;
