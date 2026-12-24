# 83. Nodens

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `nodens` · ally · `ally` · design for review

[The Strange High House in the Mist](https://www.hplovecraft.com/writings/texts/fiction/shh.aspx) sees him once. The
door on the sea side is opened, and “there floated into that room from the deep all the dreams and memories of earth’s
sunken Mighty Ones. And golden flames played about weedy locks”. Then: “Trident-bearing Neptune was there, and sportive
tritons and fantastic nereids, and upon dolphins’ backs was balanced a vast crenulate shell wherein rode the grey and
awful form of primal Nodens, Lord of the Great Abyss.” He “reached forth a wizened hand and helped Olney and his host
into the vast shell”, and the train goes out over the sea with a noise “lost in the echoes of thunder”.

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) says whose the
night-gaunts are: they “own not Nyarlathotep but hoary Nodens as their lord”. At its end he saves Carter by his voice.
“Archaic Nodens was bellowing his guidance from unhinted deeps”, “ribbons of light beat back the fiends from outside”,
and “hoary Nodens raised a howl of triumph when Nyarlathotep, close on his quarry, stopped baffled”.

| The tale says | The sprite says | The model does |
|---|---|---|
| A “vast crenulate shell”, “balanced” “upon dolphins’ backs” | None. He walks, barefoot. | **He rides it.** A ribbed, scalloped shell 2.2 m across on the backs of two dolphins that swim a hand above the ground, as the whole train “floated” in. |
| “Grey and awful”, “hoary”, “primal”, “archaic” | A pale old man, long grey beard | Keep the beard and the pallor. Grey flesh, a brow that hides the eyes, very old and in no way weak. |
| “Weedy locks”, “golden flames played about” them | A brown hood | **The hood goes.** Wet locks and beard hang like weed, and small thin flames of gold run along them. They burn nothing and light nothing else. |
| A “wizened hand” held out | Bare bony hands | Keep. They are what one looks at: long, knotted, open. |
| “Trident-bearing Neptune” | No trident | **No trident.** It is Neptune’s, though one of the three pictures of Nodens gives it to him. |

## Body and motion

**H / R / aim** 2.880 / 0.576 / 1.728 m. 6,000 HP, 1,000 poise, damage 70, speed 3 m/s, no aura, no blood (`gore.ts`:
none). The height stays: dolphins to 0.6 m, the shell’s rim at 1.1 m, and from there a man seen from the thigh up. The
capsule must grow with the shell: `sprite.body` `[0.9, 0.3]`, a radius of 0.96 m, so that he is not drawn through a
wall. Doorways on his way are 3.2 m wide and he is 2.2.

One file of three bodies on one skeleton of about 150 bones: his spine, arms and every finger; beard and hair in ten
chains; the shell on a bone of its own; two dolphins of nine bones each. Connect `handR`, `handL`, `palmR`, `head`,
`mouth`, `shell`, `dolphinR` and `dolphinL` to the blows below.

- **At rest** the dolphins never stop. Their backs rise and fall out of step, the shell rocks on them, and he takes up
  the rocking without seeming to notice. The locks drift as they would under water. One hand lies along the rim.
- **He goes** by their swimming: a surge, a glide, a surge. There is no walk clip, and the turn is the dolphins’, the
  outer one first. At a run he leans forward and takes hold of the rim.
- **The flames** run up the locks as a blow is prepared and sink after it. They are his one tell from behind.
- **Struck**, the shell tips and the dolphin on that side pushes it level again. He cannot really be brought down (6,000
  HP, 1,000 poise). If he is, he does not fall: the dolphins turn, the mist closes, and shell and god sink out of sight
  through the ground. No body lies.

Field note today: “who drives a chariot of a great shell drawn by dolphins and wears a smile that is not for you”. The
shell is balanced on them, not drawn, and no smile is told. Proposed: *Nodens, hoary and primal, Lord of the Great
Abyss, who rides in a great shell balanced on the backs of dolphins. The night-gaunts bow to him, and not to
Nyarlathotep. He once held out a wizened hand to a philosopher at a high window.*

## What it must not be taken for

- **Nyarlathotep** (§82, being built on Phase 20’s branch), in whose fight he may be called: that god is slim, young, in
  prismatic cloth, with a light in his crown. Nodens is broad, old, grey and bareheaded. His beam is the bands of the
  prism today, and since Phase 19 so is Zkauba’s: his becomes plain ribbons of gold.
- **The Terrible Old Man**: a bent man in a sea-coat with a stick. **Father Dagon**: scaled, and a colossus. **The High
  Priest, the Ancient Ones, ’Umr at-Tawil**: covered or empty hoods. Here a bare face is the point.
- **The tritons** (§84) are his court: the same wet skin and pearl shell, but fish below, young and quick.

## Proposed §10 attacks

