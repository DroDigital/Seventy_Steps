# 47. Tsathoggua

[Phase 15 attack review](../CREATURE_REVIEWS.md#47-tsathoggua) · `tsathoggua` · great old one · built (Phase 15c, 2026-12-18)

[The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) describes a “very terrible black toad-idol” and
distinguishes the living slime from the god. [The Whisperer in Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx)
calls him an “amorphous, toad-like god-creature”. Preserve both the recognisable weight of a seated toad and a flank
that can settle far beyond the limits of an ordinary rib cage.

| The tale says | The sprite says | The model does |
|---|---|---|
| Black, toad-like | Broad mottled back, small forefeet, hooded paired eyes and an enormous mouth. Frames 2169, 2190, 2182, 2190m, 2178, 2179. | Black-brown skin with a short dark nap over shoulders and back as in the death note. The two heavy lids can close independently. |
| The worshippers are separate beings | The body swells around a circular gape | Keep the forefeet visible even at full gape. A soft belly settles over them. Give the tongue its own retracting chain. No permanent tendrils. |

## Body, contact and motion

**H / R / aim** 3.600 / 2.160 / 2.160 m, `k` 1.895. 4,350 HP, 1,500 poise, damage 24, speed 1.8 m/s,
aura 6, sanity damage 12. Keep the dozing field note. Fit an unrigged toad base to a low skeleton, two cheek folds,
throat, slack belly and articulated wrists. Build the tongue and mouth lining separately. Stow the tongue in the
mouth at rest. Connect `tongueTip`, `belly`, `chin`, `jaw`, `throat`, both `forefeet` and the rear haunches to the
blows in §47. Use `mouth` as the common release point and animate the organ that feeds it.

A breath fills one cheek before the other, followed by a late blink. The hind legs pull the bulk forward in short
surges. The turn is a pair of clumsy hand placements. Ensure both palms touch before the belly settles. Test the
jaw and tongue together at full extension. Black split on a killing blow, preserving the lids for the fall.

## Shots and phases

- `cutscenesBoss.ts` gives 3.4 / 3.0 / 2.8 s. The 0.1 s croak sounds in the dark. One lid rises as the picture clears,
  the throat gives on the 3.4 s groan, and the 3.6 s ash must leave the face readable through the close shot.
- At 50% the forefeet part and [two Spawn](formless_spawn.md) rise as the hall darkens. At 20% draw the body high on
  its haunches for the yawn, wave and gulp. Retain the darkness hook. The two transitions need separate silhouettes.
- `cutscenesFall.ts` gives 3.0 / 2.2 / 2.0 s. Let the nearer eye be the last to close, then let the belly spread.
  `bossDeathsDeep.ts` supplies the ooze, widening to 1.35 and flattening to 0.45. Avoid applying those scales twice.
  Check the last croak and fade at 4.8 s, looking down over the spreading body.

## Invented, fitting

The nap comes from the game’s death direction. Tongue reach, casting slime, clouds, suction and the yawn belong to
the existing fight. Make the black slime originate in the mouth or beneath the belly. Keep the Spawn distinct from
cast material. No new summon on a spit or a pool.

## Page and paint

(As planned. He wears the pictures of his body and of the ear since 2026-12-28: the last section.)
Use the 1024 px page to separate close brown-black fur on the back from smoother throat folds and
the damp inside of the mouth. The crease under each lid should remain visible during the first darkness.
Unwrap the tongue near full reach. Check both its root and tip when folded back into the mouth.

Draft Tripo prompt for the seated body

> One massive low black toad-like being, soft heavy sides spreading onto the ground, short dark fur along
> the broad shoulders and back. Enormous slack mouth with a visible rim, two deep-set eyes under sleepy lids,
> loose cheeks, small forefeet set apart and folded rear haunches. Drowsy seated pose, mouth barely open.
> No pedestal, surrounding slime, tentacles or extra creatures.

## Reference synthesis (2026-12-18)

The author found the first build, a plain seated black toad, as unfrightening as the first Yig. Before generating again, 22
pieces by 22 artists on DeviantArt were studied (kept in the scratchpad, never committed). Among them: KingsOfEvilArt's crouching
fanged toad, Yarona's shaggy colossus, GameOverDarkside's pot-bellied toad, goomi32, hawanja's *Codex*, Astanael's clawed
sleeper, Beastrider9, EmptyEyes91's enthroned glutton, JSochart's shaggy maw, DeterFArt's sleepy bat-eared god, AdamChiron's
furred, lidded toad, EderNogueira, mscorley's idol, Hutchinson1860's furred tarot and ValhaHazred's family. They were read
against Clark Ashton Smith's own words: "very squat and pot-bellied, his head was more like that of a monstrous toad than a
deity, and his whole body was covered with an imitation of short fur, giving somehow a vague suggestion of both the bat and the
sloth. His sleepy lids were half-lowered over his globular eyes; and the tip of a queer tongue issued from his fat mouth." The
design keeps what the strongest of them share:

- **Seated and pot-bellied.** He sits squat on his haunches. A vast bloated belly sags between his knees (GameOverDarkside,
  EmptyEyes91, DeterFArt, mscorley).
- **The toad's head.** It sits on the shoulders with no neck: a flat broad skull and a lipless mouth wider than the head, closed
  in a sullen grin (Yarona, KingsOfEvilArt, JSochart). The globular eyes bulge under heavy, sleepy, half-lowered lids (DeterFArt,
  AdamChiron, Hutchinson1860).
- **The bat.** Large pointed bat ears (DeterFArt, AdamChiron, ValhaHazred) and a snub bat's nose with flared nostrils
  (KingsOfEvilArt). The folded vestigial wings a few draw are left out: Smith gives him only "a suggestion" of the bat.
- **The sloth.** Long heavy arms with hands of long curved sloth claws, resting on the ground before him (Astanael, JSochart,
  hawanja). Shaggy coarse black fur over the head, shoulders, back and arms (Yarona, JSochart, AdamChiron, Hutchinson1860)
  thins to warty, leathery toad skin over the belly (KingsOfEvilArt, mscorley).
- **The tongue.** Its tip lolls from the fat mouth (GameOverDarkside, KingsOfEvilArt, AdamChiron). It is built in code, so the
  generated mouth is closed.
- **Colour.** Sooty black fur. The belly and throat are a dark grey-green, the mouth's lining a wet red.
- **What makes him frightening.** He is huge and heavy, and the claws lie ready on the ground. The drowsy lids can open all at
  once on a ring of needle teeth when the mouth gapes (Yarona, JSochart, KingsOfEvilArt).

Prompt (a3; the a2 submitted before the references were gathered was cancelled unfinished and counts)

> Tsathoggua, the toad-god of N'kai, a monstrous squat pot-bellied god seated on its haunches. A huge flat toad head set straight
> onto the shoulders with no neck, a vast wide lipless mouth from ear to ear, closed in a sullen grin; globular bulging eyes
> under heavy sleepy half-lowered lids; large pointed bat ears and a snub bat nose with flared nostrils. Shaggy coarse black fur
> over the head, shoulders, back and arms, thinning to warty leathery dark grey-green toad skin over the enormous bloated belly.
> Long heavy arms reaching down to rest on the ground before it, hands with long curved sloth claws; short thick hind legs
> folded under the belly with clawed toes. Symmetrical front-facing seated pose. Dark, menacing, realistic.

## Built (Phase 15c, 2026-12-18; redrawn from the reference synthesis the same day)

Built and drawn under `?models` and `?spawn=tsathoggua`: the horror budget (13,800 / 7,000 / 5,662 triangles, 1024 px page),
36 bones, 23 clips. The body is the a3 below, unrigged, made whole in one distance field (`tsathoggua_body.py`): remeshed
closed, the thin sheets of slime Tripo spread on the ground cleared away, the tail it laid on the ground behind him cut off and
the stump rounded, the mouth cut along the line of the lips with a low hollow behind it. a3 gave no bat ears; the ear generated
on its own (`p1` below, a pointed leathery leaf) is set at the crown on both sides and joined as a thin slab
(`tsathoggua_ears.py`), coloured from its own texture. The ears stand 0.37 m over the 3.6 m capsule (`model.over` 0.4). The snub
bat nose of the synthesis was not generated: the nose stays the toad's. On our own skeleton (`tsathoggua.py`): a trunk of three
bones, the head with its jaw, two lids and two cheeks, the throat and the slack belly (these four swell), the long sloth arms from
the shoulder blade to the clawed hand planted wide on the ground (the elbow set back so the arm stands a little bent), each ear
on a bone of its own (it carries the ear from a fifth of the way up its foot, so the foot stays on the skull), the folded hind legs, and the tongue's chain of eight bones (`tsathoggua_tongue.py`) laid as a flat spiral in the hollow, its tip
innermost. The paired lids open one after the other on its waking and droop as it slumbers; the cheeks fill one at a time for
the lob and both for the breath; the tongue flicks straight out from a small gape; the belly flops between the planted claws
(falling over 16 frames, and the slumber's raised trunk over 28, as a body let go from that height would: 2026-12-19, docs/BOSS_WEIGHT.md);
the hands lift and slap together for the ring; the yawn draws a long breath in under drooping lids before the jaw opens, then
shakes wider as the head rolls over to one side and back, and shuts heavily; it speaks in three slow words a loop, the throat
swelling before the jaw drops on each, the cheeks filling, the lids half down (`speak`, laid over what it plays); the gulp hollows the cheeks round a pursed mouth and the throat rebounds on the
burst. The ears move through every clip (`tsathoggua_twitch.py`): drowsing, each flicks back on its own now and then, the
right a beat after the left; they lie flat back over the windup of every blow and prick forward as it goes; they droop out to the
sides as it slumbers and rise forward as it wakes. It dies spreading, the lids shutting left then right, the ears falling out
slack. The paint, as first built (now "Its own texture again", at the end), was Tripo's texture (the shaggy black fur, the warty belly)
drawn toward a black-brown, the throat and belly a little paler, the mouth's lining and the tongue a dark wet red
(`tsathoggua_paint.py`). No gore: its death is its own. `check.py` is clean.

### Tripo

Three generations of five, and one part. `a1` (task `01a2899b-a45b-7b7e-b3b7-748581726235`, model
`01a2899e-02ca-74bc-a012-3a75ed2a99c2`, from the first draft prompt) was the plain seated toad of the first build. `a2` (task
`01a28a46-743a-7690-8484-b573bdde7893`) was submitted before the references were gathered and cancelled unfinished; it counts.
**Built: `s15-tsathoggua-a3-20261218`**, task `01a28a4c-dccf-7053-9e97-be771073180e`, model
`01a28a4f-b344-7560-993f-1c7de9ff903a` (`hd`, `v3.5-20261108`, textured), from the a3 prompt above as written: seated, shaggy
black fur, a warty belly, lidded eyes and long claws, but no bat ears, two small horns, and a tail on the ground.

Negative prompt: `cartoon, cute, toy, frog prince, pedestal, stone base, idol, statue, slime puddle, tentacles, wings, extra creatures, crown, jewellery, horns, glowing eyes, open mouth, tongue`

The ear, generated on its own (§13 of CREATURE_MODELS.md: a try and up to two retries; the first try kept): **`s15-tsathoggua-ear-p1-20261218`**,
task `01a28a53-0ee7-767d-9d0f-f60d06696501`, model `01a28a54-8b36-7e26-89a8-89973fd81d03` (`hd`, `v3.5-20261108`, textured).

> A single large pointed bat ear on its own, as from a giant monstrous bat-toad god: a tall leathery ear, broad at the base and
> tapering to a sharp point, the back covered in short coarse sooty black fur, the hollow inside of the ear dark grey leathery skin
> with raised veins and a few folds, the rim ragged. Thick, solid, upright, the base cut off flat. Dark, realistic.

Negative prompt: `head, face, body, two ears, pair, rabbit, cat, elf, cartoon, cute, toy, earring, jewellery, pedestal, base, stand`

## Its own texture again (2026-12-24; overtaken by the last section)

At the author's word (2026-12-24) the page is Tripo's own textures (`tsathoggua_paint.py`, `tripo_page.worn`): the shaggy fur lock by lock, the warts of the
belly and throat, the claws, the dull pale eyes under their lids. The light painted in is evened a little and its middle held at .14; the ears, a
blue black as they came, are balanced to the body. Put right by "black-brown": the fur goes a third of the way there; the belly's grey-green, which fits,
is left. He was one flat mauve brown before. Painted still: the mouth's lining and the tongue. No glow.

## Its weight and its sounds (2026-12-24)

None of its 10 blows was quicker than a body of 3.6 m can move: it had been given its weight already
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)).

