# ancient_ones (and ancient_ones@1, asleep)

The body is tuned, its tests pass and the final films are made and looked at. The only repo file I touched is `/home/user/Seventy_Steps/src/data/motion/bosses/ancient_ones.ts` (235 lines). I made no commit; the autosave has already committed the file (`ab7fd44e`). This report is also at `/tmp/claude-0/s/943920240105/scratchpad/reports/ancient_ones.md`.

## What was wrong
- **Standing:** one small nod in about six seconds. Half the bones were dead (52 %), cloth and sceptre were like plaster, and 91 % of the film was still.
- **Wounds:** all eight had the same answer, a small late nod at about frame 83. Cloth struck from the front moved the body 0.5 px at most.
- **Blows:** regard, chant and stagger moved hardly more than the head. Pillar and pedestals moved the sceptre and left the cloth alone.
- **Arrive:** the heap lay dead for 170 frames before it rose.

## What it does now
- **Awake:**
  - It nods and sways to a three-beat measure laid across the clip's four sways. The sceptre rocks against it and a wave goes round the hem.
  - Its habits: it sits up and has shoulders; it inclines sceptre and head; it shifts something under the cloth where knees would be; its light grows.
- **Blows:**
  - Regard: drawn up, then bent over you with the hood aside.
  - Chant: one side, the other side, down.
  - Arc: the body turns after the ray.
  - Sceptre: it leans against the weight, then is drawn after it.
  - Pillar: the hem is blown back.
  - Pedestals: a jar runs up through it.
- **Acts:**
  - Arrive: the heap stirs, rises and greets with a nod.
  - Phase: it nods, catches itself, nods again.
  - Death: the air goes out under the hem.
  - Stagger: the light goes out, the sceptre tips, the hem swings out.
- **Wounds, each its own:**
  - Stone jars up to the mitre.
  - Cloth caves and sinks, and something comes up on the other side.
  - The hood shuts over the blade.
  - The mitre goes over and back like a metronome.
  - The fold is beaten down under the sceptre.
  - The sceptre is knocked aside and rings in its knot.
  - The hem is flung out and a wave runs round it.
  - The nimbus goes out, with a deep bow, and comes back.
- **Asleep:** standing is unchanged on purpose. Its wounds are limp: things hang and swing.

## Tried and thrown away
- The shared nod under every wound: it made them all one answer.
- The fold raised in the sitting-up habit and in the cloth wound: it tilted the sceptre like the wind-up of its blow.
- A greeting nod of 18 degrees (now 8), the hem thrown toward the blow, and the sceptre laid flat by the fold wound.
- Generic cast poses for the sleeper: they woke it up.
- This last round, a deeper sink (0.05) and a big bulge in the cloth wound. It tore the lap open at `cloth:right:heavy` and put the sleeper's mitre through its lap. The sink is now 0.024 (asleep 0.014), the dent shallower and the bulge smaller, and the sleeper's hood lifts with the lap.

## Numbers
From `tools/motion_strips.mjs --measure`; "before" is the clip alone (`--pair`). Feet slid 0.00 m in every film.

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

Wounds from the front, normal blow, in game pixels: struck place soon / whole body at most. "Before" here is the old data file (`--was`).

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
- I ran these on the file as it stands: bossMotion, bossWounds, bossSmooth, bossFeet, bossHands, bossGround, bossMade, bossTrails, bossPlace, bossSole and bossAir, with `-t "ancient_ones|in a way of its own"`. 14 passed, none failed, 819 were skipped by the filter.
- Six of the eleven files had no test matching the filter, so this run does not show that they cover this body.
- There are no type errors in this file. I did not run `npm run check`, as the brief says.

## What still falls short
- **`cloth:front`** is the weakest wound in the player's own view, because much of it goes away from the eye. The sinking helps, but it is only 2.5 px at the place.
- **@1 regard** is hardly different from before. The clip already turns the hood, and the engine lends a cast only where the clip is idle. I asked for more (cock 4 to 15) and the numbers did not move. That suits a sleeper, but it is not a gain.
- **@1 stagger** measures no better than before; only the hem and sceptre differ to the eye.
- **Nimbus** gains little in pixels. Its answer is the light going out and the bow, which the measure hardly counts.
- **Snap 29 at `sceptre@34`** is the clip's own strike, the same before and now.
- I have seen this in films only, not in the running game. Sound and feel are not judged.

## The engine (not touched)
- **The eight seated behind get none of this.** `/home/user/Seventy_Steps/src/render/models/modelSeated.ts` line 99 makes them with `createModelPlayer(model)`, so by my reading they play clips only. They keep the four sways but not the added measure, the habits or the cast bodies. I found this by reading and did not film it. To see the line: `grep -n "createModelPlayer" src/render/models/modelSeated.ts`.
- **An add keyed `idle` is also laid on `idle@1`.** I worked round it here with `'idle@1': []`. Any other body with a stiller later phase may be caught by it.
- It has no speed and no speak clip, so `walks` films only the idle and `speak` gives no row.

## Films
All are in `/tmp/claude-0/s/943920240105/scratchpad/film/ancient_ones/`, and I looked at each.
- `final_life.png`
- `final_acts.png`
- `final_blows.png`
- `final_blows_asleep.png`: without the arc, which is only in my measurements (9.1 -> 9.8 % goes)
- `final_wounds.png`: stone and nimbus are normal blows, the other six heavy; cloth and hood also from behind
- `final_wounds_asleep.png`
- `walks.png`: kept separate, since it never walks

`final_life.png`, `final_acts.png`, `final_blows.png` and both wounds films were made before the last edit, which changed only the sleeper's regard. `final_blows_asleep.png` was made after it.

## Row for docs/BOSS_MOTION.md
| The Ancient Ones | a nod in six seconds, cloth and sceptre dead, one late nod for every wound | nod and sway to a measure no one could follow, the sceptre against it; sit up and have shoulders, and shift what no knee could be; asleep, only breathe | the cloth caves about something that does not; the hood shuts over the blade, the mitre goes over and back like a metronome, the sceptre rings in its knot, the light goes out and comes again; asleep, all of it only hangs and swings |