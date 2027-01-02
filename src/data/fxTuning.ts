/**
 * The look of the game's moments (playtest round 20): what a slain foe's Echoes do on their way to the
 * investigator (render/echoFx.ts, echoPath.ts), and the weight a blow has where it lands
 * (render/impactFx.ts). Lengths in metres, times in seconds.
 */

/** A foe's bounty comes away from its body as wisps, hangs a moment, then is drawn into the investigator. */
export const ECHO_FX = {
  wisps: [3, 12] as const, // fewest and most it is parted into: the fewest for a scrap, one more for each 1.6 doublings of Echoes
  doubling: 1.6,
  rise: [0.55, 1] as const, // seconds a wisp unspools upward out of the body...
  hold: [0.1, 0.5] as const, // ...and hangs there, bobbing, before it is drawn
  lift: [1.1, 2.2] as const, // metres a second it leaves the body at, slowing as it rises
  sway: 0.4, // metres a second it circles about where it left, while it rises
  speed: [2.5, 13] as const, // metres a second it is drawn at: at first, and at the most
  quicken: 9, // metres a second, each second
  turn: 5.5, // how sharply it follows its aim: the share of the way to it made good each second
  spiral: 3.2, // metres a second it turns from a straight line, easing as it nears
  arrive: 0.5, // metres from the chest that takes it in
  give: 4.5, // seconds drawn before it is taken in wherever it is
  far: 60, // metres: left this far behind (a long journey) it is taken in at once
  chest: 1.25, // metres above the feet: where the investigator takes it in
  trail: 0.8, // motes it drops a frame (at 60 a second)
  gap: 0.05, // seconds between the sounds of one gathering
};

/** The weight of the investigator's blows as they land (playtest round 20: render/audio/impact.ts and render/impactFx.ts). */
/**
 * A prop right before the lens dissolves (2026-11-03): within `from` metres of the eye a freestanding thing (a stone, a tree,
 * a fence, an Elder Sign's stones) is drawn through an ordered dither, thinner the nearer, and gone within
 * `gone`, so a trunk or a shrine at the frame's edge no longer fills half the picture. Never the ground, a floor or anything
 * facing up more than `flat` (its normal's height), a body, glass, or a wall (render/worldMaterial.ts `nearFade`).
 */
export const NEAR_FADE = { gone: 0.35, from: 1.25, flat: 0.6 } as const;

export const IMPACT = {
  weight: { base: 0.5, damage: 0.35, full: 50, heavy: 0.2, stagger: 0.1, riposte: 0.25, kill: 0.3, keen: 0.25, most: 1.4 }, // a blow's weight: where it starts, what its damage adds (up to `full` of it), what each kind of blow adds; never past `most`
  big: 0.9, // metres of body radius from which a foe is big: a kill of one booms
  sparks: [6, 18] as const, // fewest and most sparks a blow throws, by its weight
  smoke: 5, // puffs from a wound that silver burns
  chunks: [2, 7] as const, // and the ichor it flings
  kick: { push: 0.14, shake: 0.025, seconds: 0.22 }, // the camera's: metres it is pushed toward the blow at a weight of 1, how much it is shaken, and how long it takes to settle
  finisher: 3, // frames more hitstop for a blow that kills or lands as a riposte
};

/** The fire of a horror's blow (render/foeFire.ts; 2026-12-22), metres: a burst's (its body and its skirts by the blow's radius), what stands up out of a mark, and a bolt's splash. */
export const BLOW_FIRE = {
  burst: { tall: 1.2, least: 1.2, most: 7, skirts: 3, perM: 1.6, skirt: [0.4, 0.72], fling: 1.4 }, // of the radius: how tall, how many skirts more a metre, how fast they run out; shares of its height
  pillar: { perM: 2.4, most: 9, within: 0.16 }, // flames a metre of radius; the tallest; seconds within which they all stand
} as const satisfies Record<string, Record<string, number | readonly [number, number]>>;
/** The flames of a shot that burns (render/shotFire.ts; 2026-12-23), in its own size: a shot is some two units long. */
export const SHOT_FIRE = {
  about: [[90, 2.5], [38, 2.1], [142, 2.1], [-14, 1.8], [194, 1.8], [240, 1.5], [300, 1.5]], // the licks about it: which way each stands off the line it flies (degrees; 90: above it), and how tall
  wide: 1.3, // how wide those are drawn
  from: [0.2, 0.45], // how far behind its nose they all begin: a share of its length, and the most
  mantle: { over: 1.6, least: 1.1, tail: 2, slender: 2.2, fills: 0.8 }, // the one body of flame it flies in: how much broader than it is, the narrowest, how far that outreaches its back, but no longer than so many of its breadths; the share of its picture it fills
  body: { dark: 0.2, lit: 1.3, heart: 1.9 }, // how much of its own colour the body keeps away from them, how brightly they light it, and how hot its heart is
} as const;
/** A jet of fire (render/fireJet.ts; 2026-12-23): a trap's nozzle, a sorcerer's beam, of the book's own `jet` seen along its length. */
export const FIRE_JET = {
  body: 0.72, // the share of its picture's breadth it fills where it is broadest...
  burns: 0.9, // ...and of its height it burns over
  over: 1.1, // a picture is so much longer than what is left of the jet...
  slender: 4.2, // ...but no more than so many of the jet's breadths: a longer one is of several, each begun along the way of the last
  every: 0.3, // from the beginning of one to the next, a share of its height
  least: 0.5, // the shortest there is, a share of the first
  fades: 0.26, // the share of a picture over which one begun along the way comes in
  rise: 0.3, // how far its end is lifted by its own heat, a share of its length
  balls: { every: 1.3, least: 3, most: 9, fills: 0.74, first: 0.3 }, // as it is seen by whoever stands in its way: a ball of it to so many of its breadths, how many, the share of its picture one fills, and how great the first is
  gain: 1.1,
} as const;
/** A body that burns (render/bodyFire.ts; 2026-12-23): the Alchemist's, as he dies. */
export const BODY_FIRE = {
  great: [[0, 1.75], [0.62, 1.3], [-0.66, 1.4]], // the tall ones behind it, that it stands dark within: to its side (1: half its breadth), and how tall, a share of its height
  licks: 10, // the lesser ones: at its edges, and before its feet
  tall: [0.5, 0.8], // how tall those stand at its shoulders and at its feet
  climbs: 0.3, // the share of its burning the fire takes to run up it...
  takes: 0.12, // ...and each flame to stand whole
  low: 0.32, // how much of a flame's height is left it when nothing is left of the body
  sinks: 0.14, // the last share of the burning, over which it goes out
  light: { power: 1.1, halo: 1.7 }, // of a camp fire's; metres of its glow about a body a metre tall
} as const;
/** Flasks of lamp oil (round 29; 2026-12-22: their fire is the book's, render/fireBook.ts): the glass in flight, its trail, the burst where it lands and the fire it leaves. Render only. */
export const FLASK = {
  trail: { embers: 30, smoke: 7, rag: 0.5 }, // particles a second behind a flask in flight; metres of the flame at its neck
  burst: { tall: 1.7, skirts: 8, drops: 30, shards: 16, smoke: 7, flash: 0.3, widest: 2.2, blast: 0.95, wave: 0.8 }, // at a landing: the body of fire thrown up (× the pool's radius) and how many smaller ones are flung out about it; burning drops, glass, smoke; seconds of its flash; the widest pool it goes up as; and for a salt that goes up all at once, the share of its reach the fire fills, and how strong a wave it sends over the grass and the mist
  pool: { perM2: 2.6, whole: 1.9, tall: [0.55, 1.3], runs: 0.3, grows: 0.18, dies: 1.3, embers: 0.9, smoke: 0.32 }, // the oil burning (and a horror's fire that burns on where it stood): flames a m² up to a pool of `whole` metres' radius (a wider one's are as many, and larger); metres tall at the rim and in the middle; seconds it takes to run out, a flame to stand up, the rim to go out before its end; embers and smoke a second a m²
  light: { height: 0.9, burst: 1.5, power: 0.85 }, // its light: metres over the ground, and how much of a camp fire's it gives as it goes up and as it burns
  burnt: { reach: 1.12, seconds: 14, cools: 5 }, // the ground it leaves: × its radius; seconds until the mark has gone, and until its last ember has
  colour: { flame: [1, 0.55, 0.16], core: [1, 0.86, 0.45], glass: [0.5, 0.62, 0.5] } as const,
  capacity: 8, // flasks drawn at once
};

