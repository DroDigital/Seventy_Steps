# Bringing a great adversary to life: how to work on its motion

You work on a few bosses of *Seventy Steps*, a Lovecraftian open-world soulslike in retro 3D. **Your tree is `/home/user/Seventy_Steps`** (below: `$T`). Others work there on other bosses' files at the same time. Read this whole page first, then `$T/docs/BOSS_MOTION.md` (how the thing is built and why), then `$T/src/data/motion/motionTypes.ts` (every number
you may set, each explained), `motionKinds.ts` (what each kind of body starts from), `castPoses.ts`, and your bosses' own files.

## What the author asked for (their words)

- "Review and significantly improve all boss animations to make them more realistic and natural."
- "also make every boss react phyically and anatomically in their own fitting correct best way and on different bodyparts differntly."
- "also while you're at it, make sure the bosses feet/grounding never slides even when it turns on the spot."
- Standing: "Make sure no animation (for this and future ones) ever looks stiff." The whole body carries a move, its parts start and settle at different times, held poses still breathe and settle.
- Standing: "Always make sure the hands face the logical direction": palm leading a sweep, palm down on a slam or where it bears weight, palm to the place in a clutch; and a hand follows on from its forearm within what a wrist can do
  ("did you see that her hands are weirdly flipped?").
- Order when two things pull apart: fair, readable play; the tale's words; how it reads at the game's 640 by 360 pixels; detail.
- It has failed if it could be any other game's boss, or if a still, dread thing starts to fidget. What the tale calls still stays still.

## How it is built, in short

Every boss has a model with skinned clips (`public/creatures/models/<id>.s7m`), made by hand and approved: **you do not touch those.** On top of the clips, as the game runs, lies "the life" (`src/render/models/life`): real steps in every direction,
breath, weight shifting, gaze, weight that rides on when it stops, the body behind every blow and every cast, loose parts that follow, habits, and the answer to each wound. What it does with one boss is told by that boss's own data file:
**`$T/src/data/motion/bosses/<id>.ts`. These files, of your bosses only, are what you edit.** A file starts from its kind (`...MAN`, `...GIANT`, `...BEAST`, `...MASS`, `...HANGING`) and says where it differs; anything of the kind may be overridden in it.
The life gives way by itself in a blow's own hit frames, so you cannot make a fight unfair through these files.

