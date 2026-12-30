/**
 * The investigator's weight as he goes (2026-11-28, render/gaitLife.ts). His carried gaits are loops (idle, walk, run, sprint: baked clips,
 * docs/PLAYER.md) and the simulation gives him his whole speed in one tick, turns him at twelve radians a second and stops him dead: so the
 * figure went from a stand to a full run, about a corner and back to a stand with no weight in it, as one block, and every stride was the
 * last one again. These are the numbers of what is laid over the pose for it. Picture only.
 */
export const GAIT_LIFE = {
  /** The body leans the way its speed changes: into a start, back from a stop, into a turn. A damped spring, set moving by each change of velocity. */
  lean: {
    freq: 1.2, // Hz
    damping: 0.55,
    push: 0.42, // rad/s of lean for each m/s of speed gained (a start to his carried pace peaks near 0.1 rad, a third of a second in, and is gone in a second)
    most: 0.2, // rad: what the lean is softly held under
    side: 0.6, // the share of it taken sideways (a bank into a turn, a strafe begun)
    hips: 0.2, // the share of the forward lean the pelvis takes (the legs keep to the ground: they are turned back by as much)
    head: 0.6, // the share of the torso's lean the head undoes (the eyes stay near level)
    journey: 20, // m/s: a body moved faster than this was set down elsewhere, not sped up
  },
  /** The shoulders follow a turn late, and the head half as late: the feet turn first. */
  twist: {
    freq: 2,
    damping: 0.7,
    share: 0.6, // of each turn of the feet the shoulders are left behind by
    most: 0.5, // rad
    head: 0.45, // the share of the shoulders' lag the head undoes: it looks where he goes
    snap: 2.5, // rad in a frame: a turn this great was a setting down, not a turning
  },
  /** Laid over the stride itself, each a pair: at a walk, at a run. (2026-12-22: his gaits have their own rock and give now; this is what keeps two strides from being the same one.) */
  stride: {
    roll: [0.007, 0.01] as const, // rad: the shoulders rock over the boot that takes the weight
    rollAt: 0.8, // rad of stride after the heel strikes that they are furthest over
    nod: [0.004, 0.006] as const, // rad: the chest gives as a heel comes down, and comes back
    nodAt: 0.9,
    head: 0.7, // the share of both the head undoes
    vary: 0.35, // no two strides alike: each of these is more or less by this share, slowly
  },
  /** What wanders of itself while he goes, radians: the head a little about, the shoulders, the free arm's swing. */
  wander: { look: 0.07, up: 0.03, turn: 0.025, arm: 0.07 },
  ease: 9, // per second: how quickly all of it comes in as a move ends and goes as one begins
  step: 1 / 120, // seconds: the longest step of the springs' solve
} as const;

/**
 * Where his boots stand (2026-12-23, render/playerFooting.ts). A boot that is down stays where it was set down; one that has to come to another place is lifted and set down there. And his body has the weight of
 * one: it is carried on as he is stopped, left behind as he sets off, and gives at the knee over the boot that stops him. Metres, radians and seconds. Picture only.
 */
export const FOOTING = {
  down: 0.012, // how near the ground the ball of a boot comes to be set down...
  up: 0.022, // ...and how far over it, it has left it
  /** The furthest a boot is left standing off its stride while he goes, before it comes along: he has turned or gathered pace over it. `draws`: ...and the most it draws his hips down after it (m; 2026-12-30: as he slowed from a run to a walk he went down on one knee's depth, up to half a metre, and sprang up again). */
  most: { off: 0.36, turn: 0.8, draws: 0.012 },
  swing: 0.2, // for a boot that is lifted to be back on its stride
  along: { seconds: 0.17, lift: 0.045 }, // for one that comes along because it was left too far behind, and how high it is picked up for it
  /** Standing: how far from its place, or turned from it, a boot stands before he steps; how long a step takes, a small one and a great; how high it is lifted; and how far ahead of a turn he sets it, seconds of the turn. */
  turn: { off: 0.17, yaw: 0.44, seconds: [0.3, 0.17] as const, great: { off: 0.45, yaw: 1.3 }, lift: 0.055, lead: 0.12, leads: 0.3 },
  /** Stopped: what is off its place by more than this is brought up; how far on the boot that stops him comes down for each m/s he had, and the furthest, and how far before him one that is swung out already; and how long the boot in the air has to come down. */
  stop: { off: 0.09, yaw: 0.26, brake: 0.018, most: 0.11, reach: 0.44, seconds: [0.13, 0.22] as const, up: 0.27 },
  apart: 0.17, // how near a boot goes by the other
  quick: { least: 6, by: 1.35 }, // the quickest a boot goes over the ground in the air, m/s, and for each m/s of his own
  clear: { by: 0.3, most: 0.045 }, // how high it is kept for each metre it has still to go
  heel: 0.5, // how far a boot is tipped on its ball as it is lifted, and...
  toe: 0.14, // ...its toe up as it is set down
  /** The hips over boots that stand off their places: how much of the way they go, how much of the turn the hips and the waist take of the boots', the most of it, and how quickly (a second). */
  over: { share: 0.4, hips: 0.5, waist: 0.2, most: 0.7, rate: 14 },
  shift: { side: 0.024, down: 0.012 }, // toward the boot he stands on as he lifts the other, and down over it
  /** His body behind his root and before it: the share of each change of pace it does not take at once (`slowed`: as he slows), and the spring that brings it back (radians a second, of the kind that never swings past). */
  carry: { share: 1, slowed: 0.65, rate: 14, most: 0.13, journey: 20 },
  give: { push: 0.17, rate: 13 }, // the knees' give as he is stopped: m/s downward for each m/s he had
} as const;
