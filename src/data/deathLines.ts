/**
 * What is read under UNMADE (round 26: a death was a word and a fall to black; the next attempt began as
 * ignorant as the last): if a horror or a creature's blow was the last, a line on how that blow is met, in
 * the voice of the dream; else a fragment of the place where it happened, a small piece of the story to
 * carry back. Keyed by the attack the blow was (data/attacks.ts) and by region. Data only (systems/deathNotes.ts).
 */

import type { AfflictionId } from './afflictions';
import type { LibraryId } from './schema';

/** Over an edge (round 54): the floor is not always where the eye leaves it. */
export const EDGES: readonly string[] = [
  'The dark below a ledge is deeper than it looks. Walk the stone, and keep your feet on it.',
  'A bridge with a gap in it is not a bridge. Look for what opens it before you cross.',
  'A well has no bottom a living man has found. Go round it.',
];

/** Into the sea (round 55): what stands in the shallows is not alone there. */
export const SEAS: readonly string[] = [
  'The sea at the land\'s edge is not empty. Something waits under the dark water, and it is not shy of the shore.',
  'What has hold of you in the water does not let go. Keep to the land, and do not wade where the ground gives way.',
  'The deep takes what the shore lets slip. Turn back before the ground goes under the water.',
];

/** When it was no blow but what a blow left (2026-12-29: data/afflictions.ts): how each is ended. */
export const AILINGS: Readonly<Record<AfflictionId, string>> = {
  bleed: 'Blood runs faster from a man who runs. Stand still, and let the Reagent close the wound.',
  poison: 'Venom goes on with its work when the tooth is gone. A dose of the Reagent burns it out.',
  burn: 'Fire is put out on the ground. Roll, and roll again, or go into the water.',
  frost: 'The cold takes the breath first, and then the feet. Any flame undoes it: stand by one.',
  delirium: 'A mind that has begun to swim goes on sinking. Keep a draught of Laudanum for it.',
};

