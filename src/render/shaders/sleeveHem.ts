/**
 * The end of the investigator's sleeves as a lens sees it from a hand's breadth (2027-01-02, the review: "a smooth pale tube with no hem; it looks like cardboard"): the cloth is turned in there and sewn
 * down, so that it is double as far as the seam, stands up a little over it, and is drawn in by every stitch. Found at each pixel by where the cloth was when the coat was made (`vBind`), as sharp as the lens
 * is near. `HEM_R`, `HEM_L`: the middle of either sleeve's mouth there, and `HEM_UP_R`, `HEM_UP_L` the way up it from the hand (render/film/sleeveEnds.ts). Needs `vBind`; for shaders/world.ts.
 */

const N = (x: number): string => x.toFixed(6);

/** Metres: how far from the edge the seam runs; how much higher the cloth lies that is double, and over what breadth it comes down; how wide and how deep the thread draws its furrow; how high it puckers; how far
 *  from the middle of the sleeve its cloth may be, and about how far it is. To a turn round the sleeve: so many stitches and so many puckers; and the share of a stitch that its thread is seen. */
const HEM = { at: 0.0125, double: 0.0007, falls: 0.0024, wide: 0.00085, deep: 0.0006, high: 0.00032, reach: 0.085, round: 0.0445, stitches: 92, puckers: 21, seen: 0.66 } as const;
const STITCH = (2 * Math.PI * HEM.round) / HEM.stitches;

export const SLEEVE_HEM = /* glsl */ `
#ifdef SLEEVE_HEMS
// Bends \`n\` by it, and gives how much lighter or darker it is there.
float sleeveHem(inout vec3 n, vec3 dpx, vec3 dpy) {
  bool right = vBind.x < 0.0;
  vec3 up = right ? HEM_UP_R : HEM_UP_L, at = vBind - (right ? HEM_R : HEM_L);
  vec2 by = vec2(dot(dFdx(vBind), up), dot(dFdy(vBind), up)); // (how much higher up the sleeve the next pixel is)
  float high = dot(at, up);
  vec3 across = at - up * high;
  if (high > 0.04 || high < -0.02 || dot(across, across) > ${N(HEM.reach * HEM.reach)}) return 1.0;
  vec3 x = normalize(cross(up, vec3(0.0, 0.0, 1.0))), z = cross(x, up);
  float about = atan(dot(across, z), dot(across, x)); // (radians: whatever goes by it comes round to where it began)
  float d = high - ${N(HEM.at)} - 0.0004 * sin(about * 3.0) - 0.00022 * sin(about * 8.0 + 1.0); // (no needle goes quite straight)
  float seen = length(by);
  float wide = max(${N(HEM.wide)}, 0.7 * seen), much = ${N(HEM.wide)} / wide; // (what is finer than a pixel is as wide as one, and as much fainter)
  float groove = exp(-d * d / (wide * wide)) * much;
  float falls = ${N(HEM.falls)} + seen;
  float step_ = clamp(d / falls + 0.5, 0.0, 1.0);
  float turn = about * ${N(HEM.puckers)} + 1.3 * sin(about * 4.0);
  float under = smoothstep(-${N(HEM.at)}, -0.002, d) * (1.0 - smoothstep(-0.001, 0.004, d)) + 0.5 * smoothstep(0.0, 0.003, d) * (1.0 - smoothstep(0.004, 0.013, d)); // where it puckers: over all that is double, and a little beyond
  float leans = -${N(HEM.double)} * 6.0 * step_ * (1.0 - step_) / falls + 2.0 * d / (wide * wide) * ${N(HEM.deep)} * groove;
  float aside = ${N((HEM.high * HEM.puckers) / HEM.round)} * cos(turn) * under;
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1);
  vec3 climbs = (by.x * r1 + by.y * r2) / (abs(det) < 1e-14 ? 1e-14 : det); // the way up it as the cloth lies now
  n = normalize(n - climbs * clamp(leans, -1.1, 1.1) - cross(climbs, n) * aside);
  float beat = abs(fract(about * ${N(HEM.stitches / (2 * Math.PI))}) - 0.5) * 2.0; // 0: the middle of a stitch, 1: where the next goes in
  float fine = smoothstep(${N(STITCH * 0.7)}, ${N(STITCH * 0.25)}, seen);
  float thread = (1.0 - smoothstep(${N(HEM.seen - 0.14)}, ${N(HEM.seen + 0.14)}, beat)) * exp(-d * d / (wide * wide * 0.3)) * much * fine;
  float edge = smoothstep(0.0022 + seen, 0.0004, high); // (and the edge itself is worn a little paler)
  return 1.0 - 0.36 * groove * (1.0 - thread) + 0.05 * thread + 0.1 * edge - 0.07 * sin(turn) * under;
}
#endif
`;
