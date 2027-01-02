# 61. Shantak

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `shantak` · greater · `flyer_swoop` · built (Phase 16b)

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
| Winged and whirring; rime and nitre on the wings | Huge wings | Two broad ragged wings, generated with the body and grown in code to some seven metres across, rimed white along the arm and the leading edge with frost and nitre. |
| Leering; tittering; screaming | — | The long face leers: the lips’ corners are bones of their own, drawn up off the yellow teeth on the side it looks to. Its cries are a titter and a scream. |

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
| `shantak_stoop` · dive | 34/10/42 | 1.00 | From the hover it stoops 8.5 m onto you (6.5 in the data), `feet` first, the toes spread. Roll out from under the shadow. |
| `shantak_skim` · charge | 32/16/38 | 0.80 | A low skimming rush of 11 m (8.5 in the data), `chest` first, wings whirring. Roll aside as it drops its head. |
| `shantak_toss` · combo | 22/6/8 | 0.20 | The `head` tosses one way… |
| `shantak_toss_2` · combo_2 | 16/6/10 | 0.20 | …and back… |
| `shantak_toss_3` · combo_3 | 32/6/40 | 0.30 | …and the `jaws` bite. Guard twice and roll the bite. |
| `shantak_scream` · roar | 50/40/34 | 0 | The `head` lifts and it screams from the `mouth` (mind 0.60). Close in or break its sight. |
| `shantak_nitre` · projectile_fan | 48/1/42 | 0.10 | The `wings` are clapped together before it, and three shards of rime and nitre leave the `wingtips` where they crack one on the other (`at`: 2.80 m up, 2.44 m ahead), in a 40° fan (9 m/s, radius 0.24 in the data, 0.31 in the game). Step between them. |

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

Pick is in the game’s metres (the data hold it divided by k = 1.69). Reach, radius and travel are the data’s: the game multiplies
reach and radius by k and travel by √k, and holds a sphere’s middle no higher than 1.30 m, a man’s breast (the height column is a
share of the body’s: every blow here stands at that 1.30 m, the stoop at 1.29).

## Invented, fitting

The tale’s shantaks carry, encircle and bear Carter away; they do not strike. The blows are a horse-headed flyer’s: bite,
buffet, stoop and skim, and the tossing head. The scream is the tale’s (“fly screaming”); the shards of rime are its wings’
“rime and nitre” made a far blow. The feet are not described: plain scaled bird’s feet, three toes ahead and one behind, their
tips blunt horn. So are the bat’s make of its wings (an arm, a forearm, four fingers of web and a sail along the flank) and the
clap that shakes the rime loose; the head that goes from side to side aloft, is cocked, leers and once in a round titters; the
wings folded up behind it as it stands; and how it falls. The game’s light still drives it off (`weak: light`).

## Page and paint

A greater enemy is a standard body (§13): one 256 px page. The scales are a dull slate-black with a grey-green sheen, darker in
their gaps; the horse’s face a darker grey, bare of scales; the teeth yellow, the mouth a dark red; the eyes dark, a cold glint in
each (lit of itself a little, so the leer is seen out of the dark); the webs near black, thin and paler where they stretch, flecked
with ice; the arms and the leading edges of the wings under a white crust of rime, broken where the scales show through.
(So it was first painted, on a page since replaced: the last section.)

## Built (Phase 16b, 2026-12-21)

Built and drawn from its own bytes (below): the standard budget (5,000 / 2,500 / 1,150 triangles, one 256 px page, 19 texels to
the metre on a body this large, 54 on the head), 60 bones, 20 clips, 725 KB. The Tripo body below, whole, on our own
skeleton (`shantak.py`, `_rig`, `_body`, `_paint`, `_solve`, `_kit`, `_ground`, `_clips`, `_blows`, `_far`, `_fall`): the trunk in
three, the neck in four, the head with its jaw, its lips’ corners and its ears; each wing a shoulder blade, an arm, a forearm, four
fingers of two joints and the sail along the flank; each leg a thigh, a shin, a shank, the foot and four toes; the tail in six. It
was made 4.2 m across, a bird’s wings on a body heavier than any bird’s, so each wing is grown in code about its root, eased in over
the shoulder: 7.1 m across with the wings open as made, 8.5 m at the widest of a beat, 3.4 m with them folded; the crown at 3.22 m.

It has no `fliesIn`, so the game holds it 2.5 m up always and plays `fly` in place of standing, going and turning. The body hangs
1.95 m under the point held (`HANG`): its feet some 0.4 m off the ground, its breast at a man’s height (1.75 m), its head over him,
so that the jaws, the feet, the breast and the wings come honestly to the blows’ spheres.

- `fly`: four heavy uneven beats a round, no two as deep; each throws the whole body up and lets it drop. The neck gives the other
  way to keep the head where it looks, the legs swing late, one after the other, the tail trails; it banks a little from wing to
  wing, looks to one side and then to the other, cocks its head, leers, and titters once.
- `idle`, `walk`, `run`, `turn`: true clips of the ground (feet planted, no slide), for a body the game sets down: it never does
  today. It stands tall with its wings folded up behind it like a gargoyle’s and hitches them; it goes with a great bird’s high step,
  its head left behind and thrust on; it runs with its wings half open and beating; it turns in two steps.
