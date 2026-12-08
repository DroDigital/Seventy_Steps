# Lilith

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §19): her sheet, not built. A horror of Providence, the sixteenth met
(`src/data/entities/named.ts`, `caster`, standing 27), fought in the shrine at the end of the vaults under Red Hook (`src/data/lairs.ts`),
by the canal and the golden pedestal; she calls the cultist (already modelled). Her blows' data `src/data/bossMovesMiddle.ts`; their
review and the decisions are §19 and "Decided (2026-12-07, Phase 10)". Nothing of the tale's racial caricature is carried into her
body, her worshippers' or any word here.

## The tale's words

"The Horror at Red Hook" (Weird Tales, 1927), read on hplovecraft.com and checked by a script against that text. The tale never calls
her a woman: she is "a thing". Her coming: "the insane titter of a naked phosphorescent thing which swam into sight, scrambled ashore,
and climbed up to squat leeringly on a carved golden pedestal in the background". Her body: "the leprous limbs of phosphorescent
Lilith"; she "anointed its feet with red". Her voice: "the thing tittered and pawed at the bedding". Her stride: "the abominable naked
phosphorescent thing that had squatted on the carved golden throne, and that now strode insolently bearing in its arms the glassy-eyed
corpse of the corpulent old man". Her harm: "It was murder—strangulation—but one need not say that the claw-mark on Mrs. Suydam's
throat could not have come from her husband's or any other human hand". Her trace: "clouded for a second with a certain
phosphorescence".

Her rite: "Lilith, Great Lilith, behold the Bridegroom!"; the hymn, "Gorgo, Mormo, thousand-faced moon, look favourably on our
sacrifices!"; "forming at once into a ceremonial procession"; her place, "Somewhere dark sticky water was lapping at onyx piers".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| her body | "a naked phosphorescent thing"; "the leprous limbs" | "a very thin, pale, bald, nude-looking humanoid" | a gaunt, naked thing in a woman's long shape, drawn without sex: no breast, nothing between the legs, smooth where a body would show it |
| her skin | "leprous"; "phosphorescent" | pale, a magenta glow | dead-pale, scabbed and flaking in patches; a cold green-white glow from within, strongest at the joints and the scabs |
| her head | (nothing more) "squat leeringly" | bald, red eyes, horns | bald, the face lean and leering, the mouth wide; the eyes dark and wet; **no horns, no red eyes** (the frames' alone) |
| her hands | "the claw-mark ... could not have come from her husband's or any other human hand" | | long hands ending in hooked claws |
| her feet | "anointed its feet with red" | | the feet stained red to the ankle |
| how she goes | "swam into sight, scrambled ashore, and climbed up to squat"; "strode insolently"; "raced" | stands | she squats, scrambles, strides; she swims in the black water |
| her voice | "the insane titter"; "tittered" | | the titter, in every wind-up and in her arrival |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.29 m in radius. She stands about
1.85 m; squatting, about 1.1 m.

**Body plan**: jointed, on the biped kit; long fingers with claws of their own; a squat among her poses.

**Her model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `handL`, `handR`, `clawL`, `clawR` | parts, anchors | the long hands; the claws' tips | `lilith_embrace` (both), `lilith_talons`, `_talons_2` (left, right), `lilith_tear`, `lilith_curse` (the right palm) |
| `palmL`, `palmR` | anchors | | `lilith_curse` (a clot of her glow), `lilith_hymn` (both raised) |
| `feet` | part | the red feet | `lilith_tear` (the leap), the stride of `lilith_rite` |
| `mouth` | anchor | | the titter; her recorded lines |
| `glow` | anchors (joints, scabs) | | the phosphorescence, brightening on each wind-up; going out from the feet in her fall |

## Her blows (as decided, §19)

- `lilith_embrace` (kept): both arms close; the claw at the throat.
- `lilith_curse` (kept, invented): a clot of her own phosphorescence flung from the palm.
- `lilith_talons` to `lilith_tear` (kept): the claws, left and right, then the leap at the throat.
- `summon` (kept): the titter, and her dark men come (the cultist).
- `lilith_hymn` (re-staged ¶): her arms raised, and the hymn sung to her goes out in a fan; the line names its words.
- `lilith_step`, then the embrace (kept): down into the black water and up behind you.
- `lilith_rite` (kept): she strides, and the procession goes out from her in rows.
- `lilith_waters`, `_burst` (kept): crouched at the water's edge, her hands in it; she rises out of it.

## Invented, fitting (the author's rule of 2026-12-07)

1. **Her body drawn without sex**, a woman's long shape (the tale's "naked" and "thing", the game's bride).
2. **The glow's colour** (cold green-white), the dark wet eyes, the scabbed patches.
3. **Her curse** as a clot of her glow; her hands raised for the hymn.
4. **Her motion**: the squat, the scramble, the insolent stride; every pose and timing.

## Tripo

**Recommended: yes, with care.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation. A naked body
asked of Tripo may come back sexed: the result is to be checked before rigging, and the chest and the groin smoothed by hand if it is
(the paint then the scabs'). The prompt (to be sent exactly; key `s10-lilith-a-<date>`):

> Lilith from H. P. Lovecraft's "The Horror at Red Hook", a naked phosphorescent thing, not a woman: a gaunt, emaciated, sexless
> humanoid creature with a smooth featureless body like a mannequin, no breasts and no genitals, full body, standing in a symmetric
> A-pose, arms held away from the body, legs apart. Long thin limbs, long fingers ending in hooked claws; bald; a lean leering face
> with a wide mouth and dark wet eyes. Leprous dead-pale skin, scabbed and flaking in patches, glowing faintly greenish-white from
> within. Her feet stained red to the ankle. Grim realistic horror creature, not glamour, not sexualised, not cartoon.

Negative prompt: `breasts, nipples, genitals, sexualised, glamour, beautiful, makeup, lingerie, hair, horns, red eyes, wings, tail,
clothing, jewellery, crown, demon, succubus, cartoon, anime, base, pedestal`
