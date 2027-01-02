# The creatures' models: sources

Every creature model under this folder is put together by code in `tools/creatures/` (docs/CREATURE_MODELS.md). Most bodies, and
the pictures they wear, were generated with Tripo AI on the author's account from this repository's own prompts ("Generated with
Tripo AI" and "Their pictures", below); the others are clay described in their own files. The cutting and joining, the skeletons,
the weights and the clips, keyed by hand in code, are this repository's. No model, part or motion of another's work is in any of
them. What is taken from the web is listed here, with its licence as read on its own page the day it was fetched
(docs/CREATURE_MODELS.md §5: CC0 or CC BY only). The raw downloads are fetched by `tools/creatures/fetch.py` into a work folder and
never committed.

| source | author | licence | fetched | used in | what is taken, and what was changed |
|---|---|---|---|---|---|
| [Bark008](https://ambientcg.com/a/Bark008) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul (until its remake, 2026-12-09) | The colour map's light and dark only (its colour is not used), laid over the body by its own axes at 0.85 repeats to the metre: the cracks of a dry hide. Resized to 512 px, reduced to brightness, normalised, multiplied into the hide. |
| [Rock036](https://ambientcg.com/a/Rock036) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul (until its remake, 2026-12-09) | Where its colour map is green, as a mask of where mould lies on what faces up; the mould itself is painted in the ghoul's own colour. Resized to 512 px, thresholded. |
| [Concrete032](https://ambientcg.com/a/Concrete032) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul and the reanimated corpse, each until its remake (2026-12-09) | The colour map's stains, as a damp mottle of light and dark. Resized to 512 px, reduced to brightness. |
| [Fabric030](https://ambientcg.com/a/Fabric030) | Lennart Demes (ambientCG) | CC0 1.0 | 2026-11-29 | ghoul and the reanimated corpse, each until its remake (2026-12-09) | The colour map's weave, as the thread of the rags; their colour is the painted frames' rust. Resized to 512 px, reduced to brightness. |

Licence page read: https://docs.ambientcg.com/license/ ("All ambientCG assets are provided under the Creative Commons CC0 1.0
Universal License"; no credit is required). The author's painted frames (public/creatures/reviewed) are the game's own art.

## Generated with Tripo AI (2026-12-07)

Since 2026-12-28 each wears the generator's own pictures, unbaked ("Their pictures", at the end). Where an entry says "repainted",
or "baked" and "evened here", it speaks of the page the model wore before that day.

- `father_dagon.s7m`: body generated with Tripo AI on the author's account from the tale's words (text to model, task
  01a24fc9-8fb2-78fa-9fff-fa416e8de2e0; rigged by Tripo, task 01a24fd3-9d4e-740c-a0a1-c81762063f04). Decimated, re-skeletoned,
  repainted and animated in this repository (docs/creature_models/father_dagon.md).
- `mother_hydra.s7m`: the same (text to model, task 01a24fd3-99b1-7496-b74f-098318080b07; rigged, task
  01a24fd6-7110-72cd-a359-6e9aea1b8f93; docs/creature_models/mother_hydra.md).
- `ephraim_waite.s7m`: Asenath's body, the same (text to model, task 01a25125-5273-78a5-9d0b-283c9af9f9ca; rigged, task
  01a25128-0d8f-7d61-a008-ddc1e5cea296; docs/creature_models/ephraim_waite.md).
- `martins_beach_horror.s7m`: body generated with Tripo AI on the author's account (text to model, task
  01a25125-55ef-723c-b264-30c613fdc788; not rigged by Tripo: its skeleton is this repository's). Two eyes pressed back and one set
  in the brow by hand, decimated, repainted and animated in this repository (docs/creature_models/martins_beach_horror.md).
- `deep_one.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a25132-5264-78c3-85e5-f97974264f23; rigged by Tripo, task 01a2513b-2d30-70df-a7f1-51c89212f6e5). Decimated, re-skeletoned (the
  jaw, gills and throat by hand), repainted and animated in this repository (docs/creature_models/deep_one.md).
- `deep_one_eldritch.s7m` (2026-12-24): the same body, rig and texture, remodelled, webbed, repainted and animated in this repository
  (no generation of its own; docs/creature_models/deep_one.md, "Its eldritch form").
- `innsmouth_hybrid.s7m`: the same (text to model, task 01a25129-0f62-7359-86f2-c60b644d7fd1; rigged, task
  01a25132-863a-77bc-b55a-45e164e95b2d). Its ears drawn in and its lantern made by hand (docs/creature_models/innsmouth_hybrid.md).
- `dagon_priest.s7m`: the same (text to model, task 01a25126-5c03-775c-a07e-43dd517085f8; rigged, task
  01a25129-1b8f-7f2c-a209-9efcb7e7738e). Its robe hung on columns and its lead charm made by hand (docs/creature_models/dagon_priest.md).
- `simon_orne.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a25269-d511-7ca3-98c8-99bfed840d84; rigged by Tripo, task 01a2526b-6109-72a0-a301-e75225c71dbc). Its coat's skirts hung on columns,
  the hilt at its hip sheathed, its smallsword made by hand, decimated, repainted and animated in this repository
  (docs/creature_models/simon_orne.md).
- `edward_hutchinson.s7m`: the same (text to model, task 01a25269-ef42-7825-bbd8-3d26f45b8330; rigged, task
  01a2526b-bf95-7cc4-9421-10f0050b27c8). Its cloak's skirts hung on columns, its sleeves and hood on bones of their own
  (docs/creature_models/edward_hutchinson.md).
- `terrible_old_man.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a25269-a1dc-7a99-8eb1-11a0dd97b339; rigged by Tripo, task 01a2526d-0718-7f0d-b2c4-9a0068410c2f). His coat's skirts hung on
  columns, his cane on a bone of its own, his jaw by hand and his right eye painted from his left, decimated, repainted and animated in
  this repository (docs/creature_models/terrible_old_man.md).
- `winged_hybrid.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a2526e-2069-7e58-96cc-f8cfbdee9a33; not rigged by Tripo: its skeleton is this repository's). Squared to face ahead by hand,
  decimated, its eyes repainted, animated in this repository (docs/creature_models/winged_hybrid.md).
- `curwen_pit_thing.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a25439-b417-786b-9e88-3df27083b6bf; not rigged by Tripo: its skeleton is this repository's). Its eyes pressed back, one shoulder
  raised and one sunk, its arms drawn out to the long limb and shrunk to the half-made hand, tipped back by hand; its stump and its
  well's brick lip made by hand, decimated, repainted and animated in this repository (docs/creature_models/curwen_pit_thing.md).
- `lilith.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt, reworded once after Tripo's moderation
  refused it (text to model, task 01a25438-f421-7531-bc5a-ab420885de1e; rigged by Tripo, task 01a2543c-f3fd-7dd4-af30-201af6cdfc8e).
  Its chest pressed flat by hand and what the paint drew of a sex blurred out, decimated, its phosphorescence lit, animated in this
  repository (docs/creature_models/lilith.md).
- `joseph_curwen.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a25438-bae0-7989-8a37-14322fff656c; rigged by Tripo, task 01a2543c-f6f1-7792-9c44-682fab2250e1). Its coat's skirts hung on
  columns, the pit moved to the right brow, decimated, repainted and animated in this repository (docs/creature_models/joseph_curwen.md).
- `cthulhu_cultist.s7m` (remade 2026-12-08; it was made in code before): body generated with Tripo AI on the author's account from its
  sheet's tale words (text to model, task 01a257d6-db1a-7bd7-9f4e-41d535bc48f2; rigged by Tripo, task
  01a257d8-8781-7de8-940a-1faf689fabd0). Decimated (its far level voxel-closed first), its skin greyed toward the morass's mud, a jaw
  added, animated in this repository (docs/creature_models/cthulhu_cultist.md, "Remade with Tripo").
- `reanimated_corpse.s7m` (remade 2026-12-09; it was made in code before): body generated with Tripo AI on the author's account from
  its sheet's tale words (text to model, task 01a258ec-8280-76f5-bb14-3b5c39d0305f; rigged by Tripo, task
  01a258ed-dbd8-74ae-a3c7-588c9d0be383). Decimated, the smock between its legs given to its tails, a jaw added, its trousers darkened
  and its skin taken to a dead white, animated in this repository (docs/creature_models/reanimated_corpse.md, "Remade with Tripo").
- `ghoul.s7m` (remade 2026-12-09; it was made in code before): body generated with Tripo AI on the author's account from its sheet's
  tale words (text to model, task 01a2592e-0962-73e4-96b1-48d60dd66170; not rigged by Tripo). Its head turned square, a skeleton of
  our own fitted to it, decimated, its baked highlights drawn in and its hide taken toward its frames' olive, animated in this
  repository (docs/CREATURE_MODELS.md, "The ghoul remade with Tripo").
- `exham_troglodyte.s7m` (remade 2026-12-09; it was made in code before): body generated with Tripo AI on the author's account from
  its sheet's tale words, reworded once after Tripo's moderation refused it (text to model, task
  01a25988-adf8-78ce-930f-2bdc98425872; not rigged by Tripo). Its right shin squared, a skeleton of our own fitted to it, decimated,
  its page taken toward its frames' hue and darkened, its feet tipped flat, animated in this repository
  (docs/creature_models/exham_troglodyte.md, "Remade with Tripo").
- `dr_munoz.s7m` (remade 2026-12-09; it was made in code before): body generated with Tripo AI on the author's account from his
  sheet's tale words (text to model, task 01a25c5c-5d57-7d95-9a25-10e91516ab06; rigged by Tripo, task
  01a25c5f-4228-7d13-8f1a-a64f43cfdefe). Decimated, his coat's skirts hung on columns, a jaw added, his lilac skin taken to a livid
  grey-mauve, animated in this repository (docs/creature_models/dr_munoz.md, "Remade with Tripo").
- `keziah_mason.s7m` (remade 2026-12-10; it was made in code before): body generated with Tripo AI on the author's account from her
  sheet's tale words (text to model, task 01a25d49-1065-77e3-893e-339a988e1e5c; rigged by Tripo, task
  01a25d4f-f706-7709-86b6-895c346bcc80). Centred, decimated, her gown's skirts hung on columns, a jaw added, the knife and the bowl
  made by hand, animated in this repository (docs/creature_models/keziah_mason.md, "Remade with Tripo").
- `black_man.s7m` (remade 2026-12-10; it was made in code before): body generated with Tripo AI on the author's account from his
  sheet's tale words (text to model, task 01a25dce-aadf-7e4b-b9c5-f249a946c1c4; rigged by Tripo, task
  01a25dd1-ad72-7d0f-847e-0a85c9e77a56). Centred, decimated, his robe's skirts hung on columns, a jaw added, his greys taken to a flat
  dead black, animated in this repository (docs/creature_models/black_man.md, "Remade with Tripo").
- `the_outsider.s7m` (remade 2026-12-10; it was made in code before): body generated with Tripo AI on the author's account from its
  sheet's tale words (text to model, task 01a2604f-1792-7743-a0d2-69b70cc379bf; rigged by Tripo, task
  01a26050-d518-7657-a3cf-5cbd49ea6c0b). Centred, decimated, its jacket's skirts given to their three tails, a jaw added, its hues swung to
  the sheet's grey-green, animated in this repository (docs/creature_models/the_outsider.md, "Remade with Tripo").
- `the_hound.s7m` (remade 2026-12-10; it was made in code before): body generated with Tripo AI on the author's account from its
  sheet's tale words (text to model, task 01a26146-b759-7db0-ac86-1d441b8fe306; not rigged by Tripo: its skeleton is this
  repository's). Centred, decimated, skinned to its own 42 bones, a jaw added, its hues toned to old bone and its sockets lit green,
  animated in this repository (docs/creature_models/the_hound.md, "Remade with Tripo").
- `martense_degenerate.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a2618d-9ef4-772a-b08c-9131b47e333a; rigged by Tripo, task 01a26190-50c6-7da6-ae13-206a6947c2a3). Decimated, re-skeletoned (the
  jaw by hand), its two dissimilar eyes and the burrow's earth repainted, animated in this repository
  (docs/creature_models/martense_degenerate.md).
- `thousand_young.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a26210-1310-7086-ac39-8906ea45f9df; not rigged by Tripo: its skeleton is this repository's). Its tentacles thickened and the outer
  pair drawn out, decimated, skinned to its own 38 bones, a jaw added under its slit maw and two rows of fangs made along its lips, its
  hide taken to a wet black and its six pale spots laid again on the brow, animated in this repository
  (docs/creature_models/thousand_young.md).
- `mi_go.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a26308-c609-7a7b-8a9b-52a1ca3508f9), its two wings taken from an earlier generation of the same prompt at the author's word (task
  01a26303-2214-7771-bb00-350252cb4ff5); neither rigged by Tripo: its skeleton is this repository's. The wings grafted onto the body,
  decimated, skinned to its own 40 bones, its fore-claws given toothed nipper blades made by hand, the two hides drawn to one pinkish
  mauve and its head's rings lit violet on its eldritch page, animated in this repository (docs/creature_models/mi_go.md).
