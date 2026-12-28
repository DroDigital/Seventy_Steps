/**
 * How the investigator's lantern looks (2026-12-28; docs/LANTERN.md): its brass, its glass, the oil in its font, the way it hangs. What its fire does is
 * data/lanternFire.ts's, what its oils do in the light data/lanternOils.ts's. Metres, seconds, display colours.
 */
import type { LanternOilId } from './lanternOils';
import type { Vec3 } from './tuning';

/** Its metal (render/shaders/lanternMetal.ts). A pair is what a dull place takes and what a polished one does, where nothing else is said. */
export const LANTERN_METAL = {
  afar: [2.4, 3.8] as const, // how often its page is halved where what its points carry begins to stand for it, and does alone (its islands run together past that)
  wide: 0.95, // pixels its handle and its chain are at the least, however far
  thins: [0.45, 1.1] as const, // pixels across: a wire of its cage is gone where it is thinner than the first (dots that come and go), and whole from the second
  takes: 0.66, // the share of a light that falls on polished metal it shows as a painted thing would: brass is nearly all mirror, but one of many small dents
  own: 1.5, // its own flame's light on it, at the metres its page counts in (tools/lantern/light.py NEAR)
  wraps: 0.22, // how far that light goes round what turns from the flame: the flame is as broad as the thing it lights is near
  thrown: 0.8, // and what the lit metal throws on the rest of it
  bounce: 0.5, // the lit ground's light on what of it looks down
  mirror: 1.15, // how strongly it mirrors what is about it...
  sky: [0.8, 0.42] as const, // ...the sky over the land's edge, low and high, of the mist's colour
  ground: [0.32, 0.26] as const, // ...the ground: of the night's own light, and of the lantern's that lies on it
  him: [0.5, 0.96, 0.07] as const, // ...and whoever carries it, dark at its side: from where, till where, and how light his coat is in its light
  glint: [3.4, 0.9] as const, // the flame's and the moon's own highlight on it
  tight: [0.5, 0.17] as const, // how rough it is taken to be at the least from afar, where a pixel holds a hundred dents, and at hand
  sheen: 0.45, // how much paler it is seen aslant
  wet: [0.72, 0.42] as const, // in the rain: how dark it goes, and how much smoother
  ember: [1.0, 0.33, 0.08] as const, // the wick's glow when the flame has gone from it
};

/** How the lantern hangs beyond its swing (render/lanternSwing.ts): it turns on its chain. */
export const LANTERN_TURN = {
  rest: 0.42, // radians it hangs turned from the way he looks: its tubes stand aslant to whoever is behind him, and the flame shows its broad side
  beat: 4.6, // how quickly it would turn to and fro, radians a second...
  zeta: 0.16, // ...how soon that dies...
  lags: 0.8, // ...the share of his own turn it does not follow at once...
  swing: 1.6, // ...how much a sideways pull at his belt turns it...
  most: 1.1, // ...and the most it turns
};

/** Its glass: the globe about the flame, and the font its oil stands in (render/shaders/lanternGlass.ts, lanternFont.ts). */
export const LANTERN_GLASS = {
  glow: [0.5, 0.0105] as const, // the globe about the flame, bright with it: how much, and how many metres from the flame that is halved
  edge: [0.34, 2.6] as const, // the light its own thickness carries to its edges, and how narrow that is
  mirrors: [0.055, 0.75] as const, // what of the world about it it mirrors, looked at straight and aslant
  double: [0.5, 0.0042] as const, // the flame seen again in its far wall: how bright, and how broad (metres)
  soot: [0.3, 0.55] as const, // the breath of soot on it, at the foot of the chimney and at its worst (a flame that smokes)...
  settles: [0.05, 0.02] as const, // ...how quickly, a second, a smoking flame lays it, and a clean one burns it away
  moon: 1.6, // the moon's glint on it, and a lamp's
  drops: [170, 0.55] as const, // rain on it: how close its drops sit (to a metre), and how much they show
};

export const LANTERN_FONT = {
  level: 0.72, // how full it stands with plain oil...
  full: [0.14, 0.9] as const, // ...and with one that burns away: at its last, and just poured
  fills: 1.6, // of its height a second: how quickly it is filled
  depth: 0.034, // metres of the oil that colour what is seen through it wholly as its own
  bend: 1.42, // how much it bends what is seen through it (the light's own measure: oil, and glass)
  leak: 0.62, // the flame's light that comes down into it past the burner
  skin: 0.42, // how bright what lies on the oil's own face is, looked down on
  beat: 14.6, // how quickly it slops, radians a second, across a bowl so wide...
  zeta: 0.075, // ...how soon that dies...
  most: 0.62, // ...and the most it leans
};

/** The light each oil gives: by the lantern and at the rim of its pool, its strength beside plain oil's; its own colour in the font as the light goes through it, and how much it shines there of itself. */
export interface OilLight {
  near: Vec3;
  far: Vec3;
  gain: number;
  oil: Vec3;
  shines: number;
  flecks: number; // 0..1: powder that glints in it
  thick: number; // how little it lets through: 0 clear as water, 1 a lamp oil's own amber
}
export const LANTERN_LIGHTS: Readonly<Record<LanternOilId | 'plain', OilLight>> = {
  plain: { near: [1, 0.77, 0.45], far: [1, 0.61, 0.28], gain: 1, oil: [0.95, 0.56, 0.16], shines: 0.05, flecks: 0, thick: 0.85 },
  olibanum: { near: [1, 0.73, 0.53], far: [1, 0.58, 0.4], gain: 1, oil: [0.94, 0.45, 0.47], shines: 0.06, flecks: 0.1, thick: 1 },
  petrol: { near: [1, 0.91, 0.72], far: [1, 0.8, 0.52], gain: 1.12, oil: [0.8, 0.94, 0.93], shines: 0.02, flecks: 0, thick: 0.3 },
  sanctuary: { near: [1, 0.82, 0.47], far: [1, 0.71, 0.33], gain: 1.06, oil: [0.98, 0.78, 0.2], shines: 0.12, flecks: 0, thick: 0.75 },
  river: { near: [0.78, 0.93, 0.8], far: [0.58, 0.78, 0.68], gain: 0.92, oil: [0.25, 0.4, 0.29], shines: 0.1, flecks: 0, thick: 1.4 },
  ghazi: { near: [0.86, 0.84, 1], far: [0.68, 0.66, 0.9], gain: 0.98, oil: [0.72, 0.69, 0.83], shines: 0.08, flecks: 1, thick: 1.05 },
  dothur: { near: [1, 0.64, 0.36], far: [1, 0.44, 0.22], gain: 1.02, oil: [0.72, 0.075, 0.055], shines: 0.12, flecks: 0.25, thick: 1.1 },
};
