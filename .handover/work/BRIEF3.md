# Read this after BRIEF2.md: the third wave of mending (2026-12-28, from about 17:35 UTC)

Judges have looked at your creatures in the running game, old beside new, by moon and by lantern; a sceptic with fresh eyes has checked each fault. What they found stands in
`$S/work/faults/<spec with - for :>.md` ($S = /tmp/claude-0/s/094454384426/scratchpad): READ IT FIRST for each creature. Mend every fault the sceptic says holds as `must` or `should`; a `nit` only where the file is
open anyway and it costs little; what the sceptic refuses, leave. Where judge and sceptic differ in how to mend it, the sceptic has looked twice: begin with theirs.
The cure is what matters, not the wording: when the pictures from the game say that something else does it better, do that, and say why.

## What is settled, and what is new since BRIEF2.md
- The light on bodies in pictures is settled in `src/data/creatureFx.ts` (`PICTURE_LIGHT`) and is not touched again: a creature that falls short in it is cured by a mend of its picture. How it works: the picture's colour
  (display sRGB) is lit; its brightest places get up to 24 % more; and where the strongest of the three channels passes 0.66 the whole colour is pressed down with it. So a white that leans to blue loses its light by
  the blue channel: take the blue out and lift the middle tones rather than the tops. The moon lays its own blue on what is blue already. By lantern everything warms and brightens: a saturated eye goes to neon.
- Options in `<id>_wear.py` (read `tools/creatures/wear.py`, `wear_lit.py`, `wear_skins.py`, `wear_bodies.py`): `SHOWN`, `REPAINTED`, `WHOLLY`, `EYES`, `DROPPED`, `LIT`, `KEPT`, `MATCHED`, `COAT`, `EYED`, `HANDMADE`, and `laid(mod, sk)`.
  THESE NAMES ARE TAKEN: a list of your own must not bear one of them (call it `PLACES`, `BALLS` ...). New: `HANDMADE = ('sword',)` names the bones that carry what the repository's code made (a stone, a jar, a tongue): nothing on
  them wears a generator's picture, though a fist closed about them lies nearest. `EYED = [(x, y, z), ...]`: places where the nearest level is cut as finely as about the eyes.
- In a mend (`tools/creatures/wear_retouch.py`, class `Picture`): `covered(on, kind, way, wide=..., even=...)` lays matter from another place of a generator's picture over a place, turned to fit, without smearing (`light, colour = p.covered(...)`,
  then `p.over(light, colour, where)`): it is better than `taken` wherever the shape differs. A kind is `(piece, degrees toward its left, (x0, x1, y0, y1) as shares of its height, lie degrees)`; see how it looks with
  `cd /tmp; python3 -I /home/user/Seventy_Steps/tools/creatures/wear_swatch.py <out.png> <piece> <view> <x0,x1,y0,y1>`. To bring a dark or pale place to a colour: light FIRST, then `dye`. Good neighbours to copy the manner from: `mends/ghatanothoa.py`
  (light evened over a body the generator lit from one side; painted eyes covered with hide), `mends/hastur.py`, `mends/wamp.py`, `mends/other_gods.py`.
- A painter that says which triangles are the ones its code added must ask `surf.last >= -N` (how far from the end of the shipped level), never `surf.tri >= len(lod['tris']) - N`.
- New measures (seconds each): `cd /tmp; python3 -I $S/work/shards.py <asset>`: shards of another colour in a dressed body's skin, the worst with their places; `python3 -I $S/work/torn_edges.py <asset>`: torn edges between pieces;
  `python3 $S/work/bright.py <spec>` after photographing: how bright the creature stands in the game, old against new, by moon and lantern (50, 90 and 99 % of its pixels). A creature should not be darker than the old one in its highlights.
- `python3 $S/work/shoot.py <spec>` photographs from ahead, from a quarter behind, from behind and at the distance of play (`_game.png` and `_play.png` in `$S/packs`). The studio's place is lit as before for old and new alike.
- Shared pieces: a picture worn by two creatures is mended once (`grep -rn "'<piece>'" tools/creatures/mends tools/creatures/creatures tools/creatures/wear_bodies.py`); look at both.

## What the author will ask of each creature
1. As much to see as on the old one, and highlights as bright. 2. Found in the dark as well as the old one: outline, eyes, the limbs that strike. 3. True to the tale's words. 4. One body, one look. 5. No shard, seam, smear or blocky place that a player would notice.
6. It is still the generator's own picture, not repainted: change the least that does it.

When a creature is done: dressed with the last state of its files, photographed after that, `bright.py` read, pictures opened and judged. Then your notes, then the next one.