- `medusa_gorgon.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a265b6-c82a-7421-af50-ba56890e5bc5; rigged by Tripo as a biped, task 01a265b9-5400-7d87-8d95-930abd67409a), its skeleton fitted
  to the game's biped kit with a jaw added, decimated and repainted (the face and hands pale olive-ivory, the eyes large and dark),
  her ten ropes of living hair made by hand on chains of their own, animated in this repository (docs/creature_models/medusa_gorgon.md).
- `wilbur_whateley.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model; rigged by Tripo
  as a biped, task 01a2682c-3b63-7723-89be-90a813ca554b), its skeleton fitted to the game's biped kit with a jaw added, decimated and
  repainted, his coat cut open down the front and its skirts hung as cloth, the thing under it (the under-skin, the ten feelers, the
  trunk) and the book made by hand, animated in this repository (docs/creature_models/wilbur_whateley.md).
- `dunwich_horror.s7m`: every piece generated with Tripo AI on the author's account from its sheet's prompts (text to model, 2026-12-24; not rigged by Tripo:
  its skeleton is this repository's): the egg of ropes and eyes, the half face, one leg laid twenty times, one trunk laid twelve times, one loose rope laid
  twelve times; decimated, wearing the textures Tripo made for them with the light painted into them evened out and the pieces brought to one grey, animated in
  this repository (the tasks and the prompts: docs/creature_models/dunwich_horror.md, "The remodel").
- `albino_penguin.s7m`: body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a2800b-022d-7142-aaaa-200991568ae1; not rigged by Tripo: its skeleton is this repository's), grown to 1.80 m, decimated, skinned to
  its own 24-bone penguin skeleton with jaw hinged under the beak slit, matte albino plumage toned below bloom with zero glow,
  animated in this repository (docs/creature_models/albino_penguin.md).
- `gnoph_keh.s7m`: base polar predator body generated with Tripo AI on the author's account from its sheet's prompt (text to model, task
  01a28011-9718-77b1-984a-7b9fdb82013b; not rigged by Tripo: its skeleton is this repository's), grown to 1.85 m, squared, stray brow
  spikes pressed into the skull mane, single sharp curved snout horn and muscular shaggy middle pair of clawed rib-limbs built in code,
  decimated, skinned to its own 44-bone six-limbed skeleton, toned to weathered hoar-grey polar fur with zero glow, animated in this
  repository (docs/creature_models/gnoph_keh.md).
- `elder_thing.s7m`: organic surface/texture donor generated with Tripo AI on the author's account from its sheet's prompt (text to model,
  task 01a2801b-5ecd-709a-b3bc-2e880263b3a9; not rigged by Tripo: its skeleton is this repository's); strictly 5-fold (72°) pentaradial
  barrel, horizontal starfish crown, eye-stalks, mouth-tubes, five branching crinoid arms, five folding serrated wings (5 bones each),
  five muscular lower starfish paddles, and five-sided metallic molecular-disturbance emitter built in code and painted with Tripo's
  folded organic leather relief, decimated, skinned to its own 78-bone skeleton, animated in this repository
  (docs/creature_models/elder_thing.md).
- `shoggoth.s7m` and `shoggoth_boss.s7m` (Phase 13b, 2026-12-17): protoplasmic bubble cores generated with Tripo AI on the author's
  account from their sheet's prompts (text to model, tasks 01a28196-27db-7af1-93a7-53322da558e9 and
  01a28198-6f98-7987-970e-de90548262c2; unrigged), unbroken resting mound closed in code, fitted to 62-bone (6 pseudopods + 16
  3D eye-pustules + concealed `mawThroat`) and 117-bone (12 pseudopods + 24 3D eye-pustules + concealed `mawThroat`) skeletons with
  `SCALES` gradual extrusion/blinking/unforming, smooth Gaussian `pustules` & horizontal `train` morphs, iridescent black-petrol paint,
  animated and hurt-baked in this repository (docs/creature_models/shoggoth.md).
- `nameless_city_reptile.s7m` (Phase 14a, 2026-12-17): body generated with Tripo AI on the author's account from its sheet's prompt
  (text to model, task 01a28251-9f56-7b13-83a8-814b904eee98; not rigged by Tripo: its skeleton is this repository's), straightened onto `+z`,
  domed horned brow lofted inside `0.990 m`, long tail curled smoothly behind hips, six fluttering tattered desert-royal cloth strips + gold/
  lapis medallions added in code (`CLOTH`), decimated, skinned to its own 42-bone quadruped-with-hands skeleton, toned below bloom with zero
  glow, animated and hurt-baked in this repository (docs/creature_models/nameless_city_reptile.md).
- `hybrid_mummy.s7m` (Phase 14a, 2026-12-17): body generated with Tripo AI on the author's account from its sheet's prompt (text to model,
  gen `a2` task 01a28256-9a79-7e20-9c4d-44630a0b7a56; not rigged by Tripo: its skeleton is this repository's), fitted cleanly to its 38-bone
  composite mummy skeleton with hinged pitch-stitched crocodile jaw and four two-bone trailing linen bandage strips added in code (`CLOTH`),
  decimated, painted in weathered tea-stained wraps and dark bitumen sutures with zero glow, animated and hurt-baked in this repository
  (docs/creature_models/hybrid_mummy.md).
- `yithian.s7m` (remodelled 2026-12-24; the first was Phase 14a's, 2026-12-17): eight pieces generated with Tripo AI on the author's account from
  its sheet's prompts (text to model, unrigged): cone 01a2a75f-f489-78a6-8959-d670f4b8c74f, head 01a2a766-426f-7ed6-a057-53ca1143698a, claw
  01a2a760-267f-732b-9c68-667e74186ee3, limb 01a2a76a-caeb-73cb-8a01-c50e5ab1205a, trumpet 01a2a760-5413-70cd-8e42-0b7101fa2c73, flower
  01a2a760-5771-7d41-aad6-256af89569a8, weapon 01a2a760-7ffa-7c92-a1a1-f3d50b92fb61, feeler 01a2a760-8382-7a8e-b3bc-7ea4b0b37ede; laid together,
  decimated, wearing their own textures evened and baked onto one page, skinned to its own 81-bone skeleton, animated and hurt-baked in this
  repository (docs/creature_models/yithian.md, "The remodel").
- `flying_polyp.s7m` and `flying_polyp_boss.s7m` (Phase 14b, 2026-12-17): eyeless wingless half-polypous core bodies generated with Tripo AI on
  the author's account from their sheet's prompt (text to model, tasks 01a284d1-a261-737d-aad6-4f134a5d8280 and gen `b2`
  01a284d7-2b7a-7de2-90a3-e24e8207b23e; unrigged), fused with 4 asymmetric fluted secondary Swarm lobes on the boss, fitted in code with
  5 circular basal suction pads, 8 / 14 `SCALES`-extruding tentacles, subdued dark violet-ash `formveil` wind ribbons (`256 px` veil page,
  zero hurt capsules), `unseen` visibility shimmer, `MODEL_EYES.flying_polyp = null`, decimated to 73-bone / 101-bone skeletons with `soft`
  plasticity morphs, painted in smoked dark-violet rubber and pale suction rims, animated and hurt-baked in this repository
  (docs/creature_models/flying_polyp.md).
- `colossus_pyramids.s7m` (2026-12-20). Three unrigged sculpts generated with Tripo AI on the author's account.
  The crouching body (`colossus_source3`, task `01a29490-8ae5-7725-8478-084742d1f08f`, asset `01a29492-18fc-7646-9cc2-6ba27adf14a9`)
  replaced the upright sculpt whose arms looked too thin to support it. The shaggy hand (`colossus_source2`, task
  `01a29490-85d9-7d83-bbab-584dae8c4b5d`, asset `01a29491-fcb4-7ddc-998e-d60743a3be03`) carries five copies of the feeding
  head (`colossus_feeder`, task `01a2944e-d9c9-7ba0-9bac-8f744d68497a`, asset `01a2944f-ff8a-72ae-8bf5-9fc8c7840aa0`).
  Reshaped, rigged, painted, animated and baked here, including the twenty hooks and six lip feelers. See
  docs/creature_models/colossus_pyramids.md.
- `serpent_man.s7m` (Phase 15a, 2026-12-18): lean upright serpent-man generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a28700-bff9-76b3-a53d-fd879b15985e, gen `a4`) and rigged by Tripo as a biped (task
  01a28703-11f0-7acb-bc07-214fc7ab338b); jaw, clips, blows, paint and hurt bake in this repository (docs/creature_models/serpent_man.md).
- `serpent_man_eldritch.s7m` (2026-12-24): body generated with Tripo AI on the author's account from the standing form's prompt (text to
  model, task 01a286f7-2539-7059-8571-826c94155c43, gen `a2`; not rigged by Tripo: its skeleton is this repository's). Its legs cut away, its
  tail regrown, its mouth opened, animated in this repository; the forked tongue made here (docs/creature_models/serpent_man.md).
- `kn_yan_dweller.s7m` (Phase 15a, 2026-12-18): robed K'n-yan dweller generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a286f5-beda-70d3-bd36-f3f5b2cda77a) and rigged by Tripo as a biped (task 01a286f9-75be-772a-b778-42b09c6820ae);
  the robe's cloth, the short sword, clips, blows, paint and hurt bake in this repository (docs/creature_models/kn_yan_dweller.md).
- `ym_bhi.s7m` (Phase 15a, 2026-12-18): stooped dead labourer generated with Tripo AI on the author's account from its sheet's prompt
  (text to model, task 01a286f5-c208-732a-ac87-c512bcbc8d4b) and rigged by Tripo as a biped (task 01a286f9-79a8-7ca9-9d7f-73b80cd34717);
  jaw, clips, blows, paint and hurt bake in this repository (docs/creature_models/ym_bhi.md).
- `gyaa_yothn.s7m` (Phase 15b, 2026-12-18): white beast of burden generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a2879f-1983-7e55-92d6-70b1a05a9e84, gen `a3`; not rigged by Tripo: its skeleton is this repository's);
  skeleton, weights, clips, blows, paint (the black pelt carried down the spine, the pads) and hurt bake in this repository
  (docs/creature_models/gyaa_yothn.md).
- `beast_in_the_cave.s7m` (Phase 15b, 2026-12-18): white-haired cave dweller generated with Tripo AI on the author's account from its
  sheet's prompt (text to model, task 01a28790-f440-712b-ab08-91fef9a870a9, gen `a2`) and rigged by Tripo as a biped (task
  01a2879f-2be3-79f0-9b83-b519655252cc); jaw, clips, blows, paint and hurt bake in this repository (docs/creature_models/beast_in_the_cave.md).
- `child_of_yig.s7m` (Phase 15b, 2026-12-18): the young rattler of the swarm, built wholly in code in this repository (no generation;
  docs/creature_models/child_of_yig.md).
- `formless_spawn.s7m` (Phase 15b, 2026-12-18): the temporary four-lobed surface, built wholly in code in this repository (no generation;
  docs/creature_models/formless_spawn.md).
- `yig.s7m` (Phase 15c, 2026-12-18): generated with Tripo AI on the author's account from its sheet's prompts (text to model, not
  rigged by Tripo): the torso, hooded head and arms a part generated on its own (task 01a28a50-bdb4-7dc3-b796-83a930522c45, part
  `p1`), the wings cut from gen `a4` (task 01a28a4c-d988-7899-bdcb-554d0cda2700); the coil, the tail and rattle, the forked tongue,
  the skeleton, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/yig.md).
- `tsathoggua.s7m` (Phase 15c, 2026-12-18): the seated toad-god generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a28a4c-dccf-7053-9e97-be771073180e, gen `a3`; not rigged by Tripo: its skeleton is this
  repository's), its bat ears a part generated on its own (task 01a28a53-0ee7-767d-9d0f-f60d06696501, part `p1`); the tail cut, the
  mouth cut, the tongue, skeleton, weights, clips, blows, paint and hurt bake made in this repository
  (docs/creature_models/tsathoggua.md).

- `flying_polyp_boss.s7m` (Polyp Swarm rework, 2026-12-20). Tripo AI generated the textured, unrigged creature on the
  author's account, task `01a29107-e33a-7c26-8436-9e4f3da9dc1c`, asset `01a29109-76de-738d-8a37-8a99f4383234`,
  GLB export `01a29109-848d-746c-ab89-a91b8f11800b`. Three instances fused into a single skin, recoloured, fitted with
  tentacles, pads, wind ribbons and a skeleton and animated here. See `docs/creature_models/flying_polyp.md` for the
  prompt and references. The standard Flying Polyp retains the first build credited above.

- `nug.s7m` (Phase 15d, 2026-12-21): the pale twin generated with Tripo AI on the author's account from its sheet's prompt (text to
  model, task 01a29671-0af6-7dba-9db1-8938c16431fa, gen `a3`, GLB export 01a29675-aa11-7640-9004-c3736288d282; not rigged by Tripo:
  its skeleton is this repository's), its tentacle (task 01a29671-1601-7505-bacd-a0cedd80dd57, part `p1`) and eye stalk (task
  01a29672-0dfe-718d-a88b-2573902b8224, part `p2`) parts generated on their own; the maw's lips and throat, the folds, the chains the
  parts are laid on, the skeleton, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/nug.md).
- `yeb.s7m` (Phase 15d, 2026-12-21): the black twin's pod generated with Tripo AI on the author's account from its sheet's prompt (text
  to model, task 01a29666-fb8f-796f-8339-334791c1a0fb, gen `a2`, GLB export 01a2966a-01e5-76c9-82f3-1d10b225cb95; not rigged by
  Tripo), its tendril (task 01a29671-2114-7d49-b81d-7b447a6634bb, part `p1`, on the four supports and the two lashes), trunk (task
  01a29675-a626-76ad-b524-3d4386e374ca, part `r1`) and skirt whip (task 01a2967d-cb3c-72d5-9666-de8fe0995ebe, part `p3`) parts
  generated on their own; the chains they are laid on, the skeleton, weights, clips, blows, paint and hurt bake made in this
  repository (docs/creature_models/yeb.md).
- `ghast.s7m` (Phase 16a, 2026-12-21): the pale hopping ghast generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a298fe-9d89-7e2a-b107-69cfd8c69509, gen `a4`, GLB export 01a29909-d6c7-72b6-bd63-1b45d9feabad; not
  rigged by Tripo); its skeleton, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/ghast.md).
