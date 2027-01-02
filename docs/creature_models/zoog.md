# 51. Zoog

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `zoog` · lesser · `skirmisher` · built (Phase 16a)

In [The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) “one sees their weird eyes
long before one can discern their small, slippery brown outlines”. The “furtive and secretive zoogs” keep the enchanted wood,
talk in a “fluttering language”, live “in burrows, but some inhabit the trunks of the great trees”, and “have also a slight
taste for meat, either physical or spiritual”. In war they plan “a series of surprise attacks, taking individual cats or
groups of cats unawares”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Small, slippery, brown; the eyes are seen first | Small orange-brown frog-like crouching thing, big amber eyes, a ridged crest, splayed fingers. Frames 296, 317, 311, 317m, 307, 308. | Keep the crouch, the big eyes and the splayed hands. Darken the hide to a wet brown so the eyes lead in the dark. They burn of themselves since 2027-01-01 (docs/EYES.md). |
| Burrows and hollow trees; furtive, quick | Crouches low | A low four-limbed scuttle; it stands on the hind legs to strike. The crest flattens as it hides and lifts as it flutters. |
| A fluttering language | — | The throat and crest quiver together on the cry. |

## Body and motion

**H / R / aim** 0.495 / 0.270 / 0.297 m. 55 HP, 12 poise, damage 10, speed 4.2 m/s, aura 0.1, sanity damage 1.
A small biped that runs on all fours: long forearms, splayed fingers, short hind legs that spring. At rest it peers,
blinks slowly and turns its head in short jerks; the crest trembles. The turn is a scuttle. Cap the neck and limbs for a
killing cut (`gore.ts`: sever, red). On death it curls on its side. The current note holds.

## Proposed §10 attacks

Far bracket 3–9 m. Total power **0.90**. Tiny blows from a furtive biter: the weight is in being several. No zoog in the
tale throws anything, so both far attacks work on the mind: the fluttering and the eyes seen first in the dark.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `zoog_nibble` · bite | 18/4/18 | 0.10 | `mouth` snaps at the ankle, a tiny brown nick and a wet tick. Guard low. |
| `zoog_pounce` · slam | 32/5/28 | 0.18 | It rises on the hind legs and drops both `hands` onto you, a splayed print. Step back as it rises. |
| `zoog_worry` · combo | 20/5/6 | 0.09 | `handR` scratches… |
| `zoog_worry_2` · combo_2 | 14/5/8 | 0.09 | …`handL` scratches… |
| `zoog_worry_3` · combo_3 | 24/5/30 | 0.16 | …then a lunge with the `mouth`. Guard the scratches, roll the bite. |
| `zoog_dart` · lunge | 24/8/30 | 0.14 | Out of the grass 2.8 m, low, mouth first. Roll aside when the crest drops. |
| `zoog_spring` · dive | 30/8/36 | 0.14 | A high spring onto you, `hands` spread, landing in a little splash of leaf litter. Roll from under it. |
| `zoog_flutter` · roar | 46/34/30 | 0 | `throat` and crest flutter in the zoogs’ speech (mind 0.50). Close in, or break its sight. |
| `zoog_eyes` · gaze | 44/20/30 | 0 | The `eyes` alone show, unblinking (mind 0.30). Look away or break the line. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `zoog_nibble` | 0–1.6 | 0.80 | 0.30 | 0.40 | 6° to −6° | 0.40 |
| `zoog_pounce` | 0–1.8 | 0.90 | 0.50 | 0.80 | 0° to 0° | 0.70 |
| `zoog_worry` | 0–2.2 | 0.85 | 0.35 | 0.45 | 50° to −50° | 0.60 |
| `zoog_worry_2` | link | 0.85 | 0.35 | 0.45 | −50° to 50° | 0.40 |
| `zoog_worry_3` | link | 0.85 | 0.40 | 0.35 | 0° to 0° | 0.90 |
| `zoog_dart` | 1.6–5 | 0.80 | 0.35 | 0.40 | 0° to 0° | 2.80 |
| `zoog_spring` | 2.1–4.6 | 0.60 | 0.55 | 0.50 | 0° to 0° | 3.20 |

The two leaps cover the gap between the reach of its hands and its 2.5–5 m holding ring, so it always has two choices.

## Invented, fitting

The scratches, the pounce and the two leaps are the small biter’s ways in, inferred from “quick, and many” and the surprise
attacks of the tale. The gaze is the game’s reading of “one sees their weird eyes long before”. The crest is the sprite’s.
A zoog may be seven attacks for so small a body; the alternative is a third §10 exception, which the test does not allow
without the author’s word (see decision 2).

## Page and paint

On the 256 px page the eyes take the brightest paint of the body, amber with a dark slit, and nothing else on the zoog
comes near their value. Paint the hide slick brown with a paler throat. Keep the fingers separate in the silhouette.

Draft Tripo prompt for the zoog

> One small slippery brown creature crouched on all fours, big round amber eyes, a low ridged crest along the head,
> long thin forearms with splayed fingers, short springing hind legs. Wet smooth skin, pale throat, closed mouth.
> Neutral crouch, head raised and alert. No clothing, tools or base.

