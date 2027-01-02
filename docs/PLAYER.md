# The investigator: body, motion, and what he carries

Rebuilt on 2026-12-22 (docs/DECISIONS.md). He is one skinned body on a frame of twenty-three joints, and a twenty-fourth the weapon hangs on in his hand, moved by 126 clips made in Python from keyed poses and fifteen CC0
performances, with his coat, scarf, hat and lantern moving of themselves and his boots standing where they are set down. Nothing in `src/data/player/` or `public/people/investigator.s7m` is edited by hand.

To look at him: `npm run dev`, then `/tools/people/review.html?live&ids=investigator` (any move, gait, weapon and view), or `?arena&debug` in the game.

![How he stands with each weapon: at ease from three sides, wary, ready from three sides, on guard](figure_models/investigator.webp)

![The sword-cane's first light blow, the axe's heavy, the cutlass's second light, the razor's lunge, the rapier's, the roll and the sprint](figure_models/investigator_moves.webp)

## The tools

Run each from the repository root with `python3 -I` (needs `pip install numpy scipy pillow`; the body also needs `bpy`, Blender's own Python module, for its unwrapping, its thinning and its rays).

```
node tools/player/export_data.mjs              the game's numbers (moves, weapons, colours) -> tools/player/build/game.json. Run it first, and after any change of a move's timing.
tools/player/body/build.py [mesh paint pack]   the body -> public/people/investigator.s7m (needs the Studio's source, see "The body")
tools/player/bake.py [parts hands clips]       what he carries, how his hands close, and the clips -> src/data/player/*.ts   (all: some minutes; --only id,id for some clips, or `parts --only <name>` for one thing he carries)
tools/player/motion/sheet.py <clip id[,id]> <out.png> [--n 10] [--yaw 90,0,180] [--every]     a clip as a stick figure, in seconds: what you run again and again while keying
```

Then `npm run check`. `PLAYWRIGHT_MODULE=… node tools/player_shots.mjs <out> turn|clip <move>|gait|kneel` photographs him in the running game.

## The frame

`tools/player/frame.py` is the one table of his joints; `bake.py` writes it to `playerIndex.ts` and `src/render/playerFrame.ts` hangs him by it.

- `body` (the pelvis, 0.92 m up; the only joint that also moves), `torso` (the waist), `chest` (the ribs), `head`; for each side `clav`, `arm`, `elbow`, `hand`, `leg`, `knee`, `foot`, `toe`; the two coat
  joints `skirtR`, `skirtL`; `lantern`, the hook at his belt; and `hold`, the weapon in his right hand, whose place follows from how it is turned there.
- Metres; y up, +z ahead, **his right is −x**. A joint at rest has no turn: arms and legs hang straight down. Degrees in the tools are Euler 'YXZ': x pitches forward, y turns to his left, z leans to his right.
- The ribs turn on the waist and the collarbones on the ribs, so a blow winds up the shoulders past the hips and a reach takes the shoulder with it.

## The body

`tools/player/body/` makes it from the Studio's figure (a Tripo Studio generation, 150,000 triangles; its file is kept out of the repo, `tools/people/sources.json` names it; put it at
`tools/people/build/investigator.glb` or say where in `INVESTIGATOR_GLB`).

- `studio.py` brings the source into the pose he is bound in: arms 42° out from his sides (`bindpose.py`), half-way between hanging and raised, so a shoulder never has to fold or unfold through a right angle.
- `pieces.py`, `skirt.py`, `gloves.py` cut it into what it is made of, each with an edge of its own that goes in under its neighbour: head, coat to the waist, legs and boots, the skirt as two
  lined cloths that lap in front and part behind, and gloves modelled anew with every finger free.
- `gear.py` makes what he wears over the coat as the coat is made: the strap laid along the cloth and going with it, the satchel, the holster, the flask's loop, the brass on them and the iron the lantern
  hangs from. All of it is his one skin, painted on his one page.
- `charts.py` cuts the page: few and broad islands, opened where the form turns and not at every crease, turned and nested by their outlines, so that two thirds of the page is him.
- `surface.py` bakes one page of 1024² (colour in 256 shades) off the full source: its stains evened out, each cloth given its own colour, worn at the edges, dark in the folds, muddy at the hem; the belt, its
  buckle and keepers, the stitching and the brass are painted anew by where a point lies on them. Beside it go a page of forms (which way each texel looks) and one of gloss, at half the size.
- `packed.py` writes three levels (43,676, 14,749 and 5,340 triangles; the game changes them at 14 and 30 m) on 120 bones: his joints, then a shoulder and forearm bone each side, the hat, the scarf's two, sixteen
  in each glove, seven columns of coat each side, and one each for the satchel, the holster and the flask. Skinning is by dual quaternions, up to four bones a point.
- Where the file cannot be read he is drawn from its coarsest level cut at the joints, baked with his parts.

What he carries is modelled in code: `model_arms.py` (the five weapons; the sword-cane as a stick and as a drawn blade), `model_revolver.py`, `model_gear.py` (the flask, and what the left hand takes
up), assembled by `model.py`. The lantern at his belt has been a model of its own since 2026-12-28, with its own programs, flame and light (docs/LANTERN.md); the plainer one in `model_gear.py` stands in where its file cannot be read. `kit.py` and `kit_forms.py` are what they are built with: a curve through a few points (`curve`, `turned`), a bowl beaten into lobes (`gadrooned`), a plate with its edges broken
(`pillow`), a groove down a blade (`fullered_section`), a haft's grain (`grained`). Each face has a colour and a **gloss** (`Shape.glossy`: 0 for cloth and paper, about 0.4 for leather and waxed wood, 0.64 for lacquer,
0.76 for forged iron, 0.9 and up for bright metal), and two faces that meet at under 33° are shaded as one round surface (`playerParts.ts` `CREASE`): give a turned thing sixteen sides or more, and keep an edge that is
meant to be seen sharper than that.