- `zoog.s7m` (Phase 16a, 2026-12-21): the small crested creature generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a298f1-03e6-7c13-8fd2-25537aca4b02, gen `a1`; not rigged by Tripo); the lizard's tail it came with
  cut, its skeleton, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/zoog.md).
- `night_gaunt.s7m` (Phase 16a, 2026-12-21): the faceless horned flyer generated with Tripo AI on the author's account from its
  sheet's prompt (text to model, task 01a298f6-5ede-739f-aa42-e34288ba1f9c, gen `a2`; not rigged by Tripo); its skeleton, weights,
  clips, blows, paint and hurt bake made in this repository (docs/creature_models/night_gaunt.md).
- `moon_beast.s7m` (Phase 16a, 2026-12-21): the eyeless toad generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a298f6-6752-7496-b1cc-eabaa12c798c, gen `a2`; not rigged by Tripo), its snout feelers a part
  generated on their own (task 01a298f2-17d7-79d0-98be-92a286282345, part `p1`), its pole and javelin the man of Leng's spear part
  (task 01a298f2-2053-7ab1-b72e-a4ee39b84c2c); the eye mounds pared, the flute, its skeleton, weights, morphs, clips, blows, paint
  and hurt bake made in this repository (docs/creature_models/moon_beast.md).
