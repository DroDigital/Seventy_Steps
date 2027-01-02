/**
 * Tunable numbers for the world's own life (re-exported by tuning.ts; split from playTuning.ts in
 * playtest round 24): how creatures sense and hunt, the small lives, and lightning.
 */

/** How creatures sense and hunt (playtest round 8, systems/perception.ts, brain.ts, tactics.ts). Metres and seconds. */
export const AI = {
  sure: 12, // what a creature sees in its sight cone this close it knows at once...
  notice: 1.1, // ...beyond, a glimpse takes this long to be sure of (longer the farther, at the edge of its sight about twice)
  side: 6, // beside or behind it, it glimpses only what is this close, slowly
  forget: 6, // an unconfirmed stir fades over this long
  noise: { walk: 5, sprint: 14, roll: 10, blow: 12, shot: 34 }, // how far the investigator's sounds carry...
  muffle: 0.5, // ...a wall between halving them
  call: 16, // a creature that takes up the hunt rouses its kind this far off (those within half come at once)
  track: 1.6, // hunting, it keeps its quarry in sight this far beyond its sight's reach (× its `aggro`)
  lose: 1.5, // out of sight and hearing this long, a hunter goes to look where it last knew its quarry...
  search: 7, // ...and looks about there this long before it goes home
  stalk: 0.55, // share of its pace a stirred creature closes in at
  lookEvery: [3, 7] as const, // an idle creature that keeps its post looks about every so often
  busyLook: 0.7, // radians: one at its meal hardly turns from it, a watcher 2.4: the one can be come up behind (2026-12-29: data/openGround.ts)
  amble: 0.35, // share of its pace a foe on its rounds walks at (round 18: roam.ts; how far, its archetype's `roam`)...
  linger: [3, 9] as const, // ...and seconds it lingers, looking about, before it moves on
  rangedGap: 130, // frames a creature rests after a ranged blow before its next one (round 45: a skirmisher fired as fast as it swung); a blow at close quarters keeps only its own wait (2026-12-25)
  volleyGap: 30, // frames between one foe's ranged blow ending and another's beginning at the investigator, and never two at once: a pack shoots in turn
  tokens: 2, // hunters closing in to strike the investigator at once; the rest keep off, circling, waiting their turn
  wait: 4.5, // how far the waiting ones keep (at least this far beyond their reach)
  space: 1.1, // hunters keep this far apart (beyond their bodies)
  company: [0.75, 1, 1.4] as const, // (2026-12-29) a hunter's wait between its blows, by how many hunt the same person: a lesser one alone presses, two take turns, three or more leave each other room. A blow weighs what its tale gives it, and so what a pack costs is held by its pace
  punish: 0.5, // a hunter strikes into an opening (a swallow, a blow's recovery, a stagger) once this share of its cooldown has passed
  fallBack: 0.6, // seconds a skirmisher falls back after its blow
  stuck: 0.5, // pushing this long without getting anywhere...
  detour: 0.7, // ...it steps aside this long to get round what blocks it
};

/**
 * How an ally that goes with the investigator keeps up (round 123, systems/allyTrail.ts; asked: the Cavern of Flame's priests "follow and help you",
 * and are never left stuck): it walks the investigator's own trail when it cannot see them plainly, and one that steps through the dream is at
 * their back again when left behind.
 */
export const ALLY_TRAIL = {
  step: 1, // metres walked between two points of the trail...
  length: 60, // ...and the most points kept (the last sixty metres)
  leap: 8, // a move this long in one step is a journey, a gate or a fall: the trail begins anew
  rise: 1.6, // metres of height between ally and investigator past which it does not see them plainly (another flight of the stair)
  ahead: 2, // points past the one nearest it that an ally walks to
  hurry: 1.8, // its pace, as a share of its own, while it is more than `hurryFrom` metres behind: it keeps up with a walk, and only a run leaves it
  hurryFrom: 4.5,
  near: 6, // metres (in the round) within which an ally is with the investigator, and has nothing to catch up
  far: 16, // ...beyond which one that steps through the dream does so at once
  leave: 28, // ...and beyond which it leaves a fight to do so
  gain: 0.5, // metres nearer it must come to count as gaining on them...
  stuck: 3.5, // ...and seconds without gaining after which it is held for stuck, and steps
  back: 3, // metres behind the investigator, along their trail, that it stands when it steps
};