## How a hand holds a thing

A weapon is modelled in its own frame, the grip on the line (0, y, 0.02), the business end down −y, its edge +z. It hangs in his right hand on a joint of its own, `hold`, in one of two ways, or on its way from the
one to the other (`grip.py`; the same sums in `src/render/weaponHold.ts`):

- **In the fist**, aslant across the palm and out by the thumb, as flat or as square as his wrist likes it: from 12° past square (the axe let lie back over his shoulder) to 58° below it (a thrust).
- **Under the palm**, his hand laid over the silver knob, the stick free to lean any way: the sword-cane, whole, is the walking-stick it passes for. He kneels so on the cutlass and the axe too.

Until 2026-12-23 a weapon was fast in the hand at one slant, and the wrist did all the rest: with his stick at his ease it was bent sixty to eighty degrees toward the little finger, twice as far as a wrist goes.

`OFF` in `grip.py` has the same for each thing in the left hand, which has one way to hold each. `body/holds.py` curls every finger until it lies on the thing, about a weapon at each of four slants and over
a knob; `src/render/playerHands.ts` goes between those, and from one hold to the next a finger at a time. The revolver has two: the first finger along the
frame (`gun:clear`), and on the trigger (`gun`), where it goes as he levels it.

### The wrist, the elbow and the shoulder

A clip keys the weapon, not the hand. `motion/wrist.py` then finds the arm: over all the frames of a clip at once it weighs how far the wrist bends (50° back, 44° to the palm, 15° to the thumb, 27° to the little finger), how
far the forearm is turned (about 80° either way) and how far the upper arm is rolled in its shoulder against what a man's allow, how quickly the elbow goes, and whether the arm is in his trunk, and moves the elbow, the weapon's
slant in the fist and, by a few degrees, its line, until all are easy.

```python
t.settle('R', line=0.5, quick=1.6, pin=ends)     # the arm that has the weapon put to it as a man would put it; pin: frames other clips join on, left as they are
t.elbowed('L')                                   # an empty hand's elbow swung to where a shoulder can have it, the hand where it was
t.limber('L', flex=(-34, 42))                    # an empty hand kept to what a wrist does
```

`python3 -I` a few lines on `wrist.of` (the bends) and `wrist.shouldered` (the roll) says where a clip still asks too much; `tests/playerArms.test.ts` asks it of every move of every weapon as the game plays them. In a blow an arm may
go some 15% past a man's limit for a few frames, standing or going never.

At run time two poses are never blended joint by joint where an arm is concerned: `src/render/armMix.ts` swings the upper arm the way an arm goes (never through his chest) and mixes the wrist as bends and a turn.

## The clips

`tools/player/clips/<module>.py` has `build()`, a list of clips. An id is what the game looks up:

