# 69. Venusian man-lizard

[Phase 18 review](../CREATURE_REVIEWS.md#phase-18-decisions) · `venusian_man_lizard` · lesser · `caster` · design for review

[In the Walls of Eryx](https://www.hplovecraft.com/writings/texts/fiction/iwe.aspx), by H. P. Lovecraft with Kenneth
Sterling, is told by a man who hunts their crystals and wants them wiped out. Seen close they are hardly lizards, “only the
flat head and the green, slimy, frog-like skin carrying out the idea. They walked erect on their odd, thick stumps, and their
suction-discs made curious noises in the mud. These were average specimens, about seven feet in height, and with four long,
ropy pectoral tentacles.” Earlier he burned one “fully eight feet tall, with a snout like a tapir’s”. “They haven’t any skill
except building—and using swords and poison darts”; he complains of “long-distance sniping” and of a dart that came with no
warning: “The sly devils hadn’t made a sound, but three of them were closing in on me.” They keep a great crystal “on a
pedestal in their temple” and “have no use for the crystals except to pray to”. While he dies in their invisible maze they
stand round it “in a ring”, “gesturing, leaping, and laughing with their tentacles”. At the end he asks “who can say which
species stands higher”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “the flat head”; on one, “a snout like a tapir’s” | A flat head like a hammer, a small yellow eye at each side. Frames 848, 865, 859, 865m, 855, 856. | Keep the flat head and the two eyes far apart. Every one of them gets a short drooping snout (decision 2). |
| “green, slimy, frog-like skin”; “their colour blended with the jungle” | Muscled and green, red-brown down the front and on the thighs | A frog’s skin all over, wet and loose, dark blotches on the back, a pale belly. No red-brown: mud to the knee. |
| “odd, thick stumps”, “the suction discs on its stumps” | Thick legs on flared discs | Keep them. A leg like a post, no toes, one wide sucker for a foot. |
| “four long, ropy pectoral tentacles” that seem to talk, and laugh | A bundle of pale tentacles on the breast that spreads and curls as it attacks | Four, as long as its arms, never still. They talk and they laugh. They strike nobody. |
| “greenish upper limbs” that copy a man’s shaken fist | Two arms with hands | Keep them: three thick fingers and a thumb, spread at the tips like a tree frog’s. |
| “swords and poison darts” | Neither | A broad sword in the right hand. A long tube for the darts, slung at the left hip until it is wanted (decision 2). |
| No tail is named | None | None. |

## Body and motion

**H / R / aim** 2.070 / 0.414 / 1.242 m, the tale’s “about seven feet”. 170 HP, 34 poise, damage 24, speed 3.4 m/s, aura 0.2,
sanity damage 2. It goes at a stiff rolling trot, about 2.2 m a stride and 39 frames a cycle at 3.4 m/s: each sucker lands
flat, holds, and has to be peeled off the ground from the heel, so the body rocks over every step. When it first sees you it
leaps once on both stumps. At rest it sways, the snout tastes the air, the head nods, and the four tentacles are always in
talk, each a little behind the last; now and then one of them brushes a fly from its face, as in the tale. About 60 bones:
spine, neck and head, the snout and jaw, the lids, two arms with their fingers, two legs with a disc each, four tentacles of
six, the sword, the tube and the pouch.

The hands follow what they do. In the cut the edge leads and the palm is turned down; in the thrust the thumb is on top; for
a dart both palms close round the tube from either side. Name `sword`, `tube`, `muzzle`, `footR`, `footL`, `tentacles` and
`breast` for the blows below.

Cap the neck and the sword arm for a killing cut (`gore.ts`: sever, red). Dying, it goes over backward on its planted
suckers, and the last thing to stop moving is the tentacles. **How it is heard:** no cry at all, since the tale’s “hadn’t
made a sound”. The suckers pulling out of the mud, the slap of wet tentacles on its own breast, a dry click as a dart is
seated and the puff that sends it.

Current note: “speaking in the mind, doing quiet harm with a cold glass look” is not in the tale, where they speak by the
movements of their tentacles and do harm with swords and darts. Proposed: *A man-lizard of Venus: a flat head, green skin
like a frog’s, stumps that end in suckers. They build, they pray to crystals, and they fight with swords and poison darts.
When the tentacles on its breast sway, it is laughing.*

## Proposed §10 attacks

Far bracket 3.27–19.61 m (k 1.089). Total power **1.90**, as its two shared blows have. Every opening wind-up is at least the
frames its job asks (`leastFoeWindup`). Two from afar, a dart and a laugh; three close, one of them a chain.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `eryx_thrust` · bite | 24/5/24 | 0.25 | The `sword` goes straight in from the hip with a short step. The quick blow. Guard it, or step off its line. |
| `eryx_cut` · sweep | 34/8/34 | 0.50 | The `sword` goes back past its right shoulder, then all the way across. The heavy blow. Roll through it as it comes. |
| `eryx_tread` · slam | 24/5/8 | 0.15 | It treads on you as on a weed: `footR` comes up, shows its sucker and stamps… |
| `eryx_tread_2` · slam (link) | 28/5/36 | 0.25 | …and then `footL`, with its whole weight. Guard the first, roll the second. |
| `eryx_dart` · projectile | 46/1/40 | 0.75 | The `tube` comes up to its mouth, 1.75 m from the ground, and one thin dart leaves the `muzzle` at 13 m/s. A click, a puff, no cry. Step off the line of it. |
| `eryx_mirth` · gaze | 48/28/30 | 0 | It rocks on its stumps and the four `tentacles` sway out of time: it is laughing at you, and the mind pays for it (mind 0.5). Break the sight of it. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `eryx_thrust` | 0–3.27 | 1.50 | 0.32 | 0.60 | 0° to 0° | 0.90 |
| `eryx_cut` | 0–3.27 | 1.35 | 0.50 | 0.55 | 95° to −40° | 0.80 |
| `eryx_tread` | 0–2.18 | 0.75 | 0.42 | 0.12 | 0° to 0° | 0.50 |
| `eryx_tread_2` | link | 0.85 | 0.50 | 0.12 | 0° to 0° | 0.60 |

Reach and radius are the data’s; the game multiplies them by k = 1.089 and travel by √k = 1.044. Height is a share of the
body’s, held to 0.3–1.3 m. The sword needs a blade of about 0.8 m for the thrust to end where it strikes. Marks tried for the
six (`foeBlows.ts`): dash, crescent, ripple, splat, dash and lash.

## Invented, fitting

The tale never shows what sends the darts, so the tube is ours; one of the artists below draws the same, two give it a bow.
Treading on a man is how they “crush a wriggling sificligh or akman”, turned on something larger. The laugh as a thing that
wears at the mind is what it does to the man in the maze: “hideous mirth”, “sardonic silent laughter”. The tale gives the
tapir’s snout to one of them only. The dart’s poison is seen (a wet green head) and does nothing more, because the game has
no poison. The dart and the cut keep the two jobs it has today.

## Page and paint

A lesser enemy is a standard body (§13): 5,000 / 2,500 / 1,150 triangles, one 256 px page, ≤128 bones. Frog green, darker and
browner in blotches down the back, the belly, throat and tentacles a paler yellow-green; wet highlights painted into the
folds; mud from the discs to the knee; small dull yellow eyes, unlit; the sword a dark, chipped, straight metal; the tube a
dull reed.

## Reference synthesis (2026-12-22)

Looked for on two sites, DeviantArt (its search feed) and ArtStation (its search), with six queries: 324 results, 223 of them
different. Eleven artists clearly show it, all of them on DeviantArt; ArtStation’s few show the jungle, the man or the maze.
All are kept in the scratchpad, never committed.

| artist | picture | what it shows |
|---|---|---|
| Spearhafoc | [Venusian Man-Lizard](https://www.deviantart.com/spearhafoc/art/Venusian-Man-Lizard-465432677) | smooth wet green with patches of dark scale, a flat wedge of a head, four thin tentacles from the breast, legs that flare into stumps, a forked blade, a man for size |
| niggiddu | [Venusian Man-Lizards](https://www.deviantart.com/niggiddu/art/Venusian-Man-Lizards-769745584) (ink) | two of them: one with a glow-torch and a broad sword, one shooting a dart through a long tube; drooping snouts, four ropy ringed tentacles, legs like posts, a pouch at the hip |
| KingsOfEvilArt | [Lovecraft - Venusian Man-Lizard](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Venusian-Man-Lizard-418770519), [II](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Venusian-Man-Lizard-II-669914477) (ink) | a tapir’s snout, a wrinkled hide, padded stumps; the first has a bow and a quiver, the second slit eyes and a sword |
| SerhiyKrykun | [Eryx](https://www.deviantart.com/serhiykrykun/art/Eryx-170387055) (ink) | a flat warty head with a drooping snout, thick ringed tentacles from the breast to the waist, face to face with a man across a crystal |
| EderNogueira | [Venusian Lizardman](https://www.deviantart.com/edernogueira/art/Venusian-Lizardman-%28In-the-Walls-of-Eryx%29-848213801), [another](https://www.deviantart.com/edernogueira/art/Lizardman-from-Venus-%28In-the-Walls-of-Eryx%29-612774632), [a third](https://www.deviantart.com/edernogueira/art/Venusian-Lizardman-485416660), [Eryx](https://www.deviantart.com/edernogueira/art/Eryx-1376660610) | a long tapir’s snout over a thin jaw, thin tentacles from the ribs; a tail that the tale does not give; in the last it holds a crystal over a fallen man |
| ValhaHazred | [In the Walls of Eryx](https://www.deviantart.com/valhahazred/art/In-the-Walls-of-Eryx-814510670) | a bright green giant bending over a kneeling man, thick coiling tentacles, round discs for feet, a hooked blade; a tail fin of its own |
| MechanicalFirefly | [Concept art: In the walls of Eryx](https://www.deviantart.com/mechanicalfirefly/art/Concept-art--In-the-walls-of-Eryx-956166852) | a bust: ringed drooping snout, warts in rows, two thin tentacles with grasping tips; beside it the man’s suit and pistol |
| ZacharyFeore | [Feore’s Book: In the Walls of Eryx](https://www.deviantart.com/zacharyfeore/art/Feore%27s-Book%3A-In-the-Walls-of-Eryx-676710935) | a head in profile, the snout hanging over the jaw, a hard small eye |
| leseldur | [Long](https://www.deviantart.com/leseldur/art/Inktober-day-5-Long-711515281), [Lizard man](https://www.deviantart.com/leseldur/art/ATC-%3A-Lizard-man-839501180) | legs like stumps; tentacles that hold a torch, an arrow and a crystal; a bow |
| MarkWFoster | [Venusian fauna](https://www.deviantart.com/markwfoster/art/Venusian-fauna-402220293) | long-jawed and ridged, the breast tentacles ending like small hands; a heavy tail |
| Antar000 | [Eryx](https://www.deviantart.com/antar000/art/Eryx-6304913) (pencil) | a head as flat as a blade, on a thin body; loose |

Left out: the other animals and plants of the tale, the maze, and covers.

**What they share, read against the tale:**

- **Upright on two stumps.** No toes, the ends flared or flat (Spearhafoc, niggiddu, KingsOfEvilArt, ValhaHazred, leseldur).
  It should look planted, then pulled loose.
- **A drooping snout.** Six of the eleven give all of them the tapir’s snout that the tale gives to one (niggiddu,
  KingsOfEvilArt, SerhiyKrykun, EderNogueira, MechanicalFirefly, ZacharyFeore). It is what tells it at once from every other
  lizard-man, so the model has it, short.
- **Ropy tentacles out of the breast,** in nine of the eleven, most of them ringed and tapering. They hang between the arms
  and are the first thing one looks at.
- **A broad blade in the hand** (Spearhafoc, niggiddu, KingsOfEvilArt, ValhaHazred) and a tube for the darts (niggiddu).
- **No tail,** though three draw one.
- **Colour.** Green, wet, blotched. The two or three that add blue, orange or red are left aside.
- **What makes it frightening.** They make no noise. You see leaves that do not move and four ropes that do. They stand and
  watch, they copy you, and you slowly understand that they find it funny.

Draft Tripo prompt for the man-lizard (nothing is generated until the author has decided)

> One alien lizard-man from the jungles of Venus, two metres tall, seen whole from the front, standing upright and heavy with
> sloping shoulders. A broad flat head like a giant frog’s or salamander’s set low on a thick neck, two small dull yellow
> eyes far out at the sides, a short drooping fleshy snout like a tapir’s hanging over a wide closed mouth. Slimy, wrinkled,
> frog-green skin with darker blotches, a paler yellowish belly. Four long ropy ringed tentacles hanging from the middle of
> the chest down to the thighs, apart from one another. Two strong arms held out and clear of the body, open hands with three
> thick fingers and a thumb. Two thick straight legs like stumps, no toes, each ending in one wide flat round sucker disc on
> the ground. Symmetrical front-facing A-pose. Sly, menacing, realistic. No tail, no clothes, no armour, no weapons, no hair,
> no horns, no teeth, no base.
>
> Parts: one long tapering ringed tentacle, straight, laid along each of the four chains; one broad straight sword of dark
> chipped metal with a plain grip; one long thin straight blowpipe of dull reed, with a small hide pouch of darts.
