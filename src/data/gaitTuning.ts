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