- `<weapon>.<move>` for everything he does with his whole body, the roll and the shot too, since he begins it and ends it on guard with the weapon he has;
- `drink`, `inject`: done as he walks on. The game takes the ribs, the head and the arm that does it, and leaves the rest to his stride;
- `knock` (2026-12-28, `items.py`): at a lit door (docs/SIDE_QUESTS.md), and laid over his stride as those two are. His free hand comes up before his face and raps three times from the wrist, each let spring back, then waits by the wood while he bends his head to listen. Its marks `rap0`, `rap1`, `rap2` are the move's `raps` (`src/data/moves.ts`), on which the sound is played; `DOOR` in `items.py`, 0.56 m, is how far before his feet the wood is, and must be `SHUT_IN.arm` in `src/data/lifeTuning.ts`; `KNUCKLES` is the place of his closed left hand that meets it (measured on the skin: his foremost knuckle is within half a centimetre of the leaf at each rap);
- `pour` and `hood` (2026-12-28, `items.py`): at the lantern on his left hip (docs/LANTERN.md), and laid over his stride too. In the one a vessel comes out of his belt and his thumb takes the stopper off; he bows over his hip, holds its lip high over the filler of the tank, tips it as it empties and shakes out the last (`item`: the frame the oil catches, and his hand is away);
  in the other he takes the top of it between finger and thumb and gives it a turn. Which vessel he holds, its stopper, the thread of oil and the tank's cap are the picture's (`src/render/lanternPour.ts`);
- `<weapon>.reload`: done as he walks on too, but with both arms (`both`): see below;
- `held.<style>`, `<weapon>.tear`, `.kickoff`, `.flung`, `.dropped`, `.slain`: in something's grip and out of it, and `<weapon>.coat`, the oiling of his weapon: see "Held" and "Oiling a weapon" below;
- `chant`, `helm`: the two rites; `take`: his free hand held out open for the silver key, in the last scene (read by how far it is out: `finalePose.ts`);
- the loops `<weapon>.idle`, `.ready`, `.guard`, `.walk`, `.run`, `.sprint`, and `cane.wary` (on guard with the sword-cane still whole); `<weapon>.kneel`; `cane.sheathe`.

A clip is a rotation for each joint, and the pelvis's place, on every 60 Hz frame of its move (a loop is kept at a coarser step). Its `marks` name the frames the game acts on: `hit0`, `hit1`, `item`, `shot`, `volley`,
`parry0`, `parry1`, `rap0` to `rap2`. If the data moves later, `playerClips.clipTime` carries the clip through them, so the blade is still where the blow lands; but bake again, so that the timing is meant.

A blow is counted by the simulation as soon as its sweep (`hit.radius`, as broad as a man) comes near a foe, which is a frame or two before the blade is there, and stops them both. `src/render/blowLands.ts` draws the clip on into that stop to
the frame the weapon's line comes to the one struck, and holds it there till the simulation has caught up. So key `hit0` for where the blade enters, not for the frame a foe is first counted.

### The reload, and a weapon put by

Loading the revolver wants both his hands (`clips/reload.py`), so what he has in his right is stood up in the crook of his left arm, a razor put in his coat's pocket, and taken up again before he can strike with it. Such a clip has
`stow`: from which frame to which the weapon is out of his hand, and where on his ribs it `lies` meanwhile (nowhere, if it is not to be seen). `src/render/weaponStow.ts` hangs it there and back; whichever it goes to it begins where it
was, so a reload broken off by a blow (he cannot dodge out of one before the weapon is long in his hand again) brings it to his fist over a tenth of a second. `rounds` says when he has a cartridge in his fingers: the frame he has the first, the frame it is home, and the frames from one to the next. Move them and
move the clicks in `src/data/sounds.ts` `reload` with them.

What his left hand takes up has two marks in its clip: `took`, the frame it is in his hand from, and `props`, the frame it goes. For the revolver those are the frames his hand is at its holster (`items.py` `holstered`: the hand on the
gun where it stands in the leather, the elbow out past the coat), and `hangGun` in `weaponStow.ts` carries it between the two; for a vial or a syringe, his coat. Key the hand there on both frames: his arm is out of the blend from the
last move by `took` (`poseBlend.ts`, `reach`), and in a move he may walk out of it stays with the clip until the thing is home. The gun turns the last of its way into the leather under his palm, as no wrist turns: key the hand there for
`HOMED` frames more (`STOW.home` in `weaponStow.ts`). `atHolster` there says how much of that arm the gun still wants after a shot cut short, and `putAway` in `playerPose.ts` lays it over a step back or his walk.

The way to the crook and back is keyed as the *bends of his wrist* and the weapon's slant in his fist (`swing`, `wrist.bend`), not as places for the weapon: eased so, it goes where such an arm takes it, where eased places had his wrist turn
sixty degrees in a frame. A blade needs nothing between the two ends; the cane and the axe go by a point or two, past his face and his hat.

### Held

