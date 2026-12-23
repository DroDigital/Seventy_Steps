/**
 * The Alert (H. P. Lovecraft, "The Call of Cthulhu", III): "the heavily armed steam yacht Alert of Dunedin, N. Z.". How she is laid out,
 * how she handles and what her ram and her gun are worth. Metres, seconds and 60 Hz frames; her own frame has its origin amidships at
 * the waterline, her bows toward +z.
 */
export const ALERT = {
  // her hull, which the picture (render/boats/alert.ts) and the simulation (systems/alert.ts) share
  stern: -10,
  stem: 9.6, // the stem at the deck; the bowsprit runs on past it
  beam: 2.35, // half her breadth amidships
  poop: -4.6, // the raised after deck begins here
  wheel: [2.32, -5.95], // the deck's height at the wheel, and where its axle stands
  stand: 0.5, // the helmsman stands this far abaft the wheel (the `helm` clip's own reach)
  funnel: [6.05, -2.34], // its mouth: height, and how far forward
  gun: [2.95, 6.9], // the bow gun's trunnions: height, and how far forward

  // how she comes and goes
  run: 20, // metres of clear water she lies off him with, from her stem to the bulk of him: in a narrow ring she lies beyond its edge for it...
  over: 1, // ...with her bows still this far inside, to be climbed
  board: 6.2, // metres from her side at which the investigator may take the helm
  hop: 26, // frames to climb aboard or to leap clear
  slow: 1.6, // m/s: coming in slower than this she may be boarded
  arrive: 170, // frames to steam in out of the fog
  from: 17, // metres beyond her berth she comes from
  away: 1500, // frames before she comes in again, once driven off

  // how she handles
  top: 14, // m/s with all her steam up
  cold: 0.42, // the share of it she makes with the fires low: "steam had not been suffered to go down entirely"
  fires: 0.3, // the steam she has as the helm is taken...
  mounts: 210, // ...and the frames it takes from nothing to full ("as the steam mounted higher and higher")
  astern: 4.5, // m/s
  gather: 5.5, // m/s² under way, and
  check: 7, // m/s² as she is stopped
  turn: 0.8, // rad/s with the wheel hard over, at
  bites: 5, // m/s, the speed at which her rudder bites whole
  creep: 0.16, // rad/s she can be warped round standing still
  wheelEase: 0.07, // the share of the way the rudder goes toward the wheel each frame
  homing: 0.55, // with no hand on the wheel she comes round toward him with this much of it...
  eye: 0.6, // ...and, once the hand has turned it, only while he lies within this of her bows (radians)
  drag: 0.3, // the share of her way a hard-over rudder costs her
  margin: 6, // metres inside the arena's edge her middle is kept

  // how she lies on the water: the sea's own rocking (metres, radians), and what she does to it
  sea: { heave: 0.06, roll: 0.022, pitch: 0.012 },
  heel: 0.13, // radians she leans out of a hard turn at full speed
  squat: 0.045, // radians her bows lift as she gathers way
  settle: 0.95, // the share of a jolt left a frame later
  settles: 0.1, // metres lower for each blow taken, and
  lists: 0.03, // radians she lists to starboard for it

  // the camera at her wheel: metres off, metres up, the frames without a hand on it before it swings round astern, and how far off her keel it then looks (radians: her masts, funnel and smoke stand clear of him)
  view: { boom: 13, lift: 2.6, still: 40, aside: 0.32 },

  // the ram
  way: 8.5, // m/s: under this she only shoulders him
  square: 42, // degrees off her bows he may lie and still be struck head on
  flesh: 0.7, // the share of his body's radius that is the bulk of him: her stem and her side meet that
  touch: 0.6, // metres from it at which her stem has struck
  shoulder: 130, // damage of a blow that does not burst him, at her full speed
  rebound: 0.5, // the share of her way she is thrown back with
  backs: 170, // frames she then backs off for sea room, if the hand does not say otherwise
  through: 0.3, // the share of her way she keeps as she goes into him: "Johansen drove on relentlessly"
  crush: 260, // damage to a lesser thing run down at full speed
  crushEvery: 45,

  // what she takes
  hull: 4, // blows before she is driven off
  grace: 50, // frames after one before the next counts
  slowed: 0.45, // the share of her way a blow leaves her

  // "a peculiarly heavy battery of brass cannon"
  shot: { speed: 46, radius: 0.34, range: 80, damage: 62, poise: 60, lob: false },
  reload: 170, // frames
  arc: 26, // degrees off her bows the gun can be trained
} as const;
