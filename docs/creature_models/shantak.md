# 61. Shantak

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `shantak` · greater · `flyer_swoop` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): “Winged and whirring, those
forms grew larger each moment … They were not any birds or bats known elsewhere on earth or in dreamland, for they were larger
than elephants and had heads like a horse’s.” A slant-eyed trader leads “a noxious horde of leering shantaks to whose wings
still clung the rime and nitre of the nether pits”; they are “hippocephalic winged nightmares”, “titan gargoyles”, “the scaly
horror”, and the one Carter rides goes “tittering hilariously”. They “build nests on the ledges half way up” the peaks
between Leng and Inganok, and “fly screaming from the black burrows” there; the ghouls learn “of the fear of shantaks for
night-gaunts”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Larger than elephants; a horse’s head; scaly | A black-grey scaly bird with a horse-like head and huge wings. Frames 1194, 1211, 1205, 1211m, 1201, 1202. | Keep the sprite. A scaled body larger than an elephant, a long horse’s head on a bird’s neck, a horse’s teeth. |
| Winged and whirring; rime and nitre on the wings | Huge wings | Two broad wings, each a Tripo part, scaled as the body is, rimed white along the leading edge with frost and nitre. |
| Leering; tittering; screaming | — | The long face leers: lips drawn off the teeth. Its cries are a titter and a scream. |

## Body and motion

**H / R / aim** 3.220 / 1.150 / 1.932 m. 500 HP, 90 poise, damage 26, speed 6 m/s, aura 1, sanity damage 4; hovers at
2.5 m and keeps 3–8 m off between blows; weak to light (the game’s).
A bird’s rig with a long neck and a horse’s skull, two wing chains and two legs. Aloft it beats heavily, “whirring”; on
the ground it stands tall and folds the wings like a gargoyle. At rest it cocks the head and leers. The turn is a wing
beat aloft, two steps on the ground. Cap the neck and wings for a killing cut (`gore.ts`: sever, dark). On death it
tumbles from the air and lies with one wing open. Current note: “ridden by the Men of Leng” — in the tale a slant-eyed
trader leads them, and Carter rides one; “Light drives it off” is the game’s `weak: light`. Proposed: *Larger than
elephants, scaly, with heads like a horse’s, and the rime and nitre of the nether pits still cling to their wings. They
nest on the peaks between Leng and Inganok. They fear the night-gaunts.*

## Proposed §10 attacks

Far bracket 5.1–17 m (k 1.69). Total power **4.00**. The head, the wings, its weight in a stoop, the scream and the rime
shaken off its wings.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `shantak_bite` · bite | 20/5/22 | 0.55 | The horse’s `jaws` snap down, teeth bared. Guard. |
| `shantak_buffet` · slam | 36/6/34 | 0.85 | It rears and the `wings` beat down on you in a gust. Roll aside as they lift. |
| `shantak_stoop` · dive | 34/10/42 | 1.00 | From the hover it stoops 6.5 m onto you, `feet` first. Roll out from under the shadow. |
| `shantak_skim` · charge | 32/16/38 | 0.80 | A low skimming rush of 8.5 m, `chest` first, wings whirring. Roll aside as it drops its head. |
| `shantak_toss` · combo | 22/6/8 | 0.20 | The `head` tosses one way… |
| `shantak_toss_2` · combo_2 | 16/6/10 | 0.20 | …and back… |
| `shantak_toss_3` · combo_3 | 32/6/40 | 0.30 | …and the `jaws` bite. Guard twice and roll the bite. |
| `shantak_scream` · roar | 50/40/34 | 0 | The `head` lifts and it screams from the `mouth` (mind 0.60). Close in or break its sight. |
| `shantak_nitre` · projectile_fan | 48/1/42 | 0.10 | The `wings` snap and shake three shards of rime and nitre from the `wingtips` in a 40° fan (9 m/s, radius 0.24). Step between them. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `shantak_bite` | 0–3.05 | 1.20 | 0.40 | 0.55 | 30° to −10° | 0.50 |
| `shantak_buffet` | 0–3.73 | 1.20 | 0.85 | 0.50 | 0° to 0° | 0.00 |
| `shantak_stoop` | 3.39–15.25 | 1.00 | 0.90 | 0.40 | 0° to 0° | 6.50 |
| `shantak_skim` | 3.9–16.95 | 1.20 | 0.70 | 0.50 | 0° to 0° | 8.50 |
| `shantak_toss` | 0–4.07 | 1.30 | 0.45 | 0.60 | 50° to −20° | 0.60 |
| `shantak_toss_2` | link | 1.30 | 0.45 | 0.60 | −20° to 50° | 0.40 |
| `shantak_toss_3` | link | 1.40 | 0.70 | 0.45 | 0° to 0° | 1.20 |

Reach and radius are the data’s; the game multiplies them by k = 1.69 and travel by √k.

## Invented, fitting

The tale’s shantaks carry, encircle and bear Carter away; they do not strike. The blows are a horse-headed flyer’s: bite,
buffet, stoop and skim, and the tossing head. The scream is the tale’s (“fly screaming”); the shards of rime are its wings’
“rime and nitre” made a far blow. The feet are not described: plain scaled bird’s feet, no talons named.

## Page and paint

A greater enemy is a standard body (§13): one 256 px page. Paint the scales a dull slate-black with a grey-green sheen, the
horse’s face a darker grey, the teeth yellow, the eyes dark and leering, and the wings’ leading edges a crust of white rime.

Draft Tripo prompt for the shantak

> One huge scaly flying creature larger than an elephant, a long horse’s head on a long neck, a heavy scaled bird’s body,
> two thick scaled legs with bird’s feet, dull slate-black scales. Standing upright on the ground, head level, mouth
> closed, no wings. No rider, saddle or base.
>
> Part: one broad scaled wing, folded open, its leading edge crusted with white frost.
