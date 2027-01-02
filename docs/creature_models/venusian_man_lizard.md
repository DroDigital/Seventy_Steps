# 69. Venusian man-lizard

[Phase 18 review](../CREATURE_REVIEWS.md#phase-18-decisions) · `venusian_man_lizard` · lesser · `caster` · built (Phase 18a)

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
| “four long, ropy pectoral tentacles” that seem to talk, and laugh | A bundle of pale tentacles on the breast that spreads and curls as it attacks | Four, as long as its arms, never still. They talk and they laugh, and one of them holds the sword while both hands are on the tube. They strike nobody. |
| “greenish upper limbs” that copy a man’s shaken fist | Two arms with hands | Keep them: three thick fingers and a thumb, spread at the tips like a tree frog’s. |
| “swords and poison darts” | Neither | A broad sword in the right hand. A long tube for the darts, slung at the left hip until it is wanted, and the darts in a hide pouch at the right (decision 2). |
| No tail is named | None | None. |

## Body and motion

**H / R / aim** 2.070 / 0.414 / 1.242 m, the tale’s “about seven feet”. 170 HP, 34 poise, damage 24, speed 3.4 m/s, aura 0.2,
sanity damage 2. It goes at a stiff rolling trot, about 2.2 m a stride and 39 frames a cycle at 3.4 m/s: each sucker lands
flat, holds, and has to be peeled off the ground from the heel, so the body rocks over every step. To be out of the way it
leaps once on both stumps (`evade`: the game has no clip for the moment it sees you). At rest it sways, the snout tastes the
air, the head nods, and the four tentacles are always in talk, each a little behind the last; now and then one of them brushes a
fly from its face, as in the tale. 62 bones: spine, neck and head, the snout and jaw, the throat, the eyes, two arms with their
fingers, two legs with a disc each, four tentacles of six, the sword, the tube and the pouch.

The hands follow what they do. In the cut an edge leads, and since the blade comes across from its right the palm is turned up;
in the thrust the thumb is on top; for a dart the right palm cradles the tube from below and the left closes on it from the
side, its thumb toward the lips; as it laughs the left fist is raised and shaken. Name `sword`, `tube`, `muzzle`, `footR`,
`footL`, `tentacles` and `breast` for the blows below.

A killing cut takes the head at the neck, or an arm at the shoulder, the elbow or the wrist (`gore.ts`: sever, red); the sword
goes with the hand that holds it. Dying, it goes over backward on its planted suckers, and the last thing to stop moving is the
tentacles. **How it is heard:** no cry at all, since the tale’s “hadn’t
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

Staged to fit, clip by clip: the thrust draws the fist back low past the hip, the blade level with its point on you, and drives
it straight in with a short step; the cut carries the sword back past the right shoulder, the trunk wound after it, and all the
way across, the ropes flung out behind; the treads peel one stump off the ground until you see its sucker, stamp it, and lift the
other out of the same step with its whole weight over it. For the dart the ropes stop talking, the left hand draws the slung
tube, the right gives its sword to the outer rope on its breast, dips into the pouch and seats a dart; the tube comes up to the
lips under the lifted snout, the breast fills, and one dart is blown. The laugh begins in one rope and takes the rest, all out of
time, while it rocks with its head thrown back and copies, clumsily, a man’s shaken fist. Struck hard, it goes back over two
stumps that do not move, and sways upright again.

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `eryx_thrust` | 1.52–3.27 | 1.50 | 0.32 | 0.60 | 0° to 0° | 0.90 |
| `eryx_cut` | 0–3.27 | 1.35 | 0.50 | 0.55 | 95° to −40° | 1.00 |
| `eryx_tread` | 0–2.18 | 0.75 | 0.42 | 0.12 | 0° to 0° | 0.50 |
| `eryx_tread_2` | link | 0.85 | 0.50 | 0.12 | 0° to 0° | 0.60 |

Reach and radius are the data’s; the game multiplies them by k = 1.089 and travel by √k = 1.044. Height is a share of the
body’s, held to 0.3–1.3 m. Two were corrected when it was fought in the game: the thrust passes one who stands nearer than 1.5 m,
so it is not chosen there, and the cut fell 17 cm short of one who stood still where it is begun, so its step is longer (0.80
before). The sword needs a blade of about 0.8 m for the thrust to end where it strikes. Marks tried for the
six (`foeBlows.ts`): dash, crescent, ripple, splat, dash and lash.

## Invented, fitting

The tale never shows what sends the darts, so the tube is ours; one of the artists below draws the same, two give it a bow.
Treading on a man is how they “crush a wriggling sificligh or akman”, turned on something larger. The laugh as a thing that
wears at the mind is what it does to the man in the maze: “hideous mirth”, “sardonic silent laughter”. The tale gives the
tapir’s snout to one of them only. The dart’s poison is seen (a wet green head on the one it blows) and does nothing more, because
the game has no poison. The dart and the cut keep the two jobs it has today. A rope that holds the sword while both hands are on the tube is
ours (in the tale they brush the flies off “with its limbs or tentacles”; some of the artists below have them hold things). So is the
strap of hide that the tube and the pouch hang by, painted on its hips (since 2026-12-28 on the generator's picture, in the pouch's own hide).

## Page and paint

It wears the pictures its pieces were generated with, mended to one hide (the last section). Frog green, darker and browner in
blotches down the back; the belly and the throat a pale yellowish buff, the tentacles a pale yellow-green; mud from the discs to the
knee; a frog's great gold eyes with a dark bar, as they were made, faintly lit in their own colours; the sword a dark, chipped,
straight metal; the tube a dull reed.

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

## Built (Phase 18a, 2026-12-22)

Built and drawn under `?models` and `?spawn=venusian_man_lizard`: the standard budget (4,999 / 2,499 / 1,149 triangles, 256 px
page, 69 texels to the metre), 62 bones, 17 clips. The body is Tripo’s, rigged by Tripo on its biped rig (the author’s rule for
bipeds); six parts were made apart. It came with a frog’s toed feet on thin discs, a full belly, hard black lumps on its shoulders
and its arms held level. So its arms are let down by Tripo’s own weights and the belly is drawn in; then on its distance field the
lumps are smoothed away, the feet cut off above the ankle, a stump joined under each calf and the snout to the face, and the whole
is one skin (`venusian_man_lizard_body.py`, `_snout.py`). The four tentacles are one Tripo part dressed on four chains of six bones
(`_tentacles.py`). The sword rides the right fist, the tube and the pouch the hips, until a clip says where else they are
(`_arms.py`). Its weights are Tripo’s but for the stumps, the jaw, the throat and the eyes (`_skin.py`); its paint keeps Tripo’s
light and dark under this sheet’s colours (`_paint.py`); its clips are this repository’s (`_clips`, `_talk`, `_steps`, `_blows`,
`_blade`, `_hold`, `_far`, `_fall`).

Each sucker has a joint at its fore rim, so that it is peeled off the ground from the heel. The tentacles’ talk is a wave that
runs down each of them at a pace of its own, laid over every clip; the game’s own springs move their outer halves on top of it.
The throat beats as a frog’s does, the eyes sink into the head for a blink (a bone made small), the snout tastes the air. The
sword arm is led by its blade: a blow says where the fist, the blade and its edge go, frame by frame, and the whole arm is solved
to that at once. Every wrist is held to what a wrist can do (`LIMITS` in `_hold.py`: 60° toward the palm, 58° back, 40° toward the
thumb and 14° toward the little finger, 86° about the arm, half of it the forearm’s). Its arms are carried wide of its sides, as a
wrestler’s are, since hands that hung straight went through the thighs.

Its moves `eryx_thrust`, `_cut`, `_tread`, `_tread_2`, `_dart`, `_mirth` are in `src/data/foeMovesLesser.ts`; the dart leaves the
muzzle at `[0, 1.75, 1.3]` and is drawn about 0.45 m long, so that it can be seen to come (`shotShapesWork.ts`: `blowdart`). Guard
break and parried borrow the stagger. By moon the game lays a blue over every hide that washed its greens to a grey white: its page
is painted dark and takes 0.08 of that blue (`MODEL_TONE_SHARE`). Its footfall is a wet smack of its own (`creatureSteps.ts`).

### Tripo

Ten generations (all `hd`, `v3.5-20261108`, text to model, textured): three bodies and seven parts; one more prompt was refused by
Tripo’s content check and made nothing. The body kept, **`s18a-manlizard-a3-20261222`**, task `01a29e67-52ed-738d-a9f3-b5bbed3aad59`,
model `01a29e68-ca38-7772-b2b2-239aad012292`, rigged as `01a29e77-455f-77d7-bc89-be6944fa2083` (task
`01a29e75-db30-722c-86f2-01817bc2ebfd`):

> Full body of one tall alien amphibian warrior, standing upright on two legs, facing straight ahead, symmetric, arms held well
> away from the body in an A-pose. Lean and powerful like a heavyweight boxer: broad sloping shoulders, deep chest, flat hard
> stomach, smooth straight back. HEAD: very WIDE and very FLAT, like the head of a giant salamander seen from above, carried
> upright on a thick neck; two small dull yellow eyes at the far left and far right edges of it; a wide closed mouth, and over the
> middle of the mouth one short blunt soft drooping nose, no longer than a thumb. LEGS: two thick straight round pillars that get
> wider toward the ground, with NO feet and NO toes: each leg ends directly in one big round flat rubbery SUCTION CUP pressed on the
> ground. HANDS: open, three thick fingers and a thumb with round fingertips like a tree frog's. SKIN: smooth, wet, slimy frog skin
> with loose wrinkles at the joints, frog green all over, dark brownish blotches on the back and shoulders, paler yellowish green on
> the throat, chest and stomach. Sly, silent, menacing. Grim realistic creature, not cartoon. No base.

Negative prompt: `tail, toes, toenails, feet, webbed feet, hooves, claws, shoes, boots, fat belly, pot belly, hunchback, warts, scales, trunk, long nose, elephant, tapir, troll, toad, human face, ears, open mouth, teeth, tusks, tentacles, horns, crest, spikes, hair, belt, armour, weapon, glowing eyes, stone base, pedestal, ground, cartoon, cute, toy`

Set aside: `a1` (`01a29e5c-65fa-7596-bf13-10a724601312`), a pot-bellied toad with a tail and toes; `a2b`
(`01a29e60-e775-740c-adb1-d0202a98d5fa`), a hunched troll with an elephant’s trunk. Words like “tapir” and “lizard” brought the
animal, so the kept prompt names neither, and the stump and the snout were asked for alone.

The stump, **`s18a-manlizard-stump-p1-20261222`**, task `01a29e6c-8b34-75bf-83a5-8e5b0805be96`, model
`01a29e6e-0c5a-75e8-aa90-5ac10e685c8a`, set twice:

> One single short thick round pillar of wet flesh on its own, seen whole, standing upright: the lower half of a strange creature's
> leg, cut off flat at the top. It is round like a post, a little narrower in the middle, and at the bottom it spreads out evenly all
> round into ONE wide flat round rubbery SUCTION CUP, like the foot of a giant snail, pressed flat, with a soft thick rolled rim. It
> is the same from every side: there is no foot, no toes, no heel, no front. Smooth, wet, slimy frog-green skin, with loose rings and
> wrinkles just above the cup, and a paler yellowish green rim. Grim realistic creature part, not cartoon. Nothing else: no body, no
> knee, no second leg, no base.

Negative prompt: `foot, toes, toenails, heel, claws, hoof, human leg, shoe, boot, whole animal, snail, body, head, eyes, mushroom, tree trunk, roots, tentacles, octopus, many small suckers, two legs, metal, wood, stone base, pedestal, ground, cartoon, cute, toy`

The snout, **`s18a-manlizard-snout-p1-20261222`**, task `01a29e6c-8ec2-7c6f-b5e1-50ce173bd04a`, model
`01a29e6d-db5e-7eb5-8da3-0203b2094d01`:

> One single short fleshy SNOUT cut from an alien's face, on its own, seen whole, hanging straight down. It is a stubby soft tube,
> round in section, only twice as long as it is thick: wide at the top, where it spreads out like the root of a nose, narrowing a
> little, and ending in one blunt soft lip with TWO round wet nostrils side by side. It droops and bends a little forward at the tip.
> Ringed with loose wrinkles all the way down. Smooth, wet, slimy frog-green skin, paler yellowish green underneath and at the lip.
> Grim realistic creature part, not cartoon. Nothing else: no face, no head, no eyes, no mouth, no base.

Negative prompt: `whole animal, elephant, tapir, anteater, pig, face, head, skull, eyes, ears, mouth, teeth, tusks, long trunk, curled, tentacle, suckers, finger, hand, body, leg, worm, stone base, pedestal, ground, cartoon, cute, toy`

The tentacle, **`s18a-manlizard-tentacle-p1-20261222`**, task `01a29e5c-d542-7be1-8a5f-76d92bbc1257`, model
`01a29e5e-2f3b-7efd-b57d-614c8f655f53`, set four times (and, painted red, the Yekubian’s spikes):

> One single long tapering tentacle on its own, seen whole, perfectly STRAIGHT, hanging straight down. Round in section, as thick as
> a wrist at its root, where it flares out a little like the root of a muscle, and tapering evenly along its whole length to a thin
> blunt soft tip. The whole of it is closely ringed and wrinkled, like an earthworm or a wet rope. Slimy wet yellowish frog-green
> skin, paler underneath. No suckers. Grim realistic creature part, not cartoon. Nothing else: no body, no head, no hand, no base.

Negative prompt: `suckers, octopus arm, curled, coiled, bent, spiral, several tentacles, body, head, eye, mouth, claw, hand, fingers, stone base, pedestal, ground, cartoon, cute, toy`

The sword, **`s18a-manlizard-sword-p2-20261222`**, task `01a29e67-5d5e-7eb5-b696-5a0a6b2fc06e`, model
`01a29e68-ef00-7442-aa5b-1ba725a50092` (its thin disc of a guard and its small pommel, not asked for, are drawn in to the grip; `p1`,
`01a29e61-7181-78cf-b7fa-1b2621d9da87`, a crossguard and a blade of green glass, set aside):

> One single crude heavy blade cut out of ONE flat plate of dark dull metal, on its own, seen whole, standing upright, point up. Wide
> and flat like a big machete but quite straight, with two chipped edges, the same width almost all the way up and cut to a short
> blunt point. At the bottom the same plate is cut narrow and wound with strips of dark wet hide to make a plain thick grip. NO
> crossguard and NO pommel: nothing sticks out at the sides where the blade meets the grip. Blackish iron stained greenish brown,
> nicked, scratched, dirty, dull. Made by beings that are not men. Realistic dark fantasy game weapon, not cartoon. Nothing else: no
> hand, no stand, no base.

Negative prompt: `crossguard, guard, quillons, pommel, ornament, medieval sword, gladius, dagger, green glass, crystal, jewels, runes, curved blade, katana, saw teeth, glowing, gold, shiny, hand, scabbard, stand, stone base, pedestal, ground, several swords, cartoon, toy`

The tube, **`s18a-manlizard-tube-p1-20261222`**, task `01a29e61-753a-73fc-8f67-5097bc435c8c`, model
`01a29e63-4acf-73ae-9de9-0acf362d56b9`:

> One single long thin straight blowpipe on its own, seen whole, standing upright. A dull greenish brown jungle reed, round in
> section, the same thickness all the way, with three or four knots like bamboo, bound near one end with a few turns of dark cord. The
> end by the cord is a slightly wider mouthpiece; the other end is open. Old, dirty, damp. Realistic dark fantasy game weapon, not
> cartoon. Nothing else: no hand, no darts, no feathers, no stand, no base.

Negative prompt: `flute holes, finger holes, feathers, leaves, spear, arrow, point, blade, gun, metal, curved, bent, several pipes, bundle, hand, stand, stone base, pedestal, ground, glowing, cartoon, toy`

The pouch, **`s18a-manlizard-pouch-p1-20261222`**, task `01a29e61-79f4-7c88-ae82-f12dc8c1fbe2`, model
`01a29e62-feee-7144-b60f-8f638bd75bf0` (its six darts stand heads up; they were made with bare grey points, which the mend of 2027-01-02 makes the wet green of the one it blows):

> One single small hanging pouch on its own, seen whole, upright. A narrow deep bag of dark wet hide, like a short quiver, open at the
> top, with the thin wooden ends of six darts standing up out of it close together. A flat back side to lie against a hip. Stitched
> with coarse sinew, stained, damp. Realistic dark fantasy game prop, not cartoon. Nothing else: no belt, no strap, no person, no
> stand, no base.

Negative prompt: `belt, strap, buckle, backpack, arrows, long arrows, feathers, bow, person, body, leg, glowing, metal, gold, stand, stone base, pedestal, ground, several pouches, cartoon, cute, toy`

## What I could not judge

Its sounds by ear: they are the library’s own, chosen for what moves and timed by its frames. Its fight in the hand: I have it
from pictures, from the tests and from two of them set on a standing investigator in the running game, not at sixty frames a
second with a controller. Whether the laugh reads as one in motion: a still shows the ropes out of time and the shaken fist, not
the rhythm. Beside its sprite it is the greener and, at 25 m, the plainer to read.

## Proof pictures (photographed in the running game)

- [venusian_man_lizard_turn.png](venusian_man_lizard_turn.png): its four sides by moon, and by lantern beside its sprite
- [venusian_man_lizard_far.png](venusian_man_lizard_far.png): at 5, 10 and 25 m beside its sprite; and by lantern in the open world
- [venusian_man_lizard_gait.png](venusian_man_lizard_gait.png): the idle (a rope brushes a fly from its face), the walk, the trot, the leap
- [venusian_man_lizard_sword.png](venusian_man_lizard_sword.png): the thrust (struck 24-28) and the cut (34-41), the game’s hit sphere drawn
- [venusian_man_lizard_tread.png](venusian_man_lizard_tread.png): the two treads (24-28, then 28-32) and the laugh
- [venusian_man_lizard_dart.png](venusian_man_lizard_dart.png): the tube drawn, the dart seated and blown (loosed on 46)
- [venusian_man_lizard_fall.png](venusian_man_lizard_fall.png): the flinches, the stagger, the death, and an arm cut off

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`venusian_man_lizard`, `eryx_stump_704` (704 px),
`eryx_snout_384` (384 px), `eryx_tentacle_448` (448 px), `eryx_sword_640` (640 px), `eryx_tube_640` (640 px), `eryx_pouch_448` (448 px); 2048 px a side where
nothing else is said), on one sheet of 2048 × 3368: 727 texels to the metre where the baked page had 69. The few triangles that no cut could put right, 12 %
of its surface, wear a picture sampled anew from the originals' own colours (`venusian_man_lizard_laid.jpg`). Cut along the pictures' islands, its three
levels have 13,259 / 6,511 / 3,655 triangles (they had 4,999 / 2,499 / 1,149); shape, bones, clips and hurt shapes are as they were. The file is 1,297 kB (was
547). Put right on the generator's own picture, at its full size and no further than this (`tools/creatures/mends/venusian_man_lizard.py`): “the green, slimy,
frog-like skin” (In the Walls of Eryx): its front came a frog's and its back grey stone. Its belly, its scabs and its eyes stay as they were. “their odd,
thick stumps, and their suction-discs made curious noises in the mud”: muddied from the disc to the knee, as the leg is that they stand under, and the disc's
rim the most: it came as clean as cream. “with a snout like a tapir's”: of its head's green, paler beneath. “four long, ropy pectoral tentacles”: flesh of its
breast, not brass. “swords” (In the Walls of Eryx): a dark, chipped, straight metal. The black of its middle stays; its bare edges and its chips are a third
to a half lighter, by which a blow with it is seen in a lantern's light. “swords and poison darts” (In the Walls of Eryx): the heads of the six darts that
stand in its pouch were bare grey points, and the one it blows has a wet green head. They are as green, and as they were but for that: the shafts are wood,
the pouch its hide.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The heads of the darts in its pouch are wet green again (2027-01-02), as the one in flight has always been; of so small a thing at its hip, half under the arm,
little is seen in a fight. The painter has next to nothing left on it: two slivers under the snout. The old page had closed the lids of the generator's great eyes about a small dull yellow one each;
the great gold ones are back, and lit a little in their own colours (`LIT` in `venusian_man_lizard_wear.py`), with no light thrown: the tale says nothing of its eyes.
The seven pieces were generated apart and came each of its own colour, so what the mends do is to make one skin of them, and the strap is laid on the body's picture
at its full size, with a stitch along each edge and the skin dented dark beneath it. By the moon it still takes the small share of the realm's blue it was given on
2026-12-22 (`MODEL_TONE_SHARE`, 0.08).