/**
 * How the rank and file press once they have closed (lesser foes of these tempers, and not a summon).
 * A pack hunter's own wait ran up to a second and a half after the swing, on top of two cane-lights
 * putting it on the ground, so a body authored to fight never finished a blow. A swarm keeps its frenzy;
 * a caster keeps its own wait, and a shot is still held by `AI.rangedGap`. A horror keeps `BOSS.gap`.
 */
export const RANK = {
  tempers: ['pack_hunter', 'skirmisher', 'brute', 'ambusher', 'flyer_swoop'] as const,
  cooldown: [52, 84] as const, // frames between blows: a short rest after a sweep, not a pause
  punish: 0.35, // an opening (a swallow, a recovery, a stagger) lets the next blow start once this share of the wait is left
  // A standard enemy with blows of its own (2026-12-02; data/foeMoves.ts, systems/foeChoice.ts) strikes from afar too, and those waiting their turn out of reach do so where they wait:
  // frames between one of a pack's blows from afar ending and the next beginning at the investigator, kept by those that close in to strike on a clock of
  // their own (systems/tactics.ts), beside the casters' `AI.volleyGap` that every ranged blow keeps: a pack that also closes in must not do both at full pace.
  // 2026-12-02, by measure (tests/foeAfar.test.ts) and the lead's call: 10 s, so that a pack's blows from afar still take turns (at 30 s, the gap the
  // measure first chose, they came about twice a minute), the ghoul's glibber lightened to fit (data/foeMovesLesser.ts). A ghoul's own blows at close
  // quarters already take about what its four old ones did of the mind, so anything those waiting their turn add from afar is more: at 4 s its packs
  // of four and six took 14 to 19% more of the mind, at 10 s 8% (3% and 2% with the glibber lightened), at 30 s 2%; the cultist's and the
  // troglodyte's packs at 10 s no more than 2%.
  afarGap: 600,
  afarLean: 0.5, // where a blow at close quarters fits the distance too, one from afar weighs this share of it
};

/** The world's small lives (playtest round 18: data/fauna.ts gives each its size, pace and nerve; render/critterLife.ts their ways). */
export const FAUNA = {
  near: 1, // chunks about the investigator's own whose critters live (a 3 × 3 block)
  draw: 70, // metres: drawn this near the lens
  loud: 2, // times as far off one who runs is noticed...
  hushed: 1, // ...and one who stands still
  flight: 6, // seconds a startled bird is on the wing before the dark has it...
  goneFor: [18, 45] as const, // ...and seconds before a startled critter may come back...
  backBeyond: 24, // ...then only while the investigator is this far from its haunt
  fade: 1, // seconds it takes to show again
  shot: 32, // metres: a shot sends off every bird and beast this near it...
  blow: 10, // ...a blow struck, those this near
  cryGap: 0.5, // seconds: startled together, only one cries
  idle: 22, // metres: those this near the investigator cry now and then of themselves (data/fauna.ts `idle`)
  sings: { far: 26, apart: 0.13 }, // metres off at the most, and seconds from one to the next, at which those that sing together are each heard
  fog: 0.4, // share of the world's fog they take: a bird against the night sky is a dark shape, not a pale fleck like a star
  pass: 16, // seconds a flock or a great winged thing takes to cross the sky (data/fauna.ts SKY_VISITORS)...
  passBy: [10, 24] as const, // ...passing this far from the investigator at its nearest, low enough to cross the horizon's haze
  ring: 0.3, // how strong a ring a wader's bill leaves on the water, of a body's splash (render/seaRipples.ts)
};

