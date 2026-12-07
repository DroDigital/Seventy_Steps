# The Thing in Curwen's Pits

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §21): its sheet, not built. A horror of Providence
(`src/data/entities/named.ts`, `stationary_horror`, `canonLooks: false`, no standing of its own), met in the pit room of Curwen's
Catacombs (`src/data/dungeonsWaking.ts`, room `pits`) on the way to Joseph Curwen. Its blows' data `src/data/bossMovesMiddle.ts`; their
review and the decisions are §21 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. Its well:
"the brick-faced top of a cylindrical well perhaps a yard and a half in diameter and devoid of any ladder"; "He knew that what he had
seen could never climb up the slippery walls". What Willett sees: "something dark was leaping clumsily and frantically up and down at
the bottom of the narrow shaft"; "that sound of blind, futile scrambling and slippery thumping". What they are: "It was like some of
the carvings on the hellish altar, but it was alive. Nature had never made it in this form, for it was too palpably unfinished. The
deficiencies were of the most surprising sort, and the abnormalities of proportion could not be described."; "entities which Ward
called up from imperfect salts". How they live: "Whatever the things were, they could not lie down in their cramped spaces; but must
have crouched and whined and waited and feebly leaped". Their teeth: "the sound of crunching teeth".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its body | "too palpably unfinished"; "the abnormalities of proportion could not be described" | "a pinkish-tan lumpy mound" | a lumpy trunk, crouched, too big for its well, unfinished: one shoulder high, the other missing |
| its colour | "something dark" | pinkish-tan | old flesh gone dark grey, dusted bluish-grey with the salts it was raised from; the frames' pink only in the wet folds |
| its mouth | "the sound of crunching teeth" | "a gaping hole on top" | the frames' hole on top as its mouth, ringed with teeth |
| its limbs | "deficiencies were of the most surprising sort" | "tentacles at its base" | three limbs never finished, of unequal length: one too long and boneless at the end, one with a half-made hand, one a stump |
| its eyes | nothing | three eyes | the frames' three, set wrong: two together low on one side, one high on the other |
| how it goes | "leaping clumsily and frantically up and down"; "crouched and whined and waited and feebly leaped" | | it leaps in place in its well; it never climbs out |
| its field note | (the game's words) "One of them is not a failure, which is why it is chained." | | reported, not changed: no chain in the tale |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): blob at a sprite scale of 2.4: 1.68 m tall, 0.86 m in radius. It shows from its
well's mouth to its chest, about 1.5 m; leaping, about 2.3 m.

**Body plan**: jointed limbs on a `soft` trunk. The trunk is the generated mesh, its skin weighted to a short spine of our own; the
three limbs on chains of their own (the long one boneless at its end, its last joints a soft chain).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `trunk` | part | the lumpy body | `pit_reach` (it leaps), the idle (leaping in place) |
| `mouth`, `teeth` | anchor, part | the hole on top, its ring | `pit_reach` (the teeth after the limb); the whine and the yelps |
| `limbLong`, `limbHand`, `limbStump` | parts (chains) | the three limbs | `pit_reach` (the long limb seizes), `pit_thrash` (all three flail) |
| `tipLong`, `palmHand` | anchors | the long limb's end, the half-made hand | the reach's origin |
| `eyeA`, `eyeB`, `eyeC` | anchors | the eyes set wrong | the eldritch glow |

## Its blows (as decided, §21)

- `pit_reach` (kept): it leaps up in its well and the long limb seizes; the teeth after.
- `pit_thrash` (kept): its unfinished limbs flailed round the well's mouth.
- No cry blow: its whining is its idle, its yelps its arrival.

## Invented, fitting (the author's rule of 2026-12-07)

The tale says it cannot be described; so almost all of it:

1. **Its whole body**: the trunk, the limbs' number and lengths, the mouth on top, the eyes set wrong (on the frames, where they do not
   part from the tale).
2. **Its colour** (dark, dusted with the salts) and its ring of teeth.
3. **Its motion**: leaping in place as its idle, the feeble crouch, every timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured; no Tripo rig (no kit fits it): our own skeleton fitted by
hand; our own decimation. The prompt (to be sent exactly; key `s10-curwen-pit-thing-a-<date>`):

> A thing raised from imperfect salts in a well beneath a farmhouse, from H. P. Lovecraft's "The Case of Charles Dexter Ward": an
> unfinished creature that nature never made, too palpably unfinished, its proportions wrong. A crouched, lumpy, misshapen trunk with
> one shoulder high and the other missing; on top of it a gaping round mouth ringed with teeth; three limbs never finished, of unequal
> length: one long and boneless at its end, one ending in a half-made hand, one only a stump. Three small eyes set in the wrong places.
> Dark grey old flesh, dusted bluish-grey like ash, wet pink in the folds. Starved and pitiful and horrible. Grim realistic horror
> creature, not cartoon.

Negative prompt: `cartoon, cute, symmetric, octopus, squid, tentacle monster, worm, slime, chain, collar, armor, human face, head,
horns, wings, tail, base, pedestal`
