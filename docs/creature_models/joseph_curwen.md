# Joseph Curwen

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §22), built on 2026-12-08 (below: "How he was made"). The lord of Providence, the nineteenth horror met
(`src/data/entities/named.ts`, `boss`, standing 30), fought in the laboratory at the end of Curwen's Catacombs
(`src/data/dungeonsWaking.ts`), three phases, the last with `camera_warp`; he calls the reanimated corpse (already modelled). His blows'
data `src/data/bossMovesMiddle.ts`; their review and the decisions are §22 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. His
portrait: "the subject was a spare, well-shaped man with dark-blue coat, embroidered waistcoat, black satin small-clothes, and white
silk stockings, seated in a carved chair"; "When the head came out it was observed to bear a neat Albemarle wig, and to possess a thin,
calm, undistinguished face"; "that lean, pallid visage"; "a slight scar or pit in the smooth brow above the right eye". Alive in
Providence: "the slim, deceptively young-looking figure with its yellow hair and slight stoop". His voice: "his deep, hollow voice".

His craft: "call up the Shape of any dead Ancestour from the Dust"; at the farm, "a great shaft of light shooting into the sky from
some aperture in the roof of that cryptical stone building"; at the end, "a series of cabbalistic motions with his forefingers"; the
Dragon's Head, "Y'AI 'NG'NGAH". His hands, in Hutchinson's letter: "strong Handes and Knife and Pistol"; "nor Acids loth to burne". By
night: "roved abroad as a vampire by night". What answers him: "vague ground rumblings so marked that the candlesticks tottered on the
mantelpiece". His end: "a thin coating of fine bluish-grey dust".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | "a spare, well-shaped man"; "the slim, deceptively young-looking figure"; "slight stoop" | a gentleman | spare and slim, a slight stoop, younger-looking than his years |
| his face | "a thin, calm, undistinguished face"; "that lean, pallid visage"; "a slight scar or pit in the smooth brow above the right eye" | | thin, calm, pallid, undistinguished; the small pit above the right eye |
| his head | "a neat Albemarle wig" | "a white wig", a tricorn | the neat Albemarle wig, powdered white; **no tricorn** (the frames') |
| his dress | "dark-blue coat, embroidered waistcoat, black satin small-clothes, and white silk stockings" | "an olive colonial coat, knee breeches, stockings and buckled shoes" | the portrait's: a dark-blue coat of the 1740s, an embroidered waistcoat, black satin breeches, white silk stockings; buckled shoes kept |
| his hands | "cabbalistic motions with his forefingers" | | slender, the forefingers raised for every working |
| his voice | "his deep, hollow voice" | | his recorded lines (unchanged) |
| his end | "a thin coating of fine bluish-grey dust" | | the fall: he greys and falls in to dust |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.38 m in radius. He stands about
1.8 m, stooped a little.

**Body plan**: jointed, on the biped kit; the coat's skirts cloth on chains of their own.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `fingerL`, `fingerR` | anchors | the forefingers' tips | `curwen_formula`, `curwen_fan`, `_fan_2`, `curwen_echo`, the summons, `curwen_invocation` (raised) |
| `handL`, `handR`, `palmL`, `palmR` | parts, anchors | both hands | `curwen_salts` (re-staged: the flasks of acid), `curwen_scythe` (swept), `curwen_lance` (the arm raised to point) |
| `feet` | part | | `curwen_pyre` (the fire runs from them), `curwen_vaults` (the stamp) |
| `mouth` | anchor | | `curwen_invocation`; his recorded lines |
| `eyeL`, `eyeR`, `scar` | anchors | | the eldritch glow; the scar above the right eye |
| `coat` | cloth | the coat's skirts | his motion; `curwen_rise` (he falls to his salts and stands out of them) |

## His blows (as decided, §22)

- `curwen_formula`, `curwen_fan`, `_fan_2`, `curwen_echo` (kept; the formula's flight invented): from the forefingers.
- `curwen_salts` (re-staged ¶): five flasks of acid thrown high; numbers kept, line rewritten.
- `curwen_pyre` (kept, invented): his forefingers pointed down; the fire runs out from his feet in a cross.
- `curwen_rise`, `curwen_dust` (kept): he falls to his salts and stands up out of them beside you; they blow out.
- `summon` (kept): his forefingers over a heap of salts; a dead man stands.
- `curwen_lance` (kept): the shaft of light comes down where he points.
- `curwen_vaults` (kept): he stamps; the vaults shake and come down at the pillars.
- `curwen_invocation` (kept): "Y'AI 'NG'NGAH", in his deep, hollow voice.
- `curwen_scythe` (kept, invented): the shaft split in two, swept with both arms.
- `camera_warp` (kept). No close blow added.

## Invented, fitting (the author's rule of 2026-12-07)

1. **The formula's flight**: the bolts, fans, echo and beams from his forefingers (the formula and the motions are the tale's).
2. **The fire** that runs from his feet.
3. **The flasks of acid** thrown.
4. **His coat's cut** beyond the portrait's words (the 1740s'), the buckled shoes; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation. The prompt (to be sent
exactly; key `s10-joseph-curwen-a-<date>`):

> Joseph Curwen, the Providence necromancer of the 1740s from H. P. Lovecraft's "The Case of Charles Dexter Ward", as in his portrait,
> full body, standing in a symmetric A-pose, arms held away from the body, both forefingers slightly raised. A spare, well-shaped, slim
> man with a slight stoop, deceptively young-looking: a thin, calm, undistinguished, lean pallid face, a small scar or pit in the
> smooth brow above the right eye, wearing a neat powdered white Albemarle wig. Dressed in a dark-blue long coat of the 1740s, an
> embroidered waistcoat, black satin knee breeches, white silk stockings and black buckled shoes. Grim realistic horror portrait, not
> cartoon.

Negative prompt: `cartoon, tricorn, hat, olive coat, green coat, red coat, pirate, sword, pistol, cape, wizard robe, staff, wand,
magic glow, beard, smiling, armor, base, pedestal`

## How he was made

**The prompt** (Tripo text to model, family `hd`, `v3.5-20261108`, textured (standard), face limit 150,000; idempotency key
`s10-joseph_curwen-a-20261208` (the id's underscore, not the sheet's hyphen), task `01a25438-bae0-7989-8a37-14322fff656c`), exactly the
sheet's prompt and negative prompt above.

**The candidate**: one generation, kept. A slim, pallid man of no age under a powdered white wig, the face thin, calm and cold; a long
dark-blue coat of the 1740s with its buttons and turned cuffs over an embroidered dark waistcoat, a white collar and a black
neckcloth; black satin breeches, white stockings and black shoes; the arms out straight (a T-pose, not the A-pose asked); the pit
painted over the left eye. Nothing comic in it. **Rigged** by Tripo as a biped (key
`s10-joseph_curwen-a-rig-20261208`, task `01a2543c-f6f1-7792-9c44-682fab2250e1`). Two Tripo tasks in all.

![the candidate as downloaded: front, left, back, the face (no game light)](joseph_curwen_candidate.png)

**What I changed by hand** (the body itself is Tripo's, decimated by our own welded decimation to 14,000 / 6,800 / 3,000 triangles):

1. **The skeleton fitted to the body**: the biped kit's bones where Tripo's rig put its joints (`J` in `joseph_curwen.py`), the skin
   Tripo's weights, and **a jaw** by hand, for his recorded lines and the invocation.
2. **The coat hung as cloth**: Tripo bound the coat's skirts to the legs; they are hung on the garment's columns (`drape.py`, as Simon
   Orne's coat), so the legs stride inside it and the game's cloth swings it; the coat is cloth to the self-hit gate (`CLOTH`).
3. **The pit moved to the right brow**: Tripo painted the "slight scar or pit in the smooth brow" above the **left** eye; the brow's two
   sides are exchanged within a small round about it (`joseph_curwen_paint.py`), so it lies above the right, where the tale has it;
   the `scar` anchor is there.
4. **His pallor**: the face and hands taken from Tripo's living pink toward "that lean, pallid visage". The eyes are left as painted
   (the tale gives them no light). (3 and 4 are done in his picture now, and his eyes burn: the last section.)
5. **His colour is his page's** (`OWN_MATTER`).

## Clips (§8)

Twenty-six, 2,317 frames. **Carried**: `idle` (spare and still, the slight stoop, the face level and calm, the slender hands at his
sides, the forefingers never quite at rest), `walk` (a gentleman's unhurried walk, the coat's skirts swung by his knees), `run`
(lightly, stooped lower, the hands kept near him), `turn`, four hurts. **His own**: `stagger` (pushed up out of his stoop, a hand up
from his side, the face unchanged; `guardBreak` and `parried` borrow it), `death` (the formula turned back on him: he stiffens, both
hands toward his face, and the body gives from the head down, on to his left knee, the right hand to the floor, the head hung: the
treatment greys him to dust from there), `arrive` (his scene bids it at 1.2 s: turned to his table at his left, bowed over it, both
hands on its edge; he turns to you and raises both forefingers before his breast as the voice comes), `phase` (the forefingers
together before him, drawn apart and up, and he looks up as to the shaft of light from the roof), `speak` (his jaw to "his deep, hollow
voice"), and his blows below.

## His blows (as built)

Each on its move's frames from the game (`build/game.json`); what strikes is within 0.15 m of the game's hit sphere on every frame the
blow is open, and what he looses leaves his forefinger or palm where the simulation looses it, on that frame (check.py). No number
changed; `curwen_salts`'s line rewritten (five flasks of acid, "Acids loth to burne", not his salts), and each blow's `by`/`from`
named (`data/bossMovesMiddle.ts`).

| move | frames | when | the game's volume | what strikes or leaves him (`STRIKES`, `LOOSES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `curwen_formula` | 89 | looses on 44 | two bolts 30° apart, 13 m/s | `fingerR` | 1 cm from where the simulation looses them |
| `curwen_fan` | 57 | looses on 46 | five in a 64° fan, 11 m/s | `fingerR` | 1 cm |
| `curwen_fan_2` | 63 | looses on 16 | four more, in the first's gaps | `fingerL` | 1 cm |
| `curwen_echo` | 94 | looses on 40 | two bolts, glancing twice off the walls | `fingerR` | 1 cm |
| `curwen_salts` | 102 | lobs on 46 | five flasks over 80°, pools of 1.1 m | `palmR` | 1 cm |
| `curwen_lance` | 95 | strikes on 48 | the shaft where he points, to 22 m | (`fingerR`, pointing) | none |
| `curwen_scythe` | 136 | sweeps 50 to 94 | two beams back to back, 17 m, arc 70..-70 | (both forefingers, in a line) | none |
| `curwen_pyre` | 98 | marks on 40, they burn 48 later | fire in a cross, 2.2 to 10 m | (the feet) | none |
| `curwen_rise` | 49 | gone on 28, then the dust | up to 30 m | (none) | none |
| `curwen_dust` | 81 | 34 to 40 | 3.4 m about him, at 0.57 m | `footL`, `footR`, `palmL`, `palmR` | inside |
| `curwen_vaults` | 104 | marks on 46 | four falls of 1.2 m at the pillars | (the stamp) | none |
| `curwen_invocation` | 86 | 30 to 46 | the mind, to 14 m | (the mouth) | none |
| `summon` | 81 | calls on 40 | a dead man from the salts | (none) | none |

His hands go up and come down by way of points out at his sides or before him, never straight from his side to his face or from high
to his side: straight, they passed through his breast (the fall, the coming, the fan, the echo, the lance, the flask from the coat's
breast, the pyre, the invocation). While one hand works, the other is held a hand's breadth clear of his thigh, as the trunk turns
after the working. Fallen to his salts (`curwen_rise`, `curwen_dust`), he sinks on his heels with the hands to the floor outside his
knees and the coat's front laid forward over them (its columns keyed, `LAID` in `joseph_curwen_rites.py`): left hanging, the cloth was
caught under his thighs as he rose and they came through it (`tests/modelDrapeBuilt.test.ts`). He flings his arms wide while still low
as the salts blow out, and stands slowly after.

## Invented in the build (to the list above)

5. **The staging of every working, rite and fall** as listed in the clips above: the forefingers' small tracing figures (`cabbala`),
   the flick that looses the fans, the circle before the echo, the arm raised to the roof for the lance, the arms spread in a line for
   the scythe, the flask from the coat's breast thrown underhand, the forefingers stabbed down for the pyre, the stamp.
6. **His coming at 1.2 s of his scene**, at his table.
7. **The coat's front laid over his knees** when he falls to his salts, and his slow rising out of them.

## Proof (§13)

**The build** (`SELFHIT_JOBS=1 python3 -I tools/creatures/build.py joseph_curwen`; triangles, page and bytes: overtaken by the
last section): 14,000 / 6,800 / 3,000 triangles (23,800 over the
three levels), 45 bones (the kit's and the coat's columns), 26 clips, 2,317 frames, the page 1024 px at 332 texels to the metre, a
triangle's density 0.65 to 1.78 of the median, no clip warning; the model `public/creatures/models/joseph_curwen.s7m`, 1,809,896
bytes. **check.py**: clean (86 checks): nothing inside on any clip (the deepest touch 1.4 cm, `hurt_front`; the coat pressed 4.0 cm,
its limit, in the crouch of `curwen_rise` and `curwen_dust`, the breeches' outer faces riding the coat's laid columns a little); the formula, both fans, the echo and the flasks each leave the forefinger or palm 1 cm from where the simulation
looses them; 1.80 m tall in his 1.89 m capsule. **hurt_bake**: 43 capsules, 20 clips, 5,558 keys, 53,473 bytes
(`src/data/hurt/shapes/joseph_curwen.ts`). He is held robed by `tests/modelDrapeBuilt.test.ts`.

Four sides and the quarters beside the sprite, idle, by the moon (`creature_shots.mjs joseph_curwen turn`; the model at the left of
each frame, the sprite at the right): the powdered wig, the pallid face, the dark-blue coat to the knee, the white stockings:

![four sides under the moon](joseph_curwen_turn_moon.png)

By the lantern (`--light lantern`), the investigator in frame:

![four sides by the lantern](joseph_curwen_turn_lantern.png)

Nearer (the front, idle; moon and lantern): the thin, calm, cold face under the wig, the dark eyes, the white collar and black
neckcloth, the coat's buttons:

![nearer, moon and lantern](joseph_curwen_close.png)

His workings at the frame they loose or strike on, the game's volumes drawn (`strike <move> --volumes`; green the capsules he is struck
by): the formula, the fan, the second fan, the echo, the flasks, the lance (pointing), the scythe (the arms in a line), the pyre's
marks (the forefingers stabbed down) and the dust (the arms flung wide in its sphere). The casting's flash hides the hand in the
first five; the bolts leave the forefinger's tip (check.py above):

![his workings](joseph_curwen_strike.png)

His motions (`clip`, from the quarter): the walk; `arrive` (bowed over the table, turned to you, the forefingers raised); `phase` (the
forefingers together, then drawn apart and up, the face up); `death` (stiffened, sagging, down on his left knee, held); the
invocation (the head back, the forefingers high); fallen to his salts (`curwen_rise`); the summons:

![his motions](joseph_curwen_acts.png)

**Looked at twice** (the turns and the nearer crop; then the workings and the motions): he reads as the portrait's man, spare and
upright in the blue coat and the white wig, never comic; the fright is in the stillness of the cold face and in the raised
forefingers, not in the body. The pit over the right brow is a few texels and does not read at the game's resolution, nearer or not;
the eyes are dark in the pallid face under the moon, the wig blown out white by the lantern. (That was the old page: near, the pit is
a dark spot now, and the lantern leaves the wig its locks.)

**What I could not judge**: whether the pit should read at all (a darker texel or two would make it); whether he is frightening
enough to the author as a calm gentleman (the tale's horror of him is that he looks undistinguished); how the coat's skirts lie in
the game's cloth when he kneels to die and falls to his salts.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`joseph_curwen`, 2048 px a side), on one sheet of 2048 × 2080: 938
texels to the metre where the baked page had 353. The few triangles that no cut could put right, 0.2 % of its surface, wear a picture sampled anew from the
original's own colours (`joseph_curwen_laid.jpg`). Cut along the picture's islands, its three levels have 19,378 / 8,224 / 3,600 triangles (they had 14,000 /
6,800 / 3,000); shape, bones, clips and hurt shapes are as they were. The file is 1,248 kB (was 1,809). Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/joseph_curwen.py`): “that lean, pallid visage”, his hands with it: they came a living pink. And “a
slight scar or pit in the smooth brow above the right eye” (The Case of Charles Dexter Ward): it came above the left; it is moved across, and the left brow
grown smooth.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Nothing of him is painted by code: the generator made all of him, and his pallor and the pit are put into its picture. The pit stands over his right eye, a
small dark spot that is seen from near. Where it was, on the left brow, two or three faint grey marks are left. The eyes are the generator's, dark under the
brows and not lit of themselves. What burns in them is the game's, a low amber (`joseph_curwen` in `src/data/eyeLights.ts`).

Skin and wig are a little less white by moon and lantern than the old page had them; the mend raises both for it (`light` in `_joseph_curwen`). Take it
farther there if he is to be paler, face and hands by the same share.
