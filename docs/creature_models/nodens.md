# 83. Nodens

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `nodens` · ally · `ally` · built (Phase 21a, 2026-12-24)

[The Strange High House in the Mist](https://www.hplovecraft.com/writings/texts/fiction/shh.aspx) sees him once. The
door on the sea side is opened, and “there floated into that room from the deep all the dreams and memories of earth’s
sunken Mighty Ones. And golden flames played about weedy locks”. Then: “Trident-bearing Neptune was there, and sportive
tritons and fantastic nereids, and upon dolphins’ backs was balanced a vast crenulate shell wherein rode the grey and
awful form of primal Nodens, Lord of the Great Abyss.” He “reached forth a wizened hand and helped Olney and his host
into the vast shell”, and the train goes out over the sea with a noise “lost in the echoes of thunder”.

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) says whose the
night-gaunts are: they “own not Nyarlathotep but hoary Nodens as their lord”. At its end he saves Carter by his voice.
“Archaic Nodens was bellowing his guidance from unhinted deeps”, “ribbons of light beat back the fiends from outside”,
and “hoary Nodens raised a howl of triumph when Nyarlathotep, close on his quarry, stopped baffled”.

| The tale says | The sprite says | The model does |
|---|---|---|
| A “vast crenulate shell”, “balanced” “upon dolphins’ backs” | None. He walks, barefoot. | **He rides it.** A ribbed, scalloped shell 2.2 m across on the backs of two dolphins that swim a hand above the ground, as the whole train “floated” in. |
| “Grey and awful”, “hoary”, “primal”, “archaic” | A pale old man, long grey beard | Keep the beard and the pallor. Grey flesh, a brow that hides the eyes, very old and in no way weak. |
| “Weedy locks”, “golden flames played about” them | A brown hood | **The hood goes.** Wet locks and beard hang like weed, and small thin flames of gold run along them. They burn nothing and light nothing else. |
| A “wizened hand” held out | Bare bony hands | Keep. They are what one looks at: long, knotted, open. |
| “Trident-bearing Neptune” | No trident | **No trident.** It is Neptune’s, though one of the three pictures of Nodens gives it to him. |

## Body and motion

**H / R / aim** 2.880 / 0.576 / 1.728 m. 6,000 HP, 1,000 poise, damage 70, speed 3 m/s, no aura, no blood (`gore.ts`:
none). The height stays: dolphins to 0.6 m, the shell’s rim at 1.1 m, and from there a man seen from the thigh up. The
capsule must grow with the shell: `sprite.body` `[0.9, 0.3]`, a radius of 0.96 m, so that he is not drawn through a
wall. Doorways on his way are 3.2 m wide and he is 2.2.

One file of three bodies on one skeleton of about 150 bones: his spine, arms and every finger; beard and hair in ten
chains; the shell on a bone of its own; two dolphins of nine bones each. Connect `handR`, `handL`, `palmR`, `head`,
`mouth`, `shell`, `dolphinR` and `dolphinL` to the blows below.

- **At rest** the dolphins never stop. Their backs rise and fall out of step, the shell rocks on them, and he takes up
  the rocking without seeming to notice. The locks drift as they would under water. One hand lies along the rim.
- **He goes** by their swimming: a surge, a glide, a surge. There is no walk clip, and the turn is the dolphins’, the
  outer one first. At a run he leans forward and takes hold of the rim.
- **The flames** run up the locks as a blow is prepared and sink after it. They are his one tell from behind.
- **Struck**, the shell tips and the dolphin on that side pushes it level again. He cannot really be brought down (6,000
  HP, 1,000 poise). If he is, he does not fall: the dolphins turn, the mist closes, and shell and god sink out of sight
  through the ground. No body lies.

Field note today: “who drives a chariot of a great shell drawn by dolphins and wears a smile that is not for you”. The
shell is balanced on them, not drawn, and no smile is told. Proposed: *Nodens, hoary and primal, Lord of the Great
Abyss, who rides in a great shell balanced on the backs of dolphins. The night-gaunts bow to him, and not to
Nyarlathotep. He once held out a wizened hand to a philosopher at a high window.*

