# 47. Tsathoggua

[Phase 15 attack review](../CREATURE_REVIEWS.md#47-tsathoggua) · `tsathoggua` · great old one · design for review

[The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) describes a “very terrible black toad-idol” and
distinguishes the living slime from the god. [The Whisperer in Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx)
calls him an “amorphous, toad-like god-creature”. Preserve both the recognisable weight of a seated toad and a flank
that can settle far beyond the limits of an ordinary rib cage.

| The tale says | The sprite says | The model does |
|---|---|---|
| Black, toad-like | Broad mottled back, small forefeet, hooded paired eyes and an enormous mouth. Frames 2169, 2190, 2182, 2190m, 2178, 2179. | Black-brown skin with a short dark nap over shoulders and back as in the death note. The two heavy lids can close independently. |
| The worshippers are separate beings | The body swells around a circular gape | Keep the forefeet visible even at full gape. A soft belly settles over them. Give the tongue its own retracting chain. No permanent tendrils. |

## Body, contact and motion

**H / R / aim** 3.600 / 2.160 / 2.160 m, `k` 1.895. 4,350 HP, 1,500 poise, damage 24, speed 1.8 m/s,
aura 6, sanity damage 12. Keep the dozing field note. Fit an unrigged toad base to a low skeleton, two cheek folds,
throat, slack belly and articulated wrists. Build the tongue and mouth lining separately. Stow the tongue in the
mouth at rest. Connect `tongueTip`, `belly`, `chin`, `jaw`, `throat`, both `forefeet` and the rear haunches to the
blows in §47. Use `mouth` as the common release point and animate the organ that feeds it.

A breath fills one cheek before the other, followed by a late blink. The hind legs pull the bulk forward in short
surges. The turn is a pair of clumsy hand placements. Ensure both palms touch before the belly settles. Test the
jaw and tongue together at full extension. Black split on a killing blow, preserving the lids for the fall.

## Shots and phases

- `cutscenesBoss.ts` gives 3.4 / 3.0 / 2.8 s. The 0.1 s croak sounds in the dark. One lid rises as the picture clears,
  the throat gives on the 3.4 s groan, and the 3.6 s ash must leave the face readable through the close shot.
- At 50% the forefeet part and [two Spawn](formless_spawn.md) rise as the hall darkens. At 20% draw the body high on
  its haunches for the yawn, wave and gulp. Retain the darkness hook. The two transitions need separate silhouettes.
- `cutscenesFall.ts` gives 3.0 / 2.2 / 2.0 s. Let the nearer eye be the last to close, then let the belly spread.
  `bossDeathsDeep.ts` supplies the ooze, widening to 1.35 and flattening to 0.45. Avoid applying those scales twice.
  Check the last croak and fade at 4.8 s, looking down over the spreading body.

## Invented, fitting

The nap comes from the game’s death direction. Tongue reach, casting slime, clouds, suction and the yawn belong to
the existing fight. Make the black slime originate in the mouth or beneath the belly. Keep the Spawn distinct from
cast material. No new summon on a spit or a pool.

## Page and paint

Use the 1024 px page to separate close brown-black fur on the back from smoother throat folds and
the damp inside of the mouth. The crease under each lid should remain visible during the first darkness.
Unwrap the tongue near full reach. Check both its root and tip when folded back into the mouth.

Draft Tripo prompt for the seated body

> One massive low black toad-like being, soft heavy sides spreading onto the ground, short dark fur along
> the broad shoulders and back. Enormous slack mouth with a visible rim, two deep-set eyes under sleepy lids,
> loose cheeks, small forefeet set apart and folded rear haunches. Drowsy seated pose, mouth barely open.
> No pedestal, surrounding slime, tentacles or extra creatures.