- `cat_from_saturn.s7m` (Phase 16a, 2026-12-21): the large black cat generated with Tripo AI on the author's account from its
  sheet's prompt (text to model, task 01a298fe-a12a-7c97-9530-249caf384b09, gen `a3`, GLB export
  01a29909-d86b-7dfb-a20d-066b65aad273; not rigged by Tripo); its head turned back and forequarters straightened, its skeleton,
  weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/cat_from_saturn.md).
- `man_of_leng.s7m` (Phase 16a, 2026-12-21): the turbaned man of Leng generated with Tripo AI on the author's account from its
  sheet's prompt (text to model, task 01a29917-a85e-72f0-8af6-18598c4dba74, gen `a4`), rigged by Tripo as a biped (task
  01a2991e-76c7-7f40-be82-cb1940deb366); its spear and torch are parts generated on their own (tasks
  01a298f2-2053-7ab1-b72e-a4ee39b84c2c, 01a298f2-23d4-7a86-b864-1edb067da061). The jaw, the robe's cloth, the weights' mending,
  clips, blows, paint and hurt bake made in this repository (docs/creature_models/man_of_leng.md).
- `wamp.s7m` (Phase 16b, 2026-12-21): the web-footed wamp, its trunk and its one webbed leg generated apart with Tripo AI on the
  author's account from its sheet's prompts (text to model; trunk task 01a29a6d-4db8-7478-b7b5-cd7cdf0101c3, gen `a3`, GLB export
  01a29a70-a5ce-7c64-a6ce-a8d5ce17f1d5; leg task 01a29a6d-5128-7725-b1ef-55e1f4e75184, part `p2`, GLB export
  01a29a70-a787-7e4a-9af7-5afa6175422b; neither rigged by Tripo); the leg laid eight times, the skeleton, weights, clips, blows,
  paint and hurt bake made in this repository (docs/creature_models/wamp.md).
- `gnorri.s7m` (Phase 16b, 2026-12-21): the bearded, finny gnorri, its body, its beard and the fan of its forearms generated with
  Tripo AI on the author's account from its sheet's prompts (text to model; body task 01a29a5e-6537-7012-9915-068538c98953, gen
  `a1`; beard task 01a29a63-51a6-7df3-a2c8-769d39723cdc, part `p1`, GLB export 01a29a6a-c269-7c31-ac5d-1c9b9e4b6d29; fan task
  01a29a64-9cec-706a-8b84-4c39b7624382, part `p1`, GLB export 01a29a6a-c440-7af3-a6f0-4724134c906c; none rigged by Tripo); its
  longest spikes pared, its mouth opened, the stone it throws, its skeleton, weights, morphs, clips, blows, paint and hurt bake
  made in this repository (docs/creature_models/gnorri.md).
- `being_of_ib.s7m` (Phase 16b, 2026-12-21): the lake-green being of Ib, its body, its ears and its golden platter generated with
  Tripo AI on the author's account from its sheet's prompts (text to model; body task 01a29a63-0517-7578-89b9-c82a1031da44, gen
  `a2`, GLB export 01a29a6a-ba35-7aeb-a389-5175d652b248; ears cut from task 01a29a6d-5492-704a-8bf8-fd291e346172, gen `a3`, GLB
  export 01a29a70-a935-786a-a468-c33a9a6fed49; platter task 01a29a63-4e38-7a6a-9050-ab67d72b6b44, part `p1`, GLB export
  01a29a6a-c0c1-7834-8dc3-f98cb7d431c0; none rigged by Tripo); the platter's flames, the skeleton, weights, morphs, clips, blows,
  paint and hurt bake made in this repository (docs/creature_models/being_of_ib.md).
- `gug.s7m` (Phase 16b, 2026-12-21): the black-furred gug, its body, its head and its clawed forearm generated with Tripo AI on the
  author's account from its sheet's prompts (text to model; body task 01a29a63-08b2-78f2-bb0b-c0bc8d0eb7dd, gen `a2`, GLB export
  01a29a6a-bbd9-7582-a8f4-5ec3f52674b2; head task 01a29a75-9f28-792a-8f49-4987453da829, part `p3`, GLB export
  01a29a7a-fa13-7c1c-94d8-77b954ef2f62; forearm task 01a29a63-4b03-7378-ab65-5939c55da66c, part `p1`, GLB export
  01a29a6a-bf20-7a06-8095-1dc634f76e96; none rigged by Tripo); the forearm laid four times, the stone it throws, its skeleton,
  weights, morph, clips, blows, paint and hurt bake made in this repository (docs/creature_models/gug.md).
- `dhole.s7m` (Phase 16b, 2026-12-21): the bleached bhole generated with Tripo AI on the author's account from its sheet's prompt
  (text to model, task 01a29a6a-fda5-71d7-b657-e6a3007c9bf4, gen `a3`, GLB export 01a29a6d-c161-7b6b-a026-6a006fe8c97f; not rigged
  by Tripo); its two shells laid along one line, its skeleton, weights, morphs, clips, blows, paint and hurt bake made in this
  repository (docs/creature_models/dhole.md).
- `shantak.s7m` (Phase 16b, 2026-12-21): the horse-headed winged horror generated with Tripo AI on the author's account from its
  sheet's prompt (text to model, task 01a29a5e-d33a-7ea1-b801-17eab24120af, gen `a1`, GLB export
  01a29a63-1308-7b1e-87ae-dd45e733b0f6; not rigged by Tripo); its wings grown, its skeleton, weights, clips, blows, paint and hurt
  bake made in this repository (docs/creature_models/shantak.md).
- `hypnos.s7m` (Phase 16c, 2026-12-22): the dreamer's friend, Hypnos, his body, his head and the poppies of his crown generated with
  Tripo AI on the author's account from his sheet's prompts (text to model; body task 01a29c60-8a36-77d8-b8c4-ba42b2bdedcc, gen `a1`,
  rigged by Tripo as a biped (task 01a29c64-22ab-75f3-b7cd-0faac5c5ee6a, GLB export 01a29c66-b8b7-7941-82bd-736fde1f6e82); head task
  01a29c66-a5f5-76e0-95c4-3fd184153313, part `p2`, GLB export 01a29c69-8195-7771-8153-bb76ae26a238; poppy task
  01a29c61-4da8-7560-b8b2-a3f8b1557c0b, part `p1`, GLB export 01a29c64-5bd5-7631-9f1d-21bf0a4b79c5); the poppies laid as a crown, the
  second page of his whitened hair, the skeleton, weights, morphs, clips, blows, paint and hurt bake made in this repository
  (docs/creature_models/hypnos.md).
- `high_priest.s7m` (Phase 16c, 2026-12-22): the High Priest Not to Be Described in its robe, the silk-robed body and the ivory flute
  generated with Tripo AI on the author's account from the sheet's prompts (text to model; body task
  01a29c60-ad56-7291-aa5f-9b0c334b8587, gen `a1`, GLB export 01a29c64-5870-7ebe-8c36-bb21321ad90d; flute task
  01a29c61-50fa-7689-89b5-b82845a1f918, part `p1`, GLB export 01a29c64-5a27-79db-9508-37f7185b71b9; neither rigged by Tripo), and the
  one bare paw the second body's below; the cloth cut into its pieces, the skeleton, weights, clips, blows, paint and hurt bake made in
  this repository (docs/creature_models/high_priest.md).
- `high_priest_eldritch.s7m` (Phase 16c, 2026-12-22): the same with the silk slipped from it, the pale bulk and its paws, the ivory
  flute and the clay lamp generated with Tripo AI on the author's account from the sheet's prompts (text to model; body task
  01a29c6e-7cc3-7684-b1a5-3c305adf3f05, gen `a4`, GLB export 01a29c71-6d56-7b78-a092-7f287188ca1a; lamp task
  01a29c64-1ddf-73c1-8434-8efad90ec14a, part `p2`, GLB export 01a29c67-864e-7ce0-ba04-cd8d159a3c20; the flute the first body's, task
  01a29c61-50fa-7689-89b5-b82845a1f918; none rigged by Tripo), its mask and its slid silk the first body's; the skeleton, weights,
  clips, blows, paint and hurt bake made in this repository (docs/creature_models/high_priest.md).
- `star_spawn.s7m` (Phase 17a, 2026-12-22): the octopus that walks generated with Tripo AI on the author's account from its sheet's
  prompt (text to model, task 01a29ad2-b1c1-75e2-911b-155826ccff4f, gen `a2`; not rigged by Tripo); its eight arms are one arm
  generated on its own (task 01a29ad6-51b8-749d-9ecf-9015cf5ba248) and laid eight times. The joining of the two, the eyes, lids, beak
  and feelers, the skeleton, weights, clips, blows, morphs, paint and hurt bake made in this repository
  (docs/creature_models/star_spawn.md).