## What it must not be taken for

- **Nyarlathotep** (§82, being built on Phase 20’s branch), in whose fight he may be called: that god is slim, young, in
  prismatic cloth, with a light in his crown. Nodens is broad, old, grey and bareheaded. His beam is the bands of the
  prism today, and since Phase 19 so is Zkauba’s: his becomes plain ribbons of gold.
- **The Terrible Old Man**: a bent man in a sea-coat with a stick. **Father Dagon**: scaled, and a colossus. **The High
  Priest, the Ancient Ones, ’Umr at-Tawil**: covered or empty hoods. Here a bare face is the point.
- **The tritons** (§84) are his court: the same wet skin and pearl shell, but fish below, young and quick.

## Proposed §10 attacks

He keeps his three jobs (slam, beam, push) and gains a quick blow, a chain and a ring along the ground. Nothing here is
a weapon: his hands, his voice, his light, and what carries him.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `nodens_hand` · sweep | 26/6/24 | 0.80 | `handR` goes out over the rim and across, palm leading, the hand that helped Olney in. A wet slap, a pale print. |
| `nodens_palm` · slam | 44/5/34 | 1.25 | `handL` is raised open above his head, the flames run up the beard, and the palm comes down flat. A deep single knock, like a hull touching. |
| `nodens_dolphins` · combo | 26/6/8 | 0.45 | `dolphinR` drives its beak in under the rim… |
| `nodens_dolphins_2` · combo_2 | 18/6/10 | 0.45 | …`dolphinL` after it, from the other side, the shell swinging between them… |
| `nodens_dolphins_3` · combo_3 | 40/6/38 | 1.00 | …and both go down at once and let the `shell` fall. A ribbed fan stamped in the ground, a crack of nacre. |
| `nodens_ribbons` · beam | 60/1/40 | 1.40 | He turns `handR` palm out and “ribbons of light” go from `palmR`: three flat gold bands that cross and uncross. It strikes along one line. |
| `nodens_bellow` · wind_push | 42/10/30 | 0.40 | He draws breath, the beard lifts, and he bellows from the `mouth`: “bellowing his guidance from unhinted deeps”. Mist goes flat before him. It throws back more than it wounds. |
| `nodens_thunder` · quake | 48/1/42 | 0.90 | The `shell` is lifted high and set down, and “the echoes of thunder” go out along the ground in one ring. The roll of it comes back twice. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `nodens_hand` | 0–2.2 | 1.30 | 0.50 | 0.55 | 50° to −45° | 0.30 |
| `nodens_palm` | 0–2.3 | 1.35 | 0.85 | 0.35 | 0° to 0° | — |
| `nodens_dolphins` | 0–2.2 | 1.20 | 0.40 | 0.30 | 40° to −10° | 0.60 |
| `nodens_dolphins_2` | link | 1.20 | 0.40 | 0.30 | −40° to 10° | 0.60 |
| `nodens_dolphins_3` | link | 0.90 | 1.00 | 0.25 | 0° to 0° | 1.00 |
| `nodens_bellow` | 1.6–3.9 | 2.60 | 1.20 | 0.70 | 30° to −30° | — |

The data’s own reach; the game scales it by `k`. `nodens_ribbons` picks 2.6–22, drawn to 28 m; `nodens_bellow` picks
1.6–3.9, push 4 m; `nodens_thunder` picks 0–7.9, a ring at 6.5 m/s, 0.9 wide, out to 10 m. `k` is 1.516. The picks were
measured again with the wider capsule, and end where the blow does (as proposed: 2.6, 6 and 9).

## Invented, fitting

That he fights at all, but for the ribbons of light and the howl. The dolphins’ blows and the shell’s fall. Two dolphins
(the tale has “backs” and no number). That the flames answer his mood. His size: a “vast” shell cannot follow a man
through a door.

## Reference synthesis (2026-12-24)

