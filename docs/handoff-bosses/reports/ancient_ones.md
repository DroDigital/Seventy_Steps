# ancient_ones (and ancient_ones@1, asleep)

File: /home/user/Seventy_Steps/src/data/motion/bosses/ancient_ones.ts (the only repo file touched). I made no commit.

## What was wrong
- Standing: one small nod in about six seconds. Half the bones dead (52 %), cloth and sceptre like plaster, 91 % of the film still.
- All eight wounds had the same answer: a small late nod at about frame 83. Cloth struck from the front moved the body 0.5 px at most.
- Regard, chant and stagger moved hardly more than the head. Pillar and pedestals moved the sceptre and left the cloth alone.
- Arrive: the heap lay dead for 170 frames before it rose.

## What it does now
- Awake, it nods and sways to a three-beat measure laid across the clip's four sways, the sceptre rocking against it and a wave going round the hem. Habits: it sits up and has shoulders; inclines sceptre and head; shifts something under the cloth where knees would be; its light grows.
- Regard: drawn up, then bent over you with the hood aside. Chant: one side, the other side, down. Arc: the body turns after the ray. Sceptre: leans against the weight, is drawn after it. Pillar: the hem is blown back. Pedestals: a jar runs up through it.
- Arrive: the heap stirs under the cloth, rises, and greets with a nod. Phase: nods, catches itself, nods again. Death: the air goes out under the hem. Stagger: the light goes out, the sceptre tips, the hem swings out.
- Wounds, each its own: stone jars up to the mitre; cloth caves and sinks, and something comes up on the other side; hood shuts over the blade; mitre goes over and back like a metronome; fold is beaten down under the sceptre; sceptre is knocked aside and rings in its knot; hem is flung out and a wave runs round; nimbus goes out, deep bow, comes back.
- Asleep: standing unchanged on purpose. Its wounds are limp: things hang and swing.

## Tried and thrown away
- The shared nod under every wound (made them all one answer).
- Fold raised in the sitting-up habit, and in the cloth wound: tilted the sceptre like the wind-up of its blow.
- A deep greeting nod (18 degrees; now 8). Hem thrown toward the blow. Sceptre laid flat by the fold wound.
- Generic cast poses for the sleeper (it woke up).
- Cloth wound, this last round: a deeper sink (0.05) and a big bulge tore the lap open into a hole at cloth:right:heavy, and put the sleeper's mitre through its lap. Now sink 0.024 (asleep 0.014), a shallower dent, a smaller bulge, and the sleeper's hood lifts with the lap.

## Numbers, before -> now (tools/motion_strips.mjs --measure)
| film | goes % | dead bones % | still % | worst snap |
|---|---|---|---|---|
| stand:12 | 2.4 -> 6.3 | 52 -> 28 | 91 -> 59 | 0 -> 0 |
| turn:own | 1.9 -> 4.7 | 3 -> 3 | 18 -> 1 | 9 -> 2 |
| arrive | 10.9 -> 11.4 | 48 -> 28 | 69 -> 52 | 5 -> 6 |
| phase | 6.1 -> 6.8 | 38 -> 28 | 25 -> 18 | 7 -> 6 |
| stagger | 4.1 -> 4.2 | 5 -> 7 | 34 -> 22 | 8 -> 8 |
| regard | 3.0 -> 5.3 | 50 -> 47 | 42 -> 17 | 2 -> 2 |
| chant | 3.0 -> 5.0 | 34 -> 34 | 29 -> 12 | 10 -> 10 |
| arc | 7.0 -> 7.7 | 33 -> 31 | 14 -> 9 | 6 -> 6 |
| sceptre | 7.4 -> 8.3 | 33 -> 31 | 24 -> 15 | 29 -> 29 |
| pillar | 2.7 -> 3.4 | 31 -> 28 | 44 -> 33 | 10 -> 9 |
| pedestals | 3.2 -> 4.6 | 28 -> 28 | 56 -> 41 | 18 -> 12 |
| @1 stand:12 | 0.9 -> 0.9 | 52 -> 52 | 100 -> 100 | 1 -> 1 |
| @1 regard | 1.8 -> 1.7 | 50 -> 50 | 66 -> 65 | 6 -> 5 |
| @1 chant | 2.0 -> 2.4 | 38 -> 36 | 64 -> 44 | 5 -> 4 |
| @1 sceptre | 3.9 -> 4.9 | 43 -> 41 | 43 -> 28 | 30 -> 29 |
| @1 stagger | 3.5 -> 3.4 | 5 -> 7 | 41 -> 46 | 8 -> 9 |
| @1 death | 9.6 -> 10.0 | 31 -> 28 | 33 -> 34 | 7 -> 5 |

