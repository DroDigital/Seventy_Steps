/** How a slain body falls and lies (docs/IMPACT.md §1; render only: render/physics/doll*.ts, render/models/modelFallen.ts). */

export const DOLL = {
  density: 800, // kilograms a cubic metre of its capsules, which stand a little outside the flesh
  tall: 14, // kilograms of a body a metre tall, by the cube of its height: a man of 1.8 m weighs some 80
  least: 0.006, // the share of a body's mass under which a bone is no body of its own: it rides on what it grows from (fingers, lips, feelers)
  passes: 0, // passes of the solver a step for a jointed body, over the world's own four...
  eased: 2, // ...and how often more each eases out what it pulled at the joints. (Six and four until 2026-12-30, which was forty rounds of every joint a step and most of what a great fight cost. Measured then over 96 falls each, half of them onto one that lay: with none and two no part goes faster, all come to rest as soon and as flat, and a joint opens by 6 mm in its worst step where it did by 1, by 38 at the very most where it did by 14. With none and none, by 15 and 66)
  girth: 0.04, // the least a part resists being spun, as if it were so thick (a share of the body's height)
  slight: { under: 0.25, reach: 0.8 }, // a jaw, a hand: a part lighter than this share of what it hangs from resists it as if it were thick by this share of its length (the head's whole weight comes down on a jaw, and would spin it round in one step)
  thin: 0.02, // the share of a body's mass under which a part meets the ground, the walls and its own body, but nothing else that has fallen (render/physics/fallen.ts `Meets`): shins, hands, jaws
  most: 24, // bodies to one creature at the most: past it the smallest ride too
  ratio: 8, // a part weighs at least this share (1 in 8) of what it hangs from: lighter, its joint would tremble
  bears: 0.5, // ...and this share of all that hangs from it: a light part that bears heavy ones is torn about between them, and flings them
  slim: 0.92, // a part's shape against the capsule that takes blows: skin gives where it lies
  fast: [1.5, 1.35] as const, // no part of it ever goes faster than so many m/s and so many times what a fall from its own height gives: whatever a joint in a bad place would do to it
  up: 1.1, // nor upward faster than this
  spins: 16, // nor turns faster than this, radians/s
  soft: { drags: 2.6, over: 0.5, falls: 0.8 }, // flesh does not roll like a barrel: down, it is slowed so much (1/s), in so many seconds, unless it still falls faster than so many m/s
  friction: 0.5, // of skin and cloth on the ground and on itself
  limp: 0.1, // ...and of its limbs once its trunk is down: what still propped it slides out and lies flat
  sunk: 0.01, // metres of itself a body may begin in the ground
  sinks: 0.35, // seconds in which one that began deeper is drawn coming out of it
  joint: {
    spill: 0.32, // radians a dead joint goes past what the living one was ever seen to do
    least: 0.12, // ...and the least it gives either way
    turn: { spill: 0.9, swings: [0.8, 0.3] as const }, // a limb seen to swing so far two ways (radians, in all) hangs from a ball: dead, it also turns about its own length by this much, which no clip ever shows (its bones are swung, never twisted). Without it a dead arm stands propped on its hand. A knee does not
    widest: 1.9, // ...and the most
    samples: 240, // poses read of all a creature's clips to learn it
  },
  muscle: {
    hold: [0.28, 0.6] as const, // seconds for which the muscles still hold, each joint its own
    legs: 0.42, // the legs give way at this share of that: a body's knees go first
    stiff: 260, // how hard they hold (1/s²), at first
    damp: 22, // and how thickly (1/s)
    dead: 1.6, // what a dead joint still drags (1/s)
    struck: 0.1, // the share left to the limb that took the blow
    off: 0.12, // the share left to all of it, shot through the head
  },
  blow: {
    part: 4.2, // m/s the part struck is snapped aside at the most; what is left of the push goes on up the limb
    whole: 1.3, // m/s all of a body is moved by one blow at the most: a small thing is knocked aside, not batted away
    lift: 0.25, // of a blow's upward push that is let through: nobody is thrown into the air
    runs: 3.4, // m/s of its own going a body keeps as it falls, at the most
    turns: 7, // radians/s, the same
  },
  topple: { // nobody dies balanced on his knees: what is still up is leaned on until it is down
    after: 0.3, // seconds
    until: 3.2,
    lean: [1.5, 7.5] as const, // m/s² at its upper parts, the way the blow went: at first, and by the end
    low: 1.5, // down: no part of its spine, from its hips to its head, stands higher by its middle than so many times its own thickness (half)...
    flat: 0.05, // ...and this share of the body's height
    slips: 0.04, // what grip its limbs have while it is still up: dead hands slide out from under it, they do not hold it as in a press-up
    stuck: 0.45, // ...but only while its trunk goes no faster than this over the ground, m/s: what is falling already would skate
    limbed: 14, // a body of fewer parts than this has no limbs to be propped on, and would only skate
    legless: [0.08, 3.5] as const, // one whose leg is cut from under it goes over that way so many seconds after, and is leaned on at least so hard
  },
  cut: {
    slimmest: 0.012, // metres: no end of a limb that a blade has made is thinner to the physics (half): what is slighter slips through the ground
    gives: 0.14, // the share of the blow a blade leaves in the limb it goes through; the rest goes on into the body it came from...
    fast: 2.4, // ...but it never drives it off faster than this, m/s: an arm drops, it is not batted away
    parts: [0.35, 0.75] as const, // m/s it springs from the stump: what held it is drawn tight as it is cut
    lifts: 0.7, // m/s it is thrown up, if it weighs no more than this many kilograms (heavier, the less):
    light: 2.5,
    turns: 8, // radians/s it turns over at the most: the end the blade went through goes with the blade, the rest of it lags
  },
  lie: {
    seconds: 46, // it lies there
    going: 5, // and is this long in going
    crowd: 14, // bodies that lie at once: past it the oldest goes
    crowdGoing: 2, // ...somewhat quicker
    near: 0.12, // metres from a blade's path within which what lies there is met
    smear: 0.22, // metres a bleeding body slides over the ground for each mark it leaves there
    pool: { // its blood: a pool at the wound that killed it, once it is down, and one under its trunk
      first: [0.5, 1.6] as const, // seconds from its death at which the first is there: at the soonest, and whether it is down or not
      low: 0.3, // down: the middle of its trunk is so low, a share of its height
      second: 1.7,
      size: [0.85, 1.6] as const, // times what a body of its size leaves (data/gore.ts poolSize)
      limb: [3.2, 0.9] as const, // metres across what a limb that was cut off leaves, for each metre it is thick there, and at the most
      grow: [4, 15] as const, // seconds they are in spreading
    },
  },
  eyes: 0.8, // seconds in which its eyes go out
};
