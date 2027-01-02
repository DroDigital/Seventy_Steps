/**
 * The relief of what was sculpted (2027-01-02; docs/FLORA.md, "What was sculpted"). Everything else that stands on the land is lit by the fine form of what it is made of (shaders/relief.ts), and a sculpture
 * brought in from a file has its picture and its skin alone: under the same lantern it came out smooth, as if it were moulded, and where the land is wet its whole side gleamed in one piece. So it is read out of
 * its own picture, which is not touched: what is light in it stands out and what is dark lies deep, over a few texels about the point. That turns the light on it, as on the stone beside it, darkens its pits, and lets
 * no highlight into them. It is gone where a pixel covers more of the picture than that.
 */

import { SCULPTED } from '../../data/fxTuning';

const f = (x: number): string => x.toFixed(3);

/** Main's, where the world's own relief has been laid: it turns `nl`, `nh`, and sets `cav` and `formGloss`. */
export const SCULPTED_FRAG = /* glsl */ `
#ifdef SCULPTED
  {
    vec2 page = vec2(textureSize(uMap, 0));
    float wide = max(length(gx * page), length(gy * page)); // how many texels a pixel covers
    float shown = 1.0 - smoothstep(${f(SCULPTED.fade[0])}, ${f(SCULPTED.fade[1])}, wide);
    if (shown > 0.0) {
      vec2 e = max(wide, 1.0) * ${f(SCULPTED.apart)} / page;
      const vec3 W = vec3(0.3, 0.59, 0.11);
      float here = dot(textureGrad(uMap, uv, gx, gy).rgb, W);
      float left = dot(textureGrad(uMap, uv - vec2(e.x, 0.0), gx, gy).rgb, W), right = dot(textureGrad(uMap, uv + vec2(e.x, 0.0), gx, gy).rgb, W);
      float below = dot(textureGrad(uMap, uv - vec2(0.0, e.y), gx, gy).rgb, W), over = dot(textureGrad(uMap, uv + vec2(0.0, e.y), gx, gy).rgb, W);
      float about = 0.25 * (left + right + below + over);
      vec2 slope = vec2(right - left, over - below) * ${f(SCULPTED.slope)} / (about + 0.12); // (of its own lightness: a black root has as much form as a pale one)
      slope *= min(1.0, ${f(SCULPTED.steepest)} / max(length(slope), 1e-4)) * shown;
      float deep = clamp((about - here) / (about + 0.12) * ${f(SCULPTED.deep)}, -0.25, 1.0) * shown;
      relief = true;
      grad = reliefGradient(n, gx, gy, dpx, dpy, slope);
      nl = n - grad;
      nh = normalize(nl);
      cav = 1.0 - 0.45 * deep;
      formGloss = clamp(1.0 - 1.6 * deep, 0.0, 1.0) * mix(1.0, smoothstep(0.1, 0.5, here / (about + 0.12)), shown);
    }
  }
#endif
`;