/** The lantern's shadows (round 34, render/lanternShadow.ts): where the moon casts none (under a roof, in a dungeon, a moon below the horizon), one depth map is drawn from the investigator's chest in the way the camera looks, of the solid things about them. Lengths in metres. */
export const LANTERN_SHADOW = {
  size: 2048, // texels a side (2026-12-27: it was half that, and its solids were the plain boxes a body walks into)
  fov: 150, // degrees the map looks through: outside it a surface is lit (and the shadows fade out toward its edge)
  notch: (10 * Math.PI) / 180, // radians the map's aim steps by, and...
  hold: (17 * Math.PI) / 180, // ...how far the look must go from the aim held before it steps (round 35: so the shadows' edges do not crawl)
  near: 0.35,
  reach: 2.5, // how far past the lantern's own range the map looks (sanctuary oil's light goes farthest, and a lens carries it farther yet: 10.8 m)
  height: 1.25, // above the investigator's feet that the map is drawn from: their chest, which is never inside a wall
  strength: 0.92, // the share of the lantern's light a shadow takes away (the rest leaks round: a wall is not black)
  bias: 0.012, // metres a surface is held from its own shadow (shaders/softShadow.ts: it is read along the surface, so it needs no more)
  offset: 0.012, // metres a point is pushed off its surface along the normal before it is looked up
  edge: [1.2, 0.05], // a shadow's edge: texels at the least, the share of half the map at the most
  broad: 0.05, // the half of its flame's breadth, metres: how soon the edge of a shadow goes soft behind what throws it
};

/** What a flame burns within, so that it throws no shadow of its own light: the fire shows between the brands of a pyre and over a censer's rim, and is wider than any point its map could be drawn from. By a set piece's name (tests/lampShadows.test.ts finds any that is not here). */
export const BURNS_THROUGH: ReadonlySet<string> = new Set(['firepit', 'bm_pyre', 'wa_sen_pyre', 'col_censer', 'cleft', 'vent']);

/**
 * The lamps' shadows (round 35, render/lampShadows.ts): the nearest torches, braziers, street lamps, lit windows and a stage's great lights each
 * cast, all round (2026-12-27: it was three of them at a time, each toward the investigator alone, so most of a hall's light went through
 * its pillars). Six faces about each, all in one atlas.
 */
export const LAMP_SHADOWS = {
  count: 8, // lamps at a time
  size: 512, // texels a side of one face
  fov: 100, // degrees a face looks through: a little past the ninety it answers for, so that what is looked up about a point lies on the one face
  near: 0.3, // metres from the flame before which nothing casts: what it burns in
  reach: 2, // metres past the lamp's own range a face looks
  strength: 0.94, // the share of that lamp's light a shadow takes
  bias: 0.012, // metres a surface is held from its own shadow (shaders/softShadow.ts: it is read along the surface, so it needs no more)...
  offset: 0.012, // ...and is pushed off itself along its normal
  edge: [1.1, 0.14], // a shadow's edge: texels at the least, the share of half a face at the most
  broad: { torch: 0.07, lamp: 0.06, fire: 0.16, window: 0.24, great: 0.34 }, // the half of a flame's breadth, metres: how soon the edge of a shadow goes soft behind what throws it
  fade: 0.35, // seconds a lamp's shadow takes to come in, and to go
  budget: 9, // faces drawn in a frame of what stands, at the least a whole lamp's (what moves is laid over them in every frame: CASTER_MOTION)
  every: [2, 4], // frames between one lamp's drawings of what stands, whose flame sways and whose signs swing: the nearest two, and the rest
  rooms: 1.15, // what a lamp, a torch, a fire and the investigator's lantern give under a room's roof, against what they gave (2026-12-28: the corners' dark and what now stands in the light took about a tenth of a room, and only the horrors' halls, which take none of this, were to grow darker: what is lit is as bright as it was, what is hidden is dark)
};

/**
 * What casts, told apart by whether it stands or moves (render/casterMotion.ts; 2026-12-30): what stands is kept in the lamps' maps from frame to
 * frame, what moves is laid over them in each.
 */
export const CASTER_MOTION = {
  slack: 0.002, // metres a thing may stir and still stand: less than any map can tell
  settle: 30, // frames it must lie still before it is taken for standing...
  both: 90, // ...and frames more it is laid over the maps as well, till each of them has been drawn with it
  crowd: 256, // the most things drawn as one mesh whose whereabouts are looked up, one by one (more: they are taken to be anywhere)
};

