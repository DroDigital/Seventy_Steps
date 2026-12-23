# The investigator: body, motion, and what he carries

Rebuilt on 2026-12-22 (docs/DECISIONS.md). He is one skinned body on a frame of twenty-three joints, moved by 120 clips made in Python from keyed poses and fifteen CC0 performances, with
his coat, scarf, hat and lantern moving of themselves. Nothing in `src/data/player/` or `public/people/investigator.s7m` is edited by hand.

To look at him: `npm run dev`, then `/tools/people/review.html?live&ids=investigator` (any move, gait, weapon and view), or `?arena&debug` in the game.

## The tools

Run each from the repository root with `python3 -I` (needs `pip install numpy scipy pillow`; the body also needs `bpy`, Blender's own Python module, for its unwrapping, its thinning and its rays).

```
node tools/player/export_data.mjs              the game's numbers (moves, weapons, colours) -> tools/player/build/game.json. Run it first, and after any change of a move's timing.
tools/player/body/build.py [mesh paint pack]   the body -> public/people/investigator.s7m (needs the Studio's source, see "The body")
tools/player/bake.py [parts hands clips]       what he carries, how his hands close, and the clips -> src/data/player/*.ts   (all: about a minute; --only id,id for some clips)
tools/player/motion/sheet.py <clip id[,id]> <out.png> [--n 10] [--yaw 90,0,180] [--every]     a clip as a stick figure, in seconds: what you run again and again while keying
```

Then `npm run check`. `PLAYWRIGHT_MODULE=… node tools/player_shots.mjs <out> turn|clip <move>|gait` photographs him in the running game.

## The frame

`tools/player/frame.py` is the one table of his joints; `bake.py` writes it to `playerIndex.ts` and `src/render/playerFrame.ts` hangs him by it.

- `body` (the pelvis, 0.92 m up; the only joint that also moves), `torso` (the waist), `chest` (the ribs), `head`; for each side `clav`, `arm`, `elbow`, `hand`, `leg`, `knee`, `foot`, `toe`; the two coat
  joints `skirtR`, `skirtL`; and `lantern`, the hook at his belt.
- Metres; y up, +z ahead, **his right is −x**. A joint at rest has no turn: arms and legs hang straight down. Degrees in the tools are Euler 'YXZ': x pitches forward, y turns to his left, z leans to his right.
- The ribs turn on the waist and the collarbones on the ribs, so a blow winds up the shoulders past the hips and a reach takes the shoulder with it.

## The body

`tools/player/body/` makes it from the Studio's figure (a Tripo Studio generation, 150,000 triangles; its file is kept out of the repo, `tools/people/sources.json` names it; put it at
`tools/people/build/investigator.glb` or say where in `INVESTIGATOR_GLB`).

- `studio.py` brings the source into the pose he is bound in: arms 42° out from his sides (`bindpose.py`), half-way between hanging and raised, so a shoulder never has to fold or unfold through a right angle.
- `pieces.py`, `skirt.py`, `gloves.py` cut it into what it is made of, each with an edge of its own that goes in under its neighbour: head, coat to the waist, legs and boots, the skirt as two
  lined cloths that lap in front and part behind, and gloves modelled anew with every finger free.
- `surface.py` bakes one page of 1024² (colour in 256 shades) off the full source: its stains evened out, each cloth given its own colour, worn at the edges, dark in the folds, muddy at the hem. A page
  of forms and one of sheen are baked beside it.
- `packed.py` writes three levels (34,704, 12,420 and 4,672 triangles; the game changes them at 14 and 30 m) on 117 bones: his joints, then a shoulder and forearm bone each side, the hat, the scarf's two, sixteen
  in each glove, and seven columns of coat each side. Skinning is by dual quaternions, up to four bones a point.
- Where the file cannot be read he is drawn from its coarsest level cut at the joints, baked with his parts.

What he carries is modelled in code: `model_arms.py` (the five weapons; the sword-cane as a stick and as a drawn blade), `model_revolver.py`, `model_gear.py` (lantern, satchel, holster, flask, and what the left
hand takes up), assembled by `model.py`.

