# 43. The Beast in the Cave

[Phase 15 review](../CREATURE_REVIEWS.md#phase-15-decisions) · `beast_in_the_cave` · lesser · `ambusher` · built (Phase 15b)

[The Beast in the Cave](https://www.hplovecraft.com/writings/texts/fiction/bc.aspx) gives the crucial constraint.
“The hands or feet were not prehensile”. It moves on “sometimes all four, and on other occasions but two”.
The man throws the stones **at** it. The Beast does not return them.

| The tale says | The sprite says | The model does |
|---|---|---|
| Snow-white skin and hair, thin on the body, falling over the shoulders, hairy face and distinct nose | Pale crouching man with a ragged wrap and a heavy curtain of hair. Frames 873, 890, 884, 890m, 880, 881. | Shoulder-length, broken white locks with delayed motion. The broad bare back stays visible. Deep black, irisless eyes. Retain the plain wrap. |
| Uneven four-foot tread, sometimes upright, no grasp | The attack rises with fingers spread. | Rise briefly through the charge and recoil. Catch with the crook of the arm against the chest. The fingers stay open. |

## Body and motion

**H / R / aim** 1.700 / 0.440 / 1.020 m. 160 HP, 34 poise, damage 22, speed 3.8 m/s, aura 0.2, sanity damage 2.
Keep the crown below 1.70 m even on two feet by keeping the knees bent. Check the chest under the lock in the low pose.
Use independent palm and sole contacts on the Yoth steps and a four-contact scramble with one delayed forearm.
The waiting pose listens with a tilted head. Part the hair above the eyes when it springs. The lips try to form a sound
as it rolls over in death. Keep the recorded voice and the field note’s human recognition. Neck, arms and thighs can
sever on death. Red blood.

## Proposed §10 attacks

Far bracket 2–8 m. Total power **5.40**. The first ranged attack uses the impulse of a two-hand landing, the second the
uncanny sounds of a human throat. Neither needs a grip.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `cave_chop` · bite | 19/5/22 | 0.80 | The head tilts sharply left and the `jaw` closes through a little ivory notch with a snap. Guard. |
| `cave_pin` · grab | 35/6/39 | 1.25 | `armL` opens away from the ribs with a breath and a hollow hook. Slip the unblockable elbow pin. |
| `cave_stumble` · combo | 22/5/7 | 0.65 | `handR` slaps low through a dust line. Listen for the uneven second step. |
| `cave_stumble_2` · combo_2 | 16/5/8 | 0.70 | `armL` brushes back with a scrape and a pale rising arc. Wait for the rise. |
| `cave_stumble_3` · combo_3 | 32/6/38 | 1.40 | `shoulderR` drops with a grunt and a wide fan. Roll across the fall. |
| `cave_echo` · quake | 49/1/42 | 0.60 | The body stands for two steps. A hollow double crack on landing sends a thin dust ring (8 m/s, 0.60 m wide, 8 m reach) from the palms. Roll into it. |
| `cave_voice` · roar | 58/18/39 | mind 0.50 | `jaw` works silently after a drawn breath. A broken note from `mouth` and a faltering ring warn of the cry. Back away. |

### First contact targets

For the grey body, before size scaling. Distances are metres, height is a fraction of attack height and angles
are degrees, positive to the attacker’s right. A link has no independent selection bracket. Check the entire path
against the posed part before fixing the final reach.

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `cave_chop` | 0–2 | 1.02 | 0.36 | 0.45 | -42° to 5° | 0.32 |
| `cave_pin` | 0–2.2 | 1.08 | 0.51 | 0.55 | -55° to 10° | 0.37 |
| `cave_stumble` | 0–2.3 | 1.12 | 0.40 | 0.30 | 55° to -32° | 0.48 |
| `cave_stumble_2` | link | 1.06 | 0.36 | 0.58 | -70° to 45° | 0.30 |
| `cave_stumble_3` | link | 1.14 | 0.66 | 0.46 | 10° to -10° | 0.80 |

## Invented, fitting

The elbow pin preserves the grab’s job. A pressure wave from a fall is an interpretation in the confined cave.
The last utterance inspires the cry. Leave the words indistinct and give the death its own softer motion. No thrown
rock, new weapon or articulated grasp.

## Page and paint

On the 256 px page separate the cold white hair from the warmer white skin by shadow under the locks.
Leave room for the black eyes and the turn of the lower lip. Test the face by lantern light before lightening
the back. Fit the longest locks in separate strips that swing clear of the palms.

Draft Tripo prompt for the body

> One adult cave dweller with a recognisably human face, distinct nose, deep black eyes and long white hair
> falling over the shoulders. Snow-white skin with sparse fine hair, plain ragged wrap at the hips. Hunch
> forward on bent legs, both long arms reaching down clear of the knees. Open flat hands. No weapon or base.

## Built (Phase 15b, 2026-12-18)

Built and drawn under `?models` and `?spawn=beast_in_the_cave`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px
page), 29 bones, 17 clips. The open-handed Beast (decided 3): the Tripo HD body below, rigged by Tripo as a biped, with our jaw
and clips (`beast_in_the_cave.py`, `_clips`, `_blows`, `_fall`, `_paint`). Carried crouched on bent knees, the head lifted and
tilted to listen; the hands never close. It walks unevenly, a long step and a short; its run is the sheet's four-contact scramble: bent
low, the open palms set flat on the ground in turn and bearing it, each palm and each sole its own contact, the left palm a
beat late. The pin is the crook of the left elbow (`cave_pin`); `cave_stumble_3`'s performer is the right upper arm (`armR`),
the shoulder dropped through it. It dies rolling onto its back, the lips trying twice. Severed: the head, the arms, the hands
at the wrist and the thighs, on the killing cut. `check.py` is clean.

### Tripo

Two generations of five. `a1` (task `01a2878b-98d3-7609-80fe-adec46be2039`) wore a garment over the torso. **Built:
`s15-beast_in_the_cave-a2-20261218`**, task `01a28790-f440-712b-ab08-91fef9a870a9`, model
`01a28792-536b-7b94-9b4f-22f1ab9c415d` (`hd`, `v3.5-20261108`, textured), rigged as a biped (task
`01a2879f-2be3-79f0-9b83-b519655252cc`, model `01a287a0-e9ef-76e8-a14b-5943695912b5`).

> The Beast in the Cave from H. P. Lovecraft's "The Beast in the Cave", full body, facing straight ahead in a neutral stance,
> arms held away from the body. One adult cave dweller, a lost man changed by the dark: a recognisably human face with a
> distinct nose, deep black irisless eyes with no glow, sparse fine white hair on the face, and long broken snow-white hair
> falling over the shoulders and back. Snow-white skin; the chest, belly, back and arms are completely bare, lean and ribbed.
> Only a short ragged loincloth wrapped around the hips, nothing above the waist. Standing hunched forward on deeply bent
> knees, both long arms hanging down clear of the knees, open flat hands with the fingers spread. Bare feet flat and apart.
> Grim realistic cosmic horror, not cartoon. No weapon, tools or base.

Negative prompt: `shirt, tunic, vest, apron, robe, clothing on chest, clothing above the waist, weapon, club, rock in hand, fist, glowing eyes, red eyes, fangs, claws, horns, tail, fur coat, armour, stone base, pedestal, cartoon, cute, zombie gore`

## Proof sheets (`tools/creature_shots.mjs`)

- [beast_in_the_cave_turn_moon.png](beast_in_the_cave_turn_moon.png)
- [beast_in_the_cave_strike.png](beast_in_the_cave_strike.png) (`cave_pin`)
- [beast_in_the_cave_run.png](beast_in_the_cave_run.png) (`clip run --view left`, frames 0 to 38: the scramble on palms and soles)

## Its own texture again (2026-12-24)

At the author's word (2026-12-24) the page is Tripo's own texture (`beast_in_the_cave_paint.py`, `tripo_page.worn`): the long snow-white hair lock by
lock, the wrinkled skin under it, the claws. Its light is evened and held at .35: it burned to a lamp before, by moon and lantern. Put right by
the sheet's words, "the cold white hair from the warmer white skin": the hair goes to a cold white and the skin to a warm one. Painted
still: the eyes, jetty black with no iris, and no light in them.