/** The moon's shadows (round 34, render/moonShadow.ts): one depth map drawn from the moon over the investigator. Lengths in metres. */
export const SHADOW = {
  size: 1536, // texels a side: with `range`, a texel is 4.4 cm (round 54: it was 1024 and 6.6 cm, which a house's foot and a trunk's are within)
  range: 34, // half the width of ground the map covers about the investigator (the shadows fade out toward its edge)
  depth: 300, // how far the map looks along the moon's rays, about the investigator (2026-12-31: it was 160, under a high moon; at eleven degrees a hill 25 m high shades the ground 130 m from it)
  strength: 0.94, // the share of the moon's light a shadow takes away (the rest is the sky's, and what the land gives back)
  bias: 0.035, // metres a surface is held from its own shadow, more where it turns from the moon (round 54: 0.07, which left a hand's breadth of lit ground, a gap, under a wall's foot)
  offset: 0.06, // metres a point is pushed off its surface along the normal before it is looked up (round 54: 0.12)
  far: { size: 1024, range: 130, depth: 420, every: 3, bias: 0.3, offset: 0.25 }, // round 113: a second map past the first, so the hills, houses and woods far off keep their shadows: half its width (a texel is 25 cm), its depth, drawn every so many frames, its bias and offset in metres
};

/** Eyes out of the mist (round 35, render/creatureViews.ts): in a mist, a creature that sees the investigator shows its eyes from far off, glowing out of it. */
export const FOG_EYES = {
  from: 0.03, // the mist's thickness (density at the ground) from which they come
  span: 0.05, // ...to full over this much more
  reach: 38, // metres past the usual eye glow range at full mist
  boost: 0.55, // more glow
  swell: 0.9, // and a larger halo
  sees: 0.3, // how plainly it must see the investigator (perception.ts `sight`)
  rise: 1.4, // per second: the eyes come out over a second...
  fall: 0.7, // ...and go back over two
};

/**
 * The marks a boss's blow lays on the ground (round 70, asked: "more subtle in design and fade away quicker after the attack landed";
 * render/decals.ts, groundFx.ts). The edge is thinner and the fill, the hatching, the flash and the outline are quieter, so a mark
 * says where the blow falls without covering the floor; what a blow leaves goes sooner. Each is a share of what it was.
 */
export const INDICATOR = {
  edge: 0.1, // metres: the width of a mark's bright edge (0.16)
  line: 0.72, // how much of its light the edge and the front of the fill keep
  body: 0.6, // ...the fill, the ring band, the swirl and the hatching
  flash: 0.5, // ...the flash and pulse of a mark that is full, as the blow falls
  outline: 0.6, // ...the dark line about an edge
  beat: [4.9, 4.55] as readonly [number, number], // radians its light beats through as it fills, by the fill and by its square: quicker and quicker, a beat and a half in all, however long the wind-up (0.6 s, most of them)
  scar: 0.3, // a scar's life (seconds): burnt ground goes in a third of the time
  hold: 0.6, // a held ring's life (the ways' wearing ground): drawn in, held and let go
};

/** The pools a blow leaves on the ground (render/spatPools.ts, shaders/spatPool.ts; 2026-12-28): all of the hurtful round is covered, but for a few hands' breadths at its edge. */
export const SPAT = {
  bare: 0.07, // the most of the round it hurts on that its edge leaves bare, as a share of its radius...
  tongues: [0.26, 0.5], // ...and how far the tongues reach beyond that in which it ran out: a share of its radius, and the most metres
  creeks: 0.06, // the small bays and points between them
  torn: [0.09, 0.2], // the metres its edge is torn in and out besides: a share of its radius, and the most
  flung: [0.3, 0.7], // how far beyond its edge drops lie: a share of its radius, and the most metres
  soaks: 0.16, // metres of ground about it that are soaked...
  soaked: 0.5, // ...and how dark they are beside it
  lies: 0.048, // metres over the floor: over a carpet (render/floorInlay.ts), under the marks of a coming blow (render/decals.ts)
  drops: 0.34, // metres of its edge to a drop, where there is one
  lip: 0.16, // metres from its edge over which its lip is round
  thins: 0.4, // metres from its edge to where it hides the floor...
  thin: 0.4, // ...and how much of it is hidden at its very edge
  uneven: 0.05, // metres it lies thicker here than there: what breaks a light in it into gleams
  gleams: [0.0001, 0.004], // the spread of its slopes: how small a gleam is at the investigator's feet, and across a court
  gleam: 0.22, // how brightly it gleams...
  most: 1.2, // ...and the most
  mirror: 0.5, // how much of a mirror it is seen along itself: thicker stuff than water
  runs: 14, // frames it takes to run out to its edge
  dries: 18, // and those over which it thins away at its end
  palest: 0.1, // the brightest its stuff may be of itself: wet and darker than the flags it lies on...
  dust: 0.2, // ...but for dust
  rim: 0.6, // the light it gives of itself, along its edge...
  within: 0.2, // ...and in it, less and less toward its middle
  shine: 0.62, // both against its maker's lifted colour
} as const;

/** 2026-12-28, the round of floor a lamp guards from a horror that cannot bear the light (render/lampRound.ts): light on the hall's own floor. */
export const LAMP_ROUND = {
  lift: 0.45, // how much more of the floor is seen within it
  soft: 0.5, // metres from its edge over which that comes in
  hem: 0.2, // metres in from its edge to the middle of its bright hem, which is about that wide...
  bright: 0.16, // ...and the light of it
  veil: 0.006, // light on what is within, however black the floor
} as const;

/** The passes that seat a thing on its ground (render/grounding.ts, shaders/grounding.ts; 2026-12-27). How strong they are: LIGHTING.ao, .gi and .contact. */
export const GROUNDING = {
  lines: 3, // the lines through a point along which its horizon is looked for, either way...
  steps: 6, // ...in so many steps, closer together the nearer to it
  widest: 0.28, // the most of the picture's height a line may run
  march: 12, // the steps of the way to a light
  leaf: 0.45, // how much of the light from all round a leaf or a blade of grass hides, of what a stone there would (shaders/grounding.ts)
  body: 0.4, // how much of the dark where things meet a body takes: it has a light of its own to be read by (data/bodyLight.ts), and no shadow at its foot is laid on it
  shines: [1.6, 2.4] as const, // the brightness (a pixel's brightest channel) over which what shines of itself is spared
} as const;

