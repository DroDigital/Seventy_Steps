# The Shunned House Entity

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §20): its sheet, not built. A horror of Providence, the eighteenth met
(`src/data/entities/named.ts`, `stationary_horror`, standing 29), fought in the cellar of the Shunned House (`src/data/lairs.ts`); the
cellar's light fails in its second phase (`darkness`). Its blows' data `src/data/bossMovesMiddle.ts`; their review and the decisions
are §20 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Shunned House" (1937), read on hplovecraft.com and checked by a script against that text. What rises from the floor: "Out of the
fungus-ridden earth steamed up a vaporous corpse-light, yellow and diseased, which bubbled and lapped to a gigantic height in vague
outlines half-human and half-monstrous, through which I could see the chimney and fireplace beyond. It was all eyes—wolfish and
mocking—and the rugose insect-like head dissolved at the top to a thin stream of mist which curled putridly about and finally vanished
up the chimney." Seen at its work: "a seething, dimly phosphorescent cloud of fungous loathsomeness, enveloping and dissolving to an
abhorrent plasticity".

What lies under the floor: "a kind of semi-putrid congealed jelly with suggestions of translucency"; "like a mammoth soft blue-white
stovepipe doubled in two, its largest part some two feet in diameter"; "titan elbow". On the floor: "a vague, shifting deposit of mould
or nitre"; "an uncanny resemblance to a doubled-up human figure"; "a kind of thin, yellowish, shimmering exhalation rising from the
nitrous pattern toward the yawning fireplace". The fungi: "white fungous growths"; "slightly phosphorescent". Its harm: something
"sucked his breath" at night; "My breath, my breath!". Its end: "The blinding maelstrom of greenish-yellow vapour"; "a viscous yellow
ichor to ooze from the white fungi"; "harmless greyish powder".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| what is seen | "a vaporous corpse-light, yellow and diseased"; "vague outlines half-human and half-monstrous" | "a pale pink, lumpy, cloud-like mass" | a yellow vapour bubbling and lapping up in a half-human outline, see-through: the cellar is seen through it |
| its eyes | "It was all eyes—wolfish and mocking" | "a single green eye" | many eyes in the vapour, wolfish, set without order; **no single green eye** |
| its head | "the rugose insect-like head dissolved at the top to a thin stream of mist" | | a ridged, insect-like head at the top, dissolving into a thread of mist that curls away up |
| on the floor | "an uncanny resemblance to a doubled-up human figure"; "white fungous growths" | | the whitish nitre in the shape of a doubled-up man, the white fungi about it, faintly glowing |
| under the floor | "like a mammoth soft blue-white stovepipe doubled in two"; "titan elbow" | | the elbow of blue-white jelly, half-translucent, seen only when it heaves up through the earth |
| its harm | something "sucked his breath"; "enveloping and dissolving" | | the vapour envelops; its exhalation drinks breath |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): blob at a sprite scale of 3: 1.69 m tall, 0.84 m in radius (its width is the
fight's, docs/DECISIONS.md round 56). The vapour laps up to about 4 m, to the cellar's beams, far over the capsule (`model.over`); the
elbow rises about 1.5 m out of the floor beside it.

**Body plan**: a `form` (the vapour: the corpse-light, the eyes, the head going to mist) over a `soft` part (the elbow of jelly), with
the nitre's figure and the fungi as a decal and small rigid parts on the floor. All built in code, as the Colour's light and the
Unnamable's body.

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `vapour` | form | the corpse-light, its lapping volume | `shunned_mould` (re-staged: it laps out low round it), `shunned_vapour` (the exhalation), the arrival |
| `eyes` | form detail | in the vapour, many | each wind-up opens more of them (the tell); the phase change opens all |
| `head`, `mist` | form detail | the insect-like head, the thread of mist | its idle; the fall (the mist goes last) |
| `elbow` | soft body | under the floor | `shunned_elbow` (re-staged: it heaves up and folds down), `shunned_tremor` (it heaves below) |
| `nitre` | decal | the doubled-up figure on the floor | `shunned_nitre` (it spreads), the arrival |
| `fungi` | rigid parts | the white growths | `shunned_fungus` (they spring and burst); the fall (grey powder) |

## Its blows (as decided, §20)

- `shunned_mould` (re-staged ¶): the vapour laps out round it low over the floor, enveloping; no tendrils.
- `shunned_nitre` (kept): the nitre spreads under you.
- `shunned_elbow` (re-staged ¶): the titan elbow heaves up through the earth and folds down on you.
- `shunned_vapour` (kept): the exhalation rises from the nitre and drifts after you, drinking breath.
- `shunned_fungus` (kept): the white fungi spring up and burst.
- `shunned_tremor` (kept): the buried body heaves; the floor rolls out from it, with the roar.
- `darkness` (kept). Its weakness to fire is reported, not changed (the tale's end is acid).

## Invented, fitting (the author's rule of 2026-12-07)

1. **The elbow rising** through the floor in the fight (the tale finds it by digging).
2. **The vapour's lapping** as its close blow; the floor's heaving as its tremor.
3. **The eyes**: their number and placing, their opening on each wind-up.
4. **Its motion**: the bubbling and lapping, the mist curling, every timing.

## Tripo

**Recommended: no.** A vapour with the cellar seen through it is a `form`, and the elbow a soft body: both in code, as the Colour and
the Unnamable were. Only if the author overturns this, a prompt for the elbow alone (key `s10-shunned-house-entity-a-<date>`):

> A monstrous buried thing from H. P. Lovecraft's "The Shunned House": a mammoth soft blue-white stovepipe of semi-putrid congealed
> jelly doubled in two like a titan elbow, about two feet thick, half translucent, glistening and sagging, smeared with earth and white
> fungus. Grim realistic horror, not cartoon.

Negative prompt: `face, eyes, mouth, arm, hand, fingers, skin, muscle, bone, metal, pipe joints, glossy plastic, colourful, cartoon,
base, pedestal`
