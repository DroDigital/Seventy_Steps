# The Winged Hybrid

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md, "Phase 10 on paper: Providence"): its sheet, not built. A standard enemy of
Providence (`src/data/entities/lesser.ts`, `flyer_swoop`), two to a pack in the realm's table, and at Curwen's Catacombs, the Starry
Wisdom Church, the Shunned House, the vaults under Red Hook, the Old Captain's House, the Starry Wisdom Chapel, Curwen's Pawtuxet Farm,
the Yule Festival Crypt and the Mill on Kingsport Head; in Vermont it is the Festival's walkers (`wanderers.ts`, `festival_walkers`).
It strikes today with the library's `grab` and `dive` (it is in `SHARED_STILL`, `tests/foeMovesets.test.ts`). Nothing here changes a
number in the game; the moveset below is the one it will be built with (`src/data/foeMovesLesser.ts`, under §10).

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
| `festival_shriek` | `roar` | on the mind, from afar | it spreads its wings and shrieks, a sound no sound brain will remember | sanity about 0.4 | "that no sound eye could ever wholly grasp, or sound brain ever wholly remember" |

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