/** How the picture is lit and finished (round 39, render/shaders/post.ts and world.ts): what the shadow maps cannot give. */
/** Round 113: metres over which a particle thins out before the ground or wall behind it, so a cloud of dust or smoke meets it softly (render/softParticles.ts). */
export const PARTICLE_SOFT = 0.45;

export const LIGHTING = {
  ao: { strength: 0.98, direct: 0.86, power: 2.1, radius: 2.4, reach: 60 }, // the dark where things meet (2026-12-27: render/grounding.ts; it was 0.85 over 0.75 m, and one part in a hundred of the picture; the day after, from 0.95, 0.62 and 1.5, at which boots and headstones still stood a little loose at the game's own size): the share of the light from all round that a point shut in on every side loses, and of a light's own; the power that deepens it; metres it looks about; metres from the lens it is gone by
  gi: { strength: 1.1 }, // how much of its own light what stands near gives back to a point it rises over
  sheenMirror: { strength: 0.55, reach: 14, depth: 0.9, ripple: 0.006 }, // round 113, wet ground mirrors what stands over it: the most it shows, metres the mirrored ray is followed, metres deep a thing is taken to be, how much the wind ripples it (2026-12-31: 0.025, for the rain, whose rings are drawn in it now)
  contact: { strength: 0.92, reach: 0.7, lamps: 1.1, depth: 0.32, far: 48 }, // the shadow at a thing's foot (round 113; 2026-12-27: from every light, not the moon and the lantern alone): the share of a light a point loses at most to what stands across its way to it; metres the way is followed to the moon and the lantern, and to a lamp or a great light; metres deep a thing is taken to be; metres from the lens it is gone by
  bloom: { strength: 0.55, from: 0.8, knee: 0.7, wide: 0.62 }, // what shines bleeds into what is about it (2026-12-12: gathered from the scene's true brightness over five scales, render/bloom.ts; it was twelve taps in two rings from 0.58, which took a pale lit wall for a light): the strength, the brightness it begins at, how soft the start is, the share each wider scale keeps of the one within it
  vignette: 0.42, // how much the picture's corners darken, so the eye is kept toward the middle
  sky: 1.05, // the ambient on a surface facing straight up (the sky's), against... (round 54: 1.3 and 0.55, which left shade too bright against what the light reaches)
  ground: 0.38, // ...one facing straight down (what the dark ground gives back)
  sheen: { stone: 0.35, power: 30 }, // stone catches a restrained glint; rain adds its own wet sheen
  flicker: { lantern: 0.045, speed: 7 }, // how much the lantern's light breathes, and how fast
};

/**
 * The light given its range (2026-12-12, asked: "dramatically improve the overall lighting and general atmosphere"; docs/DECISIONS.md). The
 * world is drawn into a picture that holds more than white (a half-float target: render/pipeline.ts), so what shines may be brighter than what
 * it shines on; the post pass rolls the brightest back to the screen's white without losing its hue (shaders/tone.ts); and a lamp's own light
 * keeps its own colour through the realm's grade, so a pool of lamplight is warm in a cold land (shaders/lightKeep.ts).
 */
export const HDR = {
  knee: 0.72, // the brightness (a pixel's brightest channel) the picture is as drawn up to: below it nothing authored before is changed
  rate: 0.62, // how quickly what is brighter rolls off to white past the knee (higher: sooner)
  white: [1.5, 6] as const, // the brightness from which a light's core loses its hue toward white, and where it is white whole
  blanch: 0.7, // the most of its hue it loses
  keep: 0.8, // the share of its own colour a lamp's light keeps through the realm's grade (0: graded as the moonlight is, as before)
  keepMost: 0.7, // ...the grade's share past which no more is taken back (a failing mind drains the lamplight with the rest)
  // how much brighter than its drawn colour a thing that shines is (1: as before)
  emit: { flame: 2.6, pane: 1.7, halo: 1.3, moon: 2.2, lit: 1.6 }, // a flame's pixels, a lit window's glass, a lamp's halo, the moon's disc, and whatever else is lit of itself (a lamp's glass, a rune, the lantern's wick)
};

/**
 * The light on the investigator (2026-12-23; render/shaders/playerShade.ts): a flame's light on him by the way he faces it, where everyone else takes an even share. Of a
 * pair, the first is what a side turned wholly from the flame takes and the second what looks straight into it; over a body they come to the first and a third of the rest.
 */
export const PLAYER_LIGHT = {
  own: [0.5, 1.9] as const, // his own lantern's light (LANTERN.self), from its flame at his hip...
  near: [1.7, 0.75, 1.1] as const, // ...which is this much stronger on the cloth beside it, and this much weaker by so many metres off: his hem and his boots are in it, his hat is not
  lamps: [0.35, 2.1] as const, // a lamp's, a fire's, a window's
  shoulder: 0.7, // the brightness (a lit colour's brightest channel) past which he is held back softly, never past LANTERN.selfMax: his brightest side keeps its shape
  bounce: 0.06, // what the ground he lights throws back at what of him faces down
  power: [5, 46] as const, // how tight a highlight is on dull wool, and on polished metal
  gloss: 0.62, // how strong it is on what is wholly glossy (it goes by the gloss squared)
  metal: [0.72, 0.92] as const, // the gloss from which a highlight takes the colour of what it lies on, and where it is all of that colour: brass glints gold, wet leather white
  glint: 0.4, // his own lantern's share of a highlight on him: it is never out of reach
  plain: [0.5, 0.62] as const, // the gloss from which a thing he carries shows nothing of its part's drawn pattern (wood's grain, cloth's patches): lacquer, horn and metal are plain
};

/**
 * 2027-01-02: the other people by a lamp of their own. Nothing held them back, as the investigator has been since playtest round 5: a priest in black,
 * on his knees an arm's length from his lantern, was a yellow figure with a yellow face, paler than the flame. They keep a share of its hue and a shape.
 */
export const PEOPLE_LIGHT = {
  hue: 0.5, // how much of a lamp's colour they take (all of its brightness): Arkham's lamps are yellow-green, and skin and white linen were that and nothing else
  shoulder: 0.4, // the brightness (a lit colour's brightest channel) past which they are held back softly...
  most: 0.76, // ...and what it never passes: at 0.9 a face in two lanterns (its own and the investigator's) still had no features at 640 × 360
};

