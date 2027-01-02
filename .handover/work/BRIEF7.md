# Read this after BRIEF2.md to BRIEF6.md: the seventh mending wave (2027-01-02, from about 09:15 UTC)

($S = /tmp/claude-0/s/094454384426/scratchpad, the repository = /home/user/Seventy_Steps.) Where this differs from the older briefs, this wins.

- The merge with today's `main` is done and pushed. Still: no git command that changes anything. Edit only what your task names.
- **Photographs are taken in the merged game now** (port 5177, `/home/user/test_copy`; today's `main` as the old one: 5176, `/home/user/before_copy`): `python3 $S/work/shoot2.py <spec> …` writes `$S/packs2/<spec with - for :>.png`, old left of new,
  first row moon and lantern ahead, second row both at the distance of play; the single photographs (ahead, aslant behind, behind, play) in `$S/gal2/new` and `$S/gal2/old`. Give several specs in one call. Do not use 5174, 5175, `shoot.py` or `$S/packs`: they show the old light.
- The machine is busy (four cores, load above 12): a command that dresses or photographs goes to the background, one of each kind of yours at a time; `dslot.sh` and `slot.sh` make you wait your turn. Do the looking and the writing meanwhile. Settle everything unlit first (`see.py … mend:<piece>` needs no dressing), dress once, photograph once.
- Dressing and putting in place: as in BRIEF6.md (`--out $S/work/z_out_<id>`). When a creature of yours is settled (also when nothing was changed), take its name out of `$S/work/held7.txt`:
  `flock $S/work/held7.lock sed -i '/^<id>$/d' $S/work/held7.txt`. The leader's photographers and dressers wait for that. A creature of your lane that you leave unchanged and that stands in no other list still has to be dressed once more with the tool as it is now
  (small triangles that cross a feature are held place by place since 08:45) if it is one of: deep_one, dagon_priest, tritons, gyaa_yothn, ghast, the_outsider, nyarlathotep_eldritch, venusian_man_lizard, martense_degenerate, nug, bokrug, ym_bhi, serpent_man.
- A mend answers to the tale or the sheet, or cures what looks worse than the old game side by side. What your task tells you was seen in unlit pictures by helpers who read the sheets, not in the game: look for yourself first, and say so if it is no fault. What the generator modelled cannot be changed by a mend (a picture is all we touch); what its picture
  shows can be laid over with the creature's own matter from beside it (`Picture.covered`, `healed`, `taken` in `wear_retouch.py`; `wear_swatch.py`).
- After a change, set right the last section of the creature's sheet (`docs/creature_models/<id>.md`, "## The generator's own pictures, worn unbaked (2026-12-28)"): only below the paragraph that begins "How it is done, and what a change to the body needs:"; what stands above it in that section a script writes from the mend's own docstring, so the docstring must say what was done and quote the words it follows.
- `$S/agents/<lane>/notes.md` as you go.
