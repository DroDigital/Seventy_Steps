import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:90])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/render/deep/seventy.ts', [
("""/** A light's place in the sign: from its middle, in the picture's pixels (y down), how far along the sign from its root (0 to 1), and where its stroke leaves the stem. */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly along: number;
  readonly joint: number;
}

/** Between two lights, in the picture's pixels; and how far down the picture the sign's middle stands. */
export const STEP = 8 / 3;
export const SIGN_AT = 0.44;

/** The sign, light by light, in the order they come: up the stem from its root, out along each pair of branches as it is reached. */
export const SIGN: readonly Place[] = (() => {
  const out: { x: number; y: number; d: number; side: number; joint: number }[] = [];
  const line = (from: number, angle: number, start: number, end: number): void => {
    for (let s = start; s <= end; s++) {
      const y = (15 - from - Math.cos(angle) * s) * STEP;
      out.push({ x: Math.sin(angle) * s * STEP, y, d: from + s, side: angle, joint: angle ? (15 - from) * STEP : y });
    }
  };
  line(0, 0, 0, 29); // the stem
  line(10, -0.8, 1, 9); // the lower pair
  line(10, 0.8, 1, 9);
  line(19, -0.65, 1, 11); // the upper pair
  line(19, 0.65, 1, 11);
  out.sort((a, b) => a.d - b.d || a.side - b.side);
  return out.map(({ x, y, d, joint }) => ({ x, y, along: d / 30, joint }));
})();
""","""/** A light's place in the sign: from its middle, in the picture's pixels (y down), how far along the sign from its root (0 to 1), where its stroke leaves the stem, and which light is before it on that (-1: it is the root). */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly along: number;
  readonly joint: number;
  readonly before: number;
}

/** Between two lights, in the picture's pixels; and from the sign's middle down to its root. */
export const STEP = 10 / 3;
export const ROOT = 15 * STEP;
/** How far down the picture (shares of its height) all that stands in the dark has its foot, the sign's root among it: close over the place's name (ui/veilWords.ts). And where the water's own middle is, which we go toward, and sink down. */
export const FOOT = 0.572;
export const SIGN_AT = 0.44;

/** The sign, light by light, in the order they come: up the stem from its root, out along each pair of branches as it is reached. */
export const SIGN: readonly Place[] = (() => {
  interface Light { x: number; y: number; d: number; side: number; joint: number; prior: Light | null }
  const out: Light[] = [];
  const line = (from: number, angle: number, start: number, end: number, joins: Light | null): void => {
    let prior = joins;
    for (let s = start; s <= end; s++) {
      const y = (15 - from - Math.cos(angle) * s) * STEP;
      out.push((prior = { x: Math.sin(angle) * s * STEP, y, d: from + s, side: angle, joint: angle ? (15 - from) * STEP : y, prior }));
    }
  };
  line(0, 0, 0, 29, null); // the stem
  const [low, high] = [out[10]!, out[19]!];
  line(10, -0.8, 1, 9, low); // the lower pair
  line(10, 0.8, 1, 9, low);
  line(19, -0.65, 1, 11, high); // the upper pair
  line(19, 0.65, 1, 11, high);
  out.sort((a, b) => a.d - b.d || a.side - b.side);
  return out.map(({ x, y, d, joint, prior }) => ({ x, y, along: d / 30, joint, before: prior ? out.indexOf(prior) : -1 }));
})();
"""),
("""/** The sign bends in the slow water as a frond does, from its root: how far aside a light at `along` is carried at `t` (pixels). */""",
"""/** Between two lights that stand, a thread of light: so many points of it, and how bright each is against the light it leads to. */
export const THREAD = { points: 2, bright: 0.24 } as const;

/** The sign bends in the slow water as a frond does, from its root: how far aside a light at `along` is carried at `t` (pixels). */"""),
("""  into.fill(0);
  const [cx, cy] = [w / 2, h * SIGN_AT - sunk];
  const way = below ? UP : DOWN;
  for (let i = 0; i < SEVENTY; i++) {
    const age = since[i];
    if (!(age >= 0)) continue;
    const { x, y, along } = SIGN[i];
    const [r1, r2, r3, r4] = [hash2(i, 1, 70), hash2(i, 2, 70), hash2(i, 3, 70), hash2(i, 4, 70)];
    const home = (s: number): [number, number] => calm ? [cx + x, cy + y] : [cx + x + (r1 - 0.5) * 1.1 + sway(along, s) + 0.45 * Math.sin(s * (1.1 + r2) + i), cy + y + (r2 - 0.5) * 1.1 + 0.4 * Math.sin(s * (0.9 + r1) + i * 2.1)];
    const lands = age - FALL;
""","""  into.fill(0);
  const [cx, cy] = [w / 2, h * FOOT - ROOT - sunk];
  const way = below ? UP : DOWN;
  /** Where light `n` stands at `t`. */
  const stands = (n: number): [number, number] => {
    const { x, y, along } = SIGN[n];
    if (calm) return [cx + x, cy + y];
    const [r1, r2] = [hash2(n, 1, 70), hash2(n, 2, 70)];
    return [cx + x + (r1 - 0.5) * 1.1 + sway(along, t) + 0.45 * Math.sin(t * (1.1 + r2) + n), cy + y + (r2 - 0.5) * 1.1 + 0.4 * Math.sin(t * (0.9 + r1) + n * 2.1)];
  };
  for (let i = 0; i < SEVENTY; i++) {
    const age = since[i];
    if (!(age >= 0)) continue;
    const { x, before } = SIGN[i];
    const [r1, r2, r3, r4] = [hash2(i, 1, 70), hash2(i, 2, 70), hash2(i, 3, 70), hash2(i, 4, 70)];
    const lands = age - FALL;
"""),
("""    const goal = swim?.to[i];
    if (!goal || calm) {
      const gone = goal ? clamp((swim!.seconds - goal.at + 0.5) / 0.5) : 0;
      if (calm || lands >= 0) put(0, ...home(t), (calm ? clamp(age / FALL) * glimmer : rest) * (1 - gone));
      else { // it comes with the snow, slower as it nears, and brighter
        const left = 1 - age / FALL;
        const [hx, hy] = home(t);
""","""    const goal = swim?.to[i];
    const [hx, hy] = stands(i);
    if (before >= 0) { // the thread between it and the one before it, once both stand; as they leave for the letters it goes first
      const held = clamp((Math.min(age, since[before]) - FALL) / 0.5) * (swim ? clamp(1 - swim.seconds / 0.3) : 1) * glimmer * THREAD.bright;
      const [bx, by] = held > 0 ? stands(before) : [0, 0];
      for (let n = 1; held > 0 && n <= THREAD.points; n++) put(n, hx + ((bx - hx) * n) / (THREAD.points + 1), hy + ((by - hy) * n) / (THREAD.points + 1), held);
    }
    if (!goal || calm) {
      const gone = goal ? clamp((swim!.seconds - goal.at + 0.5) / 0.5) : 0;
      if (calm || lands >= 0) put(0, hx, hy, (calm ? clamp(age / FALL) * glimmer : rest) * (1 - gone));
      else { // it comes with the snow, slower as it nears, and brighter
        const left = 1 - age / FALL;
"""),
("""    const out = Math.max(0, goal.at - SWIM * (0.86 + 0.28 * r1)); // (not one leaves before the menu opens)
    const [sx, sy] = home(t);
    const side = r2 < 0.5 ? -1 : 1;
    const [ax, ay] = [sx + side * (14 + 34 * r3) + x * 0.6, sy + (r4 - 0.62) * 54];
""","""    const out = Math.max(0, goal.at - SWIM * (0.86 + 0.28 * r1)); // (not one leaves before the menu opens)
    const side = r2 < 0.5 ? -1 : 1;
    const [ax, ay] = [hx + side * (14 + 34 * r3) + x * 0.6, hy + (r4 - 0.62) * 54];
"""),
("""      put(n, a * sx + b * ax + c * bx + d * goal.x, a * sy + b * ay + c * by + d * goal.y,""",
"""      put(n, a * hx + b * ax + c * bx + d * goal.x, a * hy + b * ay + c * by + d * goal.y,"""),
])
