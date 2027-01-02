# azathoth: done
File: /home/user/Seventy_Steps/src/data/motion/bosses/azathoth.ts. 15 tests that name him pass and the typecheck is clean. bossFeet, bossHands, bossGround and bossTrails have no test that names him, so those were skipped. Nothing is committed by me. This report is also at /tmp/claude-0/s/943920240105/scratchpad/reports/azathoth.md.

## What was wrong
- **Waits:** five ropes waved a little on a pile as still as a rock. Nothing showed the piping he is lulled by.
- **Acts:** `arrive` was dead for its first 48 frames and then no more than the wait. `phase@3` was a statue from 20 to 84.
- **Blows:** only ropes and blisters moved. dirge, drumbeat, seethe, miasma and crescendo could not be told from the wait.
- **Wounds:** the whole body moved 1 to 7 of the game's pixels, the same small quiver wherever he was struck. For a struck rope or mouth it moved only 1 to 2.
- **Front mouth:** in miasma, maelstrom, phase@1 (97-104) and phase@2 (30-45) the clip drops its jaw so far that the white blister behind it fills the throat.

## What he does now
- **Waits:** what is heaped on him lolls from side to side twice in 8 s, sinks at the end of each way, and the standing ropes flop over after it. It is three times at @2 and five at @3 ("too fast").
- **Habits:** a blister swells and breaks; the front mouth chews; its neighbours chew; a rope gropes up and falls; the heap slides too far and is hauled up.
- **Speech:** four mouths work, no two together.
- **Blows:**
  - Rays: the heap is wrung round with them and dragged back.
  - Dirges: he sinks under the note and is wrung up out of it.
  - dance: he rolls round on himself.
  - drumbeat: he is thrown up to one side at the first beat and to the other at the last. The middle beat is hushed, as the blow goes off there.
  - miasma: he fills, then sinks on himself.
  - rift_tentacles: he is dragged down after his ropes.
  - rift_cascade: he is heaved over at each swell.
  - maelstrom: he is dragged round into his own middle.
  - crescendo: he is thrown up higher each time.
- **Acts:**
  - Arrival: the heap moves and rolls over.
  - phase@1: he turns over in the dark and is driven nearer by three drums.
  - phase@2: he strains, then is wrung open.
  - phase@3: he hangs where he was left, then begins again too fast.
  - Death: he breathes in and rolls over, and what stood falls and lies.
- **Struck, each part its own:**
  - Bulk: pressed in, then the lobes of that side heave up and boil over.
  - Rim: pressed flat and drawn in; every mouth feels for the place, and the heap pours down over it.
  - Crown: knocked over as a sleeper's head is, hangs, lolls back past where it was.
  - Blister: breaks at once and is long in rising; what was in it goes to the others.
  - Rope: the others lash about for it, nowhere near.
  - Each of the 8 mouths: shuts on what cut it and chews; its neighbours open.

## Changed this turn, over the helper's work
- The drumbeat could hardly be seen. It is now 1.6 times as strong, with the two visible beats to opposite sides. I kept the height lower, because sizes multiply along a chain and made slabs of his lobes at 71.
- Wounds began late. The struck side is now pressed in quickly first (rim, bulk), the blister breaks by about frame 12 instead of some 45, and the crown goes over sooner. `dent.push` went from .05 to .08 and `dent.girth` from .16 to .24.
- The blister in the front mouth's throat is gone in phase@2. In phase@1 a thin pale edge is left at 104.

## Thrown away
- `clears()` at full strength in the phases: it shut the mouth that should gape. About half is used.
- The death rolled the other way: 12.9 % under the floor against 7.7.

## Numbers
Clips alone -> now: goes %, with the sharpest jerk in brackets.

