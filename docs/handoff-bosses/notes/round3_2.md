# round3_2: beasts (dunwich, bokrug, dagon, rhan, tsathoggua, yig, pit, martins) - tree ss_e2
start 18:45 at 542db7a20; was files scratchpad/was_r3b/<id>.ts; films film/round3/beasts/

## Dunwich (in work, uncommitted)
- crash/furrow: the CLIP hoists all twenty feet 10-14% of its height off the ground. New additive field `MotionSteps.stands` (motionTypes.ts, feet.ts, footwork.ts `name`): feet that bear it while its clip hoists it; only dunwich_horror.ts has it, no other body changes. Crash: reared on hind legs (to 44), then all stand and tread, in two halves. Furrow: hind legs 0-48.
- six body answers by trunk number (PULLED), old general wince of trunks to be removed.
## Bokrug (looked at only)
- flood: hind feet ARE on the floor (6.8% vs clip 7.3); doom_burst: the life itself lifts the hind ankles 6.8 -> 10-11.6% at frames 25-115: real.
- jaws: one pose for 109 frames (bo_1s).
- Dunwich: leg wounds split in six (foremost/beside/side/behind/under before/under behind), ropes wound, drawnUp() for ropes+rush, shift, heave, looks about. test onset: trunk <3.5% of height in first 4 pictures for legs: no atOnce on hips there. Tests running: r3b/o_dunwich.txt (t.sh <body>).
- Bokrug: belly.ts (only bokrug + rhan use it): what its clip has lying IN the ground is not heaved out (arrival was lifted 20% H out of the mud: now comes up by stages), nor what dies (death is flat now). stands for flood + doom_burst; tail pressed down; CROUCHES; jaws gather/strike; belly = bow; fin = wet dog; push-ups, blink. Death sheet pictures after ~76 are the film going back to standing, not the death.
- COMMITTED Dunwich + Bokrug (with feet.ts/footwork.ts/belly.ts/motionTypes/motionTuning: additive `steps.stands`, `FEET.hitch`, `BELLY.sunk`; test tests/bossBears.test.ts). Tests of both bodies green (29, 37).
- Rhan: edits in the file (holds hide0/hide4 by claws, gathers for proboscis/feast_3, claw2/claw3/locks/meal wounds own, stagger), uncommitted; film rh_4 good. Next: its tests, then tsathoggua.
- COMMITTED Rhan, Tsathoggua (skin `sheds`, steps `lets`), Father Dagon (death let down prone; tail trailed by adds idle/walk). Yig edited (sway, swells, walk in a bow, death wings lie, dodge wave: SERPENT.wave.grows in serpentLine.ts, only he is a serpent); tests running. Stays (model): smeared skin between trunk's foot and the first link as he is drawn out (in the clip alone too).
- Next: curwen_pit_thing, martins_beach_horror; then re-look at wounds after the engine's commit (Tsathoggua throat/chest hands stay on floor: need hands let go in a wound).
- Yig COMMITTED 0b6d0faea (27 tests passed). curwen_pit_thing: reach loads the whole arm over its head; thrash cocks the long arm behind it, mouth on you; phase = two short heaves, one great one held, drop; stagger hand before the face; waits: weight hand to hand, either claw re-seated, sags to the chin and hauls up; wounds there in 5 pictures (`smarts`). First tests: phase ran past its clip, thrash's head off in the strike: both mended, tests running again.
- martins_beach_horror: eye: down and back into its shoulders, out in 7 pictures, mouth claps to; rope: hauled back, thrown, teeth meet; mouth no longer fixed open (idle, walk, run); rope lies in bends (`LAID` y-turns); head/foot/gill wounds start back after a quarter second (`jarred`); foot wound rears up as a seal; body wound bent to its own flank. Stays: rope has 6 links of 1 m (model).
- Bokrug's weed in the walk: the same in the clip alone: chains in his .s7m (bokrug_weed.py), swept flat along the jaw at his pace: model's.
