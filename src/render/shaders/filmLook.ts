/**
 * How the world's shader is lit in a film (2026-12-26; `FILM`: render/film/fine.ts): its scene is drawn twice. The first time its depth alone (`uDepthOnly`), from which it is found what of each
 * light reaches every pixel and how open to the room it is (shaders/filmLit.ts, filmShade.ts); the second time it is lit by that. A pixel along an edge shows more than one thing, and what was
 * found for it is the one's or the other's: it is taken from whichever of the pixels about it shows a thing as far off as this. Pure GLSL.
 */

export const FILM_LOOK_GLSL = /* glsl */ `
#ifdef FILM
uniform float uDepthOnly; // (below nought: it is drawn to be seen in something smooth, from elsewhere: render/film/filmAround.ts)
uniform sampler2D uFilmLit; // the share of the three lamps with maps and of the sun that reaches a pixel
uniform sampler2D uFilmOpen; // how open to the room it is, and how many metres before the lens
vec4 filmLit = vec4(1.0);
float filmOpen = 1.0;
void filmLook() {
  if (uDepthOnly < -0.5) {
    filmOpen = 0.8;
    return;
  }
  float z = 1.0 / gl_FragCoord.w; // (metres before the lens)
  ivec2 at = ivec2(gl_FragCoord.xy), most = textureSize(uFilmOpen, 0) - 1, best = at;
  float off = abs(texelFetch(uFilmOpen, at, 0).g - z);
  if (off > 0.01 * z)
    for (int i = 0; i < 8; i++) {
      ivec2 q = clamp(at + ivec2(i < 3 ? i - 1 : i < 6 ? i - 4 : (i - 6) * 2 - 1, i < 3 ? -1 : i < 6 ? 1 : 0), ivec2(0), most);
      float o = abs(texelFetch(uFilmOpen, q, 0).g - z);
      if (o < off) {
        off = o;
        best = q;
      }
    }
  if (off > 0.3 * z && texelFetch(uFilmOpen, best, 0).g > z) return; // (glass before all of it)
  filmLit = texelFetch(uFilmLit, best, 0);
  filmOpen = texelFetch(uFilmOpen, best, 0).r;
}
// Whether what is seen here ends here, and there is nothing behind it for a hand's breadth and more (2027-01-02). The far side of a ridge shows over it by a hair there, and is the ridge's own edge:
// taken for the inside of the cloth it was a broken dark line about a moonlit shoulder.
bool filmRim() {
  if (uDepthOnly < -0.5) return false;
  float z = 1.0 / gl_FragCoord.w;
  ivec2 at = ivec2(gl_FragCoord.xy), most = textureSize(uFilmOpen, 0) - 1;
  for (int i = 0; i < 8; i++) {
    ivec2 q = clamp(at + ivec2(i < 3 ? i - 1 : i < 6 ? i - 4 : (i - 6) * 2 - 1, i < 3 ? -1 : i < 6 ? 1 : 0), ivec2(0), most);
    if (texelFetch(uFilmOpen, q, 0).g > 1.05 * z + 0.2) return true;
  }
  return false;
}
#endif
`;