## How a hand holds a thing

`grip.py` says where a thing sits in a fist. A weapon is modelled in its own frame, the grip on the line (0, y, 0.02), the business end down −y, its edge +z; the fist closes on a channel across the palm,
tilted 40° (the rapier 62°), so the weapon leaves it by the thumb. `OFF` has the same for each thing in the left hand. `body/holds.py` then curls every finger until it lies on the thing;
`src/render/playerHands.ts` goes from one hold to the next a finger at a time.

## The clips

`tools/player/clips/<module>.py` has `build()`, a list of clips. An id is what the game looks up:

- `<weapon>.<move>` for everything he does with his whole body, the roll and the shot too, since he begins it and ends it on guard with the weapon he has;
- `drink`, `inject`, `reload`: done as he walks on. The game takes the ribs, the head and the arm that does it, and leaves the rest to his stride;
- `chant`, `helm`: the two rites;
- the loops `<weapon>.idle`, `.ready`, `.guard`, `.walk`, `.run`, `.sprint`, and `cane.wary` (on guard with the sword-cane still whole); `<weapon>.kneel`; `cane.sheathe`.

A clip is a rotation for each joint, and the pelvis's place, on every 60 Hz frame of its move (a loop is kept at a coarser step). Its `marks` name the frames the game acts on: `hit0`, `hit1`, `item`, `shot`, `volley`,
`parry0`, `parry1`. If the data moves later, `playerClips.clipTime` carries the clip through them, so the blade is still where the blow lands; but bake again, so that the timing is meant.

### Making one

```python
m = timing('cutlass', 'light1')                 # the move as the game has it: m.frames, m.hit0, m.hit1, m.arc, m.motion, m.ease, m.cancel, m.release, m.item, m.parry …
r = stance.ready('cutlass')                     # one pose, as a Take of one frame
t = Take.keyed(n, [(0, r), (6, wound), (m.hit0, cut), (m.hit1, through), (m.cancel, spent), (n, r)], lag={'hips': -1, 'C': 0, 'H': -1.5, 'R': .5})
t.steps('L', (x, z, yaw), [(4, 11, x1, z1, yaw1, lift, toe)], heel=[(frame, degrees), …])     # footwork: a boot stands where it is put until it steps
return Played(m, 'cutlass.light1', t)
```

or `Take.perform('source name', the source's frame for each of ours)` for a performance. A `Take` (motion/take.py) is a body in the world: where the hips are, how pelvis, waist, ribs and head are turned, where each boot
stands and which way each knee points, and each wrist, elbow and hand from the ribs. What is done to it: `add` (a turn laid over a part), `shift`, `reach`, `put_wrist`, `aim` (where the weapon points), `both` (two
hands on one haft), `plant` and `steps` (boots), `mix`, `mirrored`, `cut`, `then`; `easy`, `supple`, `free` and `calm` find the elbow and the wrist an arm would choose. `Played` carries it over the
ground as the game will, brings the hips down to where the legs reach, and solves the joints.

- `stance.py`: how he stands with each weapon, on guard and at ease. Every blow begins from it and ends in it; a chained blow begins from the last one at its `cancel` frame (`blow.pose_of`).
- `blow.py`: a performance timed to a move and set between two stances. `dodges.py`, `parries.py`, `items.py`, `hurts.py`, `rest.py`: one of each for every weapon.
- `gaits.py`: the loops. A boot that is down goes back at exactly the ground's speed (`treadmill`), the right heel strikes as a loop begins and the left's half way on: sound and prints use those phases.

### What to hold to

