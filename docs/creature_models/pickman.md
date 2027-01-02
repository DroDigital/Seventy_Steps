# 86. Richard Upton Pickman

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `pickman` · ally · `ally` · built (Phase 21b, 2026-12-24)

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) finds him in the vale of
ghouls. “There, on a tombstone of 1768 stolen from the Granary Burying Ground in Boston, sat the ghoul which was once
the artist Richard Upton Pickman. It was naked and rubbery, and had acquired so much of the ghoulish physiognomy that
its human origin was already obscure. But it still remembered a little English, and was able to converse with Carter in
grunts and monosyllables, helped out now and then by the glibbering of ghouls.” He becomes “that proud and influential
ghoul”, a chief: “at a brisk meep from Pickman the whole shocking army rose”. “The scattered spears and javelins he
collected, and with Pickman’s approval distributed among the ghouls”; then “javelins began to fly from both sides”. He
keeps the galley waiting while he “dressed the wounds of the injured men”.

[Pickman’s Model](https://www.hplovecraft.com/writings/texts/fiction/pm.aspx) gives the kind he joined: “roughly
bipedal”, “a forward slumping, and a vaguely canine cast”, “a kind of unpleasant rubberiness”, and the famous one, with
“the dog face with its pointed ears, bloodshot eyes, flat nose, and drooling lips”, “the scaly claws”, “the mould-caked
body”, “the half-hooved feet”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “Its human origin was already obscure” | A thick olive ghoul | **A ghoul, and only then a man.** A dog’s face on which the brow and the set of the eyes are still somebody’s. |
| “Naked and rubbery”, “mould-caked” | Naked, olive, stained down the chest | Keep the olive, the mould and the stains. No rag, no smock, no palette. |
| “Bloodshot eyes” | Bright white eyes | Bloodshot, wet, **not lit**. |
| “Slumping”; “proud and influential” | Hunched | The slump is there, and he straightens out of it to give an order. |
| “Scaly claws”; an artist | Clawed hands | Claws on hands that still hold a thing between finger and thumb. |
| “Spears and javelins” shared out “with Pickman’s approval” | Empty hands | **He carries a javelin**, one of the moon-beasts’ iron ones. |

## Body and motion

**H / R / aim** 1.870 / 0.484 / 1.122 m. 900 HP, 80 poise, damage 26, speed 4 m/s, blood `dark`, voice `meep`. About 62
bones: a biped of his own proportions, a jaw, two ears of two bones, every finger, the javelin on `handR` with
`spearTip`.

At rest he squats as on his gravestone, the javelin across his knees, and looks at things: head on one side, then the
other, one claw drawing a line in the dust. He walks upright for three steps and then forgets and slumps. At a run he
goes on three limbs, the javelin held clear. Struck, he barks. He dies trying to sit.

Field note today: “Good company, in his way, and keeps a fine studio.” The studio was in the North End, before.
Proposed: *Richard Upton Pickman, painter of Boston, who is now one of the things he painted. He sits on a gravestone
stolen from the Granary Burying Ground, commands a good many ghouls, and still remembers a little English.*

## What he must not be taken for

**The ghoul** (`ghoul`) walks the same Dreamlands and is an enemy. Its model is grey, gaunt, folded almost double, arms
to the ground, with a long muzzle. The tale makes them one kind, so the kinship stays and the differences must be large:
Pickman is broader and olive, holds himself straighter, has a short flat-nosed face, and has an iron javelin in his
hand, which no ghoul in the game has. His mesh, page, skeleton and clips are his own; nothing of
`tools/creatures/creatures/ghoul*.py` is changed. His blows share no shape with `ghoul_snap`, its rake, its worry, its
bound or its bone.

The javelin is the man of Leng’s Tripo spear, read and never changed, as the moon-beast’s is: the tale has the ghouls
armed out of that very garrison. When it is thrown his hand is empty through the recovery and he takes the next from the
ground behind him.

## Proposed §10 attacks

He keeps his bite, now the end of a chain, and his sweep, now the javelin’s butt.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `pickman_butt` · sweep | 20/5/20 | 0.75 | He clubs across with the `spear`’s butt end. A wooden knock. |
| `pickman_lever` · slam | 40/5/34 | 1.20 | Both hands high on the `spear` and down, as three ghouls worked “a tombstone lever”. An iron clang and a split in the ground. |
| `pickman_gnaw` · combo | 24/6/6 | 0.45 | A short jab of the `spear`… |
| `pickman_gnaw_2` · combo_2 | 16/6/8 | 0.45 | …`clawL` hooks round behind it… |
| `pickman_gnaw_3` · combo_3 | 34/5/36 | 1.00 | …and he remembers what he is, and bites: `jaw`. Drool, a wet snap. |
| `pickman_thrust` · lunge | 30/8/32 | 1.00 | Two running steps and the `spear` at full length, 2.4 m. |
| `pickman_javelin` · projectile | 48/1/40 | 0.90 | He draws back `handR`, sights along it like a man measuring with a pencil, and throws from `spearTip`. A whistle. |
| `pickman_meep` · eruption | 46/1/38 | 0.40 | “A brisk meep from Pickman”: the `head` snaps up, and three javelins come down one after another out of the dark, from ghouls nobody sees. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `pickman_butt` | 0–2.1 | 1.40 | 0.35 | 0.50 | −70° to 45° | — |
| `pickman_lever` | 0–2.6 | 1.60 | 0.50 | 0.35 | 0° to 0° | 0.30 |
| `pickman_gnaw` | 0–2.4 | 1.50 | 0.30 | 0.55 | 20° to −20° | 0.50 |
| `pickman_gnaw_2` | link | 1.10 | 0.45 | 0.60 | −60° to 40° | 0.50 |
| `pickman_gnaw_3` | link | 1.00 | 0.45 | 0.65 | 0° to 0° | 0.90 |
| `pickman_thrust` | 1.8–4.6 | 1.80 | 0.30 | 0.55 | 0° to 0° | 2.40 |

The data’s own reach; the game scales it by `k`. `pickman_javelin` picks 4–17, 12 m/s, radius 0.28; `pickman_meep` picks
2.4–14, 3 marks within 1.1 m of the target, radius 0.6, falling 42 frames after, 10 apart. `k` is 1. The volley needs a
mark look of its own (`javelin`): it falls from above and stands in the ground a moment. The bolt’s form `javelin`
exists already.

## Invented, fitting

That he carries the javelin himself. The way he sights along it, and the line he draws in the dust. That his ghouls
throw unseen. The manner of his death.

## Page and paint

Standard budget: 5,000 / 2,500 / 1,150 triangles, one 256 px page (both as built: the last section has them now). Olive going
to grey-green, mould in soft pale blooms on the shoulders and thighs, brown-red down the jaw and breast; rubber’s dull shine,
no gloss.

## Tripo

Five requests, four generations (one was refused before it was made): text to model, family `hd`, `v3.5-20261108`,
textured, unrigged; each prompt sent exactly as it stands here. No part was made for him: his own ears and hands
served. The javelin is the man of Leng’s spear (model `01a298f3-20b7-7d12-9305-5ca92aab339f`), exported again and read.

**Built: `s21b-pickman-a4-20261224`**, task `01a2a8ae-e7aa-77c7-8f7b-2dfeb29769fc`, model
`01a2a8b1-0ea4-72c3-8a56-d3160dcdef97`, GLB export task `01a2a8b1-66ad-7889-81e0-0132dcb522a9`: the blunt dog’s face with
a man’s brow over it, pointed ears, five fingers to the hand, a broad chest; it gave him toes where hooves were asked.

> A ghoul chieftain from H. P. Lovecraft's "Pickman's Model", a fantasy monster for a video game: a satyr-legged dog-
> headed man. Full body, neutral A-pose, standing upright on two legs that end in black cloven hooves, like a goat's
> or a bull's: each foot is one hard hoof split into two halves, no toes, no claws on the feet. Facing straight ahead,
> symmetric. Tall and broad-shouldered, a strong wide chest, thick neck, long back, flat belly, narrow hips, height
> about seven heads. Smooth, damp, rubbery hide without bumps, deep olive green going to grey-green, with a few soft
> flat pale patches of grey-white mould painted on the shoulders and thighs, dark rust-brown about the jaw, throat and
> upper chest. The head is a dog's: a short blunt bulldog muzzle with a flat black nose, loose drooping lips over a
> dog's canine teeth, jaws a little open; two large upright pointed dog ears; a lined thoughtful human forehead over
> sad, intelligent, deep-set bloodshot dark eyes. No hair. Long arms held at forty-five degrees well away from the
> sides, long open hands with four separate straight fingers and a thumb, each with a short blunt dark claw, palms
> facing inward. Grim realistic sculpture, proud, commanding, not cartoon. No weapon, no base.

Negative prompt: `toes, toe claws, paws, human feet, lumps, warts, boils, pimples, beads, bumps, barnacles, fat, pot belly, dwarf, squat, short legs, gorilla, troll, ogre, orc, goblin, human teeth, grin, human nose, long wolf snout, werewolf, folded ears, floppy ears, horns, fur, hair, beard, tail, wings, rags, belt, jewellery, weapon, closed fists, T-pose, arms touching sides, legs together, on all fours, skeleton, emaciated, glowing eyes, pale white skin, stone statue, stone base, pedestal, cartoon, cute, toy`

**Not used: `s21b-pickman-a3-20261224`**, task `01a2a8aa-2c84-70a4-b0ef-0d66482e7fb6`, model
`01a2a8ab-cba5-7421-a970-73461434b503`: folded ears, broad and squat, warts.

> A ghoul chieftain from H. P. Lovecraft's "Pickman's Model", a fantasy monster for a video game. Full body, neutral
> A-pose, standing on two legs, facing straight ahead, symmetric. A big, broad, heavy-shouldered, roughly bipedal
> creature with the build of an old mastiff: wide deep chest, thick neck slumped forward, strong back, flat belly,
> sturdy bent legs. Smooth, damp, rubbery hide, deep olive green going to grey-green, with soft flat pale patches of
> grey-white mould on the shoulders and thighs, dark rust-brown about the jaw, throat and upper chest. Its head is a
> dog's: a short blunt bulldog-like muzzle with a flat black nose, loose drooping lips over a dog's canine teeth, the
> jaws a little open; large pointed dog ears; a lined thoughtful human forehead and brow ridge over sad, intelligent,
> deep-set bloodshot dark eyes. No hair. Long powerful arms hang at forty-five degrees well away from the sides and
> end in long open hands, four fingers and a thumb each clearly separate with a blunt dark claw, palms facing inward.
> Each leg ends in a half-hooved foot: two broad blunt black cloven hoof-like toes, no separate small toes. Grim
> realistic sculpture, proud, commanding, not cartoon. No weapon, no base.

Negative prompt: `fat, pot belly, troll, ogre, orc, goblin, human teeth, molars, grin, smile, lumps, warts, boils, pimples, human nose, long wolf snout, werewolf, fur, hair, beard, tail, wings, horns, rags, belt, jewellery, weapon, closed fists, arms straight out, T-pose, arms touching sides, legs together, on all fours, skeleton, emaciated, five toes, human feet, dog paws, long toe claws, glowing eyes, bodybuilder, pale white skin, stone statue, stone base, pedestal, cartoon, cute, toy`

**Not used: `s21b-pickman-a2b-20261224`**, task `01a2a8a5-7b1a-7e9d-9ae7-e30d48ef184f`, model
`01a2a8a7-8d79-7265-b2a3-d793078b7c62`: seen in its preview only.

> A ghoul from H. P. Lovecraft's "Pickman's Model", a fantasy monster for a video game. Full body, neutral A-pose,
> standing on two legs, facing straight ahead, symmetric. A tall, lean, broad-shouldered, roughly bipedal creature
> with the build of a hungry hound: deep ribbed chest, flat hollow belly, narrow hips, strong sloping shoulders, thick
> neck slumped forward. Smooth, damp, rubbery hide like a seal's, dark olive going to grey-green, with soft flat pale
> patches of grey mould on the shoulders and thighs, darker rust-brown about the jaw and throat. Its head is a dog's:
> a short blunt bulldog-like muzzle with a flat black nose, loose drooping lips over a dog's canine teeth, the jaws a
> little open; large pointed dog ears set high on the skull; a lined thoughtful forehead and sad, intelligent, deep-
> set dark eyes. No hair. Long sinewy arms held well away from the sides end in long open hands, five separate fingers
> each with a blunt dark claw, palms facing inward. Long bent legs apart, ending in dark half-hooved feet with two
> blunt hoof-like toes. Grim realistic sculpture, proud, not cartoon. No weapon, no base.

Negative prompt: `fat, pot belly, big belly, chubby, troll, ogre, orc, goblin, human teeth, molars, grin, smile, lumps, warts, boils, pimples, human nose, long wolf snout, werewolf, fur, hair, beard, tail, wings, horns, rags, belt, jewellery, weapon, closed fists, arms touching sides, legs together, on all fours, skeleton, exposed bones, glowing eyes, bodybuilder, squat, short legs, stone base, pedestal, cartoon, cute, toy`

**Refused before it was made: `s21b-pickman-a2-20261224`**, by the service’s own moderation; asked for again in other
words as `a2b`.

> A ghoul from H. P. Lovecraft's "Pickman's Model": the creature that was once the painter Richard Upton Pickman. Full
> body, neutral A-pose, standing on two legs, facing straight ahead, symmetric. A tall gaunt-bellied, broad-
> shouldered, roughly bipedal creature with the build of a hungry hound: deep ribbed chest, flat hollow belly, narrow
> hips, strong sloping shoulders, thick neck slumped forward. Hide smooth, damp and rubbery, dark olive going to grey-
> green, with soft flat pale patches of grey mould on the shoulders and thighs, stained dark red-brown down the jaw,
> throat and breast. Its head is a dog's: a short blunt bulldog-like muzzle with a flat black nose, loose drooping
> lips over a dog's canine teeth, the jaws a little open; large pointed dog ears set high on the skull; but a man's
> lined thoughtful forehead and a man's sad intelligent deep-set bloodshot dark eyes. No hair. Long sinewy arms held
> well away from the body end in long open hands, five separate fingers each with a blunt dark claw, palms facing the
> body. Long bent legs apart, ending in dark half-hooved feet, two blunt hoof-like toes. Smooth sexless body. Grim
> realistic horror sculpture, proud, not cartoon. No clothes, no weapon, no base.

Negative prompt: `fat, obese, pot belly, big belly, chubby, troll, ogre, orc, goblin, human teeth, molars, grin, smile, lumps, warts, pustules, tumors, boils, pimples, human nose, long wolf snout, werewolf, fur, hair, beard, tail, wings, horns, clothes, loincloth, rags, belt, jewellery, weapon, closed fists, arms touching body, legs together, on all fours, skeleton, exposed bones, glowing eyes, nipples, genitals, bodybuilder, squat, short legs, stone base, pedestal, cartoon, cute, toy`

**Not used: `s21b-pickman-a1-20261224`**, task `01a2a8a3-4385-72bc-9820-2c31d8129bbe`, model
`01a2a8a4-d7b9-7a83-b3ee-47941c1127f5`: a pot-bellied troll.

> The ghoul that was once the painter Richard Upton Pickman, from H. P. Lovecraft's "The Dream-Quest of Unknown
> Kadath" and "Pickman's Model", full body, neutral A-pose, standing on two legs, facing straight ahead, symmetric.
> One heavy, broad-shouldered, roughly bipedal ghoul with a forward slump of the back and neck, its hide thick,
> rubbery and olive grey-green, caked in soft pale patches of mould on the shoulders and thighs, stained dark red-
> brown down the jaw and breast. A short flat-nosed dog-like face in which something human is left in the brow and the
> set of the eyes: small wet bloodshot eyes, pointed ears, a wide mouth with loose drooling lips and yellowed canine
> teeth, slightly parted. Bald. Long heavy arms held well away from the body end in big open hands with scaly skin,
> every finger clearly separate, each with a blunt claw, palms facing the body. Sturdy bent legs apart, ending in
> half-hooved feet. Smooth sexless body. Grim realistic horror, proud and intelligent, not cartoon. No clothes, no
> weapon, no base.

Negative prompt: `long muzzle, wolf snout, werewolf, fur, hair, mane, beard, tail, wings, horns, clothes, loincloth, rags, belt, jewellery, weapon, paintbrush, palette, closed fists, arms touching body, legs together, on all fours, emaciated, skeleton, exposed bones, glowing eyes, human nose, genitals, bodybuilder, stone base, pedestal, gravestone, cartoon, cute, toy`

## Built (Phase 21b, 2026-12-24)

Drawn under `?models` and `?spawn=pickman`: the standard budget (5,000 / 2,500 / 1,150 triangles, one page of 256 px), 51
bones, 18 clips, 0.5 MB. The skeleton, weights and clips are this repository’s (`tools/creatures/creatures/pickman*.py`);
nothing of the ghoul’s is used or changed.

- **The body.** Two things the generator closed are opened: his fingers, which it ran together, are parted along the
  grooves between them, and his lower jaw is cut free of the lips that hang over it, so that he can bite.
- **He goes in a slump** that a clip may take off him: he stands 1.95 m to the ears’ tips when he remembers himself, to meep
  and to strike, and 1.87 m as he goes.
- **The javelin is held, not stuck on.** It lies across the palm under closed fingers, turns in them, slides through the
  fist, and is brought to its mark by his whole arm, within what a man’s wrist can do (`pickman_hold.py`).
- **His page is Tripo’s own texture**, baked with every highlight. It had lit him from a cold sky, blue-white on all he turns
  up to it, and by moon that made a white thing of him: those places take the olive he has everywhere else, each as
  light as it was. Both eyes are the bloodshot one; the inside of the mouth is drawn. (Since 2026-12-28 the picture is worn
  unbaked, and the olive and the eye are put right on the picture itself: the last section.)
- **How it moves.** He squats, draws a line in the dust and looks at it. He walks as a man for three strides, forgets, slumps,
  and remembers. He runs on three limbs. He dies looking for a gravestone to sit on that is not there.
- **His ghouls’ javelins** fall one after another out of the dark and stand in the ground a moment (`fallenJavelins.ts`).

What is not as the paper had it: the butt’s pick ends at 2.1 m, where the blow does; he has 51 bones, not 62; and his feet
have toes with a hoof’s bend, not half a hoof.

## Proof pictures (photographed in the running game)

- [pickman_turn.png](pickman_turn.png): his four sides by moon and by lantern, and beside his sprite
- [pickman_clips.png](pickman_clips.png): squatting, walking, running, struck, reeling, dying
- [pickman_blows.png](pickman_blows.png): the eight blows at the frames they strike, and the javelins falling

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`pickman`, 2048 px a side), on one sheet of 2048 × 2168: 861 texels to
the metre where the baked page had 80. The few triangles that no cut could put right, 1 % of its surface, wear a picture sampled anew from the original's own
colours (`pickman_laid.jpg`). Cut along the picture's islands, its three levels have 10,021 / 4,572 / 2,260 triangles (they had 5,000 / 2,500 / 1,150); shape,
bones, clips and hurt shapes are as they were. The file is 1,004 kB (was 522). What no generator made of it, 6 % of its surface, is painted by its painter, at
the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/pickman.py`): “bloodshot eyes”, “the mould-caked body”, “a kind of unpleasant rubberiness” (Pickman's Model). His left eye came with a
white window in it and the right one bloodshot: the right one is on both. And all he turns up to the sky, and the whole of his back, came the blue-white of
plaster, on a body olive before and below: it takes the olive too, each place as light as it was. His nose and lips, his ears, his claws and the raw of his
throat stay.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Two things are left to his painter: the inside of the mouth, which the generator closed, and the javelin, whose iron he reads from the man of Leng's spear.
The olive and the eye were his too; they are the mend's now, so a change to either is made there. His eyes are bloodshot and not lit. His back is one even
olive, where his front keeps the mould's blooms: that is the generator's, and is left.
