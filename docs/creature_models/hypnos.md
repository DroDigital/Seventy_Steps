# 62. Hypnos

[Phase 16 attack review](../CREATURE_REVIEWS.md#62-hypnos) · `hypnos` · named horror · design for review

In [Hypnos](https://www.hplovecraft.com/writings/texts/fiction/hy.aspx) the sculptor meets his friend in a railway station:
“his slight black-clad body”, “deep lines in the face, wan and hollow-cheeked, but oval and actually beautiful; and touches of
grey in the thick, waving hair and small full beard which had once been of the deepest raven black. His brow was white as the
marble of Pentelicus, and of a height and breadth almost godlike”, and “immense, sunken, and wildly luminous black eyes”. In
the dreams “his face appeared to me, golden from a strange light and frightful with its weird beauty, its anomalously youthful
cheeks, its burning eyes, its Olympian brow, and its shadowing hair and growth of beard.” He dreads Corona Borealis, “whose
scintillant semicircle of stars”; the last night brings “a shaft of horrible red-gold light … which streamed only upon the
recumbent head”. What is left is a bust: “beauteous bearded face, curved, smiling lips, Olympian brow, and dense locks waving
and poppy-crowned”, and on its base “’ΥΠΝΟΣ”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Slight, black-clad | A pale man in a grey suit with a halo. Frames 1955, 1972, 1966, 1972m, 1962, 1963. | A slight man in black: a plain dark coat and trousers of the tale’s day, no halo (decision 6). |
| Oval wan face, youthful in the dream; a marble-white Olympian brow; thick waving hair and small full beard, raven touched with grey | No beard; violet glowing eyes in the attack frames | The dream’s face: youthful cheeks, a high white brow, thick waving dark hair greying, a small full beard. |
| Immense, sunken, wildly luminous black eyes | Violet glow | Black eyes, deep-set, painted wet and bright; no light added and no violet. |
| His hair and beard become snow-white as he ages | — | At 50% the hair and beard turn white (a second paint of the same body, not a second body). |

## Body, contact and motion

**H / R / aim** 2.070 / 0.414 / 1.242 m, `k` 1.09. 2,900 HP, 140 poise, damage 74, speed 3.4 m/s, aura 3, sanity damage
10; `mind_thief`. A human rig, slightly built, kept upright and still as a statue between blows: “a faun’s statue out of
antique Hellas … brought somehow to life”. He moves little and drifts more than he walks; the coat’s tails and the hair
move on their own chains. Connect `eyes`, `brow`, `head`, both `hands` and the `crown` anchor (the brow’s top, where the
bust is poppy-crowned) to the blows in §62. Release beams from the `brow`, the poppies from the `crown`. The turn is one
slow step and a turn of the head. On a killing blow he chips (`gore.ts`: chip, dust), as marble does.

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s. The 0.2 s black fade is a long blink; at 1.6 s the eyes open on the
  close shot and must read as the tale’s black luminous eyes, without a glow; the 3.6 s motes cross the face; named at
  5.7 s.
- Phase one keeps `time_skip` (“Of the progress of time we kept no record”). At 50% the hair and beard go white (“the
  thinning hair and beard of my friend had become snow-white”) and `camera_warp` joins. No new body.
- No bespoke fall. `bossDeathsWaking.ts` sets him into white marble from the feet up, the face last, chips falling, the
  bust left: give the bust the poppy crown and the smiling lips of the tale, and keep the face the dream’s.

## Invented, fitting

The fight is the game’s; the eyes, the slumber’s “viscous, uncouth clouds or vapours”, Corona Borealis, the clocks (“Clocks—
time—space—infinity”), the red-gold shaft and “the chasm of sleep” are the tale’s, made blows. The poppies are the bust’s
crown. The coat’s cut is not described beyond black.

## Page and paint

Use the 1024 px page for the face: the marble-white brow against the dark hair, the wan cheeks, the beard, and the eyes’
wet black with a hard highlight painted in. Paint the hair twice (raven-grey and snow-white) on one page or two, for the
phase change. The clothes are flat black with a little grey at the folds.

Draft Tripo prompt for Hypnos

> One slight man of about forty in plain black clothes of the 1920s, a long black coat. An oval, beautiful, wan face with
> youthful cheeks, a very high broad white brow, thick waving black hair with touches of grey, a small full black beard,
> immense deep-set black eyes. Standing upright and still, arms slightly away from the body, hands open. No hat, halo,
> glow or base.