**What the code does by itself, so do not do it again in the data:**
- *Feet stand.* Each foot (or paw, or hand walked on, or lobe of a mass's foot, or toe of a polyp) stays in the world where it came down until its next step, whichever way the body goes, turns, or is carried by a blow; soles are let down onto the ground,
  toes are picked up in the swing, knees give. `steps`, `sole`, `toes`, `place`, `serpent`, `trails` and `lies` say how; they are done: **do not change them** unless you see a foot fail, and then rather say so in `needs`.
- *Hands go to wounds.* Where a body has a free hand and `hurt.guard` is not 0, the hand travels round the body to the struck place, lies on it with the palm flat, wrist and elbow within a man's limits, and leaves it again. `guard` scales it, `dwells` how long.
  Key no hand to a wound by strokes: strokes are for what else the body does.
- *A joint that jerks in the clip is drawn out* over the frames about it (not in a blow's hit frames, which stay as they were made).
- *A blow in which it is gone and there again elsewhere* (a teleport) is filmed as the game plays it: at the jump its feet stand under it at once, and it faces you. *What a body sets down and steps into* (Zkauba's clock: `sets`) stands in the world where
  it was set down while he comes round; his arms and trunk are kept clear of it. Nothing to do there.
- *What is held goes with the hand* (`holds`). *Robes and coats* are cloth now that keeps to its own side of the legs. *Tails, ropes, lashes, rags* lie on the ground and are held by it.
- *What is one thing, what is of wood, what turns on a hinge, what lies in the skin of others* is said in `rig` (`together`, `rigid`, `apart`, `hinges`, `rides`, `sits`).
- *A belly* (`belly`) and *arms strewn about a mass* (`strewn`) have ground of their own: heaved clear, set down, taken up one after the other. *What drags* (`trails`, `lies`) follows along its own line. Nothing to do there.
- *Nobody hoists himself up to lift a foot*: a foot on its way is carried lower under its hip, as far as there is room under its sole.

**What you may use, beyond `breath`, `shift`, `gaze`, `drive`, `carriage`, `soft`, `waves`, `swells`, `hurt`, `later`:**
- `adds`: strokes laid over named frames of any one clip, blows and acts alike: where a pose is held dead, where an arm moves and the trunk does not, where a blow stops short instead of carrying through, where a hand should turn. By the clip's name:
  `adds: { speak: [...], curwen_fan: [...], 'phase@1': [...] }` (a key must be a clip the model has). They are hushed only near what the clip itself strikes at, lets go or casts (from 7 frames before to 9 after), no longer at every foot or belly that comes down in it: a long blow
  with several landings can carry strokes all through. With `round: true` they are laid over a loop (`idle`, `walk`, `run`, `turn`, `fly`), going round with it; `to` is then the loop's own length.
- `casts`: how the body goes with a blow that strikes at nothing of itself (a thing thrown, a ray, a call, a cry, a stare, a pull, a stamp, a stepping through, a storm). `much` scales the kind's poses (`castPoses.ts`), `poses` replaces a kind of them for this
  boss, `blows` one single blow (or `null`: its body has no part in it, for what is still on purpose). `coils`: a gathering that runs straight into its own blow (`then`) holds what it gathered.
- `habits`: small things it does now and then of its own accord. They play as it stands and as it goes round you; at most two at once.
- In a stroke: `along: true` (said for a blow from in front, and turned to the way each blow came), `toward: true` (said for what is struck at the front, and turned to where on it the struck part is), `morph` (the model's own shapes, by name: a mouth gapes, a lid
  shuts), `size` (a bone's own size). `motionShapes.ts` has ready ones (`shaped`, `putOut`).
- `later: [{ from: 1, ... }]`: from a phase on it may breathe, look, carry itself, swell, be driven, cast and take a wound otherwise (`breath`, `shift`, `gaze`, `lean`, `carriage`, `drive`, `casts`, `waves`, `swells`, `hurt`), and since today have springs of its own (`soft`). `habits` have their own
  `from`/`until`, `adds` the clip's name (`phase@1`).
- `hurt.guard` under 1: its arm only starts for the wound (and what you give it in `own` is seen); 1 or more: the hand lies on the place. It is multiplied by `pain`.
- `hurt.own` (what this one alone does), `hurt.light` (cloth and leaves that hardly drive the body), `hurt.shrinks` (a limb of jelly drawn in), `hurt.shy` (feelers, eyes and pods near the wound), `hurt.dent` (flesh with no bone), `bends` (how far a link of a chain may bend),
  `skin` (`{ of, not }`, `lone`, `folds`, `apart`: skin that its maker hung on a bone it has nothing to do with is let go).

## The tool you look with

`node tools/motion_strips.mjs <out.png> <body> <row> ... [-- <other body> <row> ...] [flags]`, in `$T`: rows of pictures on a sheet in 5 to 20 seconds (longer when all of you work), no browser, no server. Its usage, at the head of the file, says every row and flag: **read it.**

```bash
cd /home/user/Seventy_Steps
S=/tmp/claude-0/s/943920240105/scratchpad/handoff_in
cat $S/fan/about/<id>.txt                          # what is known of it, its bones, its parts, its blows with their frames, its acts and where they freeze
node tools/motion_strips.mjs $S/film/<id>/a.png <id> stand:8 ahead aside back --pair --size 200          # each row twice: `before` (the clips alone), `now`
node tools/motion_strips.mjs $S/film/<id>/b.png <id> casts --was $S/fan/was --size 200                    # `was`: by the file as it stood when you began
node tools/motion_strips.mjs $S/film/<id>/c.png <id> blow:<name>#30-90 --size 260 --per 12 --view near,side  # frames 30 to 90 of one blow, closer, from two sides
node tools/motion_strips.mjs $S/film/<id>/d.png <id> 'chest:front' 'head:left' 'armL:left:heavy' --pair --size 200
node tools/motion_strips.mjs $S/film/<id>/e.png <id> 'chest:front' blow:<name> --view player --size 200   # what the player sees at the game's own pixels
node tools/motion_strips.mjs $S/film/<id>/f.png <id> turn:own blow:<name>:round blow:<name>:round:right 'chest:left:heavy:turning' --size 220  # coming round to his left, and to his right, as in a fight
node tools/motion_strips.mjs $S/film/<id>/g.png <id> turn:own#10-60 --fit foot,toe,shin --size 220 --view side,top   # its feet, close (beginnings of bone names)
node tools/motion_strips.mjs - <id> blows parts --pair --measure                                         # numbers alone, no picture
```

- `--was $S/fan/was`: a copy of every motion file as it stood when you began lies in that folder (the flag takes the folder, whatever body you film). Never edit it.
- `--per` is how many pictures across. Wounds always have 12 frames: give them `--per 12`, or the rows break and the frames that matter (2 to 14) do not line up. Keep a sheet at most about 2500 pixels wide and 2500 high; larger ones are shrunk before you see
  them. **Open every picture you make with the Read tool and look at every frame of it.** Small differences: `--size 300 --per 8`. The player's view makes cells much wider than `--size`.
- `#from-to` after any row: only those frames. `:in=<move>/<frame>` after a wound: struck in the middle of that blow. `:ahead`, `:aside`, `:back`, `:turning`: struck as it goes. A side must be said before the weight: `maw:front:heavy`, never `maw:heavy`.
- `act:<clip>` films an act (`act:arrive`, `act:phase`, `act:howl`); a phase is the body's: `<id>@1 act:phase`. `speak`, `reactions`, `death` are rows of their own. A long act: cut it with `#0-120`, `#120-240`.
- Frame numbers stand over the pictures (60 a second). Red: the blow strikes or the cast goes off there. A dot: nothing is asked of it then. The strips do not draw the game's light, mist, halos or effects, nor how a vapour's veils part.
- `--measure`: `goes` = how far the bones move on average, % of the height; `dead` = bones that hardly move; `still` = share of the row in which nothing moves faster than a slow sway (as it stands that is always near 100 %: ignore it there; it counts the
  frames after the clip too); `snap` = the sharpest jerk (degrees a frame a frame, at which bone and frame: above 25 on anything but a dodge's first frames or a flung end look at it); `slid` = how far standing feet slid, metres (it says nothing of a mass); under
  the floor, if anything is. For a wound: how many of the game's pixels the struck place and the whole body moved, soon (first frames) and at most. For a mass or a limb that number can mislead (an arm flung out the wrong way scores higher than one drawn in): **judge the picture first**.
- One process of yours at a time, at most six rows with `--was`, and a timeout near 600 s: the machine has four cores for all of you. Do not start servers, browsers, builds or the whole test suite.
- A row's name that does not exist stops the run and says so: the blows' names are in the about sheet.

## How to go about one boss

0. **One boss at a time, finished before the next is begun.** The moment one is done, write its whole report to `$S/film/<id>/<id>.md` (who it is, the faults by row and frame, the changes and why, the numbers, what falls short, what needs code, the sheets): should you be
   cut off, what is written there is not lost. While you work, keep a line or two there on where you are. Your data file is live the whole time: leave it whole whenever you pause.
1. Read its sheet in `$S/fan/about/`, its motion file, and in `$T/docs/creature_models/<id>.md` what the tale says of how it stands, goes and strikes (`grep -n -i "still\|breath\|walk\|gait\|moves\|hands\|idle" ...`; second bodies are often in the first one's page).
   Write down for yourself in two lines: who is this, how heavy, how old, what hurts it, what does it *want*? Everything you tune serves that.
2. Film it before and now (`--pair`), in this order, which is how much of a fight each is seen: **its blows** (every one; `casts` first, then `hits`), going (`ahead aside back start:ahead stop:ahead turn:own`), **its wounds** (`parts --per 12`, then
   `round:<the part blows mostly land on>`, heavy ones, and on the run), standing (`stand:12 --per 16`: its habits show there), its step aside (`dodge`), its speech, arrival, changes of phase, reactions and death. For a boss with phases look at `@1`, `@2` too.
3. Look, and list what is wrong **by row and frame**, against the list below.
4. Mend it in the data file. Film the same rows again with `--was`. Keep a change only if it is clearly better side by side; else take it back.
5. Again from 3, **three rounds at least**, until you find nothing more a player would notice. The author's eye is sharp; be harder than they are.
6. At the end film `--was` sheets of what you changed most, so that the difference can be shown.

## What to look for

**Stiffness.** A pose held more than about ten frames in which nothing moves. All parts starting or stopping on one frame. An arm that moves while trunk, head and the other arm are a statue's. Both arms mirrored on the same frame. A blow that stops dead where it struck
instead of carrying through and being gathered back.
**Weight.** Does it go down before it goes up, back before forward? Do the hips lead and the hand come last? Does a giant take its time? Does what it carries (a book, a cane, a sword) weigh something? Is it leant on, if it is a cane?
**Feet and ground.** Look at every foot, paw, coil or sole in going, turning (`turn:own`), stopping, and in a blow that turns it (`blow:<name>:round`), from the side and from above: does it stand still while it bears, and lift clear when it goes? Sliding, a knee bent
the wrong way or snapping straight, a foot hanging in the air as it stands or sunk in the floor, legs crossing through each other. What you find there goes into `needs`, by row and frame.
**Hands and arms.** Palms and wrists as above; an arm through the body or the head; a hand stuck behind the back; fingers bent the wrong way.
**The head.** Does it keep its eyes on you? Is it turned or bowed further than a neck goes? Does it lead a turn?
**What hangs.** Cloth, hair, tails, ropes: do they come late, swing past and settle? Do they whip, fold sharply, or go through the ground?
**Too much.** Rubber, wobble, jitter, a sway that makes a dread thing comic. A habit that could be taken for the start of a blow is a fault: compare it with the first 30 frames of every blow. So is any motion that hides the start of a blow.
**Wounds.** In the first 2 to 6 frames the struck place must go the way of the blow, then what bears it (hand, elbow, shoulder, trunk), then the creature itself answers: folds, clutches, wards, draws the limb in, lifts the foot, tucks the tail, shuts the eye, hisses,
reels, rears, swells, gapes. Is this *its own* way, that its anatomy and its nature would have? **Do the head, the breast, the belly, an arm, a thigh, a shin, a tail, a wing, a feeler each answer differently, and can you tell which was struck from the picture alone?**
Do left, right, front and back differ? Is a heavy blow more than a light one? Does it come back to itself, in its own time? Readable at the game's pixels: the struck place 5 pixels or more, the body 3 or more. Dead things show no pain, but are pushed and shaken as things
are (`pain` low, `give` higher).

## Writing strokes (`MotionStroke`), for `adds`, `habits` and `hurt.own`

`turn: [x, y, z]`, degrees at the furthest, **about the body's own axes** (not the bone's), whatever the bone:
- x+: a trunk or head leans/looks down ahead; x−: leans back, looks up. y+: turns to its own left. z+: leans to its own right.
- A hanging limb: x+ swings it back, x− raises it ahead; a hanging LEFT arm goes outward with z+ (a right one with z−). A forearm held ahead: x− raises it, and y+ turns a left one outward.
- A left collar bone or wing that points out to the side: z+ raises it, z− lowers it, y+ sweeps it back, y− forward. A jaw opens with x+. A hanging tail: x− tucks it under, joint by joint.
- `side`: `'own'` these very bones, turned exactly as said (use this for `adds` that mean one arm, and for what lies near the middle, which has no side); `'pair'` said for the left and mirrored on the right (it reads as an emblem, mirrored and dead: rather two `'own'` with different
  starts); `'struck'` (what you get without a word) the wounded side, or the side a habit happens to choose; in `adds` that is always the left, and the middle; `'far'` the other, **said as that limb lies when the LEFT is struck, that is for the RIGHT limb: out and up are z minus there**.
- A stroke goes up, stays (`hold`, a share of its time) and comes back to nought; `beats: n` makes it go to and fro n times; `from`/`to` place it within the whole (0 to 1; it must lie within its clip, but in `death`, where a `to` past the clip's end lets what has fallen lie); `late`
  runs it down a chain to the tip (end such a stroke early, at about .72, or its last joints are cut off with a jolt).
- `move: [aside, up, ahead]` shifts the hips (shares of the height), the feet staying where they stand. It needs hips (not Azathoth, not Yog-Sothoth). A habit may use it: what never walks can still heave itself up.
- Stagger them: trunk first, then upper arm, forearm (`from` .05 later), hand (.1 later), head on its own time. That alone takes most stiffness away.
- Do not key fingers by body axes (they curl about axes of their own), and do not turn the leg bones: a planted foot is held, so a stroke on its leg shows nothing. Move and turn the hips and let the legs follow; much yaw of the hips on planted feet creases the skin: turn the spine instead.

Sizes that read, for a man six metres off (a metre is some 90 pixels at the nearest, 44 across the room): chest 4 to 9 degrees, head 6 to 20, forearm 10 to 40, hips 2 to 4 % of the height. Under 3 degrees on a chest nobody sees. A giant: rather fewer degrees, twice the time or
more, and all of it. A mass: `swells` .04 to .1, `waves` (with `axes: [0.7, 1]`, or it only goes to and fro, which the player in front cannot see), `dent`. Toward the player a lean hardly shows: what is seen from in front is sinking, twisting, tilting, shrugging, arms that swing, the head laid aside.
Times: a beat of a man's gesture .3 to .6 s (18 to 36 frames), a giant's 1 to 2 s.

## What the first eight of you learnt

- **Which bone is `rig.hips` decides nearly everything**: it is the thing a blow really drives. Where a foot hangs under it, every lean tips the foot: name the bone above. Where the man is only a part (a window, a wagon), name the frame.
- **`hurt.clip`**: how much of the body's one hurt clip lies under every wound. If that clip moves something large, all wounds look alike: lower it to .2 to .3 before writing answers of your own.
- **Parts answer alike as long as the shared knock and lean outweigh the own answers**: keep the knock light (tilt 3 to 4), and make the own ones opposites (rises, stoops, is flung up, shrinks).
- **`hold` .45 to .55 looks like weight, .1 to .2 like a twitch.** That one number did most for how hard a blow seems. `over` (of an answer or a habit) is stretched by the root of the size: 1.9 s on a six-metre body lasts 3.5 s and comes too late: keep it short there, or set `hurt.slow`
  below 1. A stroke with `to` about .36 gives a quick flinch before the long answer. `beats` with an `over` longer than about 1.1 s come back as a second, late upswing that looks like a new blow.
- **A stroke of your own on the struck side can cancel the throw of the blow**: begin it after about .14 of its time. `adds` laid against the clip's own movement cancel it: go with it.
- **`own.at` is tested against the part's name AND its region, and every entry that matches is laid**: `/^arm$/` or `/^head$/` catch forearm, hand, jaw, eyes too. Use names with their side (`/^arm[LR]$/`, `/^shin[LR]$/`) or `not`. One entry by region makes thigh, shin and foot look the same.
  A beast's forelegs have the region `leg`: match them by name.
- **Without `along` or `toward` an `own` answer cannot tell front from back**: a yaw is then right from one side only. Tune each on `front:heavy` and `left:heavy` together, and look from behind.
- **A blow in the leg is said with the hips** (`move` and `turn`), the trunk, the far arm: the feet are held.
- **On four legs film every wound on the run too** (`:ahead`, heavy): drop and forward pitch add up with the gallop.
- **Strokes on a chain add up**: 10 degrees on four bones is 40 at the tip; a curtain wants 1.6 to 3 a joint.
- **When the chest is swayed in an `add`, take the same turn back on the upper arms**, or the hands leave what they hold. A shaking head with a hand held to it makes the arm chase it: start the shake late (from .36), 13 degrees, two beats.
- **Count a bone's skin before giving it anything** (`node tools/motion_strips.mjs` draws only what has skin): a bone may carry none, or only a hidden disc. And a head, feelers or gloves turned far may drag skin that hangs elsewhere: look for sheets.
- **The feet are not held in death**: a stroke that turns or sways the hips there slides them. Turn the trunk; straight down is safe.
- **Look at `stand` early** and compare `was` with now: one of you finished without noticing that his stand had not changed at all. A long habit (over 6 s, hold .8) makes a standing posture of its own that the clip does not have.
- **To find which part of your file causes a jolt**, film with `--was` a copy in which that one part is changed: quicker than reasoning.
- Some blows belong to one phase only; filmed at another they show a wrong picture that is no fault.
- `later` cannot change `habits` (they have `from`/`until`) or `adds` (name the clip `phase@1`).

## What the second eight learnt

- **Wounds in the midst of a blow are most of the wounds a player sees** (half and more of a fight is blows). They now show at some .7 while the strike is still far off and .35 just before it, the throw at .8. Film some of each boss, early in the wind-up and in the recovery: `chest:front:in=<move>/<frame>`
  (the frame must be given), with `--measure`.
- **Judge wounds from `--view player` as well as from near**: a turn in depth hardly shows there, arms and wings that read well from the side can hide the face, two raised arms read as surrender, and a limb drawn up before the body reads as a blow about to fall: draw it back and low.
- **`hold` also makes the rise faster**: the rise takes (1 - hold) x .42 of the stroke. A wound wants .5 to .65, or a big body begins to answer only at about frame 14; or give the first stroke an early `to`. Times in `hurt.own`, `habits`, `breath`, `waves`, `swells` are multiplied by the root of the size
  (1.8 at six metres, 3.3 at twenty) and by `hurt.slow`: large bosses want an `over` of .6 to .95. Frames in `adds` are the clip's own and are not stretched.
- **The gaze levels a head** that a blow, a roar or a wound throws back or bows (some 40 %): counter it with a stroke on neck and head in that blow's `adds`. For a long snout `gaze.down` must be far less than the true angle. A nod hides a face under a hat brim: tilt it or lift it.
- **Try each bone first with one absurd stroke** (one axis, 30 degrees, one act): which way does it turn, how much skin does it carry, does the face hang from it? A stroke turns every joint of a chain and adds up; what is lowered, lower from the root links, curl the ends the other way.
- **`toward` and `along` turn all the bones the same way.** What must go out from the body all round (hem, folds, train) needs one stroke a column with its own angle: outward at azimuth a is `turn: [-deg cos a, 0, deg sin a]`, side `'own'`.
- **Poses in `casts` lend only what the clip lacks**: over a clip that already leans they hardly show; put the body's own movement into `adds` then. Poses with `up` or `aside` slide a stance with straight legs.
- **Keep hip strokes small on legs**: hips lowered push knees through a coat and trains through the floor, and a standing foot carried off by more than about 9 % of its leg or 15 degrees takes a step of its own. Speak with trunk, head and free limbs.
- **In `speak` use `beats` only**: its strokes are as loud as the voice is, and a held one twitches from word to word. In a `round` stroke with `beats` a `from` needs `to` = from + 1, or it jumps where the loop closes. A beat shorter than some 5 frames is a jitter.
- **`bends` with a small `most` cures a chain that whips or stands up** (hair, skirts, crests, necks) while the clip alone is calm; `soft` on a chain adds up joint by joint. After calming either look at the walk again: a limb may have lived by it alone.
- **A stroke of the hips or the chest just as a foot has been set slides it**: use the head and what hangs from it there. `turn:-90` turns the other way (`:right` is for blows alone).
- A part with many limbs is struck at one place unless told otherwise: `stalks/0.3:left`, `stalks/0.7:back` strike others. A phase is filmed as `<id>@1 <row>`, a second body after `--`. `speak` gives no rows for one who never speaks.
- `later` can swap the whole `hurt` for a phase. The same axis does different things to a trunk that lies coiled and one that stands reared: tune each phase's wounds on their own.

## What you may not do

- Edit anything but `$T/src/data/motion/bosses/<your ids>.ts`. No code, no kinds, no poses for all, no tools, tests, docs. If something can only be mended there, say so in `needs` (which file or what behaviour, what you saw at which row and frame, what you would do).
- Use git to change anything (no commit, stash, checkout, reset). `git show`/`git diff` to read is fine.
- Stop other people's processes, or write anywhere but your bosses' files and your folder `$S/film/<id>/`.
- Leave a file that does not typecheck. Comments in the files are plain English in the style that is there: what the creature does and why, short; no packing of several statements onto one line.
- Break the tale: stillness on purpose (`still`, no breath, no habits, as the about sheet says) stays, though such a one is still pushed and shaken by a blow.

## At the end

For each of your bosses, in `$T`: `npx vitest run --maxWorkers=1 tests/bossMotion.test.ts tests/bossWounds.test.ts tests/bossSmooth.test.ts tests/bossFeet.test.ts tests/bossGround.test.ts tests/bossHands.test.ts tests/bossSole.test.ts tests/bossMade.test.ts tests/bossAir.test.ts -t <id>` must
pass (it names bones that do not exist, keeps the hit windows true, finds what leaps, a foot that slides, a hand that lies wrong, and what goes under the floor). It takes some minutes: give it a timeout of 600 s. A file that has nothing on your boss says "skipped": that is right.
Then report, in the form asked for (and as written in your `<id>.md`): what was wrong (by row and frame), what you changed and why it fits this creature, the numbers before, was and now, what still falls short, what needs code, and the paths of two to five sheets (with `--pair`
or `--was`) that show the difference best. Say plainly where the old was better and you left it. Be exact and honest: the report is read by the one who puts it all together, who will open your sheets.
