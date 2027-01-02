# 73. Zkauba the Wizard

[Phase 19 attack review](../CREATURE_REVIEWS.md#73-zkauba-the-wizard) · `zkauba` · horror · built

[Through the Gates of the Silver Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx), by Lovecraft and E.
Hoffmann Price, says what he is in one sentence. Randolph Carter looks down at himself among the people of Yaddith and sees a
body “rugose, partly squamous, and curiously articulated in a fashion mainly insect-like yet not without a caricaturish
resemblance to the human outline”. They are “clawed, tapir-snouted denizens”. The Silver Key is “held by a noxious-looking
claw”, and later it is “in his right upper claw”. He speaks with “buzzing, alien throat-organs”. By trade he is a wizard, with
“duties in weaving spells to keep the frightful bholes in their burrows”.

The tale also says how he goes among men. Carter, shut in that body, “artfully fashioned a waxen mask and loose costume enabling
him to pass among men as a human being of a sort”. The face over it is “singularly immobile”, with “night-black, burning, almost
irisless eyes”; the clothes “sat peculiarly badly on him”; he wears “large white mittens”. At the end the mask is torn off: “the
whole waxen visage came loose”, he makes “buzzing noises of a most abnormal quality”, “slumped oddly into a posture scarcely
human, and began a curious, fascinated sort of shuffle toward the coffin-shaped clock”. A mitten drops and there is “a blurred
black claw fumbling with the tall, hieroglyphed door”.

The game already tells both halves. His first words are “This body is borrowed, and so is this tongue”; the omen on the road is
a man whose face flickers; his arrival flickers between a man and the shape of Yaddith; and he leaves by the clock. Only the
picture has no man in it.

| The tale says | The sprite says | The model does |
|---|---|---|
| “a waxen mask and loose costume” | None | **A first body**, until 50%: a man of sorts in loose dark clothes that hang wrong, a smooth wax face, white mittens. |
| “rugose, partly squamous” | Grey, wrinkled and scaled all over. Frames 2030, 2047, 2041, 2047m, 2037, 2038. | **The second body** keeps the grey. Deep wrinkles at the neck, the joints and the snout; small scales in patches on the back and the outer arms. |
| “curiously articulated in a fashion mainly insect-like” | An ape: thick arms, thick bent legs | Jointed like an insect’s: long hard segments, narrow at each joint, a waist, an elbow and a knee more than there should be. |
| “tapir-snouted” | An elephant’s trunk to the belly | A tapir’s: short, thick, drooping over the mouth, and never still. It feels the air toward you. |
| “his right upper claw” | Two arms | Four arms, for an upper claw has a lower one (decision 3). Black claws, two and a thumb. |
| “night-black, burning, almost irisless eyes” | Two violet points | Black and wet, set wide. In the first body they are the only live thing in the face. |
| “a heavy key of tarnished silver—nearly five inches long” | None; the entry gives him a staff | The Silver Key, in the upper right claw, always. No staff: the tale has none. |
| “coffin-shaped clock” with “four hands” | None | It comes for him: he steps into it and out of it again (`zkauba_clock`), and at the end he does not come out. |

## Body, contact and motion

**H / R / aim** 1.830 / 0.570 / 1.330 m, `k` 1.163 (√k 1.078). 4,150 HP, 160 poise, damage 64, speed 3.4 m/s, aura 2.5, sanity
damage 9. Both bodies stand in this one capsule: the man straight to 1.83 m, the wizard crouched to it, with his snout and
upper elbows inside 0.9 m. About 90 bones in the first (a man’s twenty-two, what moves under the coat, its skirts and
sleeves), about 130 in the second (four arms of five and their claws, two legs of five, a snout of six, a waist of three, the
key, the clock and its door).

**In the costume** he walks as something that has been told how men walk. The knee bends, and then something below the knee does.
One shoulder of the coat is higher than the other and now and then they change over. The mittens never quite close on the key.
The face looks where he looked a moment ago. The coat stirs at the ribs when both arms are still.

**Out of it** he goes low and quick, in the tale’s “shuffle”: short steps, the feet picked up high and set down on their points,
the body level, the lower arms carried folded. He stops dead between steps, as insects do, all but the snout. The claws open
toward what they reach for; the upper left is held out flat, palm first, when he casts, and the key is turned in the upper
right as in a lock. The parts the blows in §73 name: `key`, `clawR` and `clawL` (the
upper two), `clawLowR` and `clawLowL`, `snout`, `clock`.

- **He keeps away from you**, and past 50% he may walk off one side of the court and in at the other (`arena_reconnect`).
  Neither body may need a wall or the middle of the ring.
- **What flies off the key.** Today each bolt is a small key, and he throws up to six. The tale has one, and he never lets go of
  it. It is “covered from end to end with hieroglyphs of the most bizarre description”: let those fly, cut out of light, each
  one different (decision 4).
- **Yaddith’s five suns** stand over the court in five colours (`world/places/zkauba.ts`). `zkauba_suns` brings down one of
  each, in the same five.
- **Solid to his rim** in neither body: he is thin. Reach is measured to the coat and to the outer elbows.

A killing blow opens him pale (`gore.ts`), as now; the tale does not say. The two lower arms come away at the middle joint, and
a claw goes on opening and shutting on the ground for a second.

**How he is heard:** in the costume, a dry buzz under every breath and nothing else: his recorded lines stay as they are, and
the buzz stops while he speaks. Out of it, the “rattling and buzzing sound”, clicks at each joint as he moves, claws on metal. The
man’s cries go (`chant`, `roar`, `hurtMan`): the tale gives his throat neither. Under both, very quiet, a clock that keeps no
time, louder as `zkauba_clock` begins.

Current note: “a wizard who has pursued Carter through a hundred bodies”. The tale has no pursuit: the two share one body. “For
all time and space he was two”. New note: “Zkauba of Yaddith, clawed and tapir-snouted, a wizard whose spells keep the bholes in
their burrows. Randolph Carter woke one day inside him, and neither has forgiven it. Among men he wears a waxen mask.”

## Shots and phases

- `cutscenesDeep.ts` gives 2.8 / 2.8 / 2.6 s and two white flashes, at 1.4 and 3.4. The man stands before the envelope with his
  back to you. In the first flash there is something with a snout in his place, for a few frames, and then the man again,
  turned round. In the second it is nearer. He is named at 5.5.
- **At 50% the mask comes loose** (docs/PHASE_CHANGES.md, “A change of body”: about 190 frames, untouched for 150, the later
  body’s `eldritch` phase opening with it). He stops, and the buzz rises. The wax slips sideways on the face, and the eyes stay
  where they were. A mitten drops, and what comes out of the sleeve is too long and goes on coming. The coat bulges at the
  ribs, both seams go, and the lower arms unfold through them. The snout comes out from under the mask and pushes it off. He
  sinks into his own shape with a long rattle, turns the key over and looks at you.
- **What stays on the floor** (`model.husk`): the coat and trousers in a heap, standing a moment on nothing, the mittens, and
  the wax face looking up. Nothing has wounded him: no blood.
- The fan, the turning rays and the five suns belong to the second body already, so no weight changes.
- **The fall** (`bossDeathsWaking.ts`) is the tale’s and stays. Its clock is only heard today: now it stands there. He shuffles
  to it, fumbles at the tall door with a black claw, goes in, and the door is pulled shut. The ticking stops.

## Invented, fitting

The second pair of arms is read out of one word, “upper”. The lower legs, the waist, the extra joints, the claws’ number and
the snout’s length are ours. That the costume hides folded arms, and how it opens, is ours; the tale has it come off by the face
and a mitten. What the tale’s disguise wears besides, a turban, a beard and a false nationality, is a caricature of real people,
and none of it is carried over: the mask is a plain pale face, clean-shaven, with a soft hat pulled down to hide its edge.
The clock is another’s in the tale and stands in New Orleans; the game gave it to him, for his step and for his end, and has
it in this realm already as a tower (`beyond_coffin_clock`) with lesser ones about it, and his must look like one of them. All
his bolts, rays and falling suns are the game’s: the tale says that he weaves spells and never shows one, and the light they
are made of is Yaddith’s, “a blaze of diverse solar colour”.

## Page and paint

One 1024 px page for each body and 17,000 / 8,200 / 3,500 triangles each; only one is fought at a time, and the clothes on the
floor go to their middle level at once. First body: near-black cloth, worn at the elbows, wax the yellow-white of old candles,
the mittens the brightest thing on him. Second body: the sprite’s grey, darker in every wrinkle, the claws black and polished,
the mouth under the snout dull violet. The key tarnished, its signs in relief. No light on either but in a blow.

## Reference synthesis (2026-12-23)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with eight queries on each: 238 different
results. Clear pictures by 12 artists were kept, in the scratchpad, never committed. All show the wizard or his people; none
shows the tale’s disguise, which is drawn from its words alone. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| MalakiaLaGatta | [Zkauba 2.0](https://www.deviantart.com/malakialagatta/art/.Zkauba-2.0.-524185055) | tall and slim in smooth insect plates, legs that bend backward, heavy forearms with black claws, a drooping snout |
| KingsOfEvilArt | [Yaddithian III](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Zkauba%2C-Yaddithian-III-667659247) | stooped and cloaked, knobbed skin, a long drooping snout, **the key in a thin clawed hand held up before him**, and under it what looks like a second, lower arm |
| ValhaHazred | [Zkauba Carter](https://www.deviantart.com/valhahazred/art/Zkauba-Carter-766887553) | hard plates over wrinkled skin, a wrinkled snout, limbs in segments, the silver key in a claw |
| hubertspala | [INKTOBER2017 #16](https://www.deviantart.com/hubertspala/art/INKTOBER2017-16---Yaddithian-710098628) | insect’s joints in ink, a curled trunk, a banded belly |
| koyotenahual | [Yaddithian](https://www.deviantart.com/koyotenahual/art/Yaddithian-949371826) | an insect wizard, armoured and cloaked, with a scroll and a shining prism afloat beside him |
| Martin Nikolov | [Yaddith](https://www.artstation.com/artwork/BmwWx6) | a tall hooded robe with a wrinkled trunk hanging out of it and several thin arms |
| yumegari | [Randolph Carter-Nug Soth](https://www.deviantart.com/yumegari/art/Randolph-Carter-Nug-Soth-114122203) | a man’s coat on a shelled body, a trunk, several clawed arms: the nearest to what is under the costume |
| Tillinghast23 | [Encounter 8](https://www.deviantart.com/tillinghast23/art/Outer-System-Encounter-8%3A-Zkauba-884995221) | the warty snout beside the coffin-shaped clock |
| JSochart | [Yaddithian](https://www.deviantart.com/jsochart/art/Yaddithian-1378926182) | brown spined plates under the suns |
| Mara999 | [Yaddithian](https://www.deviantart.com/mara999/art/Yaddithian-593468623) | heavy and shell-backed, plates down the belly |
| MetroMayor8841 | [Yaddithians](https://www.deviantart.com/metromayor8841/art/Yaddithians-924410240) | grey scales and a true tapir’s head |

Also clear: Hellypse’s [Zkauba](https://www.deviantart.com/hellypse/art/Zkauba-for-Malakia-536311363), and older pictures by
MalakiaLaGatta, KingsOfEvilArt, ValhaHazred and Tillinghast23. Left out: whatever of the tale does not show him.

**What they share, read against the tale:**

- **A snout.** All but koyotenahual’s have one, and about half make it an elephant’s. The tale says a tapir’s: short, and able
  to feel.
- **Insect limbs under a hard back** (MalakiaLaGatta, ValhaHazred, hubertspala, JSochart, Mara999). The model keeps the joints
  and lets the plates be the tale’s wrinkles and scales.
- **More than two arms** (Martin Nikolov, yumegari, and it seems KingsOfEvilArt), and the key held up in the higher of two
  claws (KingsOfEvilArt).
- **Clothes on him** (KingsOfEvilArt, koyotenahual, Martin Nikolov, MetroMayor8841, yumegari). The tale puts them on him
  once, to hide.
- **Feelers and rows of eyes** (MalakiaLaGatta, koyotenahual, JSochart, yumegari). The tale has none; left out.
- **What makes it frightening.** A man who is slightly wrong in every joint, and polite. You look for what is wrong with the
  face, and it is that the face is not where the eyes are.

## Built (Phase 19a, 2026-12-23)

Built and drawn under `?models` and `?spawn=zkauba` (`&variant=eldritch` for the second body). In the costume: 15,110 / 7,216 /
3,691 triangles, 73 bones, 1.84 m. Out of it: 16,712 / 8,110 / 4,034 triangles, 75 bones, 1.82 m. One 1024 px page each, at 177 and
237 texels to the metre. Every piece is Tripo’s and was made alone, none rigged.

**There is nobody in the costume but his claws and his eyes.** The coat and the trousers came as one suit standing on nobody.
They are parted, the sleeves cut free of the coat, the trousers narrowed, and the front closed on its own dark. The wax, the
hat, the muffler and the mittens are laid on that. Behind the holes in the wax lies his own head, made small and dark, with
two wet eyes, the only live thing in the face, and in each mitten a claw that does not fill it.

**Out of it he is a trunk, a head and copies.** One generated length of limb is laid for every segment of four arms and two
legs, each as thick as it should be there; one generated talon is laid three times for each of the four claws; the snout was
made alone and set over the head’s own mouth. His waist, shins and arms were filled out and his hide calmed until, ten metres
off, he no longer read as a skeleton.

**The clock is in both models**, on bones of its own, and is not there until it is wanted: a slit no thicker than its door,
opening to 2.36 m. Its case was made whole; its front panel is cut out of it as the door, what is behind it hollowed and left
black, and one iron hand laid four times on the dial, each going at a pace of its own and one of them in jerks. It is wood and
not he: no blow meets it.

- **How he is met** (`arrive`, 480 frames): his back, and a shoulder that changes places with the other. Behind the first
  flash the second body stands in his place for a third of a second. Then the man again, turned round, and in the second
  flash nearer. The wax has slipped; he puts it straight with a hand that does not close, and holds the key up for you to see.
- **In the costume** he walks as something told how men walk: the knee bends, and then something below the knee does.
- **The key** is turned as in a lock for the two bolts, levelled for the rays, the left claw under it. What flies off it is
  three of its signs, cut out of light, never two running the same.
- **The clock** (`zkauba_clock`, `zkauba_hands`): he goes in backward and it shuts; beside you it stands shut, something in it
  scratches, and the door is flung open on his claw.
- **The mask comes loose** (`phase` and `zkauba_unmask`, 190 frames, free after 150), on both bodies at once. He stops
  dead and the buzz in him rises; the wax slides sideways and he does not look as if he knew; the left mitten drops, and what comes out of the
  sleeve goes on coming; the ribs of the coat bulge and part, and the lower arms unfold through them; the snout pushes the wax
  off. The coat stands a moment on nothing and falls in a heap that stays (`husk`).
- **Out of it** he shuffles, short quick steps on the points of his feet, stops dead between them, and only the snout goes on.
- **The two falls.** Felled in the costume he goes back into his clock and only the clothes fall. Felled out of it he
  drops the key, shuffles in, leans out for the door and pulls it to; the clock and the key are what is left.

His blows are in `src/data/bossMovesLast.ts`, no damage changed. Two things are not as the review’s table had them: he may step
into the clock from any distance, and out of the costume the turning rays and the suns are twice as likely (docs/DECISIONS.md
says why, and how weak the measure is). The claw’s half circle runs from 84° to −72°, as far as an arm on
a shoulder goes; the lower claws follow and strike nothing. He steps out of the clock 0.31 m behind the place the game has put
him. Guard break and parried borrow the stagger. A killing cut takes a mitten of the costume; of the wizard it takes a lower
arm at the middle joint, or the upper right with the key in it, for every cut from before him meets an upper claw first. The
upper left stays on, since it shuts the clock’s door. A cut claw lies still: the sheet’s “goes on opening and shutting” was not
made. Fifteen sounds are his alone (`public/audio/CREDITS.md`).

### Tripo

Twenty-one generations (all `hd`, `v3.5-20261108`, text to model, textured), none of them rigged by Tripo. Thirteen are
in him. The author accepted the draft prompts with the decisions; they were sharpened piece by piece, for a whole body
came each time as a skeleton with a crest.

His clothes, **`s19a-zkauba-clothes-a1-20261223`**, task `01a2a3ea-54e2-73af-add4-bbff95306341`, model
`01a2a3ec-5f9a-7bc8-a332-b6c37b2ab771`, of which the coat and the trousers are parted and the sleeves cut free:

> A man's suit of loose dark old-fashioned clothes from the 1920s, standing upright by itself as if worn by an INVISIBLE
> MAN, seen whole from the front: NO HEAD and NO HANDS. A long heavy near-black woollen OVERCOAT, far TOO BIG and
> hanging wrongly, buttoned shut down the front, its skirts falling to the knee, its broad collar TURNED UP HIGH round
> an empty dark neck opening. The coat is lumpy at the ribs and at the elbows, as if something were folded up underneath
> it; one shoulder sits higher than the other. Long wide straight sleeves, each ending in an EMPTY OPEN CUFF. Under the
> coat, baggy dark trousers with heavy creases, and plain old black shoes. The arms are held OUT AND DOWN, well clear of
> the coat, the legs a little apart with a clear gap between them. Cloth worn shiny at the elbows and hem. Symmetrical
> pose, facing straight ahead. Uncanny, quiet, realistic heavy cloth. No head, no neck, no face, no hat, no hands, no
> gloves, no scarf, no base.

Negative prompt: `head, neck, face, mask, hair, hat, hands, fingers, gloves, scarf, tie, skin, mannequin, dress form,
hanger, stand, belt, weapon, cane, bag, open coat, cape, robe, military uniform, medals, bright colours, slim fit,
fashionable, stone base, pedestal, ground plate, cartoon, cute, toy, shiny plastic`

The mask, **`s19a-zkauba-mask-p1-20261223`**, task `01a2a3ea-dcc8-79be-9154-53f78a85def6`, model
`01a2a3ec-d26c-7d7a-8748-5c222964edef`, closed behind and lined with black:

> A WAX MASK of a man's face, on its own, facing the viewer: life-sized, smooth, pale yellow-white like an old candle. A
> regular clean-shaven middle-aged face with a straight nose, closed thin lips, smooth cheeks and chin, completely
> EXPRESSIONLESS and lifeless. Two almond-shaped EYE HOLES cut clean through the wax, empty and dark. No wrinkles, no
> pores: it is wax, slightly shiny, a little too smooth, with one faint drip along the edge of the jaw. The mask goes
> back as far as the ears and under the chin, with a plain rounded edge; behind it there is nothing. Symmetrical,
> realistic, uncanny. Nothing else: no head, no hair, no neck, no hat, no string, no stand, no base.

Negative prompt: `beard, moustache, eyebrows, hair, eyeballs, pupils, eyelashes, smile, open mouth, teeth, wrinkles, old
man, skull, neck, shoulders, bust, ears, horns, decoration, paint, theatre mask, carnival mask, gold, white plaster,
porcelain cracks, ribbon, string, stand, stone base, pedestal, cartoon, cute, toy`

The hat, **`s19a-zkauba-hat-p1-20261223`**, task `01a2a3ea-e034-7c69-9754-79ec946210e4`, model
`01a2a3ed-1892-7912-a699-3cfa53b900f9`:

> One old soft dark FELT HAT of the 1920s, a man's wide-brimmed slouch hat, on its own, seen from the front and a little
> from below. The crown is soft and dented, a little too tall and lumpy on one side, as if the head that wore it were
> the wrong shape; the wide limp BRIM is pulled down low in front and at the sides. A plain narrow dark band. Near-black
> worn felt, dusty at the edges. The underside is open and hollow, dark inside. Realistic heavy felt. Nothing else: no
> head, no face, no hair, no feather, no stand, no base.

Negative prompt: `head, face, hair, person, feather, flower, buckle, cowboy hat, top hat, witch hat, bowler, cap, straw,
bright colours, light grey, stand, hook, stone base, pedestal, cartoon, cute, toy, shiny plastic, leather`

The mitten, **`s19a-zkauba-mitten-p2-20261223`**, task `01a2a3ef-b1f8-7cbe-9cbb-a35c6261bcaf`, model
`01a2a3f2-1340-7acb-bbeb-51f6e4183779`, set on both hands:

> One big plain white woollen MITTEN, the simplest kind a child draws: a single smooth rounded BAG of thick cloth shaped
> like a paddle, WITHOUT ANY FINGERS, and one short round thumb sticking out at one side. Only TWO lobes in all: one
> wide lobe and one small thumb. It stands straight up, its wide round end at the top and its open cuff at the bottom,
> the flat palm facing the viewer. Oversized, limp and clumsy, with a few soft heavy folds across the palm and an uneven
> hard lump pushing out near the end from inside. A long plain cuff, hollow and dark inside. Off-white heavy wool, a
> little grey and dirty at the end. Realistic cloth. Nothing else: no hand, no arm, no base.

Negative prompt: `fingers, five fingers, four fingers, glove, separate fingers, finger seams, work glove, hand, skin,
arm, claws, pair of mittens, two mittens, knitting pattern, snowflakes, stripes, red, colours, lace, ribbon, boxing
glove, oven glove print, leather, buttons, stand, stone base, pedestal, cartoon, cute, toy, shiny plastic`

The muffler, **`s19a-zkauba-muffler-p1-20261223`**, task `01a2a3eb-d520-788e-b10f-517afd19e443`, model
`01a2a3ed-94b9-7594-b0ca-343eebc6180c`:

> One thick dark woollen MUFFLER, a long knitted scarf wound twice round a neck that is not there, on its own, seen from
> the front. It stands up high like a deep collar: at the back it rises up over where the back of the head would be, at
> the front it covers where the throat and the underside of the chin would be. Heavy soft folds lying over one another,
> one short end tucked in at the front. It is a hollow ring, open at the top and open at the bottom, empty inside.
> Near-black charcoal wool, old, dusty and a little worn. Realistic heavy knitted cloth. Nothing else: no head, no neck,
> no face, no body, no coat, no base.

Negative prompt: `head, neck, face, hair, person, shoulders, body, mannequin, bust, coat, hood, hat, stripes, tartan,
pattern, red, bright colours, light grey, fringe, tassels, pom-pom, stand, hanger, stone base, pedestal, cartoon, cute,
toy, shiny plastic, leather`

The second body’s trunk and legs, **`s19a-zkauba-trunk-a3-20261223`**, task `01a2a3f2-dbc9-78f3-a02b-c34b094d44a1`,
model `01a2a3f4-1f28-788f-b143-abcbee4bd67e`, the strips that hung before its belly cut away, its waist and legs filled
out:

> Only the TORSO AND TWO LEGS of a gaunt old creature, standing upright, seen from the front: WITHOUT A HEAD, WITHOUT
> ARMS, WITHOUT A TAIL. The neck ends in a flat cut and both shoulders are smooth closed stumps. All of it is covered in
> thick dry DEEPLY WRINKLED ASH-GREY HIDE like a very old elephant's, hanging in loose creased folds at the belly, the
> hips and the knees, with patches of small flat overlapping scales on the shoulders and down the back. The body is thin
> and long: a narrow chest, then a VERY NARROW WASP WAIST, then small round hips. The two legs are long and thin, made
> of three hard straight segments with a narrow knotted joint between each, like an insect's legs, knees bent forward,
> standing apart, on small narrow feet with two blunt black toes. Smooth back, smooth rump. Symmetrical, facing straight
> ahead. Realistic, repulsive, dry, ancient.

Negative prompt: `tail, head, skull, face, eyes, arms, hands, claws, skeleton, exposed ribs, bones, exposed spine,
spikes, wings, clothes, loincloth, belt, armour, muscular, fat, human skin, dinosaur, bird, raptor, xenomorph, statue
pedestal, stone base, ground plate, cartoon, cute, toy, shiny plastic, green, brown`

The head, **`s19a-zkauba-head-p1-20261223`**, task `01a2a3ea-e751-70fa-9b05-fd654cd57473`, model
`01a2a3ec-876f-7d75-ae01-2aabfba92070`, its muzzle cut short for the snout below:

> The HEAD of a gaunt alien, on its own, cut off flat at the end of a long thin wrinkled neck, seen from the front. A
> long narrow skull like a TAPIR'S, with no ears and no hair. In place of a nose a SHORT THICK SNOUT that droops over
> the mouth, no longer than the head is wide, deeply ringed with WRINKLES, with two dark nostrils at its blunt tip.
> Under it a small narrow lipless mouth, a little open, dark violet inside. Two small round wet BLACK EYES set wide
> apart on the sides of the head, each in a nest of wrinkles, shining. Dry leathery dark grey hide, deeply wrinkled all
> over the cheeks, brow and neck, with patches of small flat scales on the top of the skull and down the back of the
> neck. Symmetrical, facing straight ahead. Patient, clever, very old, repulsive, realistic. No body, no arms, no base.

Negative prompt: `elephant, long trunk, tusks, big ears, ears, human nose, human face, hair, beard, horns, antennae,
extra eyes, white eyes, glowing eyes, pupils, beak, bird, insect mandibles, teeth, fangs, tongue, smile, cute animal,
body, shoulders, arms, legs, clothes, stone base, pedestal, cartoon, toy, shiny plastic, pink, green`

The snout, **`s19a-zkauba-snout-p1-20261223`**, task `01a2a3f6-d47c-7a67-8d7b-ae8ac7acc37a`, model
`01a2a3fa-7ac9-71f0-ab3a-e3379fba9085`, a tapir’s, joined on over his own mouth and drawn blunt:

> One single detached short thick tapir snout, on its own, hanging straight down: a stout fleshy proboscis about twice
> as long as it is wide, round in section, a little narrower toward its end, ringed all round with deep soft wrinkles,
> ending in a blunt rounded tip with two large dark round nostrils side by side and a soft overhanging lip. The top is a
> plain flat cut. Dull ash-grey leathery hide with a few small scales, moist darker tip. Isolated object, nothing else.

Negative prompt: `head, face, eyes, ears, mouth, teeth, tusks, whole animal, body, legs, long thin elephant trunk,
curled trunk, tentacle, suckers, base, stand, plinth, human, blood, gore, fur, hair`

The arm, **`s19a-zkauba-arm-p2-20261223`**, task `01a2a3f5-c749-71e6-a38c-2c69ff0267a8`, model
`01a2a3f7-f217-7746-815e-9f1c8e61d8d5`, of which one length of shaft is laid for every segment of four arms:

> One single detached leg of a giant grey praying mantis crossed with a crab, stood perfectly straight and upright like
> a pole. Fleshy, skinned, solid. Three long slender tubular segments joined end to end by swollen round knuckle joints,
> all covered in dull ash-grey leathery wrinkled hide with patches of small fine scales. At the very top it ends in a
> grasping crab-like claw of exactly three thick hooked talons: two long black curved talons side by side and one
> shorter black talon opposite them, slightly open. At the bottom a smooth rounded stump. Matte grey skin, glossy black
> talons. Creature design, isolated object.

Negative prompt: `skeleton, bone, bones, skeletal, human hand, human arm, fingers, five fingers, four fingers, palm,
fingernails, muscles, tendons exposed, armour, metal, robot, body, torso, head, second leg, foot, bent, curved limb,
base, stand, plinth, cloth, sleeve, blood`

The claw, **`s19a-zkauba-arm-p3-20261223`**, task `01a2a3f9-eb0e-728d-ad79-947670e20185`, model
`01a2a3fc-cfe2-7413-8a3e-639e2a982560`, of which the better talon is laid three times to a claw, for four claws:

> A single large insect pincer standing upright on its own, a detached prop: a short knobbed grey-brown chitin wrist at
> the bottom, widening into a small hard knuckled pad, and out of it three long slender glossy black talons like curved
> thorns: two side by side pointing up, slightly spread and curving gently inward, and one opposed thumb talon low on
> the side curving up toward them. The talons are smooth, sharp and jet black, the wrist wrinkled and scaly like a
> beetle's leg joint, cut off flat at the bottom. Simple, clean, symmetrical, isolated object, realistic, highly
> detailed.

Negative prompt: `whole creature, body, head, eyes, face, legs, wings, human hand, human fingers, five fingers,
fingernails, skin, bones, skeleton, skull, arm, forearm, glove, crab claw, lobster claw, serrated pincers, weapon,
handle, stand, base, pedestal, multiple objects`

The Silver Key, **`s19a-zkauba-key-p1-20261223`**, task `01a2a3ea-8d61-7066-ac43-132e84dfaf02`, model
`01a2a3ec-2e6e-72d0-a1b9-aaf3130c204a`:

> One single large old ornate KEY of TARNISHED SILVER, on its own, standing straight up with its round handle at the top
> and its teeth at the bottom, seen flat from the front. A thick round shaft, a broad pierced oval bow for a handle, and
> a heavy square bit with a few plain wards. Every surface of it, from end to end, is covered with small deeply cut
> strange HIEROGLYPHS that belong to no known language. Dull grey silver, almost black in the cuts, worn bright at the
> edges. Ancient, heavy, realistic metal. Nothing else: no ring, no chain, no hand, no lock, no base.

Negative prompt: `gold, brass, jewels, gems, skull, heart, wings, ribbon, chain, key ring, several keys, lock, hand,
wood, glowing, modern key, stand, stone base, pedestal, ground plate, cartoon, cute, toy, shiny plastic`

The clock, **`s19a-zkauba-clock-a3-20261223`**, task `01a2a3f2-e828-7465-aea5-5ca29d8a6524`, model
`01a2a3f4-54be-749e-8e2c-192d5195b11a`, its long door cut out and hung, its dial painted here:

> A closed old wooden COFFIN standing upright on its narrow foot end, seen from the front. The plain classic hexagonal
> coffin shape: narrow and flat at the floor, widening in two straight lines to the shoulders high up, then narrowing in
> two short straight lines to a narrow flat top. Straight plain sides, thick dark almost black wood with thin worn
> mouldings along every edge. Set into the coffin's lid at the height of a man's face is one large round pale tarnished
> metal DISC with a raised rim and a ring of strange small carved signs that belong to no known writing. All the rest of
> the lid, from under the disc right down to the floor, is one tall narrow DOOR carved all over with rows of small deep
> baffling HIEROGLYPHS, with one iron ring for a handle. Three times as tall as it is wide at the shoulders, deep enough
> to hold a man. Symmetrical, facing straight ahead. Ancient, sinister, realistic wood and dull metal.

Negative prompt: `grandfather clock, cornice, pediment, crown moulding, plinth, base, feet, legs, stand, clock hands,
roman numerals, arabic numbers, digits, tick marks, pendulum, glass, open lid, body, mummy, sarcophagus face, human
figure, skull, cross, crucifix, eyes, gold, bright colours, silk lining, flowers, candles, drawers, lying down, ground
plate, cartoon, cute, toy, shiny plastic`

Its hand, **`s19a-zkauba-hand-p1-20261223`**, task `01a2a3ef-b57a-7048-828e-c1bfdea825da`, model
`01a2a3f1-f54b-79a3-9b9a-1f8d40ebcb47`, laid four times on the dial:

> One single antique CLOCK HAND of black iron, on its own, lying flat toward the viewer and pointing straight up: a long
> thin flat pointer with a round ring with a hole at its lower end, a narrow stem, one pierced ornament two thirds of
> the way up shaped like no known letter, and a sharp point at the top. Six times as long as it is wide, as thin as a
> knife. Old dull black metal, slightly rusted. Nothing else: no clock, no dial, no numbers, no second hand, no base.

Negative prompt: `clock, dial, clock face, numbers, two hands, several hands, human hand, fingers, gears, sword, arrow
with feathers, key, gold, brass, jewels, stand, stone base, pedestal, ground plate, thick, cartoon, cute, toy, shiny
plastic`

Set aside: two whole wizards (`a1`, task `01a2a3ea-586e-7ac5-bbe3-f54cd64090f1`; `a2`, task
`01a2a3ee-bebd-7824-bffd-c5379ab7e64b`), skeletons with a crest and a tail; two heads (`p2`, task
`01a2a3ee-c2fa-7664-81ce-93528774670a`; `p3`, task `01a2a3f2-e499-7c7d-82ac-d14d5537d86a`); a skeleton’s arm (`p1`, task
`01a2a3f2-e139-78c3-8d2b-f602d2545d94`); a glove with five fingers for a mitten (`p1`, task
`01a2a3ea-e3c0-7820-93b0-f22a08ece1c7`); and two clocks (`a1`, task `01a2a3ea-89f4-7908-bbcc-3fd3da61c5a1`; `a2`, task
`01a2a3ee-c6a4-7440-9003-0999793238a2`), a longcase clock’s shape and not a coffin’s.

## What I could not judge

His sounds by ear: the fifteen recordings were chosen from their pictures and timed by his frames. His fight in the hand: I have
it from pictures, tests and the tests’ own fighters, not at sixty frames a second with a controller. Whether the glimpse in the
first flash is seen by someone who does not expect it: it is there for a third of a second, as the sheet asks.

## Proof pictures (photographed in the running game)

- [zkauba_turn.png](zkauba_turn.png): both bodies from their sides, by moon and by lantern
- [zkauba_close.png](zkauba_close.png): close to: the wax, the snout, the claws and the key
- [zkauba_far.png](zkauba_far.png): both at 5, 10 and 25 m, the first beside the sprite
- [zkauba_arrive.png](zkauba_arrive.png): his arrival on the Terraces of Yaddith, with what is seen in the first flash
- [zkauba_gait.png](zkauba_gait.png): how each of them stands and walks
- [zkauba_first.png](zkauba_first.png): in the costume: the bolts, the rays, the clock, the claw and the fan off the walls
- [zkauba_change.png](zkauba_change.png): the mask comes loose
- [zkauba_second.png](zkauba_second.png): out of it: the rays, the wide fan, the clock, the turning rays and the five suns
- [zkauba_cut.png](zkauba_cut.png): what a killing cut takes, of the one and of the other
- [zkauba_fall.png](zkauba_fall.png): the two falls

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`zkauba_clothes`, `zkauba_mask_448` (448 px), `zkauba_hat_832`
(832 px), `zkauba_hidden_704` (704 px), `zkauba_muffler_960` (960 px), `zkauba_clock`; 2048 px a side where nothing else is said), on one sheet of 3200 ×
4096: 701 texels to the metre where the baked page had 177. The pieces laid on it many times, and the triangles that no cut could put right, 40 % of its
surface, wear a picture sampled anew from the originals' own colours (`zkauba_laid.jpg`). Cut along the pictures' islands, its three levels have 32,023 /
13,667 / 7,017 triangles (they had 15,110 / 7,216 / 3,691); shape, bones, clips and hurt shapes are as they were. The file is 2,816 kB (was 2,351). Put right
on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/zkauba.py`): The sheet's “near-black cloth, worn at the
elbows”: so black it came that by moon and from behind no fold of it was seen. The whole of it let up a little, and what is worn, the ridges of the folds and
the elbows, more. What lies behind the wax until “the whole waxen visage came loose” (Through the Gates of the Silver Key): “his own head, made small and
dark” (docs/creature_models/zkauba.md). Between the hat's brim and the collar it is no paler than they are. The “coffin-shaped clock”
(docs/creature_models/zkauba.md) was asked for in “thick dark almost black wood with thin worn mouldings along every edge”, and only its front and back came
so: its flanks were lit by the same blue lamp as his trunk, and stood beside them like sheets of zinc. They take the front's colour and its darkness, what is
finer than a board left as it was and a little stronger; the disc and the iron ring are not touched. The ringed horn of the arms, white as it came, is the
trunk's grey; the gleam along each ring stays. The Silver Key itself, "tarnished, its signs in relief" (docs/creature_models/zkauba.md): it came the grey of
pewter, and among his black claws or on a white mitten it was not seen. Silver, the tarnish left in its signs and hollows. “large white mittens”: so white
they came, and blue down one side, that in the game they were two flat discs. White wool still, and warm; what folds they have at the cuff and the thumb
deeper.

`zkauba_eldritch` (his own body) wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`zkauba_trunk_1664` (1664 px),
`zkauba_head_896` (896 px), `zkauba_snout_384` (384 px), `zkauba_clock`; 2048 px a side where nothing else is said), on one sheet of 3712 × 2696: 680 texels
to the metre where the baked page had 244. The pieces laid on it many times, and the triangles that no cut could put right, 55 % of its surface, wear a
picture sampled anew from the originals' own colours (`zkauba_eldritch_laid.jpg`). Cut along the pictures' islands, its three levels have 28,972 / 11,276 /
5,494 triangles (they had 16,712 / 8,110 / 4,034); shape, bones, clips and hurt shapes are as they were. The file is 2,587 kB (was 2,495). Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/zkauba.py`): The generator had it stand by a blue lamp: the side
that lamp shone on takes the hide's own colour, each wrinkle as light as it was. “night-black, burning, almost irisless eyes” (Through the Gates of the Silver
Key): they came a glassy brown. And the hide of the head let up toward the trunk's. As pale and smooth as clay: the grey of the muzzle it is grown on, and its
rings as deep as the muzzle's wrinkles. The “coffin-shaped clock” (docs/creature_models/zkauba.md) was asked for in “thick dark almost black wood with thin
worn mouldings along every edge”, and only its front and back came so: its flanks were lit by the same blue lamp as his trunk, and stood beside them like
sheets of zinc. They take the front's colour and its darkness, what is finer than a board left as it was and a little stronger; the disc and the iron ring are
not touched. The ringed horn of the arms, white as it came, is the trunk's grey; the gleam along each ring stays. The Silver Key itself, "tarnished, its signs
in relief" (docs/creature_models/zkauba.md): it came the grey of pewter, and among his black claws or on a white mitten it was not seen. Silver, the tarnish
left in its signs and hollows.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.