/** How steeply a texel of a mount's page may lean from its skin (a tangent: tools/mounts/relief.py `STEEPEST` writes the page by the same). */
export const MOUNT_LEAN = 1.25;

/**
 * What a mount's brass and lacquer give back of the land about them (2026-12-27): brass was as bright on every side as paint is. The light at a point, by
 * where the mirror of it looks: at the `ground`, straight down and toward the land's edge; and over that edge, `soft` wide, at the `sky`, low and high.
 * `metal`: how much of a metal's own look is that, and how much `deeper` its colour is for it; `lacquer`: how much of it lies on enamel, wet leather and a groomed
 * coat, seen straight and aslant, by their gloss squared.
 */
export const MOUNT_MIRROR = {
  ground: [0.28, 0.68] as const,
  sky: [1.6, 0.66] as const,
  soft: 0.14,
  metal: 0.9,
  deeper: 0.4,
  lacquer: [0.055, 0.38] as const,
};

/**
 * The body of what shines of itself (2026-12-23): it is as bright as its colour where it is looked straight into, and `rim` of that at its edge, where there is less of it behind; `whole`: how
 * nearly it must face the eye to be seen whole. What lies on the ground is seen aslant from a man's height and keeps `lies` of a face turned to the eye, or a floor's glyphs would dim ahead.
 */
export const GLOW_FORM = { rim: 0.4, whole: 0.8, lies: 0.75 };

/**
 * How the night shows what the world is made of (2026-12-12; render/shaders/material.ts, docs/DECISIONS.md): the moon's fill on every face, each
 * material's own answer to a light, its weathering, and the roads' wear.
 */
export const MATERIAL = {
  fill: [0.7, 0.6, 0.8] as const, // the moon's fill: its share of the moon's light on a face turned to the sky, the share of that a face turned down keeps, how far it is cooled toward blue
  // a highlight by what a face is made of: strength, tightness, the share of its own colour the highlight keeps (metal's glint is its own colour)
  gloss: {
    metal: [0.85, 34, 0.75], // iron and brass: a tight glint, in the metal's colour
    hide: [0.26, 7, 0.35], // worn leather: broad and soft
    wood: [0.1, 14, 0.2], // damp grain
    bark: [0.1, 14, 0.2],
    clapboard: [0.12, 16, 0.1], // old paint
    panel: [0.14, 18, 0.2],
    joinery: [0.2, 16, 0.15], // a door's paint, or its wood rubbed smooth
    shingle: [0.2, 20, 0], // slate under the moon
    tile: [0.22, 30, 0],
    parquet: [0.2, 24, 0.2],
    water: [0.5, 40, 0],
    mere: [0.5, 40, 0], // (2026-12-23: the grounds of render/textureGroundFar.ts)
    lava: [0.34, 26, 0], // black glass
    cyclops: [0.2, 22, 0], // never dry
    // (2026-12-23: what one place alone is built of, render/texturePlaces.ts)
    obsidian: [0.4, 30, 0],
    onyx: [0.3, 34, 0], // polished
    marble: [0.16, 26, 0],
    octa: [0.1, 18, 0], // worn by a hundred and fifty million years of feet
    keyed: [0.12, 20, 0],
    wrack: [0.34, 24, 0], // wet
    encaustic: [0.2, 28, 0],
    mosaic: [0.24, 30, 0],
    tomette: [0.12, 18, 0.2], // waxed
    boards: [0.05, 12, 0.2],
    drowned: [0.34, 24, 0], // wet
    mycel: [0.24, 14, 0], // slick
    fungus: [0.16, 12, 0],
    bone: [0.08, 14, 0],
    starstone: [0.1, 16, 0], // soapstone
  } as Readonly<Record<string, readonly [number, number, number]>>, // (stone, rock, brick, slab, cobble and plaster: none. Stone is rough and drinks the light)
  woven: [0, 0, 0] as const, // carpets, canvas, hangings: none, nor (their tightness is 0) the streak a lamp throws over a floor (2026-12-28: a carpet shone as damp flags do)
  // weathering by what a face is made of: rain's streaks down what stands upright, moss on its ledges
  grime: {
    stone: [0.8, 0.55], rock: [0.5, 0.7], slab: [0.7, 0.5], cobble: [0.5, 0.6], setts: [0.5, 0.6], brick: [1, 0.4], clapboard: [1, 0.15], shingle: [0.6, 0.45], wood: [0.6, 0.2], boards: [0.8, 0.25], joinery: [0.5, 0.08],
    hewn: [0.7, 0.55], rubble: [0.7, 0.6], basalt: [0.6, 0.35], elder: [0.7, 0.4], frieze: [0.6, 0.35], onyx: [0.3, 0.15], drowned: [0.5, 0.6], wrack: [0.3, 0.6], marble: [0.5, 0.25], starstone: [0.35, 0.35], bone: [0.5, 0.2],
    bark: [0.6, 0.2], plaster: [0.9, 0],
  } as Readonly<Record<string, readonly [number, number]>>,
  // a realm's roads: cobbles gone, dirt drifted in, water standing in the hollows, how ragged the edge is (0..1 each; a realm not named takes `road`)
  road: [0.35, 0.5, 0.3, 0.3] as const,
  roads: {
    hub: [0.15, 0.4, 0.2, 0.2], // the college keeps its walks
    arkham: [0.5, 0.6, 0.45, 0.35], // a town in decay
    innsmouth: [0.8, 0.7, 0.9, 0.5], // half its cobbles gone, and the tide in the holes
    dunwich: [0.6, 0.8, 0.8, 0.6], // ruts
    providence: [0.2, 0.4, 0.3, 0.2],
    vermont: [0.5, 0.7, 0.6, 0.5],
    dreamlands: [0.1, 0.3, 0.1, 0.15], // roads no cart has worn
    rlyeh: [0.3, 0.2, 1, 0.3],
  } as Readonly<Record<string, readonly [number, number, number, number]>>,
  // a realm's standing damp (0..1): its stones wet with no rain
  soak: { rlyeh: 0.7, innsmouth: 0.22 } as Readonly<Record<string, number>>,
};

/**
 * Where things meet the ground (round 54; world/groundContact.ts, render/terrainMesh.ts, render/baseCover.ts): a house, a tree or a stone is not set
 * on the land like a model on a table. The terrain about its foot is darkened and turned toward bare earth in its vertices, an irregular
 * edge to it, and a few roots, tufts and pebbles stand where the two meet. Lengths in metres.
 */
