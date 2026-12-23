# 77. Shub-Niggurath

[Phase 20 attack review](../CREATURE_REVIEWS.md#77-shub-niggurath) · `shub_niggurath` · horror · design for review

She is in no tale but as a name that is cried. [The Whisperer in
Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx) has it whole: “Iä! Shub-Niggurath! The Black Goat
of the Woods with a Thousand Young!” [The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx) gives her a
shrine, “the All-Mother and wife of the Not-to-Be-Named One”, and says that she was “a kind of sophisticated Astarte”;
[Out of the Aeons](https://www.hplovecraft.com/writings/texts/fiction/oa.aspx) a “copper temple of the Goat with a
Thousand Young” and gods “friendly to man”. No tale says what she looks like. Lovecraft says it once, in a letter to
Willis Conover: an “evil cloud-like entity”, and “Yog-Sothoth’s wife is the hellish cloud-like entity Shub-Niggurath, in
whose honor nameless cults hold the rite of the Goat with a Thousand Young” (quoted with its source in Wikipedia’s
[Shub-Niggurath](https://en.wikipedia.org/wiki/Shub-Niggurath)).

The rite itself is shown in [The Thing on the Doorstep](https://www.hplovecraft.com/writings/texts/fiction/td.aspx), in
a pit in the Maine woods: “The shape rose up from the altar, and there were 500 that howled. . . . The Hooded Thing
bleated”. So there is a cloud, a goat, an altar, a bleating, a mother, and a great many young.

| The tale says | The sprite says | The model does |
|---|---|---|
| “cloud-like entity” (letter) | A brown cauliflower mass. Frames 2474, 2490, 2486, 2478–2481, 2565. | **A cloud first.** A black boiling mass with weight in it, thunderhead above, wet flesh where it comes near the ground, and no line where one becomes the other. |
| “The Black Goat” | Root-like legs, no goat | Cloven legs come down out of the cloud, never the same number twice. Two horns are in its outline from far away and are only cloud from near. |
| “of the Woods” | Root and bark | Keep. What hangs from her is like root, and the grove’s roots are hers. |
| “with a Thousand Young” | None; they are summoned | They are seen in her, turning over under the skin of the cloud, before one is let down. |
| “bleated” | Three toothed mouths | Goats’ mouths, soft and long-lipped, in the wrong places. They bleat, and they are not in time with each other. |
| “the All-Mother” | None | The heavy hanging underside of the mass, dark and full. Nothing human in it. |

## Body, contact and motion

**H / R / aim** 18.000 / 9.000 / 6.000 m, `k` 9.474 (√k 3.078). 7,650 HP, 3,000 poise, damage 22, speed 1.2, aura 9,
sanity damage 20; a mound with black gore. While a root of hers stands she takes a fifth, and each root bears a
`thousand_young` (`signatures/`). About 200 bones: eight legs of five, four ropes of twelve, seven mouths, twenty lobes
of the mass, two horns.

**The form’s machinery carries the cloud** (the brief, §4): solid parts from Tripo under it, and over them slow banks of
black vapour in the game’s own shader that thicken upward until there is nothing solid behind them. The legs are quite
solid. She moves as weather does: the top leans first, the middle rolls after it, and the legs are found under her when
she has already arrived. Connect `hoof_1`, `ropes`, `mouths`, `womb`, `belly` and `horns` to the blows in §77.

- **Solid to the ground.** Legs named `shin` or `foot` would give her a stance and let the investigator walk in under
  her (`systems/stance`). The cloud comes down between them, so name them `leg_*` and `hoof_*` and keep the 9 m closed.
- **She has no front.** Mouths and legs are all round. The note says that no one has seen her from the front, and
  walking round her must bear it out: from every side it is her side.
- One comes in under three root arches; she stands behind the altar then, and is the sky of it.
- Reachable: lobes and hanging roots come down to 1 m along the whole rim.

A killing blow bleeds black and thick, as today (`gore.ts` ‘black’), and it steams.

**How she is heard:** the whale and the slime stay, low and slow, for the mass. The troll goes. New: bleating, one
goat’s, near, quite ordinary; then others, further in; hooves on wet leaf; and her young under the skin. Her two
recorded lines do not change.

Current note ends: “The cry of the cloven, the cry of the forest; she gives; she devours; she has not been seen from the
front.” It says nothing false. Proposed all the same, for it can say what she is: “Shub-Niggurath, the Black Goat of the
Woods with a Thousand Young, whose name is cried at every rite and whose shape no one has set down. A cloud, one letter
says. It bleats.”

## Shots and phases

- `cutscenesBoss.ts` keeps its 3.4 and 2.8 s and its caption. The altar is empty and the closed cave behind it is black.
  At 0.2 a gust comes out of it that is a breath. At 1.0 “The forest is breathing.” The dark over the trees leans. At
  2.4 the whale and the ash, and the first cloven leg comes down beside the altar out of what we took for the sky. Named
  at 3.6.
- **At 50% the cloud comes down** (darkness). The mass above sinks and spreads until the crowns of the grove are in it.
  The mouths that were high are at the height of a face. One after another they stop bleating, and in the quiet the
  thousand turn over all at once. Then the first drops. Three seconds. She lets down what is ready and nothing is torn:
  black water, no blood.
- **The fall** stays: gust, whale and ash, motes, and she comes apart into her thousand young, which go off among the
  trees (`bossDeathsDeep.ts`). It is the one thing the name promises. Keep the epitaph.

## Invented, fitting

Nearly all of her, and the brief allows it where a tale gives nothing. The letter’s cloud and the name’s goat are his;
that the one has the parts of the other coming out of it is ours, and many painters’. The roots are the arena’s. The
hanging womb is the game’s own (`shub_womb`), kept dark and without likeness.

## Page and paint

One 2048 px page, 30,000 / 14,000 / 5,000 triangles. Black with brown in it, as wet bark and burnt hair have; the hooves
like old horn, split; the lips grey. The hair is matted and goes off into vapour at its ends. Wet sheen low down, none
above. No eyes that shine: the sprite’s eight are taken out, and the bestiary’s `eyes: 8` with them.

## Reference synthesis (2026-12-23)

Looked for on two sites with six queries: 605 results, 457 kept to look through. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| Neriak | [Shub-Niggurath](https://www.deviantart.com/neriak/art/Shub-Niggurath-861839091) | a black ball of cloud and ropes over a field, in a red sky. The letter, painted |
| Satibalzane | [Shub-Niggurath](https://www.deviantart.com/satibalzane/art/Shub-Niggurath-720914696) | a storm that has a mouth, and another inside it |
| Kirati Sattayaphisut | [Shub-Nigurath](https://www.artstation.com/artwork/mD3vDv) | ropes and mouths on thick hoofed legs, a young one beside. This is the lower half |
| Acidea | [Shub-Niggurath](https://www.deviantart.com/acidea/art/Shub-Niggurath-482921264) | a black knot on goat’s legs, and what still reads of black on black |
| Loïc Muzy | [Shub-Niggurath and dark young](https://www.artstation.com/artwork/DxNYzy) | a horned tree with a heavy hanging cluster under it, a man for scale |
| Paul Ferry | [Shub Niggurath](https://www.artstation.com/artwork/28LlLY) | a sculpture: the same hanging cluster, in the round |
| BorjaPindado | [Shub Niggurath](https://www.deviantart.com/borjapindado/art/Shub-Niggurath-456740403) | a tower over the hills with lit mouths all the way up and no head |
| Oleg Vdovenko | [shub-niggurath concept](https://www.artstation.com/artwork/OoO5J) | a wet mass hanging low over lit ground, seen from hiding |
| Jason Engle | [Shub-Niggurath](https://www.deviantart.com/jasonengle/art/Shub-Niggurath-820809801) | standing over a forest in mist, a goat’s skull in a crown of ropes |
| Stephen Somers | [Shub Niggurath](https://www.artstation.com/artwork/04Gd8) | the pale swollen mother with her young about her, lightning above |
| Miguel Lacasta | [Shub-Niggurath](https://www.artstation.com/artwork/6b2X45) | black fur among bare trees, little cloven feet under it |
| Manzanedo | [Shub-Niggurath](https://www.deviantart.com/manzanedo/art/Shub-Niggurath-368052932) | mouths at the ends of limbs; wet black hide |
| Darya Abdulina | [Call of Myth: Shub-Niggurath](https://www.artstation.com/artwork/Z5EyeG) | the rite: fires in a wood, and she over them |
| Patrick Masson | [The Black Goat](https://www.artstation.com/artwork/RANYe) | a sculpture of a horned man; how goat’s legs bear a great weight |

**What they share, read against the tale:**

- **Goat below, storm above** (Neriak, Satibalzane, Kirati Sattayaphisut, Acidea). The nearer the ground, the more there
  is of an animal.
- **Mouths where there is no face** (BorjaPindado, Kirati Sattayaphisut, Satibalzane). They are fanged. A goat’s are
  not, and are worse.
- **Something heavy hangs under her** (Loïc Muzy, Paul Ferry): a mother, without a likeness of one.
- **A horned head on a body** is common (Darya Abdulina, Patrick Masson, Jason Engle). The letter has no body to put it
  on, and the “sophisticated Astarte” is a people’s idea of her; left out.
- **What makes it frightening.** You came to look for an animal in a wood, and the wood’s dark was the animal.

Draft Tripo prompt for Shub-Niggurath (nothing is generated until the author has decided)

> A colossal black cloud-like living mass, seen whole from the front, low and very wide: a boiling thunderhead shape
> made of wet matted black hair and dark flesh in heavy rounded lobes, sagging in the middle to a great dark hanging
> belly. Eight thick crooked goat legs with split cloven hooves come down out of its underside all round, uneven, spread
> apart. Four long root-like ropes hang from it. Several long soft goat mouths, closed or half open, set at random in
> the lobes, without fangs. Two broad curved horn shapes rise from the top, half lost in the mass. Brown-black, old,
> fertile, horrible, realistic. No head, no eyes, no face, no human parts, no trees, no glow, no base.
>
> Parts: one cloven goat leg, long, thick and crooked; one root-like rope with hair at its end; one goat’s mouth, half
> open.
