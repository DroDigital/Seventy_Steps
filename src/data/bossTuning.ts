/**
 * Boss numbers (spec §3E), re-exported by tuning.ts, which is at its 300-line limit: fights,
 * the attack library's effects, the reality hooks and the signature mechanics. Times in 60 Hz
 * frames and distances in metres unless a comment says otherwise.
 */

export const BOSS = {
  arena: 20, // arena radius where the site gives none
  margin: 8, // metres past its ring's edge a boss still holds the investigator...
  grace: 150, // ...and frames it waits for them to come back from beyond that before it gives up
  rim: 2.5, // metres inside the ring's edge a boss keeps to
  wake: 45, // frames a boss holds its first blow once it wakes: the investigator has their hands again first (round 60: one struck as the fog let them go)
  opening: 64, // frames a parried or interrupted boss stays open (a common foe: 96, REACTIONS.parried), so the riposte is a punish taken at once: a heavy blow begun as the parry's recovery ends still lands (58 frames after the earliest catch)...
  riposte: 1.1, // ...and its modest damage bonus on a boss (a common foe: COMBAT.riposte)
  shot: 0.3, // the share of the investigator's shot a boss takes: the revolver breaks a horror's wind-up and wears it, the blade fells it (round 60: a full carry of rounds, alone, felled most of the human-sized ones; 2026-12-27, asked for more damage: the shot itself is half again as heavy, so a horror loses half as much again to each. At 0.4 one who only backed away and fired won the first horrors)...
  rearm: 240, // ...and frames after a shot breaks its wind-up before another can: no holding it in place with the trigger
  blowMost: 0.48, // (2026-12-25, the rebalance: 0.6 to 0.48, so that two blows running are survived from full health, whatever stacks on them) the most of the investigator's greatest health any one blow of a foe takes (round 68, "bosses never one-hit kill": a horror's heaviest blow is at most 40% where it is met (2026-12-05; it was 30%), but Nightmare (x1.5), a mind Unmoored (x1.35), a relic that costs (x1.08), the scaling of levels and a second journey (x1.35 each) stack on it; from full health it always takes two)
  evadeRange: 3.5, // metres (past its body) inside which a quick foe may slip a blow...
  evadeEvery: 75, // ...and frames between its tries
  minions: 2, // summons alive at once per summoner (round 46: three with the boss's own blows was a crowd no one could read)
  summonCap: 3, // (round 100) summons alive at once in a boss fight, from every source together: its phases', its attack's, Shub-Niggurath's roots'; decoys are illusions and are not counted
  summonEvery: 810, // frames before a summoner calls again (round 46; round 100: 540, now one and a half times as long)
  gap: [60, 110] as const, // frames between a boss's blows are never fewer than these (round 46: the hound struck every half-second)
  servantGap: [60, 110] as const, // and a summon's, whose own pace is longer still by 1.4x: the boss is the fight, its servants the weather
  servantDamage: 0.3, // what a summon's blow weighs against its kind's own (2026-12-25: 0.6, before its kind's own blows were made to weigh about twice as much; 2026-11-29: 0.7; a horror's servants are the weather, not the fight, and Yog-Sothoth's dholes dealt half its fight)
  summonRing: [2.5, 4.5] as const, // a summon rises this far from its summoner
  teleport: [3.5, 8] as const, // a teleport lands this far from its target
  gazeRate: 0.025, // gaze buildup per frame of a gaze in sight: half a gaze's worth...
  gazeDecay: 0.0015, // ...and it ebbs this much a frame with none on the investigator: three gazes close together fill it
  gazeSanity: 6, // a full gaze: this much sanity, and a stagger (already scaled to the lighter attack toll)
  darkFrames: 420, // a darkness attack keeps the arena dark this long
  boltLife: 240, // frames before a bolt gutters out, whatever its range
  boltGrace: 20, // frames after a bolt lands on the investigator in which the same caster's next ones pass (round 17: a barrage emptied a full bar in seconds)
  gravity: 12, // m/s² on lobbed bolts
  monoliths: 5, // standing stones an arena of monoliths raises...
  monolithShare: 0.5, // ...on a ring at this share of its radius...
  monolith: [1.8, 7] as const, // ...each this wide and tall: cover from a gaze
};

/**
 * How a horror in its fight weighs its next blow (round 107, systems/attackChoice.ts): the roll stays, but leans. One struck from the middle share
 * `sweet` of its range bracket weighs `sweet[2]` more; behind cover a blow that needs a clear line weighs `hidden.sight` and one that comes round
 * it `hidden.round`; a dose swallowed draws blows of `quick` frames' wind-up or less, `healing` times. It remembers its last `keep` blows. (No lean
 * away from its last blows: the balance bot found it took the weight off each horror's heaviest blows and halved the longest fights; the `once`
 * and `rest` of attacks.ts keep the strong blows from coming back to back.)
 */
