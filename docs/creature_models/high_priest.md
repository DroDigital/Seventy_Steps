# 63. The High Priest Not to Be Described

[Phase 16 attack review](../CREATURE_REVIEWS.md#63-the-high-priest-not-to-be-described) · `high_priest` · named horror · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): in the windowless monastery
of Leng, in “a great domed space … whose centre held a gaping circular pit surrounded by six malignly stained stone altars in
a ring”, “on a golden throne sat a lumpish figure robed in yellow silk figured with red and having a yellow silken mask over
its face”. It answers by “raising a disgustingly carven flute of ivory in silk-covered paws and blowing certain loathsome
sounds from beneath its flowing yellow mask.” The flute and the stench make Carter “think of a frightful red-litten city and
of the revolting procession that once filed through it” (the moon-beasts’ city), and then “the figured silk slipped a trifle
from one of the greyish-white paws, and Carter knew what the noisome high-priest was.” He flees “that wriggling, silk-robed
monstrosity”, hearing “the stealthy padding of shapeless paws on the stones behind him”. The frescoes show Leng’s people
worshipping the moon-beasts, “those slippery greyish-white blasphemies”, as gods.

| The tale says | The sprite says | The model does |
|---|---|---|
| Lumpish, robed in yellow silk figured with red; a yellow silken mask | A blue-grey tattered robe and hood with a gold mask. Frames 1783, 1800, 1794, 1800m, 1790, 1791. | A lumpish shape in heavy yellow silk figured with red, the yellow silk mask flowing down over the face. No hood, no gold, no tatters. |
| Silk-covered greyish-white paws; it wriggles; shapeless paws pad | — | Paws, not hands, under the silk; the body under the robe moves as something that wriggles, never as a man. |
| A carven ivory flute played from beneath the mask | — | The moon-beasts’ flute (§53), a rigid prop, its mouthpiece under the mask’s hem. |
| What it is, Carter knows from one paw | The eldritch sprite: a blob with six tentacles | Second body: the silk slipped, the greyish-white paws bare, the wriggling slippery bulk showing under the silk; the mask kept on (decision 7). |

## Body, contact and motion

**H / R / aim** 2.160 / 0.480 / 1.296 m, `k` 1.14. 5,000 HP, 220 poise, damage 83, speed 3 m/s, aura 3, sanity damage
10; keeps 5–12 m off. A lumpish body under silk, low-shouldered, its weight in the hips; cloth chains for the robe’s hem,
sleeves and the mask’s fall. It glides and pads, never strides. Connect `flute`, `pawL`, `pawR`, `mask`, `hem` and, in
phase three, the `lamp` to the blows in §63. Release the notes from the flute’s end at the mask’s hem. The turn is a slow
shuffle under the robe. On a killing blow it severs pale (`gore.ts`), and the silk is what falls.

## Shots and phases

- `cutscenesMore.ts` gives 3.0 / 3.0 / 2.4 s. The gold fade at 0.2 s becomes a yellow-silk fade; the 0.6 s caption “The
  piping comes from behind the mask.” needs the flute rising under the hem; the 3.6 s “Do not ask what the silk hides.”
  holds on one paw in its silk sleeve. Named at 5.6 s.
- Phase one calls Men of Leng (§54). At 50% the second body takes over (`eldritch`), with `camera_warp`, and still calls
  them. At 20% `darkness` falls (“There was no light in this vast and evil-smelling crypt”) and the merchant’s lamp is the
  one light: the priest takes it up for the lamp and sweep.
- No bespoke fall. `bossDeathsWaking.ts` drains it from the centre, bursts the silk at the head and streams ink; “the silk
  is left”. Keep it: the silk and the mask fall empty, the flute last.

## Invented, fitting

The tale implies, never says, what the priest is: the flute, the stench, the paw and the frescoes point to the moon-beasts,
and the second body shows only that much. The blows are the existing fight’s: the flute is the tale’s, the pit and the
dome are the crypt’s, the stench is the crypt’s, the Men of Leng are its worshippers. The lamp is the merchant’s in the
tale; the priest holding it in the dark is the game’s.

## Page and paint

Use the 1024 px page for the silk: a deep saffron yellow, figured with red in an old, angular pattern, darker in the folds;
the mask a paler yellow silk, its weave visible. The paws a dead greyish-white, slick. The second body’s page adds the
slippery grey-white flesh where the silk has slipped, with no features drawn under the mask.

Draft Tripo prompt for the robed body

> One lumpish seated-height figure entirely draped in heavy yellow silk robes figured with red patterns, a flowing yellow
> silk mask hanging over the whole face, no face visible, two broad sleeves ending in greyish-white paws. Standing,
> sleeves slightly away from the body. No hood, crown, weapons, staff or base.
>
> Part: one carven ivory flute, long and slender, yellowed, with loathsome carvings along it.