- `ghatanothoa.s7m` (Phase 17b, 2026-12-22): the heap generated with Tripo AI on the author's account from its sheet's prompt (text to
  model, task 01a29dbb-ff9c-7973-a9a6-8333270c1cf7, gen `a2`; not rigged by Tripo); its trunk and its tentacle each generated alone
  (tasks 01a29db7-4c41-72b7-8e6e-80795f6604c2 and 01a29dbc-0569-79e3-85fc-9336b0fbd891), the tentacle laid sixteen times. The joining
  of the three, the eyes, bars and lids, the trunk's lip and teeth, the skeleton, weights, clips, blows, paint and hurt bake made in this
  repository (docs/creature_models/ghatanothoa.md).
- `venusian_man_lizard.s7m` (Phase 18a, 2026-12-22): the Venusian man-lizard, its body, stump, snout, tentacle, sword, dart tube and
  pouch generated with Tripo AI on the author's account from the sheet's prompts (text to model; body task
  01a29e67-52ed-738d-a9f3-b5bbed3aad59, gen `a3`, GLB export 01a29e6a-b019-7292-9fc8-36f3c4e2f34a, rigged by Tripo on its biped rig,
  task 01a29e75-db30-722c-86f2-01817bc2ebfd, GLB export 01a29e7a-7cd4-7032-8a40-65a30b072225; stump task
  01a29e6c-8b34-75bf-83a5-8e5b0805be96, part `p1`, GLB export 01a29e6e-6f11-74fc-a443-5667e0133114; snout task
  01a29e6c-8ec2-7c6f-b5e1-50ce173bd04a, part `p1`, GLB export 01a29e6e-70a9-7c6e-8719-024343af4228; tentacle task
  01a29e5c-d542-7be1-8a5f-76d92bbc1257, part `p1`, GLB export 01a29e5e-aae7-7c99-8173-4469502ec48d; sword task
  01a29e67-5d5e-7eb5-b696-5a0a6b2fc06e, part `p2`, GLB export 01a29e6a-b532-7065-b656-2ace4c83c0f2; tube task
  01a29e61-753a-73fc-8f67-5097bc435c8c, part `p1`, GLB export 01a29e64-8628-7da0-b89a-e78a024481d6; pouch task
  01a29e61-79f4-7c88-ae82-f12dc8c1fbe2, part `p1`, GLB export 01a29e64-87cf-76c3-9ab0-642f691894d8); the parts' joining to the body,
  skeleton, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/venusian_man_lizard.md).
- `yekubian.s7m` (Phase 18a, 2026-12-22): the Yekubian, its trunk, arm, leg, comb and box generated with Tripo AI on the author's
  account from the sheet's prompts (text to model; body task 01a29e60-9d5c-76fb-9d61-bfe45432ea62, gen `a2`, GLB export
  01a29e64-7d81-78e0-b47c-c78975f1ea9a; arm task 01a29e60-a47f-72c7-8cd7-7b43a0c40007, part `p2`, GLB export
  01a29e64-80e6-78f7-a5ed-7dc006de4d7f, set four times; leg task 01a29e60-a7f6-7e2b-97e9-8b27afc80e3c, part `p2`, GLB export
  01a29e64-8295-7ed1-8f0e-d0d5ffa0962f, set twelve times; comb task 01a29e67-59df-7b2a-ac06-3b866e568470, part `p1`, GLB export
  01a29e6a-b378-73a0-a2b4-f18ef18731d1; box task 01a29e61-7d5f-7e15-8436-2fc1a10aa51f, part `p1`, GLB export
  01a29e64-897d-7650-8184-b3fddcb46a0a; its spikes and fringe the man-lizard's tentacle above; none rigged by Tripo), its joining,
  skeleton, weights, morphs, clips, blows, paint and hurt bake made in this repository (docs/creature_models/yekubian.md).
- `bokrug.s7m` (Phase 16d, 2026-12-22): the great water-lizard of Ib, its body, the webbed fin of its back and the lake-weed it
  wears generated with Tripo AI on the author's account from its sheet's prompts (text to model; body task
  01a29e3d-802a-7237-ba1f-bdf69ab6abc7, gen `a3`, GLB export 01a29e40-b65f-7773-986d-156dfc9d2c0d; fin task
  01a29e43-6195-7469-b48c-85981b274908, part `p1`, GLB export 01a29e4c-8ff3-75ea-b398-6a811d48eef9; weed task
  01a29e35-685b-720d-ad1c-81308488d2f8, part `p1`, GLB export 01a29e3a-41f5-786f-baed-287da1f2ba1d; none rigged by Tripo); the fin
  thinned and its web closed, the weed's fronds cut apart and laid, the second page of its waking, the skeleton, weights, morphs,
  clips, blows, paint and hurt bake made in this repository (docs/creature_models/bokrug.md).
- `great_ones.s7m` (Phase 16d, 2026-12-22): one of the gods of earth, the gowned body, the legs, the head, the crown, the halo and
  the mantle generated with Tripo AI on the author's account from its sheet's prompts (text to model; body task
  01a29e35-1760-76aa-83c3-47631b53b659, gen `a1`, rigged by Tripo as a biped (task 01a29e3a-3cb7-7c32-897a-c8bb461081ef, GLB
  export 01a29e3e-5b22-7152-be39-075f37a4f456); legs from the body of task 01a29e35-c17a-74e3-8872-a9441fb3a85e, gen `a2`, rigged
  (task 01a29e3a-3f55-73a6-9192-865578b5944e, GLB export 01a29e3d-ccb7-7881-986b-7c72a2f981b2); head task
  01a29e3a-3868-7379-b614-fb711b535f1d, part `p2`, GLB export 01a29e3c-9b90-7347-b41a-2b45fc50e4e2; crown task
  01a29e35-6d0f-78b3-a64f-adf1f08ede97, part `p1`, GLB export 01a29e3a-43b8-7b66-9fbe-767d1cfbe8d8; halo task
  01a29e35-7091-7e93-9bd1-f6ef7bffd05f, part `p1`, GLB export 01a29e3a-4574-7b2d-9414-f228caf3250d; mantle and sash task
  01a29e35-7416-7129-ae93-8f725afe149b, part `p1`, GLB export 01a29e3a-471c-72a7-8d79-f727d20abdb5); the parts joined to one body,
  the long hair cut into its locks, the skeleton, weights, morphs, clips, blows, paint and hurt bake made in this repository
  (docs/creature_models/great_ones.md).
- `rhan_tegoth.s7m` (Phase 18b, 2026-12-22): Rhan-Tegoth, his torso, head, limb, claw, lock, tuft of fur and hide generated with
  Tripo AI on the author's account from the sheet's prompts (text to model; body task 01a29fc0-360f-780a-be4d-66d140657b95, gen `a1`,
  GLB export 01a29fc1-b805-7124-b2a9-21a1a8afa025, its globe alone; head task 01a29fc5-3cfa-7747-9c51-a28a62c533e1, part `p1`, GLB
  export 01a29fc8-0d04-7656-a58e-935109497988; limb task 01a29fc0-5500-71e1-bc92-358a0753b0a1, part `p1`, GLB export
  01a29fc1-e583-7dc6-99d0-5d8a26ebf8a4, set six times; claw task 01a29fc2-e539-7140-abd3-e84d23723128, part `p1`, GLB export
  01a29fc4-603b-7706-80c1-27ac0418d94f, set six times; lock task 01a29fc1-e871-769f-8a22-e7debecf6408, part `p1`, GLB export
  01a29fc3-2250-70c6-b912-0ad0fb454911, set eight times; tuft task 01a29fc1-ebf2-77c7-b784-e50fc5602f45, part `p1`, GLB export
  01a29fc3-23f8-7c60-b9d8-71e83b633ce2; hide task 01a29fc3-3ec3-749d-9907-35882b9a50b4, part `p1`, GLB export
  01a29fc5-5432-752c-87e1-6676a2955538; none rigged by Tripo), their joining, skeleton, weights, morphs, clips, blows, paint and hurt
  bake made in this repository (docs/creature_models/rhan_tegoth.md).
- `hastur.s7m` (Phase 18c, 2026-12-23): Hastur, his robe with its hood, strip of torn cloth, sleeve, hand, face and clasp
  generated with Tripo AI on the author's account from the sheet's prompts (text to model; body task
  01a2a06a-c644-70dd-b47f-918f9c942089, gen `a1`, GLB export 01a2a06c-241e-7cd7-84a7-6ef477836572; strip task
  01a2a06e-36f3-7efc-b1b9-b5447d5628e5, part `p2`, GLB export 01a2a06f-56e0-741c-ab55-e75bd677e310, laid many times; sleeve task
  01a2a06e-3e20-71ef-b03d-29776dcb79d8, part `p2`, GLB export 01a2a06f-5a0c-79cd-94ce-e54a35164e62, set twice; hand task
  01a2a070-0e6c-799a-b03f-42f9b271cc21, part `p3`, GLB export 01a2a070-e468-7c5a-a3ee-b1571eafbec6, set twice; face task
  01a2a06e-4190-7000-8849-189b9760b5d3, part `p2`, GLB export 01a2a06f-b493-7a87-a302-d9f6172c5ab9; clasp task
  01a2a06b-4445-71c4-8326-aaa5440d30cc, part `p1`, GLB export 01a2a06c-c99d-7dda-87df-a81782415cbc; none rigged by Tripo), their
  cutting and joining, the Sign on the clasp, skeleton, weights, morphs, clips, blows, paint and hurt bake made in this
  repository (docs/creature_models/hastur.md).