export const CHOICE = {
  sweet: [0.2, 0.8, 1.2] as const,
  hidden: { sight: 0.4, round: 1.5 },
  quick: 32,
  healing: 2,
  keep: 3,
  learn: { step: 0.25, most: 0.3 }, // in one fight, each blow that lands on the investigator moves its lean `step` toward +1, each dodged, guarded or parried toward -1; at either end it weighs 1 ± `most`
};

/** Dagon and Hydra share a temple: one attacks while the other yields room, with a counterattack window between turns. */
export const SEA_BOSSES = {
  rest: 48, // frames after the partner's complete recovery before the next wind-up may begin (2026-11-29: 24, which left a person facing the two no time for a dose)
  breather: { after: 3, frames: 150 }, // (2026-11-29) and after every `after` blows between them both hold back until the last is `frames` behind them: the pair's mercy
  clearance: 0.75, // metres beyond both collision radii: room to move while the waiting partner stays within a blade's reach
};

/**
 * No true combos (2026-12-04, systems/escape.ts; it replaces the mercy after any blow): every foe's, not a horror's alone. Staggered by a
 * foe's blow, the investigator escapes what follows until the stagger is over and `after` frames more: a person's time to see and
 * begin a roll (a quarter of a second and a little), whose i-frames begin on its second frame.
 */
export const ESCAPE = { after: 18 };

/**
 * (2026-12-04) A body in the air through a blow's `aloft` frames (the Hound's dive, asked: "shouldn't the hound ... have at least 1 flying
 * attack"): drawn `height` metres up, out of a blade's reach over a person's head, rising over `rise` frames and falling over the last `fall`
 * onto where it strikes (render/aloft.ts). A blade passes beneath it there; a shot finds it (combat.ts).
 */
export const ALOFT = { height: 2.8, rise: 16, fall: 10 };

/** The reality hooks (spec §3E), live while an engaged boss's phase lists them. */
export const REALITY = {
  ease: 1 / 90, // darkness, flood and warp move toward their targets by this much a frame
  darkLantern: 0.45, // full darkness shrinks the lantern's reach by this fraction and puts out the moon
  floodSlow: 0.35, // full flood slows the investigator by this fraction
  floodDepth: 0.7, // metres the water rises
  floodOpacity: 0.5, // the water's cover of what lies beneath it (1 is opaque, and hides a telegraph on the ground)
  warpDrift: 0.3, // rad/s the camera drifts at full warp
  warpHz: 0.13,
  reconnectEdge: 0.8, // metres inside the arena's edge where the room rewires...
  reconnectIn: 2.5, // ...and how far inside the opposite edge the investigator comes back
  decoys: 2, // alive at once per boss
  decoyEvery: [360, 540] as const,
  decoyLife: 900,
  skipEvery: [360, 540] as const, // a time skip...
  skipLead: 24, // ...lands with the boss this many frames from its blow (round 83: it was 8, under a person's reaction)
  skipRetry: 30, // a skip that would cut a recovery waits this many frames and tries again
  swapFirst: 360, // the first body theft...
  swapEvery: [600, 840] as const, // ...and the gap between the next
  swapFrames: 180, // the body is not the investigator's own this long
  swapReach: 1.8, // the thief swings once the body stands this close to its foe
  lamps: 3, // light sources an arena of lamps holds (2026-12-14: four, asked fewer)
  lampRadius: 6, // what a lit lamp lights
  lampPost: 2.2, // metres to the foot of its lantern: what of it is solid
  lampReach: 2.5, // the investigator relights a lamp this close
  inLight: 1, // damage a light-bound boss takes inside a lit lamp's reach (2026-12-19: 1.5, and the Haunter, lured to a lamp, fell in 13 s for 0.07 lives: the light lifts its ward, no more)...
  inDark: 0.1, // ...and outside every one
  lightBurn: 2, // hp/s it loses while it stands in the light (2026-12-19: 12)
  petrifyRate: 1 / 480, // petrification per frame in a petrifying boss's sight: stone in eight seconds (four until 2026-11-26: unfair in playtesting)...
  petrifyDecay: 1 / 300, // ...and it wears off this fast out of sight
  petrifyRange: 45,
  platforms: 5, // hidden platforms round the arena (and one at its heart)...
  platformRadius: 2.6,
  platformInsight: 1, // ...there for those with this much insight
  voidTick: 30, // off the platforms the void hurts every this many frames...
  voidDamage: 8, // ...this much...
  voidSanity: 1, // ...and takes this much sanity
};

/** The Colour Out of Space: it heals by draining the world's colour. */
export const COLOUR = {
  heal: 24, // (2027-01-02: 30; a blade takes a fifth less of it since 2026-12-29, its health with it) hp/s while the world still has colour to give
  drain: 1 / 75, // the world's saturation lost per second of healing
};

