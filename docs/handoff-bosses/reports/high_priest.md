# high_priest

File: /home/user/Seventy_Steps/src/data/motion/bosses/high_priest.ts (the only file edited). Films: /tmp/claude-0/s/943920240105/scratchpad/film/high_priest/ (final_life, final_acts, final_blows, final_wounds .png). He has no `speak` clip, so no such row. This body fights only to 50%; then `high_priest_eldritch` takes over, which is another file and was not touched.

## What was wrong (the first sketch)
- The mask blew level or right up over his crown as he walked, dodged, piped, called and was hit: a dark hole where the face is, and hard creases. The worst fault.
- A heavy wound tore the body out of its robe. The robe hangs from `root` in this model, not from the hips, and stood like a board in front of him.
- Habits, swells and dents were laid on hips, spine, chest, neck and head, which have no skin here: nothing of them was seen.
- All wounds looked alike: only the flying mask was seen. They also came late.

## What it does now
- Mask: held by `bends` and always over the face. He lays his head back in priest_mask and priest_monastery, so the mask lies over the flute and the silk lies on his neck.
- `hips: 'root'` with the robe's columns `beside`: body and silk go together.
- Standing he is nearly still (67% of it). Four habits: the thing goes round under the robe (flanks, cape and mask lift in turn); the mask is inclined to you and held too long; it is breathed into from beneath; the paws feel for the holes of the flute.
- Strokes of its own in every blow and in arrive, phase, stagger and death. The kind's stare pose is switched off.
- Five answers to a wound. Robe: sinks in, and the thing shows on the far side. Cape: the neck drawn in, the cape up round it. Sleeve or bare paw: that side wrenched round behind, flute and all. Mask: goes down and away, the silk held to the breast with both sleeves. Flute: hugged, and the heap sits down over it.

## Tried and thrown away
- `beside` with the hips left at 'hips' (the robe bent alone); turning the robe columns (not seen); `size` on the side bones of the mask (a wing); deep bows of the head (the silk behind stands up like a shell).
- `gaze.keep` (no difference; `gaze.down: 3` is what helped); own `casts.blows` with a nod for priest_mask and priest_monastery (no difference to the mask); maskB bends of 20 (worse; 4 now).
- One paw taken off the flute, as a habit and in three wounds: bossHands failed, rightly. The flute is carried by both paws, averaged, and floated. Both arms now always go the same way.
- Hem puff of 14 in stagger: put the whole hem 10.3 cm off the floor. 4 now.

## Numbers
"Sketch" = the first version, "now" = this file.

| Row | goes % sketch / now | snap sketch / now |
|---|---|---|
| stand (not filmed for the same length) | 6.8 / 6.3 | 1 / 1 |
| ahead | 13.7 / 14.8 | 4 / 4 |
| aside | 12.1 / 12.8 | 6 / 6 |
| turn:own | 10.9 / 12.4 | 8 / 8 |
| dodge | 12.2 / 19.9 | 11 / 5 |
| priest_flute | 24.7 / 26.7 | 25 / 18 |
| priest_flute_2 | 26.3 / 27.5 | 15 / 13 |
| priest_veil (elsewhere at 30) | 41.7 / 43.2 | 130 / 128 |
| summon | 13.2 / 17.3 | 13 / 13 |
| priest_mask | 9.9 / 9.9 | 11 / 11 |
| priest_monastery | 23.9 / 27.8 | 26 / 20 |
| priest_silk | 90.4 / 90.1 | 33 / 33 |
| arrive | 25.2 / 26.6 | 20 / 13 |
| phase | 128.7 / 128.5 | 98 / 15 |
| stagger | 17.3 / 17.5 | 28 / 14 |
| death | 41.8 / 42.8 | 12 / 12 |

Dead bones: 3% standing in the sketch, 2% now; 0 to 3% in every row now.

Wounds, in the game's pixels (the struck place soon / the whole body at most), same rows:

| Row | sketch | now |
|---|---|---|
| robe:front | 2.6 / 4.2 | 4.2 / 6.2 |
| robe:front:heavy | 2.6 / 6.9 | 11.6 / 14.1 |
| robe:back | 2.2 / 4.4 | 4.5 / 5.9 |
| cape:front | 4.5 / 3.8 | 3.7 / 3.5 |
| mask:front | 16.3 / 4.4 | 16.9 / 6.0 |
| mask:left | 16.6 / 5.8 | 10.6 / 4.8 |
| sleeveL:front | 0.7 / 3.8 | 9.6 / 5.4 |
| sleeveR:front | 9.7 / 2.9 | 8.5 / 4.7 |
| flute:front | 13.6 / 3.1 | 8.9 / 5.1 |

Less at the struck place than the sketch: cape:front, mask:left, sleeveR:front, flute:front. For mask and flute the sketch's figure was largely the mask flying up. The cape is simply the weakest answer.

Lowest point of the skin over the floor (scratch script floor.mjs in the film folder), clips alone / now: dodge 5.9 up and 3.5 under / 5.7 and 2.7; stagger 4.6 up / 6.4; monastery 7.6 / 7.9; death 2.9 / 5.1; heavy robe wounds 0.6 to 1.0 under / 4.4 to 6.9 under; ahead 4.2 under / 4.8.

## Checks
The eight named test files and also bossSole and bossAir, with `-t "high_priest|a way of its own|something of its own"`: 31 passed, 0 failed (7 files had tests that matched, 3 had none by that name). `tsc` names nothing in motion/bosses. Not run: whole test files, `npm run check`. Not seen in the running game.

## What still falls short
- cape:front, an ordinary blow: 3.5 to 3.7 pixels, little to see at 640x360.
- mask:back:heavy (26 to 57) and mask:left:heavy: the silk behind the head still lifts in a hump. Also in death 28 to 47, where the clip itself does it.
- The thing under the silk is modest: few bones carry it. More needs bones or a morph in the model.
- Heavy blows on the robe put its hem up to 6.9 cm under the floor for a moment, as the robe tips with him.
- priest_silk 30 to 53: he hangs up to 27 cm off the floor. That is the clip's own (the same with the life off).
- In stagger 12 to 16 his right paw leaves the flute: the clip's own too.

## The engine
No fault found that needs mending. Two things to know:
- `tools/motion_strips.mjs --was` and `--pair` take `bends` from the live file (`motionOf(model.id)`, src/render/models/modelPose.ts about line 302), so the "before" rows already have the mended mask. The true before is in r0_life, r0_blows, r0_acts and r0_w .png. To see it: `node tools/motion_strips.mjs <out.png> high_priest aside --pair`, with and without `bends` in the file.
- The gaze takes back a part of a clip's own pitch of the head in a blow, and `gaze.keep` does next to nothing there (src/render/models/life/gaze.ts). A clip that looks up at something has to be given it again with `adds`.

## Row for docs/BOSS_MOTION.md
| The High Priest | the mask blown up over his crown at every step and note, and nothing behind it; a robe left standing when he was struck | a heap of silk, and still; it pads and never strides. Something goes round under the robe and he takes no notice; the mask is inclined to you, and stays so too long; it is breathed into from beneath; the paws feel for the holes of the flute | there is no saying what was hit: the silk goes in over the place, and what was there shows on the far side of it. Struck on the mask he goes down and away with it and holds it to his breast; the flute he sits down over; a sleeve is drawn in with what is in it; the neck goes down into the cape |