- `other_gods.s7m` (Phase 20a, 2026-12-23): one of the Other Gods, its body, arm and paw generated with Tripo AI on the author's
  account from the sheet's prompts (text to model; body task 01a2a4e7-777d-76c4-9c17-1780fa5bed11, gen `a5`, GLB export
  01a2a4ea-03c8-727e-88b7-c36204f20b9f; arm task 01a2a4dd-c0e2-7155-89a7-69193092c0f3, part `p1`, GLB export
  01a2a4df-fa0b-724b-917e-1f60f3033654, laid four times; paw task 01a2a4e6-b6da-736a-b593-73f6a061ddbd, part `q3`, GLB export
  01a2a4e9-40d9-7d87-9266-0da36453d30b, set four times; none rigged by Tripo), their joining, the feelers, skeleton, weights,
  clips, blows, paint and hurt bake made in this repository (docs/creature_models/other_gods.md).
- `shub_niggurath.s7m` (Phase 20b, 2026-12-24): Shub-Niggurath, her cloud, leg, rope, horn and mouth generated with Tripo AI on the
  author's account from the sheet's prompts (text to model; cloud task 01a2a592-a407-7791-b581-0a7b09b5933b, gen `a3`, GLB export
  01a2a596-5f51-7293-ac93-22c5e2ac327c; leg task 01a2a591-dc53-7e7a-a406-2bc7e0beeeeb, part `a2`, GLB export
  01a2a594-6e1c-74fd-9607-bb536507dae9, laid eight times; rope task 01a2a591-4701-7898-a641-e2e5b8a1e2a7, part `a2`, GLB export
  01a2a593-15a9-7009-aecf-80e4d981a42f, for four ropes and twelve roots; horn task 01a2a591-4a7f-7d16-9769-848b0cfe9901, part `a1`,
  GLB export 01a2a595-8a3e-71ba-b17b-6c9329ca8218, laid twice; mouth task 01a2a58e-5f86-7986-97f2-07da3f59c179, part `a1`,
  GLB export 01a2a593-6c5c-7ba6-aeb9-5acf24f128c7, its muzzle laid seven times; none rigged by Tripo), their joining, the
  vapour, skeleton, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/shub_niggurath.md).
- `ancient_ones.s7m` (Phase 20c, 2026-12-24): the Ancient One that is fought, its cloth, stone, mitre, fold and sceptre generated
  with Tripo AI on the author's account from the sheet's prompts (text to model; cloth task 01a2a6d2-ffcb-7bfa-8e59-bff84bce8269,
  gen `a2`, GLB export 01a2a6d4-fa01-75e7-9dc3-b2b8d622d4a3; stone task 01a2a6ce-fb37-703d-9ae6-b4b0105ec8a5, gen `a1`, GLB export
  01a2a6d1-694c-7110-8c53-8c258818429f; mitre task 01a2a6d5-de99-7cd0-adad-ba1bcddf0cfc, part `a2`, GLB export
  01a2a6d7-a5bf-7dc4-99a5-5ce3d8967ba2; fold task 01a2a6d6-f098-70bb-a9d4-4d348f7af100, part `a1`, GLB export
  01a2a6d8-c8f7-76bb-8105-23e0d27caf06; sceptre task 01a2a6ce-fef0-78bf-be79-0ccc570e0219, part `a1`, GLB export
  01a2a6d0-3670-7198-8782-abbab0ab5e75; none rigged by Tripo), their joining, the signs, skeleton, weights, clips, blows, paint and
  hurt bake made in this repository (docs/creature_models/ancient_ones.md).
- `daemon_pipers.s7m` (Phase 20c, 2026-12-24): the two Daemon Pipers, their mass, arm and flute generated with Tripo AI on the
  author's account from the sheet's prompts (text to model; mass task 01a2a6d7-e277-7368-a7c8-1c325b5e54ae, gen `a4`, GLB export
  01a2a6da-1787-715f-9e51-828742e9a280; arm and paw task 01a2a6d6-f409-77d8-af9e-28bdc7f1094a, part `a3`, model
  01a2a6d7-c499-7e63-bf4b-23237e36bcde, laid five times; flute task 01a2a6cf-086d-7e71-abce-c1c65949d60a, part `a1`, model
  01a2a6cf-b1c0-7de8-8cd6-e9752d635223, laid twice; none rigged by Tripo), their joining, skeleton, weights, clips, blows, paint and
  hurt bake made in this repository (docs/creature_models/daemon_pipers.md).
- `yog_sothoth.s7m` (Phase 20d, 2026-12-24): Yog-Sothoth, his globes, skeleton, clips, blows, paint and hurt bake made in this
  repository, and nothing of him generated: a ball has no surface but the film the game's shader lays on it
  (docs/creature_models/yog_sothoth.md).
- `azathoth.s7m` (Phase 20d, 2026-12-24): Azathoth, his mass, mouth, rope and dome generated with Tripo AI on the author's account
  from the sheet's prompts (text to model; mass task 01a2a754-2457-7c94-8e99-f2d975589dc0, gen `a1`, GLB export
  01a2a756-9ed6-7c76-be8a-42ac60323769, laid twice; mouth task 01a2a754-27cf-7792-9755-62fa79251571, part `a1`, GLB export
  01a2a756-a06f-74ed-8cca-52885ebf7971, laid eight times; rope task 01a2a754-2b42-78da-9531-c73e6b53307a, part `a1`, GLB export
  01a2a755-7b46-7a24-9d65-8451dc79cfde, laid twelve times; dome task 01a2a754-6314-7a01-901e-06665585ca33, part `a2`, GLB export
  01a2a756-a21a-7c65-87e6-8730f9cfdbf4, laid four times; none rigged by Tripo), their joining, the teeth, the whirl, skeleton,
  weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/azathoth.md).
- `nyarlathotep.s7m` and `nyarlathotep_eldritch.s7m` (Phase 20e, 2026-12-24): Nyarlathotep, the Pharaoh and the Crawling Chaos, their
  pieces generated with Tripo AI on the author's account from the sheet's prompts (text to model; the Pharaoh in his linen task
  01a2a8a3-7f19-7088-b8fd-4b21546fbdb8, gen `a1`, GLB export 01a2a8a5-8d84-768a-a8a8-2431595f8587; his face task
  01a2a8a3-829a-71c9-9115-95c906bb84d4, part `a1`, GLB export 01a2a8a5-ef1c-7494-8ad5-dfa34a06df99; his crown task
  01a2a8a8-834e-75fb-a79b-2e7032d8825c, part `a3`, GLB export 01a2a8aa-228f-7636-8020-5242a12f651d; his instrument task
  01a2a8a3-8cee-70e3-b301-c7eb36e18d5d, part `a1`, GLB export 01a2a8a5-8f4c-7c41-9b9d-c701b4651f3a; the arm task
  01a2a8a5-0ebd-77c9-afe8-3b7b4e7ba50c, part `a2`, GLB export 01a2a8a8-e271-72ea-8d24-8c511d4bdac8, laid twice on the one and ten
  times on the other, and its fingers twelve times under the hem; the grey robe task 01a2a8a7-ad7e-7a75-ba7a-b8ea69b5026a, gen `a2`,
  GLB export 01a2a8ac-6898-709f-b70c-c277e05dbe38; none rigged by Tripo), their joining, the wires, the screen and what is on it,
  the hollow, skeletons, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/nyarlathotep.md).
- `zkauba.s7m` (Phase 19a, 2026-12-23): Zkauba in his disguise, the suit of clothes, wax mask, hat, muffler, mitten, claw,
  Silver Key, clock and clock hand generated with Tripo AI on the author's account from the sheet's prompts (text to model;
  clothes task 01a2a3ea-54e2-73af-add4-bbff95306341, gen `a1`, GLB export 01a2a3ec-8cf0-7718-99e5-20afaeb2ec76; mask task
  01a2a3ea-dcc8-79be-9154-53f78a85def6, part `p1`, GLB export 01a2a3ee-262c-7d92-b4a8-5302825add6b; hat task
  01a2a3ea-e034-7c69-9754-79ec946210e4, part `p1`, GLB export 01a2a3ee-27cf-75b9-a702-dced551ddd9d; muffler task
  01a2a3eb-d520-788e-b10f-517afd19e443, part `p1`, GLB export 01a2a3ef-1587-7f0f-932f-0d5d6f78a8d9; mitten task
  01a2a3ef-b1f8-7cbe-9cbb-a35c6261bcaf, part `p2`, GLB export 01a2a3f2-ebe7-7d32-85f6-bca2e229dd20, set twice; claw task
  01a2a3f9-eb0e-728d-ad79-947670e20185, part `p3`, GLB export 01a2a3fe-2aba-7402-8715-3c9e95c18236, its better talon laid many
  times; key task 01a2a3ea-8d61-7066-ac43-132e84dfaf02, part `p1`, GLB export 01a2a3ec-ac42-71da-9828-d326cd5a511e; clock task
  01a2a3f2-e828-7465-aea5-5ca29d8a6524, gen `a3`, GLB export 01a2a3f5-eb39-7592-9882-40714edf9092; clock hand task
  01a2a3ef-b57a-7048-828e-c1bfdea825da, part `p1`, GLB export 01a2a3f2-edbf-7d52-9e01-cbf02213a3c1, laid four times; the
  head of `zkauba_eldritch.s7m`, below, made small behind the mask; none rigged by Tripo), their cutting and joining, skeleton, weights, clips, blows, paint and hurt bake made in this repository
  (docs/creature_models/zkauba.md).
