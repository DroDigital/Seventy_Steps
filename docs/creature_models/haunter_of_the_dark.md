# The Haunter of the Dark

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §15): its sheet, not built. A horror of Providence, the eleventh met
(`src/data/entities/named.ts`, `boss`, standing 21), fought in the steeple of the Starry Wisdom Church (`src/data/dungeonsWaking.ts`)
among the arena's four lamps, wounded only in their light (`light_dependency`). Nyarlathotep's avatar (`signatures/nyarlathotep.ts`).
Its blows' data `src/data/bossMovesFirst.ts`; their review and the decisions are §15 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Haunter of the Dark" (Weird Tales, 1936), read on hplovecraft.com and checked by a script against that text. It is never seen
whole. From the hill, the night the lights failed: "a great spreading blur of denser blackness against the inky sky—something like a
formless cloud of smoke that shot with meteor-like speed toward the east". Blake's last words: "I see it—coming here—hell-wind—titan
blur—black wings—Yog-Sothoth save me—the three-lobed burning eye".

How it goes: "flopping and bumping around in a viscous, altogether dreadful way"; "It had bumped and slithered up into its tenebrous
steeple just in time"; "stirrings and bumpings and scrapings in the dark windowless steeple". In the air: "the air trembled with a
vibration as of flapping wings". What it leaves: "bits of yellow stain and patches of what looked like charring"; "an overpowering
foetor". What its nearness does: "a hot, searing blast beat down against him"; Blake's "hair was badly scorched".

The light: "Flees a little light, and banished by strong light."; "It could go wherever the darkness reached, but light would always
send it fleeing."; "the street-lights form a bulwark which cannot be crossed". The mind: "He seemed to feel a constant tugging at his
will"; "I am it and it is I"; "It knows where I am". What it is: "Is it not an avatar of Nyarlathotep".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "titan blur"; "a great spreading blur of denser blackness"; "something like a formless cloud of smoke" | a black flier | a viscous mass of denser blackness, its edges smoke, its outline never sure; it rests low and heaped, and rises into a looming shape |
| its wings | "black wings"; "a vibration as of flapping wings" | "bat-winged", two | two great black wings out of the mass, membranes on long finger-bones (the frames' shape), their edges fraying to smoke |
| its eye | "the three-lobed burning eye" | "a glowing magenta heart-shaped eye"; three eyes | one eye of three lobes like a clover leaf, burning in the game's magenta; shut until it is needed |
| how it goes | "flopping and bumping around in a viscous, altogether dreadful way"; "bumped and slithered" | hovers | on the floor it flops and bumps; in the air it is borne up on the wings, low under the steeple's roof |
| what it leaves | "bits of yellow stain and patches of what looked like charring" | | yellow stain and charring on the floor where it has rested |
| the light | "Flees a little light, and banished by strong light." | | its edges smoke away faster in a lamp's reach; kept as the hook |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): winged at a sprite scale of 4: 2.8 m tall, 1 m in radius, hovering 2 m. The
mass is about 3 m when it looms; the wings open about 8 m, past the capsule, as the Hound's do (`model.over`): the steeple's room is
the frame of the fight, and the wings are its walls.

**Body plan**: `soft` with a `form`'s edge, and two wings on bones. The mass is a soft body of our own in code, as the Unnamable's and
the Colour's (no generated mesh): its shape driven by a few blobs whose surface frays to smoke at the rim. The wings are jointed
finger chains, skinned on our own shader. The eye is a lit part on the mass, its three lobes opening one after another.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `mass` | soft body | the blur, its blobs | `haunter_talon` (it comes down), `haunter_eclipse` (it spreads), the stoop's body |
| `wingL`, `wingR` | parts (finger chains) | the two wings | `haunter_stoop` (folded back), `haunter_snuff` (the gust), `haunter_wingbeat` (both) |
| `eye` | part, three lobes | the front of the mass, high | every wind-up opens it (the tell); the arrival; the fall's last light |
| `mouth` | anchor | under the eye, a fold in the mass | where `haunter_foetor` wells out |
| `core`, `rim` | anchors | the mass's heart, its smoking edge | the hits' flinch; the light's burn (the rim smokes away) |

## Its blows (as decided, §15)

- `haunter_stoop` (kept): the blur shoots down the room, the wings folded back.
- `haunter_talon` (re-staged ¶): the blackness comes down over the investigator, the wings closing about them, hot; no talons.
- `haunter_snuff`, `haunter_plunge` (kept): a wing's gust puts out the nearest lamp; then the blur drops out of the new dark.
- `haunter_foetor` (replaces ¶ `haunter_storm`, at its weight, first phase, `toxic_cloud`): the foetor wells out from it and sinks
  over the floor.
- `haunter_wingbeat` (kept): one great beat of both wings.
- `haunter_eclipse` (kept): the mass spreads along the floor to the walls.
- `light_dependency` and the lamps (kept).

## Invented, fitting (the author's rule of 2026-12-07)

The tale shows a blur, black wings and an eye; so:

1. **The wings' shape** (the frames' membranes on long fingers) and their span.
2. **The eye's three lobes** as a clover leaf, and its magenta (the tale: "burning").
3. **The mass's look**: the smoking rim, the slow change of outline, the yellow stain and charring it leaves.
4. **The coming down over you** with the wings closing (the tale's cause: "a hot, searing blast").
5. **Its motion**: the heaped rest, the looming rise, the flop and bump on the floor, the watching stillness before it moves; the
   flinches, the fall.

## Tripo

**Recommended: no.** A body of denser blackness with no sure outline is not a mesh Tripo makes well, and the Phase 8 and 9 rule holds:
a bodiless or `form` creature takes no Tripo. The mass is built in code (`soft`), the wings on our own bones, as the Unnamable and the
Colour were. Only if the author overturns this, the prompt for the wings alone, to be fitted to the code's mass (key
`s10-haunter-of-the-dark-a-<date>`):

> A pair of enormous black bat-like wings from H. P. Lovecraft's "The Haunter of the Dark", spread wide and symmetric, seen whole, on
> no body: leathery black membranes stretched between long thin finger-bones, the trailing edges ragged and fraying as if into smoke,
> a small hooked claw at each wrist, the leather dull and slightly charred. Grim realistic dark horror, not cartoon.

Negative prompt: `body, head, bird, feathers, angel, dragon, bat body, face, eyes, colourful, glossy, cartoon, cute, base, pedestal`