| Row | goes % | snap |
|---|---|---|
| stand | 5.7 -> 15.2 | 2 -> 1 |
| @3 stand | 7.5 -> 13.4 | 3 -> 3 |
| speak | 7.8 -> 15.3 | 18 -> 17 |
| arrive | 5.4 -> 16.1 | 2 -> 2 |
| phase@1 | 9.6 -> 20.4 | 20 -> 16 |
| phase@2 | 8.3 -> 14.0 | 8 -> 5 |
| phase@3 (still 23 % -> 0) | 9.2 -> 17.0 | 30 -> 24 |
| death | 23.2 -> 25.7 | 162 -> 61 |
| blind_rays | 10.7 -> 15.5 | 59 -> 24 |
| rift_tentacles | 16.9 -> 21.9 | 95 -> 44 |
| dirge | 5.5 -> 13.7 | 10 -> 13 |
| dirge_2 | 4.7 -> 9.3 | 8 -> 7 |
| dirge_3 | 8.1 -> 14.7 | 12 -> 15 |
| dance | 7.5 -> 13.1 | 7 -> 6 |
| drumbeat | 5.2 -> about 12 | 18 -> 23 |
| seethe | 5.5 -> 9.4 | 12 -> 11 |
| miasma | 5.6 -> 12.5 | 8 -> 4 |
| chaos_rays | 11.2 -> 16.7 | 48 -> 25 |
| rift_cascade | 7.9 -> 14.4 | 9 -> 9 |
| maelstrom | 12.6 -> 15.8 | 86 -> 42 |
| maelstrom_burst | 12.0 -> 15.1 | 128 -> 66 |
| crescendo | 6.1 -> 13.3 | 14 -> 16 |

Dead bones: 1 % in the clips alone, 6 % with the life on, the same before this tuning as after it. I did not look into which bones those are.

Wounds (heavy), pixels, first sketch -> now:

| Part | struck place, soon | whole body, at most |
|---|---|---|
| bulk | 3.0 -> 4.5 | 3.7 -> 14.2 |
| rim | 4.0 -> 7.1 | 3.2 -> 21.3 |
| crown | 9.9 -> 23.4 | 4.8 -> 34.5 |
| blister | 13.6 -> 29.4 | 6.4 -> 18.4 |
| rope | 13.0 -> 23.6 | 1.1 -> 12.9 |
| mouth_0 | 4.8 -> 5.9 | 2.1 -> 8.7 |
| mouth_1 | 4.1 -> 5.2 | 1.8 -> 9.9 |
| mouth_2 | 24.4 -> 22.4 | 1.7 -> 13.3 |
| mouth_7 | 13.4 -> 28.9 | 1.6 -> 9.1 |
| crown, from behind | 26.5 -> 69.6 | 7.1 -> 37.0 |
| blister, from behind | 16.3 -> 21.8 | 4.3 -> 8.6 |

## What falls short
- The bulk shows a blow at 4.5 pixels in the first frames, under the 5 asked for. The struck place hardly moves in the first 6 frames of any wound seen from near.
- Some of the clips' own jolts in the ropes remain, each about half of what the clip alone has or less: maelstrom 42 at 50, burst 66 at 14, rift_tentacles 44 at 157, death 61 at 32.
- In phase@2 the skin is drawn in strands where the heap is wrung open. That is in the clip.
- rift_tentacles puts the ropes 16 % under the floor, on purpose. In crescendo the blister dome_3 measures 4.6 % under the floor at frame 9 (clip alone 1.0); I did not notice it in the films.

## Engine
- **Flat slabs of skin:** they still show at his rim as he turns (`turn:own`, about 7 to 50). In the step aside (`dodge`, 8 to 25) whole lobes stand up as boards.
- **To see it:** `node tools/motion_strips.mjs out.png azathoth dodge turn:own --view near,front --size 260 --per 9`.
- His data says `mobile: false`, so as far as I can see he never steps aside in the game. I have not run the game to check.

## Row for docs/BOSS_MOTION.md
| Azathoth | a pile with waving ropes on it, and one quiver wherever it was struck | lolls to the pipes like the head of a sleeper, over and heaved up again, faster from phase to phase; blisters swell and break, mouths chew on nothing | the bulk goes in and boils over; at the rim every mouth feels for the place; the crown is knocked over and lolls back; a blister breaks and is long in rising; a mouth shuts on the blade and chews; the ropes lash about for it, nowhere near |

## Films
In /tmp/claude-0/s/943920240105/scratchpad/film/azathoth/: final_life.png, final_acts.png, final_blows.png, final_blows_2.png and final_wounds.png.
- I looked at all five. After that I lowered the height of the drumbeat, looked at that blow alone (g7.png), and made final_blows.png again without reopening it.
- final_wounds.png compares with the first sketch (`--was`), not with the clips alone. final_life.png has no walk row, as he does not walk.