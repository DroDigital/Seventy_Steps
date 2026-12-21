# 53. Moon-beast

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `moon_beast` · lesser · `brute` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “great greyish-white slippery
things which could expand and contract at will, and whose principal shape—though it often changed—was that of a sort of toad
without any eyes, but with a curiously vibrating mass of short pink tentacles on the end of its blunt, vague snout.” On the
moon they move bales “with preternatural strength” and row “with long oars in their fore paws”; at the wharf they send “a rain
of curious javelins” and “procured a great pole” to push off the ship. “Certain of the toad-things produced disgustingly carven
flutes of ivory and made loathsome sounds.” They are “jellyish”, and “made never a sound as their stinking green ichor oozed”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Greyish-white, slippery, toad-shaped, no eyes | Huge grey-white toad mass, no eyes, a pink tentacle mass on the snout. Frames 350, 375, 365, 375m, 361, 362. | Keep it: the sprite is the tale. A wet grey-white toad body, blunt vague snout, no eyes or eye sockets. |
| A vibrating mass of short pink tentacles on the snout | — | Twenty or so short pink feelers as one Tripo part, vibrating in every clip. |
| Expands and contracts at will; fore paws that hold oars, poles and javelins | — | Shape keys swell and shrink the trunk. Fore paws grip. Pole, javelin and flute are rigid props. |

## Body and motion

**H / R / aim** 1.560 / 0.936 / 0.936 m. 380 HP, 46 poise, damage 34, speed 2.4 m/s, aura 0.6, sanity damage 3.
A squat quadruped that rears on its hind legs to work with the fore paws. The trunk breathes visibly in and out (the
tale’s expanding), and the snout’s feelers never stop. It moves in heavy toad-hops. The turn is two paw placements. Cap the
neck and fore limbs for a killing cut. `gore.ts` gives it pale sap; the tale says green ichor (proposal: `ichor`). It dies
silently: the body contracts, then slumps. Current note “slug-bodied, its blunt feelers never still” — proposed: *A
greyish-white toad without eyes, a mass of pink feelers on its snout. It swells and shrinks at will, and it never makes a
sound. Its slaves come from Leng.*

## Proposed §10 attacks

Far bracket 2.4–10 m. Total power **2.80**. Everything it holds is the tale’s: oars, the great pole, javelins, the ivory
flute.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `moonbeast_cuff` · sweep | 22/6/24 | 0.30 | `forepawR` cuffs from its right with a wet slap. Guard. |
| `moonbeast_feelers` · tentacle_burst | 30/12/30 | 0.55 | The `snout` feelers whip out in a 120° fan, quivering. Back off past 1.4 m, or roll through. |
| `moonbeast_swell` · slam | 40/6/36 | 0.85 | The `body` swells and falls forward on you. Roll aside while it swells. |
| `moonbeast_pole` · combo | 24/6/8 | 0.25 | The `pole` thrusts… |
| `moonbeast_pole_2` · combo_2 | 16/6/10 | 0.25 | …thrusts again… |
| `moonbeast_pole_3` · combo_3 | 34/8/38 | 0.40 | …then heaves with all its weight, shoving you 2 m. Step off the line of the pole. |
| `moonbeast_javelin` · projectile | 52/1/42 | 0.20 | `forepawR` lifts a javelin over the head, then throws it flat (10 m/s, radius 0.25) from `pawR`. Step aside on the lift. |
| `moonbeast_flute` · roar | 44/36/30 | 0 | The `forepaws` raise the carven ivory `flute` (mind 0.50). Stop the piping: close in. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `moonbeast_cuff` | 0–2 | 1.20 | 0.40 | 0.45 | 60° to −50° | 0.00 |
| `moonbeast_feelers` | 0–2.6 | 1.40 | 0.55 | 0.55 | 60° to −60° | 0.00 |
| `moonbeast_swell` | 0–2.2 | 1.00 | 0.85 | 0.30 | 0° to 0° | 0.50 |
| `moonbeast_pole` | 0–2.8 | 1.90 | 0.35 | 0.50 | 10° to −10° | 0.40 |
| `moonbeast_pole_2` | link | 1.90 | 0.35 | 0.50 | −10° to 10° | 0.30 |
| `moonbeast_pole_3` | link | 1.70 | 0.60 | 0.45 | 0° to 0° | 1.10 |

## Invented, fitting

The tale’s moon-beasts hold their tools in the fore paws and never fight with them in the text but for the javelins and
the pole; the thrusts and the heave are what a pole does. The flute is the tale’s, piped in procession; as a cry on the
mind it is the game’s. The feelers as a striking fan are the existing blow’s, kept short (“short pink tentacles”).

## Page and paint

On the 256 px page paint the body a wet grey-white with a faint green under the skin where it folds, the feelers a
fleshy pink, darker at the roots. The pole is dark wood, the javelins iron, the flute yellowed ivory with carving.

Draft Tripo prompt for the moon-beast

> One large greyish-white slippery toad-like creature with no eyes at all, a blunt vague snout ending in a mass of short
> pink tentacles, soft swollen body, thick fore paws able to grip. Wet jelly-like skin. Sitting raised on its hind legs,
> fore paws empty and half open. No eyes, weapons, clothing or base.
>
> Part: one cluster of about twenty short pink fleshy tentacles, each finger-thick, radiating from a round base.
