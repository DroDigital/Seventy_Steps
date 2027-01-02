# The Martense Degenerate

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §23): its sheet; built on 2026-12-10. A standard enemy of Dunwich
(`src/data/entities/lesser.ts`, `pack_hunter`), met in packs in the realm's table (`regions.ts`: weight 3), at the Altar on Sentinel
Hill, the Old Bishop Farm, Old Whateley's Plot, the Round Mountain Stones (`poisWaking.ts`), the Tunnel of the Bridge, the Whateley
Cattle Barn, the Mill at the Falls (`monumentsWaking.ts`), the Whateley Farmhouse (`lairs.ts`), Sentinel Hill (`dungeonsWaking.ts`),
and in the hills' wandering pack (`wanderers.ts`, `hill_rite`, 3–4); it also appears in Vermont. How it was made, its clips and its
blows as built are below, from "How it was made"; every blow that differs from the paper's proposal is marked **(blow change)**, for
the author to overturn.

## The tale's words

"The Lurking Fear" (*Home Brew*, 1923), read on hplovecraft.com. What the narrator sees in the glow of his flashlight, after he shoots a straggler of the horde in the burrow:

> "The object was nauseous; a filthy whitish gorilla thing with sharp yellow fangs and matted fur. It was the ultimate product of
> mammalian degeneration; the frightful outcome of isolated spawning, multiplication, and cannibal nutrition above and below the ground;
> the embodiment of all the snarling chaos and grinning fear that lurk behind life. . . . One eye was blue, the other brown. They were the
> dissimilar Martense eyes of the old legends"

Of the burrowing horde pouring out of the ground:

> "When they had thinned out enough to be glimpsed as separate organisms, I saw that they were dwarfed, deformed hairy devils or
> apes—monstrous and diabolic caricatures of the monkey tribe. They were so hideously silent; there was hardly a squeal when one of
> the last stragglers turned with the skill of long practice to make a meal in accustomed fashion on a weaker companion. Others snapped
> up what it left and ate with slavering relish."

