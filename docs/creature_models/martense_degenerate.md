# The Martense Degenerate

Phase 11 on paper (2026-12-08; docs/CREATURE_REVIEWS.md §23): its sheet, not built. A standard enemy of Dunwich
(`src/data/entities/lesser.ts`, `pack_hunter`), met in packs in the realm's table (`regions.ts`: weight 3), at the Altar on Sentinel
Hill, the Old Bishop Farm, Old Whateley's Plot, the Round Mountain Stones (`poisWaking.ts`), the Tunnel of the Bridge, the Whateley
Cattle Barn, the Mill at the Falls (`monumentsWaking.ts`), the Whateley Farmhouse (`lairs.ts`), Sentinel Hill (`dungeonsWaking.ts`),
and in the hills' wandering pack (`wanderers.ts`, `hill_rite`, 3–4); it also appears in Vermont. Nothing here changes a number in the
game; the moveset below is the one it will be built with (`src/data/foeMovesLesser.ts`, under §10).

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
| its eyes | "One eye was blue, the other brown. They were the dissimilar Martense eyes"; "stared with vacuous viciousness" | "dim amber eyes" | **one pale blue eye and one dark brown eye**, wide and staring, with a faint wet glint; **not** amber |
| its teeth and claws | "sharp yellow fangs"; "only a claw. But what a claw!"; "daemon teeth and talons" | | heavy crooked jaws full of sharp yellow fangs; oversized, thick, earth-caked digging talons on long heavy hands and feet |
| how it goes | "a heavy arm or fore leg"; "rat-like scurrying"; "dropped from an overhanging tree" | crouched (`hunched`) | hunched low on two bowed legs at rest, dropping onto all four to scurry, charge, and spring |
| its sound | "They were so hideously silent; there was hardly a squeal"; "But it was so silent."; "hellish panting and stifled grunting" | | **no roar and no howl**: only stifled panting, dry grunting and claws in earth; `hill_rite`'s `sound: 'howl'` (`wanderers.ts`) is reported |
| its field note | (the game's words) "The Martense line went under the mountain when the house fell and took on the habits of the place. They hunt on all fours in the dark, and thunder wakes them." | | fits the tale well (thunderstorms on Tempest Mountain draw them out of their burrows) |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): `hunched` (`[0.85, 0.22]`) at a sprite scale of 1.7: **1.445 m tall, 0.374 m in
radius**. The model stands about 1.38 m crouched to the hunched shoulders and crown—smaller than a man ("dwarfed, deformed"), fitting
cleanly inside the capsule so baked hurt parts lie exactly where the body is drawn.

**Budget**: standard enemy — 5,000 / 2,500 / 1,150 triangles, one 256 px page, at most 64 bones.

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
| `eyeL`, `eyeR` | anchors | left eye blue, right eye brown | `martense_stare` (the silent vacuous glare; eldritch glow if ever added) |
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