What has hold of him has him in one of eight ways (`src/data/holdStyles.ts`, docs/AFFLICTIONS.md §5), and for each there is a loop of his fight for his life (`clips/held.py`, 2026-12-29), the same for every weapon, since it stays in his right
hand out at his side: `throat` (112 frames), `clasp` (118), `borne` (124), `wrapped` (126), `engulfed` (128), `pinned` (116), `clung` (122), `shoulder` (120). Each is two or three bouts of unlike length: a strain, a failing, breath, a strain
again. To key one: his hips begin it, ribs, head and hands follow; the arms are put to what a man's give over three rounds of the loop (`held`, `solved`) and the middle one is cut out, so that the seam is closed; his free hand clenches
upon something about where the grip would be, and the game brings it to the real thing.

The ways out are of each weapon, for they end on its guard: `tear` (42 frames: gathers himself, bursts it outward, his shoulder through, a stumble back), `kickoff` (66: from his back, both boots driven up, over a shoulder, up), `flung` (96: through
the air onto his back, over, up from a knee), `dropped` (68: boots down on frame 18, `FALL`; knees and a hand, two coughs, up). `slain` (150) is his death on his back under what has him pinned. The sword-cane's sheath is thrust in his belt while he is held, and
is in his hand again from the mark `sheath`.

`src/render/playerHeld.ts` plays them (its numbers: `HELD` in `src/data/holdTuning.ts`):

- **`struggle`**: the loop at its own phase, which a wrench quickens and never jumps; the wrench takes each part of his trunk further from the middle of its course, turned on the part below it. A hurt goes through his ribs, then his head, then his limbs in
  fourteen frames. Lifted, he is up by `lift`, his legs those of `borne` hung on the hips he has; not lifted, his boots stand by his own footing (`playerFooting.ts` `tread`). To be `pinned` he is first thrown on his back, over thirteen frames, from however he stood.
- **`letDown`**, `outAt`: he comes down from as high as he hung. `dropped` is as long in the air as such a height takes (8 to 40 frames), and its clip is drawn out or in to it, so his boots strike when he is down and he is up at the move's end all the same. It carries him 0.72 m back, clear of the body that held him, and he rises facing it; from under one that had him pinned (`HOLD.lies`) it is `flung` that frees him, never `dropped` (2027-01-02).
- **He may die there**: lifted, he falls so, his boots strike, and he goes down into `<weapon>.death` from its 43rd frame; pinned, his struggle runs down into `<weapon>.slain`; on his feet, he dies as anywhere.
- **`holdPoints(figure)`**: where a grip lies on him, in the world, as he was last drawn: `neckL/R`, `shoulderL/R`, `upperArmL/R`, `ribsL/R`, `back`, `waistL/R`, `thighL/R` (L is his own left).
- **`reachFor(figure, point, weight, dt, palm?)`**: his left palm brought to a point of the world, over his clip, within what his wrist, his elbow and his ribs allow. Call it once a frame after he is posed, and with `null` to let go; it says by how much he misses. A place
  close by his own left shoulder or left ribs he misses by up to some sixteen centimetres, since no man reaches there with that hand.

To see it: `node tools/player_shots.mjs <out> clip held.throat --lift 0.9 --wrench 1 --hurt 4`, or `tools/people/review.html?ids=investigator&clips=held.throat&weapon=axe&at=0,20,40&lift=0.9` for the figure by itself.

### Oiling a weapon

`<weapon>.coat` (`clips/coat.py`, 70 frames) is laid over his stride with both arms, as the reload is. He takes the phial and the cloth from his coat (`took`, frame 7, the thing `oilcloth`), holds the weapon across before him, and runs the cloth from the guard to the point (an axe:
along its head); it leaves the point on `item`, frame 46, when the oil is on. He looks along it and puts the cloth away (`props`, 62).

### Making one

```python
m = timing('cutlass', 'light1')                 # the move as the game has it: m.frames, m.hit0, m.hit1, m.arc, m.motion, m.ease, m.cancel, m.release, m.item, m.parry …
r = stance.ready('cutlass')                     # one pose, as a Take of one frame
t = Take.keyed(n, [(0, r), (6, wound), (m.hit0, cut), (m.hit1, through), (m.cancel, spent), (n, r)], lag={'hips': -1, 'C': 0, 'H': -1.5, 'R': .5})
t.steps('L', (x, z, yaw), [(4, 11, x1, z1, yaw1, lift, toe)], heel=[(frame, degrees), …])     # footwork: a boot stands where it is put until it steps
return Played(m, 'cutlass.light1', t)
```

