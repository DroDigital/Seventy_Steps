# 84. Tritons of Nodens’ Court

[Phase 21 review](../CREATURE_REVIEWS.md#phase-21-decisions) · `tritons` · ally · `ally` · design for review

They have one sentence and a half in [The Strange High House in the
Mist](https://www.hplovecraft.com/writings/texts/fiction/shh.aspx): “sportive tritons and fantastic nereids” come in
with Neptune, and “the conches of the tritons gave weird blasts”. When Nodens takes the philosopher into his shell “the
conches and the gongs set up a wild and awesome clamour”. The tale opens and closes on them too: “tales fly thick in the
grottoes of tritons, and conches in seaweed cities blow wild tunes learned from the Elder Ones”. What a triton looks
like Lovecraft leaves to the classics, beside Neptune, nereids and dolphins: a man above, a fish below, a conch at his
lips.

| The tale says | The sprite says | The model does |
|---|---|---|
| Classical “tritons”, no word on their form | A green frog-faced man on two legs, finned ears, a crest | **A man to the hips and a fish from there down**, one long strong tail with a wide fluke. No legs, no frog’s face, no crest. |
| “Conches”, “weird blasts”, “wild tunes” | A pale spiral conch carried like a stone | Keep the shell. **He blows it.** It is never thrown. |
| They “floated into that room from the deep” | He walks | He swims in the air a hand above the ground, upright, the tail working under him. |
| “Sportive” | A guarded stoop | Playful, vain, never still: he rolls over for no reason. |

## Body and motion

**H / R / aim** 1.980 / 0.396 / 1.188 m. 400 HP, 60 poise, damage 22, speed 3.6 m/s, blood `ichor`, silent today. About
60 bones: a man’s trunk, arms and fingers, a tail of ten, a fluke of six, short hair in four chains, the conch on
`handR` with `conchMouth` at its lip. `hover` about 0.25 m.

Upright, the tail hangs in an S and only its last third moves. When he goes he leans into it and the whole body waves.
The turn is a roll of the hip. At rest he turns the conch over, listens to it, puts it to his lips and thinks better of
it. Struck, he folds round the blow; dying, he comes down slowly as if through water and lies along the ground, and the
conch rolls a little way. Cap neck, wrists and tail for a cut (sever, ichor).

Field note today: “when his chariot comes. Bearers, not warriors. It is the first time anyone has asked them.” None of
it is told. Proposed: *The sportive tritons of Nodens’ train. Their conches gave weird blasts when he came to the
strange high house in the mist, and the tunes, they say, were learned from the Elder Ones.*

## What it must not be taken for

The sprite’s triton is the third green standing fish-man in the game. The models it would sit beside are the **deep
one** (pale, stooped, frog’s head, long arms, legs), the **gnorri** (hulking teal biped, sail crest, finned forearms,
bony face, beard), the **being of Ib** (green, frog-lipped, eared, bent over its platter) and the **Innsmouth hybrid**.
An ally must be told from a foe at twenty metres. So: no legs, upright, a man’s face, warm brown skin going to pearl and
blue on the tail, a pale shell. No beard (the gnorri’s, and Nodens’s), no trident (Neptune’s).

## Proposed §10 attacks

He keeps his sweep and his far blow. All the sound is a push or a blow of air, because a cry can only touch the
investigator’s mind and an ally’s must not (`systems/sanity.ts`).

| Move and base | Frames W/A/R | Power | Performer, mark, sound and answer |
|---|---|---:|---|
| `triton_fluke` · sweep | 20/6/22 | 0.75 | The `fluke` comes round from behind him, low and wide. A wet clap and a fan of spray. |
| `triton_conch` · slam | 36/5/30 | 1.15 | Both hands lift the `conch` over his head and bring its point down. A dull ring of shell. |
| `triton_sport` · combo | 22/6/6 | 0.50 | He rolls and slaps with the `fluke`… |
| `triton_sport_2` · combo_2 | 16/6/8 | 0.50 | …rolls back and slaps higher, laughing at it… |
| `triton_sport_3` · combo_3 | 34/8/34 | 0.95 | …then turns right over in the air and brings the whole tail down. |
| `triton_dart` · lunge | 36/12/32 | 1.00 | Arms back, he goes through them like a fish, 3.6 m, `shoulders` first. |
| `triton_blast` · projectile | 46/1/36 | 0.90 | One blast of the `conch`: a knot of air and spray leaves `conchMouth`, seen as rings in the mist. The note starts with the wind-up. |
| `triton_tune` · wind_push | 48/14/30 | 0.40 | A long wild phrase from the same shell. Everything before him is leaned on and gives ground. |

### First contact targets

| Move | Pick | Reach | Radius | Height | Arc | Travel |
|---|---:|---:|---:|---:|---:|---:|
| `triton_fluke` | 0–2.3 | 1.40 | 0.45 | 0.45 | −95° to 60° | — |
| `triton_conch` | 0–2.1 | 1.00 | 0.50 | 0.60 | 0° to 0° | 0.40 |
| `triton_sport` | 0–2.4 | 1.30 | 0.45 | 0.35 | 90° to −50° | 0.60 |
| `triton_sport_2` | link | 1.30 | 0.45 | 0.75 | −90° to 50° | 0.60 |
| `triton_sport_3` | link | 1.15 | 0.75 | 0.60 | 20° to −20° | 0.90 |
| `triton_dart` | 2–5.4 | 0.70 | 0.50 | 0.60 | 0° to 0° | 3.60 |
| `triton_tune` | 1.4–5.2 | 2.20 | 1.00 | 0.60 | 35° to −35° | — |

The data’s own reach; the game scales it by `k`. `triton_blast` picks 3.4–18, 11 m/s, radius 0.38; `triton_tune` picks
1.4–5.2, push 2.6 m. `k` is 1.042.

## Invented, fitting

That he fights, and how. The form is the classical one the sentence calls up, not a description. The tail’s colours.
Studied for it: Bernini’s [Triton Fountain](https://en.wikipedia.org/wiki/Triton_Fountain,_Rome) (the head thrown back,
both hands to the shell) and [Neptune and
Triton](https://collections.vam.ac.uk/item/O17204/neptune-and-triton-figure-group-bernini-gian-lorenzo) (the conch at
the lips, cheeks full); Gaddiel Rascon’s [Warrior Merman](https://www.artstation.com/artwork/0XydvE) (one long tail,
upright in the water). Bernini’s fountain triton has two tails; that is the alternative in decision 3.

## Page and paint

Standard budget: 5,000 / 2,500 / 1,150 triangles, one 256 px page. The join at the hip is painted, scales thinning
upward over a hand’s breadth, not a belt. The conch is the brightest thing on him, cream with a rose lip, and takes its
share of the page. Two Tripo parts: the fluke and the conch.

Draft Tripo prompt for the triton

> One classical triton seen whole from the front: a lean muscular young man from the hips up, short wet curling hair,
> open lively face, no beard; from the hips down one long thick fish tail with small scales and a wide forked fluke,
> hanging straight. Arms a little away from the body, hands open. Realistic, sculptural. No legs, no trident, no
> crown, no jewellery, no armour, no frog features, no base.