What is heard and felt in the dark: "a daemon, rat-like scurrying from pits remote and unimaginable, a hellish panting and stifled
grunting"; "a burst of multitudinous and leprous life"; "The eyes approached, yet of the thing that bore them I could distinguish only
a claw. But what a claw!"; "those eyes still stared with vacuous viciousness"; "It had rested a heavy arm or fore leg on my chest.";
"But it was so silent." What they leave of their victims: "seized lone wayfarers after dark, either carrying them off or leaving them
in a frightful state of gnawed dismemberment"; "the ravages of daemon teeth and talons"; "corpses were horribly mangled, chewed, and
clawed"; "on what remained of his chewed and gouged head there was no longer a face"; "a nameless thing had dropped from an overhanging
tree into a weak-roofed cabin". Their tunnels: "Molehills . . . the damned place must be honeycombed"; "the narrow burrow".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "dwarfed, deformed hairy devils or apes—monstrous and diabolic caricatures of the monkey tribe"; "a filthy whitish gorilla thing" | "a hulking, shaggy black ape-like creature with dim amber eyes and long arms" | a dwarfed, hunched, deformed ape-like thing with long heavy forelimbs and narrow knotted flanks; **not** hulking and **not** black |
| its fur and skin | "filthy whitish ... with ... matted fur"; "leprous life" | "shaggy black" (`palette: 'charcoal'`) | filthy, earth-stained whitish matted fur, thin in patches over pale, scabby, leprous skin; **tale outweighs sprite** |
| its eyes | "One eye was blue, the other brown. They were the dissimilar Martense eyes"; "stared with vacuous viciousness" | "dim amber eyes" | **one pale blue eye and one brown eye**, wide and staring; each throws the lantern's light back in its own colour (`src/data/eyeLights.ts`); **not** amber |
| its teeth and claws | "sharp yellow fangs"; "only a claw. But what a claw!"; "daemon teeth and talons" | | heavy crooked jaws full of sharp yellow fangs; oversized, thick, earth-caked digging talons on long heavy hands and feet |
| how it goes | "a heavy arm or fore leg"; "rat-like scurrying"; "dropped from an overhanging tree" | crouched (`hunched`) | hunched low on two bowed legs at rest, dropping onto all four to scurry, charge, and spring |
| its sound | "They were so hideously silent; there was hardly a squeal"; "But it was so silent."; "hellish panting and stifled grunting" | | **no roar and no howl**: only stifled panting, dry grunting and claws in earth; `hill_rite`'s `sound: 'howl'` (`wanderers.ts`) is reported |
| its field note | (the game's words) "The Martense line went under the mountain when the house fell and took on the habits of the place. They hunt on all fours in the dark, and thunder wakes them." | | fits the tale well (thunderstorms on Tempest Mountain draw them out of their burrows) |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `hunched` (`[0.85, 0.22]`) at a sprite scale of 1.7: **1.445 m tall, 0.374 m in
radius**. The model stands about 1.38 m crouched to the hunched shoulders and crown—smaller than a man ("dwarfed, deformed"), fitting
cleanly inside the capsule so baked hurt parts lie exactly where the body is drawn.

**Budget**: standard enemy — 5,000 / 2,500 / 1,150 triangles, one 256 px page, at most 64 bones. (As planned and built; the last
section has the triangles and the picture of today.)

**Body plan**: jointed, on the `biped` kit with the `four` gait (as the Exham troglodyte and the Deep One: hunched on two legs, down on
all four to run and pounce). Tripo's biped rig (the author's rule for bipeds) fitted to our kit, with a jaw of its own for the snapping fangs and heavy
forelimb bones carrying the long clawed arms.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `jaw`, `mouth` | part, anchor | the lower jaw, inside the fangs | `martense_fang`, `martense_tear_3` (the snapping bite) |
| `handL`, `handR` | parts | the heavy clawed forepaws | `martense_claw`, `martense_tear`, `martense_tear_2`, `martense_drop`, `martense_clod` |
| `clawL`, `clawR`, `palmL`, `palmR` | anchors | the long digging talons; the palms | `martense_claw`, `martense_tear`, `martense_tear_2` strike with the claws; `martense_clod` looses from `palmR` |
| `feet` | parts | the clawed hind feet | `martense_drop`'s spring and landing, the four-legged scurry |
| `eyeL`, `eyeR` | anchors | its two eyes (as built: the right blue, the left brown, as Tripo painted them; the tale gives no sides) | `martense_stare` (the silent vacuous glare; eldritch glow if ever added) |
| `chest` | anchor | the hunched breast | flinches, `martense_drop`'s low landing |

## Its blows (as in `src/data`, and as proposed under §10)

**As it stands in `src/data/entities/lesser.ts`**: it strikes three shared library blows (`src/data/attacks.ts`):

- `bite` (melee, windup 18, active 5, recovery 20, power 0.9, reach 1.1, radius 0.45, lunge 0.6)
- `sweep` (melee, windup 22, active 6, recovery 22, power 1.0, reach 1.3, radius 0.5, arc [80, -60])
- `combo` → `combo_2` → `combo_3` (melee chain of three, windups 20 / 14 / 34, powers 0.8 + 0.8 + 1.5 = 3.1)

Total shared power: **5.0**.

**Proposed own moveset (¶ replaces the three shared blows; `src/data/foeMovesLesser.ts`)**: six opening blows (eight attacks with chain
links: a quick blow, a heavy one, a chain of three, a gap-closer on all fours, and two from afar—one thrown, one a silent stare, never a
roar). Powers are proposals to be verified by `tests/foeAfar.test.ts` and held by `WEIGHS` in `tests/foeMovesetBudgets.ts` at build;
frames and hit spheres are set on the clips so every strike lies within 15 cm of the limb that delivers it.

