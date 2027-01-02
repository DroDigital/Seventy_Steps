# Read this after BRIEF2.md, BRIEF3.md, BRIEF4.md and BRIEF5.md: the sixth and last mending wave (2027-01-02, from about 08:15 UTC)

($S = /tmp/claude-0/s/094454384426/scratchpad, the repository = /home/user/Seventy_Steps.) Where this differs from the older briefs, this wins.

- The container was started anew at 08:03 UTC. Servers up: 5174 = the old game, 5175 = the photo studio of the new one. Nothing of the leader's is dressing or photographing now: the machine is shared only by the five helpers of this wave.
- **The leader is in the middle of a git merge in this same working tree.** So: no git command that changes anything (no add, commit, checkout, stash, reset, merge), and no edits but to these files of the creatures of your lane:
  `tools/creatures/mends/<file>.py`, `tools/creatures/creatures/<id>_wear.py`, `tools/creatures/creatures/<id>_paint.py`. Shared tools (`tools/creatures/wear*.py`) are the leader's: say what ought to change.
  Write a file whole beside itself and move it over the old one (`os.replace`, same mode), never in place: other jobs may be reading it.
- One new lesson about mends: one that tells hair (or cloth) by colour alone takes the generator's own shaded, greyed skin for it. Tell it by place as well.
- New in the dressing tool since the last wave: bones named in a `_wear.py`'s `HANDMADE = ('name', …)` hang things of their own stuff (a sword, a stone): what is painted in code there keeps its painter's colours and is not dyed toward its neighbours.
  Triangles any place of which is set aside (`but_for`) are wholly the painter's; shells of one kind no longer share what is painted on one of them; no texel is left black because nothing was found there.
- To look unlit: `cd /tmp; python3 -I $S/work/see.py <out.png> --views=0,40,180 --h 600 [--box=x0,x1,y0,y1 in shares of the height] <asset> old:<asset>` (also `orig:<piece>` as it came, `mend:<piece>` with the mend as it stands in the file, no dressing needed). Views that begin with a minus: `--views=-40,0`.
  Who is seen at a pixel: `$S/work/pick.py <asset> <yaw> <box> <h> <px,py>`; which original tells a place: `$S/work/whose.py <creature> - <x,y,z>`.
- To dress (once, when settled unlit): `cd /tmp; nice -n 10 $S/work/dslot.sh python3 -I $S/work/wear_quick.py <id> --from $S/bare --out $S/work/y_out_<id>` and look at it with `TEX=$S/work/y_out_<id>/textures python3 -I $S/work/see.py … $S/work/y_out_<id>/<id>.s7m old:<id>`.
  If it is good put it in place: `mv $S/work/y_out_<id>/textures/*.jpg /home/user/Seventy_Steps/public/creatures/textures/ && mv $S/work/y_out_<id>/<id>.s7m $S/worn/<id>.s7m` (only then the photo studio wears it), and append the tool's last line to `$S/work/run_q4.log` as `HH:MM <seconds>s <line>`.
- To see it in the game: `python3 $S/work/shoot.py <spec>…` (moon and lantern; old over new composed in `$S/packs/<spec with - for :>_game.png`, `_play.png`). If a picture of the old game is missing: `python3 $S/work/gal.py old <spec>`.
- Commands that take more than a minute go to the background; split what can be split; at most one dressing and one photographing of yours at a time.
- Write `$S/agents/<lane>/notes.md` as you go. Mend what a player would see and what breaks the tale's words; leave nits and name them. Three rounds are enough for anything. Quote only words that stand in the creature's sheet `docs/creature_models/<id>.md`.