or `Take.perform('source name', the source's frame for each of ours)` for a performance (and `.upright()` where the performer bows too far to it). A `Take` (motion/take.py) is a body in the world: where the hips are, how pelvis, waist, ribs and head are turned, where each boot
stands and which way each knee points, and each wrist, elbow and hand from the ribs. What is done to it: `add` (a turn laid over a part), `shift`, `reach`, `put_wrist`, `aim` (where the weapon points), `both` (two
hands on one haft), `plant` and `steps` (boots), `mix`, `mirrored`, `cut`, `then`; `easy`, `free` and `calm` find an elbow for a key pose or a small thing taken up (and `settle`, above, the whole arm). `Played` carries it over the
ground as the game will, brings the hips down to where the legs reach, and solves the joints.

- `stance.py`: how he stands with each weapon, on guard and at ease. Every blow begins from it and ends in it; a chained blow begins from the last one at its `cancel` frame (`blow.pose_of`).
- `blow.py`: a performance timed to a move and set between two stances. `dodges.py`, `parries.py`, `items.py`, `coat.py`, `hurts.py`, `held.py`, `rest.py`: one of each for every weapon.
- `gaits.py`: the loops. A boot that is down goes back at exactly the ground's speed (`treadmill`), the right heel strikes as a loop begins and the left's half way on: sound and prints use those phases.

### What to hold to