| attack | built on | its job | what does it | power | the tale |
|---|---|---|---|---|---|
| `martense_fang` | `bite` | quick close blow | drops its chinless snout forward and snaps its sharp yellow fangs at the throat and face | about 0.65 | "sharp yellow fangs"; "chewed and gouged head" |
| `martense_claw` | `sweep` | heavy close blow | rears a little on its hind legs and rakes one heavy clawed forelimb wide across the chest | about 1.0 | "only a claw. But what a claw!"; "rested a heavy arm or fore leg on my chest" |
| `martense_tear`, then `martense_tear_2`, then `martense_tear_3` | `combo`, `combo_2`, `combo_3` | chain of three at close quarters | left talons slash, right talons cross back, then it lunges in teeth-first to worry and chew | about 0.6, 0.6, 1.1 | "the ravages of daemon teeth and talons"; "horribly mangled, chewed, and clawed"; "gnawed dismemberment" |
| `martense_drop` | `lunge` | closes the gap | drops flat onto all four and springs in a low rat-like pounce, talons first | about 1.0 | "rat-like scurrying"; "dropped from an overhanging tree" |
| `martense_clod` | `projectile` (a lob, no pool) | from afar, on the body | claws a lump of caked burrow-loam and stone from the ground and heaves it overhand | about 0.45 | invented, fitting: burrowers of "the narrow burrow" and "Molehills" (as the ghoul's bone and corpse's stone) |
| `martense_stare` | `gaze` | from afar, on the mind (silent) | freezes crouched, head thrust forward in dead silence, locking the dissimilar blue and brown eyes on the investigator | sanity about 0.4 | "those eyes still stared with vacuous viciousness"; "One eye was blue, the other brown"; "They were so hideously silent" |

- **How it chooses** (`pack_hunter`): the fang, the claw and the tear close; the drop to close the gap; the clod and the stare from
  afar, each in its turn, never twice running. Every shared base in `WAS` (`bite`, `sweep`, `combo`) keeps its job directly.
- **Its budget**: total physical power about **5.4** where its old shared blows had **5.0**; no blow exceeds the library base it is
  built on; the stare's sanity toll stays below `sanityDamage` (2) and `LIBRARY.gaze.sanity` (0.5).
- **Its tells**: the fang's snout pulled back, yellow teeth bared; the claw's heavy arm drawn high and wide; the tear's low alternate
  shoulders; the drop's flat four-legged crouch; the clod's right paw raking earth (a dry scrape of loam as its sound tell); the stare's
  sudden stillness preceded by a stifled, wet panting sound tell before complete silence.
- When built, it leaves `SHARED_STILL`.

**Severed** (`SEVER`): a killing cut may take the head (and the jaw with it), a forearm with its clawed hand, or a shin with its
foot (a standard enemy needs a part a killing cut can take).

## Invented, fitting (the author's rule of 2026-12-07)

The tale gives its body, fur, eyes, fangs, claws, silence and manner of killing in full, and nothing it throws from a distance; so:

1. **`martense_clod`**, a clod of caked burrow-loam and stone clawed up and lobbed from afar (using a new `loam` shot form), so the
   pack-hunter satisfies §10's two-from-afar rule without giving a silent tunneller a howl or a spell.
2. **The staging of every blow**: the fang's snap, the heavy foreleg's wide claw, the three-beat tear-and-chew chain, the four-legged
   pounce, the crouched silent stare.
3. **The patches of scabby bare skin** showing through the matted whitish fur, and the dirt caked on the heavy digging talons.
4. **Its motion**: the hunched idle, the four-legged scurrying run, the silent flinches, the stagger and the crumpled fall.

## Tripo

**Recommended: yes.** Generated from the tale's words with Tripo AI, text to model, family `hd`, `v3.5-20261108`, textured, biped rig
fitted by hand to our kit with a jaw bone added, our own decimation to 5,000 / 2,500 / 1,150 triangles; the dissimilar eye colours (one
blue, one brown) verified and repainted by hand on the 256 px page if Tripo matches them. The prompt (to be sent exactly; key
`s11-martense_degenerate-a-<date>`):

> A dwarfed, deformed subterranean ape-like creature from H. P. Lovecraft's "The Lurking Fear", full body, standing hunched in a
> symmetric A-pose, both long heavy arms held away from the body, bowed legs apart. A nauseous degenerate mammal smaller than a man:
> filthy, dirty off-white matted fur thin and patchy over pale scabby leprous skin, smeared with dark burrow earth. A deformed
> semi-human gorilla-like face twisted in a vacuous vicious snarl, mouth slightly open showing sharp yellow fangs; heterochromia eyes
> with one pale blue eye and one dark brown eye staring wide. Long disproportionately heavy gorilla-like forelimbs ending in thick,
> oversized, earth-caked digging claws and talons; clawed feet. Grim realistic dark horror creature, terrifying, not cartoon, not cute.

