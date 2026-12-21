# 52. Night-gaunt

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `night_gaunt` · lesser · `flyer_swoop` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “shocking and uncouth black
beings with smooth, oily, whale-like surfaces, unpleasant horns that curved inward toward each other, bat-wings whose beating
made no sound, ugly prehensile paws, and barbed tails that lashed needlessly and disquietingly … no faces at all … only a
suggestive blankness where a face ought to be. All they ever did was clutch and fly and tickle.” They are “frightfully cold
and damp and slippery, and their paws kneaded one detestably”; sometimes they “would drop a toad-like prisoner from aloft”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Black, smooth, oily, whale-like; horns curving inward; no face | Black slender body, inward-curving horns, purple-tinted bat wings, faceless, clawed paws, barbed tail. Frames 323, 344, 338, 344m, 334, 335. | Keep the sprite: it is the tale’s. An oily black hide with a slow sheen, membranes a shade lighter, a smooth blank where the face should be. |
| Silent bat-wings; prehensile paws that knead | — | Wings move without any wing sound. Long fingered paws that close and knead. |
| A barbed tail that lashes needlessly | — | The tail never stops: it lashes on its own rhythm in every clip, idle included. |

## Body and motion

**H / R / aim** 1.960 / 0.700 / 1.176 m. 200 HP, 40 poise, damage 16, speed 5 m/s, aura 0.5, sanity damage 3, voice silent.
A lean winged biped that hovers (2.5 m): two arms with prehensile paws, two wings on their own chains, a long tail chain
with a barb, horns. Horns, wings and tail are parts generated with Tripo and joined in code. At rest it hangs in the air,
wings beating slowly and silently, the paws flexing, the tail lashing. The turn is a wing-tilt. Cap the shoulders, wing roots
and neck for a killing cut (`gore.ts`: sever, black). On death it folds and drops without a sound. The current note holds.

## Proposed §10 attacks

Far bracket 3.1–10.3 m (k 1.03). Total power **3.00**. Clutch, fly and tickle are its whole repertoire; the tail and the drop from aloft
are the tale’s too. It makes no sound, so each distant tell is the rush of air of a wing beat — the tale’s “whirring” flock
— never a voice.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gaunt_tickle` · sweep | 22/6/22 | 0.35 | `pawR` rakes across from its right, fingers trailing. Guard, or step through to its left. |
| `gaunt_lash` · tentacle_burst | 34/10/32 | 0.60 | The barbed `tail` swings a wide half-circle about it. Roll in under it, or leave the circle. |
| `gaunt_clutch` · grab | 30/6/12 | 0.70 | Both `paws` open and close on you; no guard holds them. Dodge. |
| `gaunt_knead` · combo_2 | 18/12/34 | 0.30 | If the clutch held, the `paws` knead. Roll free as soon as it lets go. |
| `gaunt_swoop` · dive | 32/10/40 | 0.90 | It rises, then stoops 6 m horns first without a sound but the air. Roll as its wings fold. |
| `gaunt_drop` · projectile | 48/1/40 | 0.15 | It climbs and lets a stone fall from `pawL` in a lob (7 m/s, radius 0.36). Watch the paw open and step off the mark. |
| `gaunt_blank` · gaze | 40/22/30 | 0 | It turns the blank of its `face` on you (mind 0.40). Break the sight. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gaunt_tickle` | 0–2.06 | 1.10 | 0.40 | 0.55 | 70° to −30° | 0.00 |
| `gaunt_lash` | 0–3.09 | 2.00 | 0.45 | 0.40 | 100° to −100° | 0.00 |
| `gaunt_clutch` | 0–1.86 | 1.05 | 0.50 | 0.60 | 25° to −25° | 0.00 |
| `gaunt_knead` | link | 0.90 | 0.50 | 0.60 | 20° to −20° | 0.00 |
| `gaunt_swoop` | 2.06–9.28 | 1.00 | 0.80 | 0.60 | 0° to 0° | 6.00 |

The lash’s 2.0 m reach stays under the 2.5 m segment threshold of `systems/combat.ts`; measure the barb on every active frame.

## Invented, fitting

The dropped stone stands in for the tale’s dropped prisoner. The knead after the clutch is the tale’s “kneaded one
detestably”, made a link because the engine has no carrying. The blank as a cry on the mind is the game’s reading of “a
suggestive blankness where a face ought to be”. The purple tint of the membranes is the sprite’s; keep it dark.

## Page and paint

On the 256 px page keep one black for the hide with a cool oily highlight band, and let the wing membranes take a deep
violet-black only where the light comes through. The blank face gets no features at all, only the sheen.

Draft Tripo prompt for the night-gaunt

> One lean black humanoid flyer with smooth oily whale-like skin, two horns curving inward toward each other, large bat
> wings, long prehensile clawed hands, a long thin barbed tail. No face at all: a smooth blank where the face should be.
> Wings half open, arms slightly forward, tail curved. No eyes, mouth, clothing or base.
