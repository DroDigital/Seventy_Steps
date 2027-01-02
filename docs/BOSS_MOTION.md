# How the great adversaries move

The author, 2026-12-27: "Review and significantly improve all boss animations to make them more realistic and natural." And, the same work: "also
make every boss react physically and anatomically in their own fitting correct best way and on different body parts differently." And, 2026-12-28:
"also while you're at it, make sure the bosses feet/grounding never slides even when it turns on the spot."

Every boss is meant: fifty, of fifty-six bodies (some have a second body for a later form), from a rat of 16 cm to a god of 40 m. This says what was
found, what was built and why that way, how each of them now goes, stands and takes a wound, how to write one more, and what holds it.
What a body *is* (its bones, its clips, its tale) stays in its sheet, `docs/creature_models/<id>.md`.

## What was wrong

Each clip was looked at in a row of frames and measured (how many of its bones move, how long it holds still, how its feet stand). The poses are good:
the blows most of all, which the last rounds keyed one by one. What was missing lay between the clips and round them, and was much the same for all.

- **The feet slid.** The game turns a boss to face the investigator and then moves it any way it likes: in, back at a walk, round at the full angle of its
  side. All of that was drawn by one walk, made for going ahead. Going round, a standing foot slid most of the way the body went (Cthulhu's 1.4 times as
  far). In the blows it slid too: Mother Hydra's feet 3.2 m in a blow, Cthulhu's 5.1, the Colossus' 2.1.
- **A step aside was no step.** Ten of them had no clip for it: they spun a run where they stood and froze in mid-stride while they were carried 3.2 m.
- **They stood like pictures of themselves.** Standing, 40 to 94% of a man's bones did not move at all, and the longest hold was eight seconds.
- **All of the body moved on the same frame.** In 85 of 100 joints the hand set out with the forearm and the forearm with the arm. The trunk was a post over
  walking legs: a chest that should turn 15 to 40 degrees through a run turned 3.
- **The clips are kept as few keys, with straight lines between them**, so a breath was a zigzag with a corner every quarter of a second.
- **No weight.** The simulation has a boss at full pace from one frame to the next and stops it as short. So was the picture.
- **They looked past you**, over your head or through you, the tall ones most.
- **Every wound was the same.** One flinch for the side it was struck from, whatever was struck: a cut in the shin, the hand or the face threw back the same head.
- **Whatever struck at nothing moved nothing.** Of the 465 blows the fifty have, 264 are casts: a bolt, a call, a cry, a stare. In 187 of these no clip had so much as a mark for the body to go by, and an arm went up on a statue.
- **Joints were put over in one frame.** The maker of the clips kept every part off the others key by key, so an elbow or a feeler goes over by up to 80 degrees between one frame and the next and lies still again: 11,135 times in
  the shipped clips, 2,965 of these far from any blow.