Negative prompt: `black fur, dark fur, amber eyes, orange eyes, yeti, cute monkey, chimpanzee pet, cartoon, cute, toy, clothing, rags,
armor, weapons, tail, horns, wings, tentacles, muscular superhero, glossy, smiling friendly, base, pedestal`

## How it was made (Phase 11, 2026-12-10)

**Tripo** (text to model, family `hd`, `v3.5-20261108`, textured, the prompt and negative prompt above exactly): one generation of
the two allowed, key `s11-martense_degenerate-a-2026-12-10` (task `01a2618d-9ef4-772a-b08c-9131b47e333a`), **chosen**: a dwarfed,
hunched, whitish ape-thing with matted fur, long heavy forelimbs on knotted hands, a snarling chinless face and yellow fangs, one eye
blue and one brown. Rigged by Tripo's biped rig (the author's rule for bipeds; task `01a26190-50c6-7da6-ae13-206a6947c2a3`), exported
as glb and read by `tripo_body.py`. The body stood already hunched about 40 degrees, so every pose's pitch is smaller than the Deep
One's it was copied from.

**Changes by hand** (`tools/creatures/creatures/martense_degenerate*.py`):

1. **The skeleton**: Tripo's biped rig fitted to our `biped` kit (29 bones), with a **jaw** of our own: the weight of the lower
   snout and fangs moved from the head and neck to it (`_shares`), so the fangs can snap.
2. **The page**: Tripo's own colours, the fur kept a filthy off-white (never taken toward the sprite's charcoal), burrow-earth drawn
   into the folds and low on the limbs, Tripo's baked highlights drawn in so it does not read clean white by the moon, and the two
   eyes laid again small at their anchors so the collapse never loses them (`martense_degenerate_paint.py`): **the right eye blue, the
   left brown**, as Tripo painted them (the tale gives no sides). (Overtaken by the last section: no earth is drawn in, no highlight
   held down, and the eyes are Tripo's own.)
3. **The mesh**: Tripo's HD body welded and collapsed by our own decimation (`mesh_ops.py`) to a standard enemy's budget, the face,
   fangs, eyes and talons spared; the two lighter levels collapse across seams (`ACROSS_SEAMS`), which they could not otherwise reach.
4. **The unwrap**: Blender's smart projection at 66 degrees (the creature's `WAYS`, a hook added to `build.py`) and more texels to the
   head, jaw and hands (`DENSITY`): the charts' unwrap left the texel density 0.07 to 3.54 of the median.
5. **The forearms' hit capsules** end 12 cm short of the wrist, so a blade at the wrist takes the clawed hand, not the arm
   (`clay()`; `tests/modelGore.test.ts`).

**Numbers** (triangles, page and bytes: overtaken by the last section): 5,000 / 2,500 / 1,150 triangles over three levels; 29 bones; a 256 px page, 56 texels to the metre, every triangle 0.79
to 1.90 of the median; 703,068 bytes; 18 clips; 1.44 m tall in its 1.45 m capsule. Its hurt shape is baked from the model
(`hurt_bake.mjs martense_degenerate`: 27 capsules, 13 clips).

## Clips

`idle` (240 frames: hunched, panting, a stifled grunt jerked out of it at 124, the talons flexing: "a hellish panting and stifled
grunting"), `walk` (56: a bow-legged waddle, the long arms swinging low), `run` (30: the "rat-like scurrying", low, quick, the arms
reaching ahead), `turn` (48), four hurts (24 to 26), `stagger` (34: rocked back), `death` (80: jerked, it sits down hard, the hands
down before it, and goes over onto its side, held), and its eight blows. `guardBreak` and `parried` play `stagger` (`BORROWS`).

## Its blows (as built)