Here "before" is the clip alone (--pair). Feet slid 0.00 m in every film.

Wounds from the front, normal blow, in game pixels: struck place soon / whole body at most. "Before" here is the old data file (--was).
| part | before | now |
|---|---|---|
| stone | 1.9 / 0.6 | 3.2 / 3.2 |
| cloth | 1.8 / 0.5 | 2.5 / 3.8 |
| hood | 4.7 / 1.1 | 7.0 / 1.4 |
| mitre | 3.6 / 0.8 | 4.9 / 1.0 |
| fold | 6.8 / 1.5 | 8.3 / 2.8 |
| sceptre | 5.5 / 0.7 | 12.7 / 1.4 |
| hem | 4.3 / 1.0 | 8.1 / 1.7 |
| nimbus | 3.5 / 0.9 | 3.7 / 1.0 |

## Tests
On the file as it stands: the eleven files bossMotion, bossWounds, bossSmooth, bossFeet, bossHands, bossGround, bossMade, bossTrails, bossPlace, bossSole, bossAir with -t "ancient_ones|in a way of its own": 14 passed, 819 skipped by the filter, 0 failed. Six of the eleven files had no test matching the filter; from a filtered run I cannot say those cover this body. No type errors in this file (tsc, filtered to it). npm run check not run, as the brief says.

## What still falls short
- cloth:front is the weakest wound in the player's own view: much of it goes away from the eye. The sinking helps; it is still 2.5 px at the place.
- @1 regard is hardly different from before: the clip already turns the hood, and the engine lends a cast only where the clip is idle. I asked for more (cock 4 to 15) and it did not show in the numbers. Right for a sleeper, but not a gain.
- @1 stagger measures no better than before; only the hem and sceptre differ to the eye.
- nimbus gains little in pixels (3.5 -> 3.7); its answer is the light going out and the bow, which the measure hardly counts.
- Snap 29 at sceptre@34 is the clip's own strike, same before and now.
- Nothing seen in the running game: films only. Sound and feel not judged.

## The engine (not touched)
- The eight seated behind get none of this. /home/user/Seventy_Steps/src/render/models/modelSeated.ts line 99 makes them with createModelPlayer(model), so by my reading they play clips only: they keep the four sways but not the added measure, habits or cast bodies. Found by reading, not filmed. To see the line: grep -n "createModelPlayer" src/render/models/modelSeated.ts
- An add keyed `idle` is also laid on `idle@1`. Worked round here with `'idle@1': []`; any body with a still later phase may be caught by it.
- It has no speed and no speak clip: "walks" films only the idle, "speak" gives no row.

## Films (all looked at), in /tmp/claude-0/s/943920240105/scratchpad/film/ancient_ones/
final_life.png, final_acts.png, final_blows.png, final_blows_asleep.png (without the arc, which is in the measurements only), final_wounds.png (stone and nimbus are normal blows, the other six heavy; cloth and hood also from behind), final_wounds_asleep.png, walks.png (separate, since it never walks).
final_life, final_acts and final_wounds were made before the last edit, which changed only the sleeper's regard; final_blows_asleep was made after it.

## Row for docs/BOSS_MOTION.md
| The Ancient Ones | a nod in six seconds, cloth and sceptre dead, one late nod for every wound | nod and sway to a measure no one could follow, the sceptre against it; sit up and have shoulders, and shift what no knee could be; asleep, only breathe | the cloth caves about something that does not; the hood shuts over the blade, the mitre goes over and back like a metronome, the sceptre rings in its knot, the light goes out and comes again; asleep, all of it only hangs and swings |
