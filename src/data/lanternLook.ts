/**
 * How the investigator's lantern looks (2026-12-28; docs/LANTERN.md): its brass, its glass, the oil in its font, the way it hangs. What its fire does is
 * data/lanternFire.ts's, what its oils do in the light data/lanternOils.ts's. Metres, seconds, display colours.
 */
import { LANTERN_WORK, type LanternOilId } from './lanternOils';
import { LANTERN, type Vec3 } from './tuning';

/** Its metal (render/shaders/lanternMetal.ts). A pair is what a dull place takes and what a polished one does, where nothing else is said. */
export const LANTERN_METAL = {
  afar: [2.4, 3.8] as const, // how often its page is halved where what its points carry begins to stand for it, and does alone (its islands run together past that)
  wide: 0.95, // pixels its handle and its chain are at the least, however far
  thins: [0.45, 1.1] as const, // pixels across: a wire of its cage is gone where it is thinner than the first (dots that come and go), and whole from the second
  takes: 0.66, // the share of a light that falls on polished metal it shows as a painted thing would: brass is nearly all mirror, but one of many small dents
  own: 1.5, // its own flame's light on it, at the metres its page counts in (tools/lantern/light.py NEAR)
  wraps: [0.22, 0.62] as const, // how far that light goes round what turns from the flame, at hand and from afar: the flame is as broad as the thing it lights is near, and the glowing globe is broader still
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

/** What his hand does to it, by the frame of the move (data/moves.ts `pour`, `hood`; the clips are tools/player/clips/items.py's). An oil is poured from a flask held beside its hood, past the glass, into the mouth of its tank (render/lanternPour.ts). */
export const LANTERN_POUR = {
  filler: [0, -0.2782, 0.0428] as const, // the mouth of its tank, in the lantern's own frame, metres
  open: 0.0097, // how wide that is with its cap up...
  caps: [17, 21, 60, 64] as const, // ...as it is from before the first of the oil till the last drop of it has fallen in
  runs: [27.5, 42.4] as const, // the oil falls from the lip
  drops: [43.7, 44.7, 46.2] as const, // and its last drops,
  leftAt: 44.8, // his hand lifting the flask away as they fall
  falls: 13, // frames from the lip to the tank
  leaves: 0.3, // how much of its fall it has as it leaves the lip: the neck is tipped
  thick: [0.0066, 0.0038] as const, drop: 0.0062, wavers: 0.0016, least: 0.95, // how thick it is, metres, at the lip and as it lands; a drop; how far it wavers; and how thin at the least, in pixels
  fills: [40.5, 52] as const, // the tank takes it, once it is there
  holds: [17, 26, 45, 60] as const, // he stills the lantern: from, wholly, until, and has let it go
};
export const LANTERN_HOOD = {
  holds: [8, 10.5, 13.5, 15.5] as const, // his fingers are on the rim of its hood
  turns: [10.5, 13] as const, twist: -0.34, // and turn it: radians
};

/** Its glass: the globe about the flame, and the font its oil stands in (render/shaders/lanternGlass.ts, lanternFont.ts). */
export const LANTERN_GLASS = {
  glow: [0.5, 0.0105] as const, // the globe about the flame, bright with it: how much, and how many metres from the flame that is halved
  edge: [0.34, 2.6] as const, // the light its own thickness carries to its edges, and how narrow that is
  haze: [0.045, 0.34] as const, // old glass, scoured and smoked: the flame's light all over it, at hand (little: one looks through it at the flame) and from where a pixel holds the half of it...
  hazes: [0.002, 0.0085] as const, // ...metres to a pixel, from where that begins to where it is whole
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
  fills: 1.6, // of its height a second: how quickly it is filled...
  mixes: 4, // ...and how soon the last of the old oil is lost in the new (a rate, 1/s)
  depth: 0.034, // metres of the oil that colour what is seen through it wholly as its own
  bend: 1.42, // how much it bends what is seen through it (the light's own measure: oil, and glass)
  leak: [0.4, 0.62] as const, leaks: [0.0014, 0.006] as const, // the flame's light that comes down into it past the burner: at hand (more, and it glowed like a lamp of its own), and from afar, where the band of it is all that tells one oil from another; metres to a pixel between which that changes
  sinks: 2.5, // how much sooner that light is spent on its way down through it than on its way out to the eye: gold under its face, and dark at its foot
  skin: 0.42, // how bright what lies on the oil's own face is, looked down on
  beat: 14.6, // how quickly it slops, radians a second, across a bowl so wide...
  zeta: 0.075, // ...how soon that dies...
  most: 0.62, // ...and the most it leans
};

/**
 * What stands in the lantern's light is shown in its own colours, not in the realm's few (shaders/post.ts `trueStep`), as people are: whole as far as `rim` of the light's range and in fewer and
 * fewer of its pixels from there to its end, as long as its light has a `from`th of a unit of brightness; in `steps` of brightness from black to white, their edges broken up by `grain` × the
 * picture's dither. A warm light over cold ground passes through hundreds of colours; in a realm's few the pool wore rings of green, rose and rust, on cobbles, snow and carpet alike.
 */
export const LANTERN_TRUE = { rim: 0.7, from: 4, steps: 20, grain: 25 } as const;

/** The pool of light it lays on the world (render/lanternPool.ts, shaders/world.ts). */
export const LANTERN_POOL = {
  turns: [1, 5] as const, // metres from the flame where its light begins to turn from what it is at hand to what it is at the rim of its pool, and has turned
  over: 0.55, // where the flame outshines the moon and the sky, how much of their light gives way to it: as bright as it was, and of the flame's colour (its light thrown about by the ground and the walls)
  high: 0.74, // metres the flame hangs over the ground he stands on
  eases: 5, // 1/s: how quickly the light of one oil takes over from that of another
};

/** The places told to the world's shader of what stands in the lantern's light beside him: his hip, knee and ankle, the right and then the left. */
export const CAST_JOINTS = 6;

/**
 * The shadows the lantern throws of itself and of whoever carries it (render/shaders/lanternCast.ts). The ways they lie in were measured on the model, by rays from a flame of its size:
 * a slope is how high (or how far across) for each metre of the way there.
 */
export const LANTERN_CAST = {
  font: [0.885, 0.62] as const, // the font under it: nothing of the flame is seen from steeper below than the first (62 degrees), all of it from the second up (38)
  hood: [0.39, 0.84] as const, // the hood over it: from where it begins to hide the flame (23 degrees up) till where it hides all of it (57)
  tubes: 0.135, // its two tubes, to its left and right: the slope at which half the flame is seen past one
  wire: 0.16, // and the wire before and behind
  lets: { under: 0.72, over: 0.55, bars: 0.78, wires: 0.95 }, // what still comes where each hides the flame wholly: off the glass, the ground and the walls (deeper, and he walked in a puddle of dark with a black bar to each side, a quarter darker beside him than it had been: seen on snow)
  onBodies: 0.35, onHim: 0.5, // how much of it people and creatures take (a foe is never lost in a bar of shade), and he himself, who has the cage's alone
  oil: 0.12, // how much of what comes down through the font has the oil's colour (more was a stain: brown on snow under plain oil, and at 0.26 still a pool of blood under Dothur's)
  legs: { deep: 0.32, from: 1, gone: 3.4, soft: [0.012, 0.11] as const, hip: 0.11, knee: 0.075, foot: 0.058 }, // his legs': how deep, the metres from the flame they begin to fade and are gone, how soft their edge is at once and for each metre behind them, and how thick a leg is
};

/** Dothur's procession in shadow about him, "vast paintings of kings and armies" (render/shaders/lanternMarch.ts). Metres, but where it says otherwise. */
export const LANTERN_FRIEZE = {
  places: 9, // in the line round him: two people to each, or one on a horse
  goes: 0.2, // of them pass a second
  tall: 1.75, at: 3, grows: [0.55, 1.3] as const, // how tall a man is on a wall so far off; on nearer and farther ones in proportion, within these
  stands: 0.74, // the ground they stand on, so far under the flame
  wall: { deep: 0.6, soft: 0.01 }, // on a wall: how much of the light one takes, and (in heights of a man) how soft his edge is
  // The lines he is drawn with: half their width, and how far their glow goes (heights of a man); how strong that is beside the line; between what the gold gleams as the flame moves; and how strong it is
  // (shares of the lantern's light), its colour laid over that light's, and the colour of the lines that draw what is no man.
  gold: { wide: 0.006, glows: 0.03, glow: 0.22, gleams: [0.45, 1.55] as const, light: 0.42, colour: [1, 1.05, 0.68] as const, sick: [0.72, 1.24, 0.72] as const },
  red: { colour: [1, 0.2, 0.2] as const, light: 0.1 }, // and what is red of him: cloaks, cloths, shields and crests
  turns: [11, 3] as const, // seconds before the oil is out: from when, and till when, the men in the line turn into something else
  ground: { deep: 0.5, feet: [1.2, 1.7] as const, long: 2.6, wide: 1.2, widens: 0.45, soft: 0.014 }, // on the ground, lying: from where his feet are, how long for a man's height, how broad for one, and how much they broaden outward (1: as a wedge does, all legs and one huge head; 0: not at all)
  near: [0.8, 1.4] as const, // how far off they come in...
  far: [5, 7.6] as const, // ...and are lost
};

/** The line on the ground where a special oil's light ends to do what it does. */
export const LANTERN_RING = {
  within: 1.1, high: LANTERN_WORK.rise, // metres inward it fades over; and it lies on ground as far over or under his as the oil does its work
  thread: 0.11, without: 0.05, wanders: [0.34, 0.46] as const, // its two threads: metres each fades over inward and outward, and how far they wander across the true line, from side to side
  light: 0.5, evens: [0.36, 5] as const, // how bright it is on ground so pale, and how many times more of it darker ground is given to show it as well, at the most
  runs: 3.2, shows: 5, fades: 4, // how quickly it runs out as an oil takes, comes, and fades: shares a second
};

/** On a page of the menus (render/showpieces.ts). */
export const LANTERN_PAGE = {
  haze: [0.36, 0.2] as const, // how far the haze about its flame reaches, metres: at his hip, and where it hangs by itself
  worn: 0.6, light: 0.4, // how much of a page's light falls on it, at his hip, and where it hangs by itself: its own flame is what lights it there, as in the night
  links: 3, // how many more lengths of its chain it hangs by there, up out of the picture
  oil: 7, spends: 0.75, // how many seconds it burns each oil he has come to know, and how much of that is gone when the next is poured
  hood: [2.6, 0.45, 2.2, 0.6] as const, // seconds its hood stays up, comes down, stays down and goes up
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
  casts?: number; // how deep a shadow its light throws (1 when it is not said)
  soft?: number; // ...and how soft its edge is, of what a flame's is
  frieze?: boolean; // it shows Dothur's procession
}
export const LANTERN_LIGHTS: Readonly<Record<LanternOilId | 'plain', OilLight>> = {
  plain: { near: LANTERN.color, far: [1, 0.66, 0.35], gain: 1, oil: [0.95, 0.73, 0.38], shines: 0.02, flecks: 0, thick: 0.7 },
  olibanum: { near: [1, 0.73, 0.53], far: [1, 0.64, 0.47], gain: 1, oil: [0.965, 0.7, 0.62], shines: 0.03, flecks: 0.1, thick: 0.95 },
  petrol: { near: [1, 0.91, 0.72], far: [1, 0.84, 0.6], gain: 1.12, oil: [0.8, 0.94, 0.93], shines: 0.02, flecks: 0, thick: 0.3, casts: 1.2, soft: 0.45 }, // (a small white heart of fire: its shadows are hard)
  sanctuary: { near: [1, 0.82, 0.47], far: [1, 0.75, 0.39], gain: 1.06, oil: [0.985, 0.85, 0.38], shines: 0.05, flecks: 0, thick: 0.75 },
  river: { near: [0.82, 0.95, 0.72], far: [0.68, 0.82, 0.55], gain: 0.92, oil: [0.19, 0.4, 0.2], shines: 0.05, flecks: 0, thick: 1.15, casts: 0 }, // ("casting no shadows as healthy flame should")
  ghazi: { near: [0.86, 0.84, 1], far: [0.72, 0.7, 0.92], gain: 0.98, oil: [0.72, 0.69, 0.83], shines: 0.05, flecks: 1, thick: 1.05 },
  dothur: { near: [1, 0.64, 0.36], far: [1, 0.5, 0.27], gain: 1.02, oil: [0.68, 0.1, 0.075], shines: 0.05, flecks: 0.25, thick: 0.95, frieze: true },
};
