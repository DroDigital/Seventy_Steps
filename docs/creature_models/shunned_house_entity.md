# The Shunned House Entity

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §20), built 2026-12-08 (below: "How it was made"). A horror of Providence, the eighteenth met
(`src/data/entities/named.ts`, `stationary_horror`, standing 29), fought in the cellar of the Shunned House (`src/data/lairs.ts`); the
cellar's light fails in its second phase (`darkness`). Its blows' data `src/data/bossMovesMiddle.ts`; their review and the decisions
are §20 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Shunned House" (1937), read on hplovecraft.com and checked by a script against that text. What rises from the floor: "Out of the
fungus-ridden earth steamed up a vaporous corpse-light, yellow and diseased, which bubbled and lapped to a gigantic height in vague
outlines half-human and half-monstrous, through which I could see the chimney and fireplace beyond. It was all eyes—wolfish and
mocking—and the rugose insect-like head dissolved at the top to a thin stream of mist which curled putridly about and finally vanished
up the chimney." Seen at its work: "a seething, dimly phosphorescent cloud of fungous loathsomeness, enveloping and dissolving to an
abhorrent plasticity".

What lies under the floor: "a kind of semi-putrid congealed jelly with suggestions of translucency"; "like a mammoth soft blue-white
stovepipe doubled in two, its largest part some two feet in diameter"; "titan elbow". On the floor: "a vague, shifting deposit of mould
or nitre"; "an uncanny resemblance to a doubled-up human figure"; "a kind of thin, yellowish, shimmering exhalation rising from the
nitrous pattern toward the yawning fireplace". The fungi: "white fungous growths"; "slightly phosphorescent". Its harm: something
"sucked his breath" at night; "My breath, my breath!". Its end: "The blinding maelstrom of greenish-yellow vapour"; "a viscous yellow
ichor to ooze from the white fungi"; "harmless greyish powder".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| what is seen | "a vaporous corpse-light, yellow and diseased"; "vague outlines half-human and half-monstrous" | "a pale pink, lumpy, cloud-like mass" | a yellow vapour bubbling and lapping up in a half-human outline, see-through: the cellar is seen through it |
| its eyes | "It was all eyes—wolfish and mocking" | "a single green eye" | many eyes in the vapour, wolfish, set without order; **no single green eye** |
| its head | "the rugose insect-like head dissolved at the top to a thin stream of mist" | | a ridged, insect-like head at the top, dissolving into a thread of mist that curls away up |
| on the floor | "an uncanny resemblance to a doubled-up human figure"; "white fungous growths" | | the whitish nitre in the shape of a doubled-up man, the white fungi about it, faintly glowing |
| under the floor | "like a mammoth soft blue-white stovepipe doubled in two"; "titan elbow" | | the elbow of blue-white jelly, half-translucent, seen only when it heaves up through the earth |
| its harm | something "sucked his breath"; "enveloping and dissolving" | | the vapour envelops; its exhalation drinks breath |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): blob at a sprite scale of 3: 1.69 m tall, 0.84 m in radius (its width is the
fight's, docs/DECISIONS.md round 56). The vapour laps up to about 4 m, to the cellar's beams, far over the capsule (`model.over`); the
elbow rises about 1.5 m out of the floor beside it.

**Body plan**: a `form` (the vapour: the corpse-light, the eyes, the head going to mist) over a `soft` part (the elbow of jelly), with
the nitre's figure and the fungi as a decal and small rigid parts on the floor. All built in code, as the Colour's light and the
Unnamable's body.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `vapour` | form | the corpse-light, its lapping volume | `shunned_mould` (re-staged: it laps out low round it), `shunned_vapour` (the exhalation), the arrival |
| `eyes` | form detail | in the vapour, many | each wind-up opens more of them (the tell); the phase change opens all |
| `head`, `mist` | form detail | the insect-like head, the thread of mist | its idle; the fall (the mist goes last) |
| `elbow` | soft body | under the floor | `shunned_elbow` (re-staged: it heaves up and folds down), `shunned_tremor` (it heaves below) |
| `nitre` | decal | the doubled-up figure on the floor | `shunned_nitre` (it spreads), the arrival |
| `fungi` | rigid parts | the white growths | `shunned_fungus` (they spring and burst); the fall (grey powder) |

## Its blows (as decided, §20)

- `shunned_mould` (re-staged ¶): the vapour laps out round it low over the floor, enveloping; no tendrils.
- `shunned_nitre` (kept): the nitre spreads under you.
- `shunned_elbow` (re-staged ¶): the titan elbow heaves up through the earth and folds down on you.
- `shunned_vapour` (kept): the exhalation rises from the nitre and drifts after you, drinking breath.
- `shunned_fungus` (kept): the white fungi spring up and burst.
- `shunned_tremor` (kept): the buried body heaves; the floor rolls out from it, with the roar.
- `darkness` (kept). Its weakness to fire is reported, not changed (the tale's end is acid).

## Invented, fitting (the author's rule of 2026-12-07)

1. **The elbow rising** through the floor in the fight (the tale finds it by digging).
2. **The vapour's lapping** as its close blow; the floor's heaving as its tremor.
3. **The eyes**: their number and placing, their opening on each wind-up.
4. **Its motion**: the bubbling and lapping, the mist curling, every timing.
5. **The eyes' look** (2026-12-08, the build): narrow almonds lit a pale yellow, a dark slit down each, a dark rim (the tale: "wolfish
   and mocking", no colour); eighteen in three sets of six in the vapour, two on the head; six always open.
6. **The head's form**: a ridged, bulging skull, a mouth plate and two mandibles under it (the tale: "rugose insect-like"); seen a
   little through (0.84), a duller yellow than the vapour about it.
7. **The nitre's figure**: a man lying curled on his right side, the head bowed, the knees drawn up and clasped (the tale: "a
   doubled-up human figure").
8. **Its arrival and fall as keyed**: the column steaming up thin off the figure and lapping up; the elbow heaving once in its pit as
   it dies, the fungi withering, the vapour sinking into the floor, the mist the last of it.

## Tripo

**Recommended: no.** A vapour with the cellar seen through it is a `form`, and the elbow a soft body: both in code, as the Colour and
the Unnamable were. Only if the author overturns this, a prompt for the elbow alone (key `s10-shunned-house-entity-a-<date>`):

> A monstrous buried thing from H. P. Lovecraft's "The Shunned House": a mammoth soft blue-white stovepipe of semi-putrid congealed
> jelly doubled in two like a titan elbow, about two feet thick, half translucent, glistening and sagging, smeared with earth and white
> fungus. Grim realistic horror, not cartoon.

Negative prompt: `face, eyes, mouth, arm, hand, fingers, skin, muscle, bone, metal, pipe joints, glossy plastic, colourful, cartoon,
base, pedestal`

## How it was made (2026-12-08)

In code (`tools/creatures/creatures/shunned_house_entity*.py`; no Tripo). The sheet's plan, a `form` over a `soft` part, is one
model: a `soft` body (the head, the eyes, the elbow, the nitre, the fungi) with a form's **veils** over it, the vapour's ribbons
drawn from the same row of bones on a page of their own (`tools/creatures/formveil.py`, new: the meta's `form`, its `page`, and
`formHit`; `render/models/modelBatch.ts` draws them, `formViews.ts` gives them their light and their mist; `formRibbons.ts`
`hasVeils`). The game had no way to draw a form and a mesh as one body; this is that way, kept small.

- **The vapour** (`shunned_house_entity_vapour.py`): ten licks of corpse-light about a stooped axis (`v1`..`v4`), each a ribbon of
  nine rows from the axis out to the figure's round, uneven at its edge ("bubbled and lapped"), thinning to a tongue above the
  shoulders, the highest behind, to 3.6 m; two vaguer arms let hang (`gropeL`, `gropeR`); six currents over the floor (`creep0`..`5`,
  the one ahead the longest, on a turning bone `lap`); and the thread of mist off the head's crown, curling up over the face to 4.07 m
  (`fume1`..`3`). Each lick has three bones (leaned out from the axis in its own plane, so no lick passes through another), and is
  drawn in toward the axis (`narrow`) no further than its nearest row is from it. Above the shoulders the licks stand out from the
  axis (`chimney`) and leave the mist its own way up between them. 19 ribbons, 142 rows, 246 triangles, on a 256 px page.
- **The head** (`shunned_house_entity_clay.py`): a ridged skull pitched forward, five rugose folds over it, a mouth plate, two mandibles,
  the eye bulges; hidden but where a clip shows it, and every clip shows it at 0.84 (`unseen`: "through which I could see").
- **The elbow** (`shunned_house_entity_clay.py`): two limbs of jelly 0.6 m thick ("some two feet in diameter") joined at a bend 1.3 m
  ahead of the axis, six sags over it; built standing over the ground and carried 1.95 m under it in every clip (`SUNK`), hidden but
  while a clip heaves it up. Four morphs: `quiver` (its ripple, the shader runs it on), `swell`, `spread` (the nitre spread wide),
  `burst` (the fungi's caps; below nothing, withered).
- **The eyes and the nitre** (`shunned_house_entity_bits.py`): eighteen almonds of 36 triangles in three sets (`eyes`, always open;
  `eyes2`, opened by every wind-up; `eyes3`, opened by the phase), two on the head; the nitre a grid laid on the floor in the shape of
  the curled figure, its edge ragged, kept 0.18 m from each fungus.
- **The fungi**: eight clumps of white caps on bones of their own (`fungus0`..`7`), rigid.
- **The paint** (`shunned_house_entity_paint.py`): the head a duller corpse-yellow, darker in its folds, paler to its crown; the eyes
  lit pale yellow, a dark slit, a dark rim; the elbow blue-white jelly, veined, earth smeared up it from below; the fungi white,
  gilled grey, faintly lit; the nitre a whitish crust, thicker along the figure's middle. The veils: corpse-yellow, densest at the
  axis, thin and paler toward each hem and tip, a greener thread in it, dimly lit of itself (0.3 to 0.65). Of this only the veils are
  still so painted; the rest is overtaken by the last section.
- **Its layers** (`FORM`): a dim light at its heart (`#8c7a32`, size 8), its mist (`reek`, `data/formTuning.ts`, new: yellowish, a
  greener accent) off the thread's end, the shimmer over the licks, the currents and the mist.

**Its clips** (`shunned_house_entity_clips.py`, `shunned_house_entity_blows.py`, keyed with `shunned_house_entity_kit.py`): `idle`
(each lick out and in on its own uneven beat, the currents rippling round, the head's slow mocking tilt, the mist curling, the nitre
shifting), `walk` and `run` (it never walks, `speed` 0; its creeping all the same: leaned the way it goes, its licks blown back, two
`surge` markers named for no anchor), `turn` (the axis and the head ahead of the licks), the four hurts (blown from the blow, the head
jerked away), `stagger` (thrown open, every lick flung out), `death` (the maelstrom: it surges up turning, all its eyes open, the elbow
heaves once in its pit; then it shrinks down into the floor, the eyes shutting, the fungi withering, the head gone, the mist last),
`phase` (all its eyes open, it heaves itself up, the floor heaves once over the elbow), `arrive` (the nitre's figure, a thin
exhalation off it, then the vapour laps up and its eyes open: the arrival's `does`, data/cutscenesRest.ts), `speak` (the tale gives it
no words: the vapour heaving, the head working), and one clip for each blow. `guardBreak` and `parried` borrow `stagger`.

**The blows' fit** (the game's numbers, `tools/creatures/build/game.json`; "worst" is the striking anchor's distance from the hit
sphere's surface on its worst active frame, by `check.py`; below 0 is inside):

| Blow | Frames | Hits (or acts) | Reach / radius / height (m) | Arc | What strikes | Worst |
| --- | --- | --- | --- | --- | --- | --- |
| `shunned_mould` | 88 | 34–46 | 2.87 / 0.77 / 1.05 | +120 to −120 | the currents' ends (`lapTip`, `lapMid`), swept round on `lap` | −49 cm |
| `shunned_nitre` | 75 | its pool at 34: 2.10 m, 360 frames | — | — | the nitre (`figure`), spread wide | — |
| `shunned_elbow` | 86 | 34–40, unblockable | 1.66 / 0.66 / 1.26 | +30 to −30 | the bend (`knee`, `kneeL`, `kneeR`), risen 1.95 m by 26 | −5 cm |
| `shunned_vapour` | 102 | its cloud at 48: 3.78 m, drifting 0.6 | — | — | the vapour, breathed out off the figure | — |
| `shunned_fungus` | 84 | its six marks at 32, the ring 2.1–5.3 m | — | — | the fungi swelling, their caps bursting | — |
| `shunned_tremor` | 83 | its wave at 34, to 12.6 m | — | — | the elbow half risen under the floor, the vapour shuddering | — |

The blows' data (`src/data/bossMovesMiddle.ts`): the numbers kept; `by` and `from` named for each; the mould's and the elbow's lines
re-staged (§20), in English, German, Spanish and French. Their sounds: the mould a gust, the elbow a wet splat
(`data/creatureSounds.ts`).

## Passes in the game (§12.5)

**Pass 1** (turn by moon). Faults: the heart's light (size 22) washed the whole column white; the veils lit at 0.75 and more read as
one yellow flame; the head and its eyes were lost in it.
Mends: the light dimmed and made small (size 8, `#8c7a32`); the veils dimly lit (0.3 to 0.65); their hems thicker (0.3), so the licks
read as a figure's round and not a candle.

**Pass 2** (turn by moon and lantern, each blow at its strike with `--volumes`, the arrival, the phase, the fall, a cut). The eyes were a
pixel at 8 m; the elbow a saturated blue dome. Mends: the eyes half again as long, their light wider. The elbow was dulled to a grey
jelly, then put back to the tale's "blue-white" (paler, its veins darker, its wet shine kept): the moon's grade still turns it blue.

**Pass 3** (the elbow's blow, the idle strip). The column reads as a see-through, lapping figure with slit eyes in it, the head on
top dissolving to its thread, the currents over the nitre; the elbow a veined, sagging mass of jelly ahead of it.

## Proof (§13)

As the game draws it (front, quarter, left; back, the other quarter, right), the model at the left, the old sprite at the right, by
the moon:

![by moon](shunned_house_entity_turn_moon.png)

By the lantern (the investigator in frame):

![by the lantern](shunned_house_entity_turn_lantern.png)

Its close blows at their strike, the game's volumes drawn: the mould (20, 34, 46: drawn in, flung out, swept round), the elbow (14,
36, 54: rising, its bend over you, folding down):

![the close blows](shunned_house_entity_strike.png)

The rest at their moment: the nitre (34), the vapour (48), the fungi (32), the tremor (34):

![the other blows](shunned_house_entity_blows.png)

Its acts: the arrival (30, 100, 150, 200: the figure, the thin exhalation, the vapour lapping up, its eyes open) and the phase (16,
40: the floor heaving over the elbow):

![its acts](shunned_house_entity_acts.png)

Its fall (`death`, 12, 40, 79):

![its fall](shunned_house_entity_fall.png)

The investigator's light blow on it (2, 8, 18 frames on):

![a cut](shunned_house_entity_close.png)

Its pages (the body's 1024 px, the veils' 256 px):

![its pages](shunned_house_entity_page.png)

**Size and load**: `public/creatures/models/shunned_house_entity.s7m` is 2,027,686 bytes (660,408 gzipped): 11,958 / 6,000 / 3,000
triangles and 246 of veils, 88 bones, 19 clips, four morphs, a 1024 px page (268 texels to the metre; a triangle's density 0.62 to
1.66 of the median, the worst pull 1.38) and the veils' 256 px. Its hurt shape (`node tools/creatures/hurt_bake.mjs
shunned_house_entity`): 74 capsules, 13 clips, 92,994 bytes. `check.py shunned_house_entity` is clean (2.95 m tall, within its capsule
and the 1.30 m over it; its lowest point 0.4 cm under the ground at rest); the self-hit gate: the deepest touch 1.1 cm (`death`), 1.5
allowed, every other clip 0.0; no veil through another, every clip, swung (`formHit`).

## What I could not judge

- **Its height**: the sheet has the vapour lap to about 4 m; the sprite's frames are 3 m (`sprite.scale`), so `model.over` stops at
  1.30 and the mesh (the head's top, 2.95 m) is held to it. The veils (not held by that test) rise to 3.6 m, the mist to 4.07 m: over
  what its frames paint. The cellar's ceiling is 6 m. If the author wants the whole of it within its frames, the licks come down.
- The phase's light falling dim yellow (§20) is the arena's (`darkness`), not keyed in the model.
- The nitre and the fungi turn with the body's facing (they are its parts); it turns slowly (`turnRate` 2), and the figure is round
  enough, but they are not fixed to the floor.
- Its gore stays `pale` (data/gore.ts): a blow marks the head, the elbow and the nitre as a body's; the veils part where the wound
  is (the form's shader reads the body's wounds as gaps).
- The eyes' light (2027-01-01, docs/EYES.md): each eye that has formed burns in the yellow of the thing's own corpse-light. (Until then none: their paint alone lit them.)
- The elbow's "blue-white" reads a clear blue under the arena's moon (the game's tone over its own colour); by the lantern it is paler.
- Its arrival's timing against its scene (`does: 'arrive'` at 0.2 s) was set from the clip's length, not watched in the scene; no video.
- `tools/creature_shots.mjs` crashes this machine's page when it presses `h`: the pictures were taken with a scratch copy without that
  key.

## The generator's own pictures, worn unbaked (2026-12-28)

It has a body built in code, so there is no generator's picture of it. Its painter lays matter cut from the pictures of other creatures over it
(`tools/creatures/wear_swatch.py`), at 552 texels to the metre where there were 276: `shunned_house_entity_painted.jpg`, 2048 px a side.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What it lays, and where: on the head the wrinkled folds of a star-spawn's mantle, gone a diseased yellow and paler toward the crown; on the elbow the
dripping folds of the daemon pipers, wound once round the tube, blue-white, with a moon-beast's wet gleam over them and earth smeared up from below; on the
fungi an albino penguin's cracked white hide; on the nitre the Gnoph-keh's rime, which thins to bare earth at its edge. The head, the fungi and the veils
are lit of themselves as they were.

Each eye is painted for itself now. Several ride one bone, and until that day only one of those that share a bone was painted: the others hung in the
vapour as dark leaves. All are lit yellow about a dark slit.

Seen and left: the nitre's edge is stepped, for it is cut so in the mesh. The elbow is still bluish by the moon, and its wet gleams are hardly seen at the
game's resolution.