export const GROUND_CONTACT = {
  dark: 0.62, // the share of its light the ground loses at the very foot of a thing, falling away smoothly to its reach (no ring, no halo)
  soil: 0.7, // how far the ground's tint is turned to bare earth at the foot
  earth: [0.5, 0.38, 0.28] as readonly [number, number, number], // the earth's tint (the terrain's own tints are about this bright)
  snow: { dark: 0.5, soil: 0 }, // 2026-12-23: the shares of those two where what a thing stands in is snow: it lies up against it, and no earth shows
  reach0: 1.1, // how far from a footprint's edge the ground is touched: this, ...
  reachPer: 0.55, // ...and this much more for each metre of the thing's own size (its radius, or the root of its two half-sides)...
  reachMax: 3.4, // ...at most this far
  wobble: 0.45, // metres by which the earth's edge is broken up by noise: a patch, not a ring
  minSize: 0.2, // things slimmer than this (a lamp post, a cross, a fence) leave no mark
  cover: { tufts: 0.7, roots: 4 }, // the plants about a base: tufts to each metre of reach, and roots about a tree's foot (render/baseCover.ts)
};


/**
 * The lights Nyarlathotep has a say in (2026-12-24, Phase 20e, render/pharaohLights.ts), in frames of his changes of phase, as his clips have
 * them (tools/creatures/creatures/nyarlathotep_change.py, nyarlathotep_beats.py): the lamps go out as his raised hand closes, and are lit
 * again once the curtain is drawn; the crown is out on the frame his face is in another hand.
 */
export const PHARAOH_LIGHTS = {
  lampsOut: 50,
  snap: 9, // frames they take to go,
  lampsLit: 214,
  relight: 70, // and to come up again
  hall: 26, // metres past his ring that the hall's lamps stand
  crownOut: 128,
  dims: 22,
  brow: 2.1, // metres from his feet to his crown's band, where he is drawn as his picture
  above: 0.35, // and the light is that far over his head's middle
  strength: 5, // times a carried lantern's: his hall is paved with black stone, and a lantern's own light is hardly seen on it (one lantern's in the arena, on its pale ground)
} as const;

/**
 * Lights that last a moment (round 83, render/flashLights.ts): the flash at the heart of a foe's blow and a foe's bolt in flight light the ground, the bodies and the mist about them. They take the slots of the farthest of the world's own lamps, so no shader gets a loop longer.
 * Round 87 (XDro: the hit flashes were too much, and a blow of the investigator's already lights the creature it lands on): the investigator's shot and blow lay no light, only a foe's blows, shots and bolts do, and the lights are small and short: the strongest is about a torch's (1.1; a fire is 1.8, a street lamp 2.6), the usual about half of it.
 */
export const FLASH_LIGHTS = {
  slots: 2, // the most at once
  reach: 46, // metres from the investigator: farther, none is chosen
  attack: 0.03, // seconds a flash takes to come to its height (a fall as quick and as long as its life follows)
  burst: { strength: 0.7, per: 0.12, most: 1.2, range: 3, rangePer: 1.2, rangeMost: 10, seconds: 0.2 }, // the flash at the heart of a foe's blow: by its radius
  bolt: { strength: 0.5, per: 0.25, most: 1, range: 3, rangePer: 1.2, rangeMost: 6.5, seconds: 0.1 }, // a foe's bolt of light or fire in flight, kept up each frame
  white: 0.35, // how much of white is mixed into a blow's colour (a light is not a hue: nothing it falls on reads as an anomaly)
} as const;

/** The mist a moving body carves (round 83, render/mistWakes.ts, shaders/fog.ts): the low mist parts before and about whatever moves through it, closes slowly behind it in a trail, and turns about its edge. Metres. */
export const MIST_WAKES = {
  slots: 8, // the most at once (the nearest moving bodies; the investigator's is always one)
  reach: 44, // metres from the lens: farther, none is laid
  minSpeed: 0.7, // metres a second a body must move at to part it
  fullSpeed: 4.5, // ...and the pace at which it parts it wholly
  radius: [0.9, 6] as readonly [number, number], // its breadth: the body's own, at least and at most
  trail: 1.1, // seconds of its travel the trail behind it is long...
  trailMost: 4.5, // ...at most this many metres
  strength: 0.72, // the share of the mist it clears at its heart, at the most
  turn: 0.9, // how far the mist is turned about its edge: this much of its breadth
  height: 3.2, // the height the mist is parted to
  waiting: { ahead: 7.5, breadth: 2.5, clears: 0.86, high: 3.4 }, // 2027-01-02: about somebody who waits at their place: metres of it toward the lens, its breadth there, the share of the mist that is gone at its heart, and how high (at 3 m, 0.7: in the rain nothing was seen of them from the path)
} as const;

/**
 * Prints in soft ground and what a body's breath and feet raise (round 83; render/creatureTracks.ts, render/creatureAir.ts). The ground a
 * region has underfoot decides it: how dark a print is, how long it keeps, the colour it is pressed in; only soft ground keeps one.
 */
export const PRINTS = {
  capacity: 220, // the most prints at once (the oldest is taken over)
  reach: 32, // metres from the lens that bodies are tracked and prints laid
  minSpeed: 0.5, // metres a second a body must move at to leave one
  stride: [0.45, 1.1] as readonly [number, number], // metres between the prints of one body: this, and this much more for each metre of its radius
  soft: {
    snow: { strength: 0.62, seconds: 80, tint: [0.2, 0.23, 0.34] },
    mud: { strength: 0.7, seconds: 55, tint: [0.075, 0.06, 0.05] },
    sand: { strength: 0.4, seconds: 26, tint: [0.34, 0.26, 0.18] },
    dirt: { strength: 0.34, seconds: 20, tint: [0.13, 0.1, 0.075] },
    leaves: { strength: 0.26, seconds: 14, tint: [0.1, 0.07, 0.05] },
    grass: { strength: 0.16, seconds: 9, tint: [0.06, 0.1, 0.07] },
  } as Readonly<Record<string, { strength: number; seconds: number; tint: readonly [number, number, number] }>>,
  fade: 0.45, // the share of a print's life it fades over at the end
  /** A body whose tale gives its prints (2026-12-12): round, fan-lined, sunk deep and tarry, kept long, pressed into any ground it treads
   * (the Dunwich Horror: "great raound prints as big as barrel-heads, all sunk daown deep ... covered with lines spreadin' aout from one
   * place, like as if big palm-leaf fans ... hed of ben paounded daown into the rud"; "all sticky with stuff like is on the blowed-up
   * haouse"). `size`: a print's radius in metres; `fan`: the lines in it; `tar`: its colour; `feet`: prints a stride of a body drawn as
   * its picture (a model's are where its clips set each sole down). */
  own: (__DEMO__ ? {} : { // (none in the demo, which has no Horror)
    dunwich_horror: { size: 0.37, fan: 9, strength: 0.95, seconds: 240, tar: [0.035, 0.03, 0.028], feet: 3 },
  }) as Readonly<Record<string, { size: number; fan: number; strength: number; seconds: number; tar: readonly [number, number, number]; feet: number }>>,
} as const;

