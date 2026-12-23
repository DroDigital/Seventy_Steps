# 73. Zkauba the Wizard

[Phase 19 attack review](../CREATURE_REVIEWS.md#73-zkauba-the-wizard) · `zkauba` · horror · design for review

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
right as in a lock. Connect `key`, `clawUR`, `clawUL`, `clawsLow`, `snout` and `clock` to the blows in §73.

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

Draft Tripo prompts for Zkauba (nothing is generated until the author has decided)

> *First body.* A sinister man in disguise, seen whole from the front: a loose dark old-fashioned overcoat and trousers, too big
> and hanging wrongly, lumpy at the ribs and elbows as if something is folded underneath. A soft dark felt hat pulled low. A
> smooth, pale yellow-white wax mask for a face, clean-shaven, regular and completely expressionless, with deep black eyes.
> Large white mittens on both hands. Arms held out and clear of the body, legs apart. Symmetrical front-facing pose. Quiet,
> uncanny, realistic. No beard, no turban, no jewellery, no staff, no weapon, no skin showing, no base.
>
> *Second body.* A gaunt alien wizard seen whole from the front, crouched on two long insect-jointed legs: deeply wrinkled grey
> hide with patches of small scales, a narrow waist, four long thin arms in hard segments, two above and two below, each ending
> in black claws and held clear of the body. A head like a tapir’s with a short thick drooping snout, small wide-set wet black
> eyes. Symmetrical front-facing pose, limbs apart. Clever, patient, repulsive, realistic. No clothes, no wings, no antennae,
> no trunk like an elephant’s, no extra eyes, no staff, no weapon, no base.
>
> Parts: one black claw, open; one short wrinkled snout, if the body’s is poor; an ornate tarnished silver key covered in
> strange signs; a tall narrow clock shaped like a coffin, dark carved wood, its dial with unknown signs and four hands, its
> long door on its own.
