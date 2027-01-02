/**
 * The investigator's eyes as a film's lens comes close to them (2027-01-02; `PLAYER_EYES` in shaders/world.ts, in a film). In the world they are painted on (figureSkin.ts) and a pixel
 * or two across. Near by an eye is a wet ball in a face: its white goes round into the corners and under the lid's shade, its iris has threads and a dark rim and bulges out of it, its pupil is
 * wide in the dark, and every light before it stands in it as a point. The opening, the lids and where they are are the painted ones'. Pure GLSL.
 */

/** In place of `PLAYER_EYES_FRAG`; `fn` and `sheen` are the face's there, and are the eye's after it. */
export const FILM_EYES_FRAG = /* glsl */ `
  float wetEye = 0.0; // how much of what is seen here is the wet of an open eye...
  vec3 wetFace = fn; // ...and which way that looks
  {
    float near = 1.0 - smoothstep(0.003, 0.009, fwidth(vBind.y));
    if (near > 0.0 && vBind.z > 0.12 && vBind.z < 0.22) {
      vec2 eye = vBind.x < 0.0 ? uEyes.xy : uEyes.zw;
      vec2 at = (vBind.xy - eye) * 1000.0; // millimetres
      float arch = 1.0 - pow(abs(at.x) / 16.0, 2.0), wide = max(arch, 0.0);
      float h = at.y - 0.085 * sign(vBind.x) * at.x;
      float upper = mix(5.0, -4.0, uBlink) * wide, lower = -4.0 * wide;
      float open = smoothstep(0.0, 0.9, min(h - lower, upper - h));
      float mask = near * smoothstep(-0.2, 0.25, arch) * (1.0 - smoothstep(6.0, 10.0, abs(h)));
      // the white, which is none: grey at the corners and in the lid's shade, red where the lids meet
      float aside = abs(at.x);
      vec3 ball = mix(vec3(0.56, 0.5, 0.46), vec3(0.42, 0.2, 0.16), 0.75 * smoothstep(9.5, 15.5, aside));
      ball *= 1.0 - 0.22 * smoothstep(0.62, 0.9, vnoise(at * vec2(0.5, 1.7) + 7.0)) * smoothstep(4.0, 10.0, aside);
      // the iris, its threads and its rim, and the pupil
      vec2 look = at - uGaze * 1000.0 - vec2(0.0, 0.9);
      float r = length(look), round = atan(look.y, look.x);
      float thread = 0.6 * vnoise(vec2(round * 11.0, r * 0.45)) + 0.4 * vnoise(vec2(round * 26.0 + 5.0, r * 0.8));
      vec3 iris = mix(vec3(0.25, 0.155, 0.085), vec3(0.12, 0.075, 0.048), smoothstep(2.8, 5.4, r)) * (0.55 + 0.9 * thread);
      iris = mix(iris, vec3(0.028, 0.022, 0.018), smoothstep(4.7, 5.8, r));
      iris = mix(vec3(0.006), iris, smoothstep(2.5, 3.0, r));
      vec3 seen = mix(iris, ball, smoothstep(5.6, 6.5, r));
      seen *= mix(0.34, 1.0, smoothstep(0.0, 3.4, upper - h)) * mix(0.7, 1.0, smoothstep(0.0, 1.4, h - lower));
      // the lids: lashes along the upper one, a fold over it, the lower one's wet rim
      float lash = 1.0 - smoothstep(0.4, 1.5 + 0.9 * vnoise(vec2(at.x * 1.9, 3.0)), abs(h - upper - 0.25));
      vec3 lid = mix(tex, vec3(0.34, 0.21, 0.155), 0.48 * uBlink) * (1.0 - 0.3 * exp(-pow((h - upper - 3.0) / 0.9, 2.0)) * (1.0 - uBlink) * wide);
      float rim = (1.0 - uBlink) * wide * smoothstep(-0.7, -0.1, h - lower) * smoothstep(1.1, 0.4, h - lower);
      vec3 surface = mix(lid, seen, open);
      surface = mix(surface, vec3(0.44, 0.25, 0.2), 0.7 * rim);
      surface *= 1.0 - 0.72 * lash * smoothstep(-0.05, 0.2, arch);
      tex = mix(tex, surface, mask);
#ifdef FIGURE_FORM
      vec3 x = normalize(vFormX), y = normalize(vFormY), z = cross(x, y);
      vec2 b = (at - vec2(0.0, 0.4)) / 13.0;
      b *= min(1.0, 0.92 / max(length(b), 1e-3));
      vec3 way = vec3(b, sqrt(1.0 - dot(b, b)));
      fn = normalize(mix(fn, x * way.x + y * way.y + z * way.z, open * mask));
      vec2 c = look / 7.9;
      c *= min(1.0, 0.8 / max(length(c), 1e-3));
      vec3 cornea = normalize(vec3(c, sqrt(1.0 - dot(c, c))) + vec3(uGaze * 1000.0 / 12.5, 0.0));
      way = normalize(mix(cornea, way, smoothstep(5.2, 6.6, r)) + vec3(0.0, 0.7, 0.0) * rim);
      wetFace = x * way.x + y * way.y + z * way.z;
      wetEye = max(open, 0.25 * rim) * mask * (1.0 - 0.8 * lash) * (1.0 - smoothstep(8.5, 12.0, aside)); // (out at the corners its edge would hold a light as a line)
      sheen = mix(sheen, vec2(0.0, 340.0), wetEye);
#endif
    }
  }
`;
/** ...once `nh`, by which highlights fall, is known; and the lights that stand in them, when `streak` is. */
export const FILM_EYES_WET = `
  nh = normalize(mix(nh, wetFace, wetEye));`;
export const FILM_EYES_LIGHT = `
  col += 5.0 * wetEye * streak;`;
