# 46. Yig, Father of Serpents

[Phase 15 attack review](../CREATURE_REVIEWS.md#46-yig) · `yig` · great old one · design for review

[The Curse of Yig](https://www.hplovecraft.com/writings/texts/fiction/cy.aspx) calls him the “half-human father of serpents”
and gives him a “relentless devotion to his children”. In [The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx)
the idols include “the serpent Yig”. The story’s individual in the asylum is a separate subject. Do not copy its anatomy.

| The tale says | The sprite says | The model does |
|---|---|---|
| Half-human, a serpent god | Large ochre serpent with a heavy brow, long fangs and pale belly. Frames 2249, 2262, 2258, 2262m, 2254, 2255. | Keep one continuous coil. Give the raised head forward-looking eyes, a high human brow and cheek planes above the hinged snake jaw. Hold the upper neck upright as if listening. |
| Protects his children | Short tail raised beside the body | The outer turn of the coil opens on the call. A [brood](child_of_yig.md) can be seen as it answers. The call adds no teeth to the father’s hitbox. |

## Body, contact and motion

**H / R / aim** 4.500 / 1.500 / 1.800 m. Serpent scale 6 gives attack height 3.000 m and `k` 1.579.
4,300 HP, 1,200 poise, damage 50, speed 4 m/s, aura 5, sanity damage 12. Keep the existing field note.

Fit the head against a generated study, then sweep the scales along a continuous spine with a pale underside and
irregular dark saddles. Keep the jaw and fangs separate, the inside turn low and the outer turn free to move. The
contact chain runs from `coil` through `neck` to `jaw` and `fang`. Mark `mouth` for both casts. The opposite end
needs `tail` and `rattle`. Check a full turn at the Serpent Mound wall, both directions of the double sweep and the
jaw passing the lower coil. Mute foot contacts. In motion keep one loop bearing weight while the other feeds forward.
On a killing cut allow a capped tail section with red blood. Keep the neck intact for the authored fall.

## Shots and phases

- `cutscenesBoss.ts` gives 3.6 / 3.0 / 2.6 s. Grass and tail lead the 0.2 s rattle. Raise the head on the 1.4 s hiss.
  Keep both eyes inside the second shot as the rattle returns at 3.8 s. The name lands at 5.8 s.
- At half health recoil into a low open coil, freeing the tail for the faster slide. A called brood only appears on
  `summon`. The phase change itself produces none.
- `cutscenesFall.ts` gives 3.6 / 2.0 / 1.6 s. Slack first at the head, then down the spine. Keep the rattle at 0.5 s
  and the hiss at 1.4 s in the first shot. `bossDeathsDeep.ts` moves him away, ripples the body and sheds pale skin
  into the grass. Leave the grass still at the 3.8 s caption.

## Invented, fitting

The human planes are an interpretation of “half-human”. The alternative is a human upper trunk on the coil,
which obscures the line from fangs to ground in the low shot. The venom lob and drifting poison are existing game
attacks. Show them as a bite’s venom projected and sprayed from the mouth, with the rattle giving warning. The
story’s transformation curse needs no extra status effect.

## Page and paint

Reserve adjoining strips of the 1024 px page for ochre saddles and the pale ventral plates, wrapping
at the inside of the turn. Keep a separate patch for the brow and the shadow above each fang. Give the
throat a slow swallow at rest and let the tail settle late. Fit the fangs, forked tongue, spine and rattle
separately. Check the brow in the second arrival shot before committing to the head.

Draft Tripo prompt for the head study

> One great ochre serpent head and the top of an upright scaly neck. Heavy high brow, forward-looking eyes
> and a restrained suggestion of human cheek planes above a long hinged snake jaw. Pale throat plates,
> darker irregular saddles at the nape, mouth slightly open. No torso, arms, crown, ornaments or base.
