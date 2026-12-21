# 58. Being of Ib

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `being_of_ib` · lesser · `skirmisher` · design for review

[The Doom that Came to Sarnath](https://www.hplovecraft.com/writings/texts/fiction/ds.aspx): the beings of Ib “were in hue as
green as the lake and the mists that rise above it; … they had bulging eyes, pouting, flabby lips, and curious ears, and were
without voice. … they descended one night from the moon in a mist”. They “worshipped a sea-green stone idol chiselled in the
likeness of Bokrug, the great water-lizard; before which they danced horribly when the moon was gibbous”, and “one day
discovered fire, and thereafter kindled flames on many ceremonial occasions.” The men of Sarnath found them “weak, and soft
as jelly to the touch of stones and spears and arrows.” On the night of the doom the banquet-hall held “a horde of
indescribable green voiceless things with bulging eyes, pouting, flabby lips, and curious ears; things which danced
horribly, bearing in their paws golden platters set with rubies and diamonds containing uncouth flames.”

| The tale says | The sprite says | The model does |
|---|---|---|
| Green as the lake; bulging eyes; pouting, flabby lips; curious ears | A green gaunt goblin-humanoid, bulging eyes, flabby red lips, long claws, crouching. Frames 775, 796, 790, 796m, 786, 787. | Keep the sprite: it is the tale. Lake-green skin, the bulging eyes, the heavy pouting lips. The ears are one Tripo part a side, large and oddly folded. |
| Soft as jelly; without voice | — | The flesh wobbles on every hit and every landing. It never cries. |
| Golden platters set with rubies and diamonds, holding flames; the dance | — | A rigid golden platter in the paws in half its clips, its flame drawn as the game’s fire. |

## Body and motion

**H / R / aim** 1.700 / 0.440 / 1.020 m. 130 HP, 30 poise, damage 18, speed 3.6 m/s, aura 0.3, sanity damage 2.
A crouching biped with long arms and paws, soft-fleshed. It walks bowed and loose; it dances when it fights. At rest
the lips work without sound and the flesh trembles. The turn is a shuffle. Hits make the jelly ripple (shape keys), not
the rig. Cap the neck and arms for a killing cut (`gore.ts`: sever, ichor). On death it slumps and spreads a little.
Current note: “Grey, bulging-eyed, froglike and mute” — the tale says green. Proposed: *Green as the lake of Ib, with
bulging eyes, pouting flabby lips and curious ears, and without voice. They came down from the moon in a mist. Sarnath
was built where they lived.*

## Proposed §10 attacks

Far bracket 3–10 m. Total power **4.70**. The tale’s dance, platters, flames and mist; no cry, since they are without
voice.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `ib_lips` · bite | 24/6/22 | 0.60 | The flabby `lips` push out and close on you, a soft wet smack. Guard. |
| `ib_platter` · slam | 34/5/34 | 1.10 | The golden `platter` comes down flat, flame and all. Roll aside as it lifts. |
| `ib_lurch` · lunge | 30/12/36 | 0.75 | The soft `body` lurches 3 m and falls on you. Roll aside as it sags back. |
| `ib_dance` · combo | 24/6/8 | 0.50 | The horrible dance: `pawR` swings… |
| `ib_dance_2` · combo_2 | 18/6/10 | 0.50 | …`pawL` swings back… |
| `ib_dance_3` · combo_3 | 44/6/38 | 0.85 | …and both `feet` stamp down. Guard twice and roll the stamp. |
| `ib_flame` · spit | 46/1/38 | 0.40 | The `platter` tips its flame at you (8 m/s, lobbed); it burns where it lands (radius 1.2, 3.3 s). Leave the fire. |
| `ib_mist` · dream_cloud | 50/1/46 | 0 | A green mist breathes from the `mouth` and drifts (radius 2.4, 5 s, mind 0.25). Walk out of it. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `ib_lips` | 0–1.8 | 0.80 | 0.40 | 0.90 | 0° to 0° | 0.70 |
| `ib_platter` | 0–2.1 | 1.20 | 0.65 | 0.40 | 0° to 0° | 0.30 |
| `ib_lurch` | 2–5.5 | 1.00 | 0.60 | 0.55 | 10° to −10° | 3.00 |
| `ib_dance` | 0–3 | 1.20 | 0.45 | 0.60 | 70° to −70° | 1.50 |
| `ib_dance_2` | link | 1.20 | 0.45 | 0.60 | −70° to 70° | 0.50 |
| `ib_dance_3` | link | 1.30 | 0.60 | 0.20 | 0° to 0° | 1.00 |

## Invented, fitting

The tale has the beings dance, carry flaming platters and come in a mist, but never strike: every blow is read from those.
The bite by the lips is the game’s (`bite` is an old job). The mist on the mind is from “descended one night from the moon
in a mist”. Since they “were without voice”, the cries in `creatureSounds.ts` (croak, gargle, frog) become body sounds only:
a wet smack, the slap of soft feet, the flame’s hiss.

## Page and paint

On the 256 px page paint the skin the green of a lake under mist, paler on the belly, the lips a dull swollen red-green,
the eyes glassy and pale, the platter bright gold with three red and two white stones in its rim.

Draft Tripo prompt for the being of Ib

> One crouching soft-fleshed humanoid creature, green as lake water, gaunt limbs with long thin paws, large bulging
> glassy eyes, heavy pouting flabby lips, a hairless round head. Jelly-soft wet skin. Neutral crouched standing pose,
> arms slightly away from the body, paws open and empty, mouth closed. No ears, clothing or base.
>
> Parts: one large oddly folded ear; one round golden platter with a raised rim set with red and white gems.
