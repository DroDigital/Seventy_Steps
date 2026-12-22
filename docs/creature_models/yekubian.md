# 70. Yekubian

[Phase 18 review](../CREATURE_REVIEWS.md#phase-18-decisions) · `yekubian` · greater · `mind_thief` · design for review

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
| “a metal box of bizarre proportions and glassy, mirror-like surfaces” | None | Add it: about 0.35 m across, no two faces alike, bright as a mirror (painted: it reflects nothing). |

## Body and motion

**H / R / aim** 1.800 / 0.900 / 1.080 m. 650 HP, 80 poise, damage 26, speed 3 m/s, aura 2, sanity damage 8. The raised half
glides: the six hind pairs step in a wave that runs forward from the tail, about 0.8 m a stride and 16 frames a cycle at 3
m/s, so that nothing above the bend goes up and down. The tale has both its paces, “a slow, undulant motion” and a run “with
insect-like quiverings”. At rest the raised half weaves a little from side to side, the cilia comb the air, the orifice draws
in and out, and the spikes click over in their slow order, one after another round the ring. It turns the disc to you first,
then the raised half, and the hind part is drawn round after it. That is 2 m of body behind the bend: check it against the
walls of the passages it is met in, which are 4 m wide.

About 110 bones: twelve along the body, three for the disc and its orifice, twelve cilia, fourteen spikes of two, five for
the comb and four for the fan, four arms of three with their claws, twelve legs of two, the box. Name `armR`, `arms`,
`forebody`, `tail`, `box` and `face` for the blows below. The claws of a rake lead it; in the clasp both palms turn in
toward the breast.

Cap the bend for a killing cut (`gore.ts`: sever, ichor), as the tale kills one: the raised half topples and the hind half
goes on walking for a step or two. On any other death it rears once to its full length and falls along it. **How it is
heard:** it has no throat to cry with. Clicks and twangs from the spikes, slow and even, quicker when it sees you; the dry
patter of the legs; and before the lightning a few plucked strings, for the tale’s “murmuring music, the plucked harp
strings”. Today it chants, wails and shrieks.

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

A greater enemy is a standard body (§13): 5,000 / 2,500 / 1,150 triangles, one 256 px page, ≤128 bones. Pale grey, wet, a
little pink where it creases, darker down the back; the rim of the disc and the comb a dull purple, the orifice a deep one;
the spikes dark red with paler roots; the legs grey going to black at the claws; the fan a thin veined grey membrane. The box
is steel painted with a bright broken sky, and is lit by nothing of its own but the spark.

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

Draft Tripo prompt for the Yekubian (nothing is generated until the author has decided)

> One giant pale grey alien worm like a centipede, seen whole, three quarters from the front, realistic. The thick ringed
> trunk is as big around as a man; its front half is raised straight up like a rearing cobra, its back half lies along the
> ground behind. The head is a flat round blank disc facing forward, with no eyes, one round wet purple hole in the middle
> and a fringe of short fine feelers round the rim. A ring of long thin flexible dark red spikes stands out round the neck
> behind the disc. Two pairs of thin jointed clawed arms on the raised part, held out and apart. Six pairs of short jointed
> legs along the part on the ground. A low purple comb down the whole spine. A wide fan-shaped tail of thin grey membrane
> spread flat. Wet, wrinkled, soft pale skin. Cold, deliberate, menacing. No eyes, no teeth, no face, no wings, no shell, no
> box, no base.
>
> Parts: one long thin flexible red spike, straight, laid fourteen times round the neck; one jointed clawed arm; one short
> jointed leg, laid twelve times; one lopsided six-sided metal box with polished mirror faces.