/** What ends an investigator without being a blow of anybody's: the stone a gaze makes of them, the void off its stones, and what the blind god lays where it heard them (2026-12-29: the last two spoke of whatever blow their horror was at). */
export const ENDS: Readonly<Record<string, string>> = {
  petrified: 'Stone takes eight seconds. Break its sight behind a monolith and it wears off; a dose of Reagent drives it out at once.',
  void: 'Off the stones the void takes a little of you at every breath. A little insight shows where they stand.',
  heard: 'It is blind, and struck where it heard you. A shot or a run carries to it; a walk does not.',
};
/** How each blow of the library is met (a horror's own blows carry their own lines: data/bossMoves.ts). */
export const TIPS: Readonly<Record<LibraryId, string>> = {
  sweep: 'A sweep comes low and wide. Roll toward it, not away, and you are through it.',
  slam: 'It comes down where it stands. The weight lands late: roll to the side as it does.',
  lunge: 'It crosses the ground in a breath. Roll as it leaves the ground, and be behind it.',
  charge: 'It runs in a line and cannot turn. Guard, or roll aside at the last.',
  grab: 'No guard stops a grab. Roll away the moment it reaches out to take you.',
  seize: 'A grab that a guard can hold. Give it the guard, or roll before its hands close.',
  bite: 'Quick, and close. Block it, or stand a pace further off than it likes.',
  tentacle_burst: 'The tentacles sweep all round at once. Roll through them, or be out of their reach.',
  projectile: 'One bolt, straight. Step off its line and it is nothing.',
  projectile_fan: 'A fan of bolts leaves a gap between each. Guard, or roll aside; from afar, stand in one.',
  beam: 'The beam is a line drawn where you stood. Roll off its line, or guard.',
  spit: 'What it spits burns where it lands. Step aside as it flies, and stay out of the pools.',
  wind_push: 'The wind shoves, and shoves you into worse. Hold your guard, or roll into it.',
  aoe_ring: 'The ring bursts about it. Be outside it, or roll as it swells.',
  pool: 'It has marked the ground beneath you. Move, and keep moving.',
  dive: 'It drops from above. Watch its shadow, and roll as it darkens.',
  teleport: 'It is behind you now. Turn, and do not stop moving.',
  summon: 'What it calls will not wait. Take the small ones first, or keep them off your back.',
  roar: 'The roar takes the mind, not the body. Put stone between you, and steady yourself after.',
  gaze: 'Its gaze takes the mind. Break its sight, and let it go.',
  darkness: 'It has put out the lights. Find a flame and stay by it.',
  eruption: 'Marked ground will burst. Leave each mark before the last one lights.',
  quake: 'A ring runs out along the ground. Roll through it as it reaches you.',
  sweep_beam: 'The beam sweeps an arc. Roll through it as it passes.',
  barrage: 'Its arms scatter bolts as they turn. Guard them up close; from afar, roll aside as they come.',
  vortex: 'It draws you in for the burst. Run out of the pull, then roll just before it breaks.',
  vortex_burst: 'The burst follows the pull. Roll as the pull ends, just before it breaks.',
  combo: 'Three blows, and the last the hardest. Block the first two, and roll the third.',
  combo_2: 'The second blow follows at once. Keep your guard up.',
  combo_3: 'The last is the heavy one. Roll it.',
  delayed_slam: 'It holds the blow a long breath. Do not roll early; roll when it falls.',
  crushing_blow: 'Its heaviest blow is lifted a full second. Roll as it falls, not as it rises; then strike while it recovers.',
  great_mark: 'The ground it marks under you will break. Leave the circle, or roll as it breaks.',
  tidal_surge: 'A wall of water crosses the lane drawn on the ground. Roll into it as it reaches you; no guard holds it.',
  tentacle_rise: 'The marks creep after your feet, then hold still. Keep moving, and roll the moment one stops.',
  starfall: 'Stars fall one by one, each on a mark. Do not stand on a mark; keep moving between them.',
  conflagration: 'Lines of flame run out and burn on. Stand in the dark between them until the fire dies.',
  toxic_cloud: 'The air itself is turned. Walk out of the cloud and keep ahead of it: it drifts, and it is slow.',
  dream_cloud: 'This cloud takes the mind, not the body. Step out of it, and steady yourself.',
  thunderfall: 'Lightning is called down on the marks, quick and bright. Leave a mark as it flares, not after.',
  dirge: 'Three rings of sound, each quicker than the last. Guard each, or roll back as it reaches you.',
  blind_rays: 'Four rays gather before they turn. Roll as they come, then guard.',
  chaos_rays: 'The rays turn the other way. Watch their starting lines, and roll through them.',
  rift_tentacles: 'The cracks widen before tentacles break through. Leave each bright mark before it opens.',
  rift_cascade: 'Rifts open one after another. Roll off each mark as it opens.',
  dirge_2: 'The second note is quicker than the first. Keep a roll for it.',
  dirge_3: 'The last note is the quickest. Guard it, or roll, then strike while the god is bowed.',
  drumbeat: 'The ground boils in rings, the near ring first. Roll in over the near ring as it bursts, not out into the next.',
  dance: 'Thirteen stamps wind out from its flank. The ground that fills first falls first: roll off it.',
  seethe: 'It boils where it hears nothing, and leaves pools that burn on. Keep moving, and keep to clean ground.',
  maelstrom: 'The centre draws all in, then breaks. Running gains little: roll just before it breaks.',
  maelstrom_burst: 'The burst fills the ground about the god. Roll as the pull ends, just before it breaks.',
  crescendo: 'Boils on the ground and the three rings behind them. Run back off the boils, then roll each ring.',
  miasma: 'The nothing about the god spreads outward and takes the mind. Step out of it and steady yourself.',
  rebound: 'The bolts come off the walls and the pillars. Guard, or roll as they come back.',
  mortar: 'What it throws goes over any cover. Leave the ground it falls toward, and keep off the embers.',
  procession: 'Rows of marks march out, each with one gap. Find the gap; it moves with every row.',
  quartering: 'The floor breaks in quarters, half and then the other half. Step into the burnt ground once it has burst.',
  closing_walls: 'The wall comes alive and runs round the court. Come in from the rim, toward the horror, until it passes.',
  cave_in: 'Stone falls about the pillars nearest you. Cover is no place to stand; step out into the open.',
};