/** How a company of the ground lives (2027-01-01: data/herds.ts, render/herdLife.ts). Metres and seconds. */
export const HERD_LIFE = {
  wary: 4.5, // they stand with their heads up this long after they last saw somebody near
  calm: 2, // ...and do not take fright anew for so long after they did
  loud: 1.6, // times as far off one who runs is noticed...
  hushed: 0.62, // ...and one who stands still
  spreads: 0.05, // seconds to each metre from the first that takes fright to the next
  flight: 3.4, // seconds those that run are in sight before the dark has them (an animal's own: data/fauna.ts `flight`)...
  fades: 0.9, // ...over the last of which they go into it
  goneFor: [35, 80] as const, // seconds before they come back...
  backBeyond: 42, // ...while the investigator is this far from their ground...
  asks: 1.5, // ...and it is not to be seen from where he is: each asks so often, in seconds, once its time is up
  feeds: [5, 15] as const, // seconds they feed, or sit, in one place
  stroll: [0.9, 3] as const, // how far they go for the next
  apart: 1.1, // they keep so far from one another
  ways: 11, // ways off that are weighed as they take fright...
  look: 24, // ...each looked along this far
  ahead: 2.6, // running, they look this far before them...
  sees: 0.42, // ...or as far as they come in so many seconds, if that is farther
  stamps: { at: 1.5, takes: 1.6, every: 6.5 }, // the one that saw somebody strikes the ground: seconds after its head went up, how long that is, and then so often
  turn: 6.5, // radians a second they turn at, running
  aside: 1.3, // radians from straight away, at the most, that one runs while it is near whoever frightened it
  whirls: 1.1, // times as fast as it turns running, a great one comes round as it starts
  gathers: 15, // m/s in a second, as it gathers way
  foe: 13, // a foe that is up and hunting, this near, sends them off
} as const;

/** How the gardens' grazers live in their rows (2027-01-01: world/bedRows.ts, render/rowLife.ts). Metres, seconds. */
export const ROW_LIFE = {
  bears: 0.6, // as far as the lantern carries now, this share of it is light to them...
  foot: 1, // ...and with it out they feel whoever treads this near
  shuts: 1.1, // the clip (tools/fauna/grazer.py) is so long, and a little...
  opens: 3.5, // ...and this one
  holds: [4, 8] as const, // after the light has gone they stay shut so long
  feeds: [9, 24] as const, // they comb one piece of the bed for so long...
  draws: [0.3, 0.75] as const, // ...and draw on by so much...
  wave: 0.42, // ...each so much later, for every metre between them, than the one before it
  pauses: 0.3, // how often one of them holds still between two mouthfuls
} as const;

/** How a lizard lies on its stone and leaves it (2027-01-01: render/warmStones.ts, render/baskLife.ts). Metres, seconds, radians. */
export const BASK = {
  grid: 0.14, // the places of a stone that are looked at are so far apart...
  about: 2.4, // ...as far as this from its middle
  lies: 0.1, // it lies on so much to every side of its middle...
  even: 0.022, // ...and nothing of that is so far off the level of the rest
  steep: 1.15, // metres a metre, the steepest it holds on to
  up: [0.12, 2.1] as const, // over the ground: no lower, and no higher than one sees on to
  apart: [0.27, 0.95] as const, // from one of a row to the next: no nearer, and no farther
  looser: 1.1, // ...and by as much as this is more than the nearest that one likes to lie
  long: 0.52, // from nose to tail, and a little: so far is one before another
  askew: 0.95, // how far from the way of the others one may lie
  ways: 10, // ways off that are looked at...
  step: 0.07, // ...by steps of so much...
  farthest: 1.7, // ...and no farther than this
  edge: 0.16, // the stone falls by so much at once: that is its edge
  loud: 1.5, // times as far off one who runs is noticed...
  hushed: 0.6, // ...and one who stands still
  beat: 0.22, // seconds within which all those of a stone are off
  turn: 26, // radians a second it turns at as it goes
} as const;

/** How one lives that keeps a round (2027-01-01: data/rounds.ts, render/roundLife.ts). Metres and seconds. */
export const ROUND_LIFE = {
  near: 84, // those whose ways come this near the investigator are about...
  far: 110, // ...and are let go once they are this far off all of them
  loud: 1.6, // times as far off one who runs is noticed...
  hushed: 0.66, // ...and one who stands still
  stares: [2.2, 4.4] as const, // it stands and looks at whoever it has seen...
  again: 14, // ...and not again so soon
  wary: 20, // it chooses its ways to keep clear of them for so long after
  turns: { trots: 2.8, runs: 5 }, // radians a second it turns at
  gaits: { walk: 0.95, trot: 1.2, run: 2.6 }, // m/s: under the first it falls into a walk, over the second it trots, over the third it is at a canter
  reaches: 20, // as it takes fright it makes for a place it knows within so far
  corner: 1.9, // what hides it is this near ahead as it looks back...
  looksBack: 10, // ...if whoever it goes from is so far behind
  glimpse: 0.5, // ...and it looks for so long at the least, whatever else there is
  hides: 15, // a place to run to is so far from whoever it goes from, at the least
  straight: { far: 18, turns: [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4] }, // where the ways it knows end it runs straight off: so far at a time, so many radians aside at the most
  lost: 34, // in the open it is lost to the eye only so far off
  goneFor: [30, 70] as const, // seconds before it is about again...
  back: [26, 48] as const, // ...no nearer to them than the first, and out of their sight, or as far off as the second
  pounce: { takes: 3.35, from: 44 / 60, to: 74 / 60, far: 1.05 }, // the clip (tools/fauna/fox.py): how long it is, when it leaves the ground and comes down, how far on that is
  down: 0.8, // seconds it takes to sit down...
  up: 0.6, // ...and to get up
  sits: [7, 18] as const,
} as const;

