# Ephraim Waite

Phase 9 on paper (2026-12-07): his sheet, not built. A horror of Innsmouth, the fifth met (`src/data/entities/named.ts`,
`mind_thief`, the first band), fought in the study of the Waite House (`src/data/lairs.ts`). His blows and their review are
docs/CREATURE_REVIEWS.md §13; his blows' data `src/data/bossMovesFirst.ts`. As decided there, he is fought in his daughter Asenath's
body: the game's card ("Who wore his daughter's body"), field note and recorded lines all say so.

## The tale's words

"The Thing on the Door-step" (Weird Tales, 1937), read on Wikisource and checked by a script against that text.

Asenath: "She was dark, smallish, and very good-looking except for over-protuberant eyes; but something in her expression alienated
extremely sensitive people." "Asenath, on the other hand, had the premature crow's-feet which come from the exercise of an intense
will." "She had aged tremendously since her marriage"; "her whole aspect seemed to gain a vague, unplaceable repulsiveness"; she
"looked fiendishly like him at times"; "that female shell that wasn't even quite human".

Ephraim in her: "Haven't you seen old Ephraim's soul glaring out of that she-devil's eyes dozens of times"; his own face "wolfish,
saturnine", with "the wild eyes and the unkempt beard that never turned white"; the same glare in any body he holds: "There was the
same blazing vision—so like Asenath's and old Ephraim's—and the same firm mouth!"

Her powers: "She was, beyond question, a genuine hypnotist"; "words and glances of a most inexplicable potency"; "She professed to be
able to raise thunderstorms"; "she could make any dog howl by certain motions of her right hand"; of him, "legend averred that he
could raise or quell storms at sea according to his whim".

The end of that body: "the dwarfed, humped figure on the steps"; "The caller had on one of Edward's overcoats—its bottom almost
touching the ground, and its sleeves rolled back yet still covering the hands." "On the head was a slouch hat pulled low, while a
black silk muffler concealed the face." "What they finally found inside Edward's oddly-assorted clothes was mostly liquescent horror";
"Some dental work positively identified the skull as Asenath's".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| whose body | Asenath's while he wore it | "a stern grey-green man in a long jacket and trousers" | Asenath's: the painted man is set aside (Ephraim's old body, dead before the tale begins) |
| her size | "smallish" | a man | about 1.6 m, in the 1.8 m capsule as it stands |
| her face | "dark", "over-protuberant eyes", "premature crow's-feet", "aged tremendously" | stern | a dark-haired woman under thirty who looks past forty: hard, set, the firm mouth, crow's-feet; the eyes over-protuberant |
| her eyes | "Ephraim's soul glaring out of that she-devil's eyes"; "blazing vision" | | wide and blazing; a faint light in them when she stares |
| her blood | "that female shell that wasn't even quite human" | grey-green skin | a greyish cast to the skin: the Innsmouth look at its first stage, no more |
| what she wears | (nothing named while alive) "one of Edward's overcoats" at the end | "a long jacket and trousers" | a plain dark dress of the 1930s under a long dark man's overcoat too big for her, the sleeves turned back |
| her eldritch skin | "liquescent horror"; "Asenath's rotting carcass" | "stooped, green-skinned corpse-like man in a dark green suit" | the same body as it truly is: rotting, darkened, sunken, in the same coat |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2: 1.8 m tall, 0.36 m in radius. Her body about
1.6 m stands in it, as Keziah Mason's 1.40 m stands in her 1.44 m capsule; no reach moves.

**Body plan**: jointed, on the biped kit; the dress and the coat skinned to the body, the coat's skirts on bones of their own. The
skeleton fitted to the generated body by hand.

**Her model must have**: `handR` and `handL` with `palmR`, `palmL`, `knuckleR`, `knuckleL`, `nailsR`, `nailsL` (the hold, the knocking
and clawing, the drawing's motions); `eyeL`, `eyeR` (the stare: a light of their own); `chest` (the shudder); `head`, `jaw`, `mouth`
(her recorded lines). Her hurt shape baked from the model.

**Her blows** (as decided, docs/CREATURE_REVIEWS.md §13 and "Decided (2026-12-07, Phase 9)"):

| blow | verdict | staged on |
|---|---|---|
| `ephraim_stare` | kept | the eyes, blazing; she stands still |
| `ephraim_storm` (new: `thunderfall`) | **replaces `ephraim_bolt`**, at its weight | her right hand raised; the lightning comes in at the study's windows and its marks fall about the investigator |
| `ephraim_hold` | kept | her right hand on the shoulder |
| `ephraim_knock` to `_5` | **re-staged**, numbers kept | three blows of the knuckles, the pause, two rakes of the nails; its line rewritten without the signal |
| `ephraim_glare` | **cut**, its weight to the storm | |
| `ephraim_drawn`, `_out` | kept | the motions of her right hand, the eyes fixed; the burst the shudder through her body |
| `control_swap`, `camera_warp` | kept | |

**Her arrival**: still; then the eyes come up and blaze. **Her phase**: the shudder of the exchange, the face twisted for a moment.
**Her fall**: kept: the body slumps in its coat and goes to liquescent ruin from the feet up.

## Invented, fitting (the author's rule of 2026-12-07)

1. The plain dark dress under the long overcoat.
2. The greyish cast of the skin, and the eyes' faint light when she stares.
3. The storm in a room: the lightning at the windows, its marks on the floor.
4. The clawing beats as the nails.
5. Every pose, gait and timing of her clips.

## Tripo

**Recommended: yes**, textured, the skeleton fitted by hand, the face kept a human woman's: the pair are the reference for the realm's
look and its grimness, not for her kind. The eldritch skin is a second page on the same body (painted by hand from the first), not a
second generation. The prompt (key `s9-asenath-a-<date>`):

> Asenath Waite from H. P. Lovecraft's "The Thing on the Doorstep", possessed by her father's soul, full body, standing in a symmetric
> A-pose, arms held away from the body. A small, dark-haired woman not yet thirty who looks past forty: a hard, determined, aged face
> with premature crow's-feet from an intense will, a firm set mouth, over-protuberant staring eyes with a fierce blazing glare that is
> not her own; something faintly not quite human about her, the skin with a slight greyish cast. Dressed modestly in a plain dark
> 1930s dress, and over it a long dark man's overcoat far too large for her, the sleeves turned back. Grim realistic horror portrait,
> not cartoon, not glamour.

Negative prompt: `cartoon, anime, glamour, makeup, cleavage, revealing, smiling, young girl, child, fish head, gills, scales, webbed
hands, tentacles, armor, hat, base, pedestal`