- `zkauba_eldritch.s7m` (Phase 19a, 2026-12-23): Zkauba of Yaddith, the trunk, head, snout and limb segment generated the same
  way (trunk task 01a2a3f2-dbc9-78f3-a02b-c34b094d44a1, gen `a3`, GLB export 01a2a3f5-cad8-76c4-a7ad-d6f1117c3719; head task
  01a2a3ea-e751-70fa-9b05-fd654cd57473, part `p1`, GLB export 01a2a3ec-adf6-7526-87a9-be620005a6cc; snout task
  01a2a3f6-d47c-7a67-8d7b-ae8ac7acc37a, part `p1`, GLB export 01a2a3fa-9f19-7ca7-9343-44b5e1a75de1; limb segment task
  01a2a3f5-c749-71e6-a38c-2c69ff0267a8, part `p2`, GLB export 01a2a3f8-d2b9-746c-8f96-ce5f7bf74468, laid for every segment of
  six limbs) with the claw, the key, the clock and the clock hand of `zkauba.s7m`; none rigged by Tripo; their cutting and
  joining, skeleton, weights, clips, blows, paint and hurt bake made in this repository (docs/creature_models/zkauba.md).
- `zann_window_thing.s7m` (Phase 19b, 2026-12-23): the Thing Beyond Erich Zann’s Window and Erich Zann himself, the window’s
  frame, casement, shutter, curtain, old man on his chair, viol, bow, sheet of music and bare boards generated with Tripo AI
  on the author's account from the sheet's prompts (text to model; frame task 01a2a510-b752-7b38-8963-c374de58ca88, part
  `p1`, GLB export 01a2a512-b745-72ff-9ed7-f4dd8f07bc15; casement task 01a2a511-0a36-73e6-85fd-6327fdf39848, part `p1`, GLB
  export 01a2a512-b8fa-728d-ad70-2a5b283b966b, set twice; shutter task 01a2a511-0f1c-772b-9a7e-8fa7d8e7eda4, part `p1`, GLB
  export 01a2a514-1653-780b-989d-e8f5f9a48bf5; curtain task 01a2a510-c1a0-750a-a7b5-e62a5807c598, part `p1`, GLB export
  01a2a512-5647-78e9-bbe5-a80199d80d54, set twice; man task 01a2a510-babd-7034-94d6-db0a22cf06f0, gen `a1`, GLB export
  01a2a514-14ad-7d0b-8542-9aef5035bf3f; viol task 01a2a514-b8c4-7a98-b1f9-405d6f5ec94a, part `p2`, GLB export
  01a2a516-a637-7315-862d-7ecd4efbd6fe; bow task 01a2a514-bc26-7cb1-910e-282b7535f094, part `p2`, GLB export
  01a2a516-a7ce-748a-8b13-cc808dd70aac; sheet task 01a2a511-15cf-7dbf-9224-2f78c0d28df3, part `p1`, GLB export
  01a2a514-17f5-7e70-823b-5871a1811e49, laid sixteen times; boards task 01a2a516-a964-7c12-8e47-c055bcdce6fe, part `p1`, GLB
  export 01a2a519-16b2-727c-8d51-40e7758ca8d4; none rigged by Tripo), their cutting and joining, the writing on the sheets,
  the strings, the dark over the sill, skeleton, weights, clips, blows, paint and hurt bake made in this repository
  (docs/creature_models/zann_window_thing.md).
- `umr_at_tawil.s7m` (Phase 19c, 2026-12-24): ’Umr at-Tawil, his cloth, the sphere, one fold and a veiled head generated
  with Tripo AI on the author's account from the sheet's prompts (text to model; cloth task
  01a2a6d8-827e-7d02-8084-308d0bbc7f45, gen `a4`, GLB export 01a2a6da-6950-74b3-8f9e-a0f4f87bf930; sphere task
  01a2a6d0-5ffc-7299-ab47-347b238fb13b, part `p1`, GLB export 01a2a6d2-4b34-7e1a-a331-b535dcf04b01; fold task
  01a2a6d0-634b-75d2-b0d8-f93effca6b09, part `p1`, GLB export 01a2a6d2-28d8-757c-a4fa-64602fb22221, set twice; head task
  01a2a6d9-2f69-73d1-aaff-5fc5f6d100a5, part `p1`, GLB export 01a2a6da-bf99-7864-be97-0eef1dfd4d6f, of which only the
  relief of its face is read, to press the cloth; none rigged by Tripo), their cutting and joining, the nimbus, the
  light, skeleton, weights, clips, blows, paint and hurt bake made in this repository
  (docs/creature_models/umr_at_tawil.md).
- `nodens.s7m` (Phase 21a, 2026-12-24): Nodens, his shell, one dolphin and one lock of hair generated with Tripo AI on the
  author's account from the sheet's prompts (text to model; god task 01a2a735-ee77-7efb-9708-01b11e4ac6e2, gen `a2`, GLB export
  task 01a2a737-aed3-7dec-afbf-202b678135fa; shell task 01a2a732-643f-7de8-8a5b-ecf5b62ade0d, part `p1`, GLB export task
  01a2a735-5107-78be-bb71-4c2c338c1314, its lower valve laid again along its own ribs; dolphin task
  01a2a732-67f3-7d02-afb8-17657a9ee1ac, part `p1`, GLB export task 01a2a733-a52d-7d2e-9239-77040b94a2df, laid twice; lock task
  01a2a736-abb0-7dc7-b78f-6dcf0cd7a072, part `p2`, GLB export task 01a2a737-ebe8-77fa-90a1-d1082406f17a, laid twelve times; none
  rigged by Tripo), worn in Tripo's own textures, baked and evened here; their joining, the flames, skeleton, weights, morphs, clips,
  blows and hurt bake made in this repository (docs/creature_models/nodens.md).
- `tritons.s7m` (Phase 21a, 2026-12-24): a triton of Nodens's court and his conch generated with Tripo AI on the author's account
  from the sheet's prompts (text to model; body task 01a2a732-39b9-7c6f-a0ad-1ebf1b8a0a01, gen `a1b`, GLB export task
  01a2a733-a2b5-72ee-acdd-e0a6308a8efa; conch task 01a2a732-b15a-7d68-adb2-c83604407a4f, part `p1`, GLB export task
  01a2a735-5363-7761-aadf-9748fa62be0c; none rigged by Tripo), worn in Tripo's own textures, baked and evened here; its hip evened and its
  fluke widened, its skeleton, weights, morphs, clips, blows and hurt bake made in this repository (docs/creature_models/tritons.md).
- `cats_of_ulthar.s7m` (Phase 21b, 2026-12-24): the old general of Ulthar's cats generated with Tripo AI on the author's account from
  the sheet's prompt (text to model; task 01a2a8a9-f01f-7d8d-a2fc-b5ea2c247e90, gen `a2`, GLB export task
  01a2a8ad-45bb-7022-a68f-f78ee25e3e16; not rigged by Tripo), worn in Tripo's own texture, baked here; stood square, its tail
  grown, its skeleton, weights, morph, clips, blows and hurt bake made in this repository (docs/creature_models/cats_of_ulthar.md).
- `pickman.s7m` (Phase 21b, 2026-12-24): Richard Upton Pickman generated with Tripo AI on the author's account from the sheet's
  prompt (text to model; task 01a2a8ae-e7aa-77c7-8f7b-2dfeb29769fc, gen `a4`, GLB export task
  01a2a8b1-66ad-7889-81e0-0132dcb522a9; not rigged by Tripo), and the javelin the man of Leng's spear (above); worn in Tripo's
  own textures, baked here; its fingers and jaw parted, its skeleton, weights, clips, blows and hurt bake made in this repository
  (docs/creature_models/pickman.md).
- `nasht_kaman_thah.s7m` (Phase 21c, 2026-12-24): the priests Nasht and Kaman-Thah generated with Tripo AI on the author's account
  from the sheet's prompts (text to model; Nasht task 01a2a91d-5812-7101-a451-d741847268a4, gen `nasht-a2`; Kaman-Thah task
  01a2a91d-5bac-705f-8d72-35b914e876eb, gen `kaman-a2`; their crowns of two takes, tasks 01a2a919-8060-7ead-b806-f3f136ac65a1
  and 01a2a91d-5f15-7e5d-ad99-ca6f34a213ce; not rigged by Tripo), worn in Tripo's own textures, baked here; sleeves, beards and
  robes parted, their skeletons, weights, clips, blows and hurt bake made in this repository
  (docs/creature_models/nasht_kaman_thah.md).
- `yithian_archivist.s7m` (Phase 21d, 2026-12-24): the body is the Yithian's own eight pieces (`yithian.s7m`, above); what he carries is cut here from
  pieces generated with Tripo AI on the author's account for other creatures' sheets, in their own textures: the satchels and straps from Simon Orne's
  body (model 01a2526a-cd0e-7cc5-a7d2-b74763a51dfd), the cases from the Yekubian's box (01a29e63-9379-7bc5-b285-0f53a79a73fb), the mirror and wheels
  from Hastur's clasp (01a2a06c-5082-74da-95a4-d59d9c579e3e), the rods and the pen from the Man-Lizard's tube
  (01a29e63-4acf-73ae-9de9-0acf362d56b9); his skeleton, weights, clips, blows and hurt bake made in this repository
  (docs/creature_models/yithian_archivist.md).

