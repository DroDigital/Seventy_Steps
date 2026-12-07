# The Horror at Martin's Beach

Phase 9 on paper (2026-12-07): its sheet, not built. A horror of Innsmouth (`src/data/entities/named.ts`, `mind_thief`, the middle
band), fought on its own beach (`src/world/places/martins.ts`). Its blows and their review are docs/CREATURE_REVIEWS.md §14; its
blows' data `src/data/bossMovesMiddle.ts`.

## The tale's words

"The Invisible Monster" (Weird Tales, November 1923), by Sonia H. Greene and H. P. Lovecraft, the tale now called "The Horror at
Martin's Beach"; read on Wikisource and checked by a script against that text. The adult is never seen: the men on the rope call it
"the unseen leviathan". Its body is known only by its young:

> "The object was some fifty feet in length, of roughly cylindrical shape, and about ten feet in diameter. It was unmistakably a gilled
> fish in its major affiliations; but with certain curious modifications, such as rudimentary forelegs and six-toed feet in place of
> pectorial fins, which prompted the widest speculation. Its extraordinary mouth, its thick and scaly hide, and its single, deep-set eye
> were wonders scarcely less remarkable than its colossal dimensions".

And it was "an infant organism"; "He wondered what might be the acts and manifestations of an adult of the species of which the
fifty-foot creature had been the merest infant." At the height of the horror the narrator's fancy: "a single eye, equally alight, yet
with a purpose so revolting to my brain that the vision soon passed". What it does is told by the sea and the rope: "a sort of
stealthy, deliberate, menacing ripple which rolled in from the far skyline along the shimmering lane of reflected moonbeams"; "a cry of
death; a scream of anguish and despair"; "every struggler was irresistibly held in some mysterious bondage to the hempen line which was
slowly, hideously, and relentlessly pulling them out to sea"; "Slowly the tide advanced"; "a cloudburst whose drenching violence";
"what seemed to be a whirlpool far out in the path of the moonlight"; "the faint and sinister echoes of a laugh".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| its kind | "unmistakably a gilled fish in its major affiliations" | "a dark teal giant sea-serpent worm" | a colossal gilled fish; **no serpent, no coil** (the "human snake" of the tale is the line of men) |
| its shape | "of roughly cylindrical shape" | | a long, roughly cylindrical trunk, thick through; its tail-end never seen |
| its legs | "rudimentary forelegs and six-toed feet in place of pectorial fins" | | two short, thick forelegs behind the head, where a fish has its fins, each with a broad six-toed foot; it rears its fore-part on them |
| its mouth | "Its extraordinary mouth" | | vast, wide and deep, the rope's end held in it |
| its eye | "its single, deep-set eye"; "a single eye, equally alight" | two eyes | **one** eye, deep-set in the brow, lit dimly from within |
| its hide | "its thick and scaly hide" | dark teal | thick, scaled, wet; the game's dark grey-teal (the tale names no colour) |
| its gills | "a gilled fish" | | great gill slits behind the head, opening as it breathes |
| how much is seen | "the unseen leviathan" | | only its fore-part, from the forelegs up, reared out of the flood; its length goes down under the floor behind it |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): serpent at a sprite scale of 7: 5.14 m tall, 1.75 m in radius. The young was ten
feet through; the adult's fore-part, 3.5 m across and reared 5 m out of the water, is greater, as it must be.

**Body plan**: jointed: a fish's spine of bones from the head down the trunk (the tail-end a chain, below the floor), a jaw, gills, the
eye, and two short forelegs of three bones each. The skeleton is ours, fitted by hand (Tripo's rig is a biped's). It comes up out of
the floor and goes down into it, as Father Dagon does.

**Its model must have**: `jaw`, `mouth` (the rope leaves from it; the cry and the laugh), `eye` (the gaze: its own light), `gillL`,
`gillR`, `head`, `forelegL`, `forelegR` with `footL`, `footR` (its rearing and the sweep's landing), `spine1` to `spine6` (the sweep,
the going down), `rope` (a prop on its own chain from the mouth, drawn taut for the rope's blow). Its hurt shape baked from the model.

**Its blows** (as decided, docs/CREATURE_REVIEWS.md §14 and "Decided (2026-12-07, Phase 9)"):

| blow | verdict | staged on |
|---|---|---|
| `martin_eye` | kept | the single eye, lit, held on the investigator |
| `martin_rope` | kept | the rope snapped taut from its mouth along the sand |
| `martin_coils` | **re-staged**, numbers kept (its id may become `martin_sweep`) | its head and fore-body swung round through the shallows on the forelegs; its line rewritten |
| `martin_undertow`, `_burst` | kept | it sinks and the water follows it down; it heaves back up |
| `martin_spray` | kept | the storm's squall driven before it as it rears into the rain |
| `martin_breaker` | kept, re-staged in its picture | the ripple along the moon's lane |
| `flood`, `camera_warp` | kept | |

**Its arrival**: the ripple along the moon's lane, the cry, then the fore-part rearing out of the flood and the eye lighting. **Its
phase**: the moon goes under cloud and the thunder begins. **Its fall**: it goes down under the waves, its eye the last of it; the
last sound is the laugh.

## Invented, fitting (the author's rule of 2026-12-07)

1. Its whole body past the young's words: its size, its rearing on the forelegs, its length going down under the floor.
2. Its colour, the game's dark grey-teal.
3. The eye's dim light.
4. The rope held in its mouth and snapping taut at the investigator.
5. The sweep of its fore-body, the squall driven before it, the heave after the undertow, every timing of its clips.

## Tripo

**Recommended: yes, for the body only**: text to model, textured, from the young's words grown; the skeleton our own, as above (a
fish's body takes no biped rig). Only the fore-part is ever seen, so the generation asks for the whole fish lying out straight, and the
build keeps its fore-half. The prompt (key `s9-martin-a-<date>`):

> The colossal sea creature of "The Horror at Martin's Beach" by Sonia H. Greene and H. P. Lovecraft, the adult of a deep-sea species
> whose infant was fifty feet long, full body seen from the side, lying straight. Unmistakably a gilled fish in its major
> affiliations: an immensely long, roughly cylindrical body, thick through, with a thick scaly hide; in place of pectoral fins two
> short, thick rudimentary forelegs ending in broad six-toed feet, on which it rears its fore-part; an extraordinary vast wide mouth;
> a single deep-set eye in the middle of the brow; great gill slits behind the head. Dark grey-green wet hide. Grim realistic dark
> horror creature, ancient and enormous, not cartoon, not cute.

Negative prompt: `two eyes, pair of eyes, tentacles, serpent, snake, dragon, coils, horns, wings, arms, hands, hind legs, extra legs,
fins, whale, shark, cartoon, cute, toy, base, pedestal`
