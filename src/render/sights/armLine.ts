/**
 * How an arm out of the deep holds itself (2026-12-31; docs/HORIZON.md; it was one bent cone, that grew out of the water like a plant). It is as long as
 * it is, and slides up out of the sea with its tip rolled tight; the roll comes undone as it rises, from its root on; it stands and feels about, a slow wave
 * going up it and its tip closing and opening; and it goes: drawn under, or let fall along the water and dragged down after. Its line is told by how
 * far each of its places is from the tip, so no part of it stretches. Pure.
 */

export type ArmEnd = 'sink' | 'fall';

export interface ArmLife {
  length: number; // metres, whole
  up: number; // seconds it takes to come up
  hold: number; // seconds it stands
  end: ArmEnd;
  seed: number;
  lean: number; // radians it leans as it stands
}

export const ARM = { rings: 40, fall: 1.15, lie: 1.3, drag: 3.4, sink: 3.6, root: 2.4 } as const;

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
const smooth = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));

/** Seconds from its first showing to the last of it. */
export const armTime = (a: ArmLife): number => a.up + a.hold + (a.end === 'fall' ? ARM.fall + ARM.lie + ARM.drag : ARM.sink);

export interface ArmState {
  out: number; // the share of it that is out of the water
  roll: number; // 0..1: how tight its tip is rolled
  fallen: number; // 0..1: how far it has gone over (1: along the water)
  struck: number; // seconds since it met the water in falling (negative: it has not)
}

export function armState(a: ArmLife, age: number): ArmState {
  const t = age - a.up - a.hold;
  const rise = smooth(age / a.up) * 0.86 + 0.14 * smooth((age - a.up * 0.7) / (a.up * 0.6)); // the last of it comes after the rest has settled
  const breathe = 0.02 * Math.sin(age * 0.9 + a.seed);
  const undone = smooth((age - a.up * 0.45) / (a.up * 0.95));
  const feel = 0.24 + 0.2 * Math.sin(age * 0.62 + a.seed * 2.1) + 0.12 * Math.sin(age * 1.37 + a.seed);
  const roll = 1 + (feel - 1) * undone;
  if (age <= 0) return { out: 0, roll: 1, fallen: 0, struck: -1 };
  if (t <= 0) return { out: clamp(rise + breathe * undone), roll, fallen: 0, struck: -1 };
  if (a.end === 'fall') {
    const over = clamp(t / ARM.fall) ** 2.2; // it goes as a tree does, slowly and then all at once
    const drag = smooth((t - ARM.fall - ARM.lie) / ARM.drag);
    return { out: clamp(rise + breathe) * (1 - drag), roll: roll + (0.04 - roll) * smooth(t / ARM.fall), fallen: over, struck: t - ARM.fall };
  }
  const k = clamp(t / ARM.sink);
  return { out: clamp(rise + breathe) * (1 - k * k * (1.6 - 0.6 * k)), roll: roll + (0.75 - roll) * smooth(t / 1.4), fallen: 0, struck: -1 };
}

/** The frame of one place of it: where it is, the way it runs, and the way its suckers face (each three numbers, y up, leaning toward +x). */
export const FRAME = 9;

/** Writes the frames of its `rings + 1` places, root to tip, into `out`, `age` seconds after it began; its foot is at the origin, on the water. */
export function armLine(a: ArmLife, age: number, out: Float32Array, rings: number = ARM.rings): ArmState {
  const s = armState(a, age);
  const above = Math.max(0.01, a.length * s.out);
  const whole = a.length + ARM.root;
  const ds = whole / rings;
  let [x, y, z] = [0, above - whole, 0];
  const curled = a.length * 0.52;
  const sway = a.lean + 0.13 * Math.sin(age * 0.47 + a.seed) + 0.06 * Math.sin(age * 1.13 + a.seed * 3.3);
  const lie = 1.52 * s.fallen;
  for (let i = 0; i <= rings; i++) {
    const m = whole - i * ds; // metres from its tip
    const u = clamp(1 - m / above); // 0 at the water, 1 at the tip
    const stands = sway * (0.3 + 0.95 * u) * smooth(u * 5) + 0.36 * u * Math.sin(6.1 * u - age * 1.35 + a.seed * 3.1);
    const tip = Math.max(0, 1 - m / curled);
    const roll = (1.1 + 7.6 * s.roll) * tip ** (1.7 + 0.5 * s.roll);
    const lies = s.fallen * smooth(u * 8);
    const along = lie * smooth(u * 8) + lies * (0.12 * Math.sin(9 * u - age * 3 + a.seed) * u + Math.min(0.5, Math.max(-0.4, (y - 0.35) * 0.35))); // over at its root, and then along the water, neither in it nor over it
    const over = stands * (1 - s.fallen) + along + roll * (1 - 0.8 * s.fallen);
    const side = (0.34 * u * Math.sin(4.2 * u - age * 0.93 + a.seed * 5.3) + 0.2 * tip * Math.sin(age * 0.71 + a.seed * 1.9)) * (1 - 0.6 * s.fallen);
    const [so, co, ss, cs] = [Math.sin(over), Math.cos(over), Math.sin(side), Math.cos(side)];
    out.set([x, y, z, so * cs, co * cs, ss, co, -so, 0], i * FRAME); // (its suckers are on the side it closes toward)
    x += so * cs * ds;
    y += co * cs * ds;
    z += ss * ds;
  }
  return s;
}

/** How thick it is `m` metres from its tip, for a root `thick` through (radii): drawn out long, and never quite a point. */
export const armThick = (m: number, length: number, thick: number): number => thick * (0.035 + 0.965 * Math.min(1.1, m / length) ** 0.86);
