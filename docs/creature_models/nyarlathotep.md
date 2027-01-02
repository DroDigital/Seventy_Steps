# 82. Nyarlathotep

[Phase 20 attack review](../CREATURE_REVIEWS.md#82-nyarlathotep) · `nyarlathotep`, `nyarlathotep#eldritch` · horror ·
built (Phase 20e)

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
sanity damage 20; he keeps 3 to 10 m and circles. The last form is drawn to about 5 m and has a body of its own size:
4.200 / 1.200 / 2.520 m (built: on the man’s capsule nothing could have struck what was drawn). Gore `none`:
nobody has seen him bleed, and he would be interested. **Two files**, as today’s two sprites are: `nyarlathotep`, a
man’s skeleton with the robe in chains and the crown its own (built: 93 bones); and `nyarlathotep_eldritch` (as every second body’s
file is named), with ten arms (195).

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

Both wear the pictures their pieces were generated with (the last section). *The Pharaoh:* skin dark warm brown
with a sheen on it; linen nearly white, so that the shader may split the light over its pleats; gold that is lit from
inside, soft, never white. *The last form:* linen gone grey and wet; hands dark, all of the one brown skin and all with one
finger too many or one too few; the hollow black, with a rim of torn cloth. No red, no teeth, no eyes.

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

Draft Tripo prompts for Nyarlathotep, as they were before anything was generated (what was sent is under Tripo, below)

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

## Tripo

Ten generations: a first try of six pieces, and four more of the three that were wrong. Six are worn. Text to model, family `hd`, `v3.5-20261108`, textured,
none rigged. Each prompt was sent exactly as it stands here.

**`s20-nyar-body-a1-20261224`**, **kept, the Pharaoh in his linen, without the head, hands and feet it was made with**. Task `01a2a8a3-7f19-7088-b8fd-4b21546fbdb8`, model `01a2a8a4-8e6b-7250-94ff-c36b19689046`, GLB export `01a2a8a5-8d84-768a-a8a8-2431595f8587`.

> A tall, very slim, regal young man, an ancient Egyptian pharaoh of the New Kingdom, seen whole from the front, standing perfectly upright and symmetrical in an A-pose: both arms straight and held well out from the body to the sides, clear of the robe, palms forward, long elegant slender hands open with the fingers apart. Dark brown skin, a smooth shaved bare head, a beautiful calm clean-shaven young face. He wears ONE LONG THIN FINELY PLEATED NEAR-WHITE LINEN ROBE closed all round, falling straight from the chest to the ground and covering the feet, with many narrow vertical pleats; wide short pleated linen sleeves that end above the elbow, bare slim forearms; a broad flat plain gold collar lying round the neck and shoulders, a plain narrow gold belt. Nine heads tall, narrow shoulders, aristocratic, dignified, realistic human proportions.

Negative: crown, hat, headdress, nemes, striped headcloth, hair, wig, beard, false beard, mask, horns, staff, crook, flail, sceptre, sword, snake, cobra, jewels on the face, wings, cape, cloak, open robe, split skirt, slit, bare legs, shorts, bare chest, muscular, fat, old, wrinkles, skull, mummy, bandages, armour, tentacles, glow, light, base, pedestal, stand, crossed arms, arms against the body, hands touching the body, fists, gloves, cartoon, chibi, statue, stone

**`s20-nyar-head-a1-20261224`**, **kept, his face**. Task `01a2a8a3-829a-71c9-9115-95c906bb84d4`, model `01a2a8a4-e80a-71e9-9de4-633caa60236f`, GLB export `01a2a8a5-ef1c-7494-8ad5-dfa34a06df99`.

> Only the head and long slender neck of a very beautiful young ancient Egyptian king, a single isolated part cut off flat at the base of the neck, seen from the front, symmetrical, upright, looking straight ahead: smooth dark brown skin, a smooth shaved bare skull, a long fine oval face like the young Tutankhamun and the bust of Akhenaten's court, high cheekbones, a straight fine nose, full closed lips with the beginning of a faint amused smile, large long almond-shaped dark eyes with heavy half-lowered lids, thin arched black eyebrows, a thin line of black kohl round the eyes. Calm, kind, proud, faintly mocking. Realistic, natural human skin, fine even features.

Negative: crown, hat, headdress, nemes, striped cloth, hair, wig, beard, false beard, moustache, stubble, mask, gold skin, gold face, statue, stone, plaster, horns, snake, jewels, earrings, necklace, collar, shoulders, chest, body, arms, wrinkles, old, scars, tattoos, open mouth, teeth, tongue, closed eyes, glowing eyes, white eyes, missing eye, damaged, cracks, alien, demon, monster, base, pedestal, stand, cartoon, anime

**`s20-nyar-instrument-a1-20261224`**, **kept, his instrument**. Task `01a2a8a3-8cee-70e3-b301-c7eb36e18d5d`, model `01a2a8a4-9e24-7368-9945-ddef3120a521`, GLB export `01a2a8a5-8f4c-7c41-9b9d-c701b4651f3a`.

> One small intricate strange old scientific instrument, on its own, a single isolated object standing upright, held by a plain straight dark metal handle at the bottom as long as a hand is wide. Above the handle an open round frame of thin tarnished brass rings set one inside another at different angles like a small armillary sphere, and inside the rings three thin blown clear pale glass bulbs of different sizes joined by a bent glass tube, with a tight coil of copper wire wound round the stem and two short brass rods with little brass balls at their ends. Delicate, precise, made by hand, dark old brass and pale greenish glass. Twice as tall as it is wide.

Negative: hand, fingers, arm, person, weapon, gun, sword, staff, lamp, lantern, candle, flame, fire, light bulb, glow, glowing, clock, clock face, numbers, letters, gears, cogs, steampunk hat, robot, screen, plastic, box, table, stand, tripod, base, pedestal, planet, globe map, earth, jewel, crystal, magic wand

**`s20-nyar-crown-a1-20261224`**, aside: a cone set on a pot. Task `01a2a8a3-8984-7cb7-b748-6abc9c0416a3`, model `01a2a8a4-aef0-7546-aab7-b34e8c6e1177`.

> The pshent, the double crown of Upper and Lower Egypt, on its own, a single isolated object standing upright, made entirely of smooth plain polished gold: a tall narrow smooth bulb-topped cone like a slender skittle, rising out of a lower flat-topped cylindrical cap whose back rises in one tall straight flat blade behind it. The lower edge is a plain round band that would sit round a head above the ears. Very smooth, simple, elegant, symmetrical left and right, twice as tall as it is wide, seen whole.

Negative: head, face, eyes, person, pharaoh, body, neck, bust, hair, beard, horns, snake, cobra, uraeus, vulture, feathers, sun disc, jewels, gems, stones, engraving, hieroglyphs, pattern, stripes, red, white, blue, spikes, points, european crown, helmet visor, chin strap, stand, base, pedestal, cushion, glow, light

**`s20-nyar-crown-a2-20261224`**, aside: a bowling pin on a mask. Task `01a2a8a5-887d-73c4-b276-7801eea93e3d`, model `01a2a8a7-c4af-71fa-9a8b-0913cf116e47`.

> Ancient Egyptian pshent, the double crown of the pharaohs, an empty museum replica of the crown alone, all of it in smooth plain gold. It is two crowns in one: THE OUTER CROWN, the Deshret, is a low round cap that flares outward toward its flat open top, AND ITS BACK RISES IN ONE VERY TALL NARROW FLAT UPRIGHT PANEL BEHIND, twice as high as its front; INSIDE IT STANDS THE INNER CROWN, the Hedjet, a tall smooth swelling bowling-pin shape like a white bulbous bottle, wide in the middle, narrowing to a neck and ending in a small round knob, rising above the cap and in front of the tall back panel. The lower edge is cut low behind the ears and curves up over the brow. Seen from the side the tall back panel and the bulbous inner crown stand one behind the other. Smooth, clean, elegant, symmetrical left and right.

Negative: cone, traffic cone, candle snuffer, bell, lamp, pot, bucket, plinth, stand, base, pedestal, head, face, eyes, person, pharaoh, body, neck, bust, hair, beard, horns, snake, cobra, uraeus, vulture, feathers, sun disc, jewels, gems, engraving, hieroglyphs, pattern, stripes, spikes, european crown, chin strap, glow, light

**`s20-nyar-crown-a3-20261224`**, **kept, the double crown**. Task `01a2a8a8-834e-75fb-a79b-2e7032d8825c`, model `01a2a8a9-afb5-7f14-8959-8ab20ca65f6a`, GLB export `01a2a8aa-228f-7636-8020-5242a12f651d`.

> Ancient Egyptian royal statue head of a pharaoh wearing the PSHENT, the tall double crown of Upper and Lower Egypt, all in smooth polished gold, museum piece, seen whole, upright, symmetrical. The crown is very tall, one and a half times as high as the face: the tall smooth rounded bulbous white crown of Upper Egypt rises out of the flat-topped flaring red crown of Lower Egypt, whose back stands up behind it in one tall narrow slanting blade. The crown fits close round the brow and behind the ears as on the statues of Horus at Edfu and of Amenhotep III. The crown is plain and smooth, without any ornament on the forehead. Correct Egyptian proportions, elegant.

Negative: bowling pin, bottle, cone, bell, nemes, striped headcloth, blue crown, khepresh, feathers, sun disc, horns, cobra, uraeus, vulture, snake, curl, wire, jewels, gems, hieroglyphs, engraving, body, arms, hands, legs, broken, cracked, stone, european crown, helmet, glow

**`s20-nyar-chaos-a1-20261224`**, aside: a hooded reaper, and a man’s shoulders under the hood. Task `01a2a8a3-9075-7323-b8a6-5fed14b9be1a`, model `01a2a8a5-ed14-7a16-aec3-0608e2638eb8`, GLB export `01a2a8a8-e439-7271-a239-69783d1c2c47`.

> ONE HUGE EMPTY ANCIENT EGYPTIAN LINEN ROBE STANDING UPRIGHT BY ITSELF WITH NOBODY IN IT, seen whole from the front, very tall and stooping a little forward: a torn, wet, grey, finely pleated linen garment, narrow at the shoulders, falling in long ragged vertical pleats and heavy wet folds and spreading wide where it trails on the ground. THERE IS NO HEAD: the wide standing collar opens upward and forward into ONE DEEP ROUND BLACK EMPTY HOLLOW, a great dark hole as wide as the shoulders with a ragged torn rim of cloth curling outward round it. Two wide empty sleeves hang open at the sides, and there are several long torn openings in the cloth of the chest and the skirt with darkness behind them. Majestic, sinister, realistic wet grey cloth.

Negative: head, face, skull, eyes, teeth, mouth, person, hands, arms, fingers, feet, legs, hair, crown, hat, hood, pointed hood, monk, wizard, grim reaper, scythe, ghost face, tentacles, blood, red, gold, belt buckle, armour, skeleton, bones, wings, mannequin, hanger, pole, stand, base, pedestal, glow, light, flames, smoke, clean white cloth

**`s20-nyar-chaos-a2-20261224`**, **kept, the grey robe and its hollow**. Task `01a2a8a7-ad7e-7a75-ba7a-b8ea69b5026a`, model `01a2a8aa-88c0-7c39-9a71-00dbc3d19f26`, GLB export `01a2a8ac-6898-709f-b70c-c277e05dbe38`.

> AN EMPTY HEADLESS NECKLESS LINEN ROBE STANDING UP BY ITSELF like a tall narrow torn tent, nobody in it, seen whole from the front. AT THE VERY TOP, BETWEEN THE SHOULDERS, THE NECKLINE IS A WIDE ROUND OPEN HOLE, like the mouth of a large jar or a deep well tipped a little toward the viewer, black and empty inside, and round its edge the torn cloth curls outward in a low ragged ring like the petals of a withered flower. NOTHING STANDS ABOVE THE SHOULDERS BUT THIS LOW RAGGED RING. Below it the garment falls in many long narrow vertical pleats, ancient Egyptian pleated linen gone grey, wet and heavy, spreading wide in trailing folds on the ground, with two wide empty ragged sleeves hanging open at the sides and several long vertical tears in the cloth with darkness behind them. Very tall, narrow shoulders. Realistic wet grey cloth.

Negative: hood, hooded, cowl, hooded cloak, monk, wizard, grim reaper, ghost, nazgul, cape, head, face, skull, neck, eyes, teeth, mouth, person, hands, arms, fingers, feet, legs, hair, crown, hat, scythe, tentacles, blood, red, gold, belt, buttons, armour, skeleton, bones, wings, mannequin, hanger, pole, stand, base, pedestal, glow, light, flames, smoke, clean white cloth, flower, plant

**`s20-nyar-arm-a1-20261224`**, aside: skin on bones, a dead man’s. Task `01a2a8a3-93c1-79f5-9518-b3c3fdf7e697`, model `01a2a8a4-6e43-7154-ba0c-81c015c8da35`.

> One single very long very thin dark arm that is almost human but wrong, on its own, a single isolated part cut off flat at the shoulder, hanging perfectly straight down: smooth dark brown-black skin stretched over long thin muscles and tendons, a long slender upper arm, a knotted elbow, a forearm half as long again as it should be, a narrow bony wrist, and at the end ONE LONG THIN HAND WITH SIX VERY LONG STRAIGHT FINGERS spread apart like a fan, clear of each other, each finger with one joint too many, thin and tapering, with small dark natural nails. Elegant, starved, inhuman, realistic. Eight times as long as it is wide.

Negative: claws, talons, pointed nails, long nails, blood, wounds, red, bones, skeleton, skull, body, shoulder, chest, head, face, second arm, two arms, second hand, leg, foot, glove, sleeve, cloth, bracelet, ring, gold, tentacle, suckers, scales, fur, hair, fist, closed hand, robot, zombie, green, glow, base, stand, cartoon, mitten, fused fingers, webbed fingers

**`s20-nyar-arm-a2-20261224`**, **kept, its arm**, laid ten times, no two of one size or one count of fingers. Task `01a2a8a5-0ebd-77c9-afe8-3b7b4e7ba50c`, model `01a2a8a5-f67f-74d4-a26e-36f594fffc09`, GLB export `01a2a8a8-e271-72ea-8d24-8c511d4bdac8`.

> One single very elegant long slender human-like forearm and hand of a tall dark-skinned man, on its own, a single isolated part cut off flat above the elbow, held perfectly straight up and down with THE HAND AT THE TOP, OPEN FLAT, PALM TO THE FRONT, ALL ITS FINGERS STRAIGHT AND SPREAD WIDE APART LIKE A FAN, clear of each other. THE HAND IS WRONG: IT HAS SIX VERY LONG THIN FINGERS AND A THUMB, each finger twice as long as it should be, with four joints instead of three, tapering to small plain dark nails. Smooth living dark brown skin, soft flesh, faint tendons, a slim wrist, a long smooth forearm. Beautiful and unnatural, realistic healthy skin.

Negative: skeleton, bones, skeletal, mummy, dried, rotten, zombie, holes, torn skin, blood, wounds, red, claws, talons, pointed nails, long nails, body, shoulder, chest, head, face, second arm, two arms, second hand, foot, glove, sleeve, cloth, bracelet, ring, gold, tentacle, suckers, scales, fur, hair, fist, closed hand, bent fingers, crossed fingers, fused fingers, webbed fingers, robot, green, glow, base, stand, cartoon, mitten

## Built (Phase 20e, 2026-12-24)

Built and drawn under `?models`, `?spawn=nyarlathotep` and `&variant=eldritch`. **The Pharaoh** (`tools/creatures/creatures/nyarlathotep*.py`): 27,965 triangles over
three levels, one page of 1024 px, 93 bones, 38 clips, 3.2 MB. **The Crawling Chaos** (`nyarlathotep_eldritch*.py`): 27,048 over three levels, one page of 1024 px, 195 bones,
19 clips, 3.6 MB. The robe, the head with its crown, the hands, the instrument, the arms, the short arm and the hem of fingers are Tripo's (above); they are cut, joined, weighted,
painted and moved in this repository. The screen in his robe, the wind in the hollow and the three burning lobes are drawn in code.

- **Their colours are the ones Tripo made them with**, their light and dark left in. Two things are the tale's against Tripo: the pshent, which came white and red, is gold; and
  the last form's linen, the Pharaoh's own, is grey and wet: set darker, its folds and its ridges further apart than in the dry cloth. (Overtaken: since 2026-12-28 it has the grey its robe was made in.)
- **"Gay with prismatic robes"**: the linen is near white, and what falls on it is split over its seven broad pleats by where you stand (`src/render/shaders/prism.ts`), from a dull
  red to blue. It is light, not dye. A tenth of it is left in the last form's.
- **His crown lights the floor** and the decoys' do not (`src/render/pharaohLights.ts`). The place is paved in black stone, on which a lantern's own light is hardly seen, so it is
  a strong one.
- **At six tenths** (262 frames) a hand goes up and the hall's lamps go out; the robe is drawn open like a curtain, and there is no body in it but a lit screen, with this hall on it and
  someone small standing where you stand. It is drawn to, and the lamps come up again.
- **At three tenths** (210 frames, both bodies on the same frames, `nyarlathotep_beats.py`): he looks at where he was struck and at you, lets go of his instrument, which stays on the
  air, takes the crown in both hands, and the face comes away with it. The robe is empty; something fills it, grey goes over the white, and as the crown goes out the face is in the
  second body's hand, where the first held it. It holds it up, puts it away inside itself, stands to its height, and howls.
- **The last form** stoops, and its robe drags on some forty fingers. Six of its ten arms bear on the floor by turns. The hands are of four shades of one brown. It strikes with them: a rake by three, a clutch, a
  fist made of four. What it has in place of a head is a hole, with a slow black wind going round in it; in the maw three lobes of fire open far down in it, once.
- **What it takes from the horrors slain last** is struck with those same clips (`src/data/borrowedBlows.ts`).
- **He comes** down the lane between the giants with his instruments put together in his hands, and **he falls** smiling: he steps into his shadow, and it goes off in black threads.

The guard break and the parry of both borrow the stagger. Health, poise and damage are not changed; what of his blows is, stands in docs/DECISIONS.md
(Phase 20e). The model is the size of the capsule: 4.2 m by 1.2, not the sheet's five.

![In his hall: the robe drawn open at six tenths; at three tenths, his face taken off, held by what filled the robe, and the howl](nyarlathotep_game.png)

Looked at in the running game, in his hall and from where you stand: both changes from beginning to end, the last form's clutch, rake, howl, fist and stars, and the fall, with nothing left lying. Not
judged: his sounds, which nobody has yet listened to in play; how the fight plays; what two bodies and their light cost on a real graphics card (here it is drawn in software).

## Its weight and its sounds (his true form) (2026-12-24)

Of its 7 blows (each phase's taken apart), 3 were quicker than a body of 4.2 m can move; none is now
([docs/BOSS_WEIGHT.md](../BOSS_WEIGHT.md)). The poses are as they were; the pace along them is new. Most changed:
`nyar_maw_burst` lands on frame 43 (was 26), `nyar_fist` lands on frame 64 (was 48), `nyar_grip` lands on frame 40 (was 36).

Heard: the howl, the slap of the great hands, the crowd in his maw, and the ground under his fist.

## The generator's own pictures, worn unbaked (2026-12-28)

It wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`nyarlathotep_body`, `nyarlathotep_head_640` (640 px),
`nyarlathotep_crown_1152` (1152 px), `nyarlathotep_instr_704` (704 px), `nyarlathotep_arm_512` (512 px); 2048 px a side where nothing else is said), on one
sheet of 2048 × 3712: 820 texels to the metre where the baked page had 283. The triangles that no cut could put right, 16 % of its surface, wear a picture
sampled anew from the originals' own colours (`nyarlathotep_laid.jpg`). Cut along the pictures' islands, its three levels have 34,431 / 12,563 / 5,288
triangles (they had 16,960 / 7,787 / 3,218); shape, bones, clips and hurt shapes are as they were. The file is 3,559 kB (was 2,604). What no generator made of
it, 1 % of its surface, is painted by its painter, at the new grain and in the colours of what it joins. Put right on the generator's own picture, at its full
size and no further than this (`tools/creatures/mends/nyarlathotep.py`): “crowned with a golden pshent that glowed with inherent light” (The Dream-Quest of
Unknown Kadath). It was made as the painted reliefs have it, the crown of the north red, faded to rose behind, and that of the south white: all of it is gold,
as the band already was. White is lighter than gold can be. Swart to the finger ends: his face is a warm brown, and the arm had come redder, with a cold rose
sheen down it that by the moon was a white man's skin. It has the face's brown, and its sheen the same brown in the light. The last form's hands are “dark,
all of the one brown skin” (its sheet), so each is darker than the Pharaoh's own (by the lantern his would be rose on a thing so near), and no two that are
side by side of one shade: brown, darker, lighter, and an old man's, dull and spotted.

`nyarlathotep_eldritch` (its eldritch form) wears the pictures Tripo AI made with its pieces, on their own unwrap and in full colour (`nyarlathotep_robe2`,
`nyarlathotep_head_192` (192 px), `nyarlathotep_crown_384` (384 px); 2048 px a side where nothing else is said), on one sheet of 3968 × 2432: 275 texels to
the metre where the baked page had 110. The pieces laid on it many times, and the triangles that no cut could put right, 42 % of its surface, wear a picture
sampled anew from the originals' own colours (`nyarlathotep_eldritch_laid.jpg`). Cut along the pictures' islands, its three levels have 32,639 / 15,017 /
7,526 triangles (they had 16,068 / 7,579 / 3,401); shape, bones, clips and hurt shapes are as they were. The file is 3,528 kB (was 3,082). Put right on the
generator's own picture, at its full size and no further than this (`tools/creatures/mends/nyarlathotep.py`): “linen gone grey and wet” (its sheet): it came a
dry light grey, and in the game stood as white as the Pharaoh's own. Soaked, a cloth's folds are black and its ridges glint: the two are drawn apart about a
darker middle, the highest lights left where they were; and it is the darkest where it drags. “crowned with a golden pshent that glowed with inherent light”
(The Dream-Quest of Unknown Kadath). It was made as the painted reliefs have it, the crown of the north red, faded to rose behind, and that of the south
white: all of it is gold, as the band already was. White is lighter than gold can be. Swart to the finger ends: his face is a warm brown, and the arm had come
redder, with a cold rose sheen down it that by the moon was a white man's skin. It has the face's brown, and its sheen the same brown in the light. The last
form's hands are “dark, all of the one brown skin” (its sheet), so each is darker than the Pharaoh's own (by the lantern his would be rose on a thing so
near), and no two that are side by side of one shade: brown, darker, lighter, and an old man's, dull and spotted.

How it is done, and what a change to the body needs: [CREATURE_MODELS.md](../CREATURE_MODELS.md), "The generator's own picture, worn as it was made". Page sizes, texel counts
and colours "repainted" told above this are the baked page's.

On the Pharaoh the painter has only the light in the glass of the instrument he carries: the filaments no generator made. The crown's light is no longer painted:
the picture's own gold is lit, the more the lighter it is and more toward its top (`glowing` in `nyarlathotep_wear.py`). His eyes have no light; the "languid
sparkle" in them is the picture's.

His hands came redder than his face, with a cold rose sheen: since 2027-01-02 they have the face's brown (`_arm`).

On the last form nothing is painted and nothing is lit: the crown it holds is out. Since 2027-01-02 its linen is "gone grey and wet" on the picture itself (it had
stood as white as the Pharaoh's), its folds black, its ridges glinting, darkest where it drags. Its ten arms and the fingers at the hem are laid anew from the one
arm, in four shades of the one brown skin (`COPIES`; `nyarlathotep_eldritch_wear.py` says which hand has which): each darker than his own: brown, darker,
a woman's and a child's lighter, an old man's dull and spotted. The skin of his face along the rim of the hollow, which the old page had, is not laid again: the rim is torn cloth.