/** How one comes out of the wood to drink, and goes back (2027-01-01; render/drinkLife.ts). Seconds, metres. */
export const DRINK_LIFE = {
  near: 128, // those whose water is this near the investigator are about...
  far: 150, // ...and are let go this far off
  hushed: 0.62, // times as near one who stands still may come before they are seen...
  loud: 1.45, // ...and one who runs
  first: { home: 0.12, comes: 0.34, peers: 0.3 }, // what it is at as the investigator first comes near: the share of the times it is at home, on its way, looking about; else it drinks
  waits: [24, 65] as const, // it is at home for so long...
  hides: [70, 130] as const, // ...and so long if it was seen
  clear: 38, // nobody is nearer its way than this as it comes out
  turns: { walks: 0.75, runs: 1.9 }, // radians a second it turns at
  gathers: { walks: 0.5, runs: 3.2 }, // m/s² it comes to its pace at, and loses it at
  ahead: { walks: 1.1, runs: 1.9 }, // metres along its way it looks as it goes
  eaves: [5, 11] as const, // it stands at the wood's edge and looks about so long...
  peers: [9, 17] as const, // ...and so long over the water before it goes down to it
  again: [5, 9] as const,
  drinks: [11, 20] as const,
  more: 0.45, // the share of the times it goes down a second time
  kneels: 128 / 60, // the clips (tools/fauna/buopoth.py)
  rises: 112 / 60,
  shakes: 2,
  scared: 1.5, // times as fast it gets up in a fright
  caught: [1.3, 2.6] as const, // it is seen: so long it stands as if that helped
  eased: [5, 10] as const, // they have gone off again: so long it is before it believes it
  trails: 2.7, // the young one is so far behind...
  after: [0.5, 2.2] as const, // ...and so long after her in all she does
  shuts: 9, // whoever stands this near its way home has shut it...
  lost: 34, // ...and it goes off straight, as far as this
} as const;

/** How a crab goes (2027-01-01; render/sidleLife.ts). Seconds, metres. */
export const SIDLE = {
  strolls: [[0.35, 1.1], [0.3, 1.6]] as const, // it goes for so long, and stands for so long, of its own will...
  bolts: [[0.3, 0.85], [0.05, 0.28]] as const, // ...and when it is frightened
  turns: [3, 8] as const, // radians a second it comes round at, in the one and the other
  there: 0.06, // it has come to where it goes
  nook: 4.5, // a stone this near is what it goes under...
  off: 1.7, // ...or it goes so far, and into the ground there
  gives: 5, // running this long without coming there, it digs where it is
} as const;

/** Lightning where storms roll (round 18: render/lightning.ts): now and then the sky flashes, and the thunder follows. */
export const LIGHTNING = {
  every: { dunwich: [35, 100], innsmouth: [50, 140], rlyeh: [20, 60], mountains: [70, 170] } as Readonly<Record<string, readonly [number, number]>>, // the old regions' strikes in rain and gale (a thunderstorm, any region, is stormEvery)
  stormEvery: [12, 38] as const, // seconds between flashes in a thunderstorm (round 52)
  storm: 0.65, // rain or gale must have gathered this much before lightning rolls through it (a thunderstorm: stormGather)
  stormGather: 0.35,
  inside: 0.35, // the share of a thunderclap that reaches through a dungeon's roof
  flash: 0.45, // seconds of flicker
  light: 1.8, // how much it lights the world (added to the moon; the ambient takes half)...
  sky: 7, // ...brightens the sky's haze...
  mist: 0.3, // ...and the mist
  delay: [0.6, 3.2] as const, // seconds before the thunder: the farther the strike, the later and quieter
};

