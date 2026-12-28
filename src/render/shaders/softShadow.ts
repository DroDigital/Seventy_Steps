/**
 * How much of a flame reaches a point past what stands before it, read from a map of depths drawn from the flame (2026-12-27: the lantern's,
 * render/lanternShadow.ts, and the lamps', render/lampShadows.ts). A flame has a breadth: behind a thing its light goes out all at once at the
 * thing's own foot, and by and by the farther off the shadow falls. So the map is asked twice: how near what hides the point stands, and
 * then, over a disc as wide as that makes the shadow's edge there, how much of it does hide it. Each look is held against the point's own
 * surface carried on to where the look falls, not against the point alone, so a floor seen by the flame along its length is not taken to stand
 * in its own light, and a shadow begins where the thing that throws it stands: the maps were drawn by the far faces of what is solid and held off
 * by eight centimetres and more, which left a lit seam at the foot of everything. Pure GLSL.
 */

/** `count` places over a disc from its middle out, laid as a sunflower's seeds are: evenly at a `power` of a half, closer together toward the middle the more it is. */
const seeds = (count: number, power: number): string => Array.from({ length: count }, (_, i) => {
  const [r, a] = [((i + 0.5) / count) ** power, i * Math.PI * (3 - Math.sqrt(5))];
  return `vec2(${(r * Math.cos(a)).toFixed(5)}, ${(r * Math.sin(a)).toFixed(5)})`;
}).join(', ');
/**
 * Looks for what hides the light: the same from every pixel, and most of them close about the point, for what stands by the ground it shades is
 * narrow in the map (a leg, a cane, a chair) and what is far from it is broad. (2026-12-28: six, evenly over the disc and turned from pixel to
 * pixel, missed the half of a chair's leg in a hall's great light, here and not there: its shadow was thin and lay as sand.)
 */
const SEARCH = 12;
const CLOSER = 1.75;
/** Looks for how much of the light comes past it. */
const LOOKS = 16;
/** Sixteen turns of the disc, one to each pixel of a tile of 4 x 4, in the order of the picture's own dithering: what is left of the looks' steps lies in its pattern. */
const TURNS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((k) => {
  const a = ((k + 0.5) / 16) * 2 * Math.PI;
  return `vec2(${Math.cos(a).toFixed(5)}, ${Math.sin(a).toFixed(5)})`;
});

export const SOFT_SHADOW_GLSL = /* glsl */ `
#ifndef SOFT_SHADOW
#define SOFT_SHADOW
const vec2 SOFT_FINDS[${SEARCH}] = vec2[${SEARCH}](${seeds(SEARCH, CLOSER)});
const vec2 SOFT_SEEDS[${LOOKS}] = vec2[${LOOKS}](${seeds(LOOKS, 0.5)});
const vec2 SOFT_TURNS[16] = vec2[16](${TURNS.join(', ')});

// A turn of the disc for a pixel, as a cosine and a sine: its neighbours' looks fall between its own. (SOFT_STILL: said before this in a vertex shader, which has no pixel.)
vec2 softTurn() {
#ifdef SOFT_STILL
  return vec2(1.0, 0.0);
#else
  ivec2 p = ivec2(gl_FragCoord.xy) & 3;
  return SOFT_TURNS[p.x + p.y * 4];
#endif
}

// The share of the light that reaches a point. \`pane\`: where in the map its picture lies (the middle, the half of its sides); \`c\`: the point in that
// picture, -1..1; \`near1\`: one over its metres along the picture's axis, a little more so that it does not hide itself, and \`slope\` how that changes across the
// picture along the point's own surface; \`span\`: the nearest and the farthest the picture sees; \`flame\`: the half of the flame's breadth, in
// metres, times the picture's scale; \`edge\`: the least and the most a shadow's edge may be, in the picture's own measure.
float softLit(highp sampler2D map, vec4 pane, vec2 c, float near1, vec2 slope, vec2 span, float flame, vec2 edge, vec2 turn) {
  float a = span.y / (span.y - span.x), b = span.x * a; // (a depth in the map is a - b / metres)
  mat2 m = mat2(turn.x, turn.y, -turn.y, turn.x);
  float look = clamp(2.4 * flame * near1, edge.x, edge.y);
  slope *= min(1.0, 0.5 * near1 / (look * max(length(slope), 1e-6)));
  float hiders = 0.0, depths = 0.0;
  for (int i = 0; i < ${SEARCH}; i++) {
    vec2 o = SOFT_FINDS[i] * look;
    float d = textureLod(map, pane.xy + pane.zw * clamp(c + o, -0.996, 0.996), 0.0).r;
    float hides = 1.0 - step(a - b * (near1 + dot(slope, o)), d);
    hiders += hides;
    depths += hides * d;
  }
  if (hiders < 0.5) return 1.0;
  float wide = clamp(flame * ((a - depths / hiders) / b - near1), edge.x, edge.y);
  if (hiders > ${(SEARCH - 0.5).toFixed(1)} && wide <= look) return 0.0; // (all of a disc as wide as the shadow's edge is there is hidden)
  float lit = 0.0;
  for (int i = 0; i < ${LOOKS}; i++) {
    vec2 o = m * SOFT_SEEDS[i] * wide;
    lit += step(a - b * (near1 + dot(slope, o)), textureLod(map, pane.xy + pane.zw * clamp(c + o, -0.996, 0.996), 0.0).r);
  }
  return lit / ${LOOKS.toFixed(1)};
}
#endif
`;
