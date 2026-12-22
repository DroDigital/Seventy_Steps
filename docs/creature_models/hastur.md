# 72. Hastur

[Phase 18 attack review](../CREATURE_REVIEWS.md#72-hastur) · `hastur` · great old one · design for review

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
of that along the ground behind him. About 200 bones: fourteen long strips of eight, ten short ones of three in the tiers
under them, eight in the hood, two for the face, six down the middle, an arm of three and a hand of eleven at each side, the
clasp, twelve round the hem.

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

A killing blow splits him in black (`gore.ts`): two long strips and one sleeve come away, and what runs out of them is thin
and dark.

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

One 1024 px page and 18,000 / 8,700 / 3,700 triangles, in the upper half of a horror’s range (§6), for so much cloth. Dull
old yellow, brown toward the hem and black at its edge, as if it had stood in water. In the folds and on the inner tiers thin
stains of other colours, sea green, rose, violet, seen only from near: the “fantastic colours”. The hands grey-black, the
face the white of chalk, the clasp black with its gold. The insides of the hood and the mantle are drawn, dark (`LINED`, as
the High Priest’s silk). Nothing is lit but by its own blows.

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

Draft Tripo prompt for Hastur (nothing is generated until the author has decided)

> The King in Yellow, a towering sinister figure seen whole from the front: a very tall, very narrow hooded robe of heavy old
> dull yellow cloth, standing by itself with nobody inside. The hood is deep and empty, only darkness and folds of cloth
> where a face should be. A long torn mantle hangs in three overlapping tiers from the shoulders to the ground, every edge
> ragged and scalloped. Two long ragged sleeves held out and clear of the body, a long thin bony grey-black hand open at the
> end of each. The hem spreads wide on the ground in torn scalloped strips. A round flat black clasp on the breast. Colour:
> faded yellow, brown and black toward the hem. Symmetrical front-facing pose. Regal, silent, ancient, menacing, realistic.
> No face, no mask, no crown, no tentacles, no legs, no feet, no armour, no staff, no book, no sign, no throne, no base.
>
> Parts: one very long hanging strip of torn yellow cloth, scalloped down both edges, laid along each long chain; one long
> thin bony grey-black hand, open, if the body’s are poor; one smooth pale face like a blank mask, two hollows and a closed
> mouth, no edge and no strings.
