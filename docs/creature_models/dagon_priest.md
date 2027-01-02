# The priest of the Esoteric Order of Dagon

Phase 9 on paper (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 9 on paper: Innsmouth"), built the same day (below: "How it
was made"). A standard enemy of Innsmouth (`src/data/entities/lesser.ts`, `caster`), met one at a time in the realm's table,
in Y'ha-nthlei, at its places, and at the head of the tide procession; it summons the Deep One. Nothing here changes a
number in the game; the moveset below is the one it was built with (`src/data/foeMovesLesser.ts`, §10). Its blows are named
`order_*`: `priest_*` is the Leng high priest's.

## The tale's words

"The Shadow over Innsmouth" (1936), checked by a script against the text. The narrator sees the priest first in the doorway of the
church basement:

> "clad in some peculiar vestments"; "the tall tiara he wore"; "the indeterminate face and robed, shambling form beneath it"; "that
> strangely diademmed priest"; and at the last, "that humped, tiaraed priest in the black church basement".

In the flight from the town, the Order's men on the road: "one figure was strangely robed, and unmistakably surmounted by a tall
tiara"; "Two of the figures I glimpsed were in voluminous robes, and one wore a peaked diadem which glistened whitely in the
moonlight"; "it seemed to me the creature was almost hopping"; "robed and tiaraed—seemed to progress in an almost hopping fashion".
Of the Order: "some of them had tall tiaras of that nameless whitish-gold metal". The tiara itself, as the narrator saw its like in
the historical society:

> "It was tall in front, and with a very large and curiously irregular periphery, as if designed for a head of almost freakishly
> elliptical outline." "The material seemed to be predominantly gold, though a weird lighter lustrousness hinted at some strange
> alloy". Its patterns: "some simply geometrical, and some plainly marine—chased or moulded in high relief".

What the Order does, Zadok: "the haowlin' night arter night from the churches an' Order o' Dagon Hall"; and how Obed Marsh called the
things up, with "a funny kind o' thingumajig made aout o' lead or something, that he said ud bring up the fish things from any place
in the water whar they might be a nest o' 'em. The idee was to drop it daown with the right kind o' prayers an' sech."

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "robed, shambling form"; "humped"; "almost hopping" | "a tall figure" | a humped, stooping fish-frog under the robes, kin to the Deep One; it hops |
| its face | "the indeterminate face" | the hood's shadow | the Deep One's head, seen dimly under the tiara's brim: the bulging lidless eyes, the wide mouth |
| its robes | "peculiar vestments"; "voluminous robes" | "a heavy grey-brown robe with a long dark stole down the front" | voluminous vestments to the ground, in the frames' grey-brown with the dark stole (the tale gives no colour) |
| its head | "the tall tiara he wore"; "a peaked diadem which glistened whitely" | "a tall pointed, fish-like hood" | **the tiara, not a hood**: tall in front, its rim irregular and too wide for a man's head, whitish gold, chased with geometric and sea patterns |
| its hands | (none named) | "the hands hang at the sides" | webbed paws out of the wide sleeves, the Deep One's |
| its field note | (the game's words) "The Order's priests wear the tiara from the church on New Church Green and chant from behind a screen of others. Kill the singer and the song goes on." | | kept: it agrees with the tale |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): robed at a sprite scale of 2.3: 2.07 m tall, 0.46 m in radius; the tiara's peak
at the top, the humped body under it about 1.75 m.

**Body plan**: jointed, on the biped kit with the hop; the robes skinned to the legs and folding at the knee as Keziah Mason's skirts;
the tiara rigid on the head; the stole on two bones of its own. The skeleton fitted to the generated body by hand.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR` | parts | the paws out of the sleeves | `order_paw` (right), `order_sleeves` (both), the call (the lead charm in the right) |
| `palmL`, `palmR`, `clawR` | anchors | | the strikes; the charm's drop |
| `tiara` | part, rigid | on the head | `order_bow` strikes with its peak (`tiaraTip` anchor) |
| `feet`, `hem` | parts | | `order_hop` lands on them |
| `mouth`, `jaw` | anchor, part | | the chant, the prayers |
| `charm` | prop part | hung at the right wrist | the call |

## Its moveset

It cast the library's bolt, summons and roar (0.9 of power, and the Deep One it calls). The tale gives it no blow of the body at all:
what it gives is the robes, the tiara, the hop, the howling and the lead charm dropped with prayers. So its close blows are invented,
and light: it keeps its distance as a caster (5 to 10 m) and strikes close only at one who comes in.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `order_paw` | `sweep` | quick blow | a webbed paw swept out of the sleeve | about 0.5 | invented |
| `order_hop` | `slam` | heavy blow | a humped hop onto the prey, the robes flung out | about 0.9 | "almost hopping" |
| `order_sleeves`, then `order_bow` | `combo`, then `combo_3` | chain of two | both robed arms flung down over the prey, then a deep bow that drives the tiara's peak into it | about 0.45, then 0.65 | invented, on "the tall tiara he wore" |
| `order_call` | `summon`, with sanity | from afar; brings the Deep One | it lets the lead charm fall from its paw to the ground and prays over it; a Deep One comes up where it falls | sanity about 0.3; the summons | "drop it daown with the right kind o' prayers an' sech" |
| `order_chant` | `roar` | on the mind, from afar | the Order's howling, its head thrown back, the tiara catching the light | sanity about 0.6 | "the haowlin' night arter night" |
| `order_rite` | `great_mark` (light) | from afar | the sea rises under the prey's feet where it points: one mark, late | about 0.6 | invented (the Order's rite at the water); replaces the old bolt |

- **Its budget**: about 3.1 of power where it had 0.9 and a summons, held by `tests/foeAfar.test.ts` (one priest, not a pack).
- **The summons in an own set**: `tests/foeMovesets.test.ts` takes a standard enemy's own blows to be close or from afar, and a
  summons is neither; a summons that also takes the mind (its prayers heard) is from afar (`fromAfar` in `data/foePace.ts`). If the
  engine cannot carry both on one blow, the test's list must name the priest's summons when it is built (the author's).
  `tests/foeFx.test.ts` rigs the priest's old `projectile`, `summon` and `roar`; it follows the new ids when built.
- **How it chooses** (`caster`): the call, the chant and the rite from 5 to 10 m, each in its turn; the paw, the hop and the chain
  only within 2 m; never twice running.
- **Its tells**: the paw's sleeve drawn back; the hop's crouch; the sleeves raised high; the charm swung out on its cord; the chant's
  head thrown back; the rite's pointing paw.

## Invented, fitting (the author's rule of 2026-12-07)

1. **Its body under the robes** as the Deep One's (the tale: "humped", "indeterminate face", "almost hopping"); the webbed paws.
2. **The robes' colours and the stole**, the frames', where the tale gives none.
3. **Every close blow**: the paw, the sleeves, the bow with the tiara.
4. **The rite**: the sea rising under the feet.
5. **The lead charm's look**: a rough lead weight on a cord, cast with signs (the tale: "a funny kind o' thingumajig made aout o' lead").
6. **Its motion**: the hop, the bowing, the chant's sway.

## Tripo

**Recommended: yes**, textured, the tiara generated with the body and then cut out by hand to ride its own rigid bone; its skin kept
to the kin's palette where it shows. The prompt (key `s9-priest-a-<date>`):

> A priest of the Esoteric Order of Dagon from H. P. Lovecraft's "The Shadow over Innsmouth", full body, standing in a symmetric
> A-pose, arms held away from the body. A humped, stooping fish-frog creature in voluminous heavy grey-brown vestments that reach the
> ground, a long dark stole down the front, wide sleeves; long webbed greyish-green paws out of the sleeves. On its head a tall tiara
> of whitish gold, tall in front, with a very large and curiously irregular rim made for a freakishly elliptical head, chased in high
> relief with geometric and marine patterns. Under the tiara an indeterminate fish's face, dim: bulging lidless eyes that never close,
> a wide mouth. Grim realistic dark horror, not cartoon, not cute.

Negative prompt: `hood, cowl, mask, staff, sceptre, armor, spiked crown, halo, wings, tail, tentacles, cartoon, cute, toy, smiling,
friendly, base, pedestal`

## How it was made (Phase 9, 2026-12-07)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above exactly; then a biped rig): one
generation and one rig, no second take.

- `s7-dagon_priest-a-20261207` (task `01a25126-5c03-775c-a07e-43dd517085f8`): **chosen.** A humped, stooping robed body to the ground,
  wide sleeves with the webbed paws out of them, a long dark stole, and the tall tiara chased in relief; the face dim under it.
- Its rig: `s7-dagon_priest-a-rig-20261207` (task `01a25129-1b8f-7f2c-a209-9efcb7e7738e`). (The keys carry the brief's `s7-` and
  the creature's id, not the sheet's `s9-priest-a-<date>`.)

![the one candidate as Tripo made it: front, sides, back](dagon_priest_candidate.png)

**Changes by hand**:

1. **The skeleton** read from Tripo's rig into the biped kit (`J`, `tripo.Body.frame`), the skin Tripo's weights; the jaw (the hinge
   behind the mouth's corner, the chin under the snout) and the **tiara** on a rigid bone of its own on the head (its band and peak:
   `tiaraTip`), both added by hand.
2. **The robe**: Tripo bound the skirts to the legs, so a step parted them. They are taken off the legs and hung on the garment's eight
   columns (`drape.py`, as the Black Man's robe), one closed cloth from the hips to the ground that the game solves as cloth
   (`DRAPE`); the stole is Tripo's paint on it, not bones of its own (the sheet asked for two: the cloth carries it).
3. **The legs within the robe** are a man's (thigh 8.5 cm, shin 6.5 cm in radius): what keeps the cloth out (`modelDrape.ts`) and what
   is struck there. Each **forearm's capsule** is the arm within its loose sleeve (13 cm), ending short of the wrist, so a blade at the
   wrist takes the paw.
4. **The lead charm** on its cord from the right paw (`dagon_priest_charm.py`, 86 triangles: the cord and the lump): a rough lump of
   cast lead, a little out of round, rigid on a bone of its own that swings on a chain and hangs from the paw whichever way it turns;
   the call lets it go (`let_go`, `free`: the bone carried from the paw by an offset of its own while it is down).
5. **The page**: the robes brought to the frames' colours (decided, point 14: the sprite's dull `sea` grey-green over
   Tripo's grey-brown, its folds and the darker stole kept by their brightness); the skin where it shows (snout, paws)
   brought to the kin's greyish-green (`tripo_paint.kin`); the face under the tiara darkened ("indeterminate"); the bulging
   eyes filmed pale with no pupil; the tiara's near-white brought to a pale gold (under the lantern it shone like a lamp).
   Overtaken by the last section: of all this only the tiara's gold is still put right.
6. **The mesh**: Tripo's HD body welded and collapsed by our own decimation (`mesh_ops.decimate`) to the standard budget.

**Numbers**: 4,966 / 2,500 / 1,150 triangles over three levels; 47 bones (the 16 of the robe's columns among them); a 256 px page, 66
texels to the metre, 44% of it used, no triangle stretched past 1.82 of the median; 416,092 bytes; 17 clips. Its hurt shape is baked
from the model (`node tools/creatures/hurt_bake.mjs dagon_priest`: 44 capsules, 12 clips).

## Clips

`idle` (300 frames: it breathes, the humped trunk swaying, the charm on its cord), `walk` (short steps that are nearly hops, both feet
leaving almost together, the trunk bobbing), `run`, `turn`, four hurts, `stagger` (thrown back, the tiara rocking, the paws flung up),
`death` (it reels, sinks onto its knees in its robes and falls forward on its face, the tiara striking the ground first), and its seven
blows. `guardBreak` and `parried` play `stagger`, `evade` plays `run` (`BORROWS`). The robe is cloth in the game; the clips keep every
leg within it (`tests/modelDrapeBuilt.test.ts`), and nothing of the body through itself on any frame (`selfhit.py`).

## Its blows (as built; the moveset's numbers, frames from `export_data.mjs`)

| move | frames | strikes on | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `order_paw` | 45 | 18 to 23 | reach 1.2 m, radius 0.41 m, arc 50..-30 | `clawR`, `palmR` | 2 cm inside |
| `order_hop` | 69 | 30 to 35, carried 24 to 35 | reach 1.2 m, radius 0.65 m | palms, `hemF`, `belly` | 34 cm inside |
| `order_sleeves` | 36 | 22 to 28 | reach 1.14 m, radius 0.52 m, arc 40..-40 | palms, claws | 30 cm inside |
| `order_bow` | 67 | 26 to 31 | reach 1.09 m, radius 0.54 m | `tiaraTip`, `crown` | 8 cm outside (15 allowed): the peak driven down at the sphere's near edge |
| `order_call` | 83 | the summons and its sanity on 48 | a Deep One summoned, and sanity about it (10.9 m) | (the charm, `palmR`) | the charm let go on 36, on the ground by 48, taken up 60 to 76 |
| `order_chant` | 106 | sanity 46 to 76 | about it, 10.9 m | (`mouth`) | none |
| `order_rite` | 85 | marks on 44, it rises 50 frames later | one mark of 1.46 m under the prey | (the pointing paw) | none |

The hop's performer (`by`) is the `robe` part: the sheet's "feet" are no part a test can name as a pair (`footL`/`footR` are under
the cloth, and the plural rule reads `feet` as `feetL`), and it lands on its hem. Its paws rise forward at an even pace over the four
frames it leaves the ground (a smooth ease turned the forearms 61° in a frame; the charm on its cord, keyed as hanging, followed the
paw's turn 67° in a frame before): no bone turns more than 51° a frame now (`tests/creatureModels.test.ts` allows 60).

## Invented in the build (to the list above)

7. **The charm's hanging** on a short cord from the right paw, swung out by the call and let go: it falls as a weight falls (from rest,
   12 frames from the bowed paw to the ground), topples on its side away from the body and lies there through the prayer; then the
   priest stoops to it and takes it up by its cord (drawn upright over the lump, then lifted with the paw). (Quick fixes, 2026-12-07:
   before, it was lowered on its cord and rose again with the paw, never let go.)
8. **The tiara's gold** held darker than Tripo's near-white, its lustre left in the relief; the robes' grey-green a tint of the
   frames' palette laid over Tripo's folds (until 2026-12-28: they are Tripo's own grey-brown now).
9. **The staging of every blow, rite and fall** as listed in the clips above.

## Proof

`build.py dagon_priest`: seams clean, every clip clear of itself. `check.py dagon_priest`: clean (three notes: `guardBreak`, `parried`
and `evade` borrow). `hurt_bake.mjs --check`: current. In the game (`creature_shots.mjs`, the model on the left, its old sprite on the
right, the investigator in frame):

![by the arena's moon: front, three quarters, left, back, right, three quarters behind](dagon_priest_turn_moon.png)

![by the investigator's lantern, the same six](dagon_priest_turn_lantern.png)

![its blows at the frames they strike on, the fight's volumes drawn (red: the blow's hit sphere; amber: its parts; green: where it is wounded): paw, hop, sleeves, bow, call, chant, rite, row by row](dagon_priest_strike.png)

(The hop's row and the call's were taken again after the quick fixes of 2026-12-07; the call's row is its frames 42, 48 and 64: the
charm falling, on the ground as the Deep One comes, and taken up.)

![in motion: its walk, frame by frame](dagon_priest_acts.png)

Passes of looking: (1) **Under the moon**: a humped figure in a long robe that falls to the ground, the sleeves loose and the paws
out of them held forward, the tall tiara on a fish-frog head thrust out from the hump; the hump and the crooked carriage are the
tale's "humped" priest, the robe hides the legs as the tale's "robed" figure does. The arena's palette (the post pass) carries the sea
grey-green of the robe to violet and the gold of the tiara to green under its moon, as it carries the frames' green sprite beside it;
by the lantern both come back. The paint was changed once after the first pass: the tiara was nearly white and read as a light, the
robe a dead grey; now the robe is in the frames' sea grey-green (point 14) and the tiara a pale, old gold. (2) **By the lantern**: the
robe a cold grey-green, its folds deep, the paws pale; the tiara gold and the brightest thing about it, as the tale has it catch the
light. (3) **The blows with the fight's volumes**: the paw and the sleeves reach the sphere's edge from the sleeve, the hop lands in its
low sphere, the bow brings the tiara down into it, the call raises a Deep One beside it (this phase's model), the chant and the rite
are the raised paw with no sphere; the robe's cloth stays clear of the legs within it; nothing through its body. (4) **In motion**:
the walk is a slow, rolling glide, the hem swinging, the paws carried before it: a celebrant, not a fighter. Frightening? The
silhouette is: the hump, the tiara and the forward head, seen across the dark. Close by, the face is the Deep One's, and that is the
tale's horror (the narrator's "some unknown loathsomeness"). (Seen on the page of that day; the robe's sea grey-green is gone since
2026-12-28.)

## What I could not judge

- **The stole.** The frames give the robe a red stole down its front; here it is paint on the cloth, dark and faint, not a part on
  bones of its own; it barely reads.
- **The tiara's gold** may be too yellow by the lantern; it was too white before. Since 2026-12-28 it is set in
  `tools/creatures/mends/dagon_priest.py` (`GOLD`).
- **The robe as a drape** replaces the sheet's "skinned to the legs": the legs are a man's capsules within the cloth (what keeps the
  cloth out, `modelDrape.ts`), so the robe never takes the legs' shape.
- **The charm let go** is small at the game's distance: a dark lump on the ground before the hem. In the game its swinging chain stands
  aside while the clip carries it (`render/models/modelPose.ts`: a chain bone with an offset of its own is the clip's); a call cut short
  by a blow brings it back to the paw over the blend. Seen in stills and frame strips, not in a played fight.
- **Motion in play**: frame strips and stills only, no played fight.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`dagon_priest`, 2048 px a side), on one sheet of 2048 × 2232: 731
texels to the metre where the baked page had 70. The few triangles that no cut could put right, 1 % of its surface, wear a picture sampled anew from the
original's own colours (`dagon_priest_laid.jpg`). Cut along the picture's islands, its three levels have 9,880 / 4,794 / 2,252 triangles (they had 4,966 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 809 kB (was 416). Put right on the generator's own picture, at its full size
and no further than this (`tools/creatures/mends/dagon_priest.py`): “some of them had tall tiaras of that nameless whitish-gold metal”; “The material seemed
to be predominantly gold, though a weird lighter lustrousness hinted at some strange alloy” (The Shadow over Innsmouth). The rim and the chased figures came
gold and the ground they stand on a white enamel: all of it is the one pale metal, the ground paler than the rest, every light on it as it was, and what lies
deep between the figures a little deeper, so that they are seen on its lit half too. The brow under it stays green.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Of the painter's work only the lead charm and its cord are still seen. The robes are the generator's own grey-brown, the
stole in them hardly darker than the cloth about it, and the skin its own green. The eyes are dark with a wet gleam, no longer filmed, and
are lit a little of themselves (`LIT` in `dagon_priest_wear.py`); the wet light its painter had laid on the filmed ones is dropped, for it stood above them as a
white fleck on the brow. The gold ends where the tiara does, higher before than behind, and leaves the brow green.
