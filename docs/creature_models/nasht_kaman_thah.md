# 87. Nasht and Kaman-Thah

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `nasht_kaman_thah` · ally · `ally` · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) opens with them. They
are “the bearded priests Nasht and Kaman-Thah, whose cavern-temple with its pillar of flame lies not far from the gates
of the waking world”. Carter “descended the seventy steps to the cavern of flame and talked of this design” to them.
“And the priests shook their pshent-bearing heads and vowed it would be the death of his soul.” They tell him “that not
only had no man ever been to unknown Kadath, but no man had ever suspected in what part of space it may lie”. Even an
army of ghouls would rather go the long way round than “pass the priests Nasht and Kaman-Thah in the cavern of flame”.

| The tale says | The sprite says | The model does |
|---|---|---|
| Two priests, always named together | Two robed men side by side, one cream, one brown | **Keep both, in one file**, the cream one Nasht, the brown Kaman-Thah. |
| “Bearded” | Grey beards | Keep. Nasht’s long and white, Kaman-Thah’s short and iron-grey. |
| “Pshent-bearing heads” | Hoods | **The hoods go and each wears the pshent**, the double crown: the tall white bulb set in the red cap with its high back and its curl. |
| The “pillar of flame” | — | The pillar answers them. Its fire is what they strike with; they have no staff and no torch. |

## Body and motion

**H / R / aim** 2.160 / 0.480 / 1.296 m, the pshents’ 0.35 m included: two men of 1.8 m. 1,200 HP, 120 poise, damage 26,
speed 2.6 m/s, no blood. The capsule is one man wide; they stand shoulder to shoulder, half a step apart front to back,
each a little to his side of the middle, as the sprite has them. About 90 bones: two spines, four arms with hands, four
robe chains each, two beards, two pshents on their heads. Connect `nasht`, `kaman`, `palmNasht`, `palms`.

They are never in step. One listens while the other speaks; both shake their heads, one just after the other: that is
the idle, and it is the tale’s. They walk slowly, robes to the ground, hands in their sleeves, and take them out only to
work. The turn passes through both, the inner one first. The step (`nasht_step`) folds them into one upright tongue of
fire and opens them out of another. Neither falls alone: struck down, one kneels, the other kneels to him, and the flame
takes both.

Field note today: “priests of Ulthar's Temple of the Elder Ones, who know the way to the Onyx Castle and will say if
asked politely”. That is another temple (Atal’s, in Ulthar), and they say the opposite. Proposed: *Nasht and Kaman-Thah,
the bearded priests of the cavern of flame, at the foot of the seventy steps. They will tell you that no man knows where
unknown Kadath lies, and that to look for it will be the death of your soul.* Their spoken and recorded lines are not
touched.

The game’s figure for the talk (`render/npcFigures.ts`, a staff) goes when the model stands there.

## What they must not be taken for

- **Nyarlathotep** (§82): “crowned with a golden pshent that glowed with inherent light”. Phase 20 gives him the one lit
  double crown in the game, and it must stay the only one. The priests’ are cloth and leather, dull white and brick red,
  worn soft at the edge, never gold and never lit.
- **The Ancient Ones** (§78): mitres, pale swathings, no faces, sceptres. **’Umr at-Tawil** and **the High Priest**:
  covered. The priests’ faces are bare, brown, lined and kind.
- **The Daemon Pipers** (§79), the other two-in-one body, stand one behind the other. These stand side by side.

## Proposed §10 attacks

They strike with nothing in their hands and never close. Five attacks, no blow of the body and no chain: the written
exception, since they are priests, hold off at 5–10 m, and the tale gives them a fire and no weapon.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `nasht_flame` · projectile | 44/1/36 | 0.90 | `nasht` opens a hand and a tongue of the pillar’s flame goes from `palmNasht`, unhurried. |
| `nasht_pillar` · great_mark | 48/1/40 | 0.75 | `kaman` lifts both arms and a pillar of flame stands up where the enemy is. |
| `nasht_ward` · aoe_ring | 38/6/34 | 0.90 | They turn back to back and lower their hands, and a ring of low fire opens round them. For whatever has come too near. |
| `nasht_palms` · wind_push | 40/8/30 | 0.40 | Four palms come up together, `palms`, and what is before them is put gently back, as they would turn a dreamer round. |
| `nasht_step` · teleport | 24/1/22 | 0.00 | The flame takes them and sets them down behind the one they walk with, as today (`allyTrail.ts`). |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `nasht_ward` | 0–2.2 | 0.00 | 1.90 | 0.40 | 180° to −180° | — |
| `nasht_palms` | 0–4 | 2.00 | 1.00 | 0.60 | 45° to −45° | — |

The data’s own reach; the game scales it by `k`. `nasht_flame` picks 2.8–18, 10 m/s, radius 0.36; `nasht_pillar` picks
2.8–16, 1 mark under the target, radius 1.2, falling 44 frames after; `nasht_palms` picks 0–4, push 3 m; `nasht_step`
picks 6–30. `k` is 1.137. The mark look `flame` exists. `allyTrail.ts` asks for a move named `teleport`; it must ask for
a move whose base is, or they will no longer step after the investigator down the stairs (`tests/cavernPriests.test.ts`,
`tests/slumberRealm.test.ts`).

## Invented, fitting

Which is which, their ages and the cut of their robes. That the pillar’s fire obeys them. That they fight at all.

## Page and paint

Standard budget for the pair: 5,000 / 2,500 / 1,150 triangles, one 256 px page. The two robes share their weave and
differ in dye. Undyed wool and walnut brown, hems singed. If two faces will not hold on 256 px, I will show it and ask
for 512. Two Tripo bodies and one pshent, laid twice.

Studied for the crown: the [drawing](https://en.wikipedia.org/wiki/Pschent) of the pshent’s two parts, and the granite
head of Amenhotep III there, for how it sits on a brow.

Draft Tripo prompts

> *Nasht.* One old priest seen whole from the front, long white beard, lined brown face, kind and grave, bald under a
> close cloth, long plain undyed cream wool robe to the ground with wide sleeves, hands open at his sides, sandals.
> Realistic. No hood, no staff, no jewellery, no crown, no base.

> *Kaman-Thah.* The same, a stouter man, short iron-grey beard, a walnut-brown robe.

> *The pshent.* One ancient Egyptian double crown alone, a tall white bulb set inside a red cap with a high straight
> back and a thin curl in front, dull painted leather, worn edges. No gold, no cobra, no head, no base.
