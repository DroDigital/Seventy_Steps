# 57. Gnorri

[Phase 16 review](../CREATURE_REVIEWS.md#phase-16-decisions) · `gnorri` · lesser · `skirmisher` · design for review

The Dream-Quest names Ilek-Vad but not the Gnorri; [Through the Gates of the Silver
Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx) has them in one phrase: Ilek-Vad, “that fabulous town of
turrets atop the hollow cliffs of glass overlooking the twilight sea wherein the bearded and finny Gnorri build their
singular labyrinths.” Bearded, finny, sea-dwelling builders of labyrinths: that is all.

| The tale says | The sprite says | The model does |
|---|---|---|
| Finny | A hulking teal-green brute with a crest and fins, a pale bony face-plate. Frames 469, 486, 480, 486m, 476, 477. | Keep the hulking build, the crest and the pale face-plate. Fins on the crest, the forearms and the back, as one Tripo part each. |
| Bearded | Three hanging tentacles | The sprite’s three hanging strands become the beard: wet locks below the jaw, one Tripo part that sways. |
| They build labyrinths in the twilight sea | — | Big hands for setting stone; a body that walks heavily on land. |

## Body and motion

**H / R / aim** 1.700 / 0.440 / 1.020 m. 140 HP, 30 poise, damage 18, speed 3.4 m/s, aura 0.2, sanity damage 1.
A heavy biped, stooped, with long arms. Out of the water it walks with a sea-thing’s rolling weight and drips. At rest
the fins open and close and the beard sways. The turn is two heavy steps. Cap the neck and forearms for a killing cut
(`gore.ts`: sever, ichor). On death it sinks to its knees and falls forward. Current note: “dislike the sun” has no
source. Proposed: *The bearded and finny Gnorri build their singular labyrinths in the twilight sea under the glass
cliffs of Ilek-Vad. The ones that wander ashore want something.* (The last sentence is the game’s.)

## Proposed §10 attacks

Far bracket 3–10 m. Total power **4.80**. A builder’s blows: fins, fists that set stone, the brine it carries ashore and
a stone of its labyrinth.

| Move and base | Frames | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `gnorri_fin` · sweep | 22/6/22 | 0.75 | The fin of `forearmR` cuts across from its right. Guard. |
| `gnorri_set` · slam | 40/5/34 | 1.10 | Both `fists` lift together and come down as if setting a block. Roll aside while they rise. |
| `gnorri_surge` · lunge | 34/14/34 | 0.60 | It drives forward 3.3 m, `shoulders` low, with a sea’s weight. Roll aside on the lean. |
| `gnorri_build` · combo | 24/6/8 | 0.50 | `handR` slaps a stone in place… |
| `gnorri_build_2` · combo_2 | 18/6/10 | 0.50 | …`handL` another… |
| `gnorri_build_3` · combo_3 | 40/6/38 | 0.90 | …and both `fists` drive it home. Guard twice and roll the last. |
| `gnorri_brine` · spit | 44/1/36 | 0.25 | The `head` throws back and spews brine (9 m/s) that lies in a slick (radius 1.4, 4 s). Leave the slick. |
| `gnorri_stone` · projectile | 50/1/40 | 0.20 | The `arms` heave a stone of the labyrinth flat from `handR` (9 m/s, radius 0.34). Step aside on the heave. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `gnorri_fin` | 0–2.2 | 1.35 | 0.45 | 0.60 | 80° to −40° | 0.00 |
| `gnorri_set` | 0–2 | 1.40 | 0.75 | 0.35 | 0° to 0° | 0.40 |
| `gnorri_surge` | 2–5.5 | 1.20 | 0.55 | 0.60 | 30° to −30° | 3.30 |
| `gnorri_build` | 0–3 | 1.20 | 0.50 | 0.50 | 30° to −30° | 1.60 |
| `gnorri_build_2` | link | 1.20 | 0.50 | 0.50 | −30° to 30° | 0.40 |
| `gnorri_build_3` | link | 1.25 | 0.85 | 0.30 | 0° to 0° | 0.80 |

## Invented, fitting

The tale gives the Gnorri no deeds but their building. Every blow is read from “finny” and “build their singular
labyrinths”: the fin cut, the setting slam, the building chain and the thrown stone. The brine spit keeps the existing
`spit` job and its bubbles (`shotForms.ts`). The crest and face-plate are the sprite’s.

## Page and paint

On the 256 px page paint the hide a deep sea teal going olive on the back, the fins thin and paler at the edges, the
face-plate bone-white and worn, the beard a darker wet green-black.

Draft Tripo prompt for the gnorri

> One hulking stooped sea creature standing on two legs, deep teal-green wet skin, a low finned crest along the head,
> a pale bony plate over the face, small dark eyes, long heavy arms with big four-fingered hands, a broad back. Neutral
> standing pose, arms slightly away from the body, hands open. No clothing, tools or base.
>
> Parts: one dorsal fin; one forearm fin; one beard of wet hanging strands.
