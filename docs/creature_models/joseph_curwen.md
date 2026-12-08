# Joseph Curwen

Phase 10 on paper (2026-12-07; docs/CREATURE_REVIEWS.md §22): his sheet, not built. The lord of Providence, the nineteenth horror met
(`src/data/entities/named.ts`, `boss`, standing 30), fought in the laboratory at the end of Curwen's Catacombs
(`src/data/dungeonsWaking.ts`), three phases, the last with `camera_warp`; he calls the reanimated corpse (already modelled). His blows'
data `src/data/bossMovesMiddle.ts`; their review and the decisions are §22 and "Decided (2026-12-07, Phase 10)".

## The tale's words

"The Case of Charles Dexter Ward" (Weird Tales, 1941), read on hplovecraft.com and checked by a script against that text. His
portrait: "the subject was a spare, well-shaped man with dark-blue coat, embroidered waistcoat, black satin small-clothes, and white
silk stockings, seated in a carved chair"; "When the head came out it was observed to bear a neat Albemarle wig, and to possess a thin,
calm, undistinguished face"; "that lean, pallid visage"; "a slight scar or pit in the smooth brow above the right eye". Alive in
Providence: "the slim, deceptively young-looking figure with its yellow hair and slight stoop". His voice: "his deep, hollow voice".

His craft: "call up the Shape of any dead Ancestour from the Dust"; at the farm, "a great shaft of light shooting into the sky from
some aperture in the roof of that cryptical stone building"; at the end, "a series of cabbalistic motions with his forefingers"; the
Dragon's Head, "Y'AI 'NG'NGAH". His hands, in Hutchinson's letter: "strong Handes and Knife and Pistol"; "nor Acids loth to burne". By
night: "roved abroad as a vampire by night". What answers him: "vague ground rumblings so marked that the candlesticks tottered on the
mantelpiece". His end: "a thin coating of fine bluish-grey dust".

| | the tale says | the sprite says | the model does |
|---|---|---|---|
| his body | "a spare, well-shaped man"; "the slim, deceptively young-looking figure"; "slight stoop" | a gentleman | spare and slim, a slight stoop, younger-looking than his years |
| his face | "a thin, calm, undistinguished face"; "that lean, pallid visage"; "a slight scar or pit in the smooth brow above the right eye" | | thin, calm, pallid, undistinguished; the small pit above the right eye |
| his head | "a neat Albemarle wig" | "a white wig", a tricorn | the neat Albemarle wig, powdered white; **no tricorn** (the frames') |
| his dress | "dark-blue coat, embroidered waistcoat, black satin small-clothes, and white silk stockings" | "an olive colonial coat, knee breeches, stockings and buckled shoes" | the portrait's: a dark-blue coat of the 1740s, an embroidered waistcoat, black satin breeches, white silk stockings; buckled shoes kept |
| his hands | "cabbalistic motions with his forefingers" | | slender, the forefingers raised for every working |
| his voice | "his deep, hollow voice" | | his recorded lines (unchanged) |
| his end | "a thin coating of fine bluish-grey dust" | | the fall: he greys and falls in to dust |

## Sheet

**Size and capsule** (`data/bodies.ts`, unchanged): humanoid at a sprite scale of 2.1: 1.89 m tall, 0.38 m in radius. He stands about
1.8 m, stooped a little.

**Body plan**: jointed, on the biped kit; the coat's skirts cloth on chains of their own.

**His model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `fingerL`, `fingerR` | anchors | the forefingers' tips | `curwen_formula`, `curwen_fan`, `_fan_2`, `curwen_echo`, the summons, `curwen_invocation` (raised) |
| `handL`, `handR`, `palmL`, `palmR` | parts, anchors | both hands | `curwen_salts` (re-staged: the flasks of acid), `curwen_scythe` (swept), `curwen_lance` (the arm raised to point) |
| `feet` | part | | `curwen_pyre` (the fire runs from them), `curwen_vaults` (the stamp) |
| `mouth` | anchor | | `curwen_invocation`; his recorded lines |
| `eyeL`, `eyeR`, `scar` | anchors | | the eldritch glow; the scar above the right eye |
| `coat` | cloth | the coat's skirts | his motion; `curwen_rise` (he falls to his salts and stands out of them) |

## His blows (as decided, §22)

- `curwen_formula`, `curwen_fan`, `_fan_2`, `curwen_echo` (kept; the formula's flight invented): from the forefingers.
- `curwen_salts` (re-staged ¶): five flasks of acid thrown high; numbers kept, line rewritten.
- `curwen_pyre` (kept, invented): his forefingers pointed down; the fire runs out from his feet in a cross.
- `curwen_rise`, `curwen_dust` (kept): he falls to his salts and stands up out of them beside you; they blow out.
- `summon` (kept): his forefingers over a heap of salts; a dead man stands.
- `curwen_lance` (kept): the shaft of light comes down where he points.
- `curwen_vaults` (kept): he stamps; the vaults shake and come down at the pillars.
- `curwen_invocation` (kept): "Y'AI 'NG'NGAH", in his deep, hollow voice.
- `curwen_scythe` (kept, invented): the shaft split in two, swept with both arms.
- `camera_warp` (kept). No close blow added.

## Invented, fitting (the author's rule of 2026-12-07)

1. **The formula's flight**: the bolts, fans, echo and beams from his forefingers (the formula and the motions are the tale's).
2. **The fire** that runs from his feet.
3. **The flasks of acid** thrown.
4. **His coat's cut** beyond the portrait's words (the 1740s'), the buckled shoes; every pose, gait and timing.

## Tripo

**Recommended: yes.** Text to model, family `hd`, `v3.5-20261108`, textured, a biped rig, our own decimation. The prompt (to be sent
exactly; key `s10-joseph-curwen-a-<date>`):

> Joseph Curwen, the Providence necromancer of the 1740s from H. P. Lovecraft's "The Case of Charles Dexter Ward", as in his portrait,
> full body, standing in a symmetric A-pose, arms held away from the body, both forefingers slightly raised. A spare, well-shaped, slim
> man with a slight stoop, deceptively young-looking: a thin, calm, undistinguished, lean pallid face, a small scar or pit in the
> smooth brow above the right eye, wearing a neat powdered white Albemarle wig. Dressed in a dark-blue long coat of the 1740s, an
> embroidered waistcoat, black satin knee breeches, white silk stockings and black buckled shoes. Grim realistic horror portrait, not
> cartoon.

Negative prompt: `cartoon, tricorn, hat, olive coat, green coat, red coat, pirate, sword, pistol, cape, wizard robe, staff, wand,
magic glow, beard, smiling, armor, base, pedestal`
