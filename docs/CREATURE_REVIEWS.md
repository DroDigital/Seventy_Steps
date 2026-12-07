<!-- The §9 review tables Phase 2 asks for on paper (docs/CREATURE_MODELS.md §9, §15 item 2). Nothing here is built: the author decides every replace and cut, and may correct any row, before either horror is keyed. -->

# §9 review tables, on paper: Dr. Muñoz and the Hound

How the numbers are written. Frames are 60 Hz and are the blow **as it is struck** by a first-band horror: wind-up after
`data/bossPace.ts`'s floors (the data's own number in brackets where the floor raised it), then the active frames, then the frames it
is held (`bossPunish.ts`, first band). `reach` is the hit sphere's centre from the body's axis, `r` its radius, `h` its centre above the
feet (the data's fraction times the capsule's height), `arc` in degrees with + to the horror's right, `lunge` the metres the body carries
itself from six frames before the hit to its end. Both bodies are under 1.9 m, so nothing is scaled by size. `p` is the blow's power:
Muñoz's damage is 13 and the Hound's 42 before the band's weights and the standing.

Neither fights beside another horror. Nyarlathotep borrows the most struck blows of each slain horror: what is re-staged below on a
room's machine or on a part he has not will need its own staging in his table, not here.

The tales' words below were checked against Wikisource's texts (2026-12-02; hplovecraft.com answered 503). One word of "The Hound" is
misprinted there ("accused web-wings"), so that phrase is quoted without it.

---

## 1. Dr. Muñoz (`dr_munoz`, "Cool Air", named tier, `caster`, the first horror met)

Where the data stands: `src/data/entities/named.ts` (sprite `humanoid`, scale 2, `canonLooks: true`, weak to fire, speed 2.6 m/s,
sanity aura 2/s); blows in `src/data/bossMovesFirst.ts`; fought only in the cold room of `munoz_rooms` (`src/data/lairs.ts`), a wide
hall with the refrigerating plant's pipes on every wall, two compressors at its rim and icicles overhead (`hallLoreLairs.ts`,
`hallSetsLairs.ts`). Capsule (`data/bodies.ts`): 1.80 m high, 0.36 m in radius. He speaks at his arrival and his fall.

### The body the model will have

- The tale fixes the man: "short but exquisitely proportioned, and clad in somewhat formal dress of perfect cut and fit", a "short
  iron-grey full beard", "an old-fashioned pince-nez shielded the full, dark eyes". The painted frames agree: a grey-haired, bearded
  man in a grey three-piece suit, 1.69 m to the crown in a 1.80 m capsule, about 0.9 m across the hanging arms.
- He is a corpse held by cold and will: "lividly inclined complexion and coldness of touch", and "I could not even perceive that he
  breathed". So the model's idle has **no breath** (§8 asks for breath; his life at rest is a fine tremor of the hands, rime that
  forms and flakes at beard and cuffs, a vapour falling off him). His jaw moves to his two lines; his chest does not.
- Hands: bare, livid, a physician's ("he feex a arm of the plumber", says Mrs. Herrero). The painted attack is three frames of
  **empty hands**: fists drawn to the chest, both hands flung wide with the fingers spread, fists braced at the hips. No blade, no
  pince-nez and no machinery is painted.
- The cold is not his body's: it "was maintained by an absorption system of ammonia cooling, the gasoline engine of whose pumps I had
  often heard", and his room is "full of bottles and machines". In the game that machine is the room (pipes, compressors, the pump
  heard behind the wall) and the bestiary note adds "an ammonia engine to cool his own flesh".
- Proposed instrument on his person, which two blows need for an origin: a small **cooling canister at the left hip with two rimed
  lines up to the shoulder**, and a short hose with a brass nozzle clipped beside it. This is the game's own first design (the generated
  sprite's `gear: ['coat', 'pipes']` draws exactly that: two metal lines from the shoulder to a canister at the hip); the reviewed
  painting dropped it. It sits inside the silhouette at 25 m.
- A blade: not in the tale, not in the painting, only in the moveset ("A physician's cut"). The model carries it in the waistcoat
  pocket and draws it with the right hand as the wind-up.
- What the tale gives and no blow uses: the pince-nez and the eyes he at last bandages ("a spasm caused him to clap his hands to his
  eyes"), the Egyptian incense and spices, the ice, the "dark, slimy trail" (his death already has it).
- Uncertain: whether the author accepts apparatus on his body that the painting does not show; whether a scalpel reads at 400×225
  past 5 m (a 4 cm blade is one or two pixels; a longer amputating knife reads and keeps the line true); how livid the face may go
  before it reads as an anomaly hue; whether a seated or bandaged state belongs to the phase change.

### The table

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale and weight | Verdict |
|---|---|---|---|---|---|---|---|
| `munoz_chill` (`projectile`) | Ranged pressure; phase 1's main blow (weight 2 of 4), 1 of 5 in phase 2. | Wind-up 44, looses on 44, held 48 (93 in all). Three bolts at once, fan 18°, 12 m/s, r 0.24, bracket 4–18 m, flies to 27 m; p 1 each. Drawn as a frosted cog (`shotForms`). | Left arm: unclips the hose's nozzle from the hip, raises it to the shoulder through the wind-up and sweeps it once across. | The nozzle's mouth in the left hand, about 1.3 m up and 0.5 m ahead of his axis; today the bolts leave the axis. | None (bolts). | The tale gives the cold let out at a man ("A rush of cool air greeted me") but not as a weapon; it cannot be his breath, since he has none. A 0.73 s raise and sweep is well within a short, deft man. | **Re-stage.** Same numbers, loosed from the nozzle, never from the mouth. The cog reads as a thrown gear once a hand is seen: see the decisions. |
| `munoz_scalpel` (`combo`) | Close punish, the head of his only chain; phase 1 only (weight 1). | Wind-up 32 (data 18), hit 32–38, runs on after 6. Reach 1.3, r 0.5, h 1.08, arc +50 to −50, lunge 0.5 m; p 1. Bracket 0–2.4 m. | Right hand: draws the blade from the waistcoat in the wind-up and cuts flat across at chest height, his right to his left. | None. | None. | Not the tale's (no blade in it); his profession's. A man 1.69 m tall with a 4 cm blade puts its edge about 0.8–0.9 m from his axis; the volume wounds from 0.8 to 1.8 m. It cannot be performed as it stands: the far half of the volume is empty air. | **Reshape.** Reach 1.3 to about 1.0, r 0.5 to 0.35, lunge 0.5 to 0.8 so the step carries it; the bracket's far end follows (2.4 to about 2.1). |
| `munoz_incision` (link, `combo_3`) | The chain's heavy end: the thrust that punishes a guard held after the cut. His heaviest single hit. | Wind-up 26 (data 24), hit 26–31, held 51. Reach 1.8, r 0.45, h 0.72, arc 0, lunge 1.6 m in 11 frames (8.7 m/s); p 1.5. | Right arm and the whole body: a falling lunge from the cut's end, point low at the belly. | None. | None. | Anatomy only. At full stretch the point is 1.1–1.2 m ahead of his axis; the volume's centre is at 1.8 and its far edge at 2.25: a metre of it is beyond the blade. The lunge's speed is a fencer's best; plausible in phase 1, and the script rightly drops it in phase 2 ("his muscular motions were less perfectly coordinated"). | **Reshape.** Reach 1.8 to about 1.3 with the line from hand to point wounding (`thrust`), r 0.45 to 0.35, lunge kept. It then threatens about 0.5 m less ground; the audit must show it still punishes. |
| `munoz_clasp` (`grab`) | Close punish that no guard stops; the blow that makes standing near him costly. Weight 1 of 4, then 2 of 5. | Wind-up 35 (data 30), hit 35–41, held 50 (91). Reach 1.3, r 0.5, h 1.08, arc +50 to −50, no lunge; unblockable; p 1.4. Bracket 0–1.8 m. | Left hand, bare: the arm reaches out wide and slow from his right and closes across; the painted second attack frame (hands flung wide, fingers spread) is this blow. | None. | None. | The tale's own: "coldness of touch". The hand reaches 0.75–0.9 m from his axis with a lean; the volume's centre is at 1.3. Slow enough (0.58 s) for the body. There is no hold in the simulation: "it does not let go" is the hit-stop, which the clip can show as a grip. | **Reshape, lightly.** Reach 1.3 to about 1.0, r 0.5 to 0.4, and a 0.4 m step added, so the far edge stays at 1.8 m and the bracket does not move. Kept in any case: the tale describes it. |
| `munoz_ammonia` (`toxic_cloud`) | Area denial; phase 2 only (weight 1 of 5). It walks the investigator off a spot, toward or away from him. | Wind-up 40, rises on 40, held 58 (99). Three banks, r 2.2, drifting 0.8 m/s, 4 s, p 0.18 each half-second; they rise 1.7 m from his axis on the prey's side, fanned ±37°. Not struck again for 8 s. | Right hand to the left hip: wrenches open the canister's drain cock; the left hand steadies the canister. | The drain cock at the hip: three low jets ahead of him that pool into the banks. | He visibly opens the cock and steps back half a pace; the banks rise where the jets land. | The tale's own matter and its own event: "a spattering on the floor" and "the pungent odour of ammonia" are how the narrator first learns of him. Any body can turn a cock in 0.67 s. Without apparatus on him the only other origin is a thrown bottle, which is Charles le Sorcier's gesture. | **Re-stage.** Same numbers; needs the hip canister (a decision). Kept in any case: the tale describes it. |
| `munoz_thaw` (`closing_walls`) | Area denial over the whole room; phase 2 only (weight 1 of 5), never twice running. It drives the investigator in from the walls, into the clasp's reach. | Wind-up 40, marked on 40, first burst 48 frames later, 4 frames between spots, held 60 (101). A fuse of spots r 1.2 round the wall (at most 22 m from the room's middle), then a second ring 2.6 m inside it; p 1 a spot. Not struck again for 7 s. | Not his body: the room's plant. His part is a sign only: he turns to the nearest compressor and brings the right arm down, and the pump's note changes. | The wall's pipes, joint after joint; nothing leaves him. | Weak. The pattern follows the pipes on the hall's walls, which exist; nothing he visibly does makes them let go. With the canister he can at least be seen closing his own line as the room's opens. | The tale gives the machine and its failing ("the pump of the refrigerating machine broke down"), not a cold that runs round walls; the id says thaw and the line says cold. No question of weight: he strikes nothing. It is the one blow this body cannot perform. | **Re-stage**, said plainly as a blow of the room that he calls. I do not propose to replace it: the tale has nothing else that fills a whole room, and phase 2 read as the machine failing (ammonia let go, the pipes letting go) is the tale's own second half. |

### The set read whole

- Parts and what they do, as staged above: right hand and blade, two blows (cut, thrust) and the turning of the cock; left hand,
  two (the clasp, the nozzle); hip canister, two origins (the bolts, the banks); the room, one. No part does all the work. The
  canister is the weak link: two blows lean on a thing the painting does not show.
- Without a blow: the eyes and pince-nez, the voice, the ice, the incense. None is owed one: his fight has no blow on the mind
  (the aura does that), no summons and no repositioning, and the tale gives him none.
- Phase 1 (above half his health; weights 2, 1, 1): half ranged pressure, half close punish (one chain a guard meets, one grab it
  does not). Phase 2 (weights 2, 1, 1, 1): close 40%, area denial 40%, ranged 20%; the blade is gone, the clasp doubles and both
  blows of the failing machine appear. That is the tale's order (the deft physician, then the breakdown), and the reshapes keep it:
  no job changes hands, and every reshape shortens a volume to the limb while a step keeps the ground covered.
- The phase change at half health wants its clip from the tale: the pump stalls, he claps his hands to his eyes, pockets or drops
  the blade. Its fall is fixed by `bossDeathsWaking.ts` (frost off him in a white breath, then dark slime from the head, a trail);
  it has no `gore`, so no blade parts him.
- Balance to watch: the three reshapes together take about 0.3–0.5 m off his close game. He is the first horror and costs the bot 0.25
  of a life today (`docs/BALANCE.md`); `BALANCE_WRITE=1 npm run audit` must show the reshapes have not made him cheaper still.

---

## 2. The Hound (`the_hound`, "The Hound", named tier, `pack_hunter`, seventh met)

Where the data stands: `named.ts` (sprite `quadruped`, scale 2.4, `canonLooks: false`, so **the painted design is the authority**;
voice `bay`, speed 5.4 m/s, glow green); blows in `bossMovesFirst.ts`; fought only in the coffin room of `hound_churchyard`, a wide
underground hall with a ring of bone pillars, skulls in niches and chains overhead. Capsule: 1.32 m high, 0.72 m in radius. It does
not speak.

### The body the model will have

- The painting: a skeletal, bone-grey winged dog with the ribs bare, bat wings raised from the shoulders, green lit eyes, a long
  thin tail. Measured off the frames: about 0.95 m at the back, the muzzle carried at 1.05 m, ear tips at 1.45 m (1.7 m when it sits
  up to face you), 1.6 m from nose to rump and 2.0 m with the tail, 0.56 m of leg under the chest, the raised wings 1.8 m across and
  1.6 m at their tips. Head, wings, nose and tail all stand outside the capsule.
- The tale's fused sources: the amulet is "the oddly conventionalised figure of a crouching winged hound"; the thing itself is "that
  dead, fleshless monstrosity", with "phosphorescent sockets and sharp ensanguined fangs", "claws and teeth sharpened on centuries
  of corpses". Fleshless: like Muñoz it has no breath to show; its life at rest is the wings, the tail, the slack jaw and the light
  in the sockets.
- Jaws: the chief instrument. "The skeleton, though crushed in places by the jaws of the thing that had killed it"; St John "was
  seized by some frightful carnivorous thing and torn to ribbons".
- Foreclaws: it "held in its gory, filthy claw the lost and fateful amulet", so the forepaw grasps; a hand more than a dog's foot.
- Wings: "the stealthy whirring and flapping of those ... web-wings circles closer and closer"; "a wide nebulous shadow sweeping from
  mound to mound"; "A wind, stronger than the night-wind, rushed by".
- Throat: "a deep, sardonic bay as of some gigantic hound". It also titters and chatters in Dutch in the tale; the game gives it
  no speech and none is added.
- The jade amulet: the epitaph and the death both need it on the body ("the jade amulet lies where it stood"). The painting has a
  dark band at the throat; the model hangs the amulet there, since a quadruped cannot carry it in a claw and walk.
- The bats: "a closepacked nightmare retinue of huge, sinewy, sleeping bats". They are its death (46 of them stream off it) and the
  churchyard's sound; no blow uses them.
- Uncertain: whether the throat's dark band in the painting is meant as the amulet; how far the wings may open beyond the painted
  1.8 m (a body this size would need three times that to fly, and the hit volumes are cut to the painted span); whether the bare
  ribs may show the green light when it bays (glow is allowed only where the art glows, and the art lights the eyes alone).