Heard: slow, wet, furred and half asleep: deep breaths, a lazy croak, the shift of his bulk, a furred thud, and his formless
spawn as thick as tar.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`tsathoggua`, `tsathoggua_ear_320` (320 px); 2048 px a side where
nothing else is said), on one sheet of 4096 × 2768: 188 texels to the metre where the baked page had 80. The few triangles that no cut could put right, 12 %
of its surface, wear a picture sampled anew from the originals' own colours (`tsathoggua_laid.jpg`). Cut along the pictures' islands, its three levels have
48,193 / 25,274 / 20,278 triangles (they had 13,800 / 7,000 / 5,658); shape, bones, clips and hurt shapes are as they were. The file is 5,418 kB (was 2,041).
What no generator made of it, 12 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/tsathoggua.py`): “His sleepy lids were half-lowered over his
globular eyes” (Clark Ashton Smith, The Tale of Satampra Zeiros): a bright window stood mirrored in the one, and nothing in the other, so that by night a
white heart hung beside its slit. It is as dim as the other now, with one small wet light. “an imitation of short fur, giving somehow a vague suggestion of
both the bat and the sloth” (Clark Ashton Smith), sooty black on the sheet: the ear came of a blue leather, and is of the hide's own brownish black, each fold
as light as it was.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

His painter paints only what this repository cut and built: the mouth's lining, lip where the lips meet, a wet red behind them and dark down the throat, and the
darker red tongue. The fur is the black the generator gave it and no longer goes a third of the way to black-brown; only the ear is dyed. Over the round end
where his tail was cut off lies the warty hide from above it, for what was generated there is the tail itself (`stump` in `tsathoggua_wear.py`).

In the picture his eyes are the dark glassy ones the generator made, a pale gleam in each, and nothing of it is lit. Their light is the game's: two slits that
burn a yellow-green and go out behind the lids (`src/data/eyeLights.ts`, [EYES.md](../EYES.md)).

Seen and left: a few dark specks at the corners of the mouth, along the upper lip.