He keeps his three jobs (slam, beam, push) and gains a quick blow, a chain and a ring along the ground. Nothing here is
a weapon: his hands, his voice, his light, and what carries him.

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `nodens_hand` · sweep | 26/6/24 | 0.80 | `handR` goes out over the rim and across, palm leading, the hand that helped Olney in. A wet slap, a pale print. |
| `nodens_palm` · slam | 44/5/34 | 1.25 | `handL` is raised open above his head, the flames run up the beard, and the palm comes down flat. A deep single knock, like a hull touching. |
| `nodens_dolphins` · combo | 26/6/8 | 0.45 | `dolphinR` drives its beak in under the rim… |
| `nodens_dolphins_2` · combo_2 | 18/6/10 | 0.45 | …`dolphinL` after it, from the other side, the shell swinging between them… |
| `nodens_dolphins_3` · combo_3 | 40/6/38 | 1.00 | …and both go down at once and let the `shell` fall. A ribbed fan stamped in the ground, a crack of nacre. |
| `nodens_ribbons` · beam | 60/1/40 | 1.40 | He turns `handR` palm out and “ribbons of light” go from `palmR`: three flat gold bands that cross and uncross. It strikes along one line. |
| `nodens_bellow` · wind_push | 42/10/30 | 0.40 | He draws breath, the beard lifts, and he bellows from the `mouth`: “bellowing his guidance from unhinted deeps”. Mist goes flat before him. It throws back more than it wounds. |
| `nodens_thunder` · quake | 48/1/42 | 0.90 | The `shell` is lifted high and set down, and “the echoes of thunder” go out along the ground in one ring. The roll of it comes back twice. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `nodens_hand` | 0–2.6 | 1.30 | 0.50 | 0.55 | 50° to −45° | 0.30 |
| `nodens_palm` | 0–2.6 | 1.35 | 0.85 | 0.35 | 0° to 0° | — |
| `nodens_dolphins` | 0–2.6 | 1.20 | 0.40 | 0.30 | 40° to −10° | 0.60 |
| `nodens_dolphins_2` | link | 1.20 | 0.40 | 0.30 | −40° to 10° | 0.60 |
| `nodens_dolphins_3` | link | 0.90 | 1.00 | 0.25 | 0° to 0° | 1.00 |
| `nodens_bellow` | 1.6–6 | 2.60 | 1.20 | 0.70 | 30° to −30° | — |

The data’s own reach; the game scales it by `k`. `nodens_ribbons` picks 2.6–22, drawn to 28 m; `nodens_bellow` picks
1.6–6, push 4 m; `nodens_thunder` picks 0–9, a ring at 6.5 m/s, 0.9 wide, out to 10 m. `k` is 1.516. Measure the picks
again when the capsule is widened.

## Invented, fitting

That he fights at all, but for the ribbons of light and the howl. The dolphins’ blows and the shell’s fall. Two dolphins
(the tale has “backs” and no number). That the flames answer his mood. His size: a “vast” shell cannot follow a man
through a door.

## Reference synthesis (2026-12-24)

Looked for on ArtStation and the open web, about twenty searches. **Only three pictures clearly show Nodens**, which is
under the brief’s ten. The others are old sea gods, and were studied for age, hair and shell alone. All stay in the
scratchpad.

| Whose | What it shows | Kept, or not |
|---|---|---|
| astanael, [Nodens, Lord of the Great Abyss](https://www.deviantart.com/astanael/art/Nodens-Lord-of-the-Great-Abyss-710382999) | Nodens in the shell, a dolphin at the prow, gaunts behind | **The composition**: a man rising out of a ribbed shell, the beard down over its rim. Not the trident, crown or shoulder plates. |
| DEITYOVARTS, [Nodens with Night Gaunts](https://www.artstation.com/artwork/8BBvqq) | Nodens standing in a scallop to the waist | How the rim cuts him at the hip; hair standing out coarse as weed. Not the armour or the gaunts. |
| Herman Danilov, [Nōdens](https://www.artstation.com/artwork/0nxXQY) | A bust, blank-eyed | The hollow brow and unseen eyes, the locks as thick masses. Not the suckers on them. |
| Donald Orol, [Neptune, after L.-S. Adam](https://www.artstation.com/artwork/oJ0JrL) | A profile, hair and beard blown one way | Hair and beard move as one weather, in five or six heavy locks. |
| Andre Mello, [Classical sculpture – Poseidon](https://www.artstation.com/artwork/OyXAVw) | A head, wind-driven | The same, and how the beard parts from the chest. |
| Alexander Mokhov, [Poseidon](https://www.artstation.com/artwork/qAkG8z) | A hunched god with a white beard to his feet | The beard’s length and its pallor against a dark body; hair adrift as if under water. Not the trident, nor light in the hair. |
| Furkan Karayel, [Njord](https://www.artstation.com/artwork/nYdkz1) | A lean old god, skin gone green like bronze | Old thin muscle, salt-greyed skin, cloth low on the hips. |
| Erick Knupp, [Glaukos](https://www.artstation.com/artwork/lD9KPG) | A white-haired sea god under water | Hair rising when he is still. |
| Bernini, [Triton Fountain](https://en.wikipedia.org/wiki/Triton_Fountain,_Rome), Rome | An open ribbed shell borne on dolphins | **The shell and how it lies on the dolphins’ backs**, better than any picture of Nodens has it. |

**One design from them:** a grey, gaunt, broad old man, bare to the hips, rising out of an open scalloped shell that two
dolphins carry, the beard hanging over its rim in wet locks with threads of gold flame in them, eyes lost under the
brow, one long hand open.

## Page and paint

Horror’s budget, for a god seen from two metres off in the last fight: 17,000 / 8,200 / 3,500 triangles, one 1024 px
page. Grey-blue flesh, never white; the beard a dirty bone; the shell pearl inside and barnacled without, its ribs
painted and modelled; the dolphins slate over pale. The gold is kept for the flames, which are drawn unlit and cast
nothing. Eyes: a wet dark glint, no light.

Three Tripo parts beside him (the shell, one dolphin laid twice, a lock of hair laid along the chains), each a first try
and up to two retries.

Draft Tripo prompt for Nodens

> One very old sea god seen whole from the front, upper body bare, gaunt but broad, grey salt-worn skin, long heavy
> wet beard and hair hanging in thick locks like seaweed, deep brow hiding the eyes, stern, long knotted wizened hands
> open at his sides, a plain wet grey cloth around the hips and legs. Standing straight, arms a little away from the
> body. Realistic. No crown, no trident, no armour, no jewellery, no base.
