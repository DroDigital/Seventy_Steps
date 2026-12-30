import sys
def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        n=s.count(a)
        if n!=1: print('!!',path,n,repr(a[:90])); sys.exit(1)
        s=s.replace(a,b)
    open(path,'w').write(s)

sub('src/render/deep/figures.ts', [
("""import { SEVENTY, SIGN, STEP } from './seventy';
""","""import { ROOT, SEVENTY, SIGN, STEP } from './seventy';
"""),
("""  /** How far along the figure from its root each stands (0..1). */
  readonly along: readonly number[];
  /** The root, where all of them set out. */
  readonly root: Point;
}
""","""  /** How far along the figure from its root each stands (0..1). */
  readonly along: readonly number[];
  /** Where on its way (0..1) the light before it on its stroke stands: from there to its own place a thread of light is seen once both do (1: there is none). */
  readonly before: readonly number[];
  /** The root, where all of them set out, and the figure's foot. */
  readonly root: Point;
  /** How high it reaches (y). */
  readonly top: number;
}
"""),
("""export const THE_SIGN: Figure = (() => {
  const root = { x: 0, y: 15 * STEP };
  return {
    root,
    along: SIGN.map((p) => p.along),
    ways: SIGN.map((p) => {
      const joint = { x: 0, y: p.joint };
      const stem = p.joint < root.y - 0.01 ? [root, ...line(root, joint)] : [root];
      return p.x === 0 ? stem : [...stem, ...line(joint, p)];
    }),
  };
})();
""","""export const THE_SIGN: Figure = (() => {
  const root = { x: 0, y: ROOT };
  const ways = SIGN.map((p) => {
    const joint = { x: 0, y: p.joint };
    const stem = p.joint < root.y - 0.01 ? [root, ...line(root, joint)] : [root];
    return p.x === 0 ? stem : [...stem, ...line(joint, p)];
  });
  return { root, ways, along: SIGN.map((p) => p.along), before: ways.map((way) => (way.length > 1 ? 1 - 1 / (way.length - 1) : 1)), top: Math.min(...SIGN.map((p) => p.y)) };
})();
"""),
("""  return {
    root,
    along: share,
    ways: share.map((k, i) => {
      const side = sides[i % 2]!;
      const way = side.slice(0, Math.max(2, Math.round(k * (side.length - 1)) + 1));
      return way.filter((_, j) => j % 3 === 0 || j === way.length - 1);
    }),
  };
}
""","""  return {
    root,
    top: Math.min(...corners.map((p) => p.y)),
    along: share,
    before: share.map((k, i) => (i < 2 ? 0 : share[i - 2]! / k)),
    ways: share.map((k, i) => {
      const side = sides[i % 2]!;
      const way = side.slice(0, Math.max(2, Math.round(k * (side.length - 1)) + 1));
      return way.filter((_, j) => j % 3 === 0 || j === way.length - 1);
    }),
  };
}

/** How large a figure may stand, its foot on the line that all of them have it on and its top so far down the picture (`h`: its rows). */
const CLEAR = 0.07;
export const mostOf = (figure: Figure, h: number): number => (h * (FOOT - CLEAR)) / (figure.root.y - figure.top);
"""),
("""import { ROOT, SEVENTY, SIGN, STEP } from './seventy';
""","""import { FOOT, ROOT, SEVENTY, SIGN, STEP } from './seventy';
"""),
])