| move | frames | what it does | the game's volume | what strikes (`STRIKES`) | the worst frame (check.py) |
|---|---|---|---|---|---|
| `martense_fang` | 43 | the snout drawn back, the fangs bared (the tell), then the head and trunk thrown forward and the jaws snapped shut | reach 1.05 m, radius 0.4 m, at 0.9 m, 18 to 23 | `mouth`, `muzzle` | 10 cm inside |
| `martense_claw` | 54 | reared on the bowed legs, the right forelimb drawn high and wide behind it (the tell), then raked down and across | reach 1.2 m, radius 0.5 m, at 0.6 m, arc 70..-50, 24 to 30 | `clawR`, `palmR` | 22 cm inside |
| `martense_tear` | 32 | the left forelimb drawn back low and wide, then raked across before it | reach 1.1 m, radius 0.45 m, at 0.55 m, arc -60..40, 20 to 26 | `clawL`, `palmL` | 15 cm inside |
| `martense_tear_2` | 28 | the right forelimb's tear back across, the trunk turned with it | reach 1.1 m, radius 0.45 m, at 0.55 m, arc 60..-40, 14 to 20 | `clawR`, `palmR` | 15 cm inside |
| `martense_tear_3` | 77 | low, the jaws held wide a breath late, then in with the teeth, the head shaken side to side as it worries what it bit, then chewing | reach 1.05 m, radius 0.5 m, at 0.45 m, 36 to 41 | `mouth`, `muzzle` | 25 cm inside |
| `martense_drop` | 72 | down flat on all four, then sprung in low, talons first | reach 1 m, radius 0.5 m, at 0.3 m, 28 to 38, carried 3.6 m | claws, palms | 35 cm inside |
| `martense_clod` | 91 | the right paw rakes the earth three times, then the clod is heaved high overhand | a lobbed clod of loam (`loam`), loosed from `palmR` on 50 | `palmR` | at the hand |
| `martense_stare` | 94 | panting, then dead still, the head thrust out, the two eyes on you | a gaze from `eyeL`, 40 to 64 | (`eyeL`) | none |