## Built (Phase 16a, 2026-12-21)

Built and drawn under `?models` and `?spawn=zoog`: the standard budget (5,000 / 2,500 / 1,150 triangles, 256 px page), 23
bones, 19 clips. The Tripo HD body below, brought unrigged and turned to face +z; the lizard's tail it grew anyway is cut
and the rump rounded in code (`zoog_body.py`), then closed on a 4 mm grid. Our own skeleton and clips (`zoog.py`, `_body`,
`_clips`, `_blows`, `_fall`, `_paint`): the fingers and the outer toes are skinned to the hand and foot alone, so a splayed
finger never follows the forearm. At rest it peers about in small jerks, the crest trembles and the throat breathes; having
no lids, it blinks by dipping the head and laying the crest flat. It walks in a diagonal trot, runs in a frog's bound,
scuttles to turn. Its move list `zoog_nibble`, `_pounce`, `_worry`, `_worry_2`, `_worry_3`, `_dart`, `_spring`, `_flutter`,
`_eyes` is in `src/data/foeMovesLesser.ts`; its parts are named for who performs each blow (the mouth, each hand, the
throat, the head; the gaze is loosed from `eyes`). The stagger sits it back on its haunches; it dies rolling onto its left
side and curling. Severed: the head, each arm (the hand with it) and each leg, on the killing cut. The eyes are the
brightest paint of the body: a full amber over Tripo's own iris and dark slit, no light of their own (they have one since:
the last section). `check.py` is clean (the death's curled pose touches 2.1 cm, within the 2.5 allowed; guardBreak and
parried borrow the stagger, evade the run).

### Tripo

Two generations of five. **Built: `s16-zoog-a1-20261221`**, task `01a298f1-03e6-7c13-8fd2-25537aca4b02`, model
`01a298f3-0c03-74b6-b45f-bc46cfd4996c` (`hd`, `v3.5-20261108`, textured), unrigged. Set aside: a2
(`s16-zoog-a2-20261221`, task `01a298fa-ca93-71ef-8a1c-30b50c5114dc`, model `01a298fc-b16c-7532-8579-a303e3625b84`): a plain
toad, no crest, short arms.

> A zoog from H. P. Lovecraft's "The Dream-Quest of Unknown Kadath", full body, crouched low on all fours facing straight
> ahead, symmetric. One small, furtive, slippery brown creature of the enchanted wood. Big round amber eyes with dark slit
> pupils and NO glow, the largest feature of its face. A low ridged crest runs along the top of the head and down the neck.
> Long thin forearms end in long splayed separate fingers planted on the ground; short springing hind legs are folded under
> the body. Wet smooth dark brown skin, a paler throat, a small closed mouth. Head raised and alert. Grim eerie dark-fantasy
> creature, not cartoon, not cute. No clothing, tools or base.

Negative prompt: `cartoon, cute, toy, chibi, frog toy, tail, wings, fur, hair, horns, clothing, tools, weapon, glowing eyes, stone base, pedestal`

## Proof sheets (`tools/creature_shots.mjs`)

- [zoog_turn_moon.png](zoog_turn_moon.png) (front, left; back, right; the two quarters: the model left, its sprite right)
- [zoog_strike.png](zoog_strike.png) (`zoog_nibble`, `zoog_pounce`, `zoog_worry --volumes`, enlarged twice)
- [zoog_clips.png](zoog_clips.png) (`clip idle` and `clip death`, frames 0, 8, 16, 24, 32, enlarged twice)

## Its own texture again (2026-12-24; overtaken by the last section)

The page wears Tripo's own colours now, its painted-in light evened and its highlights held, laid dark so that the eyes lead: the
warty hide, the creased throat and belly. Put right: the hide goes under half of the way to a wet brown ("slippery brown"), for its
back leans to violet, and the throat is paler and less orange. Painted still: the full amber over the eyes' own iris and slit.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the picture Tripo AI made with its body, on its own unwrap and in full colour (`zoog`, 2048 px a side), on one sheet of 2048 × 2128: 2153 texels to
the metre where the baked page had 265. The few triangles that no cut could put right, 3 % of its surface, wear a picture sampled anew from the original's own
colours (`zoog_laid.jpg`). Cut along the picture's islands, its three levels have 10,274 / 3,066 / 1,356 triangles (they had 5,000 / 2,500 / 1,150); shape,
bones, clips and hurt shapes are as they were. The file is 696 kB (was 397). What no generator made of it, 2 % of its surface, is painted by its painter, at
the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full size and no further than this
(`tools/creatures/mends/zoog.py`): “one sees their weird eyes long before one can discern their small, slippery brown outlines” (The Dream-Quest of Unknown
Kadath). Its back, its flanks and its crown came a mauve grey with a white light over the brow, and were found before the eyes: they are brown, that light is
a lesser one, and the amber of the eyes is a clear one. Its wet limbs, its throat and all its warts are as they came.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

Of the painter's work only the rump is still seen, where the lizard's tail was cut away. The eyes are the generator's own, iris and dark slit, and are lit
of themselves a little; in the game they burn besides (2027-01-01, docs/EYES.md).

Seen and left: the rump is smoother and paler than the warty back above it.
