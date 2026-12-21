# 51. Zoog

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `zoog` · lesser · `skirmisher` · design for review

In [The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) “one sees their weird eyes
long before one can discern their small, slippery brown outlines”. The “furtive and secretive zoogs” keep the enchanted wood,
talk in a “fluttering language”, live “in burrows, but some inhabit the trunks of the great trees”, and “have also a slight
taste for meat, either physical or spiritual”. In war they plan “a series of surprise attacks, taking individual cats or
groups of cats unawares”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Small, slippery, brown; the eyes are seen first | Small orange-brown frog-like crouching thing, big amber eyes, a ridged crest, splayed fingers. Frames 296, 317, 311, 317m, 307, 308. | Keep the crouch, the big eyes and the splayed hands. Darken the hide to a wet brown so the eyes lead in the dark. No eye light. |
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
