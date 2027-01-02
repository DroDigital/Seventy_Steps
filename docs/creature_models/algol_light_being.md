# The Brother of Light: a bodiless form (`form`)

Roster id `algol_light_being` (an ally; the id and the save are unchanged), shown since 2026-12-06 as **The Brother of Light**
(docs/CREATURE_REVIEWS.md, "Decided (2026-12-06)", items 11 and 12). Its tools: `tools/creatures/creatures/algol_light_being.py` (its
skeleton, ribbons, layers), `_clips.py`, `_paint.py`, on the plan's own `formkit.py`, `formbuild.py`, `formhit.py`, `formcheck.py`. In
the game: `render/models/formRibbons.ts`, `formViews.ts`, `shaders/formRibbon.ts`; numbers `data/formTuning.ts` (`FORM_FX.kinds.radiance`).

## The sheet

**Its tale.** "Beyond the Wall of Sleep" (1919): "my brother of light"; "the luminous one"; "the resplendent aura of my brother of
light drew near"; of its kind, "a being of visible yet ethereal structure", "who did not appear to be of human shape", "a luminous
thing"; "flying through space and burning all that impeded his progress"; "We floated thus for a little time". The tale gives it no
colour, no face, no limb, and nothing it throws.

| | the tale | the sprite (`orb`, green glow) | the model |
|---|---|---|---|
| what it is | "a luminous thing", "of visible yet ethereal structure", not "of human shape" | a faceted white-blue lozenge with a dark rim | no body: eleven strands of light on 24 bones, streaming from one bright place (its `heart`), none alike, no side mirroring another, each seen through and fraying to nothing |
| colour | none said | white-blue; a green glow | white, plain light: the page is white (#ffffff to #e8e8e8), every texel lit of itself; white halos at the heart and part way along three strands, so the brightest of it is no round thing |
| how it moves | "We floated thus"; "flying through space" | a gliding picture | floats 1.5 m up (the entity's `hover`); its strands never rest (keyed wavering, and each strand's outer half on a spring); carried, they stream behind it |
| what it does | "burning all that impeded his progress" | a beam and a thrown bolt | one blow, its burning: the whole of its light is drawn back, then turned on what stands in its way (the beam leaves its heart) |
| steel | none said | struck as any sprite | a blade's path parts the strands, which close again; nothing severed, no blood |
| its end | the tale gives none (it goes on its way) | dissolves | rises 0.42 m, its strands streaming down behind it, and goes out in 36 white motes (the game's end, not the tale's) |

Where the tale and the sprite part, the tale chose: no lozenge, no rim, no green. No human shape and no people's features arise.
Its capsule is unchanged (1.82 m, 0.78 m round).

**Its parts.** `aura` (the whole of it: `heart` and the strands' bones). Anchors: `heart` (where its burning leaves), `gleam0..2` (the
lights along three strands). `SEVER`, `STRIKES` and `LOOSES` are empty: nothing of light is severed, its blow has no hit volume, and
nothing leaves it since its bolt was cut.

## Its blows (§9): before and after

| | before (2026-12-05) | after (2026-12-06) |
|---|---|---|
| the beam | the library's `beam`: wind-up 52, recovery 40, power 1.4, poise 1, range 5 to 22 m | `brother_burning`, its own (`data/bossMovesFirst.ts`): wind-up 46, recovery 39, power 1.15, poise 0.75, range 4 to 22 m; **performed by its `aura`, from its `heart`**; beam style `plain` (was `prism`) |
| the bolt | the library's `projectile`: wind-up 40, recovery 38, power 0.9, poise 0.5, range 4 to 18 m; shot form `flare` | cut ("burning all that impeded his progress" is all the tale gives it); its share is in the beam above, whose wind-up, recovery, power and poise are the mean of the two blows', and whose reach begins where the bolt's did |

Its warning: "The Brother of Light burns what stands in its way. It is no foe of yours; keep out of the line of its light." The clip
`brother_burning` (86 frames): `gather` at frame 6, drawn back and up to frame 40, turned on it over six frames, `burn` at 46 (the
frame the beam leaves), held, and let go.

## The block-out

![block-out](algol_light_being_blockout.png)

At 5, 10 and 25 m (rows), from the front, the left and a quarter (the model left, its sprite right). It reads at every distance as a
light with arms of unequal length; at 25 m it is a bright point with its halo, smaller than the sprite's lozenge.

## Nothing through itself

`formhit.py`, every frame of its eleven clips (idle, walk and run (its flights), turn, hurt_front/back/left/right, stagger, death,
brother_burning), the springs swung as the game swings them: no ribbon crosses another or itself. How they are kept apart: each strand
begins 11 cm from the heart; all bend the same way as they go out (down and behind); a sweep takes each at most 0.6 of the way to
where it is swept, so they never close on one line. The first build crossed (strands 6 and 10 in the run) and was refused; the tenth
strand's direction was changed.

## The look, three passes

Each pass photographed in the game (the arena, 400x225, four sides and a quarter, beside the sprite).

1. Found: thin straight spikes of like length, 8 to 13 cm broad: an asterisk, a drawn star, and small beside the sprite. Mended:
   strands 13 to 22 cm broad, bent more as they go out, beginning further from the heart.
2. Found: fuller, but a flower: petals of like length all round. Mended: lengths made unequal (0.38 to 0.86 m: three long streamers,
   up, down and to one side, the rest short).
3. Found: a light with unequal streamers, no figure, no round body; white, but for two things left so: the game's grade turns the
   brightest of its heart cream, and the frayed edges of its strands take a lilac from the sky behind them.

![by moon](algol_light_being_turn_moon.png)

![by lantern](algol_light_being_turn_lantern.png)

Front, left, back; quarter, right, the other quarter; by moon, then lantern.

## Proof (§13)

**Its burning at its frames, the fight's volumes over it** (`creature_shots.mjs strike brother_burning --frames 34,46,52,70
--volumes`): drawn back (34), the beam leaving its heart (46), held (52), let go (70). The beam has no hit sphere; the green ring is
its capsule.

![strikes](algol_light_being_strikes.png)

**Size**: `algol_light_being.s7m` 106,668 bytes (46,738 gzipped); 11 ribbons, 77 rows, 132 triangles, 24 bones, 11 clips, a 128 px
page. `check.py algol_light_being`: clean. It wears no generator's picture, as nearly every other creature does since 2026-12-28: it has no body for one to lie
on, and its white page (`algol_light_being_paint.py`) is still what is drawn.

**What I could not judge**: how its dither and its halos read on a real screen and in motion (the pictures are software frames);
whether the cream at its heart (the game's grade on anything that bright) is white enough for "plain light"; its marking is now the whitest path the drift rule allows (`data/foeBlows.ts`: #ffffff to #bad0ff to #243a66, so the beam's line is
#e7efff and its core whiter), yet in the arena the beam and the heart's halo still read cream: they are added light over the ground
and the sky, which the realm's grade (`shaders/post.ts`, its `high` colour) tints as it does every lamp's halo; only texels marked
as a character keep their own colour, and added light carries no such mark; its sprite (drawn only with `?models=off` since the model was approved) is unchanged and still has its green glow and its lozenge.
