/**
 * The courses of what goes by out on the sea (2026-12-31; docs/HORIZON.md): each a line over the water told by the seconds since it began, about
 * a place `off` metres before whoever watches, in their own bearings (`x` to their right, `z` away from them, metres), its height over the sea, the way its bows
 * point (radians from away, toward the right) and how much of it is there. Pure.
 */

export interface Sailing { x: number; y: number; z: number; heading: number; pitch: number; roll: number; there: number }

const clamp = (x: number): number => Math.min(1, Math.max(0, x));
export const ease = (x: number): number => clamp(x) ** 2 * (3 - 2 * clamp(x));
const fades = (age: number, whole: number, into: number, away: number): number => ease(age / into) * ease((whole - age) / away);

/** A place on it and the way on, from a function of the seconds: bows along its own line. */
function along(f: (t: number) => readonly [number, number, number], age: number): Pick<Sailing, 'x' | 'y' | 'z' | 'heading' | 'pitch'> {
  const [a, b] = [f(age - 0.25), f(age + 0.25)];
  const [x, y, z] = f(age);
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  return { x, y, z, heading: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}

export const WHITE_SHIP = { whole: 158, near: 205, far: 575, turns: 60, stays: 40, bridge: [58, 96] as const } as const;

/** Out of the south and to a stand before the shore, broadside; there a while; and away again. `side`: 1 or -1, the hand it goes off to. */
export function whiteShip(age: number, side: number): Sailing {
  const W = WHITE_SHIP;
  const f = (t: number): readonly [number, number, number] => { // three legs, each eased into the next: the coming, the standing (it never quite stops), the going
    const come = Math.max(0, 1 - t / W.turns) ** 2;
    const gone = Math.max(0, t - W.turns - W.stays);
    return [side * (-120 * come + 1.15 * (t - W.turns) + 0.03 * gone * gone), 0, W.near + (W.far - W.near) * come + 0.0012 * gone ** 3];
  };
  const s = along(f, age);
  return { ...s, roll: 0.022 * Math.sin(age * 0.55), pitch: 0.012 * Math.sin(age * 0.43 + 1), y: 0.35 * Math.sin(age * 0.5), there: fades(age, W.whole, 9, 26) };
}
/** How much of its bridge of moonbeams lies on the water. */
export const bridgeLit = (age: number): number => ease((age - WHITE_SHIP.bridge[0]) / 9) * ease((WHITE_SHIP.bridge[1] - age) / 7);

export const GALLEYS = { whole: 128, count: 3, apart: 12.5, near: 235, lift: 34 } as const;

/** One of the galleys that go out to where the sea meets the sky and on up into it; `k`: which of them, one behind another. */
export function galley(age: number, k: number, side: number): Sailing {
  const G = GALLEYS;
  const t0 = age - k * G.apart;
  const f = (t: number): readonly [number, number, number] => {
    const up = Math.max(0, t - G.lift);
    const climb = up < 16 ? (up * up) / 32 : up - 8; // the bows come up slowly, and then it climbs as steadily as it sailed
    return [side * (-250 + 6.1 * t + 0.4 * climb), climb * 2.7, G.near + 0.9 * t + climb * 3.4 + 26 * Math.sin(t * 0.021 + k)];
  };
  const s = along(f, t0);
  const swell = 1 - ease((t0 - G.lift) / 10);
  return { ...s, y: s.y + 0.45 * swell * Math.sin(age * 0.8 + k * 2), pitch: s.pitch + 0.02 * Math.sin(age * 0.7 + k), roll: (0.03 + 0.02 * swell) * Math.sin(age * 0.6 + k * 1.7), there: fades(t0, G.whole - 2 * G.apart, 8, 20) };
}

export const BLACK_GALLEY = { whole: 74, near: 190, pace: 7.6 } as const;

/** The black galley: straight on, too fast, and level as if there were no sea. */
export function blackGalley(age: number, side: number): Sailing {
  const x = side * (-BLACK_GALLEY.whole / 2 + age) * BLACK_GALLEY.pace;
  return { x, y: 0, z: BLACK_GALLEY.near + x * side * 0.08, heading: Math.atan2(side, 0.08), pitch: 0, roll: 0, there: fades(age, BLACK_GALLEY.whole, 7, 9) };
}

export const DERELICT = { whole: 120, near: 172, size: 1.35, glow: { across: 210, high: 92, behind: 46, strength: 0.85 } } as const; // `glow`: what she stands black against, metres of it

/** A ship no one steers: beam on to the sea, wallowing, coming slowly round. */
export function derelict(age: number, side: number): Sailing {
  const x = side * (-62 + 1.05 * age);
  return { x, y: 0.7 * Math.sin(age * 0.52) - 0.3, z: DERELICT.near + 14 * Math.sin(age * 0.02), heading: side * (1.15 + 0.0065 * age) + 0.05 * Math.sin(age * 0.23), pitch: 0.035 * Math.sin(age * 0.46 + 0.8), roll: 0.12 * Math.sin(age * 0.52 + 0.5) + 0.03 * Math.sin(age * 1.17), there: fades(age, DERELICT.whole, 14, 16) };
}

export const LEVIATHAN = { whole: 46, near: 152, pace: 11.5, long: 190, wave: 78, high: 9.4 } as const;

/** The height of its back over its line `u` metres along its course at `age`: it goes through the same humps of water one part after another, as an eel does, and the humps go slowly on. */
export function backAt(u: number, age: number): number {
  const L = LEVIATHAN;
  const head = -L.long * 0.62 + L.pace * age;
  const deep = 26 * (1 - ease(age / 9)) + 30 * ease((age - (L.whole - 14)) / 13); // it comes up, and at last goes down
  const last = Math.max(0, head - u - L.long * 0.8) / (L.long * 0.2); // its tail comes up after it as it goes
  return L.high * Math.sin((u / L.wave) * 2 * Math.PI - age * 0.22) - 3 - deep * (1 - 0.55 * clamp(last) * ease((age - 28) / 8));
}
/** Where its brow is along its course. */
export const browAt = (age: number): number => -LEVIATHAN.long * 0.62 + LEVIATHAN.pace * age;
