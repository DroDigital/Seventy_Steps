/**
 * The open land's light (2026-12-31, asked: "significantly improve the overall lighting and shadows in every way, to dramatically improve the
 * atmosphere"; docs/ATMOSPHERE.md "The moon as the one light"). By night the land is lit by one thing, the moon, and by what the sky and the mist
 * throw back of it; and the picture is made by how far the second lies under the first. The second had been half of the first, everywhere alike, from a moon that
 * stood sixty degrees high: no shadow was longer than half of what threw it, an alley was as light as a square, and nothing out there moved.
 */

/** The moon's course and what it gives (render/nightFx.ts). */
export const MOON_KEY = {
  height: [11, 20] as const, // degrees over the horizon: as the night begins and ends, and at its height (it was 21 and 60, and so over the top of every picture: one never saw what lit the land). Low, it stands over the roofs, and rakes the ground: a shadow is three to five times as long as what throws it
  aloft: [21, 62] as const, // ...and where the light still comes from in a land with no moon in its sky, or down through the sea into a drowned temple: over one's head, as weak as it was and as even
  course: [-1.03, 0.77] as const, // radians round from the north, to the east under 0: where it stands as the night begins, and as it ends. A new game opens in the Quad looking north with the moon over its roofs, a little to the right (it stood out of the picture there, off to one's side)
  gain: 2.7, // times its realm's moon the open land takes of it: a low one falls aslant on the ground, and lays there what a high one of half the strength did
  fill: 0.2, // of that, what comes from all round out of the sky and the lit mist (it was 0.7, of the weaker one)
  traded: 0.085, // how much less a land's moon gives of itself for each such share more that the land throws back (snow: data/looks.ts `fill`), or it would glare where both fall
  ruin: 1.6, // and the most of it an open ruin has: its floor is stone, whatever lies on the land about it
  room: { azimuth: -1.302, height: 1.0 }, // (radians: where the light of a roofed room comes from, all night: the moon's own place at the start of a night until this)
};

/** Its light in the sky about it (shaders/sky.ts): how bright at its rim, and how fast it falls off with each radian from there: the halo, and the wide glow in the air. */
export const MOON_GLOW = { close: [0.17, 10], wide: [0.15, 2.7] } as const;

/** Its shadows' edges (shaders/shadow.ts): sharp where a thing stands on the ground, soft where its top falls. */
export const MOON_EDGE = {
  breadth: 0.024, // metres its shadow's edge spreads to either side for every metre between what throws it and where it falls (the true moon's is 0.0045: this one shines through mist)
  finds: [1.2, 4, 11, 26] as const, // metres toward the moon at which a point is asked whether something still hides it: how far off what throws its shadow stands
  most: 0.85, // metres to either side at the most
};

/** The ground itself among what casts (render/landCaster.ts): metres it is drawn behind where it lies, in the near map and the far, so that it never shades itself. */
export const LAND_CAST = { near: 0.3, far: 1.1 };

/** How much of the sky each place about the investigator sees (render/skyMap.ts): an alley, a porch and a wood are darker than a square. */
export const SKY_REACH = {
  cells: 192, // to a side of the map...
  cell: 0.75, // ...metres each
  step: 3, // metres one walks before it is made again...
  far: 24, // (farther than this at once is a new place: made again and again till its land has come)
  every: 50, // ...or frames, for what has been built or felled meanwhile
  under: 64, // metres under the investigator's feet its heights are told from (their half floats are exact to a hand's breadth)
  tall: 2.7, // metres: what stands no higher takes no sky (a rider, a low wall)
  high: [6, 18] as const, // metres over the ground: it is worked out at the foot of things and at the first of these; at the second one sees the whole sky
  lines: 12, // ways it looks for the horizon...
  looks: 7, // ...and how often along each, each half as far again as the last
  leaf: 0.55, // how much of the sky a crown hides, as a share of what a wall would
  roofed: [0.5, 0.68] as const, // what is left under an eave or an arch, and under a crown, of what comes in from the sides
  least: [0.3, 0.55] as const, // what is left at the least, where no sky is seen: of the light from all round, and of the mist's own
  body: 0.55, // ...and of a body in the shade of a place or of a cloud, however deep that is: a foe in an alley is dark, and is seen
  power: 1.15, // over 1 the shade gathers in the closed places
};

/** The shadows of the clouds, drifting over the land (render/skyMap.ts; clouds made as the sky's are: shaders/clouds.ts). A patch of them goes by in some twenty seconds, and the moon is out for a minute or more between two. */
export const CLOUD_SHADE = {
  cells: 128, // to a side of the map...
  cell: 4.5, // ...metres each
  closer: 2.4, // how many times smaller they are than the sky's own, whose shadow would lie over a whole town for minutes
  wind: [8.8, 3.7] as const, // and how much quicker they go: six metres a second over the land in all
  begin: [0, 0] as const, // where among them the land lies as a night's play begins
  most: 0.52, // cover, however closed the sky: the moon is what lights the night, and is never gone for long
  veils: [0.17, 0.52] as const, // how thick they are on the way to the moon where their shadow begins, and where it is whole (0..1: the sky's thickest is 0.8). At the cover most realms have, a sixth of the land lies in it; in the mountains, almost none
  least: [0.36, 0.86] as const, // what is left under the thickest: of the moon's own light, and of what the sky and the mist have of it (a veiled moon still lights the cloud)
  fine: 0.45, // how broken their edges are, over what is seen of them in the sky: light runs over the ground before a bank has passed
};

/**
 * The moon through the windows of a house (render/roomWindows.ts lets them in and lights them; render/worldLights.ts; shaders/windowLight.ts). A house's rooms had
 * torches, a lantern and an even grey over everything that came from nowhere; its few windows were pale and threw nothing. The light comes in at one slant and lies on
 * the floor in the shape of the panes, and on whoever crosses it.
 */
export const MOON_PANE = {
  strength: 3.4, // times its realm's moonlight, where it falls (a lamp under its lantern gives 2.6)
  range: 17, // metres into the room at which it is at nothing
  falls: 0.56, // metres it comes down for each it goes in: the pattern begins on the floor twice as far from the wall as the sill is high, and lies out into the room
  out: 0.34, // metres before its glass that its light is told from
  aside: 0.5, // metres it goes to the side for each it goes in, at the most: toward where the moon stands
  away: 0.6, // what comes in where a window looks away from the moon, of what does where it faces it: the bright sky's
  back: 0.05, // of it, what the lit floor throws back over the room about
  soft: [0.03, 0.03] as const, // metres its pattern's edge is soft over: by the glass, and more for each metre in
  bar: 0.075, // metres: a glazing bar's shadow...
  pane: 0.64, // ...and about how high each pane between two is
  slat: [0.3, 0.09] as const, // metres from one board, or slat of a blind, to the next, and of the gap between them
  cloud: [0.6, 23] as const, // what is left of it as a cloud goes by, and seconds from one such to the next, about
  storm: 0.75, // the share of it that a roof of rain cloud takes
  flash: 3.2, // and what lightning adds to it, times itself
  shaft: { gain: 0.24, most: 1.7, least: 0.55, looks: 9 }, // its light in the air (render/paneShafts.ts): how bright, how much more where one looks up it at the window and how much less with it, in how many places a sight is asked
  open: 0.5, // the cosine of the widest it goes from its slant: which way its shadows are drawn
};
