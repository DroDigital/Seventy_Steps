/**
 * How a man's coat is cut (2027-01-01): a back of one smooth cloth from collar to hem is a sack. A tailor makes it of two halves, sewn together down the middle; under the waist they are not sewn
 * but lie one over the other, and from the armholes the cloth is drawn a little toward that seam. It is found at each pixel by where the cloth was when the coat was made (`vBind`), so it is as
 * sharp as the lens is near, and goes with the cloth however that lies. For shaders/playerShade.ts `FIGURE_WOOL`; needs `reliefGradient` (shaders/relief.ts).
 */

const N = (x: number): string => x.toFixed(5);

/** Metres: how wide and how deep the furrow of a seam is; how far beside it the cloth stands up where it is turned in, how wide and how high; one stitch to the next, and the share of that height each draws it down by; how high the one half lies
 *  over the other where they are open. */
const SEAM = { wide: 0.0021, deep: 0.0012, beside: 0.0075, stands: 0.0052, high: 0.0009, stitch: 0.019, drawn: 0.16, lap: 0.0032 } as const;
/** What is drawn from an armhole to the seam: how high over the floor it begins and how far down it goes to the middle; how far from one fold to the next, and how high they are; metres. */
const DRAWN = { from: 1.335, falls: 0.1, next: 0.074, high: 0.0042, aside: 0.19 } as const;

export const COAT_SEAM = /* glsl */ `
uniform vec2 uBackSeam; // as the coat was made: how high under the collar its back's seam begins, and how high it ends and is left open; metres (0: it has none)

// How the cloth of a coat's back leans there (xy, by what it was made in: to the left, up), and how much darker it is (z).
vec3 coatSeam(vec3 bx, vec3 by) {
  if (uBackSeam.x <= 0.0 || vBind.z > -0.03) return vec3(0.0);
  float y = vBind.y;
  float along = 1.0 - smoothstep(uBackSeam.x - 0.015, uBackSeam.x, y);
  float open = 1.0 - smoothstep(uBackSeam.y - 0.006, uBackSeam.y, y);
  float d = vBind.x - 0.0012 * sin(y * 21.0) - 0.0003 * sin(y * 131.0 + 2.0); // (no needle goes quite straight, and no cloth lies so)
  float seen = length(vec2(bx.x, by.x)); // (what is finer than a pixel is as wide as one, and as much fainter)
  float wide = max(${N(SEAM.wide)}, seen), much = ${N(SEAM.wide)} / wide;
  float in1 = exp(-d * d / (wide * wide));
  vec3 cut = vec3(0.0);
  // the two edges are turned in: a furrow, and the cloth stands up a little on either side of it, more here and less there
  float sides = abs(d) - ${N(SEAM.beside)};
  float pucker = sin(y * ${N((2 * Math.PI) / SEAM.stitch)} + 1.7 * sin(y * 23.0));
  float up = exp(-sides * sides / ${N(SEAM.stands * SEAM.stands)});
  cut.x += 2.0 * d / (wide * wide) * ${N(SEAM.deep)} * in1 * much * (1.0 - open);
  cut.x += -2.0 * sides * sign(d) / ${N(SEAM.stands * SEAM.stands)} * ${N(SEAM.high)} * up * (1.0 + ${N(SEAM.drawn)} * pucker);
  cut.y += ${N((SEAM.high * SEAM.drawn * 2 * Math.PI) / SEAM.stitch)} * cos(y * ${N((2 * Math.PI) / SEAM.stitch)} + 1.7 * sin(y * 23.0)) * up;
  cut.z -= 0.28 * in1 * much * (1.0 - open);
  // open: the left half lies over the right, and its edge keeps the light from what is under it
  float edge = exp(-d * d / (wide * wide * 1.6));
  cut.x += open * ${N(SEAM.lap)} / (wide * 2.24) * edge * much;
  cut.z -= open * (0.5 * edge * much + 0.4 * step(d, 0.0) * exp(d / 0.0055));
  // drawn from the armholes: a few soft folds, no two alike, that go out before they are at the seam
  float s = d < 0.0 ? -1.0 : 1.0;
  float aside = abs(d) / ${N(DRAWN.aside)};
  float q = y - ${N(DRAWN.from)} + ${N(DRAWN.falls)} * (1.0 - aside) * (1.0 - aside) + 0.012 * sin(aside * 5.0 + s * 1.3);
  float turn = (q + 0.016 * sin(q * 31.0 + s * 2.1)) * ${N((2 * Math.PI) / DRAWN.next)} + s * 0.9;
  float there = smoothstep(0.1, 0.55, aside) * (1.0 - smoothstep(0.95, 1.2, aside)) * exp(-(q + 0.07) * (q + 0.07) / 0.0115) * (0.75 + 0.25 * sin(q * 19.0 - s));
  float leans = ${N((DRAWN.high * 2 * Math.PI) / DRAWN.next)} * cos(turn) * there;
  cut.y += leans;
  cut.x += leans * -2.0 * ${N(DRAWN.falls / DRAWN.aside)} * (1.0 - aside) * s;
  cut.z += 0.1 * sin(turn) * there;
  return cut * along;
}
`;
