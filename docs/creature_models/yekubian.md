# 70. Yekubian

[Phase 18 review](../CREATURE_REVIEWS.md#phase-18-decisions) · `yekubian` · greater · `mind_thief` · built (Phase 18a)

[The Challenge from Beyond](https://www.hplovecraft.com/writings/texts/fiction/cb.aspx) was written in turn by C. L. Moore,
A. Merritt, H. P. Lovecraft, Robert E. Howard and Frank Belknap Long. Lovecraft’s part gives the body, in one of the plainest
descriptions he ever wrote: “a gigantic, pale-grey worm or centipede, as large around as a man and twice as long, with a
disc-like, apparently eyeless, cilia-fringed head bearing a purple central orifice. It glided on its rear pairs of legs, with
its fore part raised vertically—the legs, or at least two pairs of them, serving as arms. Along its spinal ridge was a
curious purple comb, and a fan-shaped tail of some grey membrane ended its grotesque bulk. There was a ring of flexible red
spikes around its neck, and from the twistings of these came clicking, twanging sounds in measured, deliberate rhythms.” It
comes in “bearing a metal box of bizarre proportions and glassy, mirror-like surfaces”, and in the box the man sees that he
has become one of them. They are “a mighty order of worm-like beings” who send crystal cubes across space to trade minds with
whatever looks into them, and use them, when it suits, to “capture and annihilate minds by the thousands”. Howard kills one:
it “reared and toppled, his entrails spilling on the floor”. Long gives them their end on earth: “No worm-mind can control a
bestial man-body when it yearns to raven.”

| The tale says | The sprite says | The model does |
|---|---|---|
| “as large around as a man and twice as long”, “its fore part raised vertically” | A pale grey ringed worm reared in front, drawn 3.0 m high over a contact of 1.80 m. Frames 1244, 1261, 1255, 1261m, 1251, 1252. | The tale’s size: 3.6 m from head to tail, as thick as a man, the fore half reared to 1.8 m. That is the height the game already strikes it at (decision 3). |
| “disc-like, apparently eyeless, cilia-fringed head bearing a purple central orifice” | A disc with a fringed rim and one round purple-black mark in the middle, drawn like an eye | The mark is the orifice. A blank disc, a wet purple throat in the middle of it that opens and closes, cilia always combing the air. No eye, and nothing lit. |
| “a ring of flexible red spikes around its neck”, whose “twistings” are its speech | None | Add them: fourteen, long, red, bending from the root. They are its voice, and they lie flat along the neck before it strikes. |
| “the legs, or at least two pairs of them, serving as arms” | Two pairs of forked fore legs held as arms, the rest walking | Keep them. The front pair rakes and clasps; the second pair carries the box. Six pairs behind to walk on. |
| “a curious purple comb”, “a fan-shaped tail of some grey membrane” | Both | Keep both. The comb lifts in a ripple from the neck to the tail; the fan opens as the hind part swings. |
| “a metal box of bizarre proportions and glassy, mirror-like surfaces” | None | Add it: a third of a metre across, no two faces alike, polished as a mirror is (painted: it reflects nothing). |

## Body and motion

**H / R / aim** 1.800 / 0.900 / 1.080 m. 650 HP, 80 poise, damage 26, speed 3 m/s, aura 2, sanity damage 8. The raised half
glides: the six hind pairs step in a wave that runs forward from the tail, 0.80 m a stride at a walk and 0.96 m at its run
(some 19 frames a cycle at 3 m/s), so that nothing above the bend goes up and down. The tale has both its paces, “a slow,
undulant motion” and a run “with insect-like quiverings”. At rest the raised half weaves a little from side to side, the
cilia comb the air, the orifice draws in and out, and the spikes click over in their slow order, one after another round the
ring. It turns the disc to you first, then the raised half, and the hind part is drawn round after it. That is 2.5 m of body
behind the bend, the fan with it, and the passages of the Mi-Go’s hive are 4 m wide: it lies along one as it comes, and where
it stands straight across one the fan goes into the wall, which hides it (a wall is a metre thick).

104 bones: fourteen along the trunk (the root, six up the raised half, seven along the ground), the disc, four for the fan,
four arms of five (three claws and a thumb among them), twelve legs of two, fourteen spikes of two, twelve for the cilia and
the box. The comb and the orifice have none: seven shapes of the skin lay the comb over, a stretch at a time, and open or
purse the orifice. `armR`, `arms`, `forebody`, `tail`, `box` and `face` are named for the blows below. The claws of a rake
lead it; in the clasp both palms turn in toward the breast.

The bend is capped for a killing cut (`gore.ts`: sever, ichor), as the tale kills one: the raised half topples and lies along
the ground, and the last pairs of legs walk on a step or two under what is left. So is each arm at its shoulder. On any other
death it rears once to its full length and falls along it. **How it is heard:** it has no throat to cry with. Clicks and
twangs from the spikes, slow and even, quicker when it sees you; the dry patter of the legs; and before the lightning a few
plucked strings, for the tale’s “murmuring music, the plucked harp strings”. Until Phase 18a it chanted, wailed and shrieked.

Current note: “who understood the human body better than its owner did, and spoke through the hum of the lamp” says the
opposite of the tale, which has neither the hum nor the lamp. Proposed: *A worm of Yekub, grey, man-thick and twice a man’s
length, that sends crystal cubes across the stars to trade its mind for whatever looks into them. It speaks with the red
spikes about its neck. It never could manage a man’s body.*

## Proposed §10 attacks

Far bracket 3–18 m (k 1). Total power **2.30**, as its three shared blows have. Every opening wind-up is at least the frames
its job asks. Two from afar, a thread of lightning and a mirror; three close, one of them a chain.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `yekub_rake` · sweep | 22/6/22 | 0.30 | One fore leg, `armR`, rakes across from its right. The quick blow. Guard it. |
| `yekub_clasp` · grab | 38/6/42 | 0.70 | The front `arms` open wide, the orifice with them, and close to clasp you to it. The heavy blow, and no guard holds it. Roll away as they open. |
| `yekub_topple` · slam | 34/6/10 | 0.30 | It rears, then lets the whole raised `forebody` fall on you, the last 20 frames of the wind-up a true fall… |
| `yekub_topple_2` · sweep (link) | 26/14/38 | 0.40 | …and the hind part comes round after it with the `tail` spread. Roll aside, then roll the tail. |
| `yekub_spark` · projectile | 48/1/40 | 0.60 | It lifts the `box`. Harp strings, plucked, and one thread of blue lightning leaves its `face` at 12 m/s, 1.1 m from the ground. Step off the line. |
| `yekub_mirror` · gaze | 50/26/32 | 0 | It turns the `box` round until its brightest face is toward you, and what looks back is a worm (mind 0.5). Break the sight of it. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `yekub_rake` | 0–3.00 | 1.35 | 0.42 | 0.60 | 60° to −30° | 0.90 |
| `yekub_clasp` | 0–1.90 | 1.15 | 0.55 | 0.60 | 35° to −35° | 0.30 |
| `yekub_topple` | 0–3.00 | 1.45 | 0.60 | 0.25 | 0° to 0° | 0.80 |
| `yekub_topple_2` | link | 1.55 | 0.50 | 0.25 | −110° to 40° | 0.00 |

With k = 1 the data’s numbers are the world’s, in metres; height is a share of the body’s, held to 0.3–1.3 m. The raised half
is about 1.5 m long from the bend to the disc, so it covers the topple’s reach when it lies down. Marks tried for the six:
rake, jaws, ripple, crescent and glint, and for the mirror a glint in two beats and not the eye it has today.

## Invented, fitting

In the tale they fight nobody hand to hand. Their science does it for them, “killing off the races they found”, and when one
sees a sharp shard on a table “He did not even know it could be used as a weapon”. So it carries no blade. It rakes, clasps
and falls as a body like that might, and its two far attacks come out of its instrument. The clasp is from the worm that
“clasped to its bosom a god”; the fall from the one that “reared and toppled”. The lightning belongs to the cubes in the tale
(“threads of sapphire lightnings”) and is lent to the box here. What the mirror shows is the tale’s own shock. Grab, bolt and
gaze keep the three jobs it has today.

## Page and paint

(As it was built. The colours hold in the main; the page, the triangles and where each colour comes from now are in the last section.)

A greater enemy is a standard body (§13): 5,000 / 2,500 / 1,150 triangles, one 256 px page, ≤128 bones. Pale grey, wet, a
little pink where it creases, darker down the back; the rim of the disc and the comb a dull purple, the orifice a deep one;
the spikes dark red with paler roots; the legs grey going to black at the claws; the fan a thin veined grey membrane. The box
is dark polished steel with a broken night sky in its plates, the one it turns to you the brightest, and is lit by nothing of
its own but the spark.

## Reference synthesis (2026-12-22)

Looked for on two sites, DeviantArt (its search feed) with eleven queries and ArtStation (its search), which has none, and
then by name on the open web. **Fewer than ten pictures of it were to be found.** Six artists clearly show it, in seven
pictures; each was looked at large. Because that is thin, photographs of the living animals it is made of were studied beside
them. All are kept in the scratchpad, never committed.

| artist | picture | what it shows |
|---|---|---|
| Michael Bukowski (Yog-Blogsoth) | [2012](https://yog-blogsoth.blogspot.com/2012/06/yakubian.html), [drawn again 2026](https://yog-blogsoth.blogspot.com/search?q=yekubian) | a long pale-grey ringed worm arched over on itself, many grey jointed legs with pink hands, a purple comb, short red spikes behind a wide purple mouth fringed with cilia; a purple fan of a tail in the first, two banded threads in the second |
| not named (Chaosium, ink) | [on the Lovecraft wiki](https://lovecraft.fandom.com/wiki/Yekubian) | the nearest to the tale: a disc of a face round a dark orifice, a ring of long bending spikes, plates up the back, a ribbed fan of a tail, a skirt of legs |
| Suranaki (for *Elder Sign*) | on the same page | a grey reared body, a round mouth full of small teeth with cilia at the rim, pairs of long clawed arms, dark spined legs behind |
| not named (Fantasy Flight Games) | on the same page | blue-green rings reared against a huge planet, one great round fringed mouth, a curled tail, cubes on the ground |
| Santiago Gutiérrez (jsantiagogutierrez) | [Yekubian Race](https://www.deviantart.com/jsantiagogutierrez/art/Yekubian-Race-893697927) (ink) | an upright fat worm with a round toothed mouth and small clawed arms, fins for the comb and the tail, cubes adrift about it |
| ActualBarrel | [Juk-Shabb](https://www.deviantart.com/actualbarrel/art/Juk-Shabb-1179546695) | a grey-green worm with red feelers round its mouth, a pale cube before it, violet lightning, its red god behind |

Of the tale and not of the creature: AirborneTerror’s [The Challenge from
Beyond](https://www.deviantart.com/airborneterror/art/The-Challenge-from-Beyond-418467084), a centipede with a man’s arm
bones. Left out: an armoured insect-man under the name, a wiki’s picture that looks made by a machine, and pictures of the
god alone.

**The living animals.** The sucking disc of a sea lamprey (Andrea Miehls, USGS, [public
domain](https://www.usgs.gov/media/images/sea-lamprey-close); T. Lawrence, [Great Lakes Fishery
Commission](https://www.fws.gov/media/mouth-sea-lamprey-sharp-horn-shaped-teeth)) for the head and its orifice; velvet worms
([gneissnz](https://www.inaturalist.org/observations/353880998), [Jérémie
Lapèze](https://www.inaturalist.org/observations/245726836), [Elliot
Connor](https://www.inaturalist.org/observations/394303189)) and giant centipedes
([gabinus2003](https://www.inaturalist.org/observations/88974096), [Liu
Guangyu](https://www.inaturalist.org/observations/17926177), [Matthew
Friant](https://www.inaturalist.org/observations/8408413)) for skin, rings and the wave of the legs; the crowns of fan worms
([Geoff Read](https://www.inaturalist.org/observations/5415568), [Micha
Baum](https://www.inaturalist.org/observations/28994319), [Peter Swart](https://www.inaturalist.org/observations/146406206))
for the cilia. They were studied for form only; nothing of them goes into the game.

**What they share, read against the tale:**

- **Reared in front, trailing behind.** Five of the six raise the fore part and keep the rest on the ground. The bend is
  where the weight is.
- **A face that is only a mouth.** One round opening in a blank head, fringed in four of them. Two add teeth, which the tale
  does not: the model has none, only the folds of a throat.
- **Spikes round the neck.** Chaosium’s are long and bend, as the tale’s do; Bukowski’s are short horns. Long, then, or they
  could not speak.
- **Fore legs that are hands** (Suranaki, Bukowski, Santiago Gutiérrez), jointed and thin against the thick trunk.
- **Colour.** Pale grey with purple and red, as Bukowski has it and as the sprite nearly does.
- **What makes it frightening.** It has no face and it is polite. It comes on without haste, upright, holding out something
  bright for you to look at, clicking like a clock; and everything it knows about you is that you are a body it could use.

## Built (Phase 18a, 2026-12-22; its page, its paint and its triangles overtaken by the last section)

Built and drawn under `?models` and `?spawn=yekubian`: the standard budget (4,983 / 2,500 / 1,150 triangles, 256 px page, 42
texels to the metre), 104 bones, seven shapes of the skin, 17 clips. The trunk, with its disc and its fan, is Tripo’s, and
five parts were made apart. It came as one evenly thick tube bent in a C, its comb on the hollow side. So it is straightened
on its own middle line and laid along a line of ours: the hind part level on its legs, a bend, the fore part raised, the neck
bent forward to the disc, which faces ahead 1.5 m from the ground (`yekubian_body.py`). Every other piece is a shell of its
own sunk in it (`_whole.py`): four arms and twelve legs (`_limbs.py`), the comb laid twice, end for end (`_crest.py`), the
fourteen spikes and the fringe (`_ring.py`), the box with its corners pushed askew (`_box.py`). A bare disc shows every
sliver that Blender’s collapse leaves, so its triangles are made even again (`_even.py`). Its paint keeps Tripo’s fine
wrinkles under this sheet’s colours (`_paint.py`), and the disc is laid duller than the hide and drawn in to the hole in
folds: as pale as the rest, it burnt white by the lantern and looked like an eye. Its clips are this repository’s (`_clips`,
`_life`, `_gait`, `_blows`, `_whirl`, `_far`, `_fall`).

It is a hose, and moves as one. Each point of its skin rides the four bones nearest to it along the line, so that no bend
shows a joint; and a bend is sent along it joint after joint, so that no two of them turn as one (`_ways.py`). The disc looks
first, the trunk is drawn after it and the box after that. What touches the ground rests on it: the belly presses in 2 cm at
most, and the tail, the fan, the hands and the box are held up by it wherever a clip lays them down (`_solve.py`). A hand
bends 40° back, 60° toward its palm and 26° aside, and never twists on its forearm: the whole forearm turns in the elbow, one
shell inside the other, as a crab’s does. Before each blow the spikes lie flat and the comb lifts in a ripple from the neck
to the tail.

Its moves `yekub_rake`, `_clasp`, `_topple`, `_topple_2`, `_spark`, `_mirror` are in `src/data/foeMovesGreater.ts`; the
thread leaves the bright plate of the box at `[0, 1.1, 1.2]`. Guard break and parried borrow the stagger. The fringe stands
up to 0.1 m over the height the game strikes it at (`model.over`). Its hide takes 0.2 of the realm’s blue by moon, as most
pale bodies do (`MODEL_TONE_SHARE`), and its step is a dry patter of its own (`creatureSteps.ts`).

### Tripo

Eleven generations (all `hd`, `v3.5-20261108`, text to model, textured): two bodies and nine parts, none of them rigged by
Tripo. The body kept, **`s18a-yekubian-a2-20261222`**, task `01a29e60-9d5c-76fb-9d61-bfe45432ea62`, model
`01a29e62-f07a-7142-8cf6-c9302f6a7623`:

> Full body of one giant pale grey WORM, seen whole, symmetric, facing straight ahead, from "The Challenge from Beyond" by H.
> P. Lovecraft and others. Its body is one thick soft round tube of deep rings, like an enormous earthworm or a leech, as big
> around as a barrel along its whole length, with no neck. The front half stands STRAIGHT UP like a pillar; the back half
> lies STRAIGHT along the ground behind it, so that from the side the body makes an L. The top end bends forward and is cut
> off FLAT: in place of a head it has one flat round blank DISC, like the sucker of a giant leech or the skin of a drum,
> facing straight forward, smooth and empty, with one round wet dark purple HOLE in the middle and a fringe of short fine
> soft feelers all round its rim. One low ragged purple COMB of soft skin runs down the middle of the whole back. The tail
> ends in one wide flat FAN of thin grey veined membrane, spread out like a fish's tail fin. Wet, wrinkled, soft pale grey
> skin, a little pink in the creases. Cold, deliberate, menacing. Grim realistic cosmic horror creature, not cartoon. No
> base.

Negative prompt: `snake, cobra, hood, reptile, scales, eyes, eye, snout, jaws, teeth, fangs, lips, human face, legs, arms, hands, claws, roots, branches, tentacles at the base, shell, armour plates, insect, caterpillar, wings, horns, hair, coiled body, two heads, stone base, pedestal, ground, cartoon, cute, toy`

Set aside: `a1` (`01a29e5c-699b-780f-a042-91f2324d9fca`), which came with a cobra’s head and hood, roots for legs and no fan.
The kept one is bent in a C with its comb on the hollow side and its feelers cut short, so it was laid straight, bent again
the right way, and its comb and its fringe were taken off for parts of their own.

The arm, **`s18a-yekubian-arm-p2-20261222`**, task `01a29e60-a47f-72c7-8cd7-7b43a0c40007`, model
`01a29e62-b6e5-72ff-9d14-45e4cce19c6e`, set four times (it came with five digits, not three, and the thin fifth is cut away;
`p1`, `01a29e5c-dc48-7ad5-9085-fe94ce7846fd`, a backbone with little legs, set aside):

> One single thin bony ARM of a pale alien, on its own, seen whole, stretched out almost straight. It has only TWO long slim
> smooth segments, like the leg of a giant spider crab: a rounded shoulder end, a long upper arm, ONE knobbed elbow, a long
> forearm, ONE knobbed wrist, and at the far end one narrow hand of THREE long curved sharp black CLAWS, two side by side and
> one opposite them like a thumb, half open to grasp. Smooth wet pale grey leathery skin at the shoulder end, going darker
> grey, and black at the claws. Grim realistic creature part, not cartoon. Nothing else: no body, no head, no second arm, no
> base.

Negative prompt: `vertebrae, backbone, spine, many segments, rings, centipede, small legs, caterpillar, human arm, human hand, muscles, five fingers, crab pincer, whole animal, body, head, eyes, two arms, armour, robot, metal, hair, folded, stone base, pedestal, ground, cartoon, cute, toy`

The leg, **`s18a-yekubian-leg-p2-20261222`**, task `01a29e60-a7f6-7e2b-97e9-8b27afc80e3c`, model
`01a29e62-e2ec-7259-a92d-ed5281ae11d7`, set twelve times (`p1`, `01a29e5c-dfa4-7911-a2b6-4f0a830ffa1b`, a whole grub, set
aside):

> One single walking LEG cut from a giant pale spider crab, on its own, seen whole, almost straight, hanging straight down.
> It has only TWO stout smooth segments: a thick rounded thigh at the top, ONE knobbed knee, and a shin that tapers evenly to
> ONE sharp black pointed claw at the bottom. Smooth wet pale grey leathery skin at the top, going darker grey, and black at
> the claw. Grim realistic creature part, not cartoon. Nothing else: no body, no head, no second leg, no base.

Negative prompt: `whole animal, caterpillar, grub, maggot, worm, centipede, crab body, many segments, rings, small legs, human leg, human foot, toes, hoof, body, head, eyes, two legs, pincer, armour, robot, metal, hair, folded, stone base, pedestal, ground, cartoon, cute, toy`

The comb, **`s18a-yekubian-comb-p1-20261222`**, task `01a29e67-59df-7b2a-ac06-3b866e568470`, model
`01a29e69-0b31-79a9-87a5-b11da62ed47a` (its top third, the part with the lobes):

> One single long straight dorsal crest on its own, seen whole from the side, like the ragged crest that runs along the back
> of a great crested newt. A thin upright sheet of soft wet skin, six times as long as it is high, lying straight and level,
> its bottom edge straight and a little thicker, its top edge torn into a row of about sixteen uneven soft pointed lobes that
> lean a little one way. Fine veins run up into every lobe. Dull dark purple, almost black along the top edge, paler greyish
> mauve at the bottom edge. Grim realistic creature part, not cartoon. Nothing else: no body, no animal, no base.

Negative prompt: `newt, lizard, animal, body, head, eye, legs, tail, feather, hair comb, wing, leaf, flame, thick block, curved, curled, circle, several crests, stone base, pedestal, ground, cartoon, cute, toy`

The box, **`s18a-yekubian-box-p1-20261222`**, task `01a29e61-7d5f-7e15-8436-2fc1a10aa51f`, model
`01a29e63-9379-7bc5-b285-0f53a79a73fb` (squarer than asked, with one slanted plate; its corners are pushed askew in code):

> One single metal box of bizarre, wrong proportions on its own, seen whole, standing upright. A closed lopsided solid of six
> flat sides, like a cube that has been pushed askew: no two sides the same shape or size, no two edges parallel, all corners
> sharp. Every side is one flat plate of polished steel, smooth as glass and bright as a mirror, with a thin dark seam along
> each edge. One side, the largest, faces forward and is the brightest. Plain, exact, inhuman. Realistic, not cartoon.
> Nothing else: no hinges, no handle, no feet, no stand, no base.

Negative prompt: `ornament, engraving, runes, writing, buttons, screen, lock, hinges, handle, feet, rivets, gears, glowing lights, lamp, crystal, gem, wood, rust, open lid, chest, treasure, dice, stand, stone base, pedestal, ground, several boxes, cartoon, toy`

The red spike was asked for three times, a first try and two retries, and none served: `p1`
(`01a29e5c-d8c8-76e7-bb7c-98ed4c1007d1`) a flat slotted lance, `p2` (`01a29e60-a0e3-7463-ab03-dd236d8ff48d`) a flat red blade
on a bulb, `p3` (`01a29e67-5659-7943-adc0-c30b3fe74431`) a flat red centipede of plates. So its spikes and the feelers of its
disc are the tentacle made for the man-lizard (`s18a-manlizard-tentacle-p1-20261222`, on [its
sheet](venusian_man_lizard.md#tripo)), which is what the tale asks for: long, thin, round and flexible.

## What I could not judge

Its sounds by ear: the clicks and twangs are the library’s own, chosen for what moves and timed by its frames. Its fight in the
hand: I have it from pictures and the tests, not at sixty frames a second with a controller. Whether the box is understood as a
mirror: it is painted and reflects nothing, and that what looks back out of it is not you is said only by the lesson.

**From afar it does not beat its sprite.** It is 1.8 m high where the sprite stands at 3 m (decision 3), and the sprite is as
bright with the moon behind it as before it: at 25 m, the moon behind, the model is a low dark shape and the sprite is seen
first. Near, by the lantern or with the moon on it, the model is the better of the two.

## Proof pictures (photographed in the running game)

- [yekubian_turn.png](yekubian_turn.png): its four sides by moon, and by lantern beside its sprite
- [yekubian_far.png](yekubian_far.png): at 5, 10 and 25 m beside its sprite; and by lantern in the open world
- [yekubian_gait.png](yekubian_gait.png): the idle (one spike after another clicks over), the walk, the run, the turn on the
  spot, and the evade
- [yekubian_arms.png](yekubian_arms.png): the rake (struck 22-27) and the clasp (38-43), the game’s hit sphere drawn
- [yekubian_topple.png](yekubian_topple.png): the topple (34-39) and the tail that comes round after it (26-39)
- [yekubian_box.png](yekubian_box.png): the spark (plucked from 17, loosed on 48) and the mirror (50-75)
- [yekubian_fall.png](yekubian_fall.png): the flinches, the stagger, the death, and the raised half cut off

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`yekubian`, `yekubian_comb_192` (192 px), `yekubian_arm_640` (640
px), `yekubian_leg_512` (512 px), `yekubian_box_704` (704 px); 2048 px a side where nothing else is said), on one sheet of 2048 × 3488: 612 texels to the
metre where the baked page had 47. The triangles that no cut could put right, 21 % of its surface, wear a picture sampled anew from the originals' own colours
(`yekubian_laid.jpg`). Cut along the pictures' islands, its three levels have 24,348 / 8,239 / 3,820 triangles (they had 4,983 / 2,500 / 1,150); shape, bones,
clips and hurt shapes are as they were. The file is 2,641 kB (was 1,048). What no generator made of it, 6 % of its surface, is painted by its painter, at the
new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/yekubian.py`): “a disc-like, apparently eyeless, cilia-fringed head bearing a purple central orifice”: the orifice came an even violet
to its very floor, and in the game lay on the disc like the iris of an eye. It is a throat now: wet dark purple at the lip, black down in it. And the disc
came as pale as porcelain, and burnt white by a lantern: flesh, pinker and duller than the hide, its rim a dull purple; its folds are a little deeper and its
wet gleams are as they came. And the foot of the “curious purple comb” is the comb's purple, not ink blue. The hide itself was lavender: it is “pale-grey”, a
little pink where it creases, every fold and wet gleam of it as they came. Its fore legs, held as arms: the generator carved them of bone, with deep black
hollows between the joints. A worm's limb has none, and on its slighter joints they lay as black splinters: they are the limb's own shade now. The talons are
black, as they came. And they were bone white on a grey worm, as if another beast had lent them: they are of the hide's own pale grey, a tenth less light. “a
metal box of bizarre proportions and glassy, mirror-like surfaces”: it came a flat grey, as card is, but for the one bright plate. A mirror has no colour of
its own, it has what stands before it: in each plate a night sky, torn cloud over dark land, no two alike, and the hard slanting lights that glass has. The
seams and the lit edges are the generator's, and so is the brightest plate, a little less burnt.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

What its painter (`yekubian_paint.py`) still lays is the ring of red spikes and the fringe of cilia. Both were shaped from the man-lizard's tentacle, which was
never red, so no picture of them exists. The fringe is named in `HANDMADE` (`yekubian_wear.py`): brought to the colours of what it joins, it was dyed the paper
white of the disc. Everything else, the box with its night sky too, is the generator's picture with its mends; the painter's own sky, disc, comb and hide are not
worn. Nothing on it is lit.
