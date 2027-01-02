/**
 * The bulk of the lantern at his belt, for what it hangs against (2026-12-31; docs/LANTERN.md "On his coat"): how thick it is so far down from its pivot, whichever way it is turned on its
 * chain (its brass is no rounder than this, so that nothing trembles as it turns), and the hollow it presses in the cloth. Wool does not close about a thing: beside the lantern it leaves its
 * inner side in a wide curve, and is never past it. The cloth's nodes are kept out of that hollow (coatCloth.ts), and then, as it is drawn, every point of the skirt is (`HOLLOW_VERT`,
 * shaders/looseCoat.ts): between its nodes the wool stands up to two centimetres out from them, and the brass stood in it by as much. Pure: no Three.js.
 */

/** Metres down from the pivot, and how far from its middle it reaches there: from the shoulders of its bail to the foot of its tank (public/lantern/lantern.s7m). */
export const LANTERN_BULK: readonly (readonly [down: number, reach: number])[] = [
  [0.03, 0], [0.05, 0.034], [0.08, 0.06], [0.12, 0.067], [0.16, 0.069], [0.25, 0.0735], [0.28, 0.071], [0.3, 0.063], [0.36, 0.062],
];
/** How much sooner the cloth may come in over its bail and under its foot, a metre: it lies over its edges, and is not cut by them. */
const [OVER, BELOW] = [2.2, 1];
/** Metres: how wide the hollow is curved. Every section of the lantern lies within it (a round of 6 cm the closest). */
export const HOLLOW = 0.068;

/** How far from its middle it reaches, `down` metres from its pivot: less than nothing past its ends. */
export function bulkAt(down: number): number {
  const last = LANTERN_BULK.length - 1;
  if (down <= LANTERN_BULK[0][0]) return LANTERN_BULK[0][1] - (LANTERN_BULK[0][0] - down) * OVER;
  if (down >= LANTERN_BULK[last][0]) return LANTERN_BULK[last][1] - (down - LANTERN_BULK[last][0]) * BELOW;
  let i = 1;
  while (down > LANTERN_BULK[i][0]) i++;
  const [a, b] = [LANTERN_BULK[i - 1], LANTERN_BULK[i]];
  return a[1] + ((b[1] - a[1]) * (down - a[0])) / (b[0] - a[0]);
}

/** Numbers that say how it hangs: its pivot; the way it hangs from there; and which way is outward, square to that. */
export const HANGS = 9;

/** How deep a point of the cloth is in the hollow, metres, or less than nothing outside it: it leaves it straight inward, against the lantern's way outward. `clear`: how much is kept between them. */
export function inHollow(hangs: ArrayLike<number>, x: number, y: number, z: number, clear: number): number {
  const px = x - hangs[0], py = y - hangs[1], pz = z - hangs[2];
  const [dx, dy, dz, ox, oy, oz] = [hangs[3], hangs[4], hangs[5], hangs[6], hangs[7], hangs[8]];
  const ahead = px * (dy * oz - dz * oy) + py * (dz * ox - dx * oz) + pz * (dx * oy - dy * ox);
  if (ahead > 0.25 || ahead < -0.25) return -1;
  const down = px * dx + py * dy + pz * dz;
  if (down < -0.05 || down > 0.55) return -1;
  return px * ox + py * oy + pz * oz + bulkAt(down) + clear - (ahead * ahead) / (2 * HOLLOW);
}

/** What is drawn of the skirt keeps so clear of it, metres, and how far in it is still put, right through its thickness: what lies deeper than that is well past its other side, was flung there, and comes back by itself. */
export const PRESSED = { clear: 0.004, lining: 0.004, most: [0.2, 0.3] } as const;

/** How far a point of the drawn skirt is put in, metres, where it is `deep` in the hollow. */
export function pressedBy(deep: number): number {
  if (deep <= 0) return 0;
  const t = Math.min(1, Math.max(0, (deep - PRESSED.most[0]) / (PRESSED.most[1] - PRESSED.most[0])));
  return deep * (1 - t * t * (3 - 2 * t));
}

/** Where that leaves a point (x, y, z), changed in place. `lies`: 1 on the face of the skirt, half of that in its lining and a quarter in the breeches under it, which each go in a little further; 0 on what the lantern does not press. As the vertex stage has it. */
export function pressIn(hangs: ArrayLike<number>, p: [number, number, number], lies: number): void {
  if (lies <= 0) return;
  const by = pressedBy(inHollow(hangs, p[0], p[1], p[2], PRESSED.clear + PRESSED.lining * 2 * (1 - lies)));
  for (let x = 0; x < 3; x++) p[x] -= hangs[6 + x] * by;
}

const n = (v: number): string => v.toFixed(5);
/** `bulkAt` as one sum: each length of it adds its own slope. */
const bulk = LANTERN_BULK.slice(1).map(([down, reach], i) => {
  const [from, was] = LANTERN_BULK[i];
  return ` + ${n((reach - was) / (down - from))} * clamp(down - ${n(from)}, 0.0, ${n(down - from)})`;
});
const [first, foot] = [LANTERN_BULK[0], LANTERN_BULK[LANTERN_BULK.length - 1]];

/** The same for the vertex stage: `hollowed` puts a point of the skirt in. How the lantern hangs is in the first three texels of the row of his joints (render/figureBones.ts), in his own frame; a fourth number of the first says whether it does. */
export const HOLLOW_VERT = /* glsl */ `
vec3 hollowed(vec3 at, float lies) {
  vec4 pivot = texelFetch(uBones, ivec2(0, 0), 0);
  if (lies <= 0.0 || pivot.w < 0.5) return at;
  vec3 hangs = texelFetch(uBones, ivec2(1, 0), 0).xyz, outward = texelFetch(uBones, ivec2(2, 0), 0).xyz, p = at - pivot.xyz;
  float down = dot(p, hangs), ahead = dot(p, cross(hangs, outward));
  if (abs(ahead) > 0.25 || down < -0.05 || down > 0.55) return at;
  float reach = ${n(first[1])} - ${n(OVER)} * max(${n(first[0])} - down, 0.0)${bulk.join('')} - ${n(BELOW)} * max(down - ${n(foot[0])}, 0.0);
  float deep = dot(p, outward) + reach + ${n(PRESSED.clear)} + ${n(PRESSED.lining * 2)} * (1.0 - lies) - ahead * ahead / ${n(2 * HOLLOW)};
  return at - outward * max(deep, 0.0) * (1.0 - smoothstep(${n(PRESSED.most[0])}, ${n(PRESSED.most[1])}, deep));
}
`;
