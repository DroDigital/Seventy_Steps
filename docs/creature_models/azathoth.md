# 81. Azathoth

[Phase 20 attack review](../CREATURE_REVIEWS.md#81-azathoth) · `azathoth` · horror · design for review

[The Dream-Quest](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx) names him first: “that last amorphous
blight of nethermost confusion which blasphemes and bubbles at the centre of all infinity—the boundless daemon-sultan
Azathoth, whose name no lips dare speak aloud, and who gnaws hungrily in inconceivable, unlighted chambers beyond time
amidst the muffled, maddening beating of vile drums and the thin, monotonous whine of accursed flutes”; and once more,
“black Azathoth gnaws shapeless and ravenous”. [The Haunter of the
Dark](https://www.hplovecraft.com/writings/texts/fiction/hd.aspx) has his court: at the centre of Chaos “sprawls the
blind idiot god Azathoth, Lord of All Things, encircled by his flopping horde of mindless and amorphous dancers, and
lulled by the thin monotonous piping of a daemoniac flute held in nameless paws”. [The Dreams in the Witch
House](https://www.hplovecraft.com/writings/texts/fiction/dwh.aspx) has the “curiously environed black throne” and “the
spiral black vortices of that ultimate void”; [The Whisperer in
Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx) “the monstrous nuclear chaos beyond angled
space”; and the [sonnet](https://www.hplovecraft.com/writings/texts/poetry/p289.aspx) “the vast Lord of All in darkness
muttered / Things he had dreamed but could not understand”, while “shapeless bat-things flopped and fluttered / In idiot
vortices that ray-streams fanned”.

He has no form, and still there are verbs for him: he sprawls, bubbles, gnaws, mutters, dreams.

| The tale says | The sprite says | The model does |
|---|---|---|
| “black” | Violet and pink. Frames 2358, 2371, 2367, 2363, 2364, 2563. | **Black.** The violet is only what shows through where he opens. |
| “amorphous”, “shapeless” | A heap of ropes with an outline | **A heap that does not keep still long enough to have one.** |
| “sprawls” | Sits up in a mound | He has run out over his own steps and the floor. The throne behind him is empty because he could not be on it. |
| “bubbles” | None | He boils, slowly. Domes as big as a house rise, thin, and break. |
| “gnaws hungrily”, “ravenous” | No mouth | **Mouths**, that open where a bubble broke, close on nothing, and heal. |
| “blind” | No eyes (right) | None, ever. |
| “spiral black vortices”, “nuclear chaos” | A dark starry hollow | Keep it, and make it the middle of him: a slow whirl of black with a light very far in. |
| “muttered” | None | A voice under everything, that is about to be words. |

## Body, contact and motion

**H / R / aim** 30.000 / 15.000 / 6.000 m, `k` 15.789 (√k 3.974). 15,075 HP, 5,000 poise, damage 26, speed 0.5 (he does
not move), aura 10, sanity damage 5. Gore `none`; `signatures/azathoth.ts` keeps him blind: he answers a shot or a
sprint, and in the last phase a roll or a swing. About 220 bones: a base of thirty lobes, four domes, eight mouths of
four, twelve ropes of eight, the whirl.

He is asleep, and it is a bad sleep. Swells begin in the middle and take four seconds to reach the rim. The top is
always sliding down and being pushed up. Nothing on him looks at anything, and nothing he does is aimed. Morphs carry
the bubbling; the whirl and the light in it are the game’s own shader (the brief, §4). Connect `whirl`, `mouth_0` to
`mouth_7`, `ropes`, `domes` and `rim` to the blows in §81.

- **The light comes out of him only when a blow does.** Between blows he is a darkness against a darkness, edged by the
  small cold light that goes round from dancer to dancer.
- **What is his is out of him.** The beats, the spiral and the scatter are laid from his rim outward, over a court 44 m
  across its half. They must be seen to leave him: a rope goes down into the floor here and comes up there.
- **The court plays its part.** The dancers, the flutes and the drums stand in `azathoth.ts` already, still. Four blows
  and two links are theirs, so they need to move on them (decision 8).
- Reachable: the skirt of him is 1 to 2 m thick along the whole rim, and what is struck there is flesh of a sort.
- One 2048 px page is coarse over 30 m. Lay the lobes of the skirt over the same part of it, again and again.

A killing blow leaves no blood; a bubble breaks and there is nothing in it.

**How he is heard:** the drums, muffled; the pipes, which here come from the flutes and not from him; the bubbling, very
low; the gnawing, near the rim, wet and patient; and the muttering. The bat goes.

Current note: “The blind idiot god Azathoth, at the centre of ultimate chaos in a black void. The piping of the flutes
is what keeps its dreaming in time.” Good; add his own verbs: “It gnaws, and mutters what it dreamed and could not
understand.”

## Shots and phases

- `cutscenesBoss.ts` keeps its 4.4 and 3.6 s and its caption. The black throne, empty; the shot does not find him until
  one sees that the floor before the throne is moving. At 0.4 “It does not see you. It does not need to.” At 3.6 the
  whirl opens and the stars in it are not the sky’s. Named at 4.8.
- **At 72% the drums stop being muffled** (`darkness`). The little light on the dancers’ heads goes out all round, one
  by one. He is heard to turn over. When it is lit again he lies nearer. He has not moved. There is more of him.
- **At 45% he opens** (`camera_warp`). All the mouths open at once, all round, and nothing comes out, and then the whirl
  comes up from the middle to the top and one sees down it. Three seconds.
- **At 20% he is nearly awake** (`arena_reconnect`). The flute stops for one bar. Everything stops: dancers, drums,
  bubbles. In the silence one word is almost made out. Then the flutes begin again too fast, and the last phase has
  their time.
- None of it wounds him: no blood. The floor’s fractures stay his signature.
- **The fall** (`bossDeathsDeep.ts`) stays: he boils, the drums slow and stop, the dark closes. “The flutes grow thin.”
  He is not dead. He sleeps better. Keep the epitaph.

## Invented, fitting

The mouths’ being many, and opening where bubbles break, joins two of the tale’s verbs and is ours. So is his having
spread since the throne was made. The dancers’ number and their faces are the game’s own, and are there already.

## Page and paint

One 2048 px page and 34,000 / 20,000 / 6,000 triangles, the budget raised for Cthulhu. Black as tar is, that shows brown
at its thin edge; a skin on it like cooled milk, wrinkled where it slides; the mouths’ insides a dead violet, their gums
without teeth at first and with too many later. In the whirl deep violet, then white, very small. No pink, no eyes, no
stars on the skin.

## Reference synthesis (2026-12-23)

Looked for on two sites with six queries: 684 results, 450 kept to look through. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| nightserpent | [Azathoth](https://www.deviantart.com/nightserpent/art/Azathoth-285374787) | a wall of bubbling lumps with open running mouths, a horned piper small before it, a lit hole above. This is he |
| Jennifer Swann | [Azathoth the Outer god](https://www.artstation.com/artwork/18Ar4Z) | a boil of half-made shapes with no outline |
| CursedFreak | [Azathoth](https://www.deviantart.com/cursedfreak/art/Azathoth-373177145) | a whirl of holes in red smoke and not one feature |
| KingsOfEvilArt | [Azathoth, Nuclear Chaos](https://www.deviantart.com/kingsofevilart/art/Lovecraft---Azathoth%2C-Nuclear-Chaos-719589861) | a pitted world of flesh with its dancers about it |
| Loïc Muzy | [azathoth](https://www.artstation.com/artwork/OyLovg) | froth and threads round a black middle; no edge to the picture |
| Neriak | [Azathoth](https://www.deviantart.com/neriak/art/Azathoth-855903384) | flesh all holes, mouths in some of them |
| Sandro Fazlinovic | [Azathoth](https://www.artstation.com/artwork/PoO9Lo) | a perfectly black centre and rings of teeth about it |
| Richard Luong | [Coming of Azathoth](https://www.artstation.com/artwork/3eezB) | he is hardly in it: a crowd, arms up, before a light |
| Elnazareno | [Azathoth](https://www.deviantart.com/elnazareno/art/Azathoth-97918092) | a cloud among stars with something like ribs inside |
| Satibalzane | [Azathoth](https://www.deviantart.com/satibalzane/art/Azathoth-720914555) | a light clotting in a great dark |
| Jason Engle | [Azathoth](https://www.artstation.com/artwork/DxGn8E) | rocks going round him: the centre of things |
| Kirati Sattayaphisut | [Azathoth](https://www.artstation.com/artwork/28kW8K) | ropes lying over a mouth |
| hawanja | [Azathoth, the Blind Idiot God](https://www.deviantart.com/hawanja/art/Azathoth%2C-the-Blind-Idiot-God-725471045) | lumps upon lumps, close to |
| TentaclesandTeeth | [Azathoth Rising](https://www.deviantart.com/tentaclesandteeth/art/Azathoth-Rising-413739462) | a cold light inside a hollow of flesh |

**What they share, read against the tale:**

- **A dark middle and no edge** (Loïc Muzy, CursedFreak, Jennifer Swann, Sandro Fazlinovic).
- **Lumps on lumps** (nightserpent, hawanja, KingsOfEvilArt), so that no size can be told until something small is
  beside them.
- **Eyes**, in most of them. “Blind”; left out, every one.
- Most let him float, a world among worlds. In the tale he “sprawls”; ours lies down.
- **What makes it frightening.** He is what everything is for, and he is eating in his sleep.

Draft Tripo prompt for Azathoth (nothing is generated until the author has decided)

> A gigantic shapeless black heap of boiling living matter sprawled over the ground, very wide, seen whole from the
> front: rounded lobes piled on lobes and sliding down each other, some swollen into huge smooth thin-skinned bubbles,
> one collapsed into a crater, the edges spread out flat and thick like tar. Among the lobes several large wrinkled
> toothless mouths of different sizes, some closed, some open. Thick blunt ropes of the same matter lie over it. At its
> middle one deep round spiral hollow. Tar-black, wrinkled skin like cooled milk, dead violet inside the mouths.
> Mindless, hungry, sleeping, enormous, realistic. No eyes, no face, no head, no limbs, no suckers, no stars, no throne,
> no glow, no base.