/** How an unseen body (the Dunwich Horror: `c.unseen`) comes into sight as it is dusted and goes again as the dose wears off, by the
 * dither (2026-12-12: it was there or not, a pop): seconds to show whole, and to go. */
export const UNSEEN_FADE = { in: 0.4, out: 1.5 } as const;

/** The cold breath and the dust of a hard run (render/creatureAir.ts). */
export const BODY_AIR = {
  reach: 14, // metres from the lens that a body breathes a cloud
  breathSeconds: [2.2, 3.4] as readonly [number, number], // between one breath and the next: this, and this much more, by the body
  breath: { color: [0.82, 0.86, 0.9] as readonly [number, number, number], alpha: 0.26, size: 0.16, grow: 3, seconds: 1.15 },
  dustSpeed: 3.6, // metres a second a body must run at to raise dust from dry ground
  dustSeconds: 0.5, // between its puffs
  dustReach: 22,
} as const;

/** A horror's presence in the picture (render/bossPresence.ts, bossFootfalls.ts, creatureViews.ts). */
export const BOSS_PRESENCE = {
  height: 4, // metres: a body this tall, or any that is fought as a horror, leaves footfalls
  minSpeed: 1.2, // metres a second it must walk at
  stride: 0.55, // a stride's length, in its heights
  least: 0.12, // the least presence (render/presence.ts presenceOf) at which a stride is felt
  shake: 0.035, // metres of camera jolt at a stride, for a body of eight metres at its foot
  fore: 0.6, // the share of it a hand or a forefoot gives
  gap: 0.18, // seconds between two of one body's (a body of many soles)
  voiceAttack: 0.06, // seconds a voice's loudness takes to rise in the picture...
  voiceRelease: 0.2, // ...and to fall
  breathe: 0.016, // the share of its height a picture swells by at the loudest of its voice, its feet kept where they are
  eyes: 1.6, // how much brighter its eyes burn at the loudest, and
  glints: 2.4, // its glints' gain
  deepGlints: 0.8, // the share more its glints burn in its last phase than in its first
  bodyGlow: 0.12, // how much brighter a colossus's built body is lit in its last phase and in a loud word
  halo: { size: 0.9, gain: 0.34 }, // the halo about its body in the colour of its blows, in its heights, and how bright in its last phase
} as const;

/** What a person has that moves of itself (render/figureGaze.ts, figureSway.ts, figureBlink.ts, personLife.ts, the world shader; round 83): the people met only. No run-lean, no breathing, no sway of the body. The investigator's lantern and scarf are the player rebuild's. */
export const FIGURE_LIFE = {
  gaze: {
    range: 7, // metres a person sees the investigator from
    near: 0.6, // and does not look at them closer than
    turn: 0.9, // rad a head turns, at most; beyond it the body is the body's
    reach: 2.4, // rad off their front at which the eyes let go, fading from `turn`
    pitch: 0.25, // rad, up or down
    follow: 7, release: 4, // per second: how quick the head comes round, and goes back
  },
  wet: [0.05, 0.09] as readonly [flat: number, up: number], // how much darker a person's cloth is in a soaking rain, and the more that surfaces facing the sky take (the world shader)
  dust: 0.8, // the share of the realm's matter (snow, drifted sand, soot) that lies on what faces up on a person met out of doors (the world shader)
  /** What hangs loose, by kind: the lean (rad) a whole breeze, a walking pace and a hard turn each give it, the most it leans, its spring (per s²) and damping (per s), and how it flutters (rad, per s). A hat is carried on the head, so it leans the other way. */
  loose: {
    hat: { wind: 0.07, walk: 0.05, turn: 0.035, most: 0.13, spring: 120, damp: 10, flutter: [0.012, 2.3] },
    shawl: { wind: 0.16, walk: 0.1, turn: 0.07, most: 0.3, spring: 55, damp: 6.5, flutter: [0.02, 1.7] },
    scarf: { wind: 0.34, walk: 0.24, turn: 0.15, most: 0.55, spring: 40, damp: 4.5, flutter: [0.05, 2.9] },
    tail: { wind: 0.1, walk: 0.0, turn: 0.1, most: 0.22, spring: 50, damp: 6, flutter: [0.015, 1.9] },
  },
  slice: 1 / 120, // seconds: the spring is stepped in slices this long, so it settles the same at any frame rate
  gale: 2.2, // the world's wind (uWind) at which the cloth is blown as hard as it goes
  blink: { cell: 4.2, shut: 0.14, doze: 0.88 }, // seconds in which each person blinks once (somewhere in it), the length of a blink, and how nearly shut the eyes of one dozing on their feet are
} as const;

/** Whoever speaks is seen to speak (render/speakingNow.ts; 2026-12-29). Angles are rad, times seconds. */
export const SPEAKING = {
  never: ['ed', 'clapham_lee'] as readonly string[], // who writes what they say, and only makes a sound beside it; and whose face is wax: it is the case that moves (personActs/clapham_lee.ts)
  attack: 0.05, // how soon the body hears a syllable...
  release: 0.16, // ...and lets it go
  stress: [0.34, 0.55] as readonly [from: number, over: number], // a stress is a rise over the second out of the first
  apart: 0.45, // at the least, between two that are shown
  beat: 0.14, // from the start of a stress to its lowest
  pause: 0.24, // of silence: what follows is a new phrase
  lingers: 1.3, // they go on looking at whom they spoke to
  unheard: 2.6, // and look up so long for a line that has no voice
  up: 0.9, // how far they turn from a book or a pen to whom they speak with
  turns: 0.55, // and how long it takes
  chest: { breath: 0.03, beat: 0.03, turn: 0.085 },
  head: { nod: 0.065, tilt: 0.055, shake: 0.065, late: 0.07, pitch: 0.045, yaw: 0.1, roll: 0.055, eases: 0.5 }, // (three degrees)
  hand: { open: -1.8, often: 0.6, late: 0.15, beat: 0.27, point: 0.16, points: [0.42, 0.5], aside: 0.4, palm: 0.95, eases: 0.55 }, // (`points`: how far a hand that holds something goes out from the breast with it, at the shoulder and the elbow; `aside`: how much more to one side in one phrase than in another)
} as const;

