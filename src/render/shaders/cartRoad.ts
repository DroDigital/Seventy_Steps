/**
 * A road of earth that carts have worn (2027-01-01; docs/GROUNDS.md): said once, for the pixels (shaders/world.ts) and for the points of the near field
 * (shaders/displace.ts). On such a road the second ground's share in the vertices tells how far its middle is (world/regionPlan.ts `roadWay`: 1 upon it,
 * 0 at `reach`), and this tells from it what lies there: two ruts as far apart as a cart's wheels, pressed down and smooth, now and then an older pair
 * beside them, the mud they pushed up along their sides, the land's own growth left standing between them, and the water that stays in them in stretches
 * long after the rain. Which roads: `uRoad.w` over 1 (MATERIAL.cart in data/fxTuning.ts has the numbers).
 */
import { MATERIAL } from '../../data/fxTuning';

const C = MATERIAL.cart;
const f = (x: number): string => x.toFixed(4);

/** Needs vnoise and the uniform uRoad. */
export const CART_ROAD_GLSL = /* glsl */ `
// how much of the road lies where its vertices say \`splat\`: that itself, but on a cart road, whose vertices tell how far its middle is
float roadHere(float splat) {
  return uRoad.w > 1.0 ? clamp((${f(C.half + 1)} - (1.0 - splat) * ${f(C.reach)}) * 0.5, 0.0, 1.0) : splat;
}
float roadRagged() { return uRoad.w > 1.0 ? uRoad.w - 1.0 : uRoad.w; }

// a rut's own form, \`x\` half-breadths from its middle: how deep (1 its floor, under 0 what was pushed up beside it), and how fast that changes
vec2 rutForm(float x) {
  float t = clamp((abs(x) - ${f(C.floor)}) / ${f(1 - C.floor)}, 0.0, 1.0), y = clamp((abs(x) - 1.35) / 0.55, -1.0, 1.0), up = 1.0 - y * y;
  return vec2(1.0 - t * t * (3.0 - 2.0 * t) - ${f(C.lip)} * up * up, (-6.0 * t * (1.0 - t) / ${f(1 - C.floor)} + ${f(C.lip)} * 4.0 * y * up / 0.55) * sign(x));
}

struct Cart {
  float deep; // how deep in a rut, 0..1 (under 0: on its lip)
  float slope; // and how that changes, a metre further from the middle
  float crown; // how much of the land's own ground is left here, between the ruts
  float water; // how high water stands in the ruts here, rain or no rain
};
// a cart road at \`p\`, \`whole\` how much of it is this realm's own (it is worn so no more where another realm's road takes over)
Cart cartAt(vec2 p, float splat, float whole) {
  float d = (1.0 - splat) * ${f(C.reach)} + ${f(C.wander)} * (0.7 * vnoise(p * 0.31 + 19.0) + 0.3 * vnoise(p * 1.3 + 3.0) - 0.5);
  float crumb = vnoise(p * 3.9 + 41.0);
  d += ${f(C.crumbles)} * (crumb + 0.5 * vnoise(p * 11.0 + 23.0) - 0.75); // its brink has fallen in here and stands there, by a hand's breadth: it was one ruled line down the road
  float worn = mix(0.55, 1.0, vnoise(p * 0.45 + 31.0)) * (0.82 + 0.36 * crumb) * whole;
  float older = smoothstep(0.5, 0.64, vnoise(p * 0.19 + 71.0)) * 0.6 * whole;
  vec2 a = rutForm((d - ${f(C.gauge)}) / ${f(C.rut)}) * worn, b = rutForm((d - ${f(C.gauge + C.older)}) / ${f(C.rut * 0.8)}) * older;
  vec2 g = a.x > b.x ? a : b;
  float grown = smoothstep(0.34, 0.56, 0.75 * vnoise(p * 0.5 + 7.0) + 0.25 * vnoise(p * 2.3 + 1.0));
  float crown = uRoad.x * grown * (1.0 - smoothstep(${f(C.crown[0])}, ${f(C.crown[1])}, d + 0.16 * (vnoise(p * 3.7 + 5.0) - 0.5)));
  float water = uRoad.z * ${f(C.water)} * smoothstep(0.4, 0.62, 0.7 * vnoise(p * 0.17 + 55.0) + 0.3 * vnoise(p * 0.8 + 12.0)) * whole;
  return Cart(g.x, g.y / ${f(C.rut)}, crown, water);
}
`;
