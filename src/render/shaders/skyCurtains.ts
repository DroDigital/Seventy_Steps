/**
 * The aurora (2026-12-31; docs/SKIES.md): it was a smear in a box low in the north. Curtains as they are: a thin sheet of light that hangs along a line over the land, and the line winds, so that
 * the sheet is seen here flat and faint, there along itself and bright, and where it turns back one fold hangs before another. It ends sharply at the hem, in another colour, and goes up in rays into
 * the dark; the folds run slowly along it, and patches of light run along the folds. (2027-01-01: each was a cloud of light walked through eighteen times, and had no hem. Now a
 * sight is met with the line itself: where along it the sheet stands in its way, and how high.)
 */
export const SKY_CURTAINS_GLSL = /* glsl */ `
uniform vec4 uCurtainLow; // and how soft its hem is (of the hem's own height)
uniform vec3 uCurtainHigh;
uniform vec4 uCurtainHem; // the colour it ends in below, and how far round the sky all of them are turned
#define FOLD_STEP 0.06
#define FOLD_TAPS 19
// where the middle of each hangs, half its length (radians), how steeply one looks up at its hem (the tangent), and its strength
const vec4 CURTAINS[5] = vec4[5](vec4(0.62, 1.05, 0.36, 1.0), vec4(-1.55, 1.15, 0.46, 0.9), vec4(0.05, 1.5, 0.86, 0.85), vec4(2.35, 0.95, 0.52, 0.6), vec4(-2.7, 1.9, 1.5, 0.75));
// how far the line has wandered to one side at s along it
float foldAt(float s, float t, float c) {
  return 0.24 * sin(s * 3.1 + t * 0.041 + c * 2.1) + 0.17 * sin(s * 7.7 - t * 0.066 + c * 4.7) + 0.05 * sin(s * 17.3 + t * 0.13 + c * 1.3) + 0.013 * sin(s * 37.0 - t * 0.19 + c * 3.1);
}
float foldTurn(float s, float t, float c) { // and how fast it goes along the sky there: nothing where it turns back
  return 1.0 + 0.744 * cos(s * 3.1 + t * 0.041 + c * 2.1) + 1.309 * cos(s * 7.7 - t * 0.066 + c * 4.7) + 0.865 * cos(s * 17.3 + t * 0.13 + c * 1.3) + 0.481 * cos(s * 37.0 - t * 0.19 + c * 3.1);
}
vec3 curtains(vec3 d, float t) {
  if (d.y < 0.05) return vec3(0.0);
  float up = d.y / max(length(d.xz), 1e-3);
  float az = atan(d.x, d.z) - uCurtainHem.w;
  float px = skyPx * (1.0 + up * up);
  vec3 light = vec3(0.0);
  for (int i = 0; i < 5; i++) {
    vec4 C = CURTAINS[i];
    float c = float(i) + uCurtainHem.w * 3.0;
    if (up < C.z * 0.6) continue;
    float x = turnTo(az, C.x);
    if (abs(x) > C.y + 0.5) continue;
    float s0 = floor((x - 0.45) / FOLD_STEP) * FOLD_STEP;
    float before = s0 + foldAt(s0, t, c) - x;
    for (int j = 1; j < FOLD_TAPS; j++) { // where the line crosses this bearing: once, or three times and more where it is folded
      float s1 = s0 + FOLD_STEP * float(j);
      float after = s1 + foldAt(s1, t, c) - x;
      if (before * after <= 0.0 && before != after) {
        float s = s1 - FOLD_STEP * after / (after - before);
        float near = 1.0 + 0.27 * cos(s * 3.1 + t * 0.041 + c * 2.1 + 0.3) + 0.15 * cos(s * 7.7 - t * 0.066 + c * 4.7) + 0.045 * cos(s * 17.3 + t * 0.13 + c * 1.3); // it hangs nearer here than there, and its hem is the higher for it: so the hem goes round a fold, not back along a line
        float hem = C.z * near;
        float high = (up - hem) / hem; // over its hem, by the hem's own height
        float soft = max(px * 1.5 / hem, uCurtainLow.w);
        if (high > -soft) {
          float turn = foldTurn(s, t, c);
          float thick = 1.0 / sqrt(turn * turn + 0.13); // it is brighter the more of it one looks along
          float ray = sn(vec2(s * 21.0 + t * 0.06, c * 3.0), 5.0 + t * 0.035);
          float fine = sn(vec2(s * 63.0 - t * 0.09, c * 5.0), 9.0 + t * 0.08);
          float rays = 0.1 + 1.15 * smoothstep(0.28, 0.76, 0.6 * ray + 0.4 * fine);
          float patch1 = smoothstep(0.26, 0.66, sn(vec2(s * 1.7 - t * 0.055, c * 7.0), 2.0 + t * 0.012)); // it comes and goes along itself
          float ends = smoothstep(C.y, C.y * 0.55, abs(s));
          float tall = 2.4 - 1.5 * ray; // some of its rays stand higher than the rest
          float body = 0.86 * exp(-high * tall) + 0.16 * exp(-high * 0.8);
          float low = exp(-high * 11.0);
          vec3 tint = mix(mix(uCurtainLow.rgb, uCurtainHigh, smoothstep(0.12, 0.95, high)), uCurtainHem.rgb, 0.85 * low);
          light += tint * smoothstep(-soft, soft, high) * (body + 0.3 * low) * mix(rays, 0.75, 0.45 * low) * patch1 * ends * (0.3 + 0.45 * thick) * C.w;
        }
      }
      before = after;
    }
  }
  light *= 0.62 * smoothstep(0.05, 0.16, d.y) * smoothstep(40.0, 5.0, up);
  return light / (1.0 + 0.45 * max(light.r, max(light.g, light.b))); // where several folds lie behind one another they do not burn out
}
`;
