# Read this after BRIEF2.md and BRIEF3.md: the fourth wave of mending (2026-12-28, from about 20:50 UTC)

Three judges have looked at 39 more forms in the running game, old beside new, and three sceptics have checked each fault with their own eyes. What they found stands in `$S/work/faults/<spec with - for :>.md`
($S = /tmp/claude-0/s/094454384426/scratchpad): READ IT FIRST for each creature, the sceptic's part above all: it names the pictures and often corrects the cause or the mend the judge gave. Most of these creatures are far better than
the old ones already: mend what holds, by the least that does it, and leave the rest alone.

## New since BRIEF3.md
- A dressing with `--out` now writes its pictures under `<out>/textures`. `dslot.sh` moves them into the game's folder by itself when you dress with `--out $S/worn` as BRIEF2.md says, so nothing changes for you; if you dress somewhere else to try
  something, the pictures stay there.
- `MATCHED = True` may now stand at the top of a `<id>_wear.py` (the colours its painter gives are left as they are).
- `python3 -I tools/creatures/wear_retouch.py <piece>` now also says which creatures must be dressed again for the mend to be seen on the whole of them. What lies in a `<id>_laid.jpg` (pieces laid many times: table `ANEW` in
  `tools/creatures/wear_bodies.py`) and every second skin's picture (`<piece>_<skin>.jpg`) is made only by a dressing.
- The leader is mending the dressing step itself at the same time, in a copy of the tools: small triangles that wear a wrong place of the picture (shards on the Terrible Old Man's coat, in the cats' fur, Hypnos's cuffs, Charles's cap, Zkauba's mask and
  hat, the clock's side) are the LEADER'S; do not work around them. Every creature will be dressed once more with that better step after you, so what counts from you is the pictures (`mends/`), the painters and the `_wear.py` files.
  Because of that: do not edit any shared tool, and do not rename a function another file calls.
- A mend is written for the eye, but the game has 64 colours and a bright filter: a pale, weakly coloured highlight goes to the palette's cold blue-white, a saturated red to pure red, a dark brown to black. Judge in the game's photographs.
- The photographs of a creature that stands in the way of the camera's training dummy, or on a death screen, are no evidence: photograph again, or take another view, e.g. `cd /tmp; MODELS=$S/worn node $S/work/gallery.mjs $S/agents/<lane>/try 5175 moon,lantern arena front,q34b,back <spec>`
  (through `slot.sh`).
- Times to dress, seconds: hastur 145, umr_at_tawil 60, nasht_kaman_thah 140, charles_le_sorcier 20, hypnos 215, dr_munoz 12, rhan_tegoth 170, bokrug 145, yeb 125, nug 260, other_gods 2900 (!), cthulhu 45, ghatanothoa 1730 (!), mother_hydra 325, yig 215,
  colossus_pyramids 95, daemon_pipers 45, tritons 20, yithian_archivist 260, brown_jenkin 20, rat_swarm 7, zkauba 115, zkauba_eldritch 195, nodens 115. For the two marked ones judge with `see.py mend:<piece>` first, and dress once, in the background.

## How this wave ends
After you a fresh pair of eyes looks at each of your creatures again, tries to prove you wrong, and says what is left. Then the leader dresses everything anew and the author sees it. So be your own strictest judge: old beside new in the game, by both lights.