/** How much of all this is theirs, where it is not the common measure: one is as the Outer Ones keep him, one has told it a hundred times to a bottle. (By itself: the demo cuts it, tools/demo/rules/outside.ts.) */
export const SPEAKS_WITH: Readonly<Record<string, number>> = { akeley: 0.25, zadok: 1.35, gilman: 1.1, nathaniel: 0.8, willett: 0.8 };

/** What a merchant shows of the wares they still have to sell (render/personLife.ts; round 83): the rare ones, in their coat, while any is left. */
export const WARE_SHOWN = {
  star_stone: { x: 0.095, y: 0.47, z: 0.143, size: 0.05, glow: 0.55 }, // a star-stone pinned to the lapel
  vial: { x: -0.115, y: 0.33, z: 0.14, glow: 0.12 }, // a silver vial in the breast pocket
} as const;

/** The blob shadow's shape (render/blobShape.ts; round 83). */
export const BLOB = {
  dark: 0.55, // how dark at its heart
  base: 1.7, // its radius, in the radii of the body's capsule
  grow: 1.8, // the most a body painted wider than its capsule widens it (the colossi are painted 1.3 to 1.65 times wider, but Shub-Niggurath since round 92: as wide as her capsule)
  draw: 1.0, // how much longer it is drawn out away from the moon at the horizon than from the zenith
  most: 1.8, // and the most it is drawn out
  shift: 0.6, // the share of what it is drawn out by that its middle moves, away from the moon
  thin: 0.25, // how much lighter it is for each whole length drawn out
} as const;

/**
 * What a foe's own picture casts into the moon's, the lantern's and the lamps' shadow maps (round 94; render/silhouetteCasters.ts,
 * shaders/castSprite.ts, castPlan.ts): its animated outline, stood across the light and leaned back, so its shadow is its own
 * shape (a claw raised in the blow is raised in the shadow) and always as long as it is tall; the horrors' are larger than they are.
 */
export const CAST = {
  alpha: { reviewed: 0.5, drawn: 0.3 }, // the least opacity of a texel that is body: the authored art's, and the procedural atlas's (whose glow marks are 0.63 and 0.82)
  stretch: 1.15, // the shortest a shadow is, in the heights of the body that casts it: under a high light the cut-out leans back until it reaches this (a light over 60 degrees cannot give it: there the shadow is as long as it can be, 1 / sin of the light's height)
  lean: 1.1, // radians: the most it leans back (63 degrees), so that it never lies flat on the ground it is cast on
  back: 0.25, // metres a lantern's or a lamp's cut-out stands behind the body, and half the breadth of its picture along the light's ray besides (a lamp's light is read at every pixel of the picture, and none may lie deeper than the cut-out): the body that is lit is never in its own shadow
  turn: 0.3, // how far across the light (the cosine of the angle to the camera's right) the cut-out is turned about
  merge: 0.97, // over that turn the picture's cut rises to this opacity at the middle of it, where a texel is kept only if the picture and its mirror both have it: the shadow narrows to the shape they share and widens again as the picture or its mirror returns, and never swaps one for the other at once
  reach: 48, // metres from the investigator at which a foe casts none: the corners of the moon's map (34 m about it, a square) are 48 m off; but see `longest`
  longest: 5.2, // the longest a shadow is, in the heights of the sheet that casts it (the lowest moon of the night, 11 degrees, 1 / tan: data/moonlight.ts): added to `reach`, so that no shadow that could reach the map is dropped with its body
  least: 0.4, // the least opacity of a picture that casts: a shimmer in the air (an invisible stalker) casts none
  keep: 0.05, // the share of a picture left, below which it casts none (a creature dying)
  loom: { base: 0.15, size: 0.4, from: 3, to: 12, deep: 0.28, wide: 0.5 }, // how much larger its shadow is than the body: every foe's by `base`; by `size` more for a body 3 to 12 metres tall; by `deep` more for a horror in the last phase of its fight; and `wide` the share of that it is broader by
} as const;

/** The track of a blow (render/swingTrails.ts; round 83). */
export const SWING_TRAIL = {
  samples: 14, // the last few edges kept
  life: 0.2, // seconds a sample lasts
  alpha: 0.55, // its brightness when laid
  width: 0.45, // metres of the weapon's length, back from its point, that the ribbon spans
  color: [0.82, 0.86, 0.96] as readonly [number, number, number],
  lead: 2, tail: 3, // frames before the blow's first active frame and after its last that the edge is followed
} as const;

/** The quiet blows of every creature that is not one of the horrors (round 90): kept in data/foeTuning.ts, which holds this file past its share of lines. */
export { FOE_FX } from './foeTuning';
export type { MatterSpec, SpeckShape } from './foeTuning';

/** (2026-12-04) The hop of one that cannot fly where it is (render/aloft.ts `hopLift`: the Mi-Go on Earth): `height` metres at most, `rate` radians a second, once it moves faster than `moving` m/s. */
export const HOP = { height: 0.7, rate: 5, moving: 0.6 };

/**
 * 2026-12-14, asked: an entrance's carved glyphs (a hidden door's jambs and lintel, a realm gate's seals and bands, a house gate's
 * runes) wake as the investigator comes near and pulse slowly, a wave climbing them; far off they are a faint trace in the stone.
 * `near`/`far`: metres from the lantern at which they are wide awake and begin to stir; `floor`: their share of light asleep;
 * `rate`: the pulse's pace (radians a second); `climb`: how much the wave lags per metre up; `swell`: how deep the pulse is;
 * `glow`: the added self-light at full wake, in the glyph's own hue (above white: the bloom takes it).
 */
export const GLYPH_WAKE = { near: 3, far: 15, floor: 0.22, rate: 1.1, climb: 1.5, swell: 0.32, glow: 1.15 } as const;
