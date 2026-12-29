/**
 * What stands in the lantern's own light (2026-12-28; docs/LANTERN.md "The light"). It is a flame in a cage: two tubes of brass beside it, a font under it, a hood over it and a
 * wire before and behind, and it hangs beside a man's legs. So its light goes out in two broad beams, ahead and behind, with a soft dark bar to either side that turns as the
 * lantern turns; the ground right under it lies in the font's shade, in what comes down through the oil; what is over it in the hood's; and his legs' shadows walk with him.
 * There is no picture of it to look up (the world's shader reads as many as a graphics card must allow): how much of the flame is seen from every way was measured on the model by
 * rays, a flame of its size against its own metal, and is said here by a few curves. Some light always comes round: off the glass, which glows, and off the ground.
 * After LANTERN_GLSL. (SHADOW_GLSL holds it: whatever takes the lantern's shadows takes these.)
 */
import { CAST_JOINTS, LANTERN_CAST as C, LANTERN_FRIEZE as K } from '../../data/lanternLook';

const f = (n: number): string => n.toFixed(4);

/** The lantern's own brass by itself: what the mist takes as well (shaders/fogLantern.ts). */
export const LANTERN_CAGE_GLSL = /* glsl */ `
uniform mat3 uCageWay; // from the world's ways to the lantern's own, as it hangs and is turned: x along its tubes
uniform vec4 uCage; // how deep its own shadows are, how soft its tubes', how deep his legs', and how much of the procession is seen (shaders/lanternMarch.ts; 0: none)

// Of the flame's light, what comes past the lantern's own brass the way \`to\` a point; and in y, how much of that has come down through its font.
vec2 cageLets(vec3 to) {
  if (uCage.x <= 0.0) return vec2(1.0, 0.0);
  vec3 d = normalize(uCageWay * to);
  float under = clamp((d.y + ${f(C.font[0])}) / ${f(C.font[0] - C.font[1])}, 0.0, 1.0);
  under *= 2.0 - under;
  float over = 1.0 - smoothstep(${f(C.hood[0])}, ${f(C.hood[1])}, d.y);
  vec2 across = max(abs(d.xz), vec2(1e-3));
  float bars = smoothstep(${f(C.tubes)} * (1.0 - uCage.y), ${f(C.tubes)} * (1.0 + uCage.y), across.y / across.x); // its tubes stand to its left and right
  float wires = smoothstep(0.0, ${f(C.wire)}, across.x / across.y); // and a wire before and behind
  float lets = mix(${f(C.lets.under)}, 1.0, under) * mix(${f(C.lets.over)}, 1.0, over) * mix(${f(C.lets.bars)}, 1.0, bars) * mix(${f(C.lets.wires)}, 1.0, wires);
  return vec2(mix(1.0, lets, uCage.x), (1.0 - under) * uCage.x);
}
`;

export const LANTERN_CAST_GLSL = /* glsl */ `${LANTERN_CAGE_GLSL}
uniform vec4 uCastLegs[${CAST_JOINTS}]; // his hip, knee and ankle, the right and then the left: where, and how thick

// ...and what comes past his legs: two bones to each, a soft edge the softer the farther behind them, and gone a few metres on.
float legsLet(vec3 from, vec3 to) {
  vec3 ray = to - from;
  float far = length(ray), fades = uCage.z * (1.0 - smoothstep(${f(C.legs.from)}, ${f(C.legs.gone)}, far));
  if (fades <= 0.004) return 1.0;
  vec3 w = ray / max(far, 1e-3);
  float lets = 1.0;
  for (int k = 0; k < ${CAST_JOINTS - 1}; k++) {
    if (k == ${CAST_JOINTS / 2 - 1}) continue; // (from one leg to the other there is no bone)
    vec4 a = uCastLegs[k], b = uCastLegs[k + 1];
    vec3 u = b.xyz - a.xyz, r = a.xyz - from; // the nearest the ray comes to the bone: \`s\` along that, \`t\` along the ray
    float uu = max(dot(u, u), 1e-5), uw = dot(u, w), ur = dot(u, r), wr = dot(w, r);
    float s = clamp((uw * wr - ur) / max(uu - uw * uw, 1e-4), 0.0, 1.0);
    float t = clamp(wr + s * uw, 0.0, far);
    s = clamp((t * uw - ur) / uu, 0.0, 1.0);
    float aside = length(r + u * s - w * t), thick = mix(a.w, b.w, s), behind = far - t;
    float soft = ${f(C.legs.soft[0])} + ${f(C.legs.soft[1])} * behind;
    lets *= mix(1.0, smoothstep(thick - soft, thick + soft, aside), smoothstep(0.0, 0.05, behind));
  }
  return 1.0 - fades * (1.0 - lets);
}

// Both together, at a point of the world.
float lanternCast(vec3 wp) {
  return cageLets(wp - uLanternPos).x * legsLet(uLanternPos, wp);
}
`;

/** What the world's shader alone needs of an oil: the colour of the light that comes down through it, and how the light of what it paints on a wall is given (shaders/lanternMarch.ts). */
export const LANTERN_PAINT_GLSL = /* glsl */ `
uniform vec3 uFontGlow; // the colour of what comes down through the oil

// Light that says something says it as plainly on black boards as on snow: how many times more of it \`ground\` is given, that it shows there as well.
float evened(vec3 ground) { return min(${f(K.evens[1])}, ${f(K.evens[0])} / max(dot(ground, vec3(0.2126, 0.7152, 0.0722)), 0.02)); }
vec3 paintOn(vec3 ground) { return mix(vec3(evened(ground)), ${f(K.evens[0])} / max(ground, vec3(0.05)), 0.7); } // (paint has a colour of its own: the most of it whatever it lies on)
`;
