## What changes in the game

Every enemy, horror and ally made with Tripo now wears **the picture Tripo made for it**, at its full 2048 × 2048, on that picture's own layout. Before, each wore a small palette page baked from it (256 or 1,024 texels a side for most). The game's retro filter does the rest, as the author asked. The investigator, the co-op companion and the townspeople wear theirs too.

- **Creatures**: 60–100 texels to the metre on an ordinary enemy before (22 to 355 over all of them), 350–1,100 on most bodies now. Shape, bones, clips and hurt shapes are the ones that shipped, but for two bodies built anew from their own Tripo parts, the Elder Thing (the better parts of its *two* generations) and the Gnoph-keh, and the third limb of the thing in Curwen's pit.
- **People**: 709 texels to the metre for the investigator (363 before), 750–1,000 for the townspeople (150–200 before).
- **Against the tales**: where an original contradicted the lore (a grey Cthulhu, a two-eyed horror of Martin's Beach), the picture itself is touched, as little as will do, each time by a small script that quotes the words it follows (`tools/creatures/mends/`).

## Said openly

- What no generator made (ropes, staffs, lids, a torn limb's stump) is painted by the repository's own painters, at up to four times the old grain.
- Long pieces, pieces laid many times on one body, and the triangles no cut could put right wear a picture copied once from the original, in full colour (`<id>_laid.jpg`): a few hundredths of the surface on most bodies, more than half on some horrors.
- Eight creatures never had a Tripo picture; they are painted anew at the same grain. Yog-Sothoth, and four that are only light or mist, stay as they were.
- Cthulhu's wings, feelers, weed and eyes keep the page they had.

## How it works

`tools/creatures/wear.py` dresses a built model; `src/render/models/modelSheet.ts` puts a body's pictures together on the graphics card when it is first needed. The whole of it: `docs/CREATURE_MODELS.md`, "The generator's own picture, worn as it was made".

## What it costs

- **On the disk**: +298 MB in the repository (models 201 → 274 MB, their pictures 207 MB, people 14 → 31 MB); a zipped build about +270 MB (Windows 954 → 1,237, Linux 814 → 1,077).
- **On the graphics card**: a body's picture takes 29 MB in the middle and 90 MB at most (a baked page: 5.6 and 23). One place in the world needs 169 MB in the middle, 568 MB at the most; 447 MB are kept.
- **Triangles**: 12,000 → 21,914 in the middle near, 6,000 → 8,968 past 14 m, 2,800 → 4,116 past 30 m (the same surface, cut along the picture's islands). Shadow maps draw about half the points they did.
- **Frames**: twelve creatures at once in the empty arena cost the game's own work nothing more (15 ms held, 50 to 57 fighting, before and after) and no more draw calls (58); the whole picture has 476,000 triangles for 373,000 with everyday foes, 792,000 for 391,000 with the finest bodies. Drawn in software it takes about a quarter longer; a real graphics card has to be looked at with F3.

## How it was checked

- **Seen in the running game**: every form photographed in the old game and in the new, by moon and by lantern, from ahead, from behind at an angle, from straight behind and at the distance of play. Ninety forms went before judges who had not made them, and sceptics who tried to refute them: 88 better than before, two mixed (Azathoth, Erich Zann), both mended since.
- **Measured**: over @@N@@ forms of the merged game, seen from ahead, the creatures are as bright as before in the middle and in the bright tenth and a little brighter by moon in the brightest hundredth (in the median form 1.00, 1.02 and 1.08 by moon; 1.00 of each by lantern), with a little more contrast (1.07 by moon, 1.03 by lantern).
- **Held against the originals**: each dressed body from 26 sides beside the generator's own. @@FAITHFUL@@
- **Runtime**: arrivals, changes of phase, cut limbs, the journal's bestiary, the menus, a lost graphics card, the packaged game.
- `npm run check`: @@CHECK@@

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01CEft6Wh2sZMJs8cN9nrvoX
