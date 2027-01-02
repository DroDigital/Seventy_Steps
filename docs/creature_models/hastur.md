# 72. Hastur

[Phase 18 attack review](../CREATURE_REVIEWS.md#72-hastur) · `hastur` · great old one · built (Phase 18c)

[The Whisperer in Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx) names him twice and shows nothing:
once in a string of dreadful names, “Hastur, Yian, Leng, the Lake of Hali, Bethmoora, the Yellow Sign”, and once when it
links with him “a whole secret cult of evil men” who hunt the Outer Ones “on behalf of monstrous powers from other
dimensions”. Lovecraft had the names from Robert W. Chambers, as he says in [Supernatural Horror in
Literature](https://www.hplovecraft.com/writings/texts/essays/shil.aspx): “the nameless Yellow Sign handed down from the
accursed cult of Hastur—from primordial Carcosa”. Chambers had them from Ambrose Bierce, whose Hastur ([Haïta the
Shepherd](https://www.gutenberg.org/cache/epub/4366/pg4366.txt)) is a kindly “god of shepherds” “who never disclosed
himself”. **None of the three gives him a body.**

The game’s Hastur is the King in Yellow. His arena is the stage of that play and his blows are made of its lines, so what can
be used of his looks is Chambers’s, in [The King in Yellow](https://www.gutenberg.org/cache/epub/8492/pg8492.txt): “Where
flap the tatters of the King”; “the King in Yellow wrapped in the fantastic colours of his tattered mantle”; “The scolloped
tatters of the King in Yellow must hide Yhtill forever”; “the memory of the Pallid Mask”. In the play a stranger is told to
unmask and answers “I wear no mask.” “No mask? No mask!” And at the end of a man’s life: “the King in Yellow had opened his
tattered mantle and there was only God to cry to now.”

| The tales say | The sprite says | The model does |
|---|---|---|
| “his tattered mantle”, “Where flap the tatters of the King” | A tall ragged hooded robe, yellow-brown, 6.75 m high as drawn; it glides. Frames 2146, 2163, 2157, 2163m, 2153, 2154. | Keep the robe and its yellow. The mantle is the body: three tiers of long torn strips from the shoulders to the ground, each with a life of its own. |
| “who never disclosed himself” | A black hollow for a face | Keep it. A hood with nobody in it: you see the far side of it, and folds, and nothing (decision 8). |
| “the Pallid Mask”; “I wear no mask.” | None | In the second phase a pale face comes up out of the hollow and stays there. |
| “the King in Yellow had opened his tattered mantle” | None | In the third phase he opens it. There are only more tatters inside, tier behind tier, and a light. |
| “scolloped tatters” | A hem of russet tentacles | The hem is tatters, scalloped, and it crawls. No tentacles: not one of the three has any (decision 9). |
| “a clasp of black onyx, on which was inlaid a curious symbol or letter in gold” | None | It holds the mantle at the breast, with the game’s own Yellow Sign on it. He takes it off to show it to you. |
| Hands are not told of | Two dark hands in ragged sleeves | Keep them: long, thin, grey-black, and no arm to be seen behind them. |

## Body, contact and motion

**H / R / aim** 7.200 / 1.760 / 4.320 m, `k` 3.789 (√k 1.947). 7,700 HP, 2,000 poise, damage 81, speed 3 m/s, aura 8, sanity
damage 16. The hood stands at 7.2 m and the hem lies about 3.5 m across; the longest strips are 8.5 m, and trail three metres
of that along the ground behind him. 237 bones: fourteen long strips of eight, ten short ones of three in the tiers under
them, twelve columns down the robe, the hood and its dark, the face, an arm and a hand at each side, the clasp, the torn cloth
within the mantle and the light.

He does not walk. The scalloped edge reaches out along the ground, lies flat and draws the rest after it, breaking forward
“as the cloud waves roll and break on the shores of Hali”, about 3 m a wave and 60 frames a cycle at 3 m/s, and nothing above
it goes up or down. When he turns the hood goes first, further round than a neck would let it; the strips wind after it and
the hem comes last. At rest the cloth is never still and there is never a wind. Now and then the whole of it stops, all at
once, for half a second.

The right hand shows the Sign on its flat palm, fingers bent back out of the way; the left is raised palm outward with the
name; both go palm first ahead of the light. Connect `mantle`, `hood`, `hands`, `sign`, `sleeves`, `breast` and `hem` to the
blows in §72.

- **He may be called anywhere in Yuggoth** (`systems/signatures/hastur.ts`): on the third fall of the investigator’s mind he
  rises 12 m ahead, on whatever ground it is. Nothing he does may need the theatre.
- **After each blow he bows** and stays bowed while he recovers. The hood comes down to about 4 m and the sleeves to 1.5 m,
  where a blade can have them.
- **Solid to his rim.** The robe is closed to the ground all round. It joins `SOLID` in `tests/hurtShapes.test.ts`.

A killing blow takes nothing off him: his recorded death is his own (“Built”, below).

**How he is heard:** the whisper, as now. For the rest no throat at all: heavy wet cloth, and a wind with water in it, for
“the wet winds from the lake of Hali chilled my face”. The wail and the shriek go. His recorded lines never change.

Current note: it invents nothing about his looks and says what the fight does. Keep it.

## Shots and phases

- `cutscenesBoss.ts` gives 3 / 3.6 s and a flash of gold at 0.2 s. As it clears, the mantle lies in a heap on the ground with
  nobody in it (the model’s `arrive` act). It is lifted from the inside, strip after strip, to its whole height, and the hood
  fills last. On “You have heard the name. Do not say it again.” at 1.2 s it bends toward you. Named at 3.8 s.
- **At 50% a face comes up** (docs/PHASE_CHANGES.md: shown, slow, overlapping, heard). The light goes out of the place. The
  dark in the hood stirs like water, and something pale rises through it, brow first, a little crooked, and is drawn straight
  with a small dry sound. The strips about the hood lift aside to let you see it. It has no edge, as a mask would, and it
  never moves. The mask, the walls of tatters and the drifting cloud belong to this phase. Nothing has wounded him: no blood.
- **At 20% he opens the mantle.** Both hands take it at the breast and part it, slowly, and it goes on parting: tatters
  behind tatters, further in than he is deep, and a light a long way down. The clasp hangs from one hand. The strips stream
  out from him on every side and never lie down again. The star’s light and the stride belong to this phase. No blood.
- One body. The clips of the second phase (`…@1`) carry the face and those of the third (`…@2`) the open mantle; both are
  folded away in the hood and at the breast until then.
- **The fall** keeps its 3.2 / 1.4 / 2.4 s, its gold and his last line. The face sinks first. Then the hands let go, and for
  a moment the mantle stands with nobody in it. `bossDeathsDeep.ts` streams it off band by band, and the Sign burns out over
  the place. Keep it, and the epitaph.

## Invented, fitting

That Hastur is the King in Yellow is the game’s reading, long settled. One of Chambers’s men speaks of “the son of Hastur”;
another sees Hastur among the stars, “Aldebaran, the Hyades, Alar, Hastur, glided through the cloud-rifts which fluttered and
flapped as they passed like the scolloped tatters of the King in Yellow”. Neither says the two are one. That he is also “Him
Who is not to be Named” (the Whisperer again) is a reading too: the tale never says whose name that is. The robe that stands
up empty, the face that comes up in the hood, the crawling hem, the hands, the light inside the mantle and every blow are
ours, each made from a line. With `canonLooks: false` the drawn design may fill what the tales leave open, and it does so
with the hood, the hands and the height.

## Page and paint

He wears Tripo AI's own pictures of his pieces, mended to the tale's colours (the last section). Dull old yellow; the tatters
and the sleeves brown toward the hem and black at its edge, as if it had stood in water. In the folds thin stains of other
colours, sea green, rose, violet, seen only from near: the “fantastic colours”. The hands grey-black, the face the white of
chalk, cracked, with nothing in its eyes, the clasp black with its gold. The insides of the hood and the mantle are drawn, dark (`LINED`, as
the High Priest’s silk). Nothing in him is lit but the light within the
mantle, and the face, faintly: his stage goes dark as it comes up, and your lantern does not reach so high.

## Reference synthesis (2026-12-22)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with six queries on each: 689 different
results. Clear pictures by 23 artists were kept. ArtStation’s were read from the search’s covers (§71) and are marked
“cover”. All are kept in the scratchpad, never committed. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| BorjaPindado | [Hastur, The King in Yellow](https://www.deviantart.com/borjapindado/art/Hastur%2C-The-King-in-Yellow-795557937) | very tall and narrow; a deep hood with folds of cloth where a face should be; a short torn mantle over long robes; the Sign on a chain; standing stones |
| Nuberoja | [Hastur](https://www.deviantart.com/nuberoja/art/Hastur-425771856) | inside the hood only more folds; the mantle in three torn tiers |
| capprotti | [Hastur](https://www.deviantart.com/capprotti/art/Hastur-177092703) | a black hollow leaning out over you, the robe drawn behind into long tails, the Sign at the throat |
| JamesRyman | [Hastur](https://www.deviantart.com/jamesryman/art/Hastur-85671728) | a mantle all of long loose strips, a silver mask, a tall crown; he holds the Sign out on his palm under a black sun |
| martinpazromero | [Hastur](https://www.deviantart.com/martinpazromero/art/Hastur-500794576) | the mantle in four scalloped tiers, like a bell |
| Disezno | [Hastur](https://www.deviantart.com/disezno/art/Hastur-983278915) | a dark hollow in the hood, thin clawed hands, a hem torn into streaming ribbons over cloud |
| Loïc Muzy | [Hastur](https://www.artstation.com/artwork/zOz9xD) (cover) | arms thrown wide, the sleeves fraying into dozens of ribbons in the wind, a white mask |
| Waspsalt | [King in yellow](https://www.deviantart.com/waspsalt/art/King-in-yellow-1382329813) | a still white face bowed in the hood; the hem runs out into the lake under two suns and becomes its waves |
| Jacopo Schiavo | [Hastur](https://www.artstation.com/artwork/XB1YKw) (cover) | a pale mask that seems to be the face itself |
| douzen | [Hastur](https://www.deviantart.com/douzen/art/Hastur-332693728) | the robe torn open at the breast, one pale hand held out |
| VincenzoPrattico | [Hastur](https://www.deviantart.com/vincenzoprattico/art/Hastur---Black-Rose-Wars%3A-Rebirth-1002151065) | the mantle parted, and what is inside is far too big for it |
| JasonEngle | [Hastur](https://www.deviantart.com/jasonengle/art/Hastur-821110225) | a robe of strands with no face to it, before the towers of a city |
| scenesbycolleen | [The King in Yellow](https://www.deviantart.com/scenesbycolleen/art/The-King-in-Yellow-1321438311) | on a stage, between yellow curtains, two suns behind |
| Carlos Eulefi | [Hastur](https://www.artstation.com/artwork/3WV6g) (cover) | a mantle drawn close about nobody, wrinkled dark inside the hood, among standing stones |

Also clear: Maximilian-scribbles, AmarantisArt, nightserpent and hasturshairyhips; on ArtStation Andoni Eskubi, René Aigner,
Jakub Jagoda, Daniel Kamarudin and James Daly III.

Left out: pictures made with AI, a great many; toys and figures; covers; humanised ones; jokes.

**What they share, read against the tales:**

- **A tall hooded robe with nobody in it** (BorjaPindado, Nuberoja, capprotti, Disezno, JasonEngle, Carlos Eulefi,
  AmarantisArt), narrow for its height. This is the sprite’s own idea, and the best of theirs: you look for the face and go
  on looking.
- **Or a mask** (JamesRyman, Waspsalt, Loïc Muzy, Jacopo Schiavo, Jakub Jagoda, Daniel Kamarudin). The model has the one and
  then the other, in the order of the play.
- **Cloth torn into strips and tiers** (JamesRyman, martinpazromero, Nuberoja, Disezno, Loïc Muzy). It is his whole outline
  in motion, and the one thing Chambers says of him again and again.
- **The Sign worn at the breast or held out** (BorjaPindado, capprotti, JamesRyman, Disezno, Carlos Eulefi, Loïc Muzy). The
  three-armed one that most of them draw was made by Kevin Ross for Chaosium in 1989 and is not copied: the game has its own.
- **Tentacles,** in about two pictures of three. No source has one. What they are for, an outline that writhes, the hem does.
- **Two suns, a lake, a stage** (Waspsalt, scenesbycolleen): the theatre has them already.
- **What makes it frightening.** He is polite and there is nobody there. He leans down to show you something small in his
  hand; behind it the cloth is moving, and it is moving as if it were a great deal further away than it is.

## Built (Phase 18c, 2026-12-23)

Built and drawn under `?models` and `?spawn=hastur`: 17,072 / 8,700 / 3,700 triangles, one 1024 px page at 69 texels to
the metre, 237 bones, six shapes of the skin, 50 clips. Every piece of him is Tripo’s and was made alone, none rigged. The
robe came whole, with its hood and its collar and a pair of legs in it. The legs are thrown away; it is cut down the front
from the clasp to the hem, one side lapped under the other, and stays shut until he opens it (`hastur_robe.py`). One strip
of torn cloth is laid fourteen times long, ten times short in the tiers under them, and again behind the opening, each to
its own length and torn its own way (`hastur_strips.py`); one sleeve and one hand are set on both sides. What is laid many
times has one place on the page (`mesh_alt.shared`), so the page goes to the hood, the face, the hands and one good strip.

**There is nobody in it, and there is something in the hood.** A little way in hangs a black curtain that stirs like
water. Behind it the face lies turned and folded away until half his strength is gone; behind the breast, more tatters and
a light a long way down lie shut in until a fifth is left. The insides of all his cloth are drawn dark (`LINED`).

**His cloth is hung, not simulated.** Twelve columns run down the robe and break outward along the ground when he goes;
each strip is a chain that lies where the frame asks it, over the shoulder and out along the floor, thrown out on the air,
or wound round a heap (`hastur_cloth.py`, `hastur_solve.py`), and the end of every one, the last bone and no more, swings of itself in the game. What
goes through him goes through his cloth one strip after another. At rest all of it stops at once, now and then, for half a
second.

- **Lifted up** (`arrive`, 424 frames; `hastur_arrive.py`): a heap of yellow cloth with its strips wound round it, drawn up from the
  inside fold after fold, the hood last; and it bends to you. Then (2026-12-23) he straightens, his tatters flap all down him with no wind
  ("Where flap the tatters of the King"), and he holds the Sign out to you on his open palm and puts it back: Chambers's question,
  "Have you found the Yellow Sign?" Lovecraft only names him, beside "the Yellow Sign"; the rest is Chambers's or invented.
- **The tatters** go out one after another, from behind his right hand round before him to behind his left, in the thirty
  frames in which the blow goes round, and crack at their ends.
- **The Sign** is lifted off his breast, turned, and shown to you on a flat palm; he puts it back.
- **A face comes up** (`phase`, 214 frames): all of it stops; the dark stirs; something pale rises through it brow first,
  crooked, and on frame 140 is drawn straight with a small dry sound. The cloth about the hood lifts aside for it, and he
  looks up.
- **He opens the mantle** (`phase@2`, 236 frames): both hands take it at the breast and part it, and it goes on parting;
  the light comes up; on frame 128 the tatters that trailed on the ground stream out all about him, and do not lie down
  again.
- **After each blow he bows**, the hood to about four metres and the hands low, and stays so while he recovers.
- **The fall**: the face sinks, the hands let go and go back up the sleeves, the mantle stands a moment with nobody in it,
  and its hood falls in. The game streams it off band by band.

His blows are in `src/data/bossMovesDeep.ts`, no damage changed. Guard break and parried borrow the stagger. He is solid
to his rim (`SOLID`, `tests/hurtShapes.test.ts`). A killing blow takes nothing off him: his recorded death is his own, and
decision 10 keeps the deaths, so this sheet’s cuts were not made. He has no step; his hem is heard along the ground
(`snd_drag`), and fifteen sounds are his alone (`public/audio/CREDITS.md`).

### Tripo

Twelve generations (all `hd`, `v3.5-20261108`, text to model, textured), none of them rigged by Tripo. Six are in him.

The body, **`s18c-hastur-body-a1-20261223`**, task `01a2a06a-c644-70dd-b47f-918f9c942089`, model
`01a2a06b-cebb-7e9b-948f-669343cf8189`, of which the hood, the collar and the robe are kept; its own sleeves are cut away for
the sleeve below:

> The King in Yellow, a towering sinister figure seen whole from the front: a VERY TALL, VERY NARROW hooded ROBE of heavy old
> dull yellow cloth, standing upright by itself with NOBODY INSIDE, five times as tall as its shoulders are wide. The hood is
> deep and EMPTY, only darkness and folds of cloth where a face should be. The robe falls from narrow sloping shoulders in
> long heavy straight vertical folds, narrow all the way down past the waist, then spreads wide on the ground in a round pool
> of torn scalloped cloth. Every edge is ragged, frayed and scalloped. Closed all round, no opening. NO SLEEVES AND NO ARMS:
> the shoulders are smooth and closed. Colour: faded dirty old yellow like tarnished gold, brown and black toward the hem as
> if it had stood in water. Symmetrical, facing straight ahead. Regal, silent, ancient, menacing, realistic heavy woollen
> cloth. No face, no mask, no crown, no hands, no tentacles, no legs, no feet, no base.

Negative prompt: `arms, sleeves, hands, fingers, face, skull, mask, eyes, mouth, beard, crown, horns, tentacles, octopus,
legs, feet, shoes, belt, rope, armour, staff, sword, book, wings, throne, stone base, pedestal, ground plate, wide body, fat,
short, squat, cape split open, cartoon, cute, toy, chess piece, bright yellow, orange, shiny plastic`

The strip, **`s18c-hastur-strip-p2-20261223`**, task `01a2a06e-36f3-7efc-b1b9-b5447d5628e5`, model
`01a2a06f-083a-7756-9f06-3794350851fc`, laid fourteen times long, ten times short and inside the mantle:

> One long FLAT PANEL of thin torn cloth, spread out FLAT and WIDE toward the viewer like a tapestry seen from the front,
> standing upright by itself. It is a tall rectangle, FIVE TIMES AS TALL AS IT IS WIDE, only as thick as cloth, almost flat,
> with two or three soft shallow vertical folds. The top edge is cut straight. The two long side edges are torn and SCALLOPED
> all the way down into small rounded ragged tatters. The lower quarter is torn into four or five long ragged pointed tongues
> of different lengths with frayed ends. A few small worn holes near the bottom. Heavy old woollen cloth, threadbare: faded
> dirty old yellow like tarnished gold at the top, browner further down, almost black at the ragged end, as if it had hung in
> water. Realistic cloth, not cartoon. Nothing else: no ring, no pole, no hanger, no picture, no writing, no person, no base.

Negative prompt: `ring, hook, rod, pole, hanger, loop, rope, bundle, gathered, bunched, twisted, rolled, curled, draped,
tied, tassel, scroll, emblem, writing, symbol, person, cloak, robe, hood, several pieces, thick, board, wood, leather,
seaweed, feather, tentacle, stone base, pedestal, stand, cartoon, cute, toy, bright yellow, orange, shiny plastic`

The sleeve, **`s18c-hastur-sleeve-p2-20261223`**, task `01a2a06e-3e20-71ef-b03d-29776dcb79d8`, model
`01a2a06f-1a05-752e-bda9-1122eabaf900`, set twice:

> One single long hollow TUBE OF CLOTH, the wide empty sleeve of an ancient king's robe, on its own, hanging perfectly
> STRAIGHT DOWN. It is CLOSED ALL THE WAY ROUND like a trumpet or a long bell: one unbroken wall of cloth, NO SLIT, NO SEAM
> OPENING, no gap down its side. Three and a half times as long as it is wide at the mouth. Narrow and round at the top, cut
> off flat; widening smoothly all the way down to a wide round OPEN MOUTH at the lower end. It is hollow and dark inside,
> with nothing in it. Eight or nine soft heavy folds run down it from top to bottom. The lower edge is torn into ragged
> scalloped tatters, some long, some short, frayed at their ends. Heavy old woollen cloth, threadbare: faded dirty old yellow
> like tarnished gold at the top, browner further down, almost black at the ragged edge, as if it had hung in water.
> Realistic cloth, not cartoon. Nothing else: no arm, no hand, no base.

Negative prompt: `slit, split open, open front, gap, cape, cloak, cylinder with a cut, half pipe, stitches, arm, hand,
fingers, glove, body, torso, shoulder, whole robe, dress, hood, person, mannequin, button, belt, rope, bent, elbow, closed
end, flat, tentacle, squid, sock, sack, stone base, pedestal, stand, cartoon, cute, toy, bright yellow, orange, shiny
plastic`

The hand, **`s18c-hastur-hand-p3-20261223`**, task `01a2a070-0e6c-799a-b03f-42f9b271cc21`, model
`01a2a070-c651-795f-9a56-fbbdad832899`, asked for as a left hand and come as a right one, mirrored for the other side:

> One single open LEFT HAND of a mummified ancient king, on its own, cut off flat at the wrist, held up in a STOP gesture,
> PALM FACING THE VIEWER. All FOUR FINGERS are STRAIGHT and point straight up like the tines of a fork, fully stretched out,
> side by side with a clear gap between each, all in one flat plane with the palm. The THUMB is straight and stretched out to
> the side in the same flat plane, away from the palm. The fingers are UNNATURALLY LONG and THIN, twice the length of the
> palm, slender as reeds, tapering to narrow pointed tips. The palm is small, narrow and flat. Smooth dry leathery skin
> shrunk tight over thin bones, whole and unbroken, with slightly knobbed knuckles and thin tendons. Colour: matt GREY-BLACK
> like charcoal, the palm a little paler. Graceful, dreadful, realistic. Nothing else: no sleeve, no ring, no forearm, no
> blood, no base.

Negative prompt: `bent fingers, curled fingers, crooked fingers, folded thumb, thumb across the palm, fist, grasping, claw
pose, relaxed hand, short fingers, thick fingers, fat hand, skeleton, bare bone, gaps in the bone, holes, wounds, blood, six
fingers, three fingers, fused fingers, webbed fingers, long claws, monster paw, sleeve, cuff, glove, ring, bracelet, long
forearm, whole arm, two hands, robot, stone base, pedestal, stand, cartoon, cute, toy`

The face, **`s18c-hastur-face-p2-20261223`**, task `01a2a06e-4190-7000-8849-189b9760b5d3`, model
`01a2a06f-60c7-7b27-8709-f856643a0873`:

> One single SOLID, SMOOTH, EGG-SHAPED head without hair, ears or neck, white as chalk, seen from straight ahead: a long
> narrow egg standing on its small end, and on the front of it the faintest beginnings of a FACE, as if a face were pressing
> out through wet plaster and had not finished. Where eyes should be there are only TWO SMOOTH SHALLOW HOLLOWS, filled over
> with the same unbroken white skin: NO EYES, NO EYE HOLES, no lids. A long, thin, low, straight nose that is hardly there. A
> small thin straight closed mouth, no more than a crease, without lips. Long, slightly sunken cheeks, a high smooth brow, a
> narrow chin. The whole surface is closed, whole and unbroken, perfectly smooth like unglazed porcelain, faintly grey in the
> hollows. The back is as round and smooth as an egg. Very calm, very old, wrong. Realistic. Nothing else, no base.

Negative prompt: `eye holes, holes, openings, hollow back, hollow, mask, theatre mask, thin shell, eyes, eyeballs, pupils,
eyelids, eyebrows, lashes, open mouth, teeth, full lips, smile, wrinkles, beard, hair, ears, neck, throat, shoulders, skull,
cracks, paint, strings, rim, crown, hood, statue bust, stone base, pedestal, stand, colour, gold, cartoon, cute, alien, toy`

The clasp, **`s18c-hastur-clasp-p1-20261223`**, task `01a2a06b-4445-71c4-8326-aaa5440d30cc`, model
`01a2a06c-5082-74da-95a4-d59d9c579e3e`; the Sign on it is the game’s own, painted here:

> One single round CLASP of BLACK ONYX for an ancient king's mantle, on its own, seen whole from the front, facing the
> viewer: a thick flat round disc of polished black onyx, its face perfectly SMOOTH, PLAIN and EMPTY, very slightly domed,
> set in a narrow plain rim of old tarnished gold that is worn and dented with age. Behind it, at the back, one short heavy
> tarnished gold pin. Round as a coin, one fifth as thick as it is wide. Nothing is drawn or carved on the black stone.
> Realistic, ancient, heavy. Nothing else: no chain, no cloth, no base.

Negative prompt: `symbol, sign, letter, writing, rune, carving, engraving, pattern, face, eye, gem facets, diamonds, coloured
stones, chain, necklace, ribbon, cloth, button holes, watch, clock, compass, coin portrait, ornate filigree, spikes, stone
base, pedestal, stand, hand, cartoon, cute, toy`

Set aside: a hood of its own (`p1`, task `01a2a06a-cb22-75db-aa95-bae3f5d584f6`), for the body’s was better; the strip’s
first try (`p1`, task `01a2a06b-354e-7197-804f-0363647d13a0`), a bundle of ribbons on a ring; two hands (`p1`, task
`01a2a06b-38f1-751f-ad44-21eebf0d7856`, a skeleton’s; `p2`, task `01a2a06e-3a6d-7e90-bc41-22edd20dd91d`, thick and curled);
the sleeve’s first (`p1`, task `01a2a06b-3c73-7d29-9207-65bceb1870d7`), slit open down its length; and the face’s first
(`p1`, task `01a2a06b-40ef-7ae8-bf84-259e5a8e8bf1`), a hollow mask with holes for eyes. Every edge that hangs in him is cut
in code from these pieces.

## What I could not judge

His sounds by ear: the fifteen recordings were chosen from their pictures and timed by his frames. His fight in the hand: I have
it from pictures, tests and the tests’ own fighters, not at sixty frames a second with a controller. Whether the light in the
open mantle is read as Aldebaran’s: the lesson says it, and nothing on him does.

## Proof pictures (photographed in the running game)

- [hastur_turn.png](hastur_turn.png): his sides by moon, and by the light of Yuggoth, beside his sprite
- [hastur_close.png](hastur_close.png): close to: the empty hood, the face in it, and the mantle open
- [hastur_far.png](hastur_far.png): at 5, 10 and 25 m beside his sprite
- [hastur_theatre.png](hastur_theatre.png): in his own ring behind the moon, his three phases as the game
  lights them: by your lantern, from below, and from across the stage
- [hastur_arrive.png](hastur_arrive.png): his arrival: a heap of cloth, drawn up
- [hastur_gait.png](hastur_gait.png): the walk, the turn, and the run with everything streaming
- [hastur_first.png](hastur_first.png): the name, the Sign, the lake and the tatters
- [hastur_second.png](hastur_second.png): with a face: the mask, the Sign and the King’s walls
- [hastur_third.png](hastur_third.png): the mantle open: the star, the Sign, the lake and the stride
- [hastur_change.png](hastur_change.png): the two changes of phase: the face, and the mantle
- [hastur_fall.png](hastur_fall.png): the flinches, the stagger and the fall

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 16 blows (each phase's taken apart), 15 were quicker than a body of 7.2 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `hastur_king`
lands on frame 43 (was 36).

Heard: cloth and wind: the drag of the tatters, their lash, the dry stir of what is not inside them. There is nothing in him to
come down, so he lands nowhere.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`hastur_robe`, `hastur_hand_256` (256 px), `hastur_sleeve_768`
(768 px), `hastur_face_256` (256 px), `hastur_clasp_128` (128 px); 2048 px a side where nothing else is said), on one sheet of 4096 × 3792: 153 texels to the
metre where the baked page had 72. The pieces laid on it many times, and the triangles that no cut could put right, 55 % of its surface, wear a picture
sampled anew from the originals' own colours (`hastur_laid.jpg`). Cut along the pictures' islands, its three levels have 38,488 / 21,703 / 9,337 triangles
(they had 17,072 / 8,700 / 3,699); shape, bones, clips and hurt shapes are as they were. The file is 7,100 kB (was 5,513). What no generator made of it, 4 %
of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size
and no further than this (`tools/creatures/mends/hastur.py`): The King in Yellow. It came greenish behind, and slate and violet low in the middle of its
front, where it shows between the tatters. “long, thin, grey-black” (his sheet): it came with the blue of slate in it, which the moon makes bluer. The yellow
of the mantle down to its scorched edge, and let up to it. “The Pallid Mask”; “I wear no mask.” Its porcelain and its light as they came, a little to the
white of chalk. Where the generator left the eyes blank there is nothing at all; and it is cracked, most about the sockets, as what is very old and was never
alive. The game's own Yellow Sign, let into the polished stone it came as, of the gold of its own rim. Every tatter is cut from this one: yellow, “brown
toward the hem and black at its edge” (his sheet), so that tier is told from tier.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

His painter draws two things now: the dark in the hood, and the light within the mantle, which is lit of itself. The pallid face is faintly lit as it was. What
was painted on the page before is drawn on the pictures: the stains, the sockets and the cracks of the face, the closed line of its mouth, the Sign on the
clasp. The robe itself is one yellow from hood to hem; brown and black are the sleeves' and the tatters'.

Every tatter, the fourteen long and the ten short and the curtains within the mantle, is cut from the one strip and wears its picture, laid anew (`hastur_strip`
in `ANEW`). The curtains had been painted darker the deeper they hang; they are not now. Which tatter a triangle belongs to is told by points all over it and
not by its corners alone (`all_over(…, many=4)` in `hastur_wear.py`): told by the corners, some wore the middle of a longer one behind them and had no end.