- **The sword-cane** (the owner's rule): he blocks with the whole cane; a blow or a parry draws the blade; from guard the blade goes straight to the parry. Lowering the guard never brings it back out. At his ease he
  leans on it, the knob under his palm; with a foe before him and no blow struck he has it whole and low before him in both hands (`cane.wary`); drawn, the sheath is in his left.
- He is a scholar who has learnt to fight, not a knight. A weapon must be told by his outline alone, from behind, at 100 pixels: the cane low and trailing, the axe over his shoulder in both hands, the razor close behind a raised
  left hand, the cutlass high and broad, the rapier side-on.
- A blow is wound up, struck and followed through: hips first, then ribs, then arm, and the head on what he strikes. The weapon passes through the hit sphere (`hit.reach` along `hit.arc`) during the hit window.
- Boots stand still while they are down. The rear boot can be no more than about 0.6 m behind the hips: drag it up behind, low and on its ball, or the hips are pulled down after it.
- For two hands, end a cut from the right with the blade 12 to 25° left of the breastbone and the ribs turned 60 to 90°. A one-edged weapon leads with its edge both ways.
- Shoulders stay low (round 81). His free hand goes over the lantern, not through it.
- **An arm with nothing to do hangs** (the author, 2026-12-30): from the shoulder, the elbow bent 20 to 35 degrees, the hand before or outside the lantern. Not folded at his side: to clear the lantern the arm goes out from the shoulder,
  never up at the elbow. As he goes it swings out round the lantern; tucked in at his ribs it was twice called awkward.
- **No wrist is held.** In every gait the hand trails the forearm like a weight on a damped spring (`motion/wrist.py` `trailing`, driven by the swing of the arm it hangs from): 15 to 35 degrees of play, later than the arm by a few frames.
- **No hand is sent further than the arm is long.** The arm locks straight, and the elbow snaps when the place comes near again (`Take.within` holds the wrist just inside its reach).
- **He leans on the cane through the heel of his hand**, the wrist bent about 15 degrees and not broken back (`grip.py` `LEAN`, `PALM`).

## In the game

`src/render/playerPose.ts` puts a frame together as a body in space (`playerRig.ts`): the gait by speed and direction (`playerGait.ts`), how far he is on guard, crouched to it, or walking backward (`playerBearing.ts`), an item or
a guard laid over the ribs and arms, or the move's own clip; then the boots on the ground as it lies, hills and slopes too (`layBoots`), the weapon's far end kept out of it (`weaponGround.ts`), and the joints solved.

**Where his boots stand** (`playerFooting.ts`, 2026-12-23; numbers `FOOTING` in `src/data/gaitTuning.ts`). The simulation starts, turns and stops him in a frame, and his clips have his boots where his root is: so they turned under him as
he kept his face to a foe, and slid in beneath him as he stopped. Now each boot is kept in the world. One that is down stays where it was set down while he gathers pace or turns over it, and is back in its stride once it is lifted. Standing,
one that is too far from its place, or turned too far from it, is picked up and set down there, and then the other. Stopping, the boot in the air comes down before him and stops him, his knees give over it, and the other is brought up. His
hips are carried on a little as he stops and left behind a little as he starts. The legs are solved last of all (`standFast`, after the easing of `poseBlend.ts`), so nothing laid over him moves a boot that stands. A boot he has done with is not held again until it is before him, and one that stands is let go as soon as it would draw his hips down (2026-12-30: as he slowed from a
run to a walk a boot was set down once more behind him and held, and he sank after it by up to half a metre and sprang up again). Moves, the saddle,
a scene and a jump of more than 1.2 m are let alone (`forget`). It is a picture: where he is, and when a step is heard, are as they were.

Over that, and render only:

- `gaitLife.ts`: his weight as he starts, stops and turns. `poseBlend.ts`: how one move becomes the next, each joint keeping its speed. `struckAnswer.ts` + `struckBody.ts` (2026-12-28, docs/IMPACT.md §4): what he does about a blow, by the place on him it met: each part of him on a spring of its own, over whatever he is doing, his boots where they stand. `struckWounds.ts`: what it leaves on his clothes. (`hitReact.ts` is the townspeople's.)
- `coatCloth.ts`: the coat's skirts, a cloth solved in the world about his legs and hips, the ground and what he sits on (seated, `CoatSeat`: the front laid along his thighs and falling before his shins, the tails under him). `playerCloth.ts`: the scarf's end and the hat on springs, and the satchel, the holster and the flask as weights
  that swing from his belt and strap and come to rest (`WEIGHTS`).
- `lanternSwing.ts`: the lantern, a pendulum hung from his belt; where his belt is too low for it to hang, in a roll, a kneel or a fall, it tips over away from him and lies on its side. It leans on his leg, and the skirt is laid between the two (docs/LANTERN.md, "On his coat"). `lanternHang.ts`: how it turns on its chain, and how its oil slops.
- `sleeveCloth.ts` + `sleeveRig.ts` (2026-12-30): his sleeves, two tubes of cloth hung on his arms, below. In front his left skirt lies over his right, and is kept there by `coatCloth.ts` (`layLaps`); as he stands the skirts have more width (`COAT.give`), so that they close over boots set apart, and it is taken up as he goes (`COAT.goes`), or the cloth bunches.
- `playerHands.ts`: the gloves. `playerActing.ts`: his eyes, blinks and breath. `riderPose.ts`: driving; the cushion's height and what his hands and boots are on are the mount's own say (`mountSeats.ts` `Holds`, docs/MOUNTS.md).
- A door's bar (the move `unbar`) is lifted by the clip that lights a lamp, `kindle`, with nothing in the hand (`playerClips.ts` `clipOf`, `playerPose.ts`). The match in that clip takes fire by the game (`matchFlame.ts`), on the frames he strikes it and shakes it out.
- `systems/travel.ts`: how a move covers its ground: it gathers speed and settles (`motion.ease` in the data; `clipkit.covered` is the same formula). `stridePhase.ts`: his cadence at each speed, for legs, sound and prints.

## The light on him

Everyone else takes an even share of the lantern whichever way they face, as the drawn creatures do. He carries it a hand's breadth from his hip, and lit so he was one flat shape. Since 2026-12-23 he is lit by the way he
faces it (`src/render/shaders/playerShade.ts`, compiled into his own materials alone; the numbers are `PLAYER_LIGHT` in `src/data/fxTuning.ts`):

- **From where the flame is.** His own lantern lights him from its flame as it swings (`uFlamePos`), most of all the cloth beside it: the coat's left side, the hem and the boots are warm, his face and his right side
  are the moon's. Since 2026-12-28 the light it throws on the land falls from that flame as well, and his legs' shadows walk in it (`lantern.ts`, `lanternCast.ts`).
- **By each texel's own way.** The page of forms turns the light on every fold, seam and stitch; his bones turn it with his skin. A side turned from a flame keeps a good part of its light: no side of him is ever black.
  Over the whole of him he is about as bright as he was.
- **Gloss.** Wool and felt have next to none, leather some, brass and steel most: on metal a highlight takes the metal's colour. What he carries shines by its faces' own gloss, and what is plain (lacquer, horn, metal)
  shows nothing of the drawn cloth its part shares.
- His brightest side is held back softly and never passes `LANTERN.selfMax`, so that his face does not outshine the flame he carries.

To judge it, look at him in the game's own night (`tools/player_shots.mjs … --bright 0`), from behind and small, before looking close.

## What goes wrong, and how it shows

- **A clip is made for a timing.** After changing a move in `src/data/moves.ts` or `weapons.ts`: `export_data.mjs`, then `bake.py clips`.
- **Never add to, or lerp, a clipped joint's Euler angles.** Past a right angle three.js reads x as π minus the bend, so `rotation.x += d` turns the other way. Use quaternions, or `render/hinge.ts`.
- **Keys in frames must rise.** `heel` and pivot keys out of order fold a boot. A pole nearly along an arm flips the elbow: keep it about square to the reach.
- **A part has at most 65,535 points and 255 colours**, a colour with another gloss counted as another: quantise a shade that varies.
- New bones in the body's file go to a joint for the fallback (`bake.py fallback()`), and new pieces go at the end of `build.PIECES` (`playerBody.ts` counts on the order).
- With the dev server running, restart it after a bake: a page may otherwise hold two copies of a module.

### The sleeves

The author, 2026-12-30: "implement cloth simulation on the sleeves to resolve the stiffness. Consider slightly increasing the wrist thickness"; "make sure the hands and wrists don't clip through the sleeves."

- **The cloth** (`sleeveCloth.ts`, no Three.js in it): twelve rings of eight points down each arm, from a hand's breadth under the shoulder to the cuff, solved in the world 240 times a second. Each point is held to the shape its ring was cut in,
  firmly by the shoulder and loosely at the cuff, falls, lags behind the arm, keeps its lengths to its neighbours, and is kept off the arm in it: upper arm, forearm, both sides of the heel of the hand, and the root of the thumb. In the
  crook of a bent elbow the rings above and below keep to their own sides of the fold.
- **On his body** (`sleeveRig.ts`): where the sleeves are is found from the model as it is read, so a body built anew needs nothing done. Each node is a bone more (192 of them), and a point of the sleeve goes with the four about it. The Studio's
  cuffs stood 4.5 cm before the wrist of a straight arm: they are hung about the wrist here, taken in by a sixth at the cuff (`CUT.taken`), and the gloves' wrists are a fifth stouter (`WRIST`).
- **When**: `playerCloth.ts` steps them with the coat, waits while a blow holds him, and hangs them afresh after a jump. The menus' figure has the whole cloth too (`showpieces.ts` `hung`). One whose coat is not stirred (the tall man, who rides on a page)
  calls `follow`. A figure nobody steps has them laid as on an arm that is still each time its bones are written, which costs several times a step.
- What to tune is in `SLEEVE`. `slide` is how hard the cuff is kept from being thrown up the forearm; `hang` how loosely each ring keeps its shape, from the shoulder to the cuff, and the share it has of the friction that would let it settle without
  swinging past; `felt` what of the arm's own quickening comes through to it, and in what time: never a jerk of one frame, which shook the whole arm (2026-12-31).

### The coat above the belt

The author, 2026-12-31: "Please consider implementing cloth simulation on the rest of the coat where appropriate, ensuring the effect remains subtle and realistic."

- **What it is**: a coat that fits, buttoned, belted and strapped. So it is no sheet let fall about him as the skirts are, but a skin of wool that lies where it was cut and has a finger's breadth to go in: 21 mm between his shoulder blades and the
  belt, 13 at his sides, 9 on his chest, 8 at the collar's edge, a third of that under the strap, and nothing at the belt, the yoke, the armholes and the collar's seam.
- **The cloth** (`coatTop.ts`, no Three.js in it): 32 nodes round him by 14 rows up him, 60 times a second. Each says how far the wool has gone out, round and up, and how high it is folded each of four ways (`WAYS`: upright, level over the belt, and the two
  aslant). It comes after him as he quickens, slows and turns, is shaken at each step, and the air he runs through stands it off his back. Where a bend, a twist or the wool's own slip squeezes it, folds rise across the way it is squeezed, a moment after; where it is drawn tight it lies flat.
- **On his body** (`coatTopRig.ts`): the nodes are found on the model as it is read, each carried by the bones the wool there goes with. His points already have the four bones they may have, so these are no more bones: they are a second row of his texture of joints.
- **As it is drawn** (`shaders/looseCoat.ts`, `LOOSE_COAT`): each point of the coat, the strap and the brass on it is moved before its bones carry it, and lit as the cloth leans there. The folds are finer than the nodes, so each point works out its own height and slope on them.
  His shadow is cast without it: two centimetres do not show in it.
- **When**: `sleeveRig.ts` steps, holds and hangs it with the sleeves, so whoever has the one has the other: in play, in the menus, the companion, the tall man, one who rides on a page.
- What to tune is in `TOP`: `air` and `back` for how far it stands off as he runs, `keeps` and `still` for how fast and how long it swings, `folds` and `slack` for how readily it folds.

### The collar and his neck

The collar stands close about his nape. Carried by his ribs alone it let him out through its back as soon as he ran, for his trunk bends forward there and his head stays up: 26° between them, five centimetres at the nape. `render/collarRig.ts` (2027-01-02) gives it a bone of its own.

- **How it goes** (`COLLAR`): it leans back and aside as his neck does, goes a third of the way as he looks aside (`turned`), and a quarter as he bows (`bowed`). `seam`, `front` and `round` say how much of a point goes with it: nothing below the seam, nothing of the scarf and the front edges, nothing of his shoulders, or the strap would stand
  clear of the wool it lies on.
- **His neck within it** (`NECK`): what stands inside the collar goes with the collar's bone too, so that the turn of his head begins above the cloth. Carried round whole, his throat came out through the side of the collar in every blow he looks along. Made wider than `NECK.round` it is cleaner still from behind, but his throat flares as he looks hard aside.
- **On his body**: found on the model as it is read, like the sleeves, so a body built anew needs nothing done. One bone more, laid as he is drawn.

### Turned on a page

A drag of the mouse comes in lumps, several in one picture and none in the next. Handed on as they came, they shook his sleeves by 43 to 55 mm and threw his skirts about his hips. `ui/handTurn.ts` has whatever is turned on a page come after the hand, a tenth of a second behind it, never past it; and his clothes feel
0.4 of the turning (`showpieces.ts` `HUNG.feels`), since it is the reader who turns him, not he who spins about. With reduced motion he is there at once, his skirts with him.

### His free arm

As he stands it hangs from `stance.HANG`: the wrist 18 cm out from the shoulder, with light between the sleeve and the coat, the elbow bent 19 to 33° as he breathes, the hand outside and before the lantern at his hip. At 10 cm the sleeve lay against his skirts ("tucked too far inward", 2026-12-31); at 23 he looked like a scarecrow.

## Tests

`handTurn` (what is turned on a page; his sleeves still and his skirts with him however the mouse goes), `coatTop` (the coat above the belt: off his back as he runs, at rest when he is, never jerked in a gait or a blow, held where it is sewn, the same at any picture rate, the strap and its brass with it), `playerCollar` (his hair and his neck inside his collar, in every gait and at every level of detail, and but for the hardest turns in every blow; his shoulders and his scarf left where they were), `sleeveCloth` (no point of the wrist or the heel of the hand through its sleeve in any move, gait or idle with any weapon; lengths kept; swinging as he goes and still when he is; no shaking as he turns about; the same at any picture rate), `playerClips` (every move of every weapon has a clip, as long as its move, its markers on the game's frames, beginning and ending on guard, no joint turned implausibly in a frame, loops closed), `playerTransitions` (no hand,
elbow or point whipped from one move into the next), `playerFootwork` and `gait` (boots do not slide at any speed or in any direction, on the level or a slope), `weaponGround` (nothing he has goes into the ground, whatever he does),
`playerHands` (fingers lie on what they hold), `playerReload` (the revolver loaded with both hands: his weapon put by and in his fist again, never jumping, six rounds seen and heard to go in), `playerHolster` (the revolver in its leather until his hand is on it, home by his hand, his arm not through his coat), `struckHim` (where a blow meets him, from every side and height; what each part of him does and that it is at rest again exactly; no joint past a man's; his boots planted; the lens, the pad and the marks on him; the fight the same to the last number), `blowLands` (every blow that lands is seen at the one it struck while it stops them both), `playerArms` (no wrist, forearm or shoulder asked for more than a man's gives, and no arm in his trunk), `playerFooting` (each boot stands where it was set down as he goes, turns and stops, his
hips never jerked, his boots back in their places within the second), `riderKit` (aboard a mount, driving or beside the driver: his coat laid in his lap and not in his legs, his lantern in its place, an idle hand open on his thigh, and all as it was once he is down), `playerMotion` (coat, scarf and hat through rolls, stops, pauses and teleports, the same at 30, 60 and 144 pictures a second; the coat closed in front at his ease, and no knee through it as he goes; his free arm hanging and its wrist loose), `playerHeld` (the loops closed and never still; into a grip from a run, a blow or a roll, and out of it by every way, from the ground or from where he hung, with no joint jumping; wrenches, hurts, lift and the deaths in it; his boots where they stand; `holdPoints`, `reachFor`; the holds as poses for the other tests are in `heldPoses.ts`), `playerPose`, `playerKneel`, `playerWinding`, `bodyMotion`, `travel`,
`figureModels`, `playerLight` (what is turned is shaded round and a blade keeps its ridge; each thing's gloss; the page of forms against his skin), and `figuresWebGL`, which draws him with every weapon and everything he
drives in a real WebGL context, lights him from either side, and counts the textures a material of his reads (WebGL2 promises sixteen).
