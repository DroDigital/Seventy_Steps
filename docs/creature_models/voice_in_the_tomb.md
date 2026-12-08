# The Voice in the Tomb: a place, not a figure (`form`)

Roster id `voice_in_the_tomb` (named tier, `stationary_horror`). Decided 2026-12-06 (docs/CREATURE_REVIEWS.md, "Decided
(2026-12-06)", items 8 to 10): no figure; the open slab, the wire, the vapours at the aperture. Its tools:
`tools/creatures/creatures/voice_in_the_tomb.py` (its skeleton, ribbons, layers), `_clips.py`, `_paint.py`, on the plan's own
`formkit.py`, `formbuild.py`, `formhit.py`, `formcheck.py`. In the game: `render/models/formRibbons.ts`, `formViews.ts`,
`shaders/formRibbon.ts`; numbers `data/formTuning.ts` (`FORM_FX.kinds.gases`); `model.rooted` (`data/schema.ts`,
`render/creatureViews.ts`): it is drawn as it lies, never turned to its prey.

## The sheet

**Its tale.** "The Statement of Randolph Carter" (1920). No one sees a body: a voice, "deep; hollow; gelatinous; remote; unearthly;
inhuman; disembodied", heard to "well up from the innermost depths of that damnable open sepulcher", saying "YOU FOOL, WARREN IS
DEAD!". What is seen above is the place: "three immense granite slabs", one pried up; "a black aperture, from which rushed an
effluence of miasmal gases so nauseous that we started back in horror"; stone steps going down; the wire. The "amorphous,
necrophagous shadows" and the "legions" are thought and told of, never shown, and are not shown here.

| | the tale | the sprite (`spectre`) | the model |
|---|---|---|---|
| what it is | a voice out of an open tomb; nothing seen | a hooded, robed figure with a dark face and hands | no figure: sixteen ribbons on 28 bones: the stone, the wire, and the gases standing over the aperture |
| the stone | "three immense granite slabs", one pried up | none | two slabs lying either side of the aperture, the third laid aside across its neighbour (each a top and a strip of sides, whole, on a bone that never moves) |
| the aperture | "a black aperture"; stone steps | none | a black quad 0.8 by 1.24 m between the slabs, its first two steps barely caught under the far lip |
| the wire | the telephone's wire, paid out into the tomb | none | a dark strip 5 cm broad from the aperture's corner over the stone to its end on the ground (anchor `wireEnd`) |
| the gases | "an effluence of miasmal gases" that "rushed" from it | none | seven wisps and a core over the aperture, 2.3 m high, seen through and fraying upward; grey, nothing lit; they stand where the capsule stands, and a blade parts them |
| colour | "black", "granite"; no other | blue-grey robe, violet in the hood | grey granite (#545350), black, a dark wire, grey air (#787a74): nothing added |
| how it moves | it does not | a still picture that turns to its prey | rooted: speed nought, drawn at yaw nought; only the gases move (keyed: no spring) |
| steel | none said | struck as any sprite | the gases part along the blade's path and close; the stone is not struck |
| its end | the tale gives none | dissolves | the gases are drawn 2.42 m straight down into the aperture (the game's own line: it "goes back down where it came from") |

Its capsule is unchanged (2.34 m, 0.572 m round) and stands where the spectre's stood: over the aperture, about the gases. The hall
(`data/hallSetsLairs.ts`) draws no slab and no wire at its place, so the model carries them.

**Its parts.** `gases` (the vent, the wisps' chains, the core), `tomb` (the slabs and the aperture), `wire`. Anchors: `aperture` (the
mouth of the tomb), `wireEnd`. `SEVER`, `STRIKES`, `LOOSES` empty. `JOINED`: each wisp and the core with the aperture (they come out
of it and sink back through it), each slab's top with its sides.

## Its blows (§9): before and after

| | before (2026-12-05) | after (2026-12-06) |
|---|---|---|
| the voice | `tomb_voice`, the library's `roar`: wind-up 30, active 20, range 0 to 10 m, sanity 0.9 | the same numbers, now its own (`data/bossMovesFirst.ts`): **performed by the `tomb`, from its `aperture`**; clip `tomb_voice` (80 frames, `cry` at 30, `hush` at 50): the gases rise and shake outward to each word |
| the hand | `tomb_hand`, a grab: wind-up 40, reach 1.6 m, 36 of harm, no guard holds it | cut: the tale shows no hand |
| the gases | none | `tomb_gases`, the kit's `toxic_cloud`: wind-up 40 (the hand's), range 0 to 4 m, one bank 2.4 m round, 220 frames, drifting 0.6 m/s: seven hurts of 5, 35 in all against the hand's 36; it rises over the aperture (`over`) and is drawn grey (`look: 'miasma'`: grey billows, grey flecks, nothing lit), where every other bank rises 0.6 of its breadth out on its prey's side in its kind's colour; from its very middle it is walked out of in 35 frames, inside the warning, and its first hurt comes 30 frames after it rises; **performed by the `gases`, from the `aperture`**; clip `tomb_gases` (87 frames, `gather` at 4, `rush` at 40): the plume is drawn down into the tomb, then thrown up and out as the bank rises |

Warnings: the voice's is unchanged. The gases': "Miasmal gases rush up out of the open tomb. Start back from them, and keep out
until they thin." (the tale's "started back"). The hand's line is gone in all four languages. No recorded line changed.

## The block-out

![block-out](voice_in_the_tomb_blockout.png)

At 5, 10 and 25 m (rows), from the front, the left and a quarter (the model left, its sprite right). The slabs and the dark between
them read to 10 m; at 25 m what is left is the column of gases, slighter than the spectre.

## Nothing through itself

`formhit.py`, every frame of its thirteen clips (idle, walk, run, turn, hurt_front/back/left/right, stagger, death, tomb_voice,
tomb_gases, speak): no ribbon crosses another or itself. The first build crossed and was refused: wisps hung on springs were left
behind by the rush and the sinking and turned over on themselves; the core was as wide as the plume; the wire began inside it. Mended:
no springs (`CHAINS` empty: what never rests is keyed), a narrower core, the wire out of the aperture's corner. The plume is no wider
than the aperture, so it sinks back into it clear of the slabs.

## The look, three passes

Each pass photographed in the game (the arena, 400x225, four sides and a quarter, by moon and by lantern, beside the sprite).

1. Found: the gases a thin, faint column, half the aperture's breadth, far slighter than the capsule they stand for; the wire not to
   be seen lying on the stone. Mended: the plume as broad as the aperture allows (0.68 by 1.0 m), its veil 0.86 to 0.7; the wire 5 cm.
2. Found: the plume reads; the death began with the core 2 degrees off the carried pose (`check.py` refused the seam). Mended: the
   core's nod eased in.
3. Found: by lantern the pale gases blazed white and yellow, a flame over the tomb, and the slabs stood out lighter than the floor
   they lie on. Mended: the air's grey from #c4c5be to #787a74, the granite from #7e7c78 to #545350. By lantern the gases are now a
   pale lit vapour; by moon a blue-grey one.

![by moon](voice_in_the_tomb_turn_moon.png)

![by lantern](voice_in_the_tomb_turn_lantern.png)

Front, left, back; quarter, right, the other quarter; by moon, then lantern.

## Proof (§13)

**Its blows at their frames, the fight's volumes over it** (`creature_shots.mjs strike <move> --volumes`). Above: the voice at
frames 10, 30 (the cry) and 40: the gases rise and shake outward about the capsule (green). The gases (the last picture of the first row, then the second) at 30 (drawn down), 40 (the rush, the bank rising over the aperture),
48, 70 and 110 (the grey bank standing about the tomb, the plume fallen back). Neither has a hit sphere.

![strikes](voice_in_the_tomb_strikes.png)

**Its end** (`clip death`, frames 0, 30, 55, 79): the gases go down into the aperture; the game then thins what is left.

![death](voice_in_the_tomb_death.png)

**Size**: `voice_in_the_tomb.s7m` 155,572 bytes (51,871 gzipped); 16 ribbons, 130 rows, 228 triangles, 28 bones, 13 clips, a 256 px
page. `check.py voice_in_the_tomb`: clean.

**What I could not judge, and what is left so.**
- The grey bank is faint by moon at 400x225: a haze and dark flecks about the tomb, the mark on the ground its plainest sign.
- The slabs and the wire are of the model: a dead creature is taken out of the world once it has thinned, so stone kept whole
  through the thinning would vanish at a stroke after it. To stay, the slabs must be the hall's (`data/hallSetsLairs.ts`), not the
  creature's; not done.
- `walk`, `run` and `turn` are keyed because every model must have them; it has no speed and is rooted, so they never play.
- A whole ribbon (stone, wire) still takes the shader's shimmer, under a centimetre.
- How the dithered gases read on a real screen and in motion; whether a column of grey air is presence enough for a named horror
  at 25 m (it is slighter than the spectre there).
- Its sprite (shown until the model is approved) is still the hooded figure.
