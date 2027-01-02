# The Winged Hybrid

Phase 10 (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 10 on paper: Providence"): its sheet, and its model as built (below). A standard enemy of
Providence (`src/data/entities/lesser.ts`, `flyer_swoop`), two to a pack in the realm's table, and at Curwen's Catacombs, the Starry
Wisdom Church, the Shunned House, the vaults under Red Hook, the Old Captain's House, the Starry Wisdom Chapel, Curwen's Pawtuxet Farm,
the Yule Festival Crypt and the Mill on Kingsport Head; in Vermont it is the Festival's walkers (`wanderers.ts`, `festival_walkers`).
It struck with the library's `grab` and `dive`; it now strikes with the seven blows below, its own (`src/data/foeMovesLesser.ts`, under
§10), and has left `SHARED_STILL` (`tests/foeMovesets.test.ts`).

## The tale's words

"The Festival" (Weird Tales, 1925), read on hplovecraft.com and checked by a script against that text. The one sight of them, under
Kingsport, by the unlighted river where the cowled celebrants come down:

> "Out of the unimaginable blackness beyond the gangrenous glare of that cold flame, out of the Tartarean leagues through which that
> oily river rolled uncanny, unheard, and unsuspected, there flopped rhythmically a horde of tame, trained, hybrid winged things that no
> sound eye could ever wholly grasp, or sound brain ever wholly remember. They were not altogether crows, nor moles, nor buzzards, nor
> ants, nor vampire bats, nor decomposed human beings; but something I cannot and must not recall. They flopped limply along, half with
> their webbed feet and half with their membraneous wings; and as they reached the throng of celebrants the cowled figures seized and
> mounted them, and rode off one by one along the reaches of that unlighted river"