/** The lightning rods of a walled court (round 67; render/rodFx.ts): a bolt leaps to a rod on its own, whatever the sky, while the investigator is near and not in the fight. */
export const ROD = {
  near: 130, // metres from the camera to a rod within which its bolts fall (they are not seen beyond the haze)
  every: [6, 8] as const, // seconds between bolts at one court
  keepEvery: 3, // every third bolt falls on the keep's rod, the others on the gatehouse's
  far: 0.1, // how far (0..1) the sky counts the strike: its flash is nearly the whole of a near one, and the thunder follows within a second
  quiet: 5, // metres past the fight's ring within which there is no flash: the fight's picture is not lit by the court's weather
} as const;

/** What a court does now and then (round 75; render/signalFx.ts, world/enclosure.ts `Signal`): played while the investigator is within `near` of the court's edge, whatever the fight. */
export const SIGNAL = {
  near: 150, // metres from the camera to a court's middle, less its ring, within which it plays (they are not seen beyond the haze)
  thread: 0.5, // seconds a thread of light lingers between two points of a chase
  arc: 0.34, // seconds an arc lingers
} as const;

/**
 * A strike that falls on the ground (round 52; systems/skyStrikes.ts): now and then in a thunderstorm a spot near the investigator
 * (sometimes near a foe) is marked by a ring of crackling light, and a bolt falls on it a moment after. It hurts whoever stands in it,
 * the investigator and the foes alike; a body out of the ring is untouched, and a roll through the last moment's fall is as good as a
 * step aside.
 */
export const SKY_STRIKE = {
  gather: 0.6, // how much of a storm must have gathered before the ground is struck
  first: [8, 24] as const, // seconds from a storm's gathering to its first strike
  every: [28, 75] as const, // seconds between strikes after
  warn: 90, // frames the ring is shown before the bolt falls (1.5 s: a walk takes a body 6 m clear)
  radius: 3.4, // metres: the ring, and what the bolt reaches
  near: [3, 24] as const, // metres from the investigator a strike may fall
  hunt: 0.3, // the share of strikes that fall near a foe instead (one within `scan` metres of the investigator)
  scan: 30,
  player: 55, // damage to the investigator (of 160)
  foe: [40, 0.2, 320] as const, // damage to anything else: a base, and a share of its health, to a cap
  poise: 90, // poise damage: the bolt staggers all it strikes
};

/** The night's turn and the weather (round 26; systems/clock.ts, systems/weather.ts): the night is one long night that turns, and the weather rolls over it. */
export const CLOCK = {
  night: 1080, // seconds for the night to turn (the gloaming, the deep of the night, the hour before a dawn that does not come) and begin again
  start: 0.3, // where in it a new journey opens: round 35, the deep of the night, not the gloaming (a bright violet sky and a land lit plain to see were no night)
};

/** The light under a dungeon's roof (round 40: it followed the moon's course, the clock's darkness and the grey of the last hour, so a roofed room was a different place at different hours, and washed out when the moon stood high): fixed at the night's start, whatever the hour, and eased in and out at the door. */
export const DUNGEON_LIGHT = {
  dark: 0.35, // the share of the night's darkness a roofed room with no gloom takes (it keeps its ambient legible)...
  deep: 1, // ...and the share the deepest gloom takes, of all of it (round 58: every room took the first, and the lantern was a decoration; world/gloom.ts, data/kits.ts)
  moon: 0.55, // the share of the moon's light that reaches the stone: it has no roof to shine through, only a high slant from the start of the night...
  moonDeep: 0.06, // ...and in the deepest gloom (round 58)
  moonFloor: 0.11, // what the night leaves of the moon under a roof at its darkest (round 58): the open land's is NIGHT_DARK.moon, 0.28 again, and a room's moon is made what it first was by world/gloom.ts `moonShare`, which takes the difference out
  refuge: 0.35, // the most gloom a room with an Elder Sign keeps: a place to rest, and to be seen resting (round 58)
  arena: 0.5, // and a horror's arena: a fight is read by what the horror throws and by its braziers (round 58)
  fires: { reach: 1.45, spared: 0.55 }, // 2026-12-31: how much farther a torch, a lamp or a hearth carries under a roof than on the road, and the share of its falling off that is spared: walls throw it back, and it lights the room and not its own bracket (render/worldLights.ts)
  adapt: 0.15, // the eye widens without a lantern: the darkness, in a room or on the road, is this much less of what it was where the lantern has gone out (render/lanternLife.ts; round 58)
  ease: 1.3, // 1/s: how fast the room's light takes over from the open sky's (and back) as the camera passes a door
  faint: 0.14, // the share of its own light a faintly lit thing gives (2026-11-25: a jar of glowing fluid was wholly self-lit, as bright 20 m off in the dark as at hand; render/siteMeshes.ts `faint`)
};

