# daemon_pipers
File: /home/user/Seventy_Steps/src/data/motion/bosses/daemon_pipers.ts. Three rounds of film by the first helper, four more by me (r4 to r7). Tests: 15 of 15 that name it pass in the ten bossX files (the eight of the brief, and bossSole, bossAir); no type error in motion/bosses.

## What was wrong
- Struck in a neck, the flute was thrown to the sky and held there some 40 frames (neck_a:front:heavy 15-62), all three paws left hanging in the air up to 59/135/193 cm off it. Flute, paw and neck of one side were answered alike: the same neck flung back.
- Paws are not held to a flute by the engine: a1 and b1 hang from their neck, a2, a3 and b2 from the heap. Any stroke on a neck leaves them behind unless the arms get their own.
- As it waited it could hardly be told from its bare clip. Only the heap breathed, and nothing said "these two never breathe together".
- Arrival 18-200 one of them stood almost frozen. After the blows (drone 64-93, whirl 112-156, echo 52-91, phrase_3 20-53, chord_2 30-63) the necks moved and the heap under them stood.
- Step aside (dodge 4-13): only the lowest 20 % of it was drawn out, a board 3.5 m long under a body that stood on it.

## What it does now
- Waiting, first half: each neck swells with a breath of its own, the one every 3.1 s, the other every 4.3, so they come up together only by chance. Habits: the first is drawn up by a longer breath; the second leans out on its own line; the one nods, the other has it late; a paw slides off its hole and is put back; the heap sags to one side with both.
- From half its life on: one swell through heap and both necks at once, the two bow in three beats together, what is wound is wrung tighter and lets go.
- Going: it is dragged behind its foot (negative lean), the heap rolls from side to side. In the step aside the whole heap pours over as a slope (`sole.high` .2 to .34).
- Blows: the heap winds up with the side that is to play (phrase, chord) and rolls on afterwards, giddy after the whirl. pipers_hush: no cast pose at all, both stop.
- Arrival: one rocks itself to its piping, three breaths go up its neck, it is pushed over by the second coming up; the second's first breath, then it has its own line at once. Phase change: once more apart, then the whole heap goes down on the first shared note.
- Wounds, first half (arms of each answer fitted so that the paws go with their flute):
  neck_a chokes, doubles up over the flute and hacks twice, the second leans off from it and plays on; neck_b gives in the middle and goes down by half, the first nods on; flute_a is knocked aside in the lip, the lower paws feel about for it; flute_b is driven up into the lip, a paw flies off, it is blown clear with a bow; paw_a is snatched off and shaken, the flute sinks under the two left; paw_b lets nothing go and hauls the flute and its neck down to it; mass: both necks are thrown together over the place and apart again, with a dent in the heap.
- Wounds, second half (`later.hurt`): whatever is struck goes through both on one beat: wrung open, wrung shut, both flutes aside, both driven up, all five paws off, all five shut, all of it bowed.

## Tried and thrown away
Single neck strokes in the second half (the wound necks crumple); a flute thrown 28 degrees aside (now 20: the paws reached past it); `sole.high` .5 (the heap grows a stiff column and the walk shows seams) and .42 (pinched as it dies); the second leaning off at .8 (bent to the floor; now .55); an arm stroke too far for neck_b's lower paw, which hooked back 39 cm off its flute (fitted again over the whole wound: under 20 cm).

