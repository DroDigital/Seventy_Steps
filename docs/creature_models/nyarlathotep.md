# 82. Nyarlathotep

[Phase 20 attack review](../CREATURE_REVIEWS.md#82-nyarlathotep) · `nyarlathotep`, `nyarlathotep#eldritch` · horror ·
design for review

He is the one of them that has faces, and he has them from three tales. In [The
Dream-Quest](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx), down a “wide lane” between two columns of
giant trumpeters, comes “a tall, slim figure with the young face of an antique Pharaoh, gay with prismatic robes and
crowned with a golden pshent that glowed with inherent light”. He has the fascination “of a dark god or fallen
archangel, and around whose eyes there lurked the languid sparkle of capricious humour”; his voice is “mellow”; and he
says at parting to pray that you do not meet him in “my thousand other forms”. In
[Nyarlathotep](https://www.hplovecraft.com/writings/texts/fiction/n.aspx) the same man “looked like a Pharaoh” and had
“risen up out of the blackness of twenty-seven centuries”; he goes from city to city, “swarthy, slender, and sinister,
always buying strange instruments of glass and metal and combining them into instruments yet stranger”. In the hot dark
hall there are things “shadowed on a screen”, and “the sparks played amazingly around the heads of the spectators”.

What is under it the same piece shows at the end: “A sickened, sensitive shadow writhing in hands that are not hands,
and whirled blindly past ghastly midnights of rotting creation, corpses of dead worlds with sores that were cities”. And
[The Rats in the Walls](https://www.hplovecraft.com/writings/texts/fiction/rw.aspx) calls him “the mad faceless god”,
who “howls blindly”.

| The tale says | The sprite says | The model does |
|---|---|---|
| “the young face of an antique Pharaoh” | A black mask of a face. Frames 2498, 2516, 2510, 2505, 2507, 2508. | **A young, beautiful Egyptian face**, “swart”, amused. Its beauty is the horror. Nothing in it is a caricature. |
| “golden pshent that glowed with inherent light” | A gold helmet with two horns | **The double crown**, tall, of gold, lit from within, and the brightest thing in the hall. No horns. |
| “gay with prismatic robes” | Dark violet and gold | **Prismatic**: thin pleated cloth that splits the light, every colour in it and none on it. |
| “tall, slim” | Tall and narrow (right) | Keep. The robe stands off him a little, as if it were on something else. |
| “instruments of glass and metal” | Dark hands, always empty | One instrument, always in his hand, that is never quite the same one twice. |
| “faceless”, “hands that are not hands”, “infinite shapes” | `#eldritch`, 2524, 2545, 2537, 2533–2535: a naked claw-handed body with a red tentacle for a head | **At 30% the face is a hollow, and the robe is full of hands.** The tentacle is the tabletop game’s; left out (decision 9). |
| No coat, no key | None | The game’s captions give him both. New words are proposed (decision 11). |

## Body, contact and motion

**H / R / aim** 2.340 / 0.468 / 1.404 m, `k` 1.232 (√k 1.110). 5,150 HP, 3,000 poise, damage 22, speed 3.4, aura 8,
sanity damage 20; he keeps 3 to 10 m and circles. The last form is drawn to about 5 m on the same capsule. Gore `none`:
nobody has seen him bleed, and he would be interested. **Two files**, as today’s two sprites are: `nyarlathotep`, a
man’s skeleton of about 75 bones with the robe in eight chains and the crown its own; and `nyarlathotep_chaos`, about
160, with ten arms.

He does not hurry. He walks as at the head of a procession, and his hands are a lecturer’s: they show things. He looks
at you with liking. When he is struck he looks at the place, and then back at you, and is more amused. His stillness is
quite complete, and no breath moves the robe. Connect `instrument`, `eyes`, `crown`, `hand_l` (first body) and `hollow`,
`hands`, `fist`, `hem` (last) to the blows in §82.

- **Two of him stand about in the first phase** (`decoys`). They must be told apart by watching, and by one honest
  thing: only his crown throws a light on the floor.
- **His servants are the moon-beasts** (it is he “that the fungous moon-beasts serve”); the night-gaunts he calls today
  “own not Nyarlathotep but hoary Nodens as their lord”. Nodens may be called to this very fight
  (`signatures/nyarlathotep.ts`), against his own gaunts. The moon-beast has a model (`moon_beast`, §53) (decision 10).
- **His avatars** have their own sheets: the [Black Man](black_man.md) and the [Haunter](haunter_of_the_dark.md). A
  glance of each may pass in the last form: the black man’s hand among the hands, a three-lobed burning somewhere in the
  hollow.
- **He borrows.** In the last phase he strikes with one blow each of the six horrors slain last. They are struck with
  these hands, from this hollow (§82).
- The giants, the trumpets, the pylon with his gilt face and the sparking rods stand in `nyarlathotep.ts` already.

**How he is heard:** a mellow voice, and his two recorded lines unchanged. The laugh stays, low. The choral goes. In the
last form the shriek is the tale’s blind howl, and there is a hall full of people in it, some way off.

Current note: “Nyarlathotep, the Crawling Chaos, the Soul and Messenger of the Other Gods: the tall dark man with the
kind, polite voice, in every tongue and age, with a key on his watch chain.” No tale has a key or a watch chain. New
note: “Nyarlathotep, the Crawling Chaos, soul and messenger of the Other Gods: a tall, slim man with the young face of
an antique Pharaoh, who buys instruments of glass and metal and shows people things. He has a thousand other forms. He
is laughing at all of it.”

## Shots and phases

- `cutscenesBoss.ts` keeps its 3 / 2.8 / 2.8 s and every beat. Down the lane between the black giants, slowly, somebody
  comes who is lit from above by his own crown. At 0.6, for “A tall man in a good coat.”: “A tall man, with the young
  face of a Pharaoh.” He stops and regards the investigator with pleasure. At 3.3, for the key: “He has been buying
  instruments again.” Something of glass turns over in his fingers and a spark goes from it to the rods. Embers at 5.6,
  named at 5.8.
- **At 60% he shows the pictures** (`camera_warp`). He puts out the lamps with a gesture. The robe opens like a curtain,
  there is a lit screen in it, and what is on the screen is this hall with the investigator in it, a moment from now.
  Two seconds; no wound.
- **At 30% he takes off his face** (`darkness`; the variant is changed for good). He lifts both hands to the crown,
  courteously, as one takes off a hat, and the face comes away with it. Behind it there is no head. The hollow turns,
  slowly at first. The robe fills from inside, and hands come out at the hem, at the sleeves, at the neck, and they are
  not hands. The crown goes out. He stands up to 5 m, bent under nothing. Three seconds and a half, overlapping. The
  howl falls when the last light goes. **No blood**: he only undresses.
- **The fall** and the death stay: he smiles (the face is held up again in one of the hands), steps into his own shadow,
  and it crawls off in black threads. Keep the epitaph.

## Invented, fitting

The face that comes off is ours; that he has one to put on is the tale’s: “the waxen mask and the robe that hides” ([The
Whisperer in Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx)). So are the number of hands, and
the hall on the screen. The instrument’s forms are free; the tale names none.

**If the author would keep the coat**: a man in a dark coat comes nearest to the dream Lovecraft made the piece of, in
which he was “a kind of itinerant showman or lecturer” (his letter of 1921 to Reinhardt Kleiner, quoted in
[Wikipedia](https://en.wikipedia.org/wiki/Nyarlathotep)). It would be a third body, for the first phase.

## Page and paint

Two 1024 px pages, one for each file, and 17,000 / 8,200 / 3,500 triangles each. *The Pharaoh:* skin dark warm brown
with a sheen on it; linen nearly white, so that the shader may split the light over its pleats; gold that is lit from
inside, soft, never white. *The last form:* the same linen gone grey and wet; hands of every age, dark, all with one
finger too many or one too few; the hollow black, with a rim of what the face was. No red, no teeth, no eyes.

## Reference synthesis (2026-12-23)

Looked for on two sites with seven queries: 858 results, 553 kept to look through. The ones that settled the design:

| artist | picture | what it shows |
|---|---|---|
| MorkarDFC | [Nyarlathotep, The Black Pharaoh](https://www.deviantart.com/morkardfc/art/Nyarlathotep%2C-The-Black-Pharaoh-508355414) | lying back on his seat, one arm over it, bored and dangerous. This is his temper |
| rustam ha | [Nyarlathotep](https://www.artstation.com/artwork/b5vexG) | a slim still man in a robe with a gold collar; all of it is in the stillness |
| BorjaPindado | [Nyarlathotep](https://www.deviantart.com/borjapindado/art/Nyarlathotep-642091968) | the Pharaoh’s face as one mask among others on the same dark mass |
| Sandro Fazlinovic | [Nyarlathotep](https://www.artstation.com/artwork/68byw0) | the royal face splitting open along its side |
| Swodobor | [Nyarlathotep](https://www.deviantart.com/swodobor/art/Nyarlathotep-851894528) | a black head with a round hole through it and light behind. This is the hollow |
| Katharina Maisenbacher | [Nyarlathotep Rises](https://www.artstation.com/artwork/DEyBy) | a figure rising from a desert, arms thrown out, a gap for a face |
| Jason Engle | [Nyarlathotep](https://www.artstation.com/artwork/0XW1gV) | hooded, faceless, more hands than it should have, a pyramid behind |
| AndrewDeFelice | [Nyarlathotep, raw sketch](https://www.deviantart.com/andrewdefelice/art/Nyarlathotep%2C-raw-sketch-886239077) | a smiling man coming apart into smoke along one side. This is the fall |
| Neriak | [The Black Pharaoh](https://www.deviantart.com/neriak/art/Nyarlathotep---The-Black-Pharaoh-852309689) | a dark robe that does not end in feet |
| tohdraws | [Nyarlathotep](https://www.deviantart.com/tohdraws/art/Nyarlathotep-755403999) | a stone and a jar in a museum’s case, and the wrong shadow on the wall |
| arenhaus | [Nyarlathotep](https://www.deviantart.com/arenhaus/art/Nyarlathotep-477818530) | a collector in a suit at his desk, a cobra on his arm: the other choice, in the coat |
| valleytroll | [Nyarlathotep](https://www.deviantart.com/valleytroll/art/Nyarlathotep-525230472) | the royal headcloth on something dead, hands open in welcome |

**What they share, read against the tale:**

- **He is at ease** (MorkarDFC, rustam ha, arenhaus). Nobody frightening is in a hurry.
- **A hole where the face was** (Swodobor, Katharina Maisenbacher, Jason Engle). It is the tale’s word, “faceless”.
- **Skulls, tentacles and glowing eyes** in most of the Pharaohs. The tale’s is young and lovely; left out. The tentacle
  head is common too, and comes from the tabletop game; left out.
- **What makes it frightening.** He is glad you came, and he means it.

Draft Tripo prompts for Nyarlathotep (nothing is generated until the author has decided)

> *The Pharaoh.* A tall, very slim, regal young man, an ancient Egyptian pharaoh, seen whole from the front, standing: a
> beautiful, calm, clean-shaven young face with dark brown skin, half-lowered eyes and the beginning of a smile; the
> tall smooth double crown of Upper and Lower Egypt in plain gold; a long thin finely pleated near-white linen robe to
> the ground, open sleeves, a broad flat gold collar. Arms a little away from the body, long elegant hands open.
> Aristocratic, amused, realistic, dignified. No beard, no mask, no horns, no staff, no snake, no jewels on the face, no
> tentacles, no glow, no base.
>
> *The Crawling Chaos.* A towering stooped figure in a torn grey pleated linen robe, seen whole from the front, with no
> head: the collar of the robe opens into a deep round black hollow with a ragged rim. Ten long thin dark arms come out
> of the sleeves, the neck and the hem at wrong places, all with many-jointed hands that are not quite human, reaching
> outward, clear of each other. The robe’s foot spreads into crawling fingers. Blind, mad, majestic, realistic. No face,
> no eyes, no teeth, no tentacles, no crown, no blood, no base.
>
> Parts: one small intricate old scientific instrument of brass, glass bulbs and coiled wire, held by a handle.
