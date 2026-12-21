# 59. Gug

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `gug` · greater · `brute` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “It was a paw, fully two feet
and a half across, and equipped with formidable talons. After it came another paw, and after that a great black-furred arm to
which both of the paws were attached by short forearms. Then two pink eyes shone, and the head of the awakened gug sentry,
large as a barrel, wobbled into view. The eyes jutted two inches from each side, shaded by bony protuberances overgrown with
coarse hairs. But the head was chiefly terrible because of the mouth. That mouth had great yellow fangs and ran from the top
to the bottom of the head, opening vertically instead of horizontally.” It rises “to his full twenty feet”; “gugs have no
voice, but talk by means of facial expression.” They “once reared stone circles in that wood and made strange sacrifices to
the Other Gods and the crawling chaos Nyarlathotep, until one night an abomination of theirs reached the ears of earth’s gods
and they were banished to caverns below.” In the fight with the ghasts “the great vertical mouth of the gug would
occasionally bite into one of their number”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Hairy, gigantic, black-furred; twenty feet | A black-furred giant. Frames 1152, 1169, 1163, 1169m, 1159, 1160. | Keep the black fur and the giant. 5.7 m standing (the tale’s twenty feet is 6.1). |
| Each great arm forks at short forearms into two taloned paws | Four limbs | Two arms; each forks below the elbow into two short forearms, each with a paw 0.76 m across. The forearms and paws are Tripo parts, joined in code. |
| Pink eyes jutting two inches from each side, under hairy bony brows; a barrel head | Small pink eyes | The eyes stand out from the sides of the head under hairy bony ridges. The head wobbles on the neck. |
| A vertical mouth, top to bottom of the head, great yellow fangs | A vertical mouth slit with a yellow glow | The mouth opens side to side, from crown to chin, with yellow fangs. No glow (the tale has none). |
| No voice; talk by facial expression | — | It never cries. The face works instead: brows, eyes and the long mouth. |

## Body and motion

**H / R / aim** 5.700 / 1.200 / 3.420 m. 900 HP, 200 poise, damage 34, speed 3 m/s, aura 1.5, sanity damage 5.
A giant biped that comes out of a cave on all fours, “the creeping gug”, and rises to fight. The forked forearms move as
pairs: two paws reach together, or one paw of a pair grips while the other rakes. At rest the head wobbles, the eyes
turn apart and the mouth works in silent expression. The turn is three heavy steps. Cap the neck and the forearms for a
killing cut (`gore.ts`: sever, red). On death it falls forward onto its paws, then onto its face. Current note: “put out
of the upper world for an offence no one will name” is close to the tale. Proposed, in the tale’s words: *The gugs, hairy
and gigantic, once reared stone circles in the enchanted wood, until an abomination of theirs reached the ears of earth’s
gods and they were banished to the caverns below. Their mouths open from crown to chin. They have no voice.*

## Proposed §10 attacks

Far bracket 6.6–30 m (k 3.0). Total power **4.00**. Paws, the vertical mouth, a stone of the circles they once reared,
and the face that is its only speech.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gug_talons` · sweep | 26/7/26 | 0.80 | The right arm’s two `pawsR` rake across low, from its right, four talon lines. Guard, or roll inside. |
| `gug_fists` · slam | 38/6/36 | 1.30 | The left arm’s two `pawsL` lift and pound the ground together. Roll aside as they lift. |
| `gug_seize` · seize | 32/6/10 | 0.70 | `pawsR` close on you… |
| `gug_jaws` · bite (link) | 22/6/38 | 0.60 | …and the vertical `mouth` bites. Guard the grab, or roll before the paws close. |
| `gug_stone` · projectile | 56/1/44 | 0.60 | `pawsL` tear up a standing stone and throw it flat from `pawL` (9 m/s, radius 0.6). Step aside on the lift. |
| `gug_grimace` · gaze | 46/24/34 | 0 | The `face` speaks: brows climb, eyes swell, the long mouth opens (mind 0.45). Break the sight. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gug_talons` | 0–7.5 | 1.40 | 0.50 | 0.35 | 90° to −30° | 0.00 |
| `gug_fists` | 0–7.2 | 1.30 | 0.75 | 0.15 | 0° to 0° | 0.00 |
| `gug_seize` | 0–5.4 | 1.10 | 0.55 | 0.30 | 30° to −30° | 0.00 |
| `gug_jaws` | link | 0.70 | 0.50 | 0.55 | 0° to 0° | 0.20 |

Reach and radius are the data’s; the game multiplies them by k = 3.0 (the talons reach 4.2 m, the fists land 2.25 m
wide) and travel by √k. Height is a share of the body’s, held to 0.3–1.3 m.

## Invented, fitting

The tale’s gug fights ghasts with its mouth and is mauled by them; the paws’ blows are what such paws do. The thrown stone
is from the stone circles they reared; the grimace on the mind is the tale’s speech by facial expression made a blow.
Grabbing and biting keeps the existing `seize` job.

## Page and paint

A greater enemy is a standard body (§13): one 256 px page. Paint the fur a deep brown-black, the
palms and pads grey-pink, the talons horn-yellow, the eyes a wet pink, the fangs yellow, the inside of the long mouth dark
red.

Draft Tripo prompt for the gug

> One gigantic hairy black-furred humanoid giant, standing upright, a huge round head large as a barrel, two pink eyes
> jutting out from the sides of the head under bony brow ridges overgrown with coarse hair, a mouth that runs vertically
> from the top of the head to the chin, closed. Long heavy arms ending at the elbow. Neutral standing pose. No clothing
> or base.
>
> Parts: one short black-furred forearm ending in a broad paw with formidable talons, made to be used four times (two to
> an arm); one vertical mouth, open, with great yellow fangs.