/** A fragment of the place where it happened: the waking world, then the dream's realms. */
export const FRAGMENTS: Readonly<Record<string, readonly string[]>> = {
  hub: [
    'The reading room keeps a place for you. The lamp is lit, and the book is open at a page that was not there.',
    'A tall man in a good coat stood at the gate of the university tonight. He was gone when the porter looked again.',
  ],
  arkham: [
    'The gambrel roof in Arkham has a window no one has seen opened. Something small looks out of it, and is patient.',
    'On the heath the well glows by day as well. The grass, where the light has been, has forgotten how to grow.',
  ],
  dunwich: [
    'The whippoorwills of Dunwich wait for a soul to leave a body. Tonight they have been waiting near you.',
    'The farmers do not go up Sentinel Hill. The hill does not mind; it has its own ways of coming down.',
  ],
  innsmouth: [
    'Every house in Innsmouth has a door that faces the sea. Not one of them has ever been seen to open.',
    'The fog off Devil Reef carries a sound that is almost singing. It stops when you listen, and begins again when you do not.',
  ],
  providence: [
    'The steeple window on Federal Hill is shuttered, and always has been. The light is on the inside.',
    'Dr. Willett burned what he found in the vats. The ashes were not all ash.',
  ],
  vermont: [
    'The hills of Vermont keep their own counsel, and the brooks have begun to keep it with them.',
    'Akeley’s wires still hang along the road. They hum, though there is nothing on them.',
  ],
  mountains: [
    'The cold on the plateau is older than the mountains. It remembers what was built there, and is in no hurry.',
    'The Elder Things carved their history on the walls, and then carved over it. Read the second carving.',
  ],
  pnakotus: ['The archives of the Great Race are kept by those who will not leave them. They have time.', 'Every book here was written by someone who has not yet been born.'],
  kn_yan: ['The blue light of K’n-yan is the light of no sun. It has never been warm, and it has never gone out.', 'They say the people of this place have forgotten what death is. They have not forgotten what it is for.'],
  dreamlands: ['In the dreamlands no one is ever wholly dead, only elsewhere. It is the only comfort they have, and they are wrong about it.', 'The cats of Ulthar know a thing they will not say. They look at you a long while, and look away.'],
  rlyeh: ['The angles of R’lyeh are wrong in a way the eye accepts, and the mind does not. It has been building a reason.', 'In his house at R’lyeh dead Cthulhu waits dreaming. You are very nearly in the dream.'],
  yuggoth: ['The towers of Yuggoth have no windows. They do not need them, for they are looking out already.', 'The spores drift up from the river. Each one, for a moment, is a small white face.'],
  beyond: ['Beyond the Gate there is no place to die in, and no way to be otherwise. You are not there, yet.', 'The piping goes on. It has been going on since before the first night, and will go on after the last.'],
  cloud_summit: ['The cloud is a floor until it is not. You were told this by a man who has not come down.', 'The Other Gods dance, and what they dance on gives way for nobody in particular.'],
  black_wood: ['The wood has taken you for one of its own, which is to say that it has begun to count you.', 'Something in the dark was glad of you. It is the only thing here that has ever been glad.'],
  pale_lattice: ['An hour in this place does not pass. Yours did not. It is still the hour you fell in, and you are still falling.', 'Every facet remembers you, a little differently each time.'],
  piping_dark: ['The piping is thin and monotonous, and you had begun to move to it. That was the last of you.', 'You hoped to live in a rest between two notes. There is none.'],
  spheres: ['The gate does not close behind you. It was never open; you are only no longer on the near side.', 'Past, present and future are one in him. In him you have already fallen, and are falling, and will.'],
  court_centre: ['At the centre of everything there is a sound, and a blind thing beating time to it. You gave it the one beat it lacked.', 'The Crawling Chaos shook your hand at the door. It was precisely the temperature of your own.'],
  slumber_stairs: ['Seven hundred steps, and you counted every one of them. The count came out wrong, and you went on.', 'Do not look back up the stair, the priests said. You looked.'],
};

/** Said when nothing more particular can be. */
export const GENERIC: readonly string[] = [
  'The dream does not keep the dead. It keeps what they left, and gives it back to those who come for it.',
  'You have been unmade before, and will be again. The Echoes are where you fell.',
  'Something in the dark has learned a little of how you move. So have you.',
];