## Numbers (clip alone / first version / now)
- goes: stand:12 10.9 / 12.6 / 18.4 %, its second half 11.6 / not filmed / 20.0; ahead 15.5 / 17.4 / 23.1; aside 15.5 / 16.2 / 18.5; turn:own 15.7 / 20.6 / 20.6; back 15.5 / not filmed / 15.5; dodge 15.5 / 28.8 / 32.5.
- blows: phrase 12.2 / 17.9 / 20.1; phrase_2 10.5 / 13.7 / 13.7; phrase_3 11.7 / 15.5 / 18.2; drone 17.6 / 23.5 / 24.8; whirl 66.2 / 66.8 / 69.0; chord 16.4 / 19.0 / 22.7; chord_2 20.1 / 23.3 / 26.0; echo 15.4 / 20.5 / 21.8; hush 16.0 / 17.3 / 16.7.
- dead bones: blows 3 % in the clip, 1 to 14 % in both versions; stand 3 / 9 / 8.
- snap: unchanged in all blows but phrase (6 to 7) and phrase_3 (7 to 11); chord's 42 at frame 44 is the clip's own strike. Heavy wounds 5 to 14. Dodge 37 (sole3@14, the engine's pour) in both.
- feet slid 0.00 m throughout.
- heavy from the front, the game's pixels, place soon / whole body at most, first version then now: neck_a 7.2/9.1, 13.9/13.5; neck_b 9.8/2.7, 40.6/17.0; flute_a 26.9/2.1, 38.5/4.4; flute_b 23.2/2.4, 52.4/5.3; paw_a 18.6/1.8, 14.8/3.6; paw_b 10.8/2.3, 30.4/5.7; mass 2.5/5.3, 3.5/13.4. @1 neck_b 6.5/3.7, 13.4/9.6.

## What still falls short
- mass: the struck place itself moves 2.4 px (light) and 3.5 (heavy) from the front, under the 5 asked for (6.5 from its left, heavy); the two necks tell it instead.
- Most wounds read only from about frame 7 on; the first frames are small.
- neck_a: the lowest paw is still some 30 cm off its flute for a few frames of a heavy blow (34 at most; it was 193). Going back is as the clip has it (15.5 % both), and coming round on the spot is as in the first version: I gave neither anything. paw_b: the folded upper arm reads broad and flat from the front (15-62).
- The death's last frames are as the clip has them; with the taller `sole.high` its heap stands a little wider as it is drawn thin (28-50).

## Engine or model, not mended here
- Step aside: 3 m in 14 frames with the last lobe left behind and the first put out at once (`POURS.trails/leads` in src/data/motion/soleTuning.ts) still draws the foot to some 3.5 m at frames 5-9. It is better as a slope than as a board, but long for a body 1.2 m across. A limit on that length by the body's own width would mend it: `node tools/motion_strips.mjs d.png daemon_pipers 'dodge#0-26' -- shoggoth_boss 'dodge#0-26' --view player,front --size 230 --per 9`.
- Second half: at the small sizes the sheet draws, the lip of the second shows spikes like a crown (also in the clips alone: hush 31-38); at 270 px a cell they are gone. I take it for the coarser level of detail, which I did not look into: `node tools/motion_strips.mjs a.png daemon_pipers@1 paw_b:back:heavy --size 180`, then with `#9-50 --size 270 --per 8`. Worth a look in the running game.
- `--was` cannot show a change of `sole`: the skin is hung by the live file for both rows. So in any `--was` sheet of this body the older row wears today's foot.

## Row for docs/BOSS_MOTION.md
| The Daemon Pipers | struck in a neck its flute stood in the sky and the paws hung in the air; neck, flute and paw were answered alike; the heap stood still under both | two breaths in one heap that do not keep time, each neck on its own line, a paw that strays off its hole; from half its life on one breath and one beat; the heap is hauled along and the two dragged after it, still playing | the first chokes and hacks over its flute while the other leans off and plays on; the second gives in the middle and sinks; a flute knocked aside is felt about for, one driven into the lip is blown clear; one paw is snatched away and shaken, the other clutches the harder; a blow in the heap throws both necks together. Later any blow goes through both at once |

## Sheets (all in /tmp/claude-0/s/943920240105/scratchpad/film/daemon_pipers/, all looked at)
final_life.png, final_acts.png, final_blows1.png (first half), final_blows2.png (second half), final_wounds.png, final_wounds1.png (second half), final_wounds_was.png (against the first version, as the player sees it: the best one to open). It does not speak, so there is no speech row. final_life, final_acts, both blows sheets and final_wounds1 were filmed just before the last change (a deeper dent in the heap); only the wounds to the heap differ by it.