## Their pictures (2026-12-28)

Since that day a creature with a body made by Tripo AI wears the very picture the generator made with it (2048 px a side), on
its own unwrap, not baked and not painted over: `public/creatures/textures/<body>.jpg` is the downloaded file's picture, byte
for byte, or, where nobody could see all of it, the same made smaller (`<body>_<side>.jpg`). Which picture belongs to which
model stands in the model's own file and in its sheet (docs/creature_models). The tasks they come from are the ones given with
the bodies above. "Repainted", where an entry says it, is what was done to the page it wore before. Not the generator's to the
byte are:

- **mended, on the generator's own picture** (159 of the 219, and 11 pictures that are one of them taken once more in another
  colour), only where it went against the tale or where the pieces of one body did not agree, by a script that turns a hue,
  balances a light or lays the picture's own matter over a place, never by a brush (`tools/creatures/mends/`, each with the
  words it answers to): `ancient_ones`, `ancient_ones_a2`, `ancient_ones_fold`, `ancient_ones_mitre2`, `ancient_ones_sceptre`,
  `azathoth_dome`, `azathoth_mass`, `azathoth_mouth`, `azathoth_rope`, `beast_in_the_cave`, `being_of_ib`, `being_of_ib_ears`,
  `being_of_ib_platter`, `black_man`, `bokrug`, `bokrug_fin`, `bokrug_weed`, `cat_from_saturn`, `charles_le_sorcier`,
  `colossus_feeder`, `colossus_source2`, `colossus_source3`, `cthulhu`, `cthulhu_cultist`, `curwen_pit_thing`,
  `daemon_pipers_a4`, `daemon_pipers_flute`, `daemon_pipers_paw3`, `dagon_priest`, `deep_one`, `dhole`, `dr_munoz`,
  `dunwich_body`, `dunwich_rope`, `dunwich_trunk2`, `edward_hutchinson`, `elder_thing`, `elder_thing_a1`, `ephraim_waite`,
  `eryx_pouch`, `eryx_snout`, `eryx_stump`, `eryx_sword`, `eryx_tentacle`, `father_dagon`, `flying_polyp_boss`, `ghast`,
  `ghatanothoa`, `ghatanothoa_root`, `ghatanothoa_trunk`, `gnoph_keh`, `gnorri`, `gnorri_fin`, `great_ones`, `great_ones_head`,
  `great_ones_legs`, `great_ones_mantle`, `great_ones_sash`, `gug`, `gug_arm`, `gug_head`, `gyaa_yothn`, `hastur_clasp`,
  `hastur_face`, `hastur_hand`, `hastur_robe`, `hastur_sleeve`, `hastur_strip`, `high_priest_eldritch`, `innsmouth_hybrid`,
  `joseph_curwen`, `kaman`, `keziah_mason`, `kn_yan_dweller`, `lilith`, `lilith_horn`, `lilith_wing`, `man_of_leng`,
  `martense_degenerate`, `martins_beach_horror`, `medusa_gorgon`, `mi_go`, `moon_beast`, `mother_hydra_neck`,
  `mother_hydra_tendril`, `mother_hydra_torso`, `nasht`, `night_gaunt`, `nodens`, `nodens_lock`, `nug`, `nyarlathotep_arm`,
  `nyarlathotep_arm_brown`, `nyarlathotep_arm_dark`, `nyarlathotep_arm_old`, `nyarlathotep_arm_young`, `nyarlathotep_crown`,
  `nyarlathotep_robe2`, `other_gods`, `other_gods_arm`, `other_gods_paw`, `pickman`, `pshent2`, `rhan_claw`, `rhan_head`,
  `rhan_hide`, `rhan_limb`, `rhan_lock`, `rhan_tegoth`, `serpent_man`, `serpent_man_eldritch`, `shantak`, `shoggoth`,
  `shoggoth_boss`, `shoggoth_boss_tentacle`, `shub_niggurath`, `shub_niggurath_horn`, `shub_niggurath_leg`,
  `shub_niggurath_mouth`, `shub_niggurath_rope`, `simon_orne`, `star_spawn`, `star_spawn_arm`, `terrible_old_man`, `the_hound`,
  `the_outsider`, `thousand_young`, `tritons`, `tsathoggua`, `tsathoggua_ear`, `umr_body_a4`, `umr_fold_p1`, `umr_sphere_p1`,
  `venusian_man_lizard`, `wamp`, `wamp_leg`, `whisperer`, `wilbur_whateley`, `wilbur_whateley_leg`, `wilbur_whateley_trunk`,
  `yeb`, `yeb_tendril`, `yekubian`, `yekubian_arm`, `yekubian_box`, `yithian_case`, `yithian_claw`, `yithian_cone`,
  `yithian_feeler`, `yithian_limb3`, `yithian_mirror`, `yithian_pen`, `yithian_weapon`, `yithian_wheel`, `ym_bhi`,
  `zann_boards`, `zann_curtain`, `zann_frame`, `zann_man`, `zann_sheet`, `zkauba_arm`, `zkauba_clock`, `zkauba_clothes`,
  `zkauba_head`, `zkauba_hidden`, `zkauba_key`, `zkauba_mitten`, `zkauba_snout`, `zkauba_trunk`, `zoog`;
- **sampled a second time from the originals' own colours**, for pieces that are laid on a body many times over
  (`<id>_laid.jpg`): `albino_penguin`, `ancient_ones`, `azathoth`, `beast_in_the_cave`, `being_of_ib`, `black_man`, `bokrug`,
  `cat_from_saturn`, `cats_of_ulthar`, `charles_le_sorcier`, `colossus_pyramids`, `cthulhu`, `cthulhu_cultist`,
  `curwen_pit_thing`, `daemon_pipers`, `dagon_priest`, `deep_one`, `deep_one_eldritch`, `dhole`, `dr_munoz`, `dunwich_horror`,
  `edward_hutchinson`, `elder_thing`, `ephraim_waite`, `exham_troglodyte`, `father_dagon`, `flying_polyp`, `flying_polyp_boss`,
  `ghast`, `ghatanothoa`, `ghoul`, `gnoph_keh`, `gnorri`, `great_ones`, `gug`, `gyaa_yothn`, `hastur`, `high_priest`,
  `high_priest_eldritch`, `hybrid_mummy`, `hypnos`, `innsmouth_hybrid`, `joseph_curwen`, `keziah_mason`, `kn_yan_dweller`,
  `lilith`, `man_of_leng`, `martense_degenerate`, `martins_beach_horror`, `medusa_gorgon`, `mi_go`, `moon_beast`,
  `mother_hydra`, `nameless_city_reptile`, `nasht_kaman_thah`, `night_gaunt`, `nodens`, `nug`, `nyarlathotep`,
  `nyarlathotep_eldritch`, `other_gods`, `pickman`, `reanimated_corpse`, `rhan_tegoth`, `serpent_man`, `serpent_man_eldritch`,
  `shantak`, `shoggoth`, `shoggoth_boss`, `shub_niggurath`, `simon_orne`, `star_spawn`, `terrible_old_man`, `the_hound`,
  `the_outsider`, `thousand_young`, `tritons`, `tsathoggua`, `umr_at_tawil`, `venusian_man_lizard`, `wamp`, `whisperer`,
  `whisperer_eldritch`, `wilbur_whateley`, `winged_hybrid`, `yeb`, `yekubian`, `yig`, `yithian`, `yithian_archivist`, `ym_bhi`,
  `zann_window_thing`, `zkauba`, `zkauba_eldritch`, `zoog`;
- **painted by this repository** for the bodies built in code, in matter cut from the pictures of other creatures here
  (`<id>_painted.jpg`, `tools/creatures/wear_swatch.py`): `being_from_beyond`, `brown_jenkin`, `child_of_yig`, `formless_spawn`,
  `haunter_of_the_dark`, `rat_swarm`, `shunned_house_entity`, `the_unnamable`;
- **taken once more in another colour**, for another part of the same cloth, skin or metal: `great_ones_sash` (of
  `great_ones_mantle`), `nyarlathotep_arm_brown` (of `nyarlathotep_arm`), `nyarlathotep_arm_dark` (of `nyarlathotep_arm`),
  `nyarlathotep_arm_old` (of `nyarlathotep_arm`), `nyarlathotep_arm_young` (of `nyarlathotep_arm`), `yithian_case` (of
  `yekubian_box`), `yithian_mirror` (of `hastur_clasp`), `yithian_wheel` (of `hastur_clasp`), `zkauba_hidden` (of
  `zkauba_head`);
- **a second skin** made from the first (`<body>_<skin>.jpg`): `ephraim_waite_eldritch`, `ephraim_waite_laid_eldritch`,
  `ghoul_eldritch`, `ghoul_laid_eldritch`, `hypnos_head_1408_white`, `hypnos_laid_white`, `innsmouth_hybrid_eldritch`,
  `innsmouth_hybrid_laid_eldritch`, `mi_go_eldritch`, `mi_go_laid_eldritch`, `mi_go_wings_eldritch`, `umr_body_a4_gazing`;
- **what no generator made of a body** (a knife, a rope, a flute, an eye set in): painted by the creature's own painter, in
  small patches inside its model file, in the colours of what it joins.
