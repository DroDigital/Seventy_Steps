# The moon-bog wraith: the bodiless plan (`form`)

> **Amended 2026-12-04 (nothing invented, docs/CREATURE_MODELS.md §3).** The tale's wraiths are "airy beings in white,
> half-indeterminate", "waving translucent arms": no face and no light of their own. The face ribbon, the arms' glow and the lantern of
> its veil are gone; it is white cloth and its shadow (data/formTuning.ts). It sheds no mist as it goes, and the motes it dies into are
> a pale grey, not green. What follows is the sheet as built on 2026-12-02; where it names its face, its light or its mist, this note
> stands over it. No generator made anything of it, so it has no picture to wear unbaked (2026-12-28): its page is its painter's.

Phase 3's bodiless creature, and the first `form` (docs/CREATURE_MODELS.md, "The formats"). Its tools: `tools/creatures/creatures/
moon_bog_wraith.py` (its skeleton, ribbons, layers), `_clips.py`, `_paint.py`; the plan's own `formkit.py` (rows of two skinned points),
`formbuild.py` (what `build.py` does for a form), `formhit.py` (nothing through itself, swung), `formcheck.py` (what `check.py` holds it
to). In the game: `render/models/formRibbons.ts` (the strips laid out), `formViews.ts` (its light, mist and parted veils),
`shaders/formRibbon.ts` (`CREATURE_FORM`), numbers `data/formTuning.ts`.

## The sheet

**Its tale.** "The Moon-Bog" (1926; the lines as `movesets_phase3.md` read them): "strange airy beings in white, half-indeterminate in
nature"; "Half gliding, half floating in the air, the white-clad bog-wraiths were slowly retreating toward the still waters"; "Their
waving translucent arms, guided by the detestable piping of those unseen flutes, beckoned in uncanny rhythm"; the drowned "vanished amidst
a tiny vortex of unwholesome bubbles".

| | the tale | the sprite (`spectre`, `pallid`, green glow) | the model |
|---|---|---|---|
| what it is | airy, white, "half-indeterminate" | a whole figure: a pale long-haired wraith in a white-grey gown | no body: sixteen ribbons on 38 bones, seen through (dithered by their veil), fraying to nothing at the tips |
| how it moves | "half gliding, half floating" | a gliding picture | hovers 12 cm over the ground; its gait is a glide whose hems trail and wave on eight chains that never rest |
| its arms | "waving translucent arms ... beckoned" | arms held out | two arm ribbons with sleeves sewn to them, the plainest of it; their last quarter lit of itself |
| its face | none said | no eyes drawn; a green glow | a face only where a face would be: a card of #2BFFA0 light with two hollows, and a halo |
| colour | white | white-grey, cold green | the sprite's own greys (#d4d2d0, #929189, #565a4a) and #2BFFA0 |
| steel | (its field note) "Steel goes through them" | struck as any sprite | a blade's path parts the veils, which close again; nothing severed, no blood, no flinch |
| light | (its field note) "light does not" | revealed by the lantern | thins and flickers where the lantern falls; the shimmer grows in lamplight |
| death | the drowned sink in bubbles | dissolves | sinks straight down with its hems spreading as on water, and unravels into mist (46 motes) |

Where the tale and the frames part (as the author's rule has it), the tale's "half-indeterminate" and "translucent" chose: white,
half-made, seen through. No racial caricature arises (it has no people's features). Its capsule is unchanged (1.98 m, the entity's).

**Its parts.** `veil` (the gown and trunk: the pipes are its), `head` (crown, hood, face), `armL`, `armR` (the beckoning and the drowning,
the palms its anchors). `SEVER` is empty; `JOINED` names each sleeve with its own arm (the one pair allowed to meet, along their seam).

## The block-out

![block-out](moon_bog_wraith_blockout.png)

Grey ribbons in the game at 5, 10 and 25 m (top to bottom; the model left, its sprite right; the dark post is the arena's dummy).
Judged: the tale's shape reads (tall, pale, arms out), but the gown's eight panels, each covering 78% of its eighth and narrowing to a
point over its last 28%, read as strips with sky between them, and at a 0.66 veil the dither left too little of it at 25 m. Taken into
the look: a fuller gown, a denser veil at the waist, the hood's sides wide enough that the head is there from the side.

## Nothing through itself

The self-hit gate (`selfhit.py`) measures a skin, and a form has none; it is run as for any model and records nothing. What holds a form
is `formhit.py`, written into the file beside it as `formHit` and held by the build (it refuses a crossing) and by
`tests/creatureModels.test.ts`: every frame of every clip, the chains swung as the game swings them (`modelPose.ts`'s spring, ported),
at two phases of the idle sway (0.2, 0.7), each loop twice round after 60 frames of settling, every pair of ribbon triangles tested for a
crossing (and each ribbon against itself, two rows apart). How the ribbons are kept apart: a gown's point is skinned to the two nearest
panels' chains by its angle round the body, so neighbours' facing edges move as one; the hems flare out from the body, never toward a
neighbour; every panel's chain is alike; below the neck the head's veil rides the trunk as the gown does; a sleeve is sewn to its arm.

Measured (2026-12-03, the painted build): no crossing on any frame of its thirteen clips (idle, walk and run (its glides), turn,
hurt_front/back/left/right, stagger, death, wraith_pipes, wraith_beckon, wraith_drown) at either phase; the drowning's palms are within the
hit sphere on every active frame (at worst +5 cm from its surface, 15 cm allowed). The look's first try crossed and the build
refused it: gown panels covering 95% of their share met their neighbours in the drowning's lunge, and hood sides inside the
crown's line crossed it on every frame; 88% and hood sides outside the crown pass.

## The look, three passes

Each pass photographed in the game (the arena, 400x225, four sides and a quarter, by moon and by lantern, beside the sprite).

1. Found: thin stick arms; no folds, the gown one flat grey; a ring of halo behind the head where the face card's halo sat too far
   back; a dark blob under the hem (the game's contact blob, the sprite's too, kept). Mended: sleeves sewn to the arms from mid upper
   arm, hanging 6 to 34 cm under them; the page's folds, dark toward the panels' edges and lighter low; the face's light 0.6 of
   its size; the gown's panels 88% of their share, tapering over their last 20%; a denser veil at the waist (0.86 to 0.7 to 0).
2. Found: the sleeves too faint to read as arms' cloth from the side; the lantern thins it to a pale white (as meant: "light
   does not" go through it). Mended: the sleeves' veil 0.9 at the arm, 0.55 at the hang.
3. Found: the sleeves read; the hood is there from the side; at 25 m the white shape stands against the dark (the tale's
   "white-clad"), lighter as a silhouette than the sprite's solid figure. Left so: the tale's "translucent" and
   "half-indeterminate" outweigh the sprite's solidity.

![by moon](moon_bog_wraith_turn_moon.png)

![by lantern](moon_bog_wraith_turn_lantern.png)

Four sides and a quarter (front, left, back, three-quarter, right; the model above its sprite), by moon, then lantern.

## Proof (§13)

**Its blows at their strike frames, the fight's volumes over it** (`creature_shots.mjs strike <move> --volumes`; the pipes, the
beckoning, the drowning): the pipes raise a hand to the face as to a flute, the beckoning holds both arms out, the drowning's arms
close in the hit sphere (red) before it. The pipes and the beckoning take the mind and pull; they have no hit sphere.

![strikes](moon_bog_wraith_strikes.png)

**A blade through it** (`cut light1`, frames 1, 3, 8 and 45 after the blow lands; then `--kill`, 4 and 20): the cane passes
through; along its path the veil thins, then is whole again by frame 45 (0.7 s). Nothing is severed and nothing bleeds. At 400x225
the parting is faint: it reads as the veil wavering more than as a cut held open. Killed, it goes up as its mist (the green motes)
over the death's own light.

![cut](moon_bog_wraith_cut.png)

**Videos** (scratch only, not committed): each blow and the death beside the sprite, by moon. In the death it sinks with its hems
spread, thins from its tips and is mist by 1.5 s, as the sprite dissolves.

**Size and load**: `moon_bog_wraith.s7m` 150,580 bytes (67,607 gzipped), against the ghoul's 400,264 (255,016); read and laid out in
3.5 ms in Node (the ghoul's read: 9.2 ms). It has no texture pages beyond its one small page, no levels of detail.

**Cost a frame** (`bench_models.mjs crowd`, the arena, SwiftShader in software: a ratio, not a frame rate):

| wraiths | sprites ms | model ms | draws (sprites / model) | its triangles |
|---|---|---|---|---|
| 1 | 245.0 | 236.8 | 16 / 17 | 302 |
| 4 | 246.2 | 237.7 | 16 / 17 | 1,208 |
| 8 | 253.9 | 275.8 | 16 / 17 | 2,416 |

One draw for all of them (the ribbons), as promised. Eight cost about 9% more than eight sprites in software, where a frame's cost is
the pixels it fills: a wraith is seen through, so every pixel of it is drawn over the ground behind it.

**What I could not judge**: how its dither reads on a real screen at speed (the videos are software frames at 30 a second); whether
the parted veil is plain enough in the heat of a fight (it is faint at 400x225).