- The blows are timed to the beat, which never stops: what strikes falls where the wings drive it. `shantak_bite` draws the
  neck up and back, the head lifting as its jaws come open, and snaps down and across; `shantak_buffet` rears, its webs shivering,
  and beats both wings down before it, thrown up by its own stroke (the webs’ tips go 13 cm into the ground for three frames);
  `shantak_stoop` climbs on a hard beat, tips back and drops with both soles before it, toes spread, and clenches them;
  `shantak_skim` goes low, neck stretched out, on short quick beats, and brakes on spread wings; `shantak_toss` flings the long head
  round to its left, `_2` back to its right, `_3` bows and bites, and titters at him; `shantak_scream` draws its breath with its chin
  on its breast and flings the head out, all of it shaking, turning the sound from side to side; `shantak_nitre` holds the wings
  high, shivering, and claps them together (the crust has a dull frost-blue of its own, `data/shotForms.ts` `hues`: in the wings'
  near-white the realm's light turned it to cream).
- `stagger` (borrowed by `guardBreak` and `parried`): thrown up and off its beat, it drops half a metre below its height and catches
  itself on one hard stroke. Four flinches, each knocked its own way. `death`: the wings are flung up by the air as they stop, it
  rolls and comes down the whole way to the ground, breast first, and lies with its left wing open wide, the right crumpled up
  beside it, its neck stretched out and its head on its cheek.

Severed: the neck, the head and the wings’ roots, each on the killing cut. `check.py` is clean. The wings are named soft
(`SOFT_PARTS`): folded, a web lies on itself between two fingers, as a bat’s does. `tools/creature_shots.mjs` takes a body’s brain
away, and with it the hover: photographs must keep it.

### Tripo

One generation of five. **Built: `s16b-shantak-a1-20261221`**, task `01a29a5e-d33a-7ea1-b801-17eab24120af`, model
`01a29a60-98f5-7b87-9cc7-6865e0f1aa26` (text to model, `hd`, `v3.5-20261108`, textured), export
`01a29a63-1308-7b1e-87ae-dd45e733b0f6`: 985,413 points, 1,897,432 triangles, a 2048 px texture. Kept at the first take: a horse’s
profile and ears, the leer, the bared yellow teeth, rime on the wings. None was refused.

> A shantak from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, standing on the ground facing straight ahead,
> symmetric, both wings spread wide open to the left and the right, flat and clear of the body. One huge scaly winged nightmare,
> larger than an elephant: a long, bony, hairless, scaled HORSE'S HEAD on a long thick scaled neck, held straight forward, its lips
> drawn back in a leer from long yellow horse's teeth, the jaws a little open; dark leering eyes with no glow; a heavy,
> deep-chested, scaled body like a giant bird's; two thick scaled legs set apart on broad plain bird's feet; a short thick scaled
> tail. The two broad wings are leathery and covered with scales, with no feathers, and their leading edges are crusted with white
> frost and nitre. Dull slate-black scales with a faint grey-green sheen, the horse's face darker. Grim realistic cosmic horror, not
> cartoon. No rider, no saddle, no base.

Negative prompt: `feathers, bird head, beak, dragon head, horns, mane, hair, fur, ears like a dog, four legs, front legs, arms, hands, folded wings, rider, saddle, reins, glowing eyes, stone base, pedestal, cartoon, cute, toy, pony, unicorn, pegasus`

## Proof

Drawn from the built bytes’ own mesh, page and clips, not in the game. The line is the ground; the red rings are the game’s hit
spheres on their active frames, the yellow one the place the shards leave.

- [shantak_blockout.png](shantak_blockout.png) (standing, and aloft, a man of 1.75 m beside it)
- [shantak_clips.png](shantak_clips.png) (`fly` twice over; idle, walk, run, turn; the flinches and the stagger; the scream; the death)
- [shantak_blows.png](shantak_blows.png) (bite, buffet, stoop, skim, the three tosses, nitre)

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down. In the game it lost highlights or detail by it, as did those the
author asked to have back (docs/DECISIONS.md, that day, "The highlights stay"), and this page was put back as it was.

## Its weight and its sounds (2026-12-24)

Of its 9 blows (each phase's taken apart), 9 were quicker than a body of 3.2 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `shantak_skim`
lands on frame 86 (was 32), `shantak_stoop` lands on frame 80 (was 34), `shantak_toss_3` lands on frame 67 (was 32).

Heard: a titter like the scratching of ground glass, and wings larger than any bird's, beating slowly. It strikes from the air,
and only what does reach the ground is heard there.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`shantak`, 2048 px a side), on one sheet of 3072 × 2048: 246 texels to
the metre where the baked page had 24. The few triangles that no cut could put right, 8 % of its surface, wear a picture sampled anew from the original's own
colours (`shantak_laid.jpg`). Cut along the picture's islands, its three levels have 16,443 / 7,656 / 4,110 triangles (they had 5,000 / 2,500 / 1,150); shape,
bones, clips and hurt shapes are as they were. The file is 1,534 kB (was 732). Put right on the generator's own picture, at its full size and no further than
this (`tools/creatures/mends/shantak.py`): “a noxious horde of leering shantaks to whose wings still clung the rime and nitre of the nether pits” (The
Dream-Quest of Unknown Kadath): rime lies along the wings' leading edges, before and behind, where the generator had made a few white flecks at the torn hem;
and for the leer, whose eyes had come a dull olive, the sockets and the balls go dark with a small cold light caught in each.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Two things are mended. “a noxious horde of leering shantaks to whose wings still clung the rime and nitre of the nether pits” (The Dream-Quest of Unknown
Kadath): of it the generator made a few white flecks at the torn hem. It lies now where frost gathers, along the arm, over the wrist and down the leading
finger, before and behind; its lower edge runs out in points. It is the glazed white of an albino penguin's breast. And “leering shantaks”: its eyes came a
dull olive, no lighter and no darker than the face, and no leer was seen. The sockets and the balls go dark, and a small cold light is caught in each.

That glint alone is lit of itself. Its eyes also throw back the lantern, as a horse's do (2027-01-01, docs/EYES.md). Nothing else its painter laid is still
seen: the hide, the webs and the yellow teeth are the generator's own.