**Blow changes** (each from the paper's proposal or the library base it is built on; the author may overturn any):

1. **(blow change)** `martense_fang`: at **0.9 m** (the library bite's 0.5), its arc straight ahead ([0, 0], the bite's [10, -10]),
   reach 1.05 and radius 0.4 (the bite's 1.1 and 0.45), power 0.65: the snap goes where its mouth is, at the face, and its shape is
   no other's (at 0.5 or 0.62 m it was the ghoul's snap, then the corpse's second batter, `tests/bossMovesets.test.ts`).
2. **(blow change)** `martense_claw`: windup and recovery 24 (the sweep's 22), reach 1.2 (1.3), arc 70..-50 (80..-60), lunge 0.4.
3. **(blow change)** `martense_tear` and `martense_tear_2`: arcs -60..40 and 60..-40, each forelimb raking forehand across from its
   own side (the combo's 80..-60 and -70..80); reach 1.1, radius 0.45, powers 0.6 and 0.6 as proposed.
4. **(blow change)** `martense_tear_3`: windup **36** (the combo's last 34), reach 1.05, radius 0.5 (1.5 and 0.8), power 1.1: a bite,
   not a leap; at 30 it was the cultist's rite's last blow in shape.
5. **(blow change)** `martense_drop`: at **0.3 m** (the lunge's 0.55), carried 3.6 m (4.2), range 2.2 to 5.5 (2.5 to 5.5), power 1
   (1.3): it springs in low; at 0.4 to 0.45 m it was the Deep One's hop or the ghoul's bound in shape.
6. **(blow change)** `martense_clod`: windup 50, recovery 40, range **2.2 to 12** (the proposal's to 10: two blows at every distance
   to 10 m, `tests/foeMovesets.test.ts`), bolt speed **7.5** (the projectile's 13; at 8.5 it was the hybrid's lantern in shape),
   radius 0.3, lobbed, power 0.45.
7. **(blow change)** `martense_stare`: windup 40, active 24 (the gaze's 30 and 20), range 2.2 to 12 (0 to 20), sanity 0.4 (0.5).

Its total physical power is 5.4 (`WEIGHS`, its shared blows had 5.0).

**Where it is struck**: its baked parts (27 capsules) lie on its drawn body on every frame of every clip; the forearms end 12 cm
short of the wrists, so the hands are their own parts. **Severed** (`SEVER`): a killing cut may take the head (the jaw with it), an
arm, a forearm, a hand, a thigh or a shin.

**Its sounds** (`creatureSounds.ts`, synthesized, no recorded voice): no call at all ("They were so hideously silent"), a stifled
grunt as it sees you, the squeal its hurt ("hardly a squeal"); the clod is heard dug, the stare begins in a wet panting.

## Invented in the build (to the list above)

5. **The staging of its idle**: the panting and the grunt jerked out of it, the talons flexing.
6. **Its death**: sitting down hard, then over onto its side.
7. **The clod's rake**: three strokes of the right paw in the earth before the heave.
8. **The fang's height** (0.9 m) and the drop's (0.3 m), set where the mouth and the springing talons are.

## Proof

Photographed in the game (`tools/creature_shots.mjs`, 2026-12-10, from a scratch copy that does not press `h`), the model on the
left, its old sprite on the right:

![four sides and two quarters by moon](martense_degenerate_turn_moon.png)
![the same by the investigator's lantern](martense_degenerate_turn_lantern.png)
![each blow on a frame it strikes, with --volumes: its baked parts (green) and the game's hit sphere (red): fang, claw, tear, tear_2, tear_3, drop, clod, stare](martense_degenerate_strike.png)
![motion strips from its left: walk (0 to 49); the drop (0, 14, 24, 30, 34, 40, 50, 60); the claw (0, 16, 22, 26, 29, 32, 44, 56); its death (0, 8, 18, 28, 36, 46, 60, 80)](martense_degenerate_motion.png)

**Look pass**: by moon and lantern it reads as a small, filthy whitish thing hunched on bowed legs, the long arms hanging to its
knees, the face a snarl; beside its sprite (the charcoal ape) it is smaller and pale, as the tale has it. The walk waddles, the claw
rears and rakes across, the drop goes flat and springs, it dies sitting and then on its side.

## What I could not judge

- **Its eyes at a distance**: the blue and the brown are laid at two texels and more; by moon at five metres they read as two pale
  points, not as two colours.
- **The rake's talons**: the claw and the tears are struck with the palms placed (the wrist held as drawn), so the talons lead by the
  hand's own set, not turned toward the stroke; turned with it, the forearm snapped past the game's 60 degrees a frame.
- **The `q34b` view by moon** needed a second run: the first lost the page after five views.
- **Motion in play**: frame strips and stills only, no played fight and no video.

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`martense_degenerate`, 2048 px a side), on one sheet of 2560 × 2048:
575 texels to the metre where the baked page had 61. The triangles that no cut could put right, 30 % of its surface, wear a picture sampled anew from the
original's own colours (`martense_degenerate_laid.jpg`). Cut along the picture's islands, its three levels have 26,630 / 8,816 / 3,926 triangles (they had
5,000 / 2,500 / 1,150); shape, bones, clips and hurt shapes are as they were. The file is 1,975 kB (was 574). What no generator made of it, 1 % of its
surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no
further than this (`tools/creatures/mends/martense_degenerate.py`): “One eye was blue, the other brown. They were the dissimilar Martense eyes of the old
legends” (The Lurking Fear): the brown one came amber. Its iris goes brown, and as dark as that is; its pupil and the light in it stay, and the blue eye is as
it came.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The painter lays the eyes and the nose and nothing else, and what it lays there is the generator's own picture as it is seen from straight before it (`_seen`
in `martense_degenerate_paint.py`; `FACE` has the three places). Lids and balls, the nose and its holes lie over one another there, and the few large
triangles of so small a creature took the one where the other shows. So the eyes are Tripo AI's: the right one pale blue, the left one brown
(it came amber, and was made darker and redder on 2027-01-02: `tools/creatures/mends/martense_degenerate.py`). None of it is lit of itself. What they throw back of the lantern, the one blue and the other brown, is the game's. The earth in the folds and on
the shins, and the highlights held down, went with the old page: the fur is the whitish one it came with, spotted dark, and the fangs are yellow.