Looked for on ArtStation and the open web, about twenty searches. **Only three pictures clearly show Nodens**, which is
under the brief’s ten. The others are old sea gods, and were studied for age, hair and shell alone. All stay in the
scratchpad.

| Whose | What it shows | Kept, or not |
|---|---|---|
| astanael, [Nodens, Lord of the Great Abyss](https://www.deviantart.com/astanael/art/Nodens-Lord-of-the-Great-Abyss-710382999) | Nodens in the shell, a dolphin at the prow, gaunts behind | **The composition**: a man rising out of a ribbed shell, the beard down over its rim. Not the trident, crown or shoulder plates. |
| DEITYOVARTS, [Nodens with Night Gaunts](https://www.artstation.com/artwork/8BBvqq) | Nodens standing in a scallop to the waist | How the rim cuts him at the hip; hair standing out coarse as weed. Not the armour or the gaunts. |
| Herman Danilov, [Nōdens](https://www.artstation.com/artwork/0nxXQY) | A bust, blank-eyed | The hollow brow and unseen eyes, the locks as thick masses. Not the suckers on them. |
| Donald Orol, [Neptune, after L.-S. Adam](https://www.artstation.com/artwork/oJ0JrL) | A profile, hair and beard blown one way | Hair and beard move as one weather, in five or six heavy locks. |
| Andre Mello, [Classical sculpture – Poseidon](https://www.artstation.com/artwork/OyXAVw) | A head, wind-driven | The same, and how the beard parts from the chest. |
| Alexander Mokhov, [Poseidon](https://www.artstation.com/artwork/qAkG8z) | A hunched god with a white beard to his feet | The beard’s length and its pallor against a dark body; hair adrift as if under water. Not the trident, nor light in the hair. |
| Furkan Karayel, [Njord](https://www.artstation.com/artwork/nYdkz1) | A lean old god, skin gone green like bronze | Old thin muscle, salt-greyed skin, cloth low on the hips. |
| Erick Knupp, [Glaukos](https://www.artstation.com/artwork/lD9KPG) | A white-haired sea god under water | Hair rising when he is still. |
| Bernini, [Triton Fountain](https://en.wikipedia.org/wiki/Triton_Fountain,_Rome), Rome | An open ribbed shell borne on dolphins | **The shell and how it lies on the dolphins’ backs**, better than any picture of Nodens has it. |

**One design from them:** a grey, gaunt, broad old man, bare to the hips, rising out of an open scalloped shell that two
dolphins carry, the beard hanging over its rim in wet locks with threads of gold flame in them, eyes lost under the
brow, one long hand open.

## Page and paint

Horror’s budget, for a god seen from two metres off in the last fight: 17,000 / 8,200 / 3,500 triangles, one 1024 px
page. Grey-blue flesh, never white; the beard a dirty bone; the shell pearl inside and barnacled without, its ribs
painted and modelled; the dolphins slate over pale. The gold is kept for the flames, which are drawn unlit and cast
nothing. Eyes: a wet dark glint, no light. (The plan. Since 2026-12-28 he wears the pictures of his pieces, and his flesh has
half its blue, the beard a hoary grey: the last section, which has the triangles too.)

Three Tripo parts beside him (the shell, one dolphin laid twice, a lock of hair laid along the chains), each a first try
and up to two retries.

## Tripo

Eight generations for Nodens, all settled: text to model, family `hd`, `v3.5-20261108`, textured, unrigged; each prompt
sent exactly as it stands here. Two of the five tries a body may have; two of the three a part may have for the shell
and for the lock, one for the dolphin.

**Built: the god: `s21a-nodens-a2-20261224`**, task `01a2a735-ee77-7efb-9708-01b11e4ac6e2`, model
`01a2a737-607f-7945-8b28-46b2d2367400`: His head, his throat, his trunk, his arms and hands, and the cloth to his knees;
the hair and beard it came with taken off but for the scalp.

> An ancient sea god like the colossal old river god of a weathered Roman marble fountain, but of living flesh:
> Nodens, hoary and primal Lord of the Great Abyss from H. P. Lovecraft. Full figure, neutral A-pose, standing
> straight and facing straight ahead, symmetric. One immensely old, very tall man of natural human proportions, big-
> boned, broad in the shoulders and deep in the chest, bare to the hips, his once mighty body grown lean, with slack
> aged skin lying smooth over the muscle, folds at the belly, collarbones and a few ribs showing. The skin is cold
> weathered grey with a faint blue. A long noble stern ancient face, awful and calm: a heavy brow over deep-set
> shadowed eyes, a strong straight nose, hollow cheeks, deep wrinkles, a closed mouth, and ordinary round human ears.
> His wet grey hair is short, thick and swept straight back from the forehead, and his grey beard is short and full
> along the jaw, so that the neck is bare. The arms are of ordinary human length, held well out from the body at
> forty-five degrees, and end in large wizened old hands, open, the fingers straight and clearly separate, palms
> facing down. Around the hips one plain heavy wet grey cloth is wrapped and falls straight to the ground in long
> folds, hiding the legs. Grim realistic sculpture, dignified, not a monster. No jewellery, tools or base.

Negative prompt: `zombie, ghoul, corpse, demon, goblin, elf, vampire, skeleton, exposed muscle, flayed skin, skinless, veins, warts, pointed ears, claws, long nails, bald head, very long arms, trident, spear, staff, crown, armour, shoulder plates, belt buckle, jewellery, long beard, long hair, hood, wings, fins, scales, tentacles, fish tail, shell, muscular bodybuilder, young, smiling, open mouth, glowing eyes, closed fists, stone base, pedestal, cartoon, cute, toy`

**Built: the shell: `s21a-shell-p1-20261224`**, task `01a2a732-643f-7de8-8a5b-ecf5b62ade0d`, model
`01a2a734-3ba2-74b3-8875-88831b49d7a0`: of its two valves the lower one, its thirteen ribs read off it and the shell
laid again along them, since a scan’s crust would not come down to the page’s size without folding.

> One single huge open scallop sea shell used as a boat, on its own: the deep lower half of a scallop lying level on
> its rounded belly like a wide shallow bowl, empty, seen slightly from above. About eighteen broad rounded ribs run
> from the thick hinge at the back out to the front, and the whole rim is crenulate, each rib ending in a rounded wavy
> scallop. The rim is a little higher at the back, where the hinge has two short blunt ears. Outside it is old and
> rough, grey-brown and chalky, with growth rings, barnacles and a few dark weeds; inside it is smooth, hollow and
> pearly, pale grey with a faint rose and green sheen. Thick strong walls. Ancient, grim, realistic. A single isolated
> object, nothing in it and nothing under it.

Negative prompt: `two shells, closed clam, upper valve, pearl, person, figure, mermaid, dolphin, fish, water, waves, sand, rock, throne, boat, stand, stone base, pedestal, gold trim, jewels, glowing, cartoon, cute, toy`

**Built: the dolphin: `s21a-dolphin-p1-20261224`**, task `01a2a732-67f3-7d02-afb8-17657a9ee1ac`, model
`01a2a733-4d0d-7c6a-961b-c758008419cc`: laid twice, the left one the right one turned over.

> One single wild dolphin, whole, on its own, swimming straight and level, its body in one straight line from beak to
> tail, symmetric, seen from the side. A long powerful old sea dolphin with a long narrow beak, closed mouth, a low
> forehead, small dark eyes, one tall curved back fin, two long side flippers held out and slightly down, a strong
> tail stock and wide flat horizontal flukes. Wet smooth skin, dark slate grey on the back, grey on the flanks and
> pale on the belly, with old pale scars and scratches. Grim, realistic, natural proportions. A single isolated
> animal, nothing under it.

Negative prompt: `jumping, curved body, bent tail, open mouth, teeth, smile, two dolphins, orca, whale, shark, vertical tail fin, scales, harness, rider, water, splash, waves, stand, stone base, pedestal, glowing, cartoon, cute, toy`

**Built: the lock: `s21a-lock-p2-20261224`**, task `01a2a736-abb0-7dc7-b78f-6dcf0cd7a072`, model
`01a2a737-8eb7-7af8-86e4-2b9bc5127fa3`: laid twelve times, the hair and the beard of one matter.

> One single long tapering hank of soaked straight horsehair, like the wet bristles of one very long paint brush drawn
> out to a point, hanging perfectly straight down. All its hairs run parallel from the top to the tip, combed smooth
> and stuck together by water into five or six flat overlapping ribbons with long shallow grooves between them,
> nothing woven and nothing crossed. It is thick and flattened at the top and narrows evenly all the way down to one
> thin point, about eight times as long as it is wide. Dull bone-white and ash grey, darker and a little green in the
> grooves. One solid piece with a smooth outline. A single isolated object. Grim, realistic, wet.

Negative prompt: `braid, braided, plait, dreadlocks, weave, woven, rope, twisted, crossed strands, many locks, several strands hanging apart, loose flying hairs, tassel, fringe, head, face, wig, ponytail, ribbon bow, knot, curl, spiral, bent, coiled, tentacle, feather, leaf, brush handle, beads, blond, stand, stone base, pedestal, glowing, cartoon, cute, toy`

**Not used: the first body: `s21a-nodens-a1-20261224`**, task `01a2a731-daa9-7d3b-84d9-c38c7d5d1cc8`, model
`01a2a733-5c7d-79e2-a301-f1b65d109d39`: it came flayed, a ghoul and no god.

> Nodens from H. P. Lovecraft's "The Strange High House in the Mist", the hoary and primal old god of the great abyss,
> full body, neutral A-pose, standing straight and facing straight ahead, symmetric. One immensely old man, tall,
> gaunt but very broad in the shoulders and deep in the chest, bare to the hips, with old lean ropy muscle, prominent
> collarbones and ribs, and loose salt-worn skin of cold blue-grey. A long stern ancient face with a heavy jutting
> brow that hides deep hollow eyes, sunken cheeks, a strong hooked nose and a closed mouth. His wet grey hair is short
> and lies flat on the skull, and his beard is short and close along the jaw, so that the neck is bare. Long arms are
> held well away from the body and end in big wizened hands with long knotted fingers, open, every finger clearly
> separate, palms facing forward. Around the hips a plain heavy wet grey cloth is wrapped and falls straight to the
> ground, hiding the legs. Grim realistic cosmic horror, awful and dignified, not cartoon. No jewellery, tools or
> base.

Negative prompt: `trident, spear, staff, crown, armour, shoulder plates, belt buckle, jewellery, long beard, long hair, hood, wings, fins, scales, tentacles, fish tail, shell, muscular bodybuilder, young, smiling, open mouth, glowing eyes, closed fists, stone base, pedestal, cartoon, cute, toy`

**Not used: the second shell: `s21a-shell-p2-20261224`**, task `01a2a735-f20d-7bdf-95a9-81b74830745f`, model
`01a2a737-f9c1-71cb-b995-cffb0cb81f44`: a dish with ribs drawn on it.

> A wide round open bowl made of one half of a giant scallop shell, lying level with its hollow side up, empty, like a
> shallow basin or a round boat. It is one single piece only: a deep rounded hull with an open top and nothing above
> the rim. About eighteen broad rounded ribs fan out from a thick blunt hinge at the back, run down under the belly
> and up again to the rim, and the rim all the way round is crenulate, each rib ending in one rounded wavy scallop.
> The hull is deep, about a third as deep as it is wide, with thick strong walls. Outside it is old and rough, grey-
> brown and chalky, with growth rings and patches of small barnacles; inside it is smooth, hollow and pearly, pale
> grey with a faint rose and green sheen. Ancient, grim, realistic. A single isolated object seen from the front and a
> little above, nothing in it, nothing standing behind it and nothing under it.

Negative prompt: `two shells, two halves, clam with a lid, open clam, upper valve, upright shell, back rest, fan standing up, throne, closed clam, pearl, person, figure, mermaid, dolphin, fish, water, waves, sand, rock, stand, stone base, pedestal, holes, spikes, coral, gold trim, jewels, glowing, cartoon, cute, toy`

**Not used: a whole beard: `s21a-beard-p1-20261224`**, task `01a2a732-b6eb-7ab5-a5ed-24cc6f51a3a7`, model
`01a2a734-c652-7678-91e8-067df329e527`: it came plaited.

> One very long wet old man's beard on its own, with its moustache, hanging straight down from a curved upper edge
> shaped to fit along a jaw from ear to ear. It is made of about eleven long heavy tapering locks of soaked coarse
> hair hanging side by side and overlapping, matted and rope-like as seaweed left by the tide, the middle locks by far
> the longest, each lock clearly separate from the next in its lower two thirds and ending in a thin point. Two
> shorter thick moustache locks part in the middle and fall over it to left and right. Dirty bone-white and ash grey,
> darker and greener in the hollows, with a few thin strands of real weed. The whole beard is broad and flat, three
> times as long as it is wide. A single isolated creature part. Grim realistic cosmic horror, not cartoon. No head, no
> face, no body, no base.

Negative prompt: `head, face, lips, mouth, teeth, nose, human, tentacles with suckers, octopus, braid, beads, jewellery, blond, clean white santa beard, curly, short beard, plant pot, stand, stone base, pedestal, glowing, fire, cartoon, cute, toy`

**Not used: the first lock: `s21a-lock-p1-20261224`**, task `01a2a732-ba5e-7b0c-a392-f216cbd36a7a`, model
`01a2a735-c724-71bc-8371-67f193849a05`: a braid.

> One single long heavy lock of soaked coarse old hair on its own, hanging perfectly straight down, like a strand of
> seaweed left by the tide. It begins thick and flat at the top, a hand's breadth wide, and tapers evenly all the way
> down to one thin point. It is made of many fine matted strands pressed together into a few twisted ropes that run
> its whole length side by side, with deep grooves between them, slightly wavy at the edges but straight along its
> middle. Dirty bone-white and ash grey, darker and greener in the grooves. About eight times as long as it is wide. A
> single isolated creature part. Grim realistic cosmic horror, not cartoon. No head, no body, no base.

Negative prompt: `head, face, wig, two locks, braid, plait, ponytail, ribbon, knot, bow, curl, spiral, bent, coiled, tentacle with suckers, feather, leaf, beads, blond, stand, stone base, pedestal, glowing, fire, cartoon, cute, toy`

## Built (Phase 21a, 2026-12-24; the page, the triangles and the bytes overtaken by the last section)

Drawn under `?models` and `?spawn=nodens`: the horror’s budget (16,100 / 7,540 / 3,340 triangles, one page of 1024 px, 123
texels to the metre, most of them on the face and hands), 100 bones, 18 clips (1,541 frames), four shapes of the skin
(`breath`, `maw`, `flames`, `flick`), 2.4 MB. Four Tripo pieces, above, are made one here: the god, the shell’s lower
valve, one dolphin laid twice, one lock laid twelve times. Skeleton, weights and clips are this repository’s
(`tools/creatures/creatures/nodens*.py`), the solver and the water shared with the tritons (`swim_*.py`).

- **The shell** (`nodens_shell.py`) is laid again as such a shell grows, a fan of rays from the hinge along its own
  thirteen ribs, every place on it read off Tripo’s surface: brought down any other way it kept the barnacles and lost
  the ribs. It lies on the two dolphins’ backs on every frame (`nodens_solve.py`): what lifts one of them tips it, what
  lifts both lifts it, and he takes up the rocking at the hips.
- **The dolphins** are never still and never keep time. Their tails are kept from the shell’s underside
  (`nodens_tails.py`): a stroke only flattens where it would meet it.
- **Hair and beard** (`nodens_locks.py`) grow out of the short ones he was made with. Each lock is a run of springs in
  water, and hangs clear of a breast that leans over it.
- **The flames** stand on the locks, unlit gold, a glint each at rest, and are drawn up out of it before a blow. They are
  the one thing about him that is no matter, and are drawn in code.
- **His hands.** The right is held out low and open, as he held it to Olney; the left lies on his girdle. In a sweep the
  palm leads; it is flat on the slam; it is turned out before the ribbons go.
- **The ribbons** are three flat bands of gold that cross and turn over as they run, not the prism; they go out of his
  palm and stay in it as the light drives his arm back (`beamStyles.ts`, `BEAM_FROM`).
- **His page is Tripo’s own textures**, baked piece by piece (`nodens_paint.py`, `swim_page.py`). The light Tripo painted
  into them stays (the author, 2026-12-24: “yes i want the after”; the first page had it evened out). Two things are done.
  The hue of each piece is brought toward one stone grey, his flesh having gone blue under the moon. And where a whole
  patch was so light that the moon or a near lantern burnt it white (his left arm, the bowl of the shell, the dolphins’
  heads), the patch is let down together, its lights and darks as far apart as before. Only the flames, and the weed and
  wet that darken the locks toward their ends, are laid on it. (Overtaken by the last section: of all this only the flames
  are still laid on by the painter; the locks' weed and wet are in their picture now, and no patch is let down.)
- **He leaves no body.** The dolphins turn down, shell and god sink out of sight, the hand last, the locks floating up
  after him.

What is not as the paper had it: 100 bones, not 150, his legs being one limb in one cloth; twelve locks, not ten chains;
the left hand on his girdle at rest and low over the rim at a run; and there is a clip for going, though nothing walks
in it. No foot is heard and no print left (`AFLOAT`, `data/creatureSteps.ts`).

## Proof pictures (photographed in the running game)

- [nodens_turn.png](nodens_turn.png): his four sides by moon and by lantern, and beside his sprite
- [nodens_close.png](nodens_close.png): the face and the hands
- [nodens_clips.png](nodens_clips.png): at rest, going, turning, struck, reeling, sinking
- [nodens_blows.png](nodens_blows.png): the eight blows at the frames they strike
- [nodens_court.png](nodens_court.png): with a triton beside him

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`nodens_1472` (1472 px), `nodens_shell1`, `nodens_dolphin_896`
(896 px); 2048 px a side where nothing else is said), on one sheet of 2944 × 3520: 414 texels to the metre where the baked page had 183. The pieces laid on it
many times, and the triangles that no cut could put right, 24 % of its surface, wear a picture sampled anew from the originals' own colours
(`nodens_laid.jpg`). Cut along the pictures' islands, its three levels have 33,306 / 14,610 / 7,045 triangles (they had 16,100 / 7,540 / 3,336); shape, bones,
clips and hurt shapes are as they were. The file is 2,781 kB (was 2,380). Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/nodens.py`): “the grey and awful form of primal Nodens”: the blue that lies in the shades of him half taken out, for a grey man; and
the hair and beard that were carved on his skull, blue stone beside the “weedy locks” laid over it, brought most of the way to their hoary grey. “hoary
Nodens”, “golden flames played about weedy locks” (The Strange High House in the Mist): it came the yellow of straw, one side pale and the other dun, and from
a few steps off its hairs ran together and each lock was a plank. Grey; its own strands, light and dark, stronger as they are gathered in wisps; dark at its
two edges, where one lock lies on the next; and wet and weedy toward its end.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter makes the flames and nothing else: lit gold, golden at the foot too and paler at the tip (`_flame` in `nodens_paint.py`). `nodens_wear.py` tells
by their place which triangles are theirs, and gives those no picture. The twelve locks are one hank laid twelve times, so what is done to its picture is done
to all of them, hair and beard.

The hair carved on his skull and the locks laid over it are two pictures, and close by they are still two: the mend brings the one most of the way to the
other, not all of it. A change to the colour of the locks (`HOARY`, `WEED`) asks for the same change there (`LOCKS`).