/** How dark the night is kept (round 35: it was too bright to be creepy; render/realmLook.ts): at its deepest the sky, the mist, the far land and both lights are this much of what a realm's look gives them. */
export const NIGHT_DARK = { sky: 0.16, side: 0.3, mist: 0.11, far: 0.13, ambient: 0.09, moon: 0.5, fog: 0.2, openFog: 0.58 }; // (2026-12-12, "darkness sometimes hides the artwork": the moon's floor 0.28 to 0.5, with the moon's fill, shaders/material.ts; the sky, the mist, the far land and the ambient keep round 58's dark, and a roofed room its own, world/gloom.ts)
// (`side`, 2026-12-31: the light low along one side of a sky, data/skies.ts: what is left of a sunset is seen the longer) (round 58, "the open world at night lacks darkness": it was 0.24, 0.28, 0.3, 0.2 and 0.28, and the mist alone lit the road: only the lantern, the lamps and the moon's shapes are seen now; the moon's own light on the land is as it was, 0.28, for the moonlit slopes and the shadows it casts were what the night was liked for; `fog` and `openFog`: what the volumetric mist's own light keeps of itself at the deepest of the night under a roof and in the open air. Under a roof it is a fifth, which no floor reached before; in the open air it keeps all of it, as it always had, because the glow of the mist on the heath was what the picture was liked for)

export const WEATHER = {
  first: [300, 780] as const, // seconds of clear sky at the start of a game or a load, before the weather is first chosen (it was chosen at once: one load in four began in rain)
  calm: [240, 840] as const, // seconds of clear skies between spells (round 52: 60 to 220, from 150 to 420, because a test of two hours saw no storm; round 53: too many, it rained 45% of the time)
  spell: [100, 260] as const, // seconds a spell of rain, a thunderstorm or a gale lasts
  ease: 12, // seconds for a spell to come on or pass
  clear: 1.3, // the odds of clear skies against all the region's weather together: another calm follows a calm 1 time in 4
  // The kinds each region knows, by weight (the rest of the time it is clear): rain, a thunderstorm, a gale, the motes of the dream.
  regions: {
    hub: { rain: 5, storm: 3, gale: 1 },
    arkham: { rain: 4, storm: 3, gale: 1 },
    dunwich: { rain: 3, storm: 3, gale: 2 },
    innsmouth: { rain: 4, storm: 3, gale: 2 },
    providence: { rain: 5, storm: 2, gale: 1 },
    vermont: { rain: 4, storm: 2, gale: 2 },
    mountains: { gale: 5, storm: 1 },
    pnakotus: { gale: 4, storm: 1 },
    rlyeh: { rain: 3, storm: 4, gale: 1 },
    dreamlands: { motes: 3 },
    yuggoth: { motes: 2 },
  } as Readonly<Record<string, Readonly<Partial<Record<'rain' | 'storm' | 'gale' | 'motes', number>>>>>,
  quiet: 0.35, // how much of the investigator's noise is lost in it (a rain hushes footsteps; a gale takes them): at its fullest
  rain: 420, // streaks of rain about the lens at its fullest (a thunderstorm: rainStorm)
  rainStorm: 680,
  soak: 0.3, // per second, how fast the ground takes the wet of a rain falling (render/weather.ts; round 34)...
  dry: 0.04, // ...and how slowly it dries once it has passed: puddles are gone in about a minute
  sill: 4, // per second, how fast the wet leaves what is seen as the lens comes in under a roof, whose stone is dry (2026-12-30: it went in one frame, and the yard outside with it)
  haze: { rain: 0.32, storm: 0.5, gale: 0.12 } as Readonly<Record<string, number>>, // how much of the fog's reach a spell takes at its fullest: the rain closes the world in
};

/** What the people say to themselves as the investigator passes (round 34; data/overheard.ts, systems/overheard.ts). */
export const HEARD = {
  range: 6.5, // metres within which a muttering is overheard
  every: 1500, // frames between one overheard and the next, whoever it is (25 s): none is a wall of text
  look: 30, // frames between looks for someone near
  seen: 1.55, // metres above the ground that the line of sight is taken at, both ends
  shown: 6, // seconds a line is shown
};

