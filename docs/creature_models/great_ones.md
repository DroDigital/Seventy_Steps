# 65. The Great Ones

[Phase 16 attack review](../CREATURE_REVIEWS.md#65-the-great-ones) · `great_ones` · great old one · design for review

[The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): the carven face on Ngranek
shows “those long narrow eyes and long-lobed ears, and that thin nose and pointed chin, all spoke of a race that is not of men
but of gods”; “Stern and terrible shone that face that the sunset lit with fire.” Carter expects “an august circle of crowned
and haloed beings with narrow eyes, long-lobed ears, thin nose, and pointed chin”. They are “testy and capricious”, and the
“mild gods”. In [The Other Gods](https://www.hplovecraft.com/writings/texts/fiction/og.aspx) “the gods of earth visit
Hatheg-Kla in their ships of cloud, casting pale vapours over the slopes as they dance reminiscently on the summit”; Barzai
would “see the dancing forms of the gods that leap and howl in the moonlight”, until “upon the moon hath sunk an eclipse
foretold in no books”, and he cries “Merciful gods of earth, I am falling into the sky!”

| The tale says | The sprite says | The model does |
|---|---|---|
| Long narrow eyes, long-lobed ears, thin nose, pointed chin | One tall thin robed figure, gesturing. Frames 2335, 2352, 2346, 2352m, 2342, 2343. | Keep the one tall slim robed figure. The face is Ngranek’s: long narrow eyes, long-lobed ears (Tripo parts), thin nose, pointed chin, stern. |
| Crowned and haloed | Antler-like horns | A crown, not horns (decision 8). The halo is a thin ring behind the head, a rigid part with no light of its own. |
| They dance, leap and howl; ships of cloud; pale vapours | — | A dancer’s body: long limbs, the robe swinging. Cloud gathers at the hem when it comes and goes. |

## Body, contact and motion

**H / R / aim** 4.219 / 0.600 / 2.850 m, `reachOf` 4.75, `k` 2.50. 4,650 HP, 1,200 poise, damage 56, speed 3.4 m/s, aura
4, sanity damage 10. A tall human rig with long arms, robe chains front and back, and the crown and halo on the head.
It moves as a dance: weight on the toes, turns that carry through. Connect `footL`, `footR`, `handL`, `handR`, `eyes`,
`hem` and `crown` to the blows in §65. `greatones_stamp` (4.0 m) and `greatones_reap` (4.5 m) reach past 2.5 m from a
0.6 m body: the reshapes in §65 bring them to the limbs. The turn is a dancer’s pivot. On a killing blow it chips
(`gore.ts`: chip, dust), as carved stone does.

## Shots and phases

- `cutscenesDeep.ts` gives 3.2 / 2.8 / 2.4 s. The gold fade at 0.1 s is the sunset on the face of Ngranek; the 0.6 s bell
  and motes; at 3.2 s the face in the close shot, stern and lit; named at 5.7 s.
- At 50% `hidden_platforms` (“I am falling into the sky”). No second body.
- No bespoke fall. `bossDeathsDeep.ts` sets them into grey stone, raises them 0.3 m, and a cloud stream carries them back
  to Kadath: their ship of cloud. Keep it.

## Invented, fitting

The mild gods of the tale never fight a man; the fight is the game’s. The leap, the dance, the cloud, the eclipse’s terror
in the sky and the stern face are the tales’, made blows. One figure stands for the “august circle” the game names; the
crown and halo are what Carter expected to see, and the tale does not say otherwise.

## Page and paint

Use the 1024 px page for the face: smooth pale stone-grey skin with a warm cast, the long narrow eyes dark and unlit, the
long lobes of the ears. The robe a pale grey-white with a faint gold at the hem; the crown and the halo’s ring dull gold.

Draft Tripo prompt for the Great One

> One very tall slender god-like figure in long flowing robes, a stern face with long narrow eyes, a thin nose and a
> pointed chin, a plain crown on the head. Standing upright, arms slightly away from the body, hands open. No ears, horns,
> halo, staff or base.
>
> Parts: one long-lobed ear; one thin circular halo ring.