Before they come, while the formless thing pipes on its flute: "noxious muffled flutterings in the foetid darkness where I could not
see". After: "two of the beasts were patiently standing by". They are mounts: "tame, trained". The tale gives them no harm at all.

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "not altogether crows, nor moles, nor buzzards, nor ants, nor vampire bats, nor decomposed human beings" | "a small, black, bat-winged creature with a round body and dim eyes" | a beast big enough to bear a rider, of all six at once and none wholly: a buzzard's hooked beak and bald head, a crow's black, a mole's thick forelimbs, an ant's jointed waist, a bat's membranes, the grey of a dead man's skin where the feathers fail |
| its wings | "membraneous wings" | two folded on its back | two membranes on long finger-bones, leathery, ragged at the trailing edge, a hooked claw at each wrist |
| its feet | "webbed feet" | | two webbed feet, broad and flat, a bird's scaled shanks |
| how it goes | "flopped limply along, half with their webbed feet and half with their membraneous wings"; "flopped rhythmically" | crouched | on the ground it flops, half walking on its feet and half on its folded wings' wrists; it flies low and heavily |
| its sound | "noxious muffled flutterings" | | the flutter of membranes; its cry, invented, a buzzard's hiss and a crow's caw broken together |
| its field note | (the game's words) "At the Festival in Kingsport they come up out of the crypt on beaten wings in the shape of men, and nobody in the town will say why the old church bell is so slow." | | reported, not changed: they are not "in the shape of men" in the tale; one of the six is a dead man |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): winged at a sprite scale of 2.4: 1.68 m tall, 0.6 m in radius. It stands about 1.4
m at the shoulder on the ground, the head carried forward low; the wings open about 4 m. A rider's saddle-place over its shoulders,
empty.

**Body plan**: jointed, on bones of its own as the night-gaunt's and the byakhee's kind will be (two legs, two wings walked on, a long
neck, a beak); the skeleton fitted to the generated body by hand.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `beak` | part | the hooked beak, the jaw under it | `festival_beak`, `festival_retch`, `festival_shriek` |
| `wingL`, `wingR` | parts (finger chains) | the membranes on their finger-bones | `festival_flop`, `festival_swoop`, the gait |
| `wristL`, `wristR` | anchors | the claw at each wing's wrist | `festival_claw_2` |
| `feet` | parts | both webbed feet | `festival_claw`, the flop's landing |
| `mouth` | anchor | inside the beak | where the retch leaves and the shriek is heard |
| `eyeL`, `eyeR`, `breast` | anchors | | the eldritch glow, the hits' flinch |

## Its moveset

It struck the library's grab and dive (3.0 of power). It will have seven blows of its own (§10: a quick blow, a heavy one, a chain
of two, two from afar; it closes with a swoop). Powers are proposals, to be measured by `tests/foeAfar.test.ts` and held by `WEIGHS` in
`tests/foeMovesets.test.ts` when built; frames and volumes are set at build on the clips.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `festival_beak` | `bite` | quick blow | the neck darts and the hooked beak tears once | about 0.6 | invented, fitting: the buzzard's beak |
| `festival_flop` | `lunge` | heavy blow | it heaves up on both wings and flops its whole weight down on the prey, the membranes over it | about 1.2 | "flopped limply along"; "flopped rhythmically" |
| `festival_claw`, then `festival_claw_2` | `combo`, then `combo_3` | chain of two | the webbed feet rake forward in a hop, then a wing comes round and the wrist's claw hooks | about 0.45, then 0.65 | "half with their webbed feet and half with their membraneous wings" |
| `festival_swoop` | `dive` (the hound's `aloft` frames) | closes the gap, from the air | it beats up heavily and comes down on the prey from a low height, feet first | about 1.3 | invented, fitting: they are winged, ridden "along the reaches of that unlighted river" |
| `festival_retch` | `spit` (a lob with a pool) | from afar | the neck pumps, and it throws up a foul mess at the prey, which lies a moment | about 0.35 | invented, fitting: the buzzard's defence; "foetid darkness" |
| `festival_shriek` | `roar` | on the mind, from afar | it spreads its wings and shrieks, a sound no sound brain will remember | sanity 0.15 (was about 0.4: a pack of four took more of the mind than its old blows, `tests/foeAfar.test.ts`, 2026-12-08) | "that no sound eye could ever wholly grasp, or sound brain ever wholly remember" |

- **How it chooses** (`flyer_swoop`): the swoop to close; the beak, the flop and the claws close; the retch and the shriek from afar,
  each in its turn; never twice running.
- **Its budget**: the set's power about 4.5 where the grab and the dive had 3.0, each blow near the one it lifts from, as the Deep One's
  went from 2.3 to 4; a pair is measured from afar. The grab no guard held is gone: nothing in the tale seizes.
- **Its tells**: the beak's neck drawn back; the flop's wings raised high; the claws' hop; the swoop's heavy climb; the retch's neck
  pumping; the shriek's wings spread wide.
- When built, it leaves `SHARED_STILL` (one fewer).

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives six things it is not altogether, its feet and wings and its flopping, and nothing it does to anyone; so:

1. **Its body's mix**: which of the six shows where (the buzzard's head and beak, the crow's black, the mole's forelimbs folded under
   the breast, the ant's waist, the bat's membranes, the dead man's grey skin), and its size, a mount's.
2. **Its cry**, and every blow: the beak, the flop, the claws, the swoop, the retch, the shriek.
3. **Its motion**: the flopping gait on feet and wrists, the heavy low flight, the stillness of a tame beast standing by, the
   flinches, the fall.

## Tripo

**Recommended: yes.** Generated from the tale's words with Tripo AI, text to model, family `hd`, `v3.5-20261108`, textured, our own
decimation, the skeleton fitted by hand. It is the realm's first winged body; the night-gaunt's wings are no reference yet. The
prompt (to be sent exactly; key `s10-winged-hybrid-a-<date>`):

> A hybrid winged beast from H. P. Lovecraft's "The Festival", a tame mount big enough to be ridden, full body, standing on the ground
> on two broad flat webbed feet with scaled bird's shanks, its two great membranous bat wings half spread and resting on their wrists,
> a hooked claw at each wing's wrist. It is not altogether a crow, nor a mole, nor a buzzard, nor an ant, nor a vampire bat, nor a
> decomposed human being, but all six at once: a buzzard's bald wrinkled head and hooked beak on a long bare neck, ragged black crow
> feathers over the shoulders, a mole's thick clawed forelimbs folded under the breast, a narrow jointed waist like an ant's, the
> wings' leathery membranes ragged at the edges, and patches of grey dead human skin where the feathers fail. Dim small eyes. Grim
> realistic dark horror creature, not cartoon, not cute.

Negative prompt: `cartoon, cute, toy, dragon, bird of prey majestic, eagle, owl, angel, feathered wings, colourful, saddle, rider,
human face, horns, tail fin, extra heads, more than two wings, base, pedestal`

## How it was made (Phase 10, 2026-12-07)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above exactly): two generations of the
same words, not rigged (a man's rig does not fit a body of wings and a bird's legs: its skeleton is this repository's).

- `s10-winged_hybrid-a-20261207` (task `01a25269-8da0-7de9-acc2-c533c9c6b57d`): an eagle with a bat's wings, the head feathered and
  crested, a long feathered tail behind; too much a bird of prey (the negative prompt's "eagle"); not used.
- `s10-winged_hybrid-b-20261207` (task `01a2526e-2069-7e58-96cc-f8cfbdee9a33`): **chosen.** A crow-black, ragged body on scaled
  bird's legs, a buzzard's hooked bill on a heavy head, great torn membranes on long bat's arms with a hooked claw at each wrist, and
  two small clawed hands folded on the breast (the mole's). It stood turned 14 degrees to its left, the head 31 degrees further round.
  (The keys carry the brief's `s10-` and the creature's id, not the sheet's `s10-winged-hybrid-a-<date>`.)

![the two candidates as Tripo made them: a (above), b (below, chosen, as it stood)](winged_hybrid_candidates.png)

**Changes by hand**:

1. **Squared**: the body turned 14 degrees to face ahead, and the head and neck a further 31 degrees, eased in over the neck
   (`winged_hybrid_body.py`), so that it looks where it goes.
2. **The skeleton**, its own (Tripo's rig is a man's): the trunk, a two-bone neck and the head, a jaw (the lower bill), each leg a
   bird's four bones (thigh, shin, the long cannon, the foot), each wing two arm bones and three fingers; each point of the body given
   to its bones by regions eased at their edges (the wings, the legs by side, the head and neck, the trunk), the lower bill to the jaw.
3. **The page**: Tripo's own colours, but for the eyes, lost black in the black head: each given a small dim film, a rheumy
   grey-yellow about a dark pupil, with the faintest wet light of its own (`winged_hybrid_paint.py`).
4. **The carriage**: the long neck carried forward and low, the bill level, the wings half closed and hanging, their fingers' ends by
   its feet (`CARRY`, `base`).
5. **The mesh**: Tripo's HD body welded and collapsed by our own decimation to a standard enemy's budget.

**Numbers** (as built; triangles, page and file now: the last section): 5,000 / 2,500 / 1,150 triangles over three levels; 26
bones; a 256 px page, 52 texels to the metre, 47% of it used, every triangle 0.64 to 1.78 of the median; 486,220 bytes; 17 clips. Its hurt shape is baked from the model
(`hurt_bake.mjs winged_hybrid`: 25 capsules, 12 clips).

## Clips

`idle` (360 frames: a slow breath, the membranes stirring, the head turned aside in a bird's quick look and held, then the other way),
`walk` (it goes on its feet, lurching from foot to foot, the wings flopped down at each step and lifted limp again: "They flopped limply
along, half with their webbed feet and half with their membraneous wings"), `run` (it flops and hops, the neck stretched ahead, the
wings beaten down hard and heavily, never quite flying), `turn` (the head goes first), four hurts (it hunches, the wings jerk out, the
neck snakes back), `stagger` (rocked back, the wings thrown out wide to keep it up), `death` (the legs fold under it as a sitting
bird's, it goes down and over to its left onto the crumpled left wing, the right wing flopped open, the neck laid down, held), and its
seven blows. `guardBreak` and `parried` play `stagger` (`BORROWS`).

## Its blows (as built)

| move | frames | what it does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `festival_beak` | 45 | the neck drawn back in an S, then darted, the bill open | reach 1.2 m, radius 0.4 m, at 0.95 m, arc 10..-10, 18 to 23 | `muzzle`, `mouth` | 5 cm outside (15 allowed): the bill at the sphere's near edge, the neck at full stretch |
| `festival_flop` | 80 | heaved up on both wings, high, and its whole weight flopped down, the wings over | reach 1.1 m, radius 0.75 m, low, 34 to 40 | `breast`, wrists, wings' edges | 8 cm inside |
| `festival_claw` | 32 | a hop, both feet thrown forward and raking | reach 1.1 m, radius 0.45 m, low, arc 20..-20, 20 to 26 | `clawL`, `clawR` | at the surface: the talons come up into the low sphere's edge |
| `festival_claw_2` | 61 | landed, the right wing drawn back and brought round, the claw at its wrist | reach 1.2 m, radius 0.5 m, at 0.92 m, arc 60..10, 22 to 27 | `wristR`, `edgeR`, `tipR` | 9 cm inside |
| `festival_swoop` | 96 | crouched, then a heavy climb (aloft 8 to 44, the feet tucked), and down feet first, the wings thrown back to brake | reach 1 m, radius 0.9 m, low, 46 to 56, carried 5.5 m | claws, `breast` | 57 cm inside |
| `festival_retch` | 83 | the neck pumping, then the mess thrown up out of the open bill | a lobbed gout and its pool, loosed on 44 | `mouth` | 2 cm from where it leaves |
| `festival_shriek` | 100 | the wings spread wide, the neck up, the bill wide and the wings shaking | about it, 46 to 70 | (`mouth`) | none |

**Where it is struck** (2026-12-08, the author's rule that a body is struck exactly where it is drawn): its archetype
(`flyer_swoop`) hovers 2.5 m, but its entry's `fliesIn: []` grounds it in every region (`systems/creatures.ts` sets its
`Brain.hover` to 0 at its spawn), so it is drawn on its feet and its baked parts stand there (`hurtParts.ts` raises them by
`hoverOf`, 0 for it); `HOVER = 0.0` in its module says so, and check.py measures its strikes on its ground. Spawned and swept through
each blow (25 capsules, a blade at 1.0, 1.25 and 1.5 m drawn across in front of it), its parts run from its feet (-0.09 m, the
talons' round) to 1.8-2.6 m, its crown never below 1.30 m (the flop's landing), and the blade meets it on every frame of every blow
(beak 45 of 45, flop 80/80, claw 32/32, claw_2 61/61, retch 83/83, shriek 100/100), but for the swoop's climb: 60 of its 96 frames,
a blade passing under it through `aloft` 8 to 44 (combat.ts), as the picture lifts it.

**Severed** (`SEVER`): a killing cut may take the neck (and the head and bill with it), the head, a wing, a leg or a foot.

## Invented in the build (to the list above)

4. **Its squaring**: Tripo's body turned to face ahead, the head with it.
5. **Its eyes' dim film** and faint wet light.
6. **Its carriage and every pose**: the neck carried low, the wings hanging, the sitting bird's death.

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-08), the model on the left, its old sprite on the right, the
investigator in frame by lantern:

![four sides and two quarters by moon](winged_hybrid_turn_moon.png)
![the same by the investigator's lantern](winged_hybrid_turn_lantern.png)
![each blow on a frame it strikes, with --volumes: its baked parts (green) and the game's hit sphere (red): beak, flop, claw, claw_2, swoop, retch, shriek](winged_hybrid_strike.png)
![motion strips: walk; the swoop (0, 12, 26, 40, 48, 54, 70); the flop (0, 20, 34, 38, 50, 70); its death (0, 15, 30, 50, 80)](winged_hybrid_motion.png)

**Look passes**: (1) by moon and lantern it reads as a ragged crow-black thing with a blue sheen on its feathers and scaled legs,
the wings hanging to its feet, but its eyes were lost: one texel each of its page, the head black. (2) Each eye's film widened to
2.4 cm, brightened to a rheumy grey-yellow and given a faint light of its own (`winged_hybrid_paint.py`): a dim yellow point now
reads beside the bill at four metres, by moon and by lantern. The walk lurches foot to foot with the wings flopping; the swoop
crouches, climbs and comes down feet first; the flop heaves up and falls forward flat; it dies as a bird sits down.

## What I could not judge

- **The feet** are a bird's, clawed, not webbed: the tale's "webbed feet" are not in the body Tripo made, and I did not add webs.
- **The head** is feathered and heavy, not a buzzard's bald wrinkled head; the grey dead skin shows only on the legs and the
  membranes. A third generation was not mine to spend.
- **The mole's small hands** on the breast are carried by the chest; they have no bones and do not move.
- **The swoop's height**: the game lifts the body over `aloft`; the clip only tucks the feet and beats the wings, and I did not see it
  played aloft.
- **Motion in play**: frame strips, stills and a walk video only, no played fight.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`winged_hybrid`, 2048 px a side), on one sheet of 2432 × 2048: 513
texels to the metre where the baked page had 50. The few triangles that no cut could put right, 10 % of its surface, wear a picture sampled anew from the
original's own colours (`winged_hybrid_laid.jpg`). Cut along the picture's islands, its three levels have 17,559 / 8,054 / 4,000 triangles (they had 5,000 /
2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 1,464 kB (was 486).

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The generator's picture is worn as it came: it has no mend. The painter's only work is still the eyes, for they came black in a black head: the rheumy
grey-yellow film, the dark pupil and the light they have of their own. What a lantern finds in them besides is in `src/data/eyeLights.ts`. Seen and left: the
bill is pale on its right and slate on its left, as the generator lit it.