/** The people shut in behind their doors (2026-12-27; data/shutIns.ts, world/shutInPlan.ts). */
export const SHUT_IN = {
  clear: 0.75, // metres kept clear before their door and their window: nothing strewn stands in the way to either
  arm: 0.56, // metres from the wood one stands to knock at it: as far as the knuckles come (`DOOR` in tools/player/clips/items.py)
  pace: 2.6, // m/s, the last of the way up to it...
  give: 200, // ...and frames after which he lets it be, if something has kept him from it: enough to go round a porch's post
  stride: 0.33, // metres the stone at the door may stand over the land before it: where it is more, a lower one is laid before it
  answer: 17, // frames from the last of the raps to the voice within
  heard: 6, // metres from the door at which whoever is within hears somebody come, and stands still
  peace: 14, // metres about a lit door that no foe keeps a post in: nobody is set upon while they talk
};

/** The sights that cross the dream (round 26; data/wanderers.ts, systems/wanderers.ts). */
export const WANDER = {
  every: 600, // frames between looks for a moment to send one
  chance: 0.22, // of a look that finds the ground clear
  from: [70, 105] as const, // metres from the investigator a file comes out of the dark at...
  pass: [18, 38] as const, // ...and passes them at, at the nearest
  apart: 2.1, // metres between one and the next in a file
  leave: 150, // metres the investigator may be off before it is gone
  stay: 300, // seconds it lasts at the most
};

/** The first hour's hook (round 26; systems/hook.ts): seconds of play before something vast is first heard, and again. */
export const HOOK = { first: 150, second: 780 };

/** What a page sketches (round 26; systems/survey.ts) and the pale columns over Elder Signs not yet found (render/beacons.ts). */
export const SURVEY = {
  reach: 900, // metres: how far off the nearest unfound sign may be for a page to sketch the way to it
  radius: 70, // metres of ground drawn in about it
  beacon: { see: 340, near: 30, height: 60, width: 1.6 }, // how far a column shows, how near it fades, how tall and broad it is
};

/** Points of interest (round 61; data/pois.ts, systems/pois.ts, world/poiPlan.ts, ui/mapMarks.ts, render/poiFx.ts). */
export const POI = {
  reach: 6, // metres past a place's own radius that the investigator is within, to find it
  least: 18, // ...and no nearer than this to its middle
  most: 38, // ...nor further than this: a grove is broad, but its secret is at its heart
  range: 110, // metres: a hoard's chest is set down, and the place's foes' guard is felt, as one nears
  hint: 140, // metres of explored ground about a place that is enough for the map to show its "?"
  ring: 8, // directions about it that the map looks for explored ground in
  every: 15, // frames between a place being looked for, and its dread or comfort felt (systems/pois.ts)
  hear: 100, // seconds before a place speaks again to one who comes back into it
  insight: 1, // what a place that is only strange gives for being found, by default
  see: 260, // metres a phenomenon (render/poiFx.ts) is drawn from
  walls: 2.6, // metres tall the walls of a maze stand
  cell: 4.4, // metres a maze's passages are broad, wall to wall
  /**
   * Round 68, "greater incentives" to explore: when this many of the secrets are found (all realms together) a gift is given, once:
   * star-stones, and Echoes worth `levels` levels at the price of the next (so it keeps its worth from the first hour to the last). The stones
   * come to nine, what one weapon takes to its fifth level (REINFORCE); the Echoes are not in the balance table, as the hoards are not.
   */
  gifts: [
    { at: 6, stones: 1, levels: 1 },
    { at: 25, stones: 1, levels: 2, was: [17, 15] },
    { at: 55, stones: 2, levels: 3, was: [35, 30] },
    { at: 95, stones: 2, levels: 4, was: [60, 50] },
    { at: 146, stones: 3, levels: 6, was: [88, 70] }, // (round 73: the Outer Dark's eighteen made it eighty-eight, at 6, 17, 35, 60 and 88; 2026-11-28: the fifty-eight monuments make it a hundred and forty-six)
  ] as readonly { at: number; stones: number; levels: number; was?: readonly number[] }[], // `was`: the counts this gift was given at in older rounds: a save that has it under one of them has it (systems/poiGifts.ts)
};
