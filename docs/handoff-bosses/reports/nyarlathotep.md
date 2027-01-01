# nyarlathotep (the Pharaoh, his first two phases: `nyarlathotep`, `nyarlathotep@1`)
File: /home/user/Seventy_Steps/src/data/motion/bosses/nyarlathotep.ts. The eight test files of the brief, with bossSole and bossAir: all pass for him; typecheck clean.

## What was wrong
- The wait: nothing moved at all in seven seconds (77 % of his bones dead). Speech: the jaw and a hand; the second half a statue.
- Wounds: one answer for every part (head inclined, hand turned out). A light blow on any part moved the whole body 1.0 to 3.3 pixels soon after it; crown, head, sleeve, hand could not be told apart.
- Blows: the common casts made him crouch and strain (summon, sparks, dream), which he never does; after the throw he stood frozen. Glare and pharaoh: a pose, then nothing.
- Arrival: no bow where his line calls for one. Change of phase @1: arms out, held from 106 to 212 on a still trunk.
- Left by the helper before me: the bow of the arrival was given with the knuckles at the waist; the hand hung limp in the wait; a breast wound leant him over sideways like a faint; struck from behind, the crown went one way and the hand to the other; the lifted instrument lay against his head (armR), crossed the crown (sparks 49 to 58) or hid his face (instruments 53); in the second phase the struck arm drooped and the bow's hand stood off his body; dying, the crown hid his face.

## What he does now
- Waits: for more than half of seven seconds nothing. Then one thing: the empty hand is opened and his head inclined; after the pictures, a look into his instrument.
- Walks: at the head of a procession, lecturing. The hand turns out palm up, he looks into what he carries, he inclines his crown to people who are not there.
- Speaks: opens a thing before you, then holds up another.
- Arrives: bent to what he puts together, its parts turned before his eyes; then a bow with the empty hand held out.
- Blows: upright in all of it, weight on one hip, leaning back after to see how it does. Glare: he looks elsewhere, amused, and back. Sparks: shows you where they go, the instrument held clear. Pharaoh: the hand stays laid across his breast till they are risen. Eye: instrument behind him, hand to his breast, bends to you one side and the other. Screen: one arm rises as the other sinks. Dream: hands them down with a bow.
- Change @1: up with the hand, looking at it; down at the pictures with affection; then at you, head on one side. Face taken off: with all of his back.
- Stagger: thrown, then delighted. Death: bows you through the door, and looks up at you out of the bow.
- Struck, first thrown by it, then the courtesy: breast, rocked back, then a bow, hand to him; head, left turned as on a coin, back with the chin up; crown, knocked askew, held, set straight (from every side); skirt, hip from under it, linen held out of your way; screen, turned from you, held to; sleeve, half about, as a partner in a dance; left forearm, beaten down, then held out for you to see; right forearm, what he holds lifted out of your reach; left hand, given you back uppermost; right hand, held out and turned over as one looks at a ring; instrument, up to the light, turned, listened to; legs, a reverence. Two sets for the empty hand: from his hip, and (phase 1) from beside his face.

## Tried and thrown away
- The full open hand in the wait: 2.8 % of the height against the test's 2 % for one still on purpose. It is smaller now, and better for it.
- The breast bow turned the way of the blow (`along`): a sideways swoon. Now rocked `along`, bowed ahead.
- One answer for right hand and instrument; they are two now.
- Instrument moved clear with z: it went into the crown. With y it goes outward.
- A speech hand that suited phase 1 alone dropped palm down in phase 0; what stands is between the two.

## Numbers (clips alone / first version / now)
- stand:12 goes 0.3 / 0.4 / 1.9 %, dead 77 / 56 / 46 %. speak (clips alone / now) goes 1.7 / 6.8 %, dead 47 / 35 %.
- Wounds, goes: robe 3.1/5.7/14.5, crown 3.1/2.8/12.1, sleeves 3.1/3.2/13.1, armL 3.1/2.8/8.5, armR 3.1/3.1/11.4, handL 3.1/2.4/10.7, handR 3.1/2.6/9.4, legs 3.1/3.9/10.4.
- Pixels, struck place soon / whole body at most, first version then now: robe 4.1/3.4, 10.6/9.2; skirt 2.7/2.9, 3.7/5.0; sleeves 5.7/2.4, 7.2/6.5; head 9.2/2.9, 15.0/5.5; crown 12.1/2.4, 16.0/9.8; instrument 5.1/1.6, 10.9/6.3; screen 2.1/2.9, 5.7/9.1; armL 5.1/2.2, 8.9/7.2; armR 7.2/2.7, 6.2/8.6; handL 4.6/1.8, 8.5/6.4; handR 6.1/2.2, 5.4/6.0; legs 3.5/2.9, 7.1/9.8. Right arm and right hand score a little less in the first frames than before, and far more after.
- Blows now go LESS than in the first version (summon 16.5 to 11.1, glare 17.4 to 12.0, sparks 24.1 to 20.3, dream 22.0 to 17.4 %): on purpose, the crouch is gone. The clips alone: 4.9, 8.8, 16.7, 15.9.
- Snap of blows unchanged (finger bones at the throws 23 to 32, in the clips); vanish 154 at frame 26 is him being put elsewhere. Wounds 1 to 7.

## Still short
- The skirt struck from in front is the quietest of his answers (3.7 pixels soon): the linen hides the hip.
- The bow for the breast hides his face for about half a second.
- The screen can be struck as a part while his robe is shut; the answer (held to) was judged in that state only.
- Habits are hushed while he stands (`still.share: 0`), so his wait lives by its idle strokes alone. Right for him.
- Judged from strips only, not in the running game with its light and effects.

## Engine
- `arrive`, frames 0 to 11: both arms swing up (foreL snap 19 at 11; 3 in the clip alone), and thighR snaps 23 at 481. Both are there with the first version's file and with `adds` empty: the life takes the sudden way of the body at the clip's ends for a run. I did not look for the cause in the code. `node tools/motion_strips.mjs <out.png> nyarlathotep "act:arrive#4-26" "act:arrive#466-500" --pair --measure --view front`.
- The film tool shows a walk for one second only, too short for habits. A copy with the step and the wound frames settable: film/nyarlathotep/tool (`STEP=14`, `WOUND=0,5,...`). Worth having in `rows.mjs` (`ahead:6`).

## Row for docs/BOSS_MOTION.md
| Nyarlathotep | still on purpose; a walk with a fixed trunk, one answer to every wound, and he crouched to throw | quite still, then one thing: a hand opened to you, or a look into his instrument; walks as at the head of a procession, lecturing; upright in every blow, and leans back to see how it does | it throws him, and he makes a courtesy of it: a bow for the breast, his crown set straight, the linen held out of your way, his hand given you as if to kiss, what he holds lifted out of your reach or listened to, a reverence for the knee |

## Films (/tmp/claude-0/s/943920240105/scratchpad/film/nyarlathotep/)
final_life.png, final_life_phase1.png, final_walk_long.png (his habits as he goes), final_acts.png, final_blows.png, final_blows2.png, final_wounds.png, final_wounds_heavy.png. Against the first version: n_b1.png, n_b2.png (blows, `--was`, made before the last touches to sparks, instruments and pharaoh).
