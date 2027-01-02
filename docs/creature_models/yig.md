# 46. Yig, Father of Serpents

[Phase 15 attack review](../CREATURE_REVIEWS.md#46-yig) · `yig` · great old one · built (Phase 15c, 2026-12-18)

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

## Reference synthesis (2026-12-18)

The author found the first build, a coiled snake with a man's brow, incongruous and not frightening. They chose a serpent-man on
a coil with bat-like wings, overriding the review's decision 5 (no human torso). Before generating, 23 drawings of Yig by 23
artists on DeviantArt were studied (kept in the scratchpad, never committed). Among them: KingsOfEvilArt's *Yig, Father of
Serpents III*, zombiequadrille's idol, JasonEngle, Astanael, hawanja's winged serpent, calebcleveland's skull-faced *Fig. 6*,
DarkSketchbooks, EmptyEyes91's hooded altar piece, KuteynikovRoman, Beastrider9, faxtar, VoidOfAll, novablast, DaedraDagon's
*Call of Myth*, Gumzilla13 and PossessedIron. The design keeps what the strongest of them share:

- **Coil and rattle.** A man's torso rises from a heavy coil that loops round once on the ground, as in EmptyEyes91,
  DaedraDagon, DarkSketchbooks and KingsOfEvilArt. The tail ends in a rattle (Gumzilla13; the tale's rattlesnakes).
- **The torso.** Gaunt and sinewy, the shoulders broad. The pale ribbed belly plates of the coil run up the front of the
  belly and chest (DarkSketchbooks, EmptyEyes91, DaedraDagon). The back and arms are dark scaled.
- **The arms.** Long, held out from the body. The hands have long bony fingers and hooked black claws, the reaching hands of
  faxtar and Astanael.
- **The wings.** A pair of ragged bat-like wings with thick leathery membranes spread from the shoulder blades (hawanja; the
  mythos's "serpent with bat-like wings").
- **The head.** A flared cobra hood behind it (EmptyEyes91, novablast). A heavy serpent head with a man's jutting brow ridge and
  short back-swept horns (calebcleveland, VoidOfAll). The snout is lipless and skull-like, the eyes deep-set and burning amber
  (faxtar, GameOverDarkside).
- **Colour.** Dark olive-bronze with ochre diamond bands down the back, the rattlesnake of the tale; the belly plates bone-pale.
- **What makes him frightening.** He stands taller than anything in the arena, the hood flared and the wings and clawed hands
  spread wide around the player. The small serpents several artists wreathe round him are left to his summoned children.

Prompt (a4)

> Yig, the Father of Serpents, a towering horror god: a serpent-man rising upright from a thick coiled rattlesnake tail that
> loops once around him on the ground, the tail tip ending in a rattle. A gaunt, sinewy man's torso with broad shoulders, the
> belly and chest covered in pale ribbed ventral scale plates, the back and arms in dark olive-bronze scales with ochre diamond
> bands. Two long arms held out from the body, hands with long bony fingers and hooked black claws. A pair of huge ragged
> bat-like wings with thick leathery membranes spread wide from the shoulder blades. A flared cobra hood behind a heavy serpent
> head with a man's jutting brow ridge, two short back-swept horns, deep-set burning amber eyes and a skull-like lipless snout,
> the mouth closed over long fangs. Symmetrical front-facing pose, arms and wings spread. Dark, menacing, realistic.

## Built (Phase 15c, 2026-12-18; redrawn from the reference synthesis the same day)

Built and drawn under `?models` and `?spawn=yig`: the horror budget (13,944 / 7,000 / 3,508 triangles, 1024 px page), 37 bones,
21 clips. He is three generated parts and one built in code, joined in one distance field (`yig_body.py`, `tripo_field.py`):

- **The torso** is the part generated on its own (`p1` below): the hooded horned head, the plated chest and the long clawed
  arms. It is grown so the crown stands 4.4 m up (the horns' tips at 4.5 m, his capsule's height) and cut at the waist,
  above 1.5 m.
- **The wings** are cut off the back of the a4 (`yig_wings.py`): the membranes over 0.4 of its height, off its arms, without the
  lower inner corner that would hang over the rattle. Each is set behind the hood at a shoulder blade, laid back 35° and swept
  back 15° (clear of the head and the hood), and joined as a thin slab. The fingers stand 0.2 m over his 4.5 m capsule at rest
  (`model.over` 0.35).
- **The coil** is built in code below the waist: the reared trunk rising from one broad turn on the ground, round by his left,
  the front and his right and up into the tail raised behind on his right, its rattle of six rings.

The part's mouth is already open on its fangs, so there is no mouth cut: the jaw carries the lower lip, the fangs stay in the
skull, and the forked tongue lies along the floor of the mouth (`yig_pieces.py`). It is drawn out past the lips on the flick, the
hiss and the rattle's jets.

The skeleton: the trunk's three bones, the neck and the nape, the head and the jaw, the tongue's two bones, each arm's shoulder
blade, arm, forearm and hand, each wing's two bones (the arm to the knuckle, the fingers to the tip), the coil's eleven bones from
under the trunk round to the tail, the tail's three and the rattle.

At rest he sways a little on the reared trunk over the still coil. The head is held level, the wings breathe at a half fold and
the claws flex. He swallows, now and then flicks the tongue, and the tail settles after. As he sets off he unwinds: the coil
peels open from under him outward, each bone a tenth of a second after the one before it, until his lower body lies out behind
him along the ground (`SETTLE` in `yig.py`; the game's `meta.settle`). Going, it slithers as a snake's does: a wave of S-bends
runs back along it from the trunk's foot to the tail, as fast as he goes forward, so each bend bears on the ground where it lies
as he passes over it, its crests a little lifted, the rattle held clear of the ground (`trail` in `yig_clips.py`). The reared
trunk sways with the wave at its foot, the head held level over it, the wings folded back along his flanks. When he stops he
winds it back up under him in the same order. Turning on the spot he stays wound, the coil slithering round under him. The
unwound body is 7 m long behind him, outside his 1.5 m capsule: drawn, not struck.
His body was built about a trunk 0.42 m behind his capsule's middle, so the cane could not reach it from where his capsule let one
stand (2026-12-19). The whole model stands 0.55 m forward on his capsule (`SHIFT` in `yig.py`, CREATURE_MODELS §8), his look and
clips as they were; his nearest part is now 0.86 m inside the capsule's front.

His blows (every wing motion here is `yig_wingbeat.py`'s layer over the clip):
- **The fangs and the strike** lunge from the whole neck compressed. The arms are flung forward and out as he bites, and the
  wings rise spread over the windup and come down in one heavy beat on the blow.
- **The venom** is spat from the mouth 1.80 m up and 1.80 m ahead, under flared wings.
- **The coils** let the outer turn and the tail out from the front of the coil as one raised whip. It sweeps from his right
  round to his left, the coil turning under him, then back along its path, and then the neck drops for the fangs down the
  middle. Through all three the claws are drawn up and back out of the sweep and the wings stay half raised, counter-swinging
  the whip.
- **The summon** lifts the rattle high and opens the coil.
- **The slither** draws the front of the turn up and thrusts it ahead as the ram, the head folded back.
- **The rattle** buzzes before the jaw opens on the fork, the flared wings trembling with it.

At half his health he recoils into a low open coil, the tail freed and buzzing, the wings unfurling. **His arrival** (`arrive`, 456 frames, begun with the scene; remade 2026-12-23, `yig_arrive.py`): he lies under the grass, the brow
and the wings' tips in it, and only the rattle is heard; the head comes up on the hiss, then all the rest, "the undulant bulk of a gigantic
head and shoulders fumbling slowly toward her", higher than it should go and never still, the claws feeling for who is there. It finds you
and stops; the rattle begins again; and he bends down to you over his coil. He dies slack from the head down and topples forward over the coil,
the wings slumping and folding, the tail settling last.

The paint is one hide, the torso part's (`yig_paint.py`). Above the waist its own texture. Below it the coil and the tail wear
that same texture, read off its back for their upper side and off its belly plates for their under side. The wings keep the a4's
veins and folds, brought to the torso's colours. (Since 2026-12-28 they keep its colours too, and the front of the trunk is laid
otherwise: the last section.) No gore: his death is his own. `check.py` is clean.

### Tripo

Four generations of five, and one part:
- `a1` (model `01a2899c-cf28-722f-9198-b2a1a800a906`) was a plain snake's head with no brow.
- `a2` (task `01a2899e-e932-71bb-bed5-e578e61beff7`, model `01a289a0-48db-7419-b859-536f94065fd4`) was the head study of the first
  build, from the first draft prompt.
- `a3` (task `01a28a46-70d4-7425-a087-15ddc0ab7acf`, model `01a28a48-0f70-7eeb-a504-c814d3d1bc36`) came after the author's word,
  before the references were gathered: winged, with clawed arms, but its torso was a snake's neck, with no hood and no rattle.
  Kept as a fallback.
- `a4` (key `s15-yig-a4-20261218`, task `01a28a4c-d988-7899-bdcb-554d0cda2700`, model `01a28a4e-9351-79a6-92fc-0d266003948f`;
  `hd`, `v3.5-20261108`, textured) is from the a4 prompt above as written. Again a winged snake with arms, with no man's torso
  and no hood. **Its wings are built.**

Negative prompt (a4): `cartoon, cute, toy, chibi, human legs, feet, clothing, armour, jewellery, crown, staff, weapon, multiple heads, pedestal, stone base, ground, rocks, small snakes`

The torso, generated on its own (§13 of CREATURE_MODELS.md: a try and up to two retries; the first try kept). **Built:
`s15-yig-torso-p1-20261218`**, task `01a28a50-bdb4-7dc3-b796-83a930522c45`, model `01a28a52-7600-7d43-b845-e402518ace7a` (`hd`,
`v3.5-20261108`, textured). It came out as asked, the mouth open on the fangs a little against the prompt.

> The upper body of Yig, the Father of Serpents, a horror serpent-man naga god, from the waist up only, cut off flat at the waist.
> A gaunt, sinewy, muscular man's torso with broad bony shoulders and a deep chest, the belly and chest covered in pale
> bone-coloured ribbed ventral scale plates, the back, shoulders and arms in dark olive-bronze snake scales with ochre diamond
> bands. Two long arms held out from the body to the sides, hands with long bony fingers and hooked black claws. A wide flared
> cobra hood behind a heavy serpent head with a man's jutting brow ridge, two short back-swept horns, deep-set burning amber eyes
> and a skull-like lipless snout, the mouth closed over long fangs. Symmetrical front-facing pose. Dark, menacing, realistic.

Negative prompt: `wings, tail, coil, legs, feet, hips, snake neck, cartoon, cute, toy, clothing, armour, jewellery, crown, staff, weapon, multiple heads, pedestal, stone base, ground`

## Its page, tried anew and taken back (2026-12-24; overtaken by what follows)

Tripo's own texture was tried on it with the painted-in light evened and the highlights held down (docs/DECISIONS.md, that day). The author liked this page
better, for its highlights, and it was put back as it was. Leave it so.

## Its weight and its sounds (2026-12-24)

Of its 9 blows (each phase's taken apart), 6 were quicker than a body of 4.5 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed: `yig_coils_3`
lands on frame 55 (was 26), `yig_slither` lands on frame 56 (was 44), `yig_fangs` lands on frame 34 (was 33).

Heard: the rattle, first, as his warning; the coils over dry ground, drawn tight and let go; the strike.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`yig_torso`, `yig_a4`, 2048 px a side), on one sheet of 4096 ×
3816: 234 texels to the metre where the baked page had 74. The few triangles that no cut could put right, 9 % of its surface, wear a picture sampled anew from
the originals' own colours (`yig_laid.jpg`). Cut along the pictures' islands, its three levels have 28,660 / 15,923 / 7,644 triangles (they had 13,944 / 7,000
/ 3,000); shape, bones, clips and hurt shapes are as they were. The file is 3,461 kB (was 1,869). What no generator made of it, 28 % of its surface, is
painted by its painter, at the new grain and in the colours of what it joins.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

The torso and the two wings wear their own pictures, and nothing of them is mended. Painted are the coil, the tail, the rattle and the tongue: the coil and
the tail in the torso's own scales and plates, as before, the upper side laid lighter than the back it is read from, or the coil was lost on the floor.

New is the waist. The trunk is wider there than the torso that was set in it, and the torso's picture lay on it in torn ends and streaks. So it is not worn
there (`_Torso` in `yig_wear.py`, `WAIST` in `yig_paint.py`: both read the one place), and the painter runs the torso's belly plates on, whole, down into the
coil (`_plates`).

His eyes burn amber in the picture and are not lit. Seen and left: behind, the torso's lower edge still stands out over the trunk as a ledge; that is its
shape, not its picture.