/** The Dunwich Horror: unseen until the Powder of Ibn Ghazi; the incantation is an optional finish. */
export const DUNWICH = {
  powder: 3, // doses Armitage's sprayer holds
  reveal: 1200, // frames the powder shows it (round 68: it was 900, which three doses spent, a person's fight outlasted it, and the last of it was struck blind)
  redust: 180, // frames of showing left before another dose is offered (none is wasted on a Horror already seen)
  reach: 14, // metres: the powder carries this far
  chantRange: 40, // the incantation works within this distance
};

/** Cthulhu: the Alert offers an optional finish, ramming it before it reforms and R'lyeh sinks. */
export const CTHULHU = {
  shipShare: 0.8, // the Alert comes in at this share of the arena's radius, on its far side from Cthulhu
  burst: 150, // frames from the ram until it reforms and R'lyeh sinks
};

/** Hastur: its name flickers as sanity falls in its realm, and the third time calls it. */
export const HASTUR = {
  region: 'yuggoth',
  names: 3,
  rise: 12, // metres ahead of the investigator where it rises
};

/** Shub-Niggurath: its spawning roots bear the Thousand Young until they are destroyed. */
export const SHUB = {
  roots: 4,
  share: 0.55, // on a ring at this share of the arena's radius
  hp: 700, // each root's
  every: 540, // frames between births at each root (round 100: 360, one and a half times as long)
  young: 3, // alive at once, the most the roots bear (round 100: six, held to the fight's cap of three)
  shielded: 0.2, // what it takes of each blow while any root stands
};

/** Yog-Sothoth: its iridescent spheres are gates, and the arena leaps between them. */
export const YOG = {
  spheres: 5,
  share: 0.7,
  touch: 1.8, // metres: a sphere this close takes the investigator through
  leap: [540, 780] as const, // frames between the arena's leaps
  height: 1.6, // metres the spheres float
};

/** Nyarlathotep: its avatars watch; its final form borrows the movesets of bosses slain. */
export const NYARLATHOTEP = {
  copies: 6, // attacks its final form borrows
  watch: 240, // frames an avatar stands watching after a region boss falls...
  watchAt: 9, // ...this far from the investigator
};

/**
 * Azathoth (2026-10-29): blind, and a fight like any horror's, the hardest of them. It had been an ordeal of silence: invulnerable, its health bar a song that drained with the
 * minutes (docs/DECISIONS.md). Its blows are rhythms laid over the whole court, aimed at no one (data/attacks.ts); what it does aim is an answer to a loud noise.
 */
export const AZATHOTH = {
  pace: [110, 96, 82, 68] as const, // the most frames it waits after a blow, by phase: the pauses shrink as the piping quickens (never under BOSS.gap's 60)
  heed: { shot: 0.05, sprint: 0.008, dodge: 0.012, swing: 0.006, fade: 0.004 }, // what each frame of a loud noise adds to its attention (an answer at 1) and what a quiet one takes off: a shot is an answer and a half, a sprint answers each two seconds; in its last phase it hears a roll and a swing too
  listens: 0.4, // the attention at which its health bar says it listens
  answer: { power: 0.8, poise: 1, radius: 3.4, delay: 48, rest: 150, pool: { radius: 3.4, life: 80, tick: 20, power: 0.12 } }, // the mark laid where the noise was made: its blow (a share of its damage), its radius (m), the frames to its burst and before another, and the pool it leaves
};

/**
 * A colossus's hitbox geometry (data/assemblyShape.ts, systems/hurt.ts): legs, torso and head follow
 * its silhouette and recovery pose. All parts take the same damage.
 */
export const ZONES = {
  height: 10, // metres: only assembly bodies this tall have zones (round 61: 12, before Dagon and Hydra were made 11 and 10.5 m; the Dunwich Horror, 9, stays without)
  legs: { top: 0.34 }, // the lowest third of it
  torso: { top: 0.72, reach: 0.95 }, // up to here; its breadth, of the body's
  head: { reach: 0.65, stoop: 4.5 }, // above that; breadth; how low it comes (metres) when it stoops
  linger: 24, // frames it stays stooped after its recovery ends
};

/**
 * Among a colossus's legs (systems/stance.ts, 2026-12-07): a colossus with a model keeps another body off its shins and feet only.
 * A foot that comes down on one (a blow's step, the stoop's crouch, its pose changing between them: up to 1.9 m in one frame)
 * moves it out no faster than this, a sprint's pace, so it is slid out from under, not thrown.
 */
export const STANCE = {
  give: 0.1, // metres a frame
  blade: 1.15, // metres above his feet: one who strikes at it turns to the part nearest a blade swung at this height (the cane's slash)
} as const;

/** A horror's arrival (round 60: bosses are not drawn until roused, and come into view as the fight begins): how long it takes, and how deep the great bodies of earth and sea come up from. */
export const ARRIVAL = {
  least: 1.1, // seconds, for the smallest
  perMetre: 0.055, // and as many more for each metre of its height (Cthulhu, forty metres, takes 3.3)
  most: 3.4, // the longest a horror takes
  rise: 0.8, // how far down its body a great one begins, a share of the sink (death's sinking is 0.6 of its height at 1): it comes up out of the ground as it comes into view
};