- **The sword-cane** (the owner's rule): he blocks with the whole cane; a blow or a parry draws the blade; from guard the blade goes straight to the parry. Lowering the guard never brings it back out.
- He is a scholar who has learnt to fight, not a knight. A weapon must be told by his outline alone, from behind, at 100 pixels: the cane low and trailing, the axe over his shoulder in both hands, the razor close behind a raised
  left hand, the cutlass high and broad, the rapier side-on.
- A blow is wound up, struck and followed through: hips first, then ribs, then arm, and the head on what he strikes. The weapon passes through the hit sphere (`hit.reach` along `hit.arc`) during the hit window.
- Boots stand still while they are down. The rear boot can be no more than about 0.6 m behind the hips: drag it up behind, low and on its ball, or the hips are pulled down after it.
- For two hands, end a cut from the right with the blade 12 to 25° left of the breastbone and the ribs turned 60 to 90°. A one-edged weapon leads with its edge both ways.
- Shoulders stay low (round 81). His free hand goes over the lantern, not through it.

## In the game

`src/render/playerPose.ts` puts a frame together as a body in space (`playerRig.ts`): the gait by speed and direction (`playerGait.ts`), how far he is on guard, crouched to it, or walking backward (`playerBearing.ts`), an item or
a guard laid over the ribs and arms, or the move's own clip; then the boots on the ground as it lies, hills and slopes too (`layBoots`), the weapon's far end kept out of it (`weaponGround.ts`), and the joints solved.

Over that, and render only:

- `gaitLife.ts`: his weight as he starts, stops and turns. `poseBlend.ts`: how one move becomes the next, each joint keeping its speed. `hitReact.ts`: the way a blow came.
- `coatCloth.ts`: the coat's skirts, a cloth solved in the world about his legs, the ground and what he sits on. `playerCloth.ts`: the scarf's end and the hat on springs.
- `lanternSwing.ts`: the lantern, a pendulum hung from his belt; where his belt is too low for it to hang, in a roll, a kneel or a fall, it tips over away from him and lies on its side.
- `playerHands.ts`: the gloves and the sleeves. `playerActing.ts`: his eyes, blinks and breath. `riderPose.ts`: driving; the cushion's height and what his hands and boots are on are the mount's own say (`mountSeats.ts` `Holds`, docs/MOUNTS.md).
- A door's bar (the move `unbar`) is lifted by the clip that lights a lamp, `kindle`, with nothing in the hand (`playerClips.ts` `clipOf`, `playerPose.ts`). The match in that clip takes fire by the game (`matchFlame.ts`), on the frames he strikes it and shakes it out.
- `systems/travel.ts`: how a move covers its ground: it gathers speed and settles (`motion.ease` in the data; `clipkit.covered` is the same formula). `stridePhase.ts`: his cadence at each speed, for legs, sound and prints.

## What goes wrong, and how it shows

- **A clip is made for a timing.** After changing a move in `src/data/moves.ts` or `weapons.ts`: `export_data.mjs`, then `bake.py clips`.
- **Never add to, or lerp, a clipped joint's Euler angles.** Past a right angle three.js reads x as π minus the bend, so `rotation.x += d` turns the other way. Use quaternions, or `render/hinge.ts`.
- **Keys in frames must rise.** `heel` and pivot keys out of order fold a boot. A pole nearly along an arm flips the elbow: keep it about square to the reach.
- **A part has at most 65,535 points and 255 colours**: quantise a shade that varies.
- New bones in the body's file go to a joint for the fallback (`bake.py fallback()`), and new pieces go at the end of `build.PIECES` (`playerBody.ts` counts on the order).
- With the dev server running, restart it after a bake: a page may otherwise hold two copies of a module.

## Tests

`playerClips` (every move of every weapon has a clip, as long as its move, its markers on the game's frames, beginning and ending on guard, no joint turned implausibly in a frame, loops closed), `playerTransitions` (no hand,
elbow or point whipped from one move into the next), `playerFootwork` and `gait` (boots do not slide at any speed or in any direction, on the level or a slope), `weaponGround` (nothing he has goes into the ground, whatever he does),
`playerHands` (fingers lie on what they hold), `playerMotion` (coat, scarf and hat through rolls, stops, pauses and teleports, the same at 30, 60 and 144 pictures a second), `playerPose`, `playerKneel`, `playerWinding`, `bodyMotion`, `travel`,
`figureModels`, and `figuresWebGL`, which draws him with every weapon and everything he drives in a real WebGL context.