### The table

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale and weight | Verdict |
|---|---|---|---|---|---|---|---|
| `hound_snap` (`bite`) | Close punish, quick and light; the commonest blow in both phases (weight 2). | Wind-up 33 (data 20), hit 33–38, runs on after 20. Reach 1.1, r 0.45, h 0.66, arc ±10, lunge 0.6 m; p 0.7. Bracket 0–1.8 m. | Jaws: the head drops from 1.05 m and snaps forward at thigh height. | None. | None. | The tale's: "sharp ensanguined fangs". The muzzle is 0.8 m ahead of the axis and a neck's thrust takes it to 1.1: the volume is where the teeth are. | **Keep.** |
| `hound_snap_2` (link, `bite`) | The second snap: punishes a guard dropped after the first. | Wind-up 18 (data 12), hit 18–23, held 44. Same volume, lunge 1 m; p 0.6. | Jaws again, with a hop of the forequarters that carries the 1 m. | None. | None. | As above. A second snap 0.3 s after the first is a dog's own rhythm. | **Keep.** |
| `hound_pounce` (`lunge`) | Gap-closer at middle distance; weight 1, then 2. | Wind-up 40 (data 24), hit 40–50, runs on after 34. Reach 1.1, r 0.55, h 0.73, arc ±15, lunge 6 m in 16 frames (22 m/s); p 1.3. Bracket 2.5–5.5 m. | Hindquarters spring, wings thrust once at the take-off, forepaws and chest lead. | None. | None. | The tale's ("seized ... and torn to ribbons"). No dog covers 6 m in a quarter-second; a thing that passes as "a wind, stronger than the night-wind" may, if the wings are seen to throw it. The simulation keeps the volume at 0.73 m, so it is a flat bound, not a high leap: the forequarters must stay under about 1 m on every active frame. | **Keep**, staged flat and wing-thrown. |
| `hound_worry` (link, `bite`) | Holds the landing: punishes a roll that ends beside it. | Wind-up 18 (data 14), hit 18–28, held 44. Reach 1.1, r 0.45, h 0.66, arc +40 to −40 over ten frames; p 0.7. | Jaws: one wrench of the head from its right to its left, forefeet planted. | None. | None. | "Torn to ribbons"; the painted third attack frame is this drop onto the forefeet. The arc is one shake, so the clip shakes once in the active frames and may only settle after. | **Keep.** |
| `hound_wings` (`charge`) | Long gap-closer and its heaviest blow with the maul's end; weight 1 in both phases. | Wind-up 44 (data 34), hit 44–62, held 51 (113). Reach 1.2, r 0.9, h 0.92, arc 0, lunge 10 m in 24 frames (25 m/s); p 1.5. Bracket 4–10 m. | Wings: two beats on the spot through the wind-up, then a low stoop with the wings half shut, head and the wings' wrists leading. | None (a body's rush). | None. | The tale's own picture: "a wide nebulous shadow sweeping from mound to mound". The volume is 1.8 m wide, exactly the painted span; if the model's wings open wider in the stoop their tips will pass through a body they do not wound. The hall is 48 m square, so 10 m fits; the bone pillars will stop it short. | **Keep**, with the wings held inside 0.9 m of the axis on the active frames. If the author wants a wider glide the radius must grow with it (a reshape). |
| `hound_dive` (`dive`; added 2026-12-04) | Its blow from the air, the author asking for one; weight 1 in both phases. | Wind-up 56, aloft 6–52 (2.8 m up: a blade passes beneath, a shot interrupts, 17–56), hit 56–66, held 50 (116). Reach 1, r 1, h 0.53, arc 0, lunge 7 m in 16 frames; p 1.3. | Forelegs, with the jaws: it rises on its wings, hangs turned to its prey, drops and comes in flat. | None (a body's fall). | Its rise: the wings' beat and the body going up. | "The stealthy whirring and flapping of those accursed web-wings". The capsule stays on the ground; only the picture rises, and the blade's passing. | **Added**, the volume as the pounce's, flat. |
| `hound_maul` (`combo`) | Close punish, the head of the long chain; weight 1, then 2. | Wind-up 33 (data 20), hit 33–39, runs on after 6. Reach 1.3, r 0.5, h 0.79, arc +60 to −60, lunge 0.8 m; p 0.8. Bracket 0–2.4 m. | Right foreclaw, **reared**: it goes up on its hind legs with the wings thrown wide for balance (the painted second attack frame) and rakes across from its right. | None. | None. | "Claws and teeth sharpened on centuries of corpses". A dog's foreleg cannot sweep 120° at hip height from all fours; reared, the shoulder is free and the claw is at the right height. Its reach is the doubt: about 1.0 m from the axis against a volume centred at 1.3. | **Re-stage** (reared). If the overlay's worst gap passes 0.15 m, reshape reach 1.3 to about 1.1; the other way to fill the volume is to rake with the opened wing's thumb-claw, which the line also allows. |
| `hound_maul_2` (link, `combo_2`) | The chain's second rake, from the other side: punishes a sidestep toward its left. | Wind-up 18 (data 14), hit 18–24, runs on after 8. Reach 1.3, r 0.5, h 0.73, arc −60 to +60, lunge 0.6 m; p 0.8. | Left foreclaw, still reared, raking back across. | None. | None. | As above; two rakes 0.4 s apart while reared is a bear's rhythm and suits a body with wings to hold it up. | **Re-stage**, with the first. |
| `hound_maul_3` (link, `combo_3`) | The chain's heavy end, rolled rather than guarded. | Wind-up 28, hit 28–33, held 51. Reach 1.3, r 0.6, h 0.53, arc 0, lunge 2 m; p 1.5. | Jaws: it falls forward out of the rear onto the prey, the bite landing low with the body's weight behind it. | None. | None. | The tale's jaws again. Falling from the rear gives the 2 m and the low height for nothing, and the 0.47 s wind-up is the top of the rear held: a tell that shows itself. | **Keep.** It is better for the re-staging before it. |
| `hound_bay` (`roar`) | Pressure on the mind; phase 2 only (weight 1 of 8). Its one blow that reaches past 10 m. | Wind-up 32, takes sanity over 32–50, held 44 (94). Reach 18 m all round, no harm to the body; 1.2 × its sanity damage of 8. | Head and throat: it plants all four feet, throws the head back and bays, the wings dropping. | The open jaws, head high at about 1.5 m; the eyes flare green as the art's glow allows. | None on the ground; the cry is the pattern and the planted stance is its cause. | The tale's centre: "the faint deep-toned baying of some gigantic hound", "a deep, sardonic bay". A fleshless thing has no lungs to fill, so the wind-up is the head going back, not a breath. | **Keep.** |

### The set read whole

- Parts and what they do: jaws, four blows of nine (both snaps, the worry, the maul's end); foreclaws, two (the rakes) and the
  pounce's landing; wings, one blow and the take-off of another; throat, one. The jaws carry the most, as the tale's hound should,
  but each of them is a different head: a low snap, a shake, a falling bite. No part does all the work.
- Without a blow: the tail, the amulet, the bats, the eyes. The tail is the part §11 may take off mid-fight, since no blow uses
  it. The amulet has to be on the body for the death and the epitaph and does nothing in the fight. The bats are the one notable
  thing of this tale with no blow; they would give it what it lacks (anything at range before phase 2, any area denial), but that
  is a blow added, which changes a first-band balance and is not mine to propose under §9's verdicts.
- Phase 1 (above 40% health; weights 2, 1, 1, 1): close punish three in five, gap-closers two in five. Phase 2 (weights 2, 2, 1, 1,
  2): close four in eight, gap-closers three in eight, the mind one in eight. A hunter that only closes and bites, with the bay
  kept for the end: the mix is unchanged by anything above, since nothing is replaced, cut or moved in the script.
- The phase change at 40% wants the first bay as its clip (the tale's sound become "a certain and dreaded reality"). Its arrival
  keeps `cutscenesMore.ts` (heard far off, then the howl at 3.0 s with the camera low at its flank: the jaw must be open on that
  beat). Its fall is `bossDeathsWaking.ts`: it comes apart into bats from 8% to 75% of the death, the far howl at 60%, the jade left
  on the ground at 85%; no `gore`, so nothing is cut.
- Speeds to be honest about: 22 and 25 m/s through the pounce and the stoop against a run of 5.4 m/s. On a sprite that was a slide;
  on a model it will read as a slide too unless the wings are seen to do it. I could not judge that on paper.

---

## For the author to decide

**Replaces and cuts proposed: none, for either horror.** Every blow has a job no other does, and eleven of the fifteen rest on the
tales' own words (all nine of the Hound's, Muñoz's clasp and his ammonia), which §9 forbids replacing or cutting. What I propose instead is 7 keeps, 5 re-stagings and 3 reshapes:

| | keep | re-stage | reshape | replace | cut |
|---|---|---|---|---|---|
| Dr. Muñoz (6 blows) | 0 | 3 (`munoz_chill`, `munoz_ammonia`, `munoz_thaw`) | 3 (`munoz_scalpel`, `munoz_incision`, `munoz_clasp`) | 0 | 0 |
| The Hound (9 blows) | 7 | 2 (`hound_maul`, `hound_maul_2`) | 0 | 0 | 0 |

Decisions that are yours all the same, since the stagings rest on them:

1. **Muñoz's canister.** May the model wear the hip canister, its two lines and a hose, as the generated sprite did and the reviewed
   painting does not? `munoz_chill` and `munoz_ammonia` have no origin on his body without it. If no: the bolts are flung by the left
   hand from inside the coat and the ammonia comes from a bottle broken at his feet, which is close to the Alchemist's gesture.
2. **The cog.** His bolt is drawn as the pump's frosted gear. Loosed from a nozzle or a hand it will read as a thrown machine part.
   Keep the cog, or let the shot form become rime or ice (the tale's own)? A look, so yours.
3. **The blade.** A scalpel proper, or a longer amputating knife that reads at the game's resolution? The line names neither.
4. **`munoz_thaw` as a blow of the room.** Accept that his body only gives the sign, or ask for it centred on him instead (a
   different pattern, and then a reshape with a new line).
5. **The three reshapes' numbers** (scalpel, incision, clasp), which shorten his close reach by 0.3–0.5 m with steps to make it up.
6. **The Hound's rakes:** reared foreclaws (my choice, the painted frame's), or the opened wings' thumb-claws.
7. **The Hound's wings:** held to the painted 1.8 m in the stoop, or opened wider with the volume widened to match.
8. **The amulet at the throat**, and whether the bats, which have no blow, should have one in a later pass.

Lines under UNMADE that would become untrue:

- **None becomes untrue by what is proposed.** The reshapes keep "quick and narrow, then the point" and "It reaches wide: roll back
  from it"; the rakes stay "Claw, claw, and the jaws" by either staging; the stoop stays "sweeps low and far".
- **One is already untrue at times, and a model will show it:** `munoz_thaw`'s "Stand in toward him until it has passed." The two
  rings are laid about the middle of the room (`systems/courtPlans.ts` `rim`), not about him, and he is a caster who backs away
  toward the walls; when he stands in the rings' band the line sends the investigator into it. True wording would be "Stand in toward
  the middle of the room until it has passed." I have not changed it; it is listed for you.
- **One is true only as a figure:** `munoz_chill`'s "The cold comes in a breath of three." It must not be staged as his breath
  ("I could not even perceive that he breathed"). Read as a gust it stands; if you want no doubt, it is the line to reword.
- **One describes what the simulation does not do:** `munoz_clasp`'s "it does not let go." There is no hold; the clip can show a grip
  for the hit-stop's frames, and the line then reads true enough.
- No field note, bestiary line, epitaph, card, caption or spoken line of either needs a word changed. Two of them bind the model: the
  Hound's epitaph and death ("The amulet goes back to the grave", "the jade amulet lies where it stood") need the amulet on the body,
  and Muñoz's bestiary note ("an ammonia engine to cool his own flesh") is the game's own warrant for the canister.

What I could not judge on paper: whether the reshaped volumes still let the bots' audit fell him at the first horror's balance;
whether the pounce and the stoop read as flight or as a slide; whether a blade or a nozzle is visible at 400×225 from 10 m; the
radius of the fight's circle in the two halls (the rings of `munoz_thaw` are laid from it), which I read from the room's size, not
from a running game.

---

## Decided (2026-12-02)

The author: "you decide what's better". Nothing is replaced or cut; the verdicts above stand, on these choices, and are built in
Phase 4:

1. **Muñoz's canister: worn.** A canister at the left hip, two rimed lines up to the shoulder, a short hose with a brass nozzle clipped
   beside it: the game's first design, and the bestiary's own warrant ("an ammonia engine to cool his own flesh"). `munoz_chill` leaves
   from the nozzle, `munoz_ammonia` from the drain cock.
2. **His bolt: rime, not the cog.** Loosed from a nozzle, a gear reads as a thrown machine part; the shot form becomes a burst of rime
   (the tale's "rush of cool air"). Its sound and colours stay its own.
3. **His blade: a longer amputating knife**, drawn from the waistcoat in the wind-up: it reads at 400×225 past 5 m, and "a physician's
   cut" stays true.
4. **`munoz_thaw`: the room's blow, which he calls**, as staged above; its line is reworded where it is untrue: "Stand in toward the
   middle of the room until it has passed." (a changed line, listed for the author with its translations in Phase 4).
5. **The three reshapes** (scalpel, incision, clasp) as proposed; `BALANCE_WRITE=1 npm run audit` must show he still punishes.
6. **The Hound's rakes: reared, by the foreclaws** (the painted second attack frame).
7. **The Hound's wings: inside the painted 1.8 m** on the stoop's active frames, so the volume stays as it is.
8. **The amulet at the throat**; the bats keep no blow (they are its death and its churchyard's sound).

`munoz_chill`'s "breath of three" is kept, read as a gust from the nozzle; `munoz_clasp`'s "it does not let go" is shown by a grip
held through the hit-stop.


---
---

<!-- Phase 5 (docs/CREATURE_MODELS.md §15 item 5): the next two horrors met, Charles le Sorcier and the Outsider. Sent on paper first;
the author answered "1.-6.: you decide. everything should be highly lore accurate, don't invent anything (counts for every entity)", and
the verdicts below are decided by that rule (docs/CREATURE_MODELS.md §3). -->

# §9 review tables: Charles le Sorcier and the Outsider (Phase 5, decided 2026-12-04)

Numbers are written as above (60 Hz, first band, wind-up after the floors with the data's own number in brackets, then active, then
held; `h` the centre's height on the capsule). Neither body is over 1.9 m, so nothing is scaled. `p` is power: Charles's damage is 17
and the Outsider's 26 before the band's weights and the standing. Neither fights beside another horror.

The tales' words were checked against Wikisource's texts (2026-12-04): "The Alchemist" as printed in The United Amateur, November
1916, and "The Outsider" as printed in Weird Tales, April 1926. The first has a few misprints ("Muavais", "throw", "harmlesly"),
quoted as corrected.

**The rule** (the author, 2026-12-04): nothing invented. A body, its gear, its powers and its blows are what its tale gives it: what
it names, and what its acts plainly need. A blow is struck by a part or a thing the tale gives the body, in a way its tale shows or
its body plainly can. Where the tale is silent and a body must still be drawn (a clothed man's clothes), the least that its place and
time imply. What is the game's and not a claim about the tale stays the game's: the numbers, the fair-play contract, a blow's colour
as the sign of whose it is, the eldritch variants of a failing mind.

---

## 3. Charles le Sorcier (`charles_le_sorcier`, "The Alchemist", named tier, `caster`, the second horror met)

Where the data stands: `named.ts` (sprite `robed`, scale 2.1, `canonLooks: true`, glow magenta, `gear: ['cowl', 'staff']`, speed
3.4 m/s); blows in `bossMovesFirst.ts`; fought only in the `laboratory` of the lairs (`lairs.ts`), a wide hall of shelves, specimens
and hanging chains about a great still, retorts and flasks, a coffin and a skeleton: the tale's own "alchemist's laboratory" beyond the
Gothic door. Capsule (`data/bodies.ts`): 1.89 m high, 0.42 m in radius. He speaks.

### What the tale gives him

- **His body**, the stranger in the Gothic doorway who names himself Charles: "clad in a skull-cap and long mediaeval tunic of dark
  colour", "His long hair and flowing beard were of a terrible and intense black hue", "his hands, long, claw-like and gnarled, were of
  such a deathly, marble-like whiteness", "His figure, lean to the proportions of a skeleton", eyes like "twin caves of abysmal
  blackness". He has lived "six hundred years".
- **His acts**: at the curse "he drew from his tunic a phial of colourless liquid which he threw in the face of his father's slayer",
  then "leapt backward into the black wood" and was gone "behind the inky curtain of the night"; he spoke the curse ("Survive to reach
  a greater age than thine"); by his own account he seized Robert in a field and "forced poison down his throat", and killed Godfrey
  with an arrow; at the end, with "a shocking sound like the hissing of a serpent", he "raised a glass phial with the evident intent of
  ending my life".
- **Not his**: no staff, knife, dagger or sword is in his hands anywhere; no spell, darkness, vanishing or fire is shown on the page.
  The fire is the narrator's torch, which burns him ("the distorted and blackened form"); the elixir only keeps him alive. The arrow is
  told of, not seen, and no bow is on him in the passage: it is left out.
- **The painted frames** (a hooded robe hiding the face, magenta eyes in the hood, a magenta cloud flung from the hand) and the
  generated sprite's staff are not the tale: by §3 the tale's man is built. His eyes are black caves. His shot was "a skull aflame"
  (`shotForms.ts`): it becomes the tale's glass phial (`phial`, its own form). The colour that marks his blows stays the game's sign
  of whose they are; the phial's glass and the liquid in it are colourless.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `charles_vial` (`projectile`, lobbed) | Ranged pressure and a pool where it breaks; first phase weight 2, second 1. | Wind-up 42, loosed on 42, held 48 (91). One phial at 10 m/s, r 0.32, lobbed; it breaks into a pool r 1 m for 150 frames, 0.12 a tick; p 0.9. Bracket 4–18 m. | Right hand: draws a phial from the tunic and throws it high, underhand (released rising, as a lob leaves), the hiss in his throat as he raises it. | The phial in the right hand. | None. | "A phial of colourless liquid which he threw"; its poison killed the Comte. | **Keep.** |
| `charles_vials` (`projectile_fan`, lobbed) | Ranged pressure in a spread; second phase weight 2. | Wind-up 48, loosed on 48, held 50 (99). Three phials 36° apart at 9 m/s; pools r 0.9 for 150, 0.1 a tick; p 0.7. Bracket 3–14 m. | Right hand: three phials drawn from the tunic at once and flung sidearm. | The phials. | None. | The same phial, thrice. | **Keep.** |
| `charles_splash` (`bite`, its shape its own; **replaces** `charles_vanish` and its link `charles_dagger`) | Close punish, then away: the vanish's repositioning and the dagger's punish in one. Weight 1 in both phases. | Wind-up 30, hit 30–35 at the face's height (h 1.5), reach 1.1, r 0.45, arc ±10; p 1.0; then he leaps back 3.5 m in 14 frames. Bracket 0–3 m. | Right hand: a phial drawn and dashed into the face at arm's length; then both legs, a leap backward. | The phial. | None. | The curse scene itself: the phial "in the face of his father's slayer", then he "leapt backward into the black wood". The vanish (a shadow he goes into and out of at the side) and the dagger are nowhere in the tale. | **Replace.** Its line: "He dashes a phial in your face and leaps back into the dark. Guard it, or be out of his reach." |
| `charles_poison` (`grab`; **replaces** the staff chain `charles_staff`, `_2`, `_3`) | Close punish, no guard holds it; first phase weight 1, second 1. | Wind-up 30, hit 30–36, reach 1.0, r 0.5, h 1.2, arc +30 to −30, lunge 0.8; p 1.3. Bracket 0–1.8 m. | Both hands: the long white hands seize at the throat, and the right brings a phial to the mouth. | The phial at the lips. | None. | "Seized him ... and forced poison down his throat" (Robert, by his own account). The staff is in neither the tale nor the painting. | **Replace.** Its line: "He seizes you by the throat to force his poison down it. A guard will not hold him: roll." |
| `charles_curse` (`roar`, its own; **replaces** `charles_torches`) | Pressure on the mind; second phase weight 1. | Wind-up 40, takes sanity over 40–64 to 12 m; held 30. | Voice: he draws himself up and speaks the curse of the line of C-, the arms at his sides. | His mouth. | His speaking. | "May ne'er a noble of thy murd'rous line / Survive to reach a greater age than thine!" Fire is not his: the torches, a line of fire out of him both ways, are gone. | **Replace.** Its line: "He speaks his father's curse, and it reaches the mind. Keep far from him while he speaks." |
| `charles_elixir` (`pool`) | Area denial. | | | | | The elixir grants "eternal life and youth"; it eats at no one's feet. Its job is done by the phials' pools. | **Cut.** |
| `charles_brand` (`sweep_beam`) | A long sweep. | | | | | A torch's flame; the torch is the narrator's. Its ranged job is the phials'. | **Cut.** |

Read whole: the phials have four blows (thrown, thrown thrice, dashed in the face, forced to the lips), the hands two of them, the
voice one, the legs the leap. Six of his ten blows had no warrant in the tale and go; five stand, each the tale's. First phase: the
phial 2, the splash 1, the poison 1. Second: the phials 2, the phial 1, the splash 1, the poison 1, the curse 1.

**His death** is the tale's: he is burned, the tunic alight (the narrator's torch), then raises his head and shrieks his last words.

---

## 4. The Outsider (`the_outsider`, "The Outsider", named tier, `brute`, the third horror met)

Where the data stands: `named.ts` (sprite `humanoid`, scale 2, `canonLooks: true`, palette mould, `gear: ['tatters']`, speed 3 m/s);
blows in `bossMovesFirst.ts`; fought only in the `mirror` room of the lairs, a ruined castle hall with an enormous mirror at its heart.
Capsule: 1.80 m high, 0.36 m in radius.

### What the tale gives it

- **Its body**, seen in the glass: "the putrid, dripping eidolon of unwholesome revelation", "the ghoulish shade of decay, antiquity,
  and desolation", "in its eaten-away and bone-revealing outlines a leering, abhorrent travesty on the human shape", "in its moldy,
  disintegrating apparel an unspeakable quality"; "the rotting outstretched paw"; "the carrion thing, whose hideous hollow breathing";
  "the glassy orbs"; "something mockingly like myself, yet distorted, shriveled, and decaying like the castle".
- **Its acts**: it climbs, crawls, pushes the trap-door's slab up with its head, staggers ("I had to stagger forward several steps to
  avoid falling"), stumbles, reaches out and touches with its fingers. It cries out at nothing: "I did not shriek, but all the fiendish
  ghouls that ride the night-wind shrieked for me". The revellers, seeing it, scream, flee "blindly and awkwardly", and "several fell in
  a swoon". It strikes no one in the tale; its blows are its paws and its stagger.
- **The painted frames** agree (a man's frame in grey-green rot, clothes in tatters). Built: a shrivelled man stooped a little, the
  flesh eaten to the bone in places, the hands gone to paws, glassy eyes, its antique clothes rotted to rags and mould, wet where it
  drips. It breathes, hollow.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `outsider_rake` (`sweep`) | Close punish far round one side; first phase weight 2, second 1. | Wind-up 32 (data 20), hit 32–38, held 44. Reach 1.4, r 0.5, h 1.08, arc +40 to −110; p 1.0. Bracket 0–2.2 m. | The right paw, raking across and far round its left, the body turning after it. | None. | None. | "The rotting outstretched paw". | **Keep** (reach to 1.25 if the overlay's worst gap passes 0.15 m). |
| `outsider_clutch` (`grab`) | A grab no guard holds; weight 1, then 2. | Wind-up 37 (data 32), hit 37–43, held 50. Reach 0.9, r 0.5, h 1.08, arc ±30, lunge 1.5 m; p 1.4. Bracket 0–1.8 m. | Both paws outstretched, it staggers forward onto them. | None. | None. | The outstretched paw; "I had to stagger forward several steps". | **Keep.** |
| `outsider_shriek` (`roar`) | Pressure on the mind within 9 m; weight 1 in both. | Wind-up 20, takes sanity over 20–44, held 44 (88). | **Re-stage:** not its mouth. It straightens, lifts its face into the light and spreads its arms: it shows itself. | Its face, shown. | The showing; the shriek is about it, not its own. | "I did not shriek, but all the fiendish ghouls ... shrieked for me"; the revellers' screams and swoons at the sight. Its line ("The revellers' shriek, as they saw it") stands. | **Re-stage.** |
| `outsider_topple` (`delayed_slam`) | A slow heavy punish, rolled late; first phase 1, and now the second's 1 (where the flagstones were). | Wind-up 48, hit 48–53, held 55 (108). Reach 1.7, r 0.9, h 0.72, arc ±30; p 1.8. Bracket 0–2.6 m. | The whole body: it sways back on a hollow breath, then falls forward onto its paws and knees. | None. | None. | It stumbles and staggers; "a backward stumble". | **Keep.** |
| `outsider_maul`, `_2`, `outsider_lurch` (`combo`, `combo_2`, `lunge`) | Close punish chain; weight 1 in both. | The maul: wind-up 33 (data 18), hit 33–39, reach 1.3, arc +70 to −50, lunge 0.8; p 0.8. The second: 18 (12), hit 18–24, arc −60 to +70; p 0.8. The lurch: 28, hit 28–36, reach 1.1, r 0.55, lunge 2.4 m; p 1.3, held 48. | The right paw, the left paw, then the whole body pitching in after them, paws first. | None. | None. | The paws; its stagger. | **Keep.** |
| `outsider_stumble` (`charge`) | Gap-closer; second phase weight 1. | Wind-up 42 (data 24), active 14 to **28**, 6 m (about 10 m/s, from 18), bracket 4–9 m; p 1.5. | The whole body in a headlong stagger, each step a fall caught. | None. | None. | Its stagger; 6 m in a third of a second is past any body without wings. | **Reshape** (timing). "Short and sudden" stays true. |
| `outsider_flags` (`quake`) | Area denial. | | | | | The flagstones heaving out from where it falls are a power the tale never gives it (the word "flagstones" is not in it). | **Cut**; its weight goes to the topple. |

Read whole: the paws have four blows, the whole body three, the face one. First phase: the rake 2, the clutch, the shriek, the topple
and the maul 1. Second: the clutch 2, the rake, the stumble, the shriek, the topple and the maul 1.

---

## Decided (2026-12-04)

The author: "1.-6.: you decide. everything should be highly lore accurate, don't invent anything (counts for every entity)". So:

1. **Charles's face: the tale's** (skull-cap, black hair and beard, white face and claw-like hands, lean as a skeleton); his eyes black
   caves, with no light in them.
2. **No staff.** Neither the tale nor the painting gives him one; the staff chain is replaced by the tale's poison forced down the
   throat.
3. **No fire of his.** The torches and the brand go; the curse, his own, takes a place; the fire is the investigator's to bring, and
   burns him at his death as the torch did.
4. **No dagger and no vanish**: replaced by the curse scene's phial in the face and leap back into the dark.
5. **The Outsider's stumble slowed** to about 10 m/s.
6. **The Outsider's shriek a showing**, its sound the screams about it, not its voice. Its flagstones are cut.

Changed and new lines (with their translations, in the four languages): `charles_splash`, `charles_poison`, `charles_curse` new; the
vanish, dagger, staff, elixir, torches, brand and flagstones lines go with their blows.

---

# §9 review tables, on paper: Keziah Mason with Brown Jenkin, and the Black Man (Phase 6)

Numbers are written as above (60 Hz, first band, wind-up then active then held; `h` the centre's height on the capsule; `p` power
against the horror's damage: Keziah's 38, Brown Jenkin's 24, the Black Man's 54). Keziah and Brown Jenkin fight together, so they are
reviewed as one fight (§9). Every proposed number is a starting point: each blow kept or made is fitted to its volumes in the build,
and each horror is recalibrated to the contract of 2026-12-05 (no pause to heal in; the floor of lives in `tests/balance.test.ts`).

The tale's words were checked against Wikisource's text of "The Dreams in the Witch House" (Weird Tales, July 1933) on 2026-12-05,
read whole. Its transcription has a few misprints; none falls in the words quoted. The rule is the author's of 2026-12-04
(above): nothing invented.

**What the tale gives all three, read whole.** Keziah throws nothing: no bolt, hex, wind, dagger or mark on the ground, and she does
not fly or run. The Black Man holds nothing, speaks no word and throws nothing; the book lies open on a table and the quill is
Keziah's. So most of their blows today have no warrant, and this table proposes more replaces than Phase 5's did. Each proposed
replacement is something the tale shows them do, or what their bodies plainly can, doing the old blow's job at its weight.

---

## 5. Keziah Mason and Brown Jenkin (`keziah_mason`, `brown_jenkin`, "The Dreams in the Witch House", named tier, one fight)

Where the data stands: `named.ts`. Keziah: sprite `robed`, scale 2, palette charcoal, `gear: ['witch']`, speed 3.4 m/s, archetype
`boss`, her range kept at 6–12 m; she summons `rat_swarm` in both phases, and her second phase (at half) adds the hooks
`arena_reconnect` and `camera_warp`. Brown Jenkin: sprite `quadruped`, scale 1, palette rust, speed 5.5 m/s, `skirmisher`; it `joins`
her below half her health ("in the walls until she is half spent"), and its own second phase is at 0.4 of its health. Their blows are in
`bossMovesFirst.ts`. They are fought in her hall (`hallSetsEarth.ts`, `hallLore.ts`): the garret, its walls slanting, with rat-holes,
planks, boarded windows, chests, a bench, bowls and a skeleton. Capsules: Keziah 1.80 m high and 0.40 m in radius; Brown Jenkin
0.55 m and 0.30 m. She speaks (`boss:keziah_mason`); Brown Jenkin titters (its sounds).

### What the tale gives Keziah

- **Her body**: "Her bent back, long nose, and shrivelled chin were unmistakable"; "her shapeless brown garments"; "that bent, ancient
  figure in brown"; "a little old woman in rags"; "the crone's withered claws". Her bones were "a rather undersized, bent female of
  advanced years", "mixed with shreds of rotten brownish cloth". Her face is "alight with inhuman exultation"; she is "evilly-grinning".
- **Her light**: "the old woman seemed to radiate a faint violet light"; "Keziah's witch-light which played near Brown Jenkin". At the
  end "the violet light went out and left him in utter blackness".
- **What she holds** (at the rite): "a gleaming, grotesque-hafted knife in her right hand"; "a queerly proportioned pale metal bowl
  covered with curiously chased designs, and having delicate lateral handles in her left".
- **Her acts**: "The old woman always appeared out of thin air near the corner where the downward slant met the inward slant"; "She
  seemed to crystallize at a point closer to the ceiling than to the floor". She "seized Gilman by the shoulders, yanking him out of
  bed and into empty space"; she drags him "after her by his pajama sleeves". At the rite she "raised the huge, grotesque knife above
  the small white victim as high as her right hand could reach". When Gilman stops her, "those murderous claws had locked themselves
  tightly around his own throat": "Her strength was altogether superhuman". She "managed to cross her arms in a singular fashion", and
  Gilman "dragged himself forward along a course determined by the angle of the old woman's arms", "spurred by an impulse he did not
  originate".
- **Her voice and look**: "a croaking voice that persuaded and threatened"; "intoning some croaking ritual"; "the evil, sardonic, and
  seemingly unmotivated stare of the beldame had set him almost shivering"; "a monstrous and invincible evil could flow from the
  sardonic stare".
- **How she moves**: slowly. She never runs, leaps, glides or flies; on the hillside she is "laboriously crawling" and "strained up
  to her knees". She comes and goes by the corner; in 1692 she "had drawn those devices on the walls of her cell and vanished".
- **The house's rats** are the tale's: "the sinister scurrying of rats in the wormy partitions", "the real tenants of the partitions"
  gnawing the rat-hole open again each night. Nobody calls or sends them: neither she nor Brown Jenkin.
- **Not hers**: no bolt, hex, fan of bolts, thrown dagger, wind, wand or broom (a broom is only "the old tales of broomstick rides",
  a guess); no mark or ring on the ground; the sabbath is the cult's, and its fires, dancers and pipes are not her powers. Her `witch`
  gear and the charcoal palette are the frames'.
- **The painted frames** agree with much: a hunched old woman, grey-haired, in a long tattered robe, holding a bowl out in one hand.
  The robe is charcoal where the tale makes her garments brown. Built: an undersized, bent old woman (about 1.45 m to the crown,
  stooped), long nose and shrivelled chin, thin grey hair (the frames'; the tale is silent), clawed old hands, shapeless brown
  garments gone to rags, the bowl in her left hand and the knife in her right, and a faint violet light about her.

### What the tale gives Brown Jenkin

- **Its body**: "no larger than a good-sized rat"; "it had long hair and the shape of a rat"; "its sharp-toothed, bearded face was
  evilly human while its paws were like tiny human hands"; "It had hellishly long, sharp, canine teeth"; "its yellowish-white fangs
  glistened shockingly in that unearthly violet phosphorescence"; "four tiny hands of demoniac dexterity". Its bones: "the long,
  brownish hairs", "the small skull with its savage yellow fangs", "a miniature, monstrously degraded parody of a human skull", paws
  "more typical of a diminutive monkey than of a rat".
- **Its acts**: it would "pop out of the rat-hole in the corner and patter toward him"; it "scuttled", "darting", "scrambled up over
  the brink"; "the furry thing ran up the dreamer's clothing to his shoulders and then down his left arm, finally biting him sharply in
  the wrist just below his cuff". When Gilman strangles her, "he felt something bite at his ankle, and saw that Brown Jenkin had come to
  her aid". At the end "something had eaten his heart out", "virtually a tunnel through his body", and "a large rat-like form suddenly
  jumped out from beneath the ensanguined bedclothes": the tale does not name the eater; the reader is meant to know it.
- **Its voice**: "a kind of loathsome titter". **Its end**: "With one savage kick he sent the morbidity over the edge of the gulf and
  heard it whimper on some level far below."
- **Not its**: claws (its paws are hands), and any size past a good-sized rat.
- **The painted frames** make it a shaggy beast as big as a dog, with a bearded man's face and a rat's clawed feet. Built by the tale:
  a long-haired brown rat of a good size (about 25 cm of body and 20 cm of tail, 12 cm at the shoulder), a small bearded human face
  with long yellow fangs, and four tiny human hands for paws.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `keziah_step` (`teleport`, then `keziah_knife`) | Repositioning, then a close punish; weight 1, then 2. | Wind-up 22; she goes on 22 and comes on 23; up to 30 m. | The whole body: she is gone, and out of thin air at the corner of the room nearest the investigator (or out of the air beside them where no corner is near), forming high and settling, the knife already in her right hand. | None. | None. | "Always appeared out of thin air near the corner where the downward slant met the inward slant"; "crystallize at a point closer to the ceiling". | **Keep** (with the landing fix of 2026-12-05: she forms within the knife's reach). |
| `keziah_knife` (`sweep`) | Close punish; second phase weight 1, and the step's link. | Wind-up 32 (data 18), hit 32–38, reach 1.2, r 0.5, h 1.08, arc +90 to −30; p 1.0. | The right hand: the knife drawn across from her right. | The knife. | None. | "A gleaming, grotesque-hafted knife in her right hand." | **Keep** (its height comes down with her stoop). |
| `keziah_rite` (`delayed_slam`, its own; **replaces** `keziah_sabbath`) | A slow, heavy punish rolled late, where the sabbath's ring was a late mark under the feet; second phase weight 1. | Wind-up 48, hit 48–53, reach 1.0, r 0.6, h 0.9, arc ±20; p 1.3 (the sabbath's). Bracket 0–2 m. | The right hand: she raises the knife as high as her arm reaches, holds it there, and brings it down. | The knife. | None. | The rite's own act: "raised the huge, grotesque knife above the small white victim as high as her right hand could reach". The sabbath's ring of marks lit under the feet is nowhere in the tale. | **Replace.** Its line: "She raises the knife of the rite as high as her arm will reach. Roll as it comes down, not before." |
| `keziah_throttle` (`grab`, its own; **replaces** `keziah_hex`, and is the link of `keziah_arms`) | A close punish no guard holds; first phase weight 2 (the hex's), with the arms' pull bringing the investigator into it. | Wind-up 30, hit 30–36, reach 0.9, r 0.5, h 1.0, arc ±30, lunge 0.8; p 1.0 (the hex's). Bracket 0–1.8 m. | Both hands: the old claws locked about the throat, with a strength past any old woman's. | None. | None. | "Those murderous claws had locked themselves tightly around his own throat. ... Her strength was altogether superhuman." Her two hexes are not hers: she throws nothing. | **Replace.** Its line: "Her claws lock on your throat, and her strength is not an old woman's. A guard will not hold her: roll." |
| `keziah_arms` (`vortex` with no burst, its own, then `keziah_throttle`; **replaces** `keziah_angles` and `keziah_fan`) | Ranged pressure: from far off, she draws the investigator in to her hands; first phase weight 2 (the angles'), second 2 (the fan's). | Wind-up 30, a pull of 2 m/s over 40 frames within 10 m, then the throttle. Bracket 3–10 m. | Both arms: she strains up and crosses them in the singular fashion, and the investigator is drawn along their angle. | Her crossed arms. | The angle of her arms. | "Managed to cross her arms in a singular fashion"; "Spurred by an impulse he did not originate, Gilman dragged himself forward along a course determined by the angle of the old woman's arms." (There the course led him on; here it leads to her.) Bolts glancing off the room's angles, and a fan of six, are not hers. | **Replace.** Its line: "She crosses her arms, and you are drawn along their angle to her. Fight the pull, and roll as she reaches." |
| `keziah_yank` (`grab` that flings, its own; **replaces** `keziah_gust`) | Shoves the investigator off her at close quarters; first phase weight 2, second 1. | Wind-up 26, hit 26–32, reach 1.0, r 0.6, h 1.3, arc ±40; p 0.4 (the gust's), and the hold throws the investigator 4.2 m (the gust's push). Bracket 0–2 m. | Both hands: she seizes the investigator by the shoulders and yanks them off their feet, out into empty space beside her. | None. | None. | "Seized Gilman by the shoulders, yanking him out of bed and into empty space." The witch-wind is not hers: the only wind in the tale carries the chant. | **Replace.** Its line: "She seizes you by the shoulders and flings you into empty space. Roll from her hands, or come back in when you land." |
| `keziah_eye` (`gaze`) | Pressure on the mind at range; second phase weight 1. | Wind-up 34, takes sanity over 34–50 within 20 m. | Her face: she turns her stare on the investigator, grinning. | Her eyes, with no light in them. | Her stare. | "The evil, sardonic, and seemingly unmotivated stare of the beldame had set him almost shivering." | **Keep.** |
| `keziah_croak` (`roar`, its own; **replaces** `keziah_corners`) | Pressure on the mind about her, where the corners denied the ground about her; second phase weight 1. | Wind-up 40, takes sanity over 40–64 within 12 m; held 30. | Voice: she intones, the bowl held up in her left hand. | Her mouth. | Her croaking. | "A croaking voice that persuaded and threatened"; "intoning some croaking ritual". The floor broken along the angles is not in the tale. | **Replace.** Its line: "She croaks her ritual, and the words reach the mind. Keep far from her while she intones." |
| `summon` (the house's rats, `rat_swarm`) | Summons; weight 1 in both phases. | Wind-up 36, the swarm on 40. | **Re-stage:** not her. The rats of the partitions pour out of the garret's rat-holes; she does nothing to call them, and grins as they come. | The rat-holes in the walls. | The rats' own: "the real tenants of the partitions". | The house's rats are the tale's; that she calls them is not. | **Re-stage** (or cut, the author's to choose; see below). |
| `keziah_daggers` (`barrage`) | Ranged pressure in a turning spread. | | | | | Thrown daggers: she throws nothing. The arms' pull and the step do the ranged job. | **Cut**; its weight goes to the step (the second phase's step 3). |
| `jenkin_nip` (`bite`) | Close punish; weight 2, then 3. | Wind-up 33, hit 33–38, reach 1, r 0.35, h 0.3, lunge 1; p 0.9. | The jaws: a dart in and a bite at the ankle, and back. | The fangs. | None. | "He felt something bite at his ankle, and saw that Brown Jenkin had come to her aid." | **Keep** (reach, radius and height come down to a rat's body: the ankle's height). |
| `jenkin_hands` (`grab`) | A close punish no guard holds; first phase weight 1. | Wind-up 34 (data 22), hit 34–40, reach 0.8, r 0.5, h 0.33; p 1.2. | **Re-stage:** the four tiny hands: it runs up the clothing to the shoulder and down the arm, and bites the wrist. | The fangs. | None. | "Ran up the dreamer's clothing to his shoulders and then down his left arm, finally biting him sharply in the wrist." | **Re-stage.** Its line stands. |
| `jenkin_gnaw` chain (`combo`, `combo_2` ×2, `jenkin_heart` `combo_3`) | Close punish chain; weight 1, then 2. | Bites at 33–39, 18–24, 18–24 (p 0.7 each, h 0.3); the heart: wind-up 26, hit 26–31, reach 1.1, r 0.5, **h 0.3**, lunge 1.2; p 1.5. | The jaws, three bites low; then the heart: it leaps and runs up the body to the chest. | The fangs. | None. | The bites at the ankle and the wrist; "something had eaten his heart out" (the tale leaves the eater unnamed, as its reader is meant to know it). | **Reshape** (the heart's height from 0.3 to the chest's, about 1.25). The line stands. |
| `jenkin_scurry` (`lunge`) | Gap-closer; second phase weight 1. | Wind-up 34, 5.5 m in 14 frames (about 24 m/s), hit 40–48; p 1.4. | The whole body: out of a rat-hole and pattering across the floor at the investigator's feet. | None. | None. | "Pop out of the rat-hole in the corner and patter toward him"; it "scuttled", "darting". 24 m/s is past any rat. | **Reshape** (timing: about 8 m/s, 5.5 m in 40 frames). The line stands. |

Read whole. Keziah: the knife has two blows (the cut, the rite), the hands three (the throttle, the yank, and the arms' pull that
feeds the throttle), the face one (the stare), the voice one (the croak); the corner is her way in (the step), and the house's rats
come of themselves. Seven of her ten own blows had no warrant: six are replaced by five of her acts, at their weights, and one is cut.
Brown Jenkin: the jaws have three blows, the hands one, the whole body the scurry; every one is its tale's, two reshaped to a rat's
body.

Proposed phases. Keziah's first: the arms 2, the yank 2, the step 1, the rats 1, and (in the hex's place) the throttle 2. Her second:
the arms 2, the step 3, the stare 1, the rats 1, the croak 1, the rite 1, the yank 1, the knife 1. Brown Jenkin's are as they are.
Her range shrinks from 6–12 m to the arms' 3–10 m: with nothing to throw she has no cause to keep away. Brown Jenkin coming out of the
wall when she is half spent is the tale's: it comes "to her aid" while she struggles.

**Their deaths.** Brown Jenkin's is the tale's (kicked over the brink, whimpering far below). Keziah's today is half the tale's: the
crucifix's chain takes her by the throat, as it did; then "she slips out by the angle she came, drawn small into the garret's
corner", which the tale does not give. Proposed: the chain at her throat, her claws at it, and she sinks to the floor and lies still
as the violet light about her goes out ("he let her rest on the floor where she had fallen"; "the violet light went out"). Her
cackle at the start of her death becomes a choked croak.

---

## 6. The Black Man (`black_man`, "The Dreams in the Witch House", named tier, `mind_thief`)

Where the data stands: `named.ts` (sprite `humanoid`, scale 2.6, palette charcoal, glow purple, `gear: ['tall', 'coat']`, speed
3.8 m/s, range 5–10 m); his blows in `bossMovesFirst.ts`; his second phase adds the `decoys` hook (false copies a failing mind sees).
He is fought in a demo arena (`arenaSetsEarth.ts`, `arenaHousesEarth.ts`, `arenaWaysEarth.ts`, `arenaStyles.ts`): the witches' sabbat
on the island, white earth, thirteen standing stones with their fires, and the old white stone with the book laid on it. Capsule:
2.34 m high and 0.47 m in radius. He speaks in the game (`boss:black_man`), and in the tale "the man did not speak": recorded lines do
not change (§1), so this is reported, as §3 asks (and see 7 below). The tale does not set him in the ravine or at the sabbath: the revels are held there, and he is the
cult's, but he is seen only in the peaked loft and in the alley. Where he is fought is the game's.

### What the tale gives him

- **His body**: "beyond the table stood a figure he had never seen before—a tall, lean man of dead black colouration but without the
  slightest sign of negroid features; wholly devoid of either hair or beard, and wearing as his only garment a shapeless robe of some
  heavy black fabric." "His feet were indistinguishable because of the table and bench, but he must have been shod, since there was a
  clicking whenever he changed position." "The man did not speak, and bore no trace of expression on his small, regular features."
- **His acts**: "He merely pointed to a book of prodigious size which lay open on the table"; "There was a dark open doorway on the
  right, to which the black man silently pointed"; "Ahead was the robed black man"; Gilman went on, "halting only when seized and
  choked by the waiting black man". Brown Jenkin "was rubbing itself with a kind of affectionate playfulness around the ankles of the
  black man". He is named "the 'Black Man' of the witch-cult", "the immemorial figure of the deputy or messenger of hidden and terrible
  powers"; the signing is demanded by Keziah ("He must sign the book of Azathoth in his own blood").
- **Not his**: the book in his hands, a pen, a quill (Keziah's), ink, writing, a signature on the ground, bolts, a beam, rows of a
  coven, broken ground, a dream cloud, a pull and a blast, a hood, eyes that shine, a purple glow. The accounts of a "huge robed negro"
  are the revellers' and a newspaper's, the tale's racial framing: by §3 nothing of it is carried. The narrator's own words build him.
- **The painted frames** make him a tall figure in a hooded black robe, faceless in the hood but for two violet eyes. Built by the
  tale: a tall, lean man (about 1.95 m), bare-headed and hairless, his skin a flat, dead, lightless black, as no living man's is, with
  small regular features that never move; one shapeless robe of heavy black cloth to the ground, his feet unseen, and a click at each
  step he takes. No light about him.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `blackman_regard` (`gaze`) | Pressure on the mind at range; weight 1 in both, and the dream cloud's 1 in the second. | Wind-up 40, takes sanity over 40–64 within 24 m. | His face: he stands still and looks, with no expression at all. | His eyes, unlit. | His look; it is the sight of him that takes the mind, as the Outsider's showing does. | "Bore no trace of expression on his small, regular features." | **Keep** (the eyes lose their violet light). |
| `blackman_draw` (`vortex`, then **`blackman_choke`** in place of the burst) | Ranged pressure: he draws the investigator to him; first phase 1 (the procession's), second 2 (its own and one of the procession's). | Wind-up 24, the pull 2.6 m/s over 60 frames within 13 m; then the choke. Bracket 4–13 m. | His right arm: he points, silent, and the investigator goes where he points: to him. | His pointing hand. | His pointing. | "He merely pointed to a book of prodigious size"; "a dark open doorway on the right, to which the black man silently pointed". The blast at its end (81 at 5.1 m about him) is not his. | **Re-stage** the pull; **replace** the burst with the choke. Its line: "He points, and you go where he points. Fight the pull, and roll as his hands come up." |
| `blackman_choke` (`grab`, its own link; **replaces** `blackman_draw_burst` and `blackman_signature`) | The close punish both his chains end in. | Wind-up 16, hit 16–22, reach 1.1, r 0.5, h 1.5, arc ±30; p 1.3 (between the signature's 1.1 and the burst's 1.5). | Both hands, at the throat, lifting. | None. | None. | "Seized and choked by the waiting black man." | **Replace.** (A link, with no line of its own.) |
| `blackman_door` (`teleport`, then `blackman_choke`) | Repositioning, then a close punish; first phase weight 1, second 1 (the crosses'). | Wind-up 26; he goes on 26 and stands on 27. | **Re-stage:** he is simply there, ahead of the investigator where they are going, waiting. | None. | None. | "Ahead was the robed black man"; "the waiting black man". The ground marked for a signing is not in the tale. | **Re-stage** (with the landing fix: ahead, within the choke's reach). Its line: "He is waiting ahead of you, where you were going. Turn aside before his hands close." |
| `blackman_seize` (`grab` with a lunge, its own; **replaces** `blackman_ricochet` in the first phase and `blackman_fan` in the second) | A close punish no guard holds, from a step off. | Wind-up 34, hit 34–40, reach 1.1, r 0.5, h 1.5, arc ±30, lunge 1.6; p 1.2. Bracket 0–2.8 m. | Both long arms, reaching as he steps in. | None. | None. | "Seized and choked." Bolts glancing off walls and a fan of them are not his: he throws nothing. | **Replace.** Its line: "His long hands reach for your throat as he steps in. A guard will not hold them: roll." |
| `blackman_strike` (`sweep`, its own; **replaces** `blackman_sweep`, and the second phase's ricochets) | Close punish a guard can hold, where the beam swept wide; first phase 1, second 2. | Wind-up 30, hit 30–36, reach 1.6, r 0.5, h 1.3, arc +80 to −60; p 1.1. Bracket 0–2.4 m. | His long right arm swept across, the back of the hand. | None. | None. | No beam leaves him. The tale shows him seize and choke; a blow of a tall man's long arm is what his body plainly can (§3: "in a way the tale shows or the body plainly can"). | **Replace.** Its line: "His long arm sweeps across. Guard it, or step inside his reach." |
| `blackman_stride` (`charge`, its own; **replaces** `blackman_ink`) | Gap-closer, where the ink was his pressure at range; weight 1 in both (in the second, one of the procession's). | Wind-up 30, 6 m in 36 frames (10 m/s, the Outsider's stumble's pace), hit on the last 10 frames; p 1.2. Bracket 4–9 m. | The whole body: long, silent strides, the clicks quick under the robe. | None. | None. | "There was a clicking whenever he changed position." He throws no ink; there is no ink in the tale. | **Replace.** Its line: "He comes on in long strides, the clicks quickening. Roll aside as he arrives." |
| `blackman_files` (`procession`), `blackman_crosses` (`quartering`), `blackman_sabbath` (`dream_cloud`) | Area denial; the mind. | | | | | Rows of the coven, the ground broken in eight, the sabbath's dream drifting after one: none is his, and he is not shown at the sabbath at all. | **Cut**: the procession's weights to the draw and the stride, the crosses' to the door, the dream's to the regard. |

Read whole. The hands have four blows (the choke, the seize, the strike, and the point that draws), the face one, the whole body two
(the stride, and the waiting ahead). Nine of his twelve blows had no warrant: six are replaced by four of his own (what he does on the
page, and what his body plainly can), and three are cut. Proposed phases. First: the regard 1, the door 1, the draw 1, the seize 1, the strike 1,
the stride 1. Second: the regard 2, the draw 2, the door 1, the seize 1, the strike 2, the stride 1. His range shrinks from 5–10 m to
the draw's 4–13 m and the hands' reach. He becomes a silent pursuer whose every chain ends at the throat, which is all the tale shows
of him. His shot form (`quill`) goes with his bolts; his decoys (the failing mind's) stay.

**His death.** The tale gives none: he is never wounded. Today he "is not wounded: the black of him runs out of his shape like ink
into the dark, and the book is shut", with violet motes at his head at the end. Proposed: keep it, without the motes (the violet is
Keziah's light, not his) and without "ink" in its words (there is no ink in the tale): the dead black of him goes into the dark.

---

## For the author to decide (Phase 6)

Under your rule ("highly lore accurate, don't invent anything") each of these has a clear answer, which I recommend; they are listed
because each changes the fight a great deal, and §9 leaves every replace and cut to you.

1. **Brown Jenkin at the tale's size**, a good-sized rat (about 12 cm at the shoulder), not the frames' dog-sized beast. A blow already
   "comes down to a body too short for it", so the investigator can strike him. *Recommended.*
2. **Keziah undersized and bent** (about 1.45 m, from her capsule's 1.8), and **the Black Man tall and lean** (about 1.95 m, from
   2.34). Their capsules and the numbers scaled by them follow. *Recommended.*
3. **Keziah's blows**: the rite, the throttle, the arms, the yank and the croak replace the hexes, the angles, the fan, the gust, the
   corners and the sabbath ring; the daggers are cut. *Recommended* as the table has it.
4. **The house's rats**: re-staged as the house's own, coming out of the rat-holes of themselves (recommended), or cut, leaving Brown
   Jenkin as the fight's only summons.
5. **The Black Man's blows**: the choke ends both his chains; the seize, the strike and the stride replace the ink, the ricochets, the
   fan and the beam; the files, crosses and dream cloud are cut. *Recommended.* The strike and the stride are what his body plainly
   can, not what the tale shows; if you would rather he only point, look and seize, their weights go to the seize and the draw.
6. **The Black Man's look**: bare-headed and hairless, dead black skin with small, regular, unmoving features, no hood, no light in
   his eyes, feet hidden under the robe, a click at each step. *Recommended.* By §3 nothing of the tale's racial framing is carried,
   and the narrator's own words already exclude it: "without the slightest sign of negroid features".
7. **The Black Man's voice**: he speaks in the game, and "the man did not speak" in the tale. The recorded lines stay (§1); I
   recommend they play over a face that does not move ("no trace of expression on his small, regular features"), his jaw still.

Changed and new lines (with their four languages) when built: `keziah_rite`, `keziah_throttle`, `keziah_arms`, `keziah_yank`,
`keziah_croak`, `blackman_draw` (rewritten), `blackman_door` (rewritten), `blackman_seize`, `blackman_strike`, `blackman_stride`. The
lines of the hexes, angles, gust, fan, corners, daggers, sabbath, ink, ricochet, sweep, files, fan, sabbath and crosses go with their
blows. The field notes that describe their looks (the Black Man's "never quite the shape of a man, writing in a book with a pen of
ice"; Brown Jenkin's size) are rewritten to match the models when their looks are settled (§3).

## Decided (2026-12-05)

The author: "go", to all seven. So, as recommended, and built in Phase 6:

1. **Brown Jenkin a good-sized rat**: 0.165 m at the shoulder (sprite scale 0.3), its capsule a long low body, 0.27 m wide from nose
   to tail (`sprite.body`), so the cane's arc still finds it on the floor.
2. **Keziah 1.44 m, bent**; **the Black Man 1.95 m, tall and lean**. Their capsules and every height scaled by them follow.
3. **Keziah's blows**: the rite, the throttle, the arms, the yank and the croak, as the table has them; the daggers are cut.
4. **The house's rats** pour out of the garret's rat-holes of themselves; she grins as they come and calls nothing.
5. **The Black Man's chains end in the choke**; the seize, the strike and the stride replace the old blows; the files, crosses and
   dream cloud are cut. The strike's reach is 1.2 m (the table's 1.6 was past what his arm can, swept across his body: check.py), so
   "step inside his reach" means a step.
6. **His look**: bare-headed, hairless, dead black, small unmoving features, no hood, no light in his eyes, the feet under the robe,
   and a click at each footfall (`OWN_STEP`, data/creatureSteps.ts), whatever the ground.
7. **His recorded lines play over a still face**: his model has no `speak` clip and says so (`model.still`).

---

# Phase 7 on paper: the Colour, the Unnamable, the Voice in the Tomb, the Light-Being (2026-12-06)

Tables only: no clay, no clips, no code. Each tale was read whole on Wikisource (2026-12-06: "The Colour Out of Space" as Amazing
Stories printed it, September 1927; "The Unnamable" as Weird Tales printed it, July 1925; "The Statement of Randolph Carter"; "Beyond
the Wall of Sleep"), and every quotation below is from those texts. What a tale does not give is a question for the author at the
end, not an answer of mine. The numbers shown are the data's as it stands; a new or re-staged blow's numbers are left to the
fair-play contract (`bossPace.ts`, `bossPunish.ts`, the first band) when it is built. All four are bodiless or nearly: none is a
jointed body, and three of the four want the `form` plan (docs/CREATURE_MODELS.md, "The formats").

## 7. The Colour Out of Space (`colour_out_of_space`, "The Colour Out of Space", named tier, `boss`)

Where the data stands: `named.ts` (sprite `orb`, scale 5, palette pallid, glow magenta, no eyes, `outside`; it resists slash, blunt
and shot); its blows in `bossMovesFirst.ts`; both phases carry `camera_warp`. It is fought at its place (`world/places/colour.ts`:
the heath, the farmhouse, the well, the dead orchard), which is the tale's own ground.

### What the tale gives it

- **Its body**: none. "Jest a colour"; "a kind o' smoke"; "jest a cloud of colour like that light out thar now, that ye can hardly
  see an' can't tell what it is"; "some hateful current of vapour"; "the shapeless stream of unplaceable colour"; "that riot of luminous
  amorphousness, that alien and undimensioned rainbow of cryptic poison from the well—seething, feeling, lapping, reaching,
  scintillating, straining, and malignly bubbling". "In terms of matter I suppose the thing Ammi described would be called a gas."
- **Its colour**: "almost impossible to describe; and it was only by analogy that they called it colour at all"; in the plants,
  "hectic and prismatic variants of some diseased, underlying primary tone without a place among the known tints of earth". No hue is
  named anywhere. By day it is a vapour against the sky; by night "a phosphorescent mist".
- **The globule** is its seed, not its body: "a large coloured globule embedded in the substance", glossy, brittle, hollow, three
  inches across; "it burst with a nervous little pop. Nothing was emitted". Nahum: "seeds . . . they growed".
- **Its acts**: it lives in the well ("the well shone at night"; "the moving colours down there"); it brushes past ("he felt himself
  brushed as if by some hateful current of vapour"; "a clammy and hateful current of vapour"); it feeds ("suckin' the life out of
  everything"; "it burns . . . cold an' wet, but it burns"; "it beats down your mind an' then gits ye"; "can't git away . . . draws
  ye"); it passes walls ("what live beast of earth can pass through solid obstacles?"); it shines up out of the well ("shoot up from
  the black pit like a softened ray from a searchlight"; "It was no longer shining out; it was pouring out"); the column "flared
  suddenly stronger and began to weave itself into fantastic suggestions of shape which each spectator later described differently";
  it lights what has lived ("a thousand tiny points of faint and unhalloed radiance, tipping each bough"; "a faint phosphorescence had
  begun to pervade the entire apartment"); the boughs move with no wind ("twitching morbidly and spasmodically, clawing"); at the last
  it "shot vertically up toward the sky like a rocket or meteor", and the farm burst up in "a gleamingly eruptive cataclysm of
  unnatural sparks and substance", "such coloured and fantastic fragments as our universe must needs disown".
- **What it leaves**: the grey brittle death ("collapse, greying, and disintegration"; "dry fragments were scaling off"), and "a fine
  grey dust or ash which no wind seemed ever to blow about".
- **Whom it harms**: "the blasphemy from beyond had not so far hurt any human of unweakened mind"; Ammi, brushed by it, was
  "uninjured".
- **Not the tale's**: a round body (the orb is the seed's shape), any named hue, bolts thrown at a man, dust that drifts.
- **Body plan**: `form`. Ribbons for the stream and the column; `light` for the points on the boughs and the glow on wood; `matter`
  for the sparks and fragments; `distortion` for what it does to the air ("stagnant vapours played strange tricks with the hues of
  the sunlight"). No mesh.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `colour_shaft`, `colour_shaft_2` (`beam`, twice) | Pressure at range; weight 2 in both phases. | Wind-up 48, then 30; the second at 0.7. | The colour itself, as a shaft. | **The well's mouth** (today: itself, at where the investigator stands). | Its brightening. | "Shoot up from the black pit like a softened ray from a searchlight"; "that shaft of unknown and unholy iridescence from the slimy depths". The shaft stands up out of the well; the tale does not turn it on a man. | **Re-stage**: it comes up out of the well. Whether it may then fall on the investigator is question 2. |
| `colour_well` (`pool`) | Area denial; 2, then 1. | Wind-up 36, radius 2.3, 360 frames, 0.15. | The well's water, shining. | The ground where the water lies. | The water. | "Giving dull reflections in the little ground pools where the water had been emptied"; "in the well water . . . evil water"; "cold an' wet, but it burns". | **Keep** (the pools are the well's water, lit by it). |
| `colour_bloom` (`aoe_ring`) | Close punish about itself; 1, then 2. | Wind-up 42, radius 3.6, 0.9. | The whole of it, flaring. | Itself. | Its flare. | "The column of unknown colour flared suddenly stronger." | **Keep.** |
| `colour_blight` (`toxic_cloud`: "the grey dust drifts after you") | Slow pressure that follows; 1 in both. | Wind-up 40, three clouds, radius 2.4, 240 frames. | **Re-stage:** a piece of itself, a vapour, in place of the dust. | Itself. | The vapour's touch. | The dust is "a fine grey dust or ash which no wind seemed ever to blow about": it does not drift. What drifts is the colour: "a detached piece of the phosphorescence appeared to stir furtively in the yard"; "brushed as if by some hateful current of vapour"; "it burns an' sucks". | **Re-stage** (the vapour; the grey is what it leaves on the ground it has crossed). Line rewritten. |
| `colour_globules` (`projectile_fan`, seven) | Ranged pressure, second phase; 2. | Wind-up 50, seven at 8 m/s, spread 90. | | | | The globule is a seed shut in the stone, and it is burst by a hammer; nothing in the tale throws one. What flies is, at the end, "unnatural sparks and substance", upward, and the "points of faint and unhalloed radiance" on the boughs, which stay there. | **Replace or cut**: question 3. |
| `colour_flicker`, `colour_flare` (`teleport`, then a flare) | Repositioning and a close punish, second phase; 1. | Wind-up 22. | The whole of it: it is in one place and then another. | None. | None. | Attic, then the kitchen below, then "a sort of liquid splash" in the well; it "can pass through solid obstacles". It is not seen to cross between. | **Keep** (it goes as a current of vapour, not a blink: "a momentary cloud eclipsed the window"). |
| `colour_column` (`sweep_beam`, two arms) | Area denial, second phase; 2. | Wind-up 50, 50 frames, 14 m, two arms. | The column's own substance, reaching out. | The column. | Its reaching. | "Began to weave itself into fantastic suggestions of shape"; "seething, feeling, lapping, reaching". | **Keep, re-staged** as the column's arms feeling outward (not a ray). |
| `camera_warp` (hook) | The mind. | | | | | "As if some vital element of perspective or chiaroscuro were awry"; Nabby: "the walls and windows shifted". | **Keep.** |

Read whole. Six of the seven blows stand on the page once the shaft is given back to the well and the blight to the vapour; one (the
globules) does not. Two of its plainest acts are not in the set at all: the drawing ("can't git away . . . draws ye") and the
feeding ("suckin' the life out"); and the fight has no use yet for the boughs that claw with no wind, which are the place's. These
are questions 3 and 4.

**Its death.** Today: it goes up like a beam, a little falls back, and the grey spreads. That is the tale ("shot vertically up";
"something feebly rise, only to sink down again"). **Keep.**

## 8. The Unnamable (`the_unnamable`, "The Unnamable", named tier, `invisible_stalker`)

Where the data stands: `named.ts` (sprite `blob`, palette rubber, scale 3.2, six eyes, five tentacles); blows in
`bossMovesFirst.ts`; the second phase carries `camera_warp`. Its lair (`hallSetsLairs.ts`) is the attic: boards, planks, the
willow's roots, a grave.

### What the tale gives it

- **Its body**: "It was everywhere—a gelatin—a slime—yet it had shapes, a thousand shapes of horror beyond all memory. There were
  eyes—and a blemish. It was the pit—the maelstrom—the ultimate abomination." "Some unseen entity of titanic size but undetermined
  nature." The legends: "the thing with the blemished eye"; "what was more than beast but less than man"; "apparitions of gigantic
  bestial forms sometimes visible and sometimes only tangible, which floated about on moonless nights". The bones under the eaves:
  "It had four-inch horns, but a face and jaw something like yours and mine."
- **Its acts**: "a noxious rush of noisome, frigid air from that same dreaded direction, followed by a piercing shriek just beside
  me"; "knocked from my gruesome bench by the devilish threshing of some unseen entity"; "a stifled uproar of gasping and whirring";
  "a vortex of withering, ice-cold wind, and then the rattle of loose bricks and plaster".
- **Its marks**: "two malignant wounds in the chest, and some less severe cuts or gougings in the back"; "welts and contusions of the
  most bewildering character, including the print of a split hoof"; of old, "marks of horns on his chest and of apelike claws on his
  back"; whether such apparitions "had ever gored or smothered" people.
- **Not the tale's**: tentacles; a count of six eyes ("There were eyes": no number); boards bursting up from a floor.
- **Body plan**: `soft` (a mass with morphs: the shapes it puts out are horns, a split hoof, clawed hands, eyes, of the tale's own
  list), and unseen for most of the fight, as its archetype has it ("sometimes visible and sometimes only tangible").

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `unnamable_engulf` (`grab`) | Close punish no guard holds; 2, then 1. | Wind-up 30, reach 1.3, r 0.8. | The whole mass, closing over. | None. | None. | "It was everywhere—a gelatin—a slime"; "gored or smothered". | **Keep** (the smothering). |
| `unnamable_lash` (`tentacle_burst`, 180° round) | Wide close punish; 1, then 2. | Wind-up 26, arc 180 to 0. | **Re-stage:** its bulk threshing across, a hoof and clawed hands thrown out of it, in place of tentacles. | None. | None. | "The devilish threshing of some unseen entity of titanic size"; "the print of a split hoof"; "apelike claws on his back". There is no tentacle in the tale. | **Re-stage** as the threshing. Line rewritten. |
| `unnamable_shriek` (`roar`) | The mind; 1 in both. | Wind-up 18, 8 frames, sanity 1.1. | Itself, unseen. | Beside the investigator. | The shriek. | "A piercing shriek just beside me." | **Keep.** |
| `unnamable_boards` (`eruption`, five marks: "the old boards burst up") | Area denial, first phase; 1. | Wind-up 32, five marks, radius 1.4, delay 46. | **Re-stage:** the house's bricks and plaster, coming down. | The roof and walls. | Its threshing in the house. | "The rattle of loose bricks and plaster." Nothing bursts up. | **Re-stage** (marks where the bricks fall). Line rewritten. |
| `unnamable_rush` (`charge`: "step aside when the air moves") | Gap-closer, second phase; 1. | Wind-up 26, lunge 9, r 1. | The whole of it, unseen, the cold air before it. | None. | None. | "A noxious rush of noisome, frigid air from that same dreaded direction." | **Keep.** |
| `unnamable_maw`, `unnamable_maw_shut` (`vortex`, then a burst) | Ranged pull and its punish, second phase; 1. | Wind-up 26, pull 3.4 m/s within 9 m; the burst 3.6 m. | The pull: itself, as a wind. The end: **its horns**, in place of a blast. | None. | None. | "A vortex of withering, ice-cold wind"; "It was the pit—the maelstrom". What is found at its end is "two malignant wounds in the chest": "marks of horns on his chest". | **Keep** the pull; **re-stage** its end as the goring (question 6). |

Read whole. Every blow has its sentence once the tentacles and the bursting boards are gone: the mass has two (the smothering, the
rush), the horns one, the hoof and claws one, the voice one, the house one. Nothing is cut and nothing is added.

**Its death.** The tale gives none. Today it "boils through its thousand shapes, its eyes opening and shutting, and is only a slime
soaking into the old burying ground", in Manton's own words. **Keep.**

## 9. The Voice in the Tomb (`voice_in_the_tomb`, "The Statement of Randolph Carter", named tier, `stationary_horror`)

Where the data stands: `named.ts` (sprite `spectre`, palette charcoal, scale 2.6, no eyes, speed 0); two blows; its lair is the
vault under the slab, with the wire's end. It speaks (`boss:voice_in_the_tomb`), and the recorded lines do not change (§1).

### What the tale gives it

- **Its body**: none is seen, by anyone who tells of it. It is a voice: "deep; hollow; gelatinous; remote; unearthly; inhuman;
  disembodied". It says one thing: "You fool, Warren is dead!" It is heard twice over: up the telephone wire, and to "well up from
  the innermost depths of that damnable open sepulcher".
- **What is below**: Warren, down the steps, on the wire: "It's terrible—monstrous—unbelievable!"; "Curse these hellish
  things—legions—My God! Beat it!" What they are he does not say and Carter does not see.
- **What is above**: "three immense granite slabs", one pried up; "a black aperture, from which rushed an effluence of miasmal gases
  so nauseous that we started back in horror"; stone steps going down; and, as the voice speaks, "amorphous, necrophagous shadows"
  that "dance beneath an accursed waning moon".
- **Its one act**: the voice. "The first words took away my consciousness."
- **Not the tale's**: a figure, a hand, anything that comes up out of the tomb. The bestiary note's words ("I am dead, and I am
  here. I am down here, where it is warm.") are not in the tale either; the tale's line is the death lore's.
- **Body plan**: none of the eight as a body. Proposed (question 8): a `form` with no figure: `matter` and `distortion` for the
  vapours at the aperture, and nothing else; what is seen is the place's open slab and the wire.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `tomb_voice` (`roar`) | The mind, within 10 m. | Wind-up 30, 20 frames, sanity 0.9. | The voice. | The aperture (and the wire's end). | The words. | "Heard it well up from the innermost depths of that damnable open sepulcher"; "the first words took away my consciousness". | **Keep.** |
| `tomb_hand` (`grab`: "something reaches up out of the tomb") | Its only blow on the body. | Wind-up 40, reach 1.6. | | | | Nothing reaches up in the tale, and nothing is seen. | **Replace or cut**: question 9. The tale's one thing that comes out of the tomb and drives men back is the "effluence of miasmal gases". |

Read whole. It has one act in the tale, and the game has it. Its second blow has no warrant, and the tale offers one bodily thing
in its place (the gases), and one sight that harms no one (the shadows). The fight is otherwise the game's: the tale gives nothing a
man could strike.

**Its death.** Today it "says its last up the wire and goes back down where it came from". The tale gives no end to it. **Keep.**

## 10. The Light-Being from Algol (`algol_light_being`, "Beyond the Wall of Sleep", an ally)

Where the data stands: `allies.ts` (sprite `orb`, palette bone, scale 2.6, glow green, hover 1.5 m, range 4–9 m; `beam` and
`projectile`); `beamStyles.ts` (`prism`), `shotForms.ts` (`flare`), `foeBlows.ts` (cold white to star gold). It fights beside the
investigator and is never fought.

### What the tale gives it

- **Its body**: "my brother of light"; "the luminous one"; "the resplendent aura of my brother of light drew near". Of its kind
  (its enemy is of the same race): "a being of visible yet ethereal structure", "who did not appear to be of human shape", "a
  luminous thing". No colour is given to it: the "green edifices of light" are buildings Slater raved of, not the being.
- **Its acts**: "flying through space and burning all that impeded his progress"; "We floated thus"; it speaks without sound, "soul
  to soul, with silent and perfect interchange of thought"; its purpose is "a flaming cosmic vengeance" on "the oppressor".
- **Algol**: the star is its enemy's place, not its home: "You on earth have unwittingly felt its distant presence—you who without
  knowing idly gave the blinking beacon the name of Algol, the Demon-Star." The brother goes there, and is seen as the new star "not
  very far from Algol".
- **Not the tale's**: an orb, a green light, anything thrown.
- **Body plan**: `form`: `light` (the aura, lit of itself) and ribbons for what it trails in flight; no mesh, no face.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `beam` | The ally's steady harm at range. | The kit's. | The whole of it, its light turned on what stands in its way. | Itself. | Its burning. | "Burning all that impeded his progress." | **Keep.** |
| `projectile` | The ally's second harm at range. | The kit's. | | | | Nothing leaves it in the tale: it burns what it meets. | **Cut**, its share to the beam; or **re-stage** as the being itself flying through its mark ("flying through space and burning"): question 11. |
| hover 1.5 m | How it goes. | | | | | "We floated thus for a little time." | **Keep.** |

Read whole. One blow is the tale's and one is not. Its look wants only the green taken out of it, and its name is question 12.

---

## For the author to decide (Phase 7)

Where the rule ("highly lore accurate, don't invent anything") gives a clear answer I recommend it. Where the tale is silent I do
not answer: those are marked **open**.

1. **The Colour's look**: no orb, a shapeless luminous vapour (`form`): a stream and a column by its acts, points of light on what
   has lived. *Recommended.* **Open:** which hue stands for a colour "without a place among the known tints of earth". The tale
   names none; the game has painted it magenta with a green accent. Keep that, or choose.
2. **The shaft**: it rises from the well's mouth, as the tale has it. *Recommended.* **Open:** may it fall on the investigator where
   they stand (as today), which the tale does not show, or does it only stand and sweep from the well?
3. **The globules**: nothing in the tale throws one. Cut them, their weight to the column (*recommended*), or re-stage them as the
   sparks and fragments of the last burst, which fly upward, not at a man.
4. **Open: the drawing and the feeding.** "Draws ye" and "suckin' the life out" are its plainest acts and it has no blow for either.
   A pull (the kit's `vortex`, with no blast) and a drain are what the words give; whether to add them, and at what cost to the
   fight, is yours. So is whether the orchard's boughs, which "claw" with no wind, strike in the fight or only move.
5. **Open: whom the Colour harms.** It "had not so far hurt any human of unweakened mind", and "it beats down your mind an' then
   gits ye". Whether its harm should lean on the investigator's sanity is a design the tale suggests and does not settle.
6. **The Unnamable's look and blows**: a gelatinous mass that is mostly unseen, with eyes and one blemished, and horns, a split hoof
   and clawed hands put out of it; no tentacles; the lash becomes the threshing, the boards become falling bricks and plaster, the
   maw ends in the horns. *Recommended.* **Open:** how many eyes ("There were eyes": no number; today six), and how many of its
   "thousand shapes" are built beyond the four the wounds name.
7. **Open: is the Unnamable ever seen whole?** Carter never sees it; Manton does, and can say only what is quoted above.
8. **The Voice's look**: no figure. The open slab, the wire, the vapours at the aperture. *Recommended.* **Open:** the tale gives
   nothing a man could strike; what the investigator's blows land on (today the spectre) is the game's, and yours to say.
9. **The Voice's second blow**: the hand is not in the tale. Replace it with the gases that "rushed" from the aperture (the kit's
   `toxic_cloud`) (*recommended*), or cut it and leave the voice alone. **Open:** whether the "amorphous, necrophagous shadows" and
   Warren's "legions" may be shown at all; the tale lets no one see what is below.
10. **The Voice's words**: its recorded lines stay (§1). The bestiary note quotes words that are not in the tale; I recommend the
    note be rewritten on the tale's seven words for the voice, when its look is settled (§3).
11. **The Light-Being's blows**: cut the thrown bolt, its share to the beam (*recommended*), or re-stage it as the being's own
    flight through its mark.
12. **The Light-Being's look and name**: a luminous thing with no human shape and no green (`form`). *Recommended.* **Open:** its
    colour (none is given), and its name: in the tale Algol is its enemy's place and the star it goes to, not where it is from.
    The name is on the page everywhere in the game; reported, not changed.

## Decided (2026-12-06)

The author: "go with all your recommendations, and decide all the open ones". So the recommended parts are as written above, and
the open ones are settled by one rule: where the tale is silent, show nothing new, keep what the game already has if the tale does
not contradict it, and add an act only where the tale names it. Nothing is built yet.

1. **The Colour's look**: no orb; a shapeless luminous vapour (`form`). **Hue: kept**, the game's magenta with its green accent.
   The tale names no tint, so any hue is the game's; this one is already the Colour's in the arena, the fog and the music's cues.
2. **The shaft** rises from the well's mouth and sweeps from there. **It no longer falls on the investigator where they stand.**
3. **The globules are cut**, their weight to the column.
4. **The drawing is added**: one blow, a pull toward the well (the kit's `vortex`, no blast), for "draws ye". **The feeding is no
   new blow**: it is what the column and the vapour do to whoever stands in them, the harm they already deal. **The boughs only
   move**; they strike no one, as in the tale.
5. **Whom it harms**: no new rule. Its harm does not hang on the investigator's sanity; the tale suggests it and does not settle it.
6. **The Unnamable**: look and blows as recommended. **Eyes: six, kept**, one of them blemished (the tale gives no number).
   **Shapes: only the four the wounds name** (the horns, the split hoof, the clawed hands, the gelatinous mass); no others.
7. **The Unnamable is never seen whole.** It stays mostly unseen; a part shows only as it strikes.
8. **The Voice**: no figure. **Blows land on the vapours at the aperture**: the capsule stays where the spectre's stood, so the
   fight's measures do not move, and it is drawn as the gases over the open slab.
9. **The hand is replaced by the gases** (`toxic_cloud`). **The shadows and the legions are never shown.**
10. **The Voice's recorded lines stay.** Its bestiary note is rewritten on the tale's seven words when its look is built.
11. **The Light-Being's bolt is cut**, its share to the beam.
12. **The Light-Being's look**: a luminous thing, no human shape, no green. **Colour: white**, plain light with nothing added.
    **Name: shown as "The Brother of Light"**, the tale's own words for it ("I am your brother of light"), since Algol is where
    its enemy is and where it goes, not where it is from. The id `algol_light_being` stays (no save change). The rename waits on
    one check at build: if any recorded line speaks the old name, the name stays and this is reported instead.

---

# Phase 8 on paper: Father Dagon and Mother Hydra (2026-12-06)

Tables only: no clay, no clips, no code. Both tales were read whole on Wikisource (2026-12-06: "Dagon" as Weird Tales printed it,
October 1923; "The Shadow Over Innsmouth", the book of 1936, its five chapters), and every quotation of a tale below is from those
texts, checked against them by a script. What a tale does not give is a question for the author at the end, not an answer of mine.
The numbers shown are the data's as it stands (the kit's blow with this horror's changes laid over it; reaches are scaled by height
as every blow's is); a new or re-staged blow's numbers are left to the fair-play contract (`bossPace.ts`, `bossPunish.ts`, the
middle band) when it is built. These are the first colossi (§15: "the first colossi, one fight"), so the stoop is reviewed too.

## What the two tales give, and what they withhold

**"The Shadow over Innsmouth" names the two and describes neither.** Both names stand in it once, in one sentence of Zadok Allen's:
"the children shud never die, but go back to the Mother Hydra an' Father Dagon what we all come from onct". Dagon's name stands
elsewhere only in the cult's ("Esoteric Order of Dagon", the Oath, the Hall); Hydra's stands nowhere else. No one in the tale sees
either. It gives them no shape, no size, no colour, no sex beyond the two words Father and Mother, no act, no place (it does not
say they are in Y'ha-nthlei, or at the reef), and it does not say they are Deep Ones, or the oldest of them, or mates. What it
gives is one relation: they are what the Deep Ones and their children "come from".

**"Dagon" describes one vast thing and never names it.** The narrator asks afterwards about "the ancient Philistine legend of
Dagon, the Fish-God"; that the thing he saw is Father Dagon is the game's reading (the entity's `source` is "Dagon"; its death
lore quotes the sentence), and the common one. Neither tale says so.

So the words that can honestly bear on how these two look are three sets, and no more:

1. **The vast thing of "Dagon"** (one sentence, seen once, by moonlight, across water): "With only a slight churning to mark its
   rise to the surface, the thing slid into view above the dark waters"; "Vast, Polyphemus-like, and loathsome"; "it darted like a
   stupendous monster of nightmares to the monolith, about which it flung its gigantic scaly arms, the while it bowed its hideous
   head and gave vent to certain measured sounds"; and what the sight does: "I think I went mad then".
2. **The monolith's carvings in "Dagon"**, which the narrator takes for "merely the imaginary gods of some primitive fishing or
   seafaring tribe" until the thing rises: "damnably human in general outline despite webbed hands and feet, shockingly wide and
   flabby lips, glassy, bulging eyes, and other features less pleasant to recall"; "Of their faces and forms I dare not speak in
   detail"; they are shown "disporting like fishes in waters of some marine grotto" and "paying homage at some monolithic shrine";
   and their size: "one of the creatures was shown in the act of killing a whale represented as but little larger than himself".
   The tale sets the carvings and the thing side by side and does not say they are one kind; that they are is an inference, the
   one the tale plainly invites.
3. **The Deep Ones' bodies in "The Shadow over Innsmouth"**, the only bodies that tale gives the kind the two are parents of: "I
   think their predominant colour was a greyish-green, though they had white bellies"; "They were mostly shiny and slippery, but the
   ridges of their backs were scaly"; "Their forms vaguely suggested the anthropoid, while their heads were the heads of fish, with
   prodigious bulging eyes that never closed"; "At the sides of their necks were palpitating gills, and their long paws were
   webbed"; "They hopped irregularly, sometimes on two legs and sometimes on four"; "I was somehow glad that they had no more than
   four limbs"; "Their croaking, baying voices, clearly used for articulate speech". On the tiara they are "half ichthyic and half
   batrachian in suggestion"; in the water, "the bobbing heads and flailing arms"; on the road, "the ground almost shaking with
   their alien-rhythmed footfalls", "limitless swarms of them".

Two more passages bear on acts and not on looks. In "Dagon" the narrator's dread, which is of the many and not of the one: things
"crawling and floundering on its slimy bed", "worshipping their ancient stone idols", that may rise "to drag down in their reeking
talons" the remnants of mankind; and its last lines, where what comes is heard and not seen: "as of some immense slippery body
lumbering against it"; "God, that hand!". In "The Shadow over Innsmouth", whether they die: "Them things never died excep' they was
kilt violent", against the dream's "The Deep Ones could never be destroyed"; and where they live: "dive down through black abysses
to Cyclopean and many-columned Y'ha-nthlei".

**Silence, marked as silence.** For Father Dagon: the count of his eyes, his colour, his legs and whether he has a tail, anything
below the water he rose from, any blow struck at anyone (the thing in the tale harms no one but by being seen), any speech in
words. For Mother Hydra: everything. No word of either tale describes her body, her size, her voice or anything she does.

**What the game has today.** Both are lathed colossi (`greatOldOnes.ts`: `assembly: { body: 'lathe', palette: 'sea' }`), drawn by
painted frames on a 128-pixel canvas. Father Dagon: 11 m, two eyes, no tentacles, `canonLooks: true`; a capsule 11 m tall and 3.3 m
in radius; painted as "a huge olive-camouflage, purple-blotched gourd-shaped giant with white eyes" (docs/SPRITE_PROMPTS.md). Mother
Hydra: 10.5 m, four eyes, six tentacles, `canonLooks: false`; a capsule 10.5 m tall and 3.15 m in radius; painted as "a dark
gourd-shaped giant with many writhing tentacle arms and white eyes". Both are tall enough for a colossus's three zones
(`ZONES.height` 10; `assemblyShape.ts`): legs to 0.34 of the height, torso to 0.72, head above, each widened to where the paint is
(`REVIEWED_BODY`). They stand in Y'ha-nthlei's temple (`dungeonsWaking.ts`, the `sunken` kit: its vault fallen, so nothing is
overhead), on a ring of stones with a monolith at its centre (`arenaStyles.ts`), and both phases of both carry the `flood` hook:
0.7 m of water over the floor, which slows the investigator by up to 0.35.

**Where the paint departs from the tales.** A gourd is neither tale's: the carved ones are "damnably human in general outline" and
the Deep Ones' forms "vaguely suggested the anthropoid". Father Dagon's arms, the one part the tale names twice over ("gigantic
scaly arms"), are not what the painted body is made of. Mother Hydra's tentacles, her heads (her blow `hydra_heads`) and her four
eyes are no tale's: the only bodies the Innsmouth tale gives her kind have "no more than four limbs" and a fish's head. The many
heads are the Greek Hydra's, which Lovecraft's tale does not bring with the name.

**The body each should have** (the tale outweighs the sprite every time, §3; `canonLooks: false` only means the frames fill in
what the tale leaves unsaid, and since 2026-12-04 they fill in nothing that adds a part).

- **Father Dagon**: a colossus of the jointed plan (docs/CREATURE_MODELS.md, "The formats": 128 bones, two pages, its parts'
  capsules the hurt zones, the stoop a clip). A man's outline grown vast; two long, heavy, scaled arms that can go about a
  monolith; a head that bows; from the carvings, webbed hands and feet, wide flabby lips, glassy bulging eyes. Nothing else. Size:
  11 m, kept: it stands beside a whale "but little larger than himself", and the arms are long enough for a "Cyclopean" stone.
- **Mother Hydra**: the same plan, and the least body the one relation implies: the body of the kind she is mother of, at her
  size. The Deep Ones' own list: greyish-green with a white belly, shiny and slippery, the ridge of the back scaled, a fish's head
  with bulging eyes that do not close, gills at the sides of the neck, long webbed paws, four limbs, going on two legs or on four.
  No tentacles, no second head. Size: the tale is silent (question 5).
- **How the two differ**: by their two tales and nothing else. He is "Dagon"'s (the scaled arms, the human outline, the lips);
  she is the Innsmouth tale's (the fish's head, the gills, the white belly, the hop). Nothing in either marks a sex.
- **The capsules stay** (3.3 m and 3.15 m in radius): the fight's measures do not move. A body of a man's outline is narrower than
  a gourd at the legs, so each stands crouched and broad, arms hanging wide (the Deep Ones go "sometimes on four"; the thing of
  "Dagon" is seen only from the water up), and the bake writes the zones from the parts (§9), in place of the three bands.

## 11. Father Dagon (`father_dagon`, "Dagon", great old one, `boss`, fought with Mother Hydra)

Where the data stands: `greatOldOnes.ts` (health 2550, damage 32; first phase `dagon_monolith` 2, `dagon_arms` 2, `dagon_wake` 1,
`dagon_tide` 1; from half his health `dagon_monolith` 2, `dagon_arms` 1, `dagon_bellow` 1, `dagon_wade` 1, `dagon_breach` 1,
`dagon_tide` 1); his blows in `bossMovesDream.ts`; no summons, no darkness (so that Hydra's marks on the ground can be read).

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale and weight | Verdict |
|---|---|---|---|---|---|---|---|
| `dagon_arms` (`sweep`: "He flings both scaled arms wide about him") | Wide close punish; 2, then 1. | Wind-up 26, arc 110 to -110, reach 1.5, power 1. | Both arms, flung out and round, as about the monolith. | None. | None. | It "flung its gigantic scaly arms" about the monolith. The tale's own act, and the death lore's words: it is kept by rule. Arms that go about a Cyclopean stone cover this arc; 26 frames is quick for 11 m, and "flung" is the tale's word for it. | **Keep.** |
| `dagon_monolith` (`slam`: "He brings his whole weight down") | Heavy close punish that lands late; 2 in both. | Wind-up 36, radius 1, power 1.6. | Both arms raised and brought down together, the trunk following, the head bowing after them. | None. | None. | The tale gives the arms and the bow ("the while it bowed its hideous head"); a body of this weight plainly can. The late landing suits the size. | **Keep**, staged on the arms and the bow. |
| `dagon_wake` (`wind_push`: "The water he wades through is thrown at you") | A shove at short range that a guard holds; 1, first phase only. | Wind-up 32, arc 40 to -40, reach 3, push 4, power 0.4. | One arm and its webbed hand, swept low through the flood. | The water before the hand. | The hand's sweep: the water goes where it is driven. | No word of the tale. He rises from "the dark waters", and the hands are webbed if the carvings are his kind; a hand of this size in 0.7 m of water plainly moves it. Against it: his own rise makes "only a slight churning". | **Keep** on the anatomy, the cause shown: question 10. |
| `dagon_tide` (`tidal_surge`: "A tide comes down the lane he draws") | Ranged area, once, then a long rest; 1 in both. | Wind-up 56, the wave 6.5 m/s and 2.4 wide, lane half-width 7.5, push 3.5, power 1.15, rest 360. | His whole bulk, dropped forward into the flood on both arms. | The water before his chest. | The fall of his mass: the lane is where the water he displaces must go. | No word of the tale: nothing in it raises a wave. It stands only on a vast body in standing water. Nothing draws a lane; the line is rewritten. | **Keep, re-staged** in its cause, or cut: question 10. |
| `dagon_bellow` (`roar`) | The mind, within 14 m; 1, second phase. | Wind-up 34, 16 frames, sanity 1. | The head, bowed, and the wide mouth. | The mouth. | The sounds. | It "gave vent to certain measured sounds. I think I went mad then". The tale's sounds are measured, a chant and not a bellow, and they are given with the head bowed. | **Keep, re-staged**: the head down, the sound measured (the sound's cue, when it is made). Question 12. |
| `dagon_wade` (`charge`: "He wades at you, slow to start and hard to stop") | Gap-closer; 1, second phase. | Wind-up 40, lunge 6, radius 1.2, power 1.5. | The whole body, low in the water, arms forward. | None. | None. | "it darted like a stupendous monster of nightmares to the monolith": the tale's own act, and it is a dart, not a wade. The numbers hold (the wind-up is his gathering down into the water); the going is sudden. | **Re-stage** as the dart. Line rewritten. |
| `dagon_breach` (`aoe_ring`: "He heaves up out of the water in a ring of spray") | Close area about himself; 1, second phase. | Wind-up 48, radius 3.4, power 1.3. | The whole body: down into the flood, then up. | Himself. | His rise: the ring is the water he lifts. | "the thing slid into view above the dark waters": the rise is the tale's, though there it is nearly silent ("only a slight churning"). In 0.7 m of flood an 11 m body cannot go under; he sinks to his arms and comes up. | **Keep.** The quiet rise is his arrival's; this one is a blow. |
| `flood` (hook, both phases) | The ground: the investigator is slowed. | 0.7 m, slow 0.35. | | | | "the dark waters"; the caption's "The sea has come up into the temple." | **Keep.** |

Read whole. Six of the seven stand on the tale's one sentence or on the body it gives: the arms have two (the sweep, the slam),
the whole body two (the dart, the rise), the head and mouth one (the sounds), the hand in the water one (the wake). One, the tide,
has no word and stands on the water alone. No part does all the work. The webbed feet have no blow, and need none: the tale never
shows them. One act the tale does name has no blow: the hand that comes at the end ("God, that hand!") and the talons that
"drag down"; that is question 13.

**The stoop (§8).** The game opens the head after every blow of his own but the bellow (`hurt.ts`, `attacks.ts`: a blow that is
not `special` opens at the end of its active frames, and stays open through its recovery and 24 frames more): the head zone comes
down to within 4.5 m of the ground, a little before the face. That is the tale's own gesture: "the while it bowed its hideous
head". So the stoop is not a pose added for the fight: each of his blows ends in the bow, most plainly the sweep (arms flung
about, then the head down, the sentence whole) and the slam. The blows that bring the head within a blade's reach: `dagon_arms`,
`dagon_monolith`, `dagon_wake`, `dagon_tide`, `dagon_wade`, `dagon_breach`, and a stagger or a parry. Not `dagon_bellow` today,
though it is the one act the tale gives with the bow (question 12).

**His arrival.** Today: he comes up out of the floor as he comes into view (`ARRIVAL`), to a boom and a shake at 0.3 s, the
caption "The sea has come up into the temple.", and his recorded line. The tale: "With only a slight churning to mark its rise to
the surface, the thing slid into view". The clip is the slide up out of the flood, the water barely moved; the shots, beats,
words and timing are kept (§8), and the boom is reported as louder than the tale's rise. His recorded line is English
("Come down, little land-thing"); the tale's thing gives "certain measured sounds" and no words. Recorded lines do not change
(§1); reported. The mouth and throat move by the line's loudness.

**His phase change** (half his health). The tale gives none. Proposed: the one sentence performed whole where he stands, the arms
flung wide and round, the head bowed, the measured sounds; no new light and no change of body.

**His fall.** Today's tale of it: "He bows his head once more and goes down beneath the reef", the sea rising over him. No one
kills the thing in "Dagon"; the bow is the tale's and the going down is the reverse of its rise. **Keep.**

## 12. Mother Hydra (`mother_hydra`, "The Shadow over Innsmouth", great old one, `boss`, fought with Father Dagon)

Where the data stands: `greatOldOnes.ts` (health 2450, damage 33; first phase `hydra_clasp` 2, `hydra_brine` 1, `hydra_heads` 2,
`hydra_spawn` 1; from half her health `hydra_heads` 1, `hydra_spawn` 1, `hydra_brine` 2, `hydra_clasp` 1, `hydra_spit` 1,
`hydra_depths` 1); her blows in `bossMovesDream.ts`; her thrown thing is `tangle` (`shotForms.ts`: kelp and tendrils), her marks on
the ground are drawn as roots (`aoeLook.ts`) and as tentacles (the kit's `tentacle_rise`).

Every blow below is weighed against a tale that gives her nothing of her own. The only warrant any of them can have is the body of
her kind (set 3 above), the dread of "Dagon" for the many, and what a body of her size in water plainly can do.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale and weight | Verdict |
|---|---|---|---|---|---|---|---|
| `hydra_clasp` (`grab`: "Her clasp is wide and slow") | Close punish no guard holds; 2, then 1. | Wind-up 34, reach 1.5, radius 0.7, power 1.4. | Both long webbed paws, closing. | None. | None. | "their long paws were webbed"; the many of "Dagon" would "drag down in their reeking talons". Wide and slow suits 10.5 m. | **Keep.** |
| `hydra_heads`, `hydra_heads_2` (`tentacle_burst`, twice: "Her heads sweep one way, then back") | Wide close punish in two beats; 2, then 1. | Wind-up 30, arc 100 to -100, power 0.6, recovery 10; then wind-up 16, the arc back, 0.6. | **Re-stage:** her two long arms, one across and then the other back, in place of heads. | None. | None. | She has one head in any reading of the tale, and her kind "no more than four limbs". What the tale gives to sweep with is "their long paws" and, in the water, "flailing arms". | **Re-stage** as the paws. Line rewritten. |
| `hydra_spawn` (`tentacle_rise`, three marks that seek: "Three of her spawn creep after your feet, then stop") | Ranged area on marks; 1 in both. | Three marks, seeking at 4 m/s, lock 28, each 1.45 m, power 0.7. | **Re-stage:** her children under the flood, their arms breaking the water, in place of tentacles. | The water at each mark. | Her call (the throat and gills working): they come to it. | She is the Mother of what "we all come from"; her kind come in "limitless swarms" and are seen swimming as "bobbing heads and flailing arms". The tale never shows her with them, and nothing in it has a tentacle. | **Re-stage** (webbed arms out of the water, no bodies added to the fight): question 9. |
| `hydra_brine` (`pool`: "Brine spreads under you and stings") | Lingering area denial; 1, then 2. | Wind-up 32, radius 1.6, 360 frames, tick 0.3. | | | | Nothing in either tale stings, burns or poisons from the water, and nothing on her body is given to loose it. | **Replace or cut**: question 8. The tale's one act of her kind with no blow yet is the hop and its landing: "They hopped irregularly"; "the ground almost shaking with their alien-rhythmed footfalls". |
| `hydra_spit` (`spit`, two lobbed, each leaving a pool: "She spits two at once, high") | Ranged pressure, second phase; 1. | Wind-up 36, two bolts 24 degrees apart, pools 1.3 m for 240 frames. | | | | Nothing in either tale spits or throws. The `tangle` of kelp and tendrils is no tale's. | **Cut** (question 7): ranged pressure in the fight is held by the spawn, the depths and Father Dagon's tide. |
| `hydra_depths`, `hydra_depths_burst` (`vortex`, then a burst: "The depths of Y'ha-nthlei draw you in") | Ranged pull and its punish, once, then a long rest; 1, second phase. | Wind-up 28, pull 3 m/s within 11 m for 54 frames, rest 420; the burst wind-up 16, radius 3.8, power 1.5. | The whole body, going down into the flood; the end: both arms, flung up and out as she comes back. | Herself. | Her sinking: the water follows her down, and is thrown off as she rises. | "dive down through black abysses to Cyclopean and many-columned Y'ha-nthlei" is the going down; "drag down" is the many's in "Dagon". No whirlpool is in either tale; the pull stands on a great body sinking in water. | **Keep**, the cause shown: question 11. |
| `flood` (hook, both phases) | The ground. | 0.7 m, slow 0.35. | | | | The pair's water. | **Keep.** |

Read whole. Of her six blows two stand on her kind's body as they are (the clasp, the depths), two stand once their part is
changed for one the tale gives (the sweep to the paws, the spawn to her children's arms), and two have nothing (the brine, the
spit). With the hop in the brine's place every notable part of a Deep One's body has a blow: the paws two (the clasp, the sweep),
the legs one (the hop), the whole body one (the going under), the voice one (the call that brings the spawn). The gills strike
nothing; they move with the voice. None does all the work.

**The stoop (§8).** The tale gives her no gesture. Her kind goes "sometimes on two legs and sometimes on four", so the stoop is
her coming down onto all four after a blow, the head low before her: no bow, which is his. The blows that bring the head within a
blade's reach today: `hydra_clasp`, `hydra_brine`, `hydra_heads_2` (the end of the chain; the first sweep does not open),
`hydra_spawn`, `hydra_spit`, `hydra_depths_burst` (not the pull), and a stagger or a parry. After the review: the clasp, the
second sweep, the spawn, the hop's landing, the rise from the depths.

**Her arrival.** Today: she sings first, out of the water, her children answer (a chant), then her recorded line. The tale gives
her no arrival; the voice is her kind's ("croaking, baying voices, clearly used for articulate speech"). The shots, beats, words
and timing are kept; the clip is her rise from the flood, the throat and the gills working to the line's loudness.

**Her phase change** (half her health). The tale gives none (question 14).

**Her fall.** Today's tale of it: "She coils down into a whirl of the deep she rose from", turning as she goes under, and her
brood are let go of, and rise. Nothing in the tale kills her; "Them things never died excep' they was kilt violent" is all it
says of such a death. The going under and the turning are kept. A body with a spine and four limbs does not coil: the word is
reported, to be rewritten with her look (§3).

## The two read as one fight

They fight together and strike in turn (`systems/seaBosses.ts`, `SEA_BOSSES`): one may begin a wind-up only when the other's blow
has wholly recovered and 48 frames more have passed; after every three blows between them both hold back until the last is 150
frames behind; the one waiting yields 0.75 m beyond the two bodies' radii. Each changes phase at half its own health, so for a
time one may be in its second phase beside the other's first. Each is felled alone; the achievement wants both. They share no
blow, and none of the proposals gives one's shape to the other: his arms sweep once and wide, hers in two beats; he rises in a
ring, she hops and lands; he shoves water with a hand, she draws it down.

The jobs, as the pair holds them today and after the review:

| Job | First phases, today | Second phases, today | After the review |
|---|---|---|---|
| Close punish | His slam and sweep; her clasp and two-beat sweep. | The same, his sweep and her sweep at less weight. | The same, hers by the paws. Her sweep takes the spit's weight in her second phase. |
| Close area | None. | His rise (`dagon_breach`); the burst that ends her depths. | The same, and her hop's landing in both phases. |
| Gap-closer | None. | His charge. | His dart; her hop closes ground too. |
| Ranged pressure | His wake (short) and tide; her spawn. | His tide; her spawn, spit and depths. | His wake and tide; her spawn and depths. The spit is gone. |
| Lingering ground | Her brine. | Her brine at twice the weight, and the spit's pools. | None: no pool is left in the fight. |
| The mind | None. | His bellow. | His measured sounds. |
| Summons, repositioning | None. | None. | None. |

Balance to be kept. The pair's 5000 health, their damage (32 and 33), the turn, the rest and the breather do not move. The pools
are the one real loss: they are what stays on the floor through the partner's turn (`seaBosses.ts` says so), so with them gone the
fight is plainer to read and somewhat easier, unless the hop's landing is weighed to make it up. That is measured, not guessed, when
it is built: `tests/seaBosses.test.ts` (the two together at their standing) and `npm run audit` with `BALANCE_WRITE=1`; today the
bot loses 0.22 of a life to him alone, 0.36 to her alone and 0.6 to the pair, and the bots must still fell them. His set keeps
all seven blows and its weights; hers goes from six blows to five, and each of her phases keeps its total weight.

Words of the game's that part from the tales, reported and not changed here: the two recorded lines apiece (speech in words, where
the tales give sounds or nothing); the death lore's "with Father Dagon the oldest of the Deep Ones" and the bestiary's "Dagon's
consort" (the tale says neither); the bestiary's "in a body that has not forgotten what it is to be a mother" (the tale gives no
such body: question 4); and the monolith at the temple's centre, which in "Dagon" stands in a chasm of the risen Pacific floor
and not under Devil Reef (the place's, not this phase's).

---

## For the author to decide (Phase 8)

Where the rule ("highly lore accurate, don't invent anything") gives a clear answer I recommend it. Where the tale is silent I do
not answer: those are marked **open**, and under each stands what the Phase 7 rule would decide, so that they can be settled at
once.

1. **Father Dagon's body**: the vast thing of "Dagon", not a gourd: a man's outline grown vast, two great scaled arms, a head that
   bows. *Recommended.* **Open:** may the carved creatures' features (webbed hands and feet, wide flabby lips, glassy bulging eyes)
   be given him? The tale shows the carvings and then the thing, and never says they are one kind.
   By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
   act only where the tale names it): yes, those features and no others. A head and hands must be drawn, the carvings are the only
   words the tale has for them, and the game already holds the two as one.
2. **Open: his eyes.** "Polyphemus-like" may mean a giant, or a giant with one eye; the tale says no more. The game has two.
   By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
   act only where the tale names it): two, kept. The tale does not say one, and the carvings have "eyes".
3. **Open: his colour.** "Dagon" gives the thing no colour at all. The game paints him olive with purple blotches.
   By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
   act only where the tale names it): the game's olive and its blotches, kept, on a scaled skin; he is not given the Deep Ones'
   greyish-green, which is the other tale's.
4. **Mother Hydra's body**: no tentacles, no second head, four limbs: the body of the kind she is mother of, as the Innsmouth tale
   describes it, at her size; greyish-green with a white belly in place of the dark paint. *Recommended.* **Open:** whether anything
   marks her as a mother (the bestiary's "a body that has not forgotten what it is to be a mother"), or as other than a Deep One
   grown vast; and her eyes (the game has four).
   By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
   act only where the tale names it): nothing marks it. She is a Deep One's body at her size and no part is added. Two eyes: the
   head is a fish's, and a second pair would be a part the tale does not give. The bestiary note is rewritten on Zadok's sentence
   when her look is built (§3); her recorded lines stay.
5. **Sizes.** His 11 m stands on the tale (the whale "but little larger than himself"). *Recommended: kept.* **Open:** hers; the
   tale gives none.
   By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
   act only where the tale names it): 10.5 m, kept, and both capsules with it.
6. **Her heads become her paws**: `hydra_heads` and its second beat are struck by her two long webbed arms, one and then the
   other; same numbers; the line rewritten. *Recommended* (a re-staging, listed because the blow's name and line both change).
7. **Her spit is cut**, with the pools it leaves and the `tangle` it throws; its weight in her second phase to the sweep of her
   paws. *Recommended*: nothing in either tale spits or throws, and the fight's ranged pressure is held by three other blows.
8. **Her brine**: no word of either tale. Replace it or cut it; I recommend one of the two and the choice is yours. **Open:**
   which. Replaced, it is the hop: she leaps and lands, and the blow is the ground about her landing, at the brine's weight in
   both phases. Cut, its weight goes to the spawn.
   By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
   act only where the tale names it): replaced by the hop. The tale names the act for her kind twice ("They hopped irregularly";
   "the ground almost shaking with their alien-rhythmed footfalls"), and without it her legs have no blow. No pool is kept.
9. **Her spawn**: the marks stay, drawn as her children's webbed arms breaking the water, not tentacles or roots. *Recommended.*
   **Open:** may her children strike in her fight at all? The tale makes her their mother and never shows her among them.
   By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
   act only where the tale names it): kept as the game has it, three marks and no bodies; only the arms are seen, as the tale sees
   them in the water, and nothing more of them is shown.
10. **His water** (`dagon_wake`, `dagon_tide`): no word of the tale; both stand on a vast body in standing water, which the rule
    allows (a blow the body plainly can strike). Keep both with their causes shown (the hand's sweep; the fall of his bulk), the
    tide's line rewritten. *Recommended.* **Open:** whether two blows on no words are one too many, and the tide is cut.
    By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
    act only where the tale names it): both kept. The tale does not contradict them, nothing is shown but the water he moves, and
    with her spit gone the tide is the fight's only blow at long range that is not on marks.
11. **Her depths**: the pull is kept, its cause her going under and the water following; the burst is her rising. *Recommended.*
    **Open:** the whirl. Neither tale has a whirlpool.
    By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
    act only where the tale names it): the blow and its numbers kept; the water is drawn going down after her and no funnel or
    spiral is added to it.
12. **The bow and the sounds**: his bellow is given with the head bowed and the sound measured, as the tale has it. *Recommended.*
    **Open:** should the head zone open during it, as it does after his other blows? Today a `special` blow opens nothing; opening
    it is a change to the fight, not to the picture.
    By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
    act only where the tale names it): no. The pose is the tale's; when a blade may reach the head is the game's own system and
    stays as it is.
13. **Open: his hand.** "God, that hand!" and the talons that "drag down" are in the tale, and he has no seizing blow.
    By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
    act only where the tale names it): no new blow. The tale gives the hand to what comes unseen to the door and the talons to a
    dream of the many, not to the thing at the monolith; in this fight the seizing is her clasp, and a second would be a shared
    blow.
14. **The phase changes.** His: the tale's one sentence performed whole (the arms flung round, the head bowed, the sounds).
    *Recommended.* **Open:** hers; the tale gives her no gesture.
    By the Phase 7 rule (where the tale is silent show nothing new, keep what the game has if the tale does not contradict it, add an
    act only where the tale names it): she drops to all four and gives her kind's voice, the gills working; no light, no change of
    body, nothing new.
15. **The words that part from the tales** (listed under "The two read as one fight"): recorded lines stay (§1); the unrecorded
    words that describe a look or a motion (her bestiary note; "coils" in her death lore; the three changed lines of the blows) are
    rewritten when the looks are built (§3); the rest are reported and left. *Recommended.*

## Decided (2026-12-06, Phase 8)

The author: "continue with the next phase", having twice left a phase's choices to the rule ("go", Phase 6; "go with all your
recommendations, and decide all the open ones", Phase 7). So the recommended parts stand as written above and each open one is
settled as its "By the Phase 7 rule" line says. The two replaces and cuts of a horror's blow are the author's to overturn (§14):
they are items 7 and 8 below.

1. **Father Dagon** is the vast thing of "Dagon": a man's outline grown vast, two great scaled arms, a head that bows; with the
   carvings' features and no others (webbed hands and feet, wide flabby lips, glassy bulging eyes). Not a gourd.
2. **His eyes**: two, kept.
3. **His colour**: the game's olive and blotches, kept, on a scaled skin.
4. **Mother Hydra** is a Deep One's body at her size: no tentacles, no second head, four limbs, greyish-green with a white belly,
   two eyes; nothing marks her a mother. Her bestiary note is rewritten on Zadok's sentence; her recorded lines stay.
5. **Sizes**: his 11 m and her 10.5 m kept, both capsules with them.
6. **Her heads become her paws**: `hydra_heads` and its second beat by her two webbed arms; same numbers; the line rewritten.
7. **Her spit is cut** (`hydra_spit`, its pools, the `tangle` shot form); its second-phase weight to the sweep of her paws.
8. **Her brine is replaced by the hop** (`hydra_brine`): she leaps and lands, the blow the ground about her landing, at the
   brine's weight in both phases; no pool kept.
9. **Her spawn**: three marks, no bodies; drawn as her children's webbed arms breaking the water.
10. **His water** (`dagon_wake`, `dagon_tide`): both kept, their causes shown (the hand's sweep; the fall of his bulk); the tide's
    line rewritten.
11. **Her depths**: blow and numbers kept; the water goes down after her; no funnel or spiral.
12. **His bellow**: head bowed, the sound measured; the head zone does not open during it (`hurt.ts` unchanged).
13. **His hand**: no new blow.
14. **The phase changes**: his, the tale's one sentence performed whole; hers, she drops to all four and gives her kind's voice.
15. **Words**: recorded lines stay; the unrecorded words that describe a look or a motion are rewritten when the looks are built;
    the rest are reported and left.

### Amended (2026-12-07, the author)

"If literally nothing-almost nothing is described in the tale for either aesthetics or attacks, movements, etc. you may invent
things but only if they are fitting." It bears on Mother Hydra, of whom no tale says anything, and on how both move and strike:

- Item 4: she is still of the Deep Ones' kind, two-eyed, with no second head and no tentacle arms (those came from the Greek name,
  not from anything that fits the tale), but she need not be a plain Deep One grown vast: what marks her ancient and the Mother
  may be invented from her kind's features and the sea. Each invention is listed in her sheet for the author to strike.
- Item 7 is undone: **her spit is kept**, at its numbers and weight, re-staged as a gout of sea-water from her mouth or gills.
- Item 8 stands (the hop is her kind's in the tale); a brief wash of water at her landing may be its picture.
- For both, motion and staging where the tales are silent may be invented, if fitting, and are listed in their sheets.

---

# Phase 9 on paper: Innsmouth (2026-12-07)

The realm met after Arkham (docs/CREATURE_MODELS.md §15: "9 on. The full game by realm in the order it is met: its standard enemies,
then its horrors; the allies last."; by `bossStanding.ts` Ephraim Waite is the fifth horror met). Tables only: no model, no clip, no
code.

**Who is met in Innsmouth.** Searched: the realm's spawn table (`regions.ts`), its places (`poisWaking.ts`, `monumentsWaking.ts`),
its wanderers (`wanderers.ts`), the Waite House (`lairs.ts`), Y'ha-nthlei (`dungeonsWaking.ts`), every entity whose regions name it,
and every summons in the data. Three standard enemies: `deep_one`, `innsmouth_hybrid` and `dagon_priest` (the table, every place, both
processions, the house and the dungeon; the priest summons the Deep One). Four horrors: Father Dagon and Mother Hydra (done, Phase 8),
Ephraim Waite (the Waite House's study) and the Horror at Martin's Beach (its own beach). No other creature is met there: no ally, no
fourth standard enemy, and no horror of the realm summons anything. The three standard enemies are in their sheets
(docs/creature_models/deep_one.md, innsmouth_hybrid.md, dagon_priest.md); the two horrors are below, and their bodies and Tripo
prompts in their sheets (ephraim_waite.md, martins_beach_horror.md).

**The tales.** Read whole on Wikisource on 2026-12-07: "The Thing on the Door-step" as Weird Tales printed it (vol. 29, no. 1,
1937); "The Invisible Monster", by Sonia H. Greene (Lovecraft's revision), as Weird Tales printed it (vol. 2, no. 4, 1923), the tale
now called "The Horror at Martin's Beach"; and "The Shadow Over Innsmouth", the book of 1936, its five chapters (as in Phase 8). Every
quotation of a tale below and in the five sheets is from those texts, checked against them by a script. The numbers shown are the
data's as it stands; a new or re-staged blow's numbers are left to the fair-play contract (`bossPace.ts`, `bossPunish.ts`: Ephraim in
the first band, the Horror in the middle) when it is built. The lore rule is the author's of 2026-12-07: the tale's words rule where
they describe; where they describe almost nothing, fitting invention is allowed and listed.

## 13. Ephraim Waite (`ephraim_waite`, "The Thing on the Doorstep", named tier, `mind_thief`, the fifth horror met)

Where the data stands: `named.ts` (sprite humanoid, palette sea, scale 2, two eyes, a coat: a capsule 1.8 m tall and 0.36 m in
radius; health 1050, damage 30; first phase `ephraim_stare` 1, `ephraim_bolt` 1, `ephraim_hold` 1, `ephraim_knock` 2; from half his
health `ephraim_stare` 1, `ephraim_hold` 2, `ephraim_glare` 1, `ephraim_drawn` 1, `ephraim_knock` 1; both phases carry
`control_swap`, the second `camera_warp`); his blows in `bossMovesFirst.ts`; no summons. He is fought in the study of the Waite
House (`lairs.ts`). His card is "Who wore his daughter's body"; his recorded lines (§1, unchanged) speak from her body ("She is only
where I live now."); his painted frames draw "a stern grey-green man in a long jacket and trousers".

### What the tale gives him

- **Whose body.** In the tale he is a soul that goes from body to body: "On, on, on, on—body to body to body—he means never to die."
  "He changed forms with her when he felt death coming"; in her body he takes Edward's for spells, and at the last holds it ("he who
  was not Edward Derby when I shot him"). The game fights him in his daughter's body: its card, its field note ("his last was a young
  woman's") and both recorded lines say so. So the body is Asenath's, as the tale shows it while he wore it (question 1).
- **That body**: "She was dark, smallish, and very good-looking except for over-protuberant eyes; but something in her expression
  alienated extremely sensitive people." "Asenath, on the other hand, had the premature crow's-feet which come from the exercise of
  an intense will." Later: "She had aged tremendously since her marriage, till now—oddly enough—she seemed the elder of the two";
  "her whole aspect seemed to gain a vague, unplaceable repulsiveness". Her blood: "She was one of the Innsmouth Waites"; to Edward,
  "that female shell that wasn't even quite human". She "looked fiendishly like him at times".
- **What looks out of it**: Ephraim's own face was "wolfish, saturnine", with "the wild eyes and the unkempt beard that never turned
  white? He glared at me once, and I never forgot it. Now she glares that way." "Haven't you seen old Ephraim's soul glaring out of
  that she-devil's eyes dozens of times". In Edward's body the same: "The blaze of his eyes, though, was phenomenal"; "his firmly set
  mouth"; a voice "deeper, firmer, and more decisive than I had ever known it to be"; "the deep irony so redolent of potential evil".
- **How he moves**: the tale gives the body no gait. What it shows is will in a body that had none: "my companion had seized the
  wheel and forced me to change places with him".
- **How he harms**: by the eyes: "She was, beyond question, a genuine hypnotist. By gazing peculiarly at a fellow-student she would
  often give the latter a distinct feeling of exchanged personality", the subject seeing "her real body, whose eyes blazed and
  protruded with an alien expression"; by "words and glances of a most inexplicable potency"; at a distance, "some invisible force
  would generally clog his motions or make him forget his destination for the time being"; "it's tugging—from beyond—knocking—clawing—that
  she-devil"; "nothing can stop that force; not distance, nor magic, nor death". The theft: "she was stealing my
  body—crowding me out—making a prisoner of me"; "That was when she got me—drove me out of my body." Seen from outside: "The face
  beside me was twisted almost unrecognizably for a moment, while through the whole body there passed a shivering motion—as if all
  the bones, organs, muscles, nerves, and glands were readjusting themselves to a radically different posture, set of stresses, and
  general personality." The weather: of him, "legend averred that he could raise or quell storms at sea according to his whim"; of
  her, "She professed to be able to raise thunderstorms". And "she could make any dog howl by certain motions of her right hand".
- **The knock is Edward's.** "the familiar three brisk strokes followed by two more after a pause" is Edward's signal at Upton's
  door. The soul in Edward's body "did not even trouble to give the old three-and-two signal when ringing the door-bell"; "That new
  personality had not remembered it". At the end it is Edward, in Asenath's dead body, who knocks: "door-bell and knocker both, plied
  alternately and uncertainly in a kind of weak desperation, and each trying to keep to Edward's old signal of three-and-two strokes".
- **The body's end.** Asenath's body was dead before the end: "I saw a candlestick and smashed her head in." "A soul like hers—or
  Ephraim's—is half detached, and keeps right on after death as long as the body lasts." What comes to the door is that body,
  "Asenath's rotting carcass", "the dwarfed, humped figure on the steps": "The caller had on one of Edward's overcoats—its bottom
  almost touching the ground, and its sleeves rolled back yet still covering the hands." It falls where it stood: "What they finally
  found inside Edward's oddly-assorted clothes was mostly liquescent horror. There were bones, too—and a crushed-in skull."
- **Not the tale's**: anything thrown or shot; the knock as his; the painted man (Ephraim's own old body, left behind before the tale
  begins).
- **Body plan**: jointed, on the biped kit (as Keziah Mason): a small woman, upright and still, in a long coat.

### The body the model will have

Asenath's body as Upton saw it in its last year (her sheet, docs/creature_models/ephraim_waite.md): small and dark, a woman under
thirty who looks older than a man past forty; the over-protuberant eyes wide and blazing with the old man's glare; premature
crow's-feet, a hard, set face, the firm mouth; something not quite human kept to the eyes and a greyish cast of the skin, the first of
the Innsmouth look (the hybrid's earliest stage). A plain dark dress of the time, and over it a long dark overcoat too big for her:
the frames' coat, and the coat the tale's last scene and the game's death lore put on that body. About 1.6 m, in the capsule as it
stands (question 2). Her eldritch skin is that body as it truly is (question 3).

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `ephraim_stare` (`gaze`) | The mind; 1 in both. | Wind-up 26, 30 frames, sanity 0.6. | The eyes. | The eyes. | The gaze held. | "By gazing peculiarly at a fellow-student she would often give the latter a distinct feeling of exchanged personality"; "old Ephraim's soul glaring out of that she-devil's eyes". | **Keep.** |
| `ephraim_bolt` (`projectile`: "One slow, heavy bolt") | Ranged pressure, first phase; 1. | Wind-up 38, one bolt at 12 m/s, r 0.4, power 0.9. | | | | Nothing leaves her body in the tale. What the tale gives at range is the force that would "clog his motions", already the drawing, and the weather: "raise or quell storms at sea"; "raise thunderstorms". | **Replace** by the storm she raises (the kit's `thunderfall`) at the bolt's weight: question 4. |
| `ephraim_hold` (`grab`: "The hand on your shoulder is his, and it is not") | Close punish no guard holds; 1, then 2. | Wind-up 26, reach 1.4, lunge 1, power 1.4. | Her right hand, closing on the shoulder. | None. | None. | "my companion had seized the wheel and forced me to change places with him"; "She was getting hold of him, and he knew that, some day she would never let go." | **Keep.** The line is the tale's to the letter: the hand is Asenath's, the grip his. |
| `ephraim_knock` to `_5` (`combo`, five beats: "Three knocks and then two: the signal at the door") | Close chain; 2, then 1. | Wind-ups 18, 12, 12, then 24 and 14; power 0.55 thrice, 0.7, then 1.5 with a lunge of 1. | **Re-stage:** her two hands: three blows of the knuckles, the pause, then two of the nails. | None. | None. | The three-and-two is Edward's, and the soul in his body forgot it ("That new personality had not remembered it"). What the tale gives Ephraim of knocking is his force at the mind's door: "it's tugging—from beyond—knocking—clawing—that she-devil". | **Re-stage**: knocking, then clawing; numbers and rhythm kept; the line rewritten not to call it the signal. Question 5. |
| `ephraim_glare` (`projectile_fan`: "Three bolts, far apart") | Ranged pressure, second phase; 1. | Wind-up 44, three bolts 70 degrees apart at 11 m/s, power 0.7. | | | | Nothing thrown, as for the bolt. | **Cut**, its weight to the storm: question 4. |
| `ephraim_drawn`, `ephraim_drawn_out` (`vortex`, then a burst: "The soul is drawn out of the body toward him") | Ranged pull and its punish, once, then a long rest; 1, second phase. | Wind-up 28, pull 2.4 m/s within 10 m for 48 frames, rest 420; the burst wind-up 10, radius 3.4, power 1.5. | The pull: the motions of her right hand, the eyes fixed. The burst: the shudder through her whole body as the exchange breaks. | Herself. | The drawing, then the shudder. | "it's tugging—from beyond"; "she was stealing my body—crowding me out"; "certain motions of her right hand"; "through the whole body there passed a shivering motion". | **Keep**, staged on the hand and the shudder. |
| `control_swap` (hook, both phases) | The investigator's body not their own for a few breaths. | | | | | "as if the subject were placed momentarily in the magician's body and able to stare half across the room at her real body". | **Keep.** The tale's own act. |
| `camera_warp` (hook, second phase) | The mind. | | | | | "such a freezing, petrifying sense of utter alienage and abnormality". | **Keep.** |

Read whole. Every part the tale gives her a power with has a blow: the eyes (the stare), the right hand (the hold, and its motions
in the drawing), the two hands (the knocking and clawing), the whole body (the shudder that ends the drawing), the will at a distance
(the swap), the weather (the storm). Two blows had no warrant, both thrown bolts; the tale's one act at range that the set lacked, the
storm, takes the first's place and the second's weight. No part does all the work; her feet and her coat strike nothing.

**Her arrival.** Today: the cutscene flickers violet between two looks, then her recorded line. The tale: the eyes, "The blaze of
his eyes, though, was phenomenal". The clip: she stands still, then the eyes come up and blaze; shots, beats, words and timing kept.

**Her phase change** (half her health). The tale gives the soul's taking hold one picture, the shudder ("through the whole body there
passed a shivering motion"). Proposed: that shudder, the face twisted for a moment; no light, no change of body.

**Her fall.** Today: "The body cannot hold him: it slumps in its coat, rotting from the feet up, and leaves the note." The tale: the
body at the door collapses, "mostly liquescent horror", with "bones, too—and a crushed-in skull". **Keep.** The note is Edward's in
the tale ("Beyond question, it was in Edward's script"); the death lore gives it to Ephraim: reported.

**Invented, fitting (the author's rule of 2026-12-07).** The tale says next to nothing of her body's dress and nothing of how a
soul so lodged would fight; so:

1. The plain dark dress of the time under the long overcoat too big for her (the frames' coat; the tale's last scene puts Edward's
   overcoat on that body).
2. The greyish cast of the skin, the Innsmouth look at its first stage (the tale: "wasn't even quite human"; her blood, the Innsmouth
   Waites).
3. The storm's staging in a room: the lightning at the study's windows, its marks on the floor.
4. The knock's clawing beats as the nails (the tale's "clawing" is at the mind's door, not the body).
5. Every pose, gait and timing of her clips; her stillness while she stares.

**Words of the game's that part from the tale**, reported and not changed here: the field note's "his last was a young woman's" (his
last is Edward's); the death lore's "Ephraim came back in it" (Edward came back in it); the knock's line and the header of
`bossMovesFirst.ts` ("the knock of three and two at Ephraim's door"); the painted man. The recorded lines agree with the body chosen.

## 14. The Horror at Martin's Beach (`martins_beach_horror`, "The Horror at Martin's Beach", named tier, `mind_thief`, the realm's last by its standing)

Where the data stands: `named.ts` (sprite serpent, palette sea, scale 7, two eyes, a capsule 5.14 m tall and 1.75 m in radius, "the
head and neck rise 5.1 m out of the coils"; health 3700, damage 71; first phase `martin_eye` 2, `martin_rope` 1, `martin_coils` 1,
`martin_undertow` 1; from half its health `martin_eye` 2, `martin_rope` 1, `martin_spray` 1, `martin_breaker` 1, `martin_undertow` 1;
both phases carry `flood`, the second `camera_warp`); its blows in `bossMovesMiddle.ts`; no summons, no recorded lines. It is fought on
its own beach (`world/places/martins.ts`): the sand below the Wavecrest Inn, the hotel wharf, the tide basin, the museum's hulk, the
rope lying down the sand; "The men on the rope are not shown." Its painted frames: "a dark teal giant sea-serpent worm with a small
head raised".

### What the tale gives it

- **It is never seen.** The tale was first printed as "The Invisible Monster"; the men on the rope call it "the unseen leviathan".
  What the witnesses see is the sea, the rope and the men.
- **Its kind, by its young** (the only body in the tale, killed by the smack Alma and shown at the hotel wharf): "The object was some
  fifty feet in length, of roughly cylindrical shape, and about ten feet in diameter. It was unmistakably a gilled fish in its major
  affiliations; but with certain curious modifications, such as rudimentary forelegs and six-toed feet in place of pectorial fins,
  which prompted the widest speculation. Its extraordinary mouth, its thick and scaly hide, and its single, deep-set eye were wonders
  scarcely less remarkable than its colossal dimensions". It was "an infant organism, which could not have been hatched more than a few
  days", "an inhabitant of almost incredible depths, perhaps thousands of feet". The adult is only wondered at: "He wondered what might
  be the acts and manifestations of an adult of the species of which the fifty-foot creature had been the merest infant."
- **Its eye**: the young's "single, deep-set eye"; and, at the height of it, the narrator's fancy: "my fancy conjured up still another
  eye; a single eye, equally alight, yet with a purpose so revolting to my brain that the vision soon passed".
- **Its acts**, in their order: the ripple, "a sort of stealthy, deliberate, menacing ripple which rolled in from the far skyline along
  the shimmering lane of reflected moonbeams, yet which seemed to subside before it reached the shore", "differing in height and motion
  from the normal waves around it. Some called it cunning and calculating."; the cry, "there suddenly came belching up out of that
  glitter-streaked brine a cry of death; a scream of anguish and despair that moved pity even while it mocked it", "this unearthly
  ululation"; the pull, the guards "dragged off their feet and into the water by the strange power which had seized on the proffered
  life-preserver"; the hold, "he realized that he was unable to let go of the rope", "every struggler was irresistibly held in some
  mysterious bondage to the hempen line which was slowly, hideously, and relentlessly pulling them out to sea"; the tide, "Slowly the
  tide advanced"; the storm, "Thunders rolled, softly at first, yet soon increasing to a deafening, maddening intensity", "a
  cloudburst whose drenching violence overpowered the darkened world as if the heavens themselves had opened to pour forth a vindictive
  torrent"; the end, "the fading ripples of what seemed to be a whirlpool far out in the path of the moonlight whence the strange cry
  had first come"; and last, "the faint and sinister echoes of a laugh".
- **Its power**, named once: the hold is "Held in the clutches of an unknown vise", and the tale is hushed up after "Prof. Alton's
  article" (its title: "Are Hypnotic Powers Confined to Recognized Humanity?").
- **Not the tale's**: a serpent and its coils (the snake and the serpent in the tale are the line of men: "that human snake of swaying
  torsos"; "the serpentine line of nodding heads"); two eyes; coming ashore (the card's "It came ashore with the tide": it drew men out);
  a mother (the death lore's: the tale says "an adult of the species").
- **Body plan**: jointed: a fish's long trunk on a spine of bones, its tail a chain, two short forelegs; the trunk goes down under the
  floor behind it, so only its fore-part is ever seen.

### The body the model will have

The young's body grown past it (its sheet, docs/creature_models/martins_beach_horror.md): a gilled fish, roughly cylindrical, a thick
scaly hide, an extraordinary mouth, one deep-set eye lit from within ("equally alight"), two rudimentary forelegs ending in six-toed
feet where a fish has its fins, gill slits behind the head. Seen only from the forelegs up, reared out of the flood on them; the rest
of its length goes down under the floor behind it, as Father Dagon comes up out of the floor, and is never seen (question 6). No
coil, no second eye. Colour: the tale gives none; the game's dark grey-teal kept. Size and capsule kept: the young was ten feet
through, and 3.5 m across is more than that.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `martin_eye` (`gaze`: "The great eye holds you, long") | The mind; 2 in both. | Wind-up 36, 36 frames, sanity 0.45. | The single eye. | The eye. | Its hold. | "a single eye, equally alight"; the young's "single, deep-set eye"; the hold, "Held in the clutches of an unknown vise"; "Are Hypnotic Powers Confined to Recognized Humanity?" | **Keep.** |
| `martin_rope` (`grab`: "The rope that would not be let go reaches very far, straight at you") | Close punish at length no guard holds; 1 in both. | Wind-up 32, reach 2.6 (grown by its height in play), arc 15 to -15, power 1.4. | The rope, snapped taut out of its mouth along the line; whoever it touches is held to it. | Its mouth. | Its pull on the rope. | "the strange power which had seized on the proffered life-preserver"; "It being decided at last that a whale must have swallowed the air cushion"; "every struggler was irresistibly held in some mysterious bondage to the hempen line". | **Keep**, staged on the rope from its mouth (the rope on the sand is the place's). |
| `martin_coils` (`tentacle_burst`: "Its coils sweep round from one side") | Wide close punish, first phase; 1. | Wind-up 32, arc 160 to -40, reach 2.2, power 1.2. | **Re-stage:** its head and fore-body swung round through the shallows on the forelegs, as a fish turns. | None. | None. | It has no coils: its kind is "of roughly cylindrical shape", "a gilled fish in its major affiliations". The serpent in the tale is the line of men. | **Re-stage.** Line rewritten. |
| `martin_undertow`, `martin_undertow_burst` (`vortex`, then a burst: "The undertow draws you to it") | Ranged pull and its punish, once, then a long rest; 1 in both. | Wind-up 30, pull 3.6 m/s within 14 m for 60 frames, rest 420; the burst wind-up 20, radius 4.8, power 1.5. | The whole body, sinking: the water follows it down; the burst, its heave back up. | Itself. | Its going down, and the whirl. | "slowly, hideously, and relentlessly pulling them out to sea"; "the fading ripples of what seemed to be a whirlpool". | **Keep.** The whirl is this tale's (Mother Hydra's had none). |
| `martin_spray` (`wind_push`: "Storm spray drives you back") | A shove at short range that a guard holds; 1, second phase. | Wind-up 32, arc 80 to -80, reach 3, push 3, power 0.4. | The storm: a squall of the cloudburst driven before it as it throws its head up into the rain. | The air before it. | The storm. | "a cloudburst whose drenching violence overpowered the darkened world as if the heavens themselves had opened to pour forth a vindictive torrent". The tale does not say it raised the storm; the storm comes as its hold closes. | **Keep**, the cause shown: question 7. |
| `martin_breaker` (`tidal_surge`: "A breaker runs down the lane at you") | Ranged area, once, then a long rest; 1, second phase. | Wind-up 52, the wave 8 m/s and 1.8 wide, lane half-width 5.5, push 3.5, power 1.15, rest 360. | The ripple it sends. | The sea before it. | Its sending. | "a sort of stealthy, deliberate, menacing ripple which rolled in from the far skyline along the shimmering lane of reflected moonbeams"; "Some called it cunning and calculating." In the tale it "seemed to subside before it reached the shore"; in the fight it does not. | **Keep, re-staged** in its picture: the lane is the moon's lane on the water. |
| `flood` (hook, both phases) | The ground: the investigator is slowed. | 0.7 m, slow 0.35. | | | | "Slowly the tide advanced". | **Keep.** |
| `camera_warp` (hook, second phase) | The mind. | | | | | "the almost paralytic terror of all who saw it". | **Keep.** |

Read whole. The eye has one blow (the gaze), the mouth one (the rope), the body two (the sweep, the going down), the sea two (the
ripple, the tide over the sand), the storm one. The forelegs have none, and need none: the tale calls them "rudimentary". Two of its
acts have no blow: the cry and the laugh (question 8). Nothing is cut and nothing added; one blow is re-staged.

**Its arrival.** Today: "The tide has gone out further than it should." and "Something is coming in with it.", to a gust, a gurgle and
a whale's call. The tale: the ripple, then the cry. The clip: the ripple along the moon's lane, the cry, then the fore-part rearing out
of the flood and the eye lighting; shots, beats and words kept.

**Its phase change** (half its health). The tale's second half is the storm: "Thicker clouds now passed over the ascending moon".
Proposed: the moon goes under cloud and the thunder begins; no change of body. (The rain, if the place can show it, is the place's.)

**Invented, fitting (the author's rule of 2026-12-07).** The tale never shows the adult; so:

1. Its whole body beyond what the young's gives (its size, its rearing on the forelegs, the length going down under the floor).
2. Its colour, the game's dark grey-teal kept.
3. The eye's dim light (the tale's "equally alight" is a fancy of the narrator's).
4. The rope held in its mouth and snapping taut at the investigator (the tale gives the hold, not its means: "It being decided at
   last that a whale must have swallowed the air cushion").
5. The sweep of its fore-body through the shallows, the squall driven before it, the heave back up after the undertow.

**Its fall.** Today: "it goes down into the waves in bands of brine under a thunderclap, its great eye the last of it". The tale: the
last crash, the storm's end, the whirlpool, the laugh. **Keep**, and its last sound the laugh (question 8). The death lore's "the
mother took hold of the minds" (the tale says an adult, not a mother), its field note ("What was washed up on the sand at Martin's
Beach: vast, dying in the sun, not quite the shape of a whale. The children who touched it dreamed of it."; in the tale the young was
killed at sea and shown in a ship, and the adult never came ashore) and its card are reported; the field note describes its look and
is rewritten on the tale's words when the look is built (§3).

---

## For the author to decide (Phase 9)

Where the rule (the tale's words where it describes; fitting invention where it describes almost nothing) gives a clear answer I
recommend it. You told me to go with my recommendations and to settle the open ones, so each open one carries the answer I would give.

**Ephraim Waite**

1. **His body**: Asenath's, as the tale shows it while he wore it (*recommended*: the card, the field note and both recorded lines
   are hers). The other two: the painted man (Ephraim's own body, dead before the tale begins and never seen in it), or Edward's (his
   last in the tale, but no word of the game's points to it). **Open:** how much of the Innsmouth look she shows. I would keep it to
   what the tale names: the over-protuberant eyes, and a greyish cast to the skin (invented, listed).
2. **Her size**: "smallish", about 1.6 m, standing in the capsule as it is (1.8 m), so no reach moves (*recommended*). Or the capsule
   cut to her height, as Keziah Mason's was: a change to the fight's measures, to be measured when built.
3. **Her eldritch skin** (what a failing mind sees; today a mould palette): the body as it truly is, "Asenath's rotting carcass"
   (*recommended*: the tale's, and the death lore's fall made visible), or the game's mould as it is.
4. **Her two bolts** have no warrant. Replace the bolt by the storm she raises (the kit's `thunderfall`, at the bolt's weight in her
   first phase), and cut the glare, its weight to the storm in her second (*recommended*: the storm is the tale's one power at range
   that the set lacks, given twice, to him and to her). Or cut both and bring the drawing into her first phase. **Open:** the storm in
   a room. The tale gives the power, not the place; I would show it at the study's windows, the lightning's marks on the floor (the
   staging invented, listed).
5. **The knock**: re-staged as knocking and then clawing at the body, as the tale's "knocking—clawing" is at the mind's door, numbers
   and rhythm kept, the line rewritten (*recommended*). Or kept as the game has it, the signal, which the tale gives to Edward and
   expressly not to the soul that took him.

**The Horror at Martin's Beach**

6. **Its body**: the young's kind grown, seen only from the forelegs up, its length going down under the floor (*recommended*). Or
   never seen at all, as the tale's first title has it: the eye, the water and the rope only (the Unnamable's way, Phase 7), which the
   fight's measures and a colossal body's Tripo make poorly. **Open:** the eye's light; the tale's "alight" is the narrator's fancy.
   I would light it, dimly.
7. **The spray's cause**: the storm's squall, driven before it as it rears into the rain (*recommended*); the tale does not say the
   creature raised the storm, and does not say it did not.
8. **The cry and the laugh**: no new blows. The cry is its arrival's voice and the laugh the last sound of its fall (*recommended*;
   both are sounds, not recorded lines).
9. **Its words**: the field note rewritten on the tale when its look is built; the card and the death lore's "mother" reported and
   left (*recommended*).

**The three standard enemies** (their sheets)

10. **The Deep One**: the body of its kind in the tale, kin to the remade pair (one hide, one wetness, the same fish's head and lidless
    eyes; leaner, younger, no sea growth); no fin on the back, which is the frames' and not the tale's (*recommended*). Its six blows
    replace the library's sweep and lunge; three stand on the tale's words, three are invented, fitting.
11. **The Deep One's thrown blow**: a gout of sea-water from the mouth and gills, lobbed, kin to Mother Hydra's (*recommended*: the
    author accepted hers). Or none, and an exception it does not qualify for (it is no mind-thief and no swarm).
12. **The hybrid's look**: the tale's Joe Sargent (shabby blue clothes, a frayed cap, immense feet) in place of the frames' olive coat
    (*recommended*). **Open:** its stages. I would build two: the base at Sargent's stage, and the eldritch skin at the far one
    ("Can't shet his eyes no more, an' is all aout o' shape"), by a morph of the head and hands; no stage chosen per creature.
13. **The hybrid's thrown blow**: the lantern the hunters carry ("lanterns bobbing in the darkness"), lobbed (*recommended*,
    invented, fitting); its other blow from afar is the tale's jabbering.
14. **The priest's look**: the tale's humped, hopping fish-frog in robes and the tall tiara, not the frames' hooded man
    (*recommended*). The robes' grey-brown and the stole are the frames', where the tale gives no colour.
15. **The priest's set**: the full set of §10, its close blows invented and light (*recommended*: it keeps its distance as a caster,
    so they are struck only on one who closes), or an exception like the wraith's, which `tests/foeMovesets.test.ts` allows only to the
    swarms and the mind-only. Its summons stays, staged as the tale's lead charm "drop it daown with the right kind o' prayers". **Open:** the
    test takes an own blow to be close or from afar, and a summons is neither. I would let the prayers take the mind a little, which
    counts it from afar; if the engine cannot carry both on one blow, the test names the priest's summons (a test change, yours).
    Its old bolt has no warrant: replaced by the rite, the sea rising under the feet (invented, fitting).

**All five**

16. **Tripo**: all five bodies generated with Tripo AI from the tale's words, as the remade pair were (*recommended*), the skeleton
    fitted by hand: four on the biped kit (the Deep One, the hybrid, the priest, Asenath), the Horror on a fish's spine of our own
    (Tripo's rig is a biped's). The prompts are in the sheets.

## Decided (2026-12-07, Phase 9)

The author: "Continue with the next phase", having left every earlier phase's choices to the rule and to my recommendations. So the
recommended parts stand and each open one is settled as its question says I would settle it. Nothing is built yet. **Marked ¶ are the
changes to a horror's blow** (a cut, a replace, or a re-staging that rewrites its line), the author's to overturn (§14).

1. **Ephraim Waite is fought in Asenath's body**: small, dark, the over-protuberant blazing eyes, crow's-feet, the set mouth, a greyish
   cast; a plain dark dress under a long overcoat too big for her.
2. **Her size**: about 1.6 m, in the 1.8 m capsule as it stands.
3. **Her eldritch skin**: the rotting body.
4. ¶ **`ephraim_bolt` is replaced by the storm** (`thunderfall`, at the bolt's weight, first phase; staged at the study's windows,
   its marks on the floor); ¶ **`ephraim_glare` is cut**, its weight to the storm in the second phase. Her ranged pressure is the
   storm in both phases, the drawing in the second.
5. ¶ **`ephraim_knock` is re-staged**: knocking, then clawing; numbers kept; its line rewritten without the signal.
6. **The Horror** is the young's kind grown, seen from the forelegs up, its length under the floor; one eye, dimly lit; no coil.
7. **`martin_spray`** is the storm's squall; kept.
8. **The cry** is its arrival's voice, **the laugh** its fall's last sound; no new blow.
9. ¶ **`martin_coils` is re-staged** as its fore-body's sweep; numbers kept; its line rewritten (its id may become `martin_sweep` at
   build, as `hydra_heads` became `hydra_paws`). Its field note is rewritten on the tale when its look is built.
10. ¶ **The Deep One**: the tale's body, kin to the pair, no fin; its library sweep and lunge replaced by six own blows (its
    sheet), as §10 asks of every standard enemy.
11. **The Deep One's gout** is kept, invented.
12. ¶ **The hybrid** wears Sargent's clothes; two stages, the far one its eldritch skin; its library sweep, grab and chain
    replaced by six own blows (its sheet).
13. **The hybrid's lantern** is kept, invented.
14. **The priest** is a humped fish-frog in robes and the tiara; the frames' colours on the robes.
15. ¶ **The priest** has the full set, its close blows light; ¶ its old bolt, which the tale does not give, is replaced by the
    rite (the sea rising under the feet); its summons is the lead charm and the prayers, and takes the mind a little, so that
    `tests/foeMovesets.test.ts` counts it from afar (if the engine cannot carry both, the test names its summons: the author's).
16. **Tripo** for all five; prompts in the sheets.