- **They pattered round on the spot.** The simulation brings a boss about by up to 290 degrees a second, and the clip for turning was simply run as fast as that asks: up to nine rounds of it a second, on feet that slid.
- **What swelled was not drawn swelling** on eight of them (the Colour, the Unnamable, the Haunter, Bokrug, the gills of the Beach's horror …): the picture took a bone's swell only from the bodies whose clips have one.
- Some faults of single clips: the Other Gods' trunks jolted by 30 degrees once a round, Wilbur Whateley's feelers shook by 20 to 47 degrees a frame, the
  hanging ends of tall bodies (Dagon's tail, Bokrug's beards, the ropes of Shub-Niggurath) flicked through their own joints.

## The way it is done, and why

**A life laid over the clips as they play** (`src/render/models/life`), told by data of each boss's own (`src/data/motion`). The clips are left as they are.

- The faults are the player's and not the clips': no clip can know that the game is about to stop its body dead, carry it sideways, or that a blade has just
  gone into its left forearm. Fifty bosses' clips keyed again would have slid in the same places.
- The `.s7m` files are the author's approved work, baked by a long pipeline with their struck shapes, their sounds and their self-hit marks; another session
  was putting Tripo's own pictures into every one of them the same week.
- What is laid on is small enough to be read, tuned and switched off: **`?life=off`** is the game as it was, which is also how every picture of "before" is taken.

What it must not do is touch the fight. It is picture only, as a flinch and a swinging chain always were (`src/systems/hurtParts.ts` says so). So nothing in the simulation
reads it, and in the frames a blow strikes at it gives way: what is seen to strike is what strikes (`life/strike.ts`).

## What it does, in the order it does it

1. **The clip itself, as curves** (`curve.ts`, `blend.ts`, `mend.ts`). A smooth line through the same keys, never past them. The forearm comes a frame or two
   after the arm, the hand after it, the head after the chest. One clip goes over into the next with the speed of both: an arm that swung goes on a little and
   comes back. **The jolts are drawn out** (`steady.ts`): how fast a joint turns may change by only so much from frame to frame (12 degrees a frame in an act, 3 in a loop), and where it changes by more, that turn is spread over the few
   frames about it. Not near a frame that must be as it was made (what strikes, what is thrown, a hand that lands), not in the legs of a gait, and not where a bone is put elsewhere on purpose at that very frame.
   What comes down holds only its own limb to its frame, what bears that and what hangs from it: a foot set down in the middle of a long call once kept every feeler in the face as jagged as it was made. And **a limb of many joints is taken as one** (`chainsOf`): ten that each go
   over by a little less than the most add up to an end that is flicked, so the whole of it is drawn out as long as its end asks for; the arms a mass goes on are its
   legs, and in a gait are left as legs are.
2. **Which way it goes** (`pace.ts`, `gait.ts`, `course.ts`, `feet.ts`, `legs.ts`, `limb.ts`, `roll.ts`). Each foot's line over the ground is turned to the way the body truly goes, and
   the foot stays where it comes down until its next step, whichever way that is ([The feet](#the-feet), below). Backward is walked backward.
   A leg of six joints or more is no thigh and shin: it has no knee, and every joint of it takes its share of what it is bent or drawn out by (Yeb's, Mother Hydra's, Rhan-Tegoth's).
   **Turning on the spot** (`wheel.ts`) is stepped too, at a pace that fits the size: what the simulation asks is made up half by quicker steps and half by longer ones, never more than 2.2 times as quick as the clip was made. A beast whose strides round would set one forepaw
   on the other goes round in shorter and quicker ones (`roomOf`, `WHEEL.hurries`): the Colossus took 94 degrees in a stride, and has room for 64.
3. **Weight** (`heft.ts`). The hips are left behind as it starts and ride on past as it stops; it leans into what it gathers. When it turns its look leads, the chest
   follows and the hips come last. The swing of a walk does not stop with it, but swings out.
4. **The step aside** (`slip.ts`): it sinks, the foot behind drives it off, both feet leave the ground while the body flies, the one in front takes the landing and the body goes on over it
   into bent knees. Its feet are told of to the prints, the dust and the sounds. The rat goes in one leap and holds the landing; a mass pours itself over; what hangs in the air lies over into its way and is gone (`dart.ts`).
5. **The walk carried through the trunk** (`carriage.ts`): pelvis with the leading leg, chest against it, the hip dropped on the side whose foot is in the air, the arms
   against the legs. Only what the clip lacks is added. The numbers are a living walk's (pelvis 4 to 8 degrees, chest 5 to 7 against it, arms 20 to 25; a run two to three times that).
6. **It stands alive** (`still.ts`, `wave.ts`, `swell.ts`, `surge.ts`, `habit.ts`): breath, deeper when it is winded; the weight taken from one foot to the other; slow waves down tentacles and tails;
   a mass that is never of one shape and rolls the way it goes. The same goes on under a pose held in a blow. Of the small things it does of its own accord no two ever have hold of one limb at a time (they
   added up on it), and none begins while it speaks.
7. **It looks at you** (`gaze.ts`): eyes first, then the neck, then a little of the chest, up and down as far as such a neck goes, and now and then a hair aside.
   In a blow or an act it is drawn to you as well, and so a head thrown back to howl, or to look up at what it calls down, was brought half of the way down again: those who do that say so (`gaze.throws`).
8. **The body behind a blow** (`drive.ts`): each clip is measured for how much its hips and trunk go into it, and is lent what it lacks before the strike and after it.
   **And behind a cast** (`cast.ts`, `data/motion/casts.ts`, `castPoses.ts`): nine kinds of them, by what the simulation says the blow does (a throw, a ray held, a call, a cry, a stare, something drawn in, a stamp, a passing away, a storm), each a
   course of the whole body: gathered, let go of, spent. It is lent only while the clip's own body does little, and a boss may have its own for any kind or any one blow (`casts`).
   What a single clip still leaves frozen (a long arrival, a speech, an arm held up for forty frames) is given strokes of its own laid over it (`adds`), and so may a loop be (`round: true`, `loops.ts`): a Mi-Go is hauled up by each beat of its wings.
   What is laid over a loop comes on from rest, also where an act ends and the loop is there at once. What is said of a blow in `casts.blows` is said of it in every phase, though the later phase's clip be called `name@1`.
9. **The wound** (`hurt.ts` and what follows below).
10. **What follows on** (`soft.ts`): heads, hands, fingers, tails' ends are weights on springs; they are left behind, swing past and settle.
11. **What lies in a hand** (`held.ts`, `holds` in the data): Wilbur's book hangs from his breast, the High Priest's flute from the floor and Hastur's Sign from the mantle, and each clip was made so that the hand is there. Since the arm goes
    its own way now, the thing goes with the hand wherever the clip has it in one, and a blow on it is a blow on the hand that holds it.
    **And what has come off lies where it fell** (`fallen.ts`, `falls` in the data; 2027-01-01): Zkauba's mittens, face and hat, the whisperer's waxen hands, the High Priest's mask and flute hang in the model from the limb that bore them. Whatever the
    life did with that limb it did with them as well, at the end of a long lever, and the mitten on the floor went up and down through it as he breathed (13.9 % of his height under it; the whisperer's hands 10.3 %). As far as a clip has such a thing off its
    joint it goes as the clip has it, and no deeper than it is thick.
    **And what is stiff in a hand does not go through the floor** (`wielded.ts`, `wields` in the data): a wound that bowed the High Priest over his paw drove the flute in it a tenth of his height into the ground, and Keziah Mason fell with her knife in
    the boards to the haft. The thing turns in its grip, by the least there is, until what was lowest of it lies on the floor, and goes on turning the way it went.
    **A staff somebody leans on stands** (`leant.ts`). It is a leg of his while he lives (`staffsOf`) and is kept where it stands as his feet are. As he dies, or is struck, its foot stays where it came down and it goes up through his hands: the Terrible Old Man's cane had gone through the boards by a
    twelfth of his height as he bowed on it, and slid over them after his hands.
12. **What hangs is cloth, and falls** (`modelDrape.ts`, `drapeLegs.ts`; the sixteen robed and coated ones, and the four ordinary creatures that wear the same). Each fold keeps to its own side of the legs, is pushed ahead by a knee that comes up under it and
    gathers over it, is laid back by the way the body goes through the air, and hangs again as it hung a second and a half after a stop. Before, a leg stepped through a skirt and the skirt stayed on the wrong side of it: for the Black Man in 38 % of the
    frames as he goes aside and in 88 % as he backs away, for Medusa, Curwen and Hypnos in nearly all. In none of these now.
    Zkauba's maker had hung his coat as a robe is hung and not said that it is cloth: a knee that a wound drew up stood out through the front of it. `coat` in his data says so (`skinCoat.ts`). And cloth that falls in a heap lies on the floor: a clip may lay it
    under that only as its wearer goes down into the ground himself.
13. **What reaches the ground lies on it** (`lying.ts`, `lies` in the data): the rat's tail, the Hound's, Dagon's, Bokrug's, Shub-Niggurath's ropes, Yeb's lashes, Wilbur's feelers. A link that would go under the ground is laid along it, bent no more than such a link bends
    (48 degrees at a joint) and not wrung round, and is drawn after by what goes before it. Before, the rat's tail was under the floor in half of all pictures and Dagon's in a tenth.
    Cthulhu's feelers were as far under it as he walked, two metres and up to five: they come down on it now, and trail. What curls of itself keeps its curl, a link that is swept round is never left folded back upon the one that draws it, and one that lies the other way than its
    clip had it is not spun about its own length for that. One whose whole limb is under the ground with its body is laid on nothing: it hangs there as the clip has it, and is drawn out as it comes up (Cthulhu's feelers stood up like weeds on his face under the sea).
    **A rope has no strength of its own** (`life/limp.ts`, `limp` in the data): the hawser in the teeth of the Horror at Martin's Beach went with its head as a stick would, six metres of it on end. Each length of it hangs till its end is on the sand, but in the blows in which it is thrown.
    **What goes on legs does not go into the ground** (`life/onLegs.ts`). The feet are kept over it, and what lies on it; but a trunk pressed down for a leap, or thrown on its side by a blow, went where that took it: Brown Jenkin's breast, elbows and face by up to a quarter of his height. The whole body is
    borne up by what its trunk, neck and head would be under it, no less deep than its own clip has them, and lies and rolls on that; an elbow or a knee that would go under is turned up and out. What its clip has down in the ground altogether is not borne up there.
    **And what is held up is held up** (`life/upheld.ts`, `upheld` in the data): Ghatanothoa's trunk is a muscle and no rope. His clips carry it coiled before his face, a man's height over his own arms, and as the hill of him was bowed over a blow it went down with that, mouth first, three metres into the floor.
    It is borne up now by as much as its skin would come too low: the links that stand out from him do the most of it, those that hang swing out into a wider bow, and what lies beyond the lowest of it is as it was. Where a clip lays it on the floor, as he dies, there it lies.
    **And what is in the ground is held by it** (`life/buried.ts`). The Colossus comes up out of the sand paws first, Cthulhu out of the sea; the Outsider climbs from his grave: and all that while each looked round after whoever it was to fight, with what was still under.
    As long as the joint of a part of its back is in the ground nothing is laid on that but its clip, no look, lean, breath or following swing; it comes back as the part comes out, and the first thing the head does when it is up is to look for him. What is out turns on what is not.
    So it is with feet. Cthulhu at the last wades, sunk to the breast, and his feet were set down on the face of the water as all feet are set on the ground: his toes came up under his chin as he went, and he was hoisted out on them as he turned. A foot that its loop or its blow has far under the
    ground goes as the clip has it there, and nothing is heard of it. His hands draw the water to him: a hand that is on the ground only to be swept along it, all the while it is down (`LEANS.sweeps`), is not held where it turns about as one is that bears him.
    **And where a body goes down into the ground it stays** (`life/plunge.ts`, `plunges` in the data). The Horror at Martin's Beach stands on its forelegs and on the length of it, that goes down through the sand behind; with every breath and step that place was swept to and fro like a stick through water. It is
    held as a foot is: the back above it bends to reach it, and when that can give no more the hind end is heaved round after the body, and is still again.
    **What dies lies where it came down** (`life/deathFall.ts`, for all of them). A death was made about the middle of the body: the hips stayed, and the rest went round them, so that one who fell on his face had his feet drawn out backward from under him, and the hands that caught him slid on the floor. In every
    picture it is looked at what of the skin touches the ground, and all of the body is moved by what most of that would have slid, at the pace it would have; a hand or a foot that has come down is kept there by its own arm or leg as far as that reaches, and an arm gives a little as the weight comes
    on it. What goes down into the ground goes there.
14. **Skin hangs on the bones it belongs to** (`skinStray.ts`, `skin` in the data): a model's maker had hung some of it by nearness alone, so that Dagon's tail was dragged about by his thighs and Nug's flank by its forelegs. It is let go as the model is loaded,
    not in the files; and between Nug's raised foreleg and its flank the hide gives in one broad fold.
15. **What is set in its place stays in it** (`place` in the data; `place.ts`, `grips.ts`; `systems/placed.ts`, `systems/wardrobe.ts`). Five of them cannot walk, and the game yet turned them where they stood as if on a turntable, with the floor they are part of, and let the
    investigator push them metres through their own rooms. Now nothing pushes a body that cannot walk; and the way it was set down, what of it is up out of the ground and how it stands on its corners are kept by the simulation (`Body.placed`), so that the picture and
    the blade that looks for it go by the same. What each does about being turned is its own: the nitre on a cellar's floor lies as it lay and only the vapour over it comes round, and the elbow stays where it broke the earth (`lies`, `heaves`); a Shape's stone does not turn under
    it, and its cloth trails after (`trails`); a window is walked round on its lower corners as a wardrobe is, heard at each, and is true again by the time a blow of its strikes (`walks`); a chair rocks on its feet the way it was struck (`stands`); what lies down a well
    hauls itself round by its hands, one always bearing (`grips`), elbows up over the brick; as it dies they give way and sink out to the sides. The numbers are in `data/motion/placeTuning.ts`.
16. **The foot of a mass stays where it is set down** (`skinSole.ts`, `creep.ts`, `sole` in the data; its own section below): the seven that have no feet, or haul themselves along, slid over the floor like a skirt on wheels.
17. **What drags is held by the ground** (`dragged.ts`, `trails` in the data, and all that `lies`): Hastur's train of rags, the tails, ropes and lashes of the others, what the Colour lets run out of it. The far end of each link stays where it is in the world while its body
    turns and goes, until it is pulled further than it gives; then it comes after. What a blow beats with, or what is lifted, is let go. The hem that lies on the floor all round the many-handed Nyarlathotep is cloth, and drags there as cloth does (`cloth: true`, `modelDrape.ts`).
18. **A serpent goes his own line** (`life/serpent*.ts`, `serpent` in the data): Yig's body goes along the way he has gone, in waves, and not across it (across it he slid at half his height a second as he went, and slides at an eighth). As he turns on the spot his coil runs
    round along its own curve; as he sets off he is drawn out of it along it; as he stops he is laid in it again by a bend that goes round. His trunk is where it was. Where a blow of his strikes with the tail, that is where the clip has it to 0.16 of his height; in the
    blows in which he throws himself at one, his body is drawn out behind him, where the clip kept it coiled under him.
19. **What flies is off the ground, and what it stands on between whiles stays** (`air.ts`, `borne.ts`, `toes.ts`, `clear.ts`; `borne`, `toes`, `hover.lift` in the data). The flying polyps have "the power of aërial motion, despite the absence of wings", and were pushed over the
    floor on their own discs. Going or coming round quickly, one is borne up on its wind now, its "five circular toe marks" hanging and trailing; stopped, it is let down, reaches for the ground toe by toe, and takes its weight on them; the great one never comes down at all.
    Yog-Sothoth's globes, the Colour and all that hangs are kept off the floor by the lowest of their own skin (`clear.ts`), however they lean or are struck; but where a clip takes one down into the ground, as the Colour goes into its well, it goes there. What the Colour lets out
    over the ground runs down to it from wherever it hangs (`pours.ts`). The Great Ones of the second half, "falling into the sky", are clear of the ground and step on nothing (`floats`).
20. **What it sets down stands, and to be gone is no step** (`setDown.ts`, `sets` in the data; `modelViews.ts`). Zkauba's coffin-shaped clock is a bone of his body, and swung round on the floor with him as he came out of it after you. It stands in the world where it came down; he comes round
    in its door, throws back the leaf where that is in his way, and keeps his arms and his back clear of the case. And seventeen blows put a horror down somewhere else at once: where that was within four metres the picture took it for one stride of that length, and drew its feet, its hem and its
    tail across the floor after it. The game tells the picture of it now: its feet stand under it there, and its cloth hangs.

Everything is timed by the root of the height, as a pendulum is: a giant's breath, step and stop are slow because his limbs are long.

**Some are still, and stay so.** The tales say it of them: the Black Man stands "still as no living man is", Dr. Muñoz does not breathe, nor does the Hound, nor what sits in the Whisperer's chair,
nor Nyarlathotep, whose "stillness is quite complete". 'Umr at-Tawil and the Ancient Ones stop at the last. Their data say `still`, and why.

## The feet

Whatever touches the ground stays where it came down until it is lifted: a foot, a hoof, a paw, a cane, a knuckle leant on. It is judged by the skin (`tread.ts`): the points of each sole that come lowest however it is tipped are read off the model, and none of them may go over the ground
while it lies there, nor under it.

- **Nothing pulls at a standing foot.** Some models hung half of a sole on the shin or the thigh, so that it crept with the leg that went over it (the rat 47 %, the Colossus' hind feet 46). What lies under an ankle hangs on that foot as the model is loaded (`skinFoot.ts`; `skin: apart` for
  Medusa's boots, each of which hung on both feet); the Black Man's train, which lay on his heels, on his toes (`skinTrain.ts`).
- **It rolls over its edge, not over its middle** (`roll.ts`): the heel comes up over the ball whichever way the body goes; a cane has no heel. In the air the toes are picked up at the ankle (20 degrees) before the whole leg is lifted, and it is carried so high that the lowest of it clears the floor.
- **It leaves from where it stood**, and one that is taken up out of its turn has its knee drawn in and not snapped. At the end of a leg's reach it takes a step of its own. Such a step cut short (a blow begins, a
  wound comes) is not dropped: the foot comes down from where it was in a tenth of a second (`FEET.cut`), or the Other Gods' thigh turned over by 68 degrees in one picture.
- **What a blow leaves in the air is set down where its pose brings it home**, and not where it comes near the floor on the way there (`rakes` in `feet.ts`): the Terrible Old Man's cane stuck fast before his belly after each cutlass.
- **In an act that says it moves the whole body** (`whole`: an arrival, a change) the feet stay where the clip has them, though the strokes laid over it move the hips.
- **A body is held up by its legs** (`legs.ts`). It comes up out of the ground if a sole would go into it. It is not hoisted for a foot on its way through the air: that foot is carried lower under its own hip, as far as there is room beneath its sole, and only what is
  left over by a leg that can fold no further raises the body. (Before that Rhan-Tegoth and Tsathoggua hopped at every step as they stopped or came round, by 8 % of their height.) A foot that its clip leaves hanging a little over the ground, though it bears weight, is let down onto it (`FEET.sits`); one that a
  leap or a whole act of the body left is set down where it is drawn. What a blow drags over the ground is picked up the higher the bigger the body is.
- **A turn on the spot is stepped**, and so is a blow in which it turns after you.
- **A giant's hands are feet while they lie on the ground** (`hands.ts`, `hands` in the data): Cthulhu goes with his knuckles on the floor, Father Dagon drops onto his palms, the Other Gods dance on theirs, and Rhan-Tegoth leans on the middle two of his six paws. Such a hand stays as it came down, fingers and all, while the arm goes over it at the wrist; it takes
  up its own step if the walk is too late for it, and goes to no wound while it bears. None of Cthulhu's goes to a wound at all: filmed, he looked like a man with a stitch in his side.
- **The rat goes in bounds** (`bound.ts`). The simulation carries him at 5.5 m a second, over half his height a picture, which no gait of his could walk. So he does what a rat does: both hind feet drive, he flies, comes down on one hand and then the other, and gathers. Each paw is down for exactly as long as it
  can stay in one place. A hard blow throws him on a true arc, and he is on his feet when he is down.
- **A belly has ground of its own** (`belly.ts`, `belly` in the data): Bokrug waits on his, as a crocodile does, and Rhan-Tegoth's globe hangs between his limbs. On feet that stood it was dragged over the floor between them. As soon as it would go over the ground it is heaved clear of it, and let down
  again once it lies still. It is never pressed lower than its clip has it, and where a clip throws the belly itself on the ground (its own `land` marks) it comes down there. Bokrug's belly slid 19 % of his height a second as he went and slides 5 now, 15 and 1 as he turns.
  What was heaved clear is not let down again by a foot that stands far out: the legs bring the hips down no further than it has room (`Belly.room`).
- **So have the arms Ghatanothoa has strewn about him** (`strewn.ts`, `strewnArm.ts`, `strewnClock.ts`, `strewn`): sixteen in a ring, that went over the floor with him like the spokes of a wheel. What of one lies on the ground has hold of it and stays; between that and the body it is drawn out, or thrown up in
  an arch; pulled further it is peeled off from the body outward, swung over, its end last, and laid down again ahead. What his clips do with them off the ground, the ring reared up and flung down, is as it was made. As he turns they slid 34 % of his height a second, and now less than 1.
  The one joint that hangs to the ground of an arm that waves may not lie there alone: it is carried a little over it (`STREWN.alone`), or it was drawn along it.
- **The small hands under the hem of the many-handed Nyarlathotep go of themselves** (`scuttle.ts`, `scuttles` in the data). A dozen lie round it on no arm at all, and went over the floor with him like coasters (57 % of his height a second as he went ahead, 70 aside). Each lies now where it was laid, and is taken up, knuckles first, and laid
  ahead by as much as it was left behind: no two side by side at once, as a crab goes. As he stands one and then another goes a little way, and a finger is lifted and tapped.
- **What a paw holds is no part of it** (`things`): the High Priest's flute and lamp had been taken for his sole.

Not held, and meant so: what glides by the tale's own words (Hastur "goes over the ground", the High Priest "glides and pads" under his silk), what hangs in the air, a mouth or claw that rakes the ground in a blow, and what is under the ground or the sea already.

## The foot of a mass

The Shoggoths, the Unnamable, the Daemon Pipers and Azathoth have no feet, the High Priest hauls his hinder end after two paws and Tsathoggua sits. What of them lay on the ground went with the body, and turned with it like a plate. Now it does as
an amoeba's does: what has taken hold stays, the body pours on over it, and what is left behind lets go and is brought on.

- **The skin is parted into lobes as the model is loaded** (`skinSole.ts`; the files are as they were). Four to ten of them round the rim, parted where the rim folds in, so that no border runs through a bulge. Each is a bone added behind the
  model's own. On the floor the skin is wholly theirs, and higher up less and less, till at `high` of the height it is as its maker hung it. An eye or a mouth low in that skin goes with the lobes about it.
- **Each lobe stands in the world as a foot does** (`creep.ts`). It is let go when the body has gone on or turned over it far enough, drawn in and up (5 % of the height), brought on low, and put down where it will be wanted in the middle of its next stand. In front they are put out far
  ahead, behind they trail, at the sides and in a turn they go along the rim. While the body is over one it swells: it has the weight.
- **All of it comes of need, and none of it of a clock.** The more one behind waits for them, the sooner those before it come down (`CREEP.hurries`, twice as soon at most). Whoever is furthest behind goes next, never two that lie side by side, never more than two in five at once, and none before it has stood a while. A quicker body reaches further first, and only then steps quicker. So going, stopping, turning
  at any speed, being shoved by a wound or carried by a blow are all the one thing.
- **Aside from a blow** (three metres in fourteen pictures) it pours itself: the foremost lobes are put out at once to where they are to stay, the hindmost stay till the bulk has gone by and are drawn in after it. None skims the floor. None of them is drawn further from under the body than half the foot's radius (`POURS.draws`, 2027-01-01): at three metres silk was a plank, and so was the Pipers' heap.
- **What a clip lifts on purpose**, a side of it rearing up, goes with the clip and stands again where that sets it down. What a clip has shrunk away, a body that is not there yet, has no foot to be seen either.
- **A blow that throws all of it, or whirls it round, faster than a foot could be set down** (`SWEPT`: the Unnamable's rush and maw, the Shoggoth's train, the Pipers' whirl) tears it loose: it is flung clear of the floor in its clip's own shape, and takes hold again where it comes to rest. Held to
  the ground it was drawn out into a needle three bodies long, or wrung like a cloth.
- **The High Priest** (`pulled`): each paw that has come down and takes hold heaves the silk and the haunch in it after it, all together; between two pulls they lie. The hinder end of his trunk stays behind with them and is drawn up again (`bears`).
- **Tsathoggua** (`pulled`, `round`): he shifts his seat ham by ham as his feet step.
- **The Unnamable** holds hands, a hoof and horns out of itself, which its maker hung on the middle of the bulk: thrown back, it swept them through the floor. They are borne up off it now (`offFloor.ts`, `clears`).

Weighed and not taken: a wave run round the hem by a clock (it stands only at the one speed it is made for, and in a turn at none); a hem of cloth laid on the ground by springs (it is dragged, and it does not take hold); feet for them in the clips (the files would all have to be made anew, and a clip does not know how the
simulation turns the body).

Slid before and now, as they go, of the height a second (a man's planted foot: a few in a hundred): Shoggoth 104 % and 0.3 %, the great one 58 and 0.5, the Unnamable 140 and 0.3, the Pipers 47 and 0.1 (324 and 0.2 in the step aside), Azathoth turning 34 and 0.6, the High Priest 83 and 2, Tsathoggua 8 and 1.

## A wound

What the blow did is told by the game (`modelBlows.ts`): the part, the place, the way it drove, how heavy, blade or club or shot. Then, in this order:

1. **The struck part is driven off at once** (`throw.ts`, `jolt.ts`). Every joint between the place and the hips is turned by the lever it has there against the weight that hangs from it
   (`mass.ts`, read off the body's own volumes): a hand is flung, a head whipped aside, a trunk gives a little. The nearest joint first, the next one after it.
   - **Seven tenths of it is there two pictures after the blow, nine tenths after three** (`JOLT.over`; the trunk of a giant takes its own weight's time, the limb or the plate the blade found does not). It hangs there while the blow
     hangs in it (`JOLT.stays`), which is the pause the fight itself makes, and is let go from rest, each joint coming back at its own pace; the body's own answer (4) grows out of it in that time. Until 2027-01-02 each joint was given speed and left
     to its spring, and a spring is furthest off a quarter of its turn later: six pictures for a man, half a second for a giant. The pause held it where it had not yet moved, and seven judges of seven saw "a remembered pain and not an impact".
   - **The very place goes so far that it is seen** (`JOLT.seen`, of its height; less the bigger it is, but never less than the picture shows): the joints near it turn further for that while they have a lever there and no further than `JOLT.bends`; what they leave over the flesh
     itself gives (`shove.ts`), never wood. A blow in the middle of a breast has no lever and does not wring it round.
   - **A leg gives**: its knee bends at once, the hips drop after it (`JOLT.sags`, twice the time), and its flesh is shoved last of all, where its foot already stands. **A foot, a paw, a stick that is leaned on is knocked from under it**, off the ground in the next
     picture, along the way the blow drove, and set down with care (`LAMED.starts`, `LAMED.knocked`). Through the tails of a coat the blade finds the leg that is in them (`JOLT.through`).
   - What lies on the ground (a tail, a rope, a train) is knocked aside along it.
2. **All of it is driven** over its feet (`KNOCK`). By a heavy blow a man is driven further than he will bear, and **a foot goes out to catch him**. What hangs in the air
   is spun about its own middle by the lever the blow had. One that a blow takes off the ground (the rat) leaves it with its feet, and has them under it again when it is down.
3. **Flesh with no bone in it is dented** (`flesh.ts`): in where the blade went, at once, and a ring runs out through it from there; low down, where its foot is held to the floor, the lobe that was struck flinches in and up from the blade and the two beside it with it (`layFlinch`); a vapour opens round the blade and closes. Feelers, eyes and pods near the place shrink from it.
   **What hangs loose there is knocked** (`render/models/modelKnock.ts`): hair, cords, a tail's end and the skirts of a coat fly the way the blow drove, and swing back of themselves, as chains and as cloth.
4. **The body answers for that part** (`UPRIGHT`, `LEVEL`, `SOFT` in `woundTuning.ts`).

| Struck in | One that stands upright | One that lies along its spine |
|---|---|---|
| the belly | folds over it, hips back | is set back on its haunches, chin tucked |
| the breast | the breast caves, the shoulders come up round it | the same, the head lower |
| the back | arches away from it, head thrown back, arms out | tucks its rump and starts forward |
| the flank | bends round it | bends its spine away, head and rump round to the place |
| the head | ducks away, shoulders up about the neck, arms up | throws its head up and aside |
| an arm | that shoulder is drawn back and it bends over the arm, held to the ribs; the free hand goes to it | (its forelegs are legs) |
| a leg | the knee is knocked aside and gives, that hip drops, the foot is snatched up and set down again; the arms go out for its balance | that quarter of it drops |
| a tentacle, a tail, a wing | it bends away from the blow and what lies beyond the wound curls up on itself, joint by joint, and slowly uncurls | the same |

5. **A free hand goes to the place** and lies on it, palm to the flesh, and **its look goes down to it** (`guard.ts`). A hand that carries something does not let it go. It sets out softly (`HANDS.sets`): the jolt is the blow's, the hand is the body's own.
   - It takes hold where a hand can (`hold.ts`): of what faces the front of its own body, square to the way the part runs, never behind the back or up between an arm and the ribs. Of a body bent double it takes the breast, not the top of the shoulders under the chin.
   - It goes round its shoulder and before the breast, never through the body, and struck again elsewhere it goes over from the one place to the other the same way. The shoulder comes along with a long reach.
   - The forearm rolls so that the palm comes to lie on the flesh (80 degrees each way), the wrist bends no further than a wrist does (66), and the elbow finds its own way (`elbow.ts`): hanging, clear of the ribs and the head, the arm turned in its
     shoulder no further than an arm can be (95 degrees in, 70 out).
   - An arm that is held is held: the knuckles come to lie on it, and the fingers close round it (`HANDS.closes`, `HANDS.shuts`).
   - Which hand goes is whichever has the shorter way, but the head is held by the hand of its own side; a heavy blow in the trunk takes both, the second a little after the first.
6. **What this one alone does** (`hurt.own`): the table below.
7. **What is not made like a man says so in its `rig`** (`made.ts`), and is struck as the thing it is:
   - what is one thing though it has several bones (`together`): the Unnamable's horns, hoof and hands go with the stalk of jelly each stands on, and are set down into the bulk (`sits`), off which its model had them standing by 4 to 12 % of its height;
   - wood, which does not bend (`rigid`): a blow on the Whisperer's chair goes into what bears it, and all of the chair rocks on its feet; and what only stands beside it (`apart`): his table has no part in it;
   - a leaf on its hinge (`hinges`, `hinge.ts`): the casements and the shutter of Zann's window turn about one line only, bang against frame or wall, bounce and swing back, and the bang jars the frame. A curtain or a leaf hardly drives the house behind it (`hurt.light`);
   - what lies in the skin of others than the bone it hangs from (`rides`, `ride.ts`): the eyes in a mass of jelly, Azathoth's domes and mouths. They go with the skin that is really about them, the lobes of its foot and all;
   - a limb of jelly, which is drawn into the body where it is cut, or starts out of it where it was a bud (`hurt.shrinks`), and jelly that clings to the floor while the mass is driven over it (`dent.lies`);
   - a mouth that gapes and an eye that goes out and forms again (`motionShapes.ts`: a stroke may draw the model's own shapes, always within what they were made for).
   And **a stroke may go by the way the blow came** (`along`) **or by where on the body it landed** (`toward`): a flying polyp is wrung round and driven off, and then goes down over the limb that was cut, wherever that hangs.

Half of a fight and more is its own blows, so most wounds are taken in the midst of one, and there they hardly showed. While the strike is still far off, seven tenths of the answer are left (`ANSWER.early`), a third as it comes near, and in the frames that strike almost none, so a blow can be read
as before; of the throw, which is what the blow does to it and not what it does itself, four fifths. No part takes more harm than another: that is as it was decided ("no weak points").

## Each of them

*Found*: what its own clips lacked, beside what was wrong with all of them.

| Boss | Found | How it carries itself | Struck |
|---|---|---|---|
| Shoggoth | idle a slow lean; its base lifted as one stiff slab | the lip of it goes the way it goes, the skirts run back along it, the pods come after | the blade sinks in and the dent runs out in a ring; the pods beside it are pulled in; the mouth comes open on what it was taught to say. A cut pod is drawn in and the crown leans away |
| … as a boss | only eyes and arms moved | the same, slower | the ring takes its time, and all the eyes on the way ride over it |
| Flying Polyp (both) | a stiff cone, its feelers whipping while the trunk took no part | hangs on a wind, lies over into its way, what trails from it trails late | blown away on the blow, rolls over with it and rights itself; struck in a pod it is pulled over on that side |
| The Colour | alive already | leans into its way as a flame does | comes open about the blade, leans from it, and is whole again |
| Wilbur Whateley | one silhouette for 300 frames; an arrival held in one bow; feelers shivering | bent and heavy, a deep breath heaving, the shoulders after each foot; he snuffs the air, hearkens to the whippoorwills and feels whether he is buttoned. Out of the coat he goes down on his knuckles and looks up at you, and what hangs from him looks about it | while the coat holds he guards that, a shoulder turned and the book before it; there is no bone in him, so a head goes over too far and a forearm bends where none does, and he shakes it straight as a bull does. Once it has burst he rears over you bellowing, and all that hangs from him shuts like a hand |
| The Dunwich Horror | alive | the bulk rides over two dozen legs, the trunks go their own ways | the trunks and ropes near the place are snatched from it, the struck leg comes up, the half of a face on top writhes |
| Keziah Mason | identical for six seconds; a shuffle under a rigid trunk; the rats called with a turned head | bent double and never quite quiet: she cackles, turns the knife in her claw, looks round at a corner of the room; short steps under a trunk that rocks, and she is rocked by her own croaking | a blow goes far with her, and she never lets go of what she carries: the bowl is clapped over her face or hugged to her breast, and then she has her face out at you over the knife; a struck hand is flung up and wrung, a forearm curled over, a shin clawed after, and from a struck foot she hops like a crow |
| Brown Jenkin | a rigid spine and a straight tail over scurrying feet | never at rest, the bearded face carried up | no blow takes a part of him: he is thrown his own length, over on his side with his legs going, and is up again squealing |
| The Black Man | still on purpose; his walk was a post on legs, an arm went up on a statue, and his hands were set on his hips between blows | stands as no living man does: his face is laid over, held and set upright; he leans at you from the heels past where a man must step, and never puts a foot out | no cry, no hand to the place: what was struck stays where the blade put it, as a lay figure's does (over like a plank, folded at the hips, an arm left in the air, crooked on one leg); his face comes round to look at it, and only then is it set right |
| Joseph Curwen | one silhouette for eight seconds, both hands at his thighs; he spoke with his jaw alone | the gentleman of his own portrait: a slight stoop, his left hand laid in the breast of his waistcoat whether he stands, walks or hastens, and all he does done with one forefinger; only a throw or a stagger shakes the other hand out, and it goes back | he doubles over it, and his chin is up again before his hand is off the place; the hand that draws the signs he holds up before his eyes and tries its finger, the other he shakes and puts back |
| Simon Orne | a statue on guard; the sword arm fixed, the left one a flail as he ran; every wound the same | a fencer side-on, left hand on his hip and the point low on you; in haste and in earnest that hand goes up behind him; he salutes you before he fights | gives ground behind the sword; looks down only for his satchel; slips the shin back with the arm out at you; the sword is a stick to him when the thigh goes |
| Edward Hutchinson | a statue with a gunman's hands; squatted to every throw; one wound for all of him | a post in the ground, each hand in the other's sleeve; a hand comes out only to be held palm down over what lies below, and at the last both are; he throws without a knee bent, and talks over his shoulder to nobody | goes over as a post does, arms still folded, and is drawn back; a hand is out for his hood; a struck shoulder turns him like a door and the arm hangs; he only looks down at a cut cloak |
| What Curwen kept in the pit | a little sway | turns what face it has up to the light and works its limbs | the limb is snatched in, all of it sinks down on itself, and the face goes up to you and opens |
| Ephraim Waite | a statue that waited, came and spoke; arms like wings at the run | an old man's will in a young woman's body: she holds the coat shut, his hand strokes a beard that is not there, and her own left has to be taken down by the wrist. Once she is his he stoops in her and rocks | his right hand goes to her wounds, and is itself snatched behind her; the head is put back with a jerk. At the last he spares no hand for her, and for as long as it hurts the face is hers |
| The Haunter of the Dark | both wings beat as one | borne up; the two sides do not beat to the frame together; the three-lobed eye stays on you | its wings miss a beat and it drops, tipping over the way it was struck, and beats itself up again |
| The Whisperer | still on purpose | a mask and a pair of gloves, worked from elsewhere | the chair rocks, the head lolls over, and nothing puts itself right but by its weight |
| … out of the gown | wings beat, the hanging limbs fixed | held up by its wings, the jointed legs hang under it and come after | drops as its wings miss, every leg snatched in, and buzzes itself level; a struck wing is folded in and it goes over on that side |
| The Hound | neck, trunk, wings and tail rigid over good legs | a dog's gaits with no breath in them, the head low to the scent, the wings now and then rustling | its spine bends away, the wing on that side snaps open, its tail goes under, and it has skipped off its feet and is on them again |
| The Unnamable | the walk was nearly nothing | what comes up in it goes under again; never of one form | the blade goes in as into a bog; the horns, the hoof and the hands near there are drawn under |
| The Shunned House's thing | almost nothing moved | a vapour leaning out of the floor, its head tilting slowly | comes apart round the blade; the hands in it feel after the place, and the face tilts the other way and mocks. Struck in the face it is blown back like smoke and leans in closer |
| Lilith | legs and trunk fixed; wings static as she walked | crouched, the head craned; an insolent stride, hips rolled | bends round it and spits, the claws of the other hand up before she has straightened; later both wings start open |
| Erich Zann's window | alive enough | curtains breathe with what is outside; the player looks at nothing | what was struck of the window bangs or streams and the rest rattles; he starts in his chair, his head goes over, and he does not stop playing |
| The High Priest | the mask blown up over his crown at every step and note, and nothing behind it; a robe left standing when he was struck | a heap of silk, and still; it pads and never strides. Something goes round under the robe and he takes no notice; the mask is inclined to you, and stays so too long; it is breathed into from beneath; the paws feel for the holes of the flute | there is no saying what was hit: the silk goes in over the place, and what was there shows on the far side of it. Struck on the mask he goes down and away with it and holds it to his breast; the flute he sits down over; a sleeve is drawn in with what is in it; the neck goes down into the cape |
| … unrobed | breathed subtly | goes on its hands and drags the rest, the back heaving over each arm | the blow goes round the hide in a wave; the struck paw is held up off the floor |
| The Colossus of the Pyramids | a rigid trunk in the walk | the weight is brought over each foot before the next comes up | the heads of that forepaw start back from the blade and snap at it; the tail goes over |
| The Horror at Martin's Beach | nearly still | reared on its forelegs, a slow breath drawn through the gills; it heaves itself along | the head goes up, the gills stand open, a bend runs away down the length of it |
| Dr. Muñoz | arms at his sides and a hand to his glasses; every wound the same | his hands folded before him, two fingers on his own wrist where no pulse is, and only his feet hurry; once the pump has failed the arms hang, he comes down on a leg that is not there, and his head goes after it | cold, what was struck stays as the blow left it until he sets it right with a doctor's care; thawed, it gives and goes on giving, and he has to will it up again |
| Charles Le Sorcier | nothing at all; a rigid walk; he cursed with his arms hanging | withered and bent, a shallow breath; one claw drawn down his beard, the other to his breast to feel for the phials, his face put out at you from between his shoulders; once the elixir fails, dry claws worked together and a shudder held down | his hands go to what he carries there: he shuts himself up round his breast, even when struck from behind; struck in the head, he glares out between both long hands; a struck arm goes into the other sleeve, a struck hand is held up shaking before his eyes; a thigh lets him down in his own skirts, and off a shin he skips like an old goat |
| Medusa | her hair stood in corners like bent wire, and she under it like a post | still as a portrait, the weight on one hip and a hand before her, and all the life in her hair: it tightens about her head, and a braid comes to her cheek; she goes low and quick as a cat under a level head | her face is turned, and comes back to you from under her brows; struck in the thigh she makes you a curtsey, in the forearm she shows her nails, in the hand she puts it to her mouth; cut in the hair, it rears and strikes of itself, and she hardly minds |
| Hypnos | one gesture in five seconds; an arm lifted on a statue as he comes and as he speaks | asleep first, on his feet, as weed stands in deep water: he all but falls and is set upright, his arms float up, his look is on nothing. Then he wakes, and starts at what is behind him, shrinks from the sky under one arm, and tears himself out of the sleep that takes him | asleep he goes with it as weed goes with water, and does not wake: the arm floats up, the head rolls round by the breast, cut in the foot he leans like a stalk. Awake he feels all of it, his face in both hands or the arm brought up before his eyes, and then looks up at the sky, for that is where it will come from |
| The Outsider | still; a rigid walk | a hollow breath, a heavy stagger, arms loose from the shoulders | what is struck flies loose and swings on, and he nearly goes over with it before he has hauled himself upright |
| The Terrible Old Man | a statue on a cane, and one answer to every wound; tall, none that could be seen | he sags upon the cane at every other step, and his free hand shakes; he coughs, and listens to a bottle; then both hands lie still on the cane and he smiles. Tall, that hand is behind his back as on a quarterdeck, and he looks for the weather from under it | it goes through him into the cane, and his free hand goes where it hurts, or to the cane. Tall, he rides it as he would a sea: his head stays where it was turned, he wipes his beard, he looks to see who is standing on his foot |
| Zkauba in the costume | one mitten held stiff ahead | walks as something told how men walk; the wax face looks where he looked a moment ago | the face is knocked askew and a mitten puts it straight; what wears the coat starts inside it a moment late |
| … out of it | four arms carried like a tray over good legs; one picture for twelve seconds, and every arm on a side hurt alike | low and quick: a thing done all at once, and then nothing of him moves but the snout; wipes it through a claw as a fly does, smells the key over, bends to hearken for what is under the floor | each limb in its own way: wipes the struck eye, rolls the snout up to the root, folds an arm as a mantis does, goes round the key with all of him, and is down on his lower claws for a cut leg |
| Cthulhu | only wings and feelers | a breath from the belly to the mantle and a wave down the feelers; he looks a long way down | the flesh creeps at the place, the toes are drawn from it, the feelers of his face writhe, the wings lift a little |
| Father Dagon | alive | hips over the foot that carries him, the trunk into every blow and through it, the tail last | a man's blade is a thorn: the place twitches, a foot comes up off it, the tail lashes, and he looks a long way down |
| Mother Hydra | arms and trunk fixed | eight tentacles plant where they are set and what they carry sways over them | the cut tendril is snatched up, those beside it shrink, her crest goes up and the mouths at her back turn on you |
| Hastur | subtle | goes over the ground without touching it, the hem after | there is no one in it: the mantle caves and billows out, the cowl comes round to the place by itself, an empty sleeve goes up as on a line |
| Tsathoggua | nothing at all | half asleep; a breath fills him slowly and the look comes round slower | the fat of him shakes, an ear flicks as at a fly, and only some while after does the head come round to see |
| Ghatanothoa | only the eye on its trunk | goes as a slug goes, the trunk's end feeling the air | the jelly shivers outward, the roots shrink, and the trunk comes down to feel what did it |
| Rhan-Tegoth | small | six many-jointed limbs about a globe with a snout that smells its way to you | the limb folds up with its claw shut and the globe settles on the others; the snout is drawn in |
| Yig | a fixed pose with fixed wings, the tail straight | the head level while the rest sways; the coil goes the way he goes | draws back and rears as a snake does before it strikes, the wings half out, and the rattle goes; a bitten head is shaken; the coil is drawn in bend by bend |
| Bokrug | hardly visible; a rigid trunk | on its belly, then high on its forelegs, the weight from side to side, the tail after | its head is at the place with the jaws open and the tail comes round the other way after whatever did it |
| Nug | only the feelers | the forefeet bury their weight before the hind legs follow | all its feelers are in at once, as a snail's horns go, and come out one after another; the beak shuts twice on nothing |
| Yeb | nothing visible | a pod slung among four tentacles | it shuts: the plates come together, the lashes roll in, and it sinks among its legs until it dares to open |
| The Great Ones | alive; its trunk a post, its mantle through its breast, every wound the same one | an old dance gone over by itself: hip out, breast back over it, the long neck last; a close to every figure; from half its life on it hangs from the sky by its left wrist | each blow is made a figure of it: a curtsey for the thigh, a toppling for the shin, up on its toes for the foot, the forearm folded in like a wing, the hand flown up and its look after it; and never a hand laid on the place. In the sky a thing that swings: doubled over like a cloth, whirled by the foot, dropped and caught again |
| Azathoth | a pile with waving ropes on it, and one quiver wherever it was struck | lolls to the pipes like the head of a sleeper, over and heaved up again, faster from phase to phase; blisters swell and break, mouths chew on nothing | the bulk goes in and boils over; at the rim every mouth feels for the place; the crown is knocked over and lolls back; a blister breaks and is long in rising; a mouth shuts on the blade and chews; the ropes lash about for it, nowhere near |
| The Daemon Pipers | struck in a neck its flute stood in the sky and the paws hung in the air; neck, flute and paw were answered alike; the heap stood still under both | two breaths in one heap that do not keep time, each neck on its own line, a paw that strays off its hole; from half its life on one breath and one beat; the heap is hauled along and the two dragged after it, still playing | the first chokes and hacks over its flute while the other leans off and plays on; the second gives in the middle and sinks; a flute knocked aside is felt about for, one driven into the lip is blown clear; one paw is snatched away and shaken, the other clutches the harder; a blow in the heap throws both necks together. Later any blow goes through both at once |
| The Other Gods | a jolt once a round; one silhouette between two steps; the same wag for every wound | never stops dancing and is no better at it: the head goes round to pipes that are not its own, an arm goes up for no reason and is left there, the sack of it comes down after every step; dead on its back, the feet go on | it is only put out of step: struck in the sack it sits back and the trunk comes down over the place; in the breast all four arms fly up; in the neck the head goes right round; what is done to one arm the others do after it, one by one; a hind paw goes up and is forgotten |
| Yog-Sothoth | a heap of balls that drifted, and one small quiver wherever it was struck | one globe comes apart into the small ones about it and is run together again, one shoulder empties into the other, his upper half is wrung slowly on the lower and bows over you | the topmost bursts and comes again; a shoulder runs over into the other and is turned the way the blow went; the greatest is pressed in and comes out over the rest; a low one shrinks and he goes down over it; the one at the foot breaks into small ones and runs together; small ones are gone and bud again; in his last phase the globe struck is not there any more, and then is |
| 'Umr at-Tawil | veiled, glides; a post of cloth over moving folds | no step and no lean; he bows to you, raises a fold as if an arm were in it, has a shoulder where there was none; from the ritual on all of the cloth goes to a chant, and at the last nothing of him moves | the head: nobody is in it, the crown falls in and is filled again; the breast goes in like a curtain's middle; the skirt swings like a bell; a fold is beaten off the sphere and hangs as an empty sleeve; the sphere swings, and he bows to it. Stopped, he swings in one piece, as hung stone does |
| The Ancient Ones | a nod in six seconds, cloth and sceptre dead, one late nod for every wound | nod and sway to a measure no one could follow, the sceptre against it; sit up and have shoulders, and shift what no knee could be; asleep, only breathe | the cloth caves about something that does not; the hood shuts over the blade, the mitre goes over and back like a metronome, the sceptre rings in its knot, the light goes out and comes again; asleep, all of it only hangs and swings |
| Shub-Niggurath | subtle everywhere; side mouths wrung open, every wound in the trunk the same | a thunderhead that boils from below upward over eight goat's legs; one mouth bleats and another answers, one chews, the young turn over in her; when the cloud has come down the mouths open and nothing is heard | the cloud boils up from under the blade, the horns are torn aside as smoke; a leg gives and she sinks on it; a struck hoof brings her down hard on all the others and rings out at the crown; struck in the womb she goes down over it and her ropes close |
| Nyarlathotep | still on purpose; a walk with a fixed trunk, one answer to every wound, and he crouched to throw | quite still, then one thing: a hand opened to you, or a look into his instrument; walks as at the head of a procession, lecturing; upright in every blow, and leans back to see how it does | it throws him, and he makes a courtesy of it: a bow for the breast, his crown set straight, the linen held out of your way, his hand given you as if to kiss, what he holds lifted out of your reach or listened to, a reverence for the knee |
| … unmasked | one stoop for every wound; hoisted over its own hands as it went aside; the arms in the hollow dead | the Pharaoh's courtesies by the wrong hands: pray go on, a crown set straight that is not there, a chin it has not got; blind, it feels its way with its free hands, and listens after it has howled | each place has its answer, and none of them is pain: four empty palms for the robe, the hood set straight like a hat, a curtsey for the skirt, a cut hand put to the hollow as to a mouth, the face held up out of reach |

## Writing one more

A file of its own in `src/data/motion/bosses`, by the name of its model, starting from a kind (`MAN`, `GIANT`, `BEAST`, `MASS`, `HANGING` in `motionKinds.ts`), and saying only where this one differs and
why; and its line in the index, `bossMotion.ts`. `motionTypes.ts` says what each number is. A body with no entry has no life, and plays its clips as they are: the ordinary creatures do.

- `rig`: what its bones are to its motion (hips, trunk, neck, head, arms, legs, other limbs). Everything else hangs on this.
- `steps`, `carriage`, `breath`, `shift`, `gaze`, `lean`, `drive`, `hover`: how it goes and stands. `waves`, `swells`, `surges`, `soft`: what in it is never still, never of one shape, and follows on.
- `habits`: a small thing it does now and then of its own accord.
- `sole`: the foot of a mass that has no feet: whose skin it is, into how many lobes it parts, how high up the skin goes with them.
- `hands` (in `rig`): hands that come down on the ground and are feet while they lie there; `things`: what a paw holds, that is no part of its sole. `steps.bounds`: it goes in leaps. `floats`: it steps on nothing.
- `borne`, `toes`, `darts`, `hover.lift`: how it is carried on the air, what it stands on between whiles, how it goes out of the way of a blow. `sets`: a thing it sets down and steps into.
- `belly`: whose skin lies on the ground between its feet, and how far that is heaved clear. `strewn`: the arms of a mass that lie about it on the ground. `scuttles`: hands on no arm, that go along under it of themselves. `falls`: what comes off it in a change of phase or in its death, and lies. `wields`: what is stiff in its hand, and is turned up there where it would go into the floor (not a staff that is one of its `legs`: that is so of itself). `coat`: what it wears over its legs, where its model does not say that it is cloth.
- `upheld`: what it holds up off the ground of its own strength (a trunk), and how far clear of it. `lies`: what of it reaches the ground and is to lie on it, and is held by it. `trails`: what else drags over it. `limp`: what of that is a rope, and the blows in which it is thrown. `plunges`: the length of a body that goes down into the ground behind it. `serpent`: a serpent's body, that goes its own line. `skin`: which of its skin hangs on bones it has nothing to do with.
- `casts`: how its body goes with what it casts, by kind (`poses`) or by the blow (`blows`). `adds`: strokes laid over one clip, by its name, between two of its frames; they are hushed near what that clip strikes at, lets go or casts, and by nothing else. `holds`: what lies in which hand.
- `hurt`: how it takes a wound; `own` is what it alone does, for a part (`at`) or for all but one (`not`). `guard`: how far its arms come to the place; under 1 an arm only starts for it, and does something of its own.
- `bends`: how far a link of what hangs in a chain may stand bent against the one before it; `falls`: how much longer than all else it takes to go over from one clip's hanging to the next one's (a mantle that hangs in one and flies in the other).
- `gaze.throws`: how much of a head thrown back in a blow or an act is left it.
- `place`: how it stands, if it cannot walk: what of it is part of the floor, what it stands or is walked on, by what it hauls itself round (`placeTypes.ts`).
- `still` with `why`, if the tale says it is still. `later`: from which phase it is otherwise (its springs, `soft`, too).

A stroke is said in degrees about the body's own axes for a wound on its left (x leans ahead and looks down, y turns to its left, z leans to its right); the other side is mirrored, and with it what is said for the `far` arm: that is the right one, which goes out from the body with a z below 0. One with `along` is said for a blow from in front, and turned to the way each came;
one with `toward` is said for what is struck at the front, and turned to where the struck part is. `morph` draws the model's own shapes and `size` its bones.

**Look at it as you write.** `tools/motion_strips.mjs` draws any row of any body in a few seconds, without a browser: `node tools/motion_strips.mjs out.png simon_orne stand:6 aside blow:orne_thrust chest:front:heavy --pair` is each of these by its
clips alone and then with its life; `--was <file or folder>` sets it beside an older file of its motion; `--measure` says it in numbers: how far each part goes, what never moves, how far the feet slide, the sharpest jerk and where it is, and for a
wound (`<part>:<side>:heavy`, and `:ahead`, `:turning`, `:after=<ticks>` for one that comes at another moment) how many pixels of the game's picture the struck place and the whole body go. What it does not draw is the game's light, its mist, and how a vapour parts: `tools/boss_life_shots.mjs` films those in the running game.

## What holds it

- `tests/bossMotion.test.ts`: every name in the data is a bone or a clip of that body; it stands alive or is still on purpose; its feet stand whichever way it goes; in the frames that strike, its trunk and head are where its clip has them.
- `tests/bossOnset.test.ts`: wherever it is struck the very place is off in the next picture and far enough to be seen within four, and is there as the fight stops; what was driven off is let go from rest; a giant's trunk does not jump for a cut in the arm; a struck foot is off the ground and down again; and a blow
  of its own that it is in the midst of still goes where it was going.
- `tests/bossWounds.test.ts`: each is answered in a way of its own, each part otherwise, and the struck part goes the most.
- `tests/bossMade.test.ts`: what is one thing stays one, wood does not bend, a leaf keeps to its hinge, a curtain does not throw the house; a polyp goes the way it was driven and down over the limb that was cut; a mouth gapes, an eye goes out and comes again, and no shape goes further
  than it goes; eyes stay in the skin, jelly clings to the floor, and no tail cracks like a whip at its end.
- `tests/bossSmooth.test.ts`: no clip has a jolt left in it but where it must be as made; it comes round in steps no quicker than its size can, on feet that stay; nothing of it leaps as it goes from one thing to the next, or as a wound takes it.
- `tests/bossGround.test.ts`: what reaches down to the ground lies on it, neither under it nor bent like a wire; what its skin is let go of drags it no more; a beast that rears lets go of the ground with its forepaws.
- `tests/bossUpheld.test.ts`: what is held up is never bowed into the ground with what bears it, nor jolted as it is borne up.
- `tests/bossBuried.test.ts`: what comes up out of the ground looks round with what is out of it, and with nothing else; and it lies as deep as its clip has it till then.
- `tests/bossDeathFall.test.ts`: one that dies slides nowhere over the ground it has come down on, no arm or leg of it goes over in one picture, a leg that is a rope gets no knee, and what it let go of stays behind.
- `tests/bossSizes.test.ts`: no size of a part goes through nothing, or swells past itself, as one clip goes over into the next.
- `tests/bossWades.test.ts`: what wades has its feet on the bed of the sea, is not lifted on them, and draws its hands through the water as its blow has them.
- `tests/bossPlace.test.ts`: nothing pushes what cannot walk; what is part of its place lies as it lay; a corner, a chair's foot or a hand that bears goes nowhere, and one always bears; and each is struck where it is drawn.
- `tests/bossFeet.test.ts`: every point of a sole that touches the ground stays where it came down for as long as it lies there, to 2.2 % of the height: standing, going every way, coming round as fast as the simulation turns it, in each of its blows, struck as it goes; and a giant's hands with it.
- `tests/bossBelly.test.ts`: a belly goes over the ground on nothing it touches, is pressed no lower than its clip has it, and is let down where its body stays.
- `tests/bossStrewn.test.ts`: an arm strewn on the ground stays where it was laid, neither under the ground nor longer than its clip draws it; and none of it leaps.
- `tests/bossScuttle.test.ts`: a hand on no arm lies where it was laid for as long as it lies, is left behind by nobody, and no two side by side are up at once as its body stands.
- `tests/bossAir.test.ts`: what is borne up is up before it is out from over its toes, nothing of it drags, and it comes down on them one by one.
- `tests/bossElsewhere.test.ts`: one that is gone and there again stands on its feet there; the clock stands where it was set down however he comes round, he strikes where he was made to, and neither his back nor an arm goes through it.
- `tests/bossSole.test.ts`: the foot of a mass stays where it was set down, whichever way it goes; it is let go lobe by lobe, never two side by side; its skin hangs whole on the lobes; no blow draws it out long; the High Priest’s second body is not to be seen before its time.
- `tests/modelDrape.test.ts`, `tests/modelDrapeBuilt.test.ts`: no fold of any of the twenty garments goes round to the wrong side of a leg, and they all hang as they hung when the body has stopped.
- `tests/bossCloth.test.ts`: a leg that a wound lifts comes through the cloth of none of them, no cloth goes under the floor as its wearer falls, and what has come off lies on the floor where it fell; what is stiff in a hand, or leant on, goes into no floor, and does not change sides in one picture; a cane stands where a dying man put it.
- `tests/bossTrails.test.ts`: a serpent goes along his line and not across it, and is folded back upon himself nowhere; what drags over the ground is held by it, and lies still once its body does.
- `tests/bossTogether.test.ts`: where two things want one limb, or one ends as another begins: habits, loops, casts of a later phase, whole acts' feet, a head thrown back, a step cut short, a hand round an arm, hands let go of a rim.
- `tests/bossHands.test.ts`: what lies in a hand goes with it; a hand on a wound has its palm to it, before the body, its wrist and its elbow within what an arm can do.
