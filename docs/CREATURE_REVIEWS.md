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

# Phase 10 on paper: Providence (2026-12-07)

The realm met after Innsmouth (docs/CREATURE_MODELS.md §15: "9 on. The full game by realm in the order it is met: its standard enemies,
then its horrors; the allies last."; by `bossStanding.ts` the Haunter of the Dark is the next horror met that has no model). Tables
only: no model, no clip, no code.

**Who is met in Providence.** Searched: the realm's spawn table (`regions.ts`: ghoul 3, cultist 3, winged hybrid 2, Being from Beyond
1), its places (`poisWaking.ts`: the Curwen Vault, the Starry Wisdom Chapel, the High House, Curwen's Pawtuxet Farm, Copp's Hill
Warrens, the Yule Festival Crypt; `monumentsWaking.ts`: the Ladd Observatory, the Old Arcade, the Mill on Kingsport Head), its sites
(`sites.ts`: the lairs of Simon Orne and Edward Hutchinson, the allies Nodens and the Tritons), its wanderers (`wanderers.ts`: the
ghouls' "burden" and `the_dead_walk`), its lairs (`lairs.ts`: the Shunned House, the Vaults under Red Hook, the Old Captain's House),
its dungeons (`dungeonsWaking.ts`: Curwen's Catacombs, the Starry Wisdom Church), every entity whose regions name it, and every
summons of its horrors.

- **One standard enemy to make**: the winged hybrid (`winged_hybrid`, "The Festival"), in the table, both dungeons, all three lairs, the
  Chapel, the Farm, the Festival Crypt and the Mill. Its sheet: docs/creature_models/winged_hybrid.md.
- **Standard enemies already modelled** (`public/creatures/models/*.s7m`), needing nothing: the ghoul, the Cthulhu cultist, the Being
  from Beyond (the table and the places), the reanimated corpse (the wanderers' `the_dead_walk`; raised by Curwen, Orne and
  Hutchinson) and the moon-bog wraith (called by the Terrible Old Man). Lilith calls the cultist, already modelled.
- **Eight horrors to make**, in the order met: the Haunter of the Dark (the Starry Wisdom steeple, standing 21), the Terrible Old Man
  (the Old Captain's House, 24), Simon Orne (his burying ground, 25), Edward Hutchinson (Castle Ferenczy, 26), Lilith (the shrine under
  Red Hook, 27), the Shunned House entity (its cellar, 29), the Thing in Curwen's Pits (its pit room in Curwen's Catacombs, met on the
  way to Curwen; no standing of its own, a stationary horror) and Joseph Curwen (his laboratory at the catacombs' end, 30, the realm's
  boss). Each is below, sections 15 to 22, and in its sheet.
- **Not of this realm**: the Gorgon of Medusa's Coil stands between them (22) but is Dunwich's.
- **The allies last** (§15): Nodens and the Tritons (Providence's sites) and Pickman (met in the Dreamlands' Vaults of Zin) wait for the
  allies' phase.

**The tales.** Read on hplovecraft.com on 2026-12-07 (Wikisource refused the session's requests that day): "The Haunter of the Dark"
(Weird Tales, 1936), "The Terrible Old Man" (The Tryout, 1921), "The Case of Charles Dexter Ward" (Weird Tales, 1941; Curwen, Orne,
Hutchinson and the pits), "The Shunned House" (1937), "The Horror at Red Hook" (Weird Tales, 1927; Lilith) and "The Festival" (Weird
Tales, 1925; the winged hybrids). Every quotation of a tale below and in the nine sheets is from those texts, checked against them by a
script. The numbers shown are the data's as it stands; a new or re-staged blow's numbers are left to the fair-play contract
(`bossPace.ts`, `bossPunish.ts`: these horrors are of the middle band) when it is built. The lore rule is the author's of 2026-12-07:
the tale's words rule where they describe; where they describe almost nothing, fitting invention is allowed and listed. Three of these
tales describe almost nothing of their horror's body: Simon Orne and Edward Hutchinson are names in letters, and the Thing in the
Pits is "too palpably unfinished" to be described; much of their sheets is invention, listed. Nothing of "The Horror at Red Hook"'s
racial caricature is carried into any body or word here.

## 15. The Haunter of the Dark (`haunter_of_the_dark`, "The Haunter of the Dark", named tier, `boss`, the eleventh horror met)

Where the data stands: `named.ts` (sprite winged, palette rubber, scale 4, three eyes, two wings, a magenta glow: a capsule 2.8 m tall
and 1 m in radius, hovering 2 m; health 1050, damage 40; first phase `haunter_stoop` 2, `haunter_talon` 1, `haunter_snuff` 1,
`haunter_storm` 1, with `light_dependency` and the arena's four lamps; from half its health `haunter_stoop` 2, `haunter_talon` 1,
`haunter_snuff` 2, `haunter_wingbeat` 1, `haunter_eclipse` 1, with `light_dependency`); weak to light; its blows in `bossMovesFirst.ts`;
no summons; Nyarlathotep's avatar (`signatures/nyarlathotep.ts`). It is fought in the steeple of the Starry Wisdom Church
(`dungeonsWaking.ts`). Its card: "It cannot bear the light, and cannot leave the dark"; its painted frames: "a black bat-winged flier
with a glowing magenta heart-shaped eye".

### What the tale gives it

- **It is never seen whole.** The watchers on the hill: "Nothing definite could be seen in the candleless night, though some
  upward-looking spectators thought they glimpsed a great spreading blur of denser blackness against the inky sky—something like a
  formless cloud of smoke that shot with meteor-like speed toward the east." Blake, at the last: "I see it—coming here—hell-wind—titan
  blur—black wings—Yog-Sothoth save me—the three-lobed burning eye".
- **How it goes**: in the church in the dark, "flopping and bumping around in a viscous, altogether dreadful way"; "It had bumped and
  slithered up into its tenebrous steeple just in time"; "stirrings and bumpings and scrapings in the dark windowless steeple"; and in
  the air, "the air trembled with a vibration as of flapping wings".
- **What it leaves**: "bits of yellow stain and patches of what looked like charring"; "an overpowering foetor"; on the ladder to it, "a
  hot, searing blast beat down against him"; Blake's "hair was badly scorched".
- **The light**: "they call up something that can't exist in light. Flees a little light, and banished by strong light."; "It could go
  wherever the darkness reached, but light would always send it fleeing."; "even the feeble light trickling through the
  grime-blackened, louver-boarded windows was too much for the thing". It darkens its room: two windows "darkened in a crude and hurried
  way by the stuffing of satin pew-linings and cushion-horsehair". It waits for the dark: "Something, they said, was constantly
  watching at a door to see if it were dark enough to venture forth."
- **How it harms**: the mind first: "He seemed to feel a constant tugging at his will"; "The thing is taking hold of my mind"; "I am it
  and it is I"; "It knows where I am". Its coming: "an utterly unbearable foetor welled forth from the unseen heights, choking and
  sickening the trembling watchers, and almost prostrating those in the square"; with it "a sudden east-blowing wind more violent than
  any previous blast snatched off the hats and wrenched the dripping umbrellas of the crowd", and before that "A rising wind blew out
  most of the candles". Blake was found dead of "electrical shock, or nervous tension induced by electrical discharge".
- **The storm is not its weapon.** The storm put the city's lights out, and the lightning stood against the thing: "Everything depends
  on lightning"; the watchers "blessed each flash of lightning".
- **What it is**: "Is it not an avatar of Nyarlathotep, who in antique and shadowy Khem even took the form of man?"
- **Not the tale's**: three eyes (it has one, three-lobed); talons; its calling down of lightning.
- **Body plan**: `soft` with a `form`'s edge, and two wings on bones: a viscous mass of denser blackness whose edges smoke, that never
  holds one shape; two great black wings; one eye.

### The body the model will have

A "titan blur" of denser blackness (its sheet, docs/creature_models/haunter_of_the_dark.md): a viscous mass that flops and bumps when
it moves near the floor and is smoke at its edges, so its outline is never sure; out of it two great black wings, whose shape the
frames give (bat-like membranes on long fingers), the tale only "black wings"; and one eye, "three-lobed" and "burning", its three
lobes like a clover leaf, in the game's magenta (the tale gives no colour). Yellow stains and charring where it has been. Size and
capsule kept: "titan" is more than 2.8 m, and the wings open past the capsule as the Hound's do (`model.over`).

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `haunter_stoop` (`dive`: "It stoops from the dark above") | Gap-closer from the air; 2 in both. | Wind-up 30, lunge 7, radius 1, power 1.6, range 3 to 9. | The whole blur, the wings folded back. | None. | None. | "shot with meteor-like speed"; "coming here—hell-wind—titan blur—black wings". | **Keep.** |
| `haunter_talon` (`grab`: "Its talons reach down from above") | Close punish no guard holds; 1 in both. | Wind-up 28, reach 1.1, height 0.9, power 1.4. | **Re-stage:** the blackness comes down over the investigator, the wings closing about them. | None. | None. | It has no talons in the tale. What reaches the one who comes near it: "a hot, searing blast beat down against him"; "his hair was badly scorched". | **Re-stage**, numbers kept, line rewritten: question 2. |
| `haunter_snuff`, `haunter_plunge` (`darkness`, then `dive`: "It puts out the light and drops out of the dark at once") | Takes a lamp, then a short drop; 1, then 2. | Snuff wind-up 30; the plunge wind-up 20, lunge 3.5, radius 0.8, power 0.6. | The wings: one beat whose gust puts out the nearest lamp; then the blur drops. | The wings' gust. | The lamp going out. | "A rising wind blew out most of the candles"; "Lights out—God help me."; "watching at a door to see if it were dark enough to venture forth". | **Keep.** |
| `haunter_storm` (`thunderfall`: "The storm over the hill strikes one mark after another") | Ranged area, once, then a rest; 1, first phase. | Wind-up 40, five marks in 7 m, power 0.9, rest 300. | | | | The storm is not its doing, and its lightning stands against it: "Everything depends on lightning"; the watchers "blessed each flash of lightning". What it sends out over a crowd is its stench: "an utterly unbearable foetor welled forth from the unseen heights, choking and sickening the trembling watchers". | **Replace** by the foetor (`haunter_foetor`, the kit's `toxic_cloud`, at the storm's weight): question 3. |
| `haunter_wingbeat` (`wind_push`: "Its wings drive you back into the dark") | A shove a guard holds; 1, second phase. | Wind-up 28, arc 70 to -70, push 4, power 0.5. | Both wings, one great beat. | The wings. | The wind. | "the air trembled with a vibration as of flapping wings, and a sudden east-blowing wind more violent than any previous blast". | **Keep.** |
| `haunter_eclipse` (`closing_walls`: "The dark runs round the steeple's walls, fast") | Area, once, then a long rest; 1, second phase. | Wind-up 44, the rim of 22 m, power 0.85, rest 420. | The blur, spreading out from itself along the floor to the walls. | Its body. | The dark it spreads. | "a great spreading blur of denser blackness"; "It could go wherever the darkness reached". | **Keep**, staged as its own spreading. |
| `light_dependency` (hook, both phases) and the lamps | Wounded only in lamplight. | | | | | "Flees a little light, and banished by strong light." | **Keep.** |

Read whole. The wings have three blows (the stoop, the gust that snuffs, the wingbeat), the mass two (the coming down over you, the
spreading dark), and with the replace its stench one. The eye has none: question 4. The light it cannot bear is the fight's whole
rule, as it is the tale's. One blow is replaced and one re-staged.

**Its arrival.** Today: "The lamps are going out, one by one.", then two falls to black. The tale: "Lights out", and then "the
three-lobed burning eye". The clip: the dark, then the eye opening in it, its three lobes lighting one after another, then the wings.
Shots, beats and words kept.

**Its phase change** (half its health). The tale's coming: "a sound of splintering wood", the louver-boarding crashing down, then the
foetor and the wings. Proposed: its wings thrown open full for the first time, the foetor welling (no new light, no change of body).

**Its fall.** Today: "Light finds it: white eats in from its edges, its wings fray up as smoke, and the burning eye is the last of it."
The tale: "banished by strong light"; at the end "the anomalous blaze of light near the top of the hill". **Keep.**

**Invented, fitting (the author's rule of 2026-12-07).** The tale shows a blur, black wings and an eye; so:

1. The wings' shape (the frames' membranes on long fingers) and their span.
2. The eye's three lobes as a clover leaf, and its colour (the game's magenta; the tale says only "burning").
3. The mass's look: its smoking edge, its slow change of outline, the yellow stain and charring it leaves where it rests.
4. The coming down over you with the wings closing (the tale's searing blast is the cause it gives).
5. Every pose, gait and timing of its clips; its stillness, watching, before it moves.

**Words of the game's that part from the tale**, reported and not changed here: the frames' three eyes and "heart-shaped" eye (one
eye, "three-lobed"); the storm's line, if the storm is replaced.

## 16. The Terrible Old Man (`terrible_old_man`, "The Terrible Old Man", named tier, `caster`, the thirteenth horror met)

Where the data stands: `named.ts` (sprite humanoid, palette bone, scale 1.8, two eyes, a brim, a beard, a cane: a capsule 1.62 m tall
and 0.32 m in radius; health 1650, damage 43; first phase `summon` 2, `oldman_bottle` 1, `oldman_cutlass` 1; from half his health
`summon` 1, `oldman_pendulums` 1, `oldman_fog` 1, `oldman_shipmates` 1; both phases call the moon-bog wraith); his blows in
`bossMovesFirst.ts`. He is fought in the bottle room of his house in Kingsport (`lairs.ts`, "The Old Captain's House"). His card: "He
speaks to his bottles, and they answer"; his recorded lines (§1, unchanged): "Mind the bottles, stranger. ... They have opinions about
THIEVES." and "Tell the bottles... I kept my word."; his painted frames: "an old white-haired man in a beige-grey coat and trousers".

### What the tale gives him

- **His body**: "the tall, lean, Terrible Old Man"; "his long white hair and beard"; "a tottering, almost helpless greybeard, who could
  not walk without the aid of his knotted cane, and whose thin, weak hands shook pitifully" (so the robbers saw him); and at the gate,
  "the Terrible Old Man leaning quietly on his knotted cane and smiling hideously". His eyes: "Mr. Czanek had never before noticed the
  colour of that man's eyes; now he saw that they were yellow."
- **What he was**: "believed to have been a captain of East India clipper ships in his day; so old that no one can remember when he was
  young"; he "pays for his few necessities at the village store with Spanish gold and silver minted two centuries ago".
- **His bottles**: "on a table in a bare room on the ground floor are many peculiar bottles, in each a small piece of lead suspended
  pendulum-wise from a string. And they say that the Terrible Old Man talks to these bottles, addressing them by such names as Jack,
  Scar-Face, Long Tom, Spanish Joe, Peters, and Mate Ellis, and that whenever he speaks to a bottle the little lead pendulum within
  makes certain definite vibrations as if in answer."
- **How he comes**: "he sensed a soft tread or tapping on the walk inside the gate, heard a gentle fumbling at the rusty latch".
- **How those who came for him died**: "three unidentifiable bodies, horribly slashed as with many cutlasses, and horribly mangled as by
  the tread of many cruel boot-heels, which the tide washed in"; heard in the night, "certain especially inhuman cries". The tale gives
  the blows to many: the crew of his bottles, named for the men of a ship.
- **What frightens**: "Those who have watched the tall, lean, Terrible Old Man in these peculiar conversations, do not watch him
  again."; "all the dogs barked singularly".
- **Not the tale's**: a bottle thrown (they are his crew); fog; anything risen from the Moon-Bog.
- **Body plan**: jointed, on the biped kit: a tall, lean old man stooped over a knotted cane.

### The body the model will have

His sheet (docs/creature_models/terrible_old_man.md): tall and lean, stooped over the knotted cane; long white hair and a long white
beard, bareheaded; the yellow eyes; thin hands; an old sea-captain's long dark coat of another century, worn and salt-stained, over
plain clothes (the tale names no clothes: invented, and the frames' beige-grey kept for the shirt and breeches). Tall in the tale and
short in the capsule: stooped, he stands about 1.75 m, a little over the 1.62 m capsule, as the Hound stands over its own
(`model.over`); the capsule is kept, so no reach moves (question 5).

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `summon` (the moon-bog wraith) | Summons; 2, then 1. | The library's: wind-up 40. | He lifts a bottle, names its man, and the lead in it swings. | The bottle. | His word. | "addressing them by such names as Jack, Scar-Face, Long Tom, Spanish Joe, Peters, and Mate Ellis"; "makes certain definite vibrations as if in answer". The wraith is the Moon-Bog's, not his crew. | **Keep, re-staged** out of the bottle; what comes is reported: question 6. |
| `oldman_bottle` (`projectile`, a lob: "He lobs a bottle at where you stand") | Ranged pressure, first phase; 1. | Wind-up 42, one bottle lobbed at 10 m/s, power 0.9. | | | | He talks to his bottles; he would not throw one. What came at the robbers was "the tread of many cruel boot-heels". | **Replace** by the tread (`oldman_tread`, the kit's `quake` drawn narrow toward the investigator, at the bottle's weight): question 7. |
| `oldman_cutlass` to `_3` (`combo`, three: "As if by many cutlasses: three wide cuts, the last the heaviest") | Close chain; 1, first phase, and the fog's follow. | Wind-ups 20, 12, 24; arcs 90 to -90, back, then 120 to -120; power 0.8, 0.8, 1.5. | His knotted cane swung, and the glint of many blades along its arc. | None. | None. | "horribly slashed as with many cutlasses". | **Keep**, staged on the cane and the crew's blades. |
| `oldman_pendulums` (`projectile_fan`: "The pendulums swing out of the bottles, three, slow and heavy") | Ranged pressure, second phase; 1. | Wind-up 48, three leads 36 degrees apart at 8 m/s, power 0.7. | He speaks to the bottles on their table; three leads swing out on their strings. | The bottles. | His word. | "whenever he speaks to a bottle the little lead pendulum within makes certain definite vibrations as if in answer". The leads leaving the bottles are not the tale's. | **Keep**, invented, fitting (listed). |
| `oldman_fog` (`teleport`, then the cutlasses: "He is out of the fog behind you, and the cutlasses with him") | Repositioning, second phase; 1. | Wind-up 30. | **Re-stage:** no fog: he is simply there behind, leaning on the cane; its tapping is the tell. | | | "a soft tread or tapping on the walk inside the gate"; "leaning quietly on his knotted cane and smiling hideously". | **Re-stage**, numbers kept, line rewritten: question 8. |
| `oldman_shipmates` (`eruption`: "His shipmates rise where they are marked about you") | Area, second phase; 1. | Wind-up 34, three marks at 1.6 to 2.6 m, delay 50, power 1.3. | **Re-stage:** the crew's boot-heels come down on the marks, unseen; he strikes the floor once with the cane. | The cane on the floor. | The crew's tread. | "horribly mangled as by the tread of many cruel boot-heels". | **Re-stage**, numbers kept, line rewritten. |

Read whole. His cane has two (the cutlasses swung after it, the floor struck for the boot-heels), his voice one (the summons by name),
his bottles one (the pendulums), his crew three (the cutlasses, the tread, the boot-heels); his tapping is the return. His hands strike
nothing: the tale shows them shaking. His yellow eyes are his arrival. One blow is replaced, two re-staged.

**His arrival.** Today: chains, a cork, a creak. The tale: "talking childishly to his bottles with pendulums", then at the gate
"smiling hideously", the eyes yellow. The clip: bent over a bottle at the table, speaking to it; he turns on his cane, smiles, and the
eyes are yellow. Shots, beats and words kept.

**His phase change** (half his health). Proposed: he straightens from his stoop and the shaking leaves his hands (invented, fitting:
the feeble old man was what the robbers saw).

**His fall.** Today: he does not die; "he goes back into the Kingsport fog, and the pendulums ring on without him". The tale leaves him
living ("the Terrible Old Man took no interest at all"). **Keep**; the fog is the game's.

**Invented, fitting (the author's rule of 2026-12-07).**

1. His dress: the old sea-captain's long dark coat, the frames' beige-grey under it; bareheaded.
2. The bottle he lifts to call his man, and the leads swung out of the bottles as the pendulums' blow.
3. The crew's blades seen only as glints along the cane's arc; their boot-heels unseen.
4. The tread running along the floor at the investigator.
5. His straightening at the phase change; every pose, gait and timing.

**Words of the game's that part from the tale**, reported and not changed here: the death lore's pendulums "named for a captain of his
old ship" (the tale's names are a crew's: "Jack, Scar-Face, Long Tom, Spanish Joe, Peters, and Mate Ellis"; he was the captain); the
frames' short man (the tale: "tall, lean"); the fog of his fall.

## 17. Simon Orne (`simon_orne`, "The Case of Charles Dexter Ward", named tier, `caster`, the fourteenth horror met)

Where the data stands: `named.ts` (sprite humanoid, palette charcoal, scale 2.1, two eyes, a brim, a coat: a capsule 1.89 m tall and
0.38 m in radius; health 1700, damage 48; first phase `orne_salts` 2, `orne_thrust` 1, `summon` 1, `orne_riposte` 1; from 40% of his
health `orne_fan` 2, `orne_thrust` 1, `orne_vanish` 1, `orne_circle` 1, `orne_flasks` 1; the first phase calls the reanimated corpse);
his blows in `bossMovesMiddle.ts`. He is fought on his burying ground (`world/places/orne.ts`, a Salem burying ground with his leaden
jars of "Custodes" and "Materia" before the tomb house). His card: "Who was in Salem, and is in Boston"; his recorded lines: "Orne? Yes.
Or Jedediah. ... The name hardly matters. The face is borrowed in any case." and "Another name gone. ... I shall find another."; his
frames: "a pale, white-faced bald man in a black coat and black trousers".

### What the tale gives him

- **Nothing of his body.** He is a name in letters and records: "Simon Orne lived in Salem until 1720, when his failure to grow visibly
  old began to excite attention. He thereafter disappeared, though thirty years later his precise counterpart and self-styled son
  turned up to claim his property."; "Simon Orne and his supposed son were one and the same person"; at the last, in Prague, "the evil
  old man called Josef Nadek, who had dwelt in it alone ever since anyone could remember".
- **His craft**: his letter to Curwen: "doe not call up Any that you can not put downe"; "Ask of the Lesser, lest the Greater shall not
  wish to Answer, and shall commande more than you"; "I have not y e Chymicall art to followe Borellus"; the papers Ward kept, "the
  Hutchinson cipher and Orne formulae and diagrams". The craft they share is the raising: "call up the Shape of any dead Ancestour from
  the Dust".
- **His end**: "the total wrecking of a house by night in the oldest quarter of Prague".
- **Not the tale's**: every blow of his body (the tale shows none), the bolts, the card's Boston (Salem and Prague), the borrowed face of
  his recorded line.
- **Body plan**: jointed, on the biped kit: a man.

### The body the model will have

Wholly invented, fitting (his sheet, docs/creature_models/simon_orne.md): a lean man of Salem who does not age, of middle years, pale
(the frames' "white-faced"), the head shaven under a plain black hat with a low brim (the frames' bald man and the gear's brim); a long
black coat of the early 1700s, plain as Salem wore it, black waistcoat and breeches, dark stockings, plain shoes; a smallsword at his
hip (a gentleman of that century) and a satchel of leaden jars at his side. In the capsule as it stands.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `orne_salts` (`projectile`, two: "Two jars of salts, thrown close together") | Ranged pressure, first phase; 2. | Wind-up 40, two jars 6 degrees apart at 12 m/s, r 0.35, power 0.9. | His left hand, two small leaden jars from the satchel. | The palm. | The throw. | The salts are the tale's; their throwing is not. | **Keep**, invented, fitting. |
| `orne_thrust` (`sweep`, narrow: "A duellist's thrust, straight and far") | Quick close blow at length; 1 in both, and the vanish's follow. | Wind-up 18, reach 1.8, arc 10 to -10, power 1. | The smallsword, his right hand. | | | None. | **Keep**, invented, fitting. |
| `orne_riposte` to `_3` (`combo`, three) | Close chain, first phase; 1. | Wind-ups 26, 12, 26; power 0.8, 0.8, 1.5. | The smallsword: parry, riposte, cut. | | | None. | **Keep**, invented, fitting. |
| `summon` (the reanimated corpse) | Summons, first phase; 1. | The library's. | He strews salts from a jar on the ground and speaks over them; the dead man stands up out of them. | The jar. | The words. | "call up the Shape of any dead Ancestour from the Dust"; "doe not call up Any that you can not put downe". | **Keep**, staged on the salts. |
| `orne_fan` (`projectile_fan`, five: "Five bolts in a narrow fan") | Ranged pressure, second phase; 2. | Wind-up 44, five 36 degrees across at 12 m/s, power 0.7. | **Re-stage:** a handful of salts flung from his palm in a fan, each grain-cloud burning as it flies. | The palm. | The fling. | Nothing he shoots; the salts are the tale's. | **Re-stage**, numbers kept, line rewritten (no bolts): question 10. |
| `orne_vanish` (`teleport`, then the thrust: "He steps out of Salem's past at your side and thrusts") | Repositioning, second phase; 1. | Wind-up 28. | He is gone, and back beside you. | | | "He thereafter disappeared, though thirty years later his precise counterpart and self-styled son turned up". | **Keep.** |
| `orne_circle` (`eruption`, a ring: "A conjuring circle is drawn about you, and you are in it") | Area, second phase; 1. | Wind-up 30, six marks on a ring of 3 m, delay 44, power 1.3. | The point of the smallsword drawn through the air, the circle answering on the ground. | The sword's point. | The diagram. | "Orne formulae and diagrams". | **Keep.** |
| `orne_flasks` (`mortar`: "Flasks thrown high over any cover") | Ranged area, once, then a rest; 1, second phase. | Wind-up 46, three flasks lobbed, pools 1.3 m, rest 360. | Both hands, three flasks thrown high. | The palms. | The throw. | "I have not y e Chymicall art to followe Borellus": a chemist's flasks, invented. | **Keep**, invented, fitting. |

Read whole. His sword hand has three (the thrust, the riposte, the circle drawn), his other hand three (the jars, the salts flung,
the flasks), his words one (the dead raised from the salts); his vanishing is his tale's one act. All but the summons are invented under
the author's rule: the tale shows nothing he does with his body. One blow is re-staged.

**His arrival.** Today: a page turned, two vanishings, runes. Kept; the clip: he stands at the altar of jars and is gone and back twice.

**His phase change** (40% of his health). Proposed: he takes the smallsword from its scabbard in the first phase and it stays drawn; at
the change he opens the satchel and shakes salts into his palm (invented).

**His fall.** Today: "The names he wore come off him a line at a time, like a signature struck through." The tale: his house in Prague
wrecked by night, he gone. **Keep** (the death lore says so: "from its hints").

**Invented, fitting (the author's rule of 2026-12-07).** Almost all of him:

1. His whole body and dress (a lean, ageless man of Salem in the plain black of the early 1700s; the shaven head and brim the frames').
2. The smallsword and every blow of it (the thrust, the riposte, the circle drawn with its point).
3. The satchel of leaden jars (the jars of his burying ground), the jars thrown, the salts flung, the flasks.
4. Every pose, gait and timing of his clips.

**Words of the game's that part from the tale**, reported: the card's "is in Boston" (Prague); the recorded line's "The face is
borrowed" (the tale: his own face, unaged).

## 18. Edward Hutchinson (`edward_hutchinson`, "The Case of Charles Dexter Ward", named tier, `caster`, the fifteenth horror met)

Where the data stands: `named.ts` (sprite robed, palette charcoal, scale 2.2, two eyes, a cowl: a capsule 1.98 m tall and 0.44 m in
radius; health 1750, damage 51; first phase `hutchinson_bolt` 2, `hutchinson_bat` 1, `summon` 1, `hutchinson_castle` 1; from 40% of his
health `hutchinson_fan` 1, `hutchinson_ray` 1, `hutchinson_bat` 2, `hutchinson_arc` 1; the first phase calls the reanimated corpse); his
blows in `bossMovesMiddle.ts`. He is fought in the ward of Castle Ferenczy (`world/places/hutchinson.ts`: the donjon on its crag, the
dig, the sarcophagus, the leaden jars, the laboratory lit violet). His card: "A wizard raised out of his own salts"; his recorded lines:
"Barons write to me from Transylvania. ... I wonder what they would make of YOU." and "Gather my ashes, if you dare. ... I have risen
from less."; his frames: "a figure in a long black hooded cloak with the face hidden".

### What the tale gives him

- **Nothing of his body.** In Salem-Village: "Hutchinson had a house well out toward the woods, and it was not altogether liked by
  sensitive people because of the sounds heard there at night. He was said to entertain strange visitors, and the lights seen from his
  windows were not always of the same colour. The knowledge he displayed concerning long-dead persons and long-forgotten events was
  considered distinctly unwholesome". At the trials: "fortie Witches and the Blacke Man were wont to meete in the Woodes behind Mr.
  Hutchinson's house". In 1928 he is the master of Castle Ferenczy, "whose master was so badly spoken of by peasants and soldiery
  alike", with "a career already so long as to antedate all common memory".
- **His work, in his own letter**: "Must digg deeper and have less Hearde"; "M. got me y e Sarcophagus of y e Five Sphinxes from y e
  Acropolis where He whome I call'd up say'd it wou'd be, and I have hadde 3 Talkes with What was therein inhum'd"; "It will be ripe in
  a yeare's time to have up y e Legions from Underneath"; and he signs "Nephren-Ka nai Hadoth".
- **His end**: "a titan explosion in the Transylvanian mountains east of Rakus, and the utter extirpation with all its inmates of the
  ill-regarded Castle Ferenczy".
- **Not the tale's**: every blow of his body; a bat and its teeth (the tale's night-feeding is Curwen's: "roved abroad as a vampire by
  night"); being raised from his own salts (he never died: "O. and I have hadd these 150 yeares more than you").
- **Body plan**: jointed, on the biped kit: a cloaked man.

### The body the model will have

Wholly invented, fitting (his sheet, docs/creature_models/edward_hutchinson.md): the frames' long black hooded cloak, the hood up, a
gaunt, ageless face in its shadow, close-cut grey beard; under the cloak the dark clothes of an old-world nobleman of no clear century,
a heavy ring; his hands long and pale. In the capsule as it stands.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `hutchinson_bolt`, `_bolt_2` (`projectile`, two in a row) | Ranged pressure, first phase; 2. | Wind-ups 34 then 14; 13 m/s; power 0.9, then 0.6. | His right hand thrown out, then the left: a light of one colour, then of another. | The palms. | The cast. | "the lights seen from his windows were not always of the same colour". | **Keep**, invented, staged on the lights. |
| `hutchinson_bat`, `hutchinson_fangs` (`teleport`, then `bite`: "He comes out of the air beside you, teeth first") | Repositioning and a quick punish; 1, then 2. | Wind-up 26; the bite wind-up 16, reach 1.2, lunge 1, power 1.1. | **Re-stage:** no bat and no teeth: he steps out of the dark beside you, and his hand strikes at the throat. | | | None: the tale gives him no beast's shape and no teeth. | **Re-stage**, numbers kept, line rewritten: question 12. |
| `summon` (the reanimated corpse) | Summons, first phase; 1. | The library's. | He opens a leaden jar of the "Materia" and speaks; the dead man stands. | The jar. | The words. | "He whome I call'd up"; "3 Talkes with What was therein inhum'd". | **Keep.** |
| `hutchinson_castle` (`eruption`, a rain of flame: "His castle falls about you in fire and stone") | Ranged area, first phase; 1. | Wind-up 30, six marks in 6 m, delay 44, power 1.3. | Both hands raised; the castle's stone and fire fall. | The castle. | His raising of the hands. | "a titan explosion ... and the utter extirpation"; "Must digg deeper". | **Keep.** |
| `hutchinson_fan` (`projectile_fan`, four) | Ranged pressure, second phase; 1. | Wind-up 42, four 30 degrees across, power 0.7. | Both hands spread, four lights. | The palms. | The cast. | As the bolts. | **Keep**, invented. |
| `hutchinson_ray` (`beam`: "He takes long aim") | Ranged punish, second phase; 1. | Wind-up 60, shot 26, power 1.4. | His right arm held out, the light gathering in the hand. | The palm. | The cast. | As the bolts. | **Keep**, invented. |
| `hutchinson_arc` (`sweep_beam`: "The beam sweeps from his right, far past you") | Ranged area, once, then a rest; 1, second phase. | Wind-up 44, arc 110 to -40, length 18, power 1.2. | The beam swept with his arm. | The palm. | The cast. | As the bolts. | **Keep**, invented. |

Read whole. His hands carry the lights (five blows) and the strike at the throat; his words the dead; his castle its fall. Everything
of his body is invented under the author's rule, but the lights of changing colour are the tale's, and the raising. One blow pair is
re-staged.

**His arrival.** Today: ash on the wind, a thunderclap, ash gathering into a man. The card's "raised out of his own salts" is the
game's; the arrival is kept as it is (the clip: he stands up out of the ash, the hood falling into place).

**His phase change** (40%). Proposed: the light in his hands changes colour (invented; the tale's lights "not always of the same
colour").

**His fall.** Today: "Rakus comes down on him: he bursts from the heart out in fire and stone". The tale: "a titan explosion".
**Keep.**

**Invented, fitting (the author's rule of 2026-12-07).**

1. His whole body and dress (the frames' hooded cloak; the face, the beard, the ring, the clothes under it).
2. Every blow of his hands, and their light changing colour from blow to blow.
3. The jar he opens to call the dead; every pose, gait and timing.

**Words of the game's that part from the tale**, reported: the card's "raised out of his own salts"; the field note's "known for his
skill with a pendulum" (the pendulums are the Terrible Old Man's); his recorded line "Barons write to me from Transylvania" (he is the
Baron); the bat.

## 19. Lilith (`lilith`, "The Horror at Red Hook", named tier, `caster`, the sixteenth horror met)

Where the data stands: `named.ts` (sprite humanoid, palette bone, scale 2.1, two eyes, a magenta glow, horns, "a slender woman": a
capsule 1.89 m tall and 0.29 m in radius; health 1900, damage 50; first phase `lilith_embrace` 1, `lilith_curse` 2, `summon` 1,
`lilith_talons` 1; from half her health `lilith_hymn` 2, `lilith_embrace` 1, `summon` 1, `lilith_step` 1, `lilith_rite` 1,
`lilith_waters` 1; both phases call the cultist); her blows in `bossMovesMiddle.ts`. She is fought in the shrine at the end of the vaults
under Red Hook (`lairs.ts`), by the canal. Her card: "The bride of Red Hook"; her recorded lines: "Kneel, little sleeper. ... The cellar
has been waiting for a bride." and "Even darkness has a door. ... I go home."; her frames: "a very thin, pale, bald, nude-looking
humanoid with red eyes".

### What the tale gives her

- **Her body**, every time "a thing": "the insane titter of a naked phosphorescent thing which swam into sight, scrambled ashore, and
  climbed up to squat leeringly on a carved golden pedestal in the background"; "the leprous limbs of phosphorescent Lilith";
  "the abominable naked phosphorescent thing that had squatted on the carved golden throne". Her voice is the titter: "the thing
  tittered and pawed at the bedding"; "The phosphorescent thing tittered again".
- **How she moves**: she swims, scrambles, climbs, squats; then "now strode insolently bearing in its arms the glassy-eyed corpse of the
  corpulent old man"; and at the last "After it raced the naked, tittering, phosphorescent thing".
- **How she harms**: on the ship, "It was murder—strangulation—but one need not say that the claw-mark on Mrs. Suydam's throat could
  not have come from her husband's or any other human hand"; then "upon the white wall there flickered for an instant in hateful red a
  legend"; "The open porthole, just before he turned on the lights, was clouded for a second with a certain phosphorescence".
- **Her rite**: "the blood of stainless childhood" she is bathed in; "anointed its feet with red"; the procession: "forming at once into
  a ceremonial procession, the nightmare horde slithered away in quest of the sound"; the hymn sung to her, "Gorgo, Mormo,
  thousand-faced moon, look favourably on our sacrifices!"; "Lilith, Great Lilith, behold the Bridegroom!" Her place: "Somewhere dark
  sticky water was lapping at onyx piers"; "the shivery tinkle of raucous little bells".
- **Her worshippers**: "several dark men bearing a long burden"; "The strange dark men danced in the rear".
- **Not the tale's**: horns; a woman's shape named as such (the tale says "thing"; the name and the rite are a bride's); red eyes; a
  thrown curse.
- **Body plan**: jointed, on the biped kit: a gaunt, naked thing that squats and strides.

### The body the model will have

Her sheet (docs/creature_models/lilith.md): a gaunt, naked thing in a woman's long shape, its body drawn without sex (no breast,
nothing between the legs: the tale's "thing"), its skin "leprous", scabbed and flaking in patches, and phosphorescent, a cold
green-white glow from within; bald; the hands long, ending in claws; the face lean and leering, the eyes dark and wet; the feet stained
red to the ankle ("anointed its feet with red"). No horns (question 14). About 1.85 m in the 1.89 m capsule.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `lilith_embrace` (`grab`: "Her embrace is wide") | Close punish no guard holds; 1 in both, and the step's follow. | Wind-up 26, reach 1.6, arc 60 to -60, power 1.4. | Both arms, closing; the claw at the throat. | None. | None. | "strode insolently bearing in its arms the glassy-eyed corpse"; "strangulation"; "the claw-mark on Mrs. Suydam's throat". | **Keep.** |
| `lilith_curse` (`projectile`, slow and large) | Ranged pressure, first phase; 2. | Wind-up 34, one at 11 m/s, r 0.5, power 1. | Her right hand flung out; a clot of her own glow. | The palm. | The fling. | Nothing thrown in the tale; her glow is the tale's: "clouded for a second with a certain phosphorescence". | **Keep**, invented, staged as her phosphorescence: question 15. |
| `lilith_talons` to `lilith_tear` (`combo`, three: "Talons from one side, then the other, then she tears in") | Close chain, first phase; 1. | Wind-ups 20, 14, 30; power 0.9, 0.9, 1.5; the tear's lunge 2.2. | The claws, left and right; then the leap at the throat. | None. | None. | "the claw-mark ... could not have come from her husband's or any other human hand"; "After it raced the naked, tittering, phosphorescent thing". | **Keep.** |
| `summon` (the cultist) | Summons; 1 in both. | The library's. | She titters, and they come. | | | "several dark men"; "The strange dark men danced in the rear". The cultist is the game's (the Cthulhu cult). | **Keep**; the summoned's name reported. |
| `lilith_hymn` (`projectile_fan`, seven: "The hymn goes out in a wide fan of seven") | Ranged pressure, second phase; 2. | Wind-up 48, seven 100 degrees across at 10 m/s, power 0.8. | **Re-stage:** her arms raised and the hymn sung to her goes out from her in a fan. | The raised hands. | The hymn. | "Gorgo, Mormo, thousand-faced moon, look favourably on our sacrifices!" | **Re-stage**: the line names the hymn's words. |
| `lilith_step` (`teleport`, then the embrace: "She is at your back with her arms open") | Repositioning, second phase; 1. | Wind-up 24. | She goes down into the black water and comes up out of it behind you. | | | "a naked phosphorescent thing which swam into sight, scrambled ashore". | **Keep**, staged on the water. |
| `lilith_rite` (`procession`: "The rite's rows come out three deep, a gap in each") | Area, once, then a rest; 1, second phase. | Wind-up 44, three rows, power 0.95, rest 360. | She strides; the procession goes out from her in rows. | Her. | The procession. | "forming at once into a ceremonial procession, the nightmare horde slithered away". | **Keep.** |
| `lilith_waters`, `_burst` (`vortex`, then a burst: "The black water under Red Hook draws you in") | Ranged pull and its punish, once, then a long rest; 1, second phase. | Pull 3.2 m/s within 10 m; the burst radius 4, power 1.5; rest 420. | She crouches at the water's edge, her hands in it; the burst, she rises out of it. | The water. | Her. | "Somewhere dark sticky water was lapping at onyx piers"; the pedestal that sank "to undreamable gulfs of lower Tartarus". | **Keep.** |

Read whole. Her arms have the embrace, her claws the chain, her hands the glow and the hymn, her body the stride of the rite and the
swim of the step, the water the drawing. Her titter is in every wind-up, and her arrival's voice. One blow is re-staged.

**Her arrival.** Today: red, a match, a chant, embers, a bell. The tale: the bells, the titter, the thing swimming into sight,
scrambling ashore, climbing to squat on the pedestal. The clip: she comes up out of the water, scrambles onto the quay and squats on the
pedestal, leering; the titter; then she stands. Shots, beats and words kept.

**Her phase change** (half her health). The tale's turn: "there came the daemoniac rattle and wheeze of a blasphemous organ". Proposed:
she straightens and strides, as the horde formed to the organ (no change of body).

**Her fall.** Today: "She goes over with it into the black water, sinking from the feet, her phosphorescence going out." The tale: the
pedestal "careened from its onyx base into the thick waters below". **Keep.**

**Invented, fitting (the author's rule of 2026-12-07).**

1. Her body drawn without sex, a woman's long shape (the tale's "naked" and "thing", the game's bride).
2. The glow's colour (cold green-white), the dark wet eyes, the scabbed patches of the leprous skin.
3. Her curse as a clot of her glow; her hands raised for the hymn.
4. Every pose, gait and timing of her clips.

**Words of the game's that part from the tale**, reported: the field note's "whom Suydam brought from the East to marry" (Suydam is the
bridegroom the horde hails; she is not brought by him); the frames' horns and red eyes.

**Reworked (2026-12-19, the author: "add demon horns and wings")**: the model now has a demon's horns and a bat's wings, each
generated alone with Tripo and set on her (docs/creature_models/lilith.md, Horns and wings). The frames' horns are kept; the wings
are the model's alone. Her capsule, her hurt parts and her numbers are unchanged.

## 20. The Shunned House entity (`shunned_house_entity`, "The Shunned House", named tier, `stationary_horror`, the eighteenth horror met)

Where the data stands: `named.ts` (sprite blob, palette fungus, scale 3, one eye, a green glow: a capsule 1.69 m tall and 0.84 m in
radius; health 1950, damage 53; first phase `shunned_mould` 2, `shunned_nitre` 1, `shunned_elbow` 1, `shunned_vapour` 1; from half its
health `shunned_nitre` 2, `shunned_mould` 2, `shunned_elbow` 1, `shunned_vapour` 1, `shunned_fungus` 1, `shunned_tremor` 1, with
`darkness`); weak to fire; its blows in `bossMovesMiddle.ts`. It is fought in the cellar of the Shunned House (`lairs.ts`). Its card:
"Under the cellar, the pale growth feeds"; its arrival's words: "The mould on the cellar floor is the shape of a man." and "It is warm
in here. Nothing here should be warm."; its frames: "a pale pink, lumpy, cloud-like mass with a single green eye".

### What the tale gives it

- **Two parts.** What is seen above the floor: "Out of the fungus-ridden earth steamed up a vaporous corpse-light, yellow and diseased,
  which bubbled and lapped to a gigantic height in vague outlines half-human and half-monstrous, through which I could see the chimney
  and fireplace beyond. It was all eyes—wolfish and mocking—and the rugose insect-like head dissolved at the top to a thin stream of mist
  which curled putridly about and finally vanished up the chimney." What lies below it: "a kind of semi-putrid congealed jelly with
  suggestions of translucency"; "like a mammoth soft blue-white stovepipe doubled in two, its largest part some two feet in diameter";
  "the unthinkable abnormality whose titan elbow I had seen".
- **On the floor**: "a sort of cloudy whitish pattern on the dirt floor—a vague, shifting deposit of mould or nitre"; "this patch bore an
  uncanny resemblance to a doubled-up human figure"; "a kind of thin, yellowish, shimmering exhalation rising from the nitrous pattern
  toward the yawning fireplace". The fungi: "the white fungous growths which occasionally sprang up in rainy summer weather from the
  hard earth floor"; they "became slightly phosphorescent"; cut, "a viscous yellow ichor to ooze from the white fungi". And the
  roots: "queer contours assumed by certain of the sinuous tree-roots that thrust their way into the cellar".
- **How it harms**: it drinks the living: something "sucked his breath" at night; "the four deceased persons all unaccountably
  lacking in blood"; "the sharp teeth of a glassy-eyed, half-visible presence"; the uncle's "My breath, my breath!" and "a personal
  sensation of choking, as if some pervasive presence had spread itself through his body and sought to possess itself of his vital
  processes". Seen at work: "a seething, dimly phosphorescent cloud of fungous loathsomeness, enveloping and dissolving to an abhorrent
  plasticity the one object to which all my attention was focussed"; the man it took "reached out dripping claws to rend me"; it left "a
  pool of greenish grease".
- **Its end**: acid, not fire ("ignoring the flame-thrower"): "The blinding maelstrom of greenish-yellow vapour which surged
  tempestuously up from that hole"; "the hideous roar which at the same time came from some disordered water-pipe or gas main
  underground"; and after, "all the strange fungi had withered to a kind of harmless greyish powder".
- **Not the tale's**: one green eye ("all eyes"); tendrils of mould.
- **Body plan**: a `form` (the vapour: corpse-light, eyes, mist) over a `soft` part (the elbow of jelly that comes up through the
  floor), and the nitre's figure on the ground.

### The body the model will have

Its sheet (docs/creature_models/shunned_house_entity.md): on the floor, the whitish nitre in the shape of a doubled-up man, the white
fungi about it; out of it the yellow corpse-light, a vapour that bubbles and laps up in a vague half-human outline, see-through, set
with many wolfish eyes, its rugose, insect-like head dissolving at the top into a thread of mist that curls away; under the floor, the
elbow of blue-white jelly, shown only when it heaves up through the earth. No single green eye. The vapour rises far above the
capsule, which is kept (its width is the fight's, docs/DECISIONS.md round 56).

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `shunned_mould` (`tentacle_burst`: "The mould's tendrils sweep round and far") | Wide close punish; 2 in both. | Wind-up 34, reach 2.6, arc 120 to -120, power 1.2. | **Re-stage:** the vapour laps out round it low over the floor, enveloping. | None. | None. | No tendrils in the tale. "bubbled and lapped to a gigantic height"; "enveloping and dissolving to an abhorrent plasticity". | **Re-stage**, numbers kept, line rewritten. |
| `shunned_nitre` (`pool`: "The nitre spreads under you and burns") | Ground denial; 1, then 2. | Wind-up 34, a pool of 2 m for 360 frames. | The nitre's figure spreading out from under the vapour. | The floor. | The nitre. | "a vague, shifting deposit of mould or nitre". That it burns is the game's. | **Keep.** |
| `shunned_elbow` (`grab`: "The kneeling shape reaches out with a long arm") | Close punish no guard holds; 1 in both. | Wind-up 32, reach 1.5, radius 0.6, power 1.4. | **Re-stage:** the titan elbow heaves up through the earth at the investigator and folds down on them. | The floor. | None. | "like a mammoth soft blue-white stovepipe doubled in two"; "titan elbow". | **Re-stage**, numbers kept, line rewritten. |
| `shunned_vapour` (`toxic_cloud`, one great cloud) | Area denial, once, then a long rest; 1 in both. | Wind-up 48, one cloud of 3.6 m drifting 0.6 m/s, rest 480. | The exhalation rising from the nitre and drifting after the investigator. | The nitre. | Its breath. | "a kind of thin, yellowish, shimmering exhalation rising from the nitrous pattern"; something "sucked his breath". | **Keep**, staged as the breath-drinking vapour. |
| `shunned_fungus` (`eruption`, a ring: "The fungus bursts in a ring about you") | Area, second phase; 1. | Wind-up 32, six marks at 2 to 5 m, delay 46, power 1.3. | The white fungi springing up and bursting. | The floor. | The fungi. | "the white fungous growths which occasionally sprang up"; "a viscous yellow ichor to ooze from the white fungi". | **Keep.** |
| `shunned_tremor` (`quake`: "The cellar floor heaves out from it") | Area wave, second phase; 1. | Wind-up 34, a wave at 6 m/s to 12 m, power 1.1. | The great body under the floor heaving; the ground rolls out from it. | The floor. | Its body. | "the hideous roar which at the same time came from some disordered water-pipe or gas main underground". | **Keep.** |
| `darkness` (hook, second phase) | The cellar's light fails. | | | | | Its own light is the light the narrator sees by: "a light brighter than the glow of the fungi". | **Keep.** |

Read whole. The vapour has two (the lapping, the drifting breath), the eyes none (question 18), the buried body two (the elbow, the
heaving floor), the floor two (the nitre, the fungi). Two blows are re-staged; nothing is cut.

**Its arrival.** Today: "The mould on the cellar floor is the shape of a man."; "It is warm in here. Nothing here should be warm."; spores.
The tale: the doubled-up figure in the nitre, then the exhalation, then the corpse-light steaming up. The clip: the nitre's figure on the
floor, a thin yellow exhalation rising from it, then the vapour lapping up to its height and its eyes opening. Words kept.

**Its phase change** (half its health). Proposed: the vapour's eyes all open at once and its light goes dim and yellow (the `darkness`
hook); the floor heaves once.

**Its fall.** Today: acid; "It hisses yellow, shrinks back down into its pit, and the fungus about it goes to grey powder." The tale:
the same. **Keep.**

**Invented, fitting (the author's rule of 2026-12-07).**

1. The elbow's rising through the floor in the fight (the tale finds it by digging).
2. The vapour's lapping as its close blow; the floor's heaving as its tremor.
3. The eyes' count and their placing in the vapour; every pose and timing.

**Words of the game's that part from the tale**, reported: its weakness to fire (the tale's end is acid, the flame-thrower ignored as
useless; the field note's "Fire and acid were not wasted" stands); the frames' single green eye.

## 21. The Thing in Curwen's Pits (`curwen_pit_thing`, "The Case of Charles Dexter Ward", named tier, `stationary_horror`, met in Curwen's Catacombs before Curwen)

Where the data stands: `named.ts` (`canonLooks: false`; sprite blob, palette flesh, scale 2.4, three eyes, three tentacles: a capsule
1.68 m tall and 0.86 m in radius; health 900, damage 30; `pit_reach` and `pit_thrash`, no phases); its blows in `bossMovesMiddle.ts`. It
is fought in the pit room of Curwen's Catacombs (`dungeonsWaking.ts`, room `pits`, "THE PITS"). Its field note: "Down in the pits
beneath Pawtuxet the failed answers to Curwen's questions are kept in the dark. One of them is not a failure, which is why it is
chained."; its frames: "a pinkish-tan lumpy mound with a gaping hole on top and tentacles at its base".

### What the tale gives it

- **Where it is**: "the brick-faced top of a cylindrical well perhaps a yard and a half in diameter and devoid of any ladder"; the thing
  at the bottom "of the narrow shaft, which must have been from twenty to twenty-five feet below the stone floor"; "He knew that what he
  had seen could never climb up the slippery walls".
- **What it does**: "something dark was leaping clumsily and frantically up and down at the bottom of the narrow shaft"; "that sound of
  blind, futile scrambling and slippery thumping"; "Whatever the things were, they could not lie down in their cramped spaces; but must
  have crouched and whined and waited and feebly leaped"; its voice, "the wailing changed suddenly to a series of horrible yelps"; its
  teeth, "the sound of crunching teeth" on the dropped torch.
- **What it is**: "It was like some of the carvings on the hellish altar, but it was alive. Nature had never made it in this form, for it
  was too palpably unfinished. The deficiencies were of the most surprising sort, and the abnormalities of proportion could not be
  described."; "entities which Ward called up from imperfect salts"; starving.
- **Not the tale's**: chains (the field note's); tentacles (the frames'); its pink (the tale: "something dark").
- **Body plan**: jointed limbs on a `soft` trunk: an unfinished body in its well's mouth.

### The body the model will have

Its sheet (docs/creature_models/curwen_pit_thing.md): `canonLooks` is false and the tale will not describe it, so the frames fill in
where the tale is silent and give way where it speaks. A dark, lumpy, unfinished trunk, crouched and too big for its well, the colour
of old flesh gone grey with the salts' bluish dust ("something dark" over the frames' pinkish-tan); the frames' "gaping hole on top"
its mouth, ringed with teeth; their "tentacles at its base" as limbs never finished: three of unequal length, one with a half-made hand,
one a stump, one too long and boneless at its end. No eyes where eyes should be (the frames' three, set wrong: two together low on
one side, one high on the other). It rises from the well's mouth to its chest. In the capsule as it stands.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `pit_reach` (`grab`: "Something in the pit reaches up a long way") | Close punish no guard holds. | Wind-up 36, reach 1.8, power 1.4. | It leaps up in its well and the long limb seizes; the teeth after. | None. | None. | "leaping clumsily and frantically up and down"; "the sound of crunching teeth". | **Keep**, staged on the leap. |
| `pit_thrash` (`tentacle_burst`: "It thrashes about the pit's mouth") | Wide close punish. | Wind-up 28, reach 2.4, arc 100 to -100, power 1.2. | Its unfinished limbs flailed round the well's mouth. | None. | None. | "blind, futile scrambling and slippery thumping". | **Keep.** |
| `pit_leap` (2027-01-02) | All round it, close. | Wind-up 46, radius 2.9, power 1.1. | It leaps up its well and falls across the brick with all its weight. | None. | None. | "leaping clumsily and frantically up and down"; "slippery thumping". | **Added**: its reach is a grab, and grabs are rare since that day. |

Read whole. Its long limb and teeth have one, its other limbs one; its voice none (question 20). Nothing changes.

**Its arrival** (it has no scene of its own): the whining from the pit, then the yelps as the light falls on it (the tale's order).
**Its fall.** Today: "it sinks back into its pit in lumps, crumbling to the salts it was raised from". **Keep.** (The death lore's
"the formula that raised them put them down" is the game's: Willett never opened the other pits.)

**Invented, fitting (the author's rule of 2026-12-07).** The tale says it cannot be described; so almost all of it:

1. Its whole body: the trunk, the limbs' number and lengths, the mouth on top, the eyes set wrong (on the frames, where they do not part
   from the tale).
2. Its colour (dark, dusted with the salts) and its teeth's ring.
3. Every pose and timing; its leaping in place as its idle.

**Words of the game's that part from the tale**, reported: the field note's chain.

## 22. Joseph Curwen (`joseph_curwen`, "The Case of Charles Dexter Ward", named tier, `boss`, the nineteenth horror met, the realm's lord)

Where the data stands: `named.ts` (sprite humanoid, palette sand, scale 2.1, two eyes, a tricorn, a coat: a capsule 1.89 m tall and
0.38 m in radius; health 2200, damage 70, kept at 5 to 11 m; first phase `curwen_formula` 1, `curwen_salts` 1, `summon` 1, `curwen_rise`
1, `curwen_pyre` 3; from half his health `curwen_fan` 2, `curwen_lance` 1, `summon` 1, `curwen_rise` 1, `curwen_vaults` 2,
`curwen_salts` 1, `curwen_echo` 2; from a fifth `curwen_lance` 2, `curwen_fan` 1, `curwen_invocation` 1, `curwen_scythe` 2, `curwen_pyre`
2, with `camera_warp`; the first two phases call the reanimated corpse); his blows in `bossMovesMiddle.ts`. He is fought in the
laboratory at the end of Curwen's Catacombs. His card: "The man who would not stay dead"; his recorded lines: "You should have stayed
in your bed. ... I do not suffer the curious." and "You cannot unmake what has already died. ... I was dust before you were born."; his
frames: "a gentleman in an olive colonial coat, knee breeches, stockings and buckled shoes, with a white wig".

### What the tale gives him

- **His body**, in his portrait: "the subject was a spare, well-shaped man with dark-blue coat, embroidered waistcoat, black satin
  small-clothes, and white silk stockings, seated in a carved chair"; "When the head came out it was observed to bear a neat Albemarle
  wig, and to possess a thin, calm, undistinguished face"; "that lean, pallid visage"; "a slight scar or pit in the smooth brow above the
  right eye". Alive in Providence: "the slim, deceptively young-looking figure with its yellow hair and slight stoop"; "the first odd
  thing about Joseph Curwen was that he did not seem to grow much older than he had been on his arrival". His voice: "his deep, hollow
  voice".
- **His craft**: the salts ("call up the Shape of any dead Ancestour from the Dust"); the formulae, the archaic symbol called "Dragon's
  Head" for raising and the "Dragon's Tail" for putting down; at the farm, "a great shaft of light shooting into the sky from some
  aperture in the roof of that cryptical stone building"; at the end, "a series of cabbalistic motions with his forefingers as his
  deep, hollow voice, now unconcealed by feigned hoarseness, bellowed out the opening words of a terrible formula", "PER ADONAI ELOIM,
  ADONAI JEHOVA, ADONAI SABAOTH, METRATON".
- **His hands**: Hutchinson to him: "you still have strong Handes and Knife and Pistol, and Graves are not harde to digg, nor Acids loth
  to burne"; Willett to him: "when you had strangled and hidden him". By night: "roved abroad as a vampire by night", "a lean, lithe,
  leaping monster with burning eyes which fastened its teeth in the throat or upper arm and feasted ravenously".
- **What answers him**: in 1771, "vague ground rumblings so marked that the candlesticks tottered on the mantelpiece"; "Then the flaming
  thing burst into sight"; the voice in the sky, "deep and musical; powerful as a bass organ".
- **His end**: "Joseph Curwen now lay scattered on the floor as a thin coating of fine bluish-grey dust."
- **Not the tale's**: the olive coat and the tricorn (the frames'); bolts.
- **Body plan**: jointed, on the biped kit: a slim man of the 1700s.

### The body the model will have

The portrait's man (his sheet, docs/creature_models/joseph_curwen.md): spare and slim, a slight stoop; a dark-blue coat of the 1740s,
an embroidered waistcoat, black satin breeches, white silk stockings, buckled shoes; the neat Albemarle wig; a thin, calm, pallid face,
undistinguished, with the small scar or pit above the right eye. No tricorn. In the capsule as it stands.

| Blow (built on) | Job | Numbers | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `curwen_formula` (`projectile`, two spread: "Two bolts of the Formula") | Ranged pressure, first phase; 1. | Wind-up 44, two 30 degrees apart at 13 m/s, power 0.9. | Both forefingers, the cabbalistic motions; the formula spoken. | The forefingers' tips. | The words. | "cabbalistic motions with his forefingers"; the formula. That it flies is the game's. | **Keep**, staged on the forefingers. |
| `curwen_salts` (`mortar`, five: "The jars of salts are thrown high") | Ranged area, once, then a rest; 1 in the first two. | Wind-up 46, five lobbed, pools 1.1 m, rest 360. | **Re-stage:** five flasks of acid thrown high. | The palms. | The throw. | He would not throw the salts he raises from; Hutchinson gives him "Acids loth to burne". | **Re-stage** as acid, numbers kept, line rewritten: question 22. |
| `curwen_pyre` (`conflagration`, four spokes: "Fire runs out of him in a cross") | Area, once, then a long rest; 3, then 2. | Wind-up 40, eight marks on four spokes to 10 m, power 0.9, rest 420. | His forefingers pointed down; the fire runs out from his feet. | The ground at his feet. | The formula. | "Then the flaming thing burst into sight"; the fire is not his in the tale. | **Keep**, invented, fitting. |
| `curwen_rise`, `curwen_dust` (`teleport`, then a ring: "He rises from the salts beside you, and they blast out") | Repositioning and close punish; 1 in the first two. | Wind-up 28; the ring wind-up 34, radius 3.4, power 0.7. | He falls to his salts and stands up out of them beside you; they blow out round him. | His salts. | His rising. | "call up the Shape of any dead Ancestour from the Dust"; he was raised from his own. | **Keep.** |
| `summon` (the reanimated corpse) | Summons; 1 in the first two. | The library's. | His forefingers over a heap of salts; a dead man stands. | The salts. | The formula. | "call up the Shape of any dead Ancestour from the Dust". | **Keep.** |
| `curwen_fan`, `_fan_2` (`projectile_fan`, five then four) | Ranged pressure; 2, then 1. | Wind-up 46 then 16; power 0.7 then 0.35. | The forefingers again, the two columns of the formula. | The fingertips. | The words. | As the formula. | **Keep**, invented. |
| `curwen_lance` (`beam`: "The lance of the Formula strikes where you stood") | Ranged punish; 1, then 2. | Wind-up 48, shot 22, power 1.4. | His arm raised; the shaft of light comes down where he points. | Above. | The formula. | "a great shaft of light shooting into the sky from some aperture in the roof". | **Keep**, staged on the shaft. |
| `curwen_vaults` (`cave_in`: "The vaults come down about the pillars nearest you") | Area, once, then a rest; 2, second phase. | Wind-up 46, four marks at the pillars, rest 360. | He stamps; the catacomb's vaults shake. | The pillars. | The rumbling of what answers him. | "vague ground rumblings so marked that the candlesticks tottered on the mantelpiece". | **Keep.** |
| `curwen_echo` (`rebound`: "Two bolts off the catacomb walls") | Ranged, once, then a rest; 2, second phase. | Wind-up 40, two bolts, two bounces each. | The forefingers. | The fingertips. | The words echoing. | "the black noisome corridor whose vaulting echoed ceaselessly with that dull and hideous whine". | **Keep**, invented. |
| `curwen_invocation` (`roar`: "\"Y'AI 'NG'NGAH\": the invocation takes the mind") | The mind; 1, last phase. | Wind-up 30, 16 frames, range 14. | His deep, hollow voice; the forefingers. | The mouth. | The words. | The Dragon's Head: "Y'AI 'NG'NGAH"; "his deep, hollow voice". | **Keep.** |
| `curwen_scythe` (`sweep_beam`, two arms) | Ranged area, once; 2, last phase. | Wind-up 50, two beams back to back over 140 degrees, power 1.2, rest 300. | Both arms swept out from his chest, the shaft of light split in two. | The hands. | The formula. | As the lance. | **Keep**, invented. |
| `camera_warp` (hook, last phase) | The mind. | | | | | "the awful voice which no hapless hearer will ever be able to forget". | **Keep.** |

Read whole. His forefingers carry the formula (five blows, the tale's one act of his hands at the end), his voice the invocation, his
salts the rising and the dead, the place what answers him (the vaults, the shaft of light), his hands the acids. He has no close blow
of the hands, though the tale gives him "strong Handes" and the vampire's leap (question 23). One blow is re-staged.

**His arrival.** Today: a ghost's sound, a violet flash, embers, a wail. The tale: "his deep, hollow voice", the forefingers. The clip:
he turns from his table, raises his forefingers, and the voice speaks. Words kept.

**His phase changes.** At half: the shaft of light comes down through the vault (the tale's shaft); at a fifth: the voice from above
and the warp ("powerful as a bass organ"). No change of body.

**His fall.** Today: "He greys, falls in from the head down, and is a little of that dust on the floor." The tale: "a thin coating of
fine bluish-grey dust". **Keep.**

**Invented, fitting (the author's rule of 2026-12-07).**

1. The formula's bolts, fans, echo and beams flying from his forefingers (the formula and the motions are the tale's; that they fly is
   the game's).
2. The fire that runs from his feet.
3. The flasks of acid thrown.
4. His coat's cut and colour beyond the portrait's words (the 1740s' cut); every pose, gait and timing.

**Words of the game's that part from the tale**, reported: the frames' olive coat, tricorn and buckled shoes (the portrait's coat is
dark blue; buckled shoes are kept, the least the century implies); the field note's "the boy he had made himself resemble" (the tale:
"through some trick of atavism the physical contours of Joseph Curwen had found precise duplication").

---

## For the author to decide (Phase 10)

Where the rule (the tale's words where it describes; fitting invention where it describes almost nothing) gives a clear answer I
recommend it. As in Phase 9, each open one carries the answer I would give.

**The Haunter of the Dark**

1. **Its body**: a soft blur of denser blackness, smoking at its edges, two great black wings on bones, one three-lobed burning eye; never
   one sure outline (*recommended*: the tale's "titan blur—black wings ... the three-lobed burning eye"). Or the frames' bat-winged flier
   seen whole. **Open:** the wings' shape and the eye's colour, which the tale does not give; I would take the frames' membranes and keep
   the game's magenta.
2. **`haunter_talon`**: re-staged as the blackness coming down over the investigator, the wings closing (*recommended*), numbers kept,
   its line rewritten without talons.
3. **`haunter_storm`**: replaced by its foetor (`haunter_foetor`, the kit's `toxic_cloud` at the storm's weight, first phase;
   *recommended*: the tale's lightning is against it, and its stench is what it sends over a crowd). Or kept as the place's storm, with
   no gesture of its own (as `martin_spray`). **Open:** whether lightning should hurt it, as the tale's watchers hoped; a mechanic, so I
   would leave it.
4. **The eye has no blow** (*recommended*): it opens on every wind-up as the tell, and its sanity aura is its stare; no new blow.

**The Terrible Old Man**

5. **His body**: tall and lean, stooped over the knotted cane, long white hair and beard, bareheaded, the yellow eyes; an old
   sea-captain's long coat (invented); standing about 1.75 m over the 1.62 m capsule, which is kept (*recommended*). Or the capsule
   raised to the tale's "tall": a change to the fight's measures.
6. **The summons**: kept, re-staged out of his bottles: he names a man of his crew, the lead swings, and what comes is the game's
   wraith, a thing of mist (*recommended*; that the bestiary calls it a Moon-Bog wraith is reported). Or cut, its weight to the
   boot-heels; or a creature of his own crew, a new creature and so a later phase.
7. **`oldman_bottle`**: replaced by the crew's tread (`oldman_tread`, the kit's `quake` drawn narrow at the investigator, at the
   bottle's weight; *recommended*: he does not throw his bottles, and the tale's harm is "the tread of many cruel boot-heels").
8. **`oldman_fog`** re-staged without fog, the cane's tapping its tell, and **`oldman_shipmates`** re-staged as the crew's boot-heels
   (*recommended*; numbers kept, lines rewritten). The cutlasses kept on his cane; the pendulums kept, invented.

**Simon Orne**

9. **His body**: invented, fitting: a lean, ageless man of Salem in the plain black of the early 1700s, the frames' pale face and
   shaven head under a low-brimmed hat, a smallsword, a satchel of leaden jars (*recommended*). **Open:** his age. The tale has him
   unaging in Salem and "the evil old man" in Prague; I would make him of middle years.
10. **His blows**: all kept as invented, fitting (the tale shows nothing he does with his body), the summons on the tale's raising,
    and **`orne_fan`** re-staged as salts flung from his palm in place of bolts (*recommended*; numbers kept, line rewritten).

**Edward Hutchinson**

11. **His body**: the frames' long black hooded cloak, a gaunt ageless face in its shadow (*recommended*, invented, fitting).
12. **`hutchinson_bat` and `hutchinson_fangs`**: re-staged without the bat and the teeth: he steps out of the dark beside you and his
    hand strikes at the throat (*recommended*: the tale gives him no beast's shape; its vampire is Curwen). Or kept as the game has
    them, invented.
13. **His lights**: the bolts, the fan, the ray and the arc kept, invented, staged as "the lights ... not always of the same colour"
    (*recommended*).

**Lilith**

14. **Her body**: a gaunt, naked, leprous, phosphorescent thing in a woman's long shape, drawn without sex, clawed, bald; no horns and no
    red eyes (*recommended*: the tale's "thing" and its "leprous limbs"; the horns and red eyes are the frames' alone).
15. **`lilith_curse`** kept as a clot of her own glow (invented), and **`lilith_hymn`** re-staged as the hymn sung to her, "Gorgo,
    Mormo, thousand-faced moon", going out from her raised arms (*recommended*). Her titter is her voice in every wind-up, no new blow.
16. **Her summons**: the cultists as her "dark men" (*recommended*; the summoned's name reported).

**The Shunned House entity**

17. **Its body**: the yellow corpse-light, half-human, all eyes, its insect-like head going to mist, rising from the nitre's doubled-up
    figure; the blue-white elbow heaving up through the floor for its blow; no single green eye (*recommended*). A `form` and a `soft`
    part.
18. **`shunned_mould`** re-staged as the vapour lapping round, **`shunned_elbow`** as the titan elbow (*recommended*; numbers kept, lines
    rewritten). The eyes have no blow; the breath-drinking is the vapour's cloud. Its weakness to fire is reported, not changed.

**The Thing in Curwen's Pits**

19. **Its body**: an unfinished thing from imperfect salts: dark, lumpy, its limbs of the wrong number and length, a ring of teeth, the
    frames' mouth on top and limbs at the base kept as its deficiencies, their pink given up for the tale's "dark" (*recommended*).
20. **Its blows**: both kept, staged on the leap and the flailing (*recommended*); its whining and yelps its voice, no cry blow.

**Joseph Curwen**

21. **His body**: the portrait's: the dark-blue coat, the embroidered waistcoat, the black satin small-clothes, the white silk
    stockings, the Albemarle wig, the thin pallid face with the scar above the right eye, a slight stoop; no tricorn (*recommended*).
22. **`curwen_salts`**: re-staged as flasks of acid (*recommended*: "nor Acids loth to burne"; he raises from his salts and would not
    throw them). Or kept, invented.
23. **No close blow of the hands** (*recommended*: none added; he keeps his distance as the game has him). **Open:** the tale's vampire's
    leap, "fastened its teeth in the throat", could be his close punish in place of a fan; I would leave it for the author.

**The winged hybrid** (its sheet)

24. **Its body**: a beast big enough to be ridden (the tale's mounts), not the frames' small round body: "not altogether crows, nor
    moles, nor buzzards, nor ants, nor vampire bats, nor decomposed human beings", on membranous wings and webbed feet (*recommended*).
    The capsule kept.
25. **Its six blows**, all invented and fitting (the tale gives it no harm: it is tame), in place of the library's grab and dive; its
    thrown blow a buzzard's retch (*recommended*).

**All nine**

26. **Tripo**: seven bodies generated with Tripo AI from the tales' words (the hybrid, the Terrible Old Man, Simon Orne, Edward
    Hutchinson, Lilith, Joseph Curwen on the biped kit, the Thing in the Pits on bones of our own), as in Phase 9; the Haunter and the
    Shunned House entity built in code (`soft` and `form`), as the Unnamable and the Colour were (*recommended*). The prompts are in the
    sheets.
27. **The build in two parts**, in the order met (*recommended*): **10a** the winged hybrid, the Haunter of the Dark, the Terrible Old
    Man, Simon Orne, Edward Hutchinson; **10b** Lilith, the Shunned House entity, the Thing in Curwen's Pits, Joseph Curwen.

## Decided (2026-12-07, Phase 10)

The author: "continue with the next phase", having left every earlier phase's choices to the rule and to my recommendations. So the
recommended parts stand and each open one is settled as its question says I would settle it. Nothing is built yet. **Marked ¶ are the
changes to a horror's blow** (a cut, a replace, or a re-staging that rewrites its line), the author's to overturn (§14).

1. **The Haunter** is a blur of denser blackness, smoking at the edges, two black wings (the frames' membranes), one three-lobed
   burning eye in the game's magenta.
2. ¶ **`haunter_talon` is re-staged**: the blackness comes down over you, the wings closing; numbers kept, line rewritten.
3. ¶ **`haunter_storm` is replaced by `haunter_foetor`** (`toxic_cloud`, at the storm's weight, first phase). Lightning does not hurt it.
4. **The eye** has no blow: it opens on each wind-up.
5. **The Terrible Old Man** is tall and lean, stooped on his cane, white-haired and bearded, bareheaded, yellow-eyed, in an old
   captain's coat; about 1.75 m over the kept capsule (`model.over`).
6. **His summons** stays, re-staged out of the bottles; the wraith's name reported.
7. ¶ **`oldman_bottle` is replaced by `oldman_tread`** (`quake`, narrow, at the bottle's weight).
8. ¶ **`oldman_fog` is re-staged** (no fog; the cane's tapping), ¶ **`oldman_shipmates` is re-staged** (the crew's boot-heels); the
   cutlasses on the cane and the pendulums kept.
9. **Simon Orne** is a lean, ageless man of Salem of middle years, in plain black, the shaven head under a low brim, a smallsword and a
   satchel of jars.
10. ¶ **`orne_fan` is re-staged** as salts flung in a fan; his other blows kept as invented.
11. **Edward Hutchinson** wears the frames' hooded cloak over a gaunt, ageless face.
12. ¶ **`hutchinson_bat` and `hutchinson_fangs` are re-staged**: out of the dark, the hand at the throat; no bat, no teeth.
13. **His lights** are kept, staged as lights of changing colour.
14. **Lilith** is a gaunt, naked, leprous, phosphorescent thing in a woman's long shape, drawn without sex, clawed and bald; no horns,
    no red eyes.
15. ¶ **`lilith_hymn` is re-staged** as the hymn to her; `lilith_curse` kept as her glow; the titter her voice.
16. **Her summons** stays; the cultists her dark men.
17. **The Shunned House entity** is the corpse-light vapour, all eyes, over the nitre's figure, with the elbow of jelly under the floor;
    no single eye.
18. ¶ **`shunned_mould` and ¶ `shunned_elbow` are re-staged** (the vapour lapping; the titan elbow). Fire reported.
19. **The Thing in the Pits** is an unfinished, dark, lumpy body with limbs of the wrong number and length and a ring of teeth.
20. **Its two blows** are kept.
21. **Joseph Curwen** is the portrait's man; no tricorn.
22. ¶ **`curwen_salts` is re-staged as acid**.
23. **No close blow** is added to Curwen.
24. ¶ **The winged hybrid** is a mount of six kinds on membranous wings and webbed feet; its library grab and dive replaced by six own
    blows (its sheet), as §10 asks of every standard enemy.
25. **Its retch** is kept, invented.
26. **Tripo** for seven; the Haunter and the Shunned House entity in code.
27. **The build**: 10a (the hybrid, the Haunter, the Old Man, Orne, Hutchinson), then 10b (Lilith, the Shunned House entity, the Thing
    in the Pits, Curwen).

# Phase 11 on paper: Dunwich (2026-12-08)

The realm met after Providence (docs/CREATURE_MODELS.md §15: "9 on. The full game by realm in the order it is met: its standard enemies,
then its horrors; the allies last."). By `src/data/bossStanding.ts`, every horror through standing 30 (`joseph_curwen`) is already
modelled in `public/creatures/models/*.s7m` except the Gorgon of Medusa's Coil (standing 22, explicitly deferred from Phase 10 as
Dunwich's), and the next two unmodelled horrors in standing order are Wilbur Whateley (standing 31) and the Dunwich Horror (standing
32)—all three in Dunwich. Tables only: no model, no clip, no code.

**Who is met in Dunwich.** Searched: the realm's spawn table (`src/data/regions.ts`, `dunwich`, "Dunwich & the Round Hills":
`thousand_young` 2, `martense_degenerate` 3, `rat_swarm` 2, `mi_go` 1; boss `dunwich_horror`), its places (`src/data/poisWaking.ts`:
the Altar on Sentinel Hill [`martense_degenerate`, `thousand_young`], the Devil's Hop Yard [none], the Old Bishop Farm
[`martense_degenerate`, `rat_swarm`], Old Whateley's Plot [`martense_degenerate`], the Whippoorwills' Ridge [none], the Round Mountain
Stones [`thousand_young`, `martense_degenerate`]; `src/data/monumentsWaking.ts`: the Tunnel of the Bridge [`martense_degenerate`,
`rat_swarm`], the Whateley Cattle Barn [`thousand_young`, `martense_degenerate`], the Mill at the Falls [`martense_degenerate`,
`mi_go`]), its sites (`src/data/sites.ts`: arena `lair('medusa_gorgon', 408, 280)`, `allies: []`, gate `dunwich_mound` to K'n-yan,
tome *Unaussprechlichen Kulten*, dungeons `sentinel_hill` and `whateley_farm`), its wanderers (`src/data/wanderers.ts`: `hill_rite`,
`martense_degenerate` 3–4), its lair (`src/data/lairs.ts`: the Whateley Farmhouse [`thousand_young`, `martense_degenerate`, boss
`wilbur_whateley`]), its dungeon (`src/data/dungeonsWaking.ts`: Sentinel Hill [`martense_degenerate`, `rat_swarm`, `thousand_young`,
`mi_go`, boss `dunwich_horror`]), every entity in `src/data/entities/*` whose `regions` names `'dunwich'`, and every summons of its
horrors (`wilbur_whateley` calls `thousand_young` in phase 1; `medusa_gorgon` and `dunwich_horror` have no summons).

- **Standard enemy already modelled** (`public/creatures/models/*.s7m`), needing nothing: the rat swarm (`rat_swarm`, Phase 3), met in
  the spawn table, the Old Bishop Farm, the Tunnel of the Bridge and Sentinel Hill.
- **Three standard enemies to make**:
  1. the Martense Degenerate (`martense_degenerate`, "The Lurking Fear"), met in the table, four places, all three monuments, the
     Whateley Farmhouse, Sentinel Hill and the `hill_rite` wanderers (§23, docs/creature_models/martense_degenerate.md);
  2. the Thousand Young of Shub-Niggurath (`thousand_young`, "The Whisperer in Darkness", `canonLooks: false`), met in the table, the
     Altar on Sentinel Hill, the Round Mountain Stones, the Whateley Cattle Barn, the Whateley Farmhouse, Sentinel Hill, and summoned
     by Wilbur Whateley (§24, docs/creature_models/thousand_young.md);
  3. the Mi-Go (`mi_go`, "The Whisperer in Darkness"), met in the table, the Mill at the Falls and Sentinel Hill (§25,
     docs/creature_models/mi_go.md).
- **Three horrors to make**, in standing order:
  4. the Gorgon of Medusa's Coil (`medusa_gorgon`, her burned plantation house, standing 22, first band; §26,
     docs/creature_models/medusa_gorgon.md);
  5. Wilbur Whateley (`wilbur_whateley`, the Whateley Farmhouse upstairs, standing 31, middle band; §27,
     docs/creature_models/wilbur_whateley.md);
  6. the Dunwich Horror (`dunwich_horror`, Sentinel Hill summit, standing 32, middle band, a colossus; §28,
     docs/creature_models/dunwich_horror.md).
- **Not of this realm**: Shub-Niggurath now dwells in the Black Wood in the Outer Dark (`sites.ts:114`, standing 47).
- **The allies last** (§15): Dunwich has no allies (`sites.ts:115`, `allies: []`); all allies wait for the allies' phase.

**The tales.** Read on 2026-12-08 across hplovecraft.com, Wikisource, Cthulhu Wiki, Shopizen, Wikipedia, terror.us and
yankeeclassic.com (every exact URL is listed in "Quotations and sources (Phase 11)" at the end of this section): "The Lurking Fear"
(*Home Brew*, 1923; the Martense Degenerate), "The Whisperer in Darkness" (*Weird Tales*, 1931; the Thousand Young and the Mi-Go),
"Medusa's Coil" (*Weird Tales*, Jan. 1939, H. P. Lovecraft for Zealia Bishop; the Gorgon), and "The Dunwich Horror" (*Weird Tales*,
Apr. 1929; Wilbur Whateley and the Dunwich Horror). The author's rules govern every sheet: lore accurate above all, inventing only where
a tale gives almost nothing and listing each invention; frightening, never cute or ridiculous; hitboxes exactly where the body is; every
named creature a horror (14,000 triangles, a 1024 px page; colossus 20,000–30,000 triangles, 128 bones); and **wings get at least five
bones each**. Nothing of "Medusa's Coil"'s racial caricature or twist is carried into any body or word here.

## 23. The Martense Degenerate (`martense_degenerate`, "The Lurking Fear", lesser tier, `pack_hunter`)

Where the data stands: `src/data/entities/lesser.ts` (sprite `hunched`, palette `charcoal`, scale 1.7, two eyes: capsule **1.445 m tall,
0.374 m radius**; health 150, poise 34, damage 22, speed 4.4, sanityAura 0.3, sanityDamage 2, 70 echoes; gore `S('red')`; still on the
shared library blows `bite`, `sweep` and `combo`—5.0 of power, in `SHARED_STILL`). Its painted frames: "a hulking, shaggy black ape-like
creature with dim amber eyes and long arms"; its field note: "The Martense line went under the mountain when the house fell and took on
the habits of the place. They hunt on all fours in the dark, and thunder wakes them."

### What the tale gives it

- **Its body and fur**: "The object was nauseous; a filthy whitish gorilla thing with sharp yellow fangs and matted fur"; "dwarfed,
  deformed hairy devils or apes—monstrous and diabolic caricatures of the monkey tribe"; "a burst of multitudinous and leprous life".
- **Its eyes**: "One eye was blue, the other brown. They were the dissimilar Martense eyes of the old legends"; "those eyes still stared
  with vacuous viciousness".
- **Its claws and limbs**: "The eyes approached, yet of the thing that bore them I could distinguish only a claw. But what a claw!";
  "It had rested a heavy arm or fore leg on my chest."
- **Its hideous silence**: "They were so hideously silent; there was hardly a squeal when one of the last stragglers turned with the
  skill of long practice to make a meal in accustomed fashion on a weaker companion"; "But it was so silent"; in the tunnels, only "a
  daemon, rat-like scurrying from pits remote and unimaginable, a hellish panting and stifled grunting".
- **How it kills and hunts**: "seized lone wayfarers after dark, either carrying them off or leaving them in a frightful state of gnawed
  dismemberment"; "the ravages of daemon teeth and talons"; "corpses were horribly mangled, chewed, and clawed"; "on what remained of
  his chewed and gouged head there was no longer a face"; "a nameless thing had dropped from an overhanging tree into a weak-roofed
  cabin"; tunnelling "Molehills . . . the damned place must be honeycombed" and "the narrow burrow".
- **Not the tale's**: black fur, hulking size, amber eyes, howling.

### The body the model will have

A dwarfed, deformed, hunched subterranean ape-thing about 1.38 m crouched inside its 1.445 m capsule (docs/creature_models/martense_degenerate.md):
filthy earth-stained **whitish matted fur** thin in patches over pale scabby skin (not black), **one pale blue eye and one dark brown
eye** (not amber), sharp yellow fangs in crooked jaws, and long heavy forelimbs ending in oversized earth-caked digging talons. Jointed
on the `biped` kit with the `four` gait (as the Exham troglodyte and the Deep One), standard enemy budget (5,000 / 2,500 / 1,150
triangles, 256 px page).

| Blow (built on) | Job | Numbers (proposed) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `martense_fang` (`bite`) | Quick close blow (replaces shared `bite`). | Power ~0.65, short windup, narrow arc. | `jaw` / fangs. | None. | None. | "sharp yellow fangs"; "chewed and gouged head". | **New own blow ¶.** |
| `martense_claw` (`sweep`) | Heavy close blow (replaces shared `sweep`). | Power ~1.0, wider radius and longer windup than fang. | Heavy arm and `clawR`. | None. | None. | "only a claw. But what a claw!"; "rested a heavy arm or fore leg on my chest". | **New own blow ¶.** |
| `martense_tear` → `_2` → `_3` (`combo` → `_2` → `_3`) | Chain of three at close quarters (replaces shared `combo`). | Powers ~0.6, ~0.6, ~1.1. | `clawL`, `clawR`, then `jaw`. | None. | None. | "the ravages of daemon teeth and talons"; "horribly mangled, chewed, and clawed"; "gnawed dismemberment". | **New own blow ¶.** |
| `martense_drop` (`lunge`) | Gap-closer on all fours. | Power ~1.0, low four-legged pounce. | Both clawed forepaws and body. | None. | None. | "rat-like scurrying"; "dropped from an overhanging tree". | **New own blow ¶.** |
| `martense_clod` (`projectile`, lob) | From afar, on the body. | Power ~0.45, lobbed clod of burrow-loam. | `handR` / `palmR`. | `palmR`. | Thrown loam clod. | Invented, fitting: burrowers of "Molehills" and "the narrow burrow". | **New own blow ¶ (invented).** |
| `martense_stare` (`gaze`) | From afar, on the mind (silent—no roar!). | Sanity ~0.4, windup ≥40, stifled panting tell before silence. | `eyeL` (blue), `eyeR` (brown). | `eyeL`/`eyeR`. | Silent vacuous gaze. | "those eyes still stared with vacuous viciousness"; "One eye was blue, the other brown"; "They were so hideously silent". | **New own blow ¶.** |

Read whole. Six opening blows (about 5.4 total power vs 5.0 shared), covering every `WAS` base directly (`bite`, `sweep`, `combo`),
leaving `SHARED_STILL`, and honouring its hideous silence by using a silent stare (`gaze`) instead of a roar.

**Invented, fitting (the author's rule of 2026-12-07).** The lobbed clod of burrow-loam (`martense_clod`), the exact patches of scabby
skin and earth-caked claws, and the staging of each blow and gait.

**Words of the game that part from the tale** (reported, not changed): `src/data/wanderers.ts` gives `hill_rite` (`martense_degenerate`
3–4) `sound: 'howl'`, where the tale stresses "They were so hideously silent; there was hardly a squeal" and "But it was so silent";
and `docs/SPRITE_PROMPTS.md` paints black fur and amber eyes where the tale gives filthy whitish fur and one blue, one brown eye.

## 24. The Thousand Young of Shub-Niggurath (`thousand_young`, "The Whisperer in Darkness", greater tier, `pack_hunter`)

Where the data stands: `src/data/entities/greater.ts` (sprite `quadruped`, palette `rubber`, scale 3.2, six eyes, eight limbs, four
tentacles: capsule **1.76 m tall, 0.96 m radius**; health 600, poise 90, damage 28, speed 4.4, sanityAura 1.5, sanityDamage 5, weak to
fire, 550 echoes; `canonLooks: false`; gore `P('black')`; still on the shared library blows `charge`, `bite` and `tentacle_burst`—3.6
of power, in `SHARED_STILL`). Summoned by Wilbur Whateley in phase 1. Its painted frames: "a low black creature on thick, trunk-like
legs, with tentacles rising from its back and a row of pale dots on its front"; its field note: "The Thousand Young of the Black Goat:
black, rubbery, cloven-footed, ropy with tentacles. They are the Goat's brood, and the woods' answer to the farmer who cuts a tree."

### What the tale gives it

- **Only the name in the chant**: "Ever Their praises, and abundance to the Black Goat of the Woods. Iä! Shub-Niggurath! The Goat with
  a Thousand Young!" and "Iä! Shub-Niggurath! The Black Goat of the Woods with a Thousand Young!"
- **Nothing else**: no height, no shape, no voice, no gait and no blow. Under `docs/SPEC.md`, the game uses its own original low
  quadruped design rather than the tabletop RPG's tall bipedal "Dark Young".

### The body the model will have

Everything invented, fitting the game's original design (docs/creature_models/thousand_young.md): a low, broad, black rubbery quadruped
standing about 1.45 m at the shoulders (1.72 m to its arched dorsal tentacles) inside the 1.76 m × 0.96 m capsule, on four thick
trunk-like legs ending in heavy split cloven hooves, four ropy muscular black tentacles rising from the ridge of its back, and a blunt,
eyeless-looking black front bearing a curved horizontal row of six small lidless pale eye-spots above a wide tooth-lined horizontal maw
hidden low underneath. Jointed quadruped + 4 tentacle chains on bones of our own (~38 bones), standard enemy budget (5,000 / 2,500 /
1,150 triangles, 256 px page).

| Blow (built on) | Job | Numbers (proposed) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `young_snap` (`bite`) | Quick close blow (replaces shared `bite`). | Power ~0.65, short windup, narrow arc. | `jaw` / low hidden maw. | None. | None. | Invented, fitting (`canonLooks: false`). | **New own blow ¶ (invented).** |
| `young_lash` (`tentacle_burst`) | Heavy close blow (replaces shared `tentacle_burst`). | Power ~1.1, wide sweep. | `tent0`..`tent3` dorsal tentacles. | None. | None. | Invented, fitting: "tentacles rising from its back". | **New own blow ¶ (invented).** |
| `young_trample` → `_2` (`combo` → `combo_3`) | Chain of two at close quarters. | Powers ~0.55, ~0.85. | Left forefoot, then both cloven fore-hooves reared and slammed. | None. | None. | Invented, fitting: "thick, trunk-like legs", "cloven-footed". | **New own blow ¶ (invented).** |
| `young_charge` (`charge`) | Gap-closer (replaces shared `charge`). | Power ~1.1, heavy cloven charge. | `brow` and fore-hooves. | None. | None. | Invented, fitting. | **New own blow ¶ (invented).** |
| `young_ichor` (`spit`, lob + brief pool) | From afar, on the body. | Power ~0.45, black ichor pool (`gore.ts`: `P('black')`). | `mouth`. | `mouth`. | Retched black ichor. | Invented, fitting. | **New own blow ¶ (invented).** |
| `young_bleat` (`roar`) | From afar, on the mind. | Sanity ~0.35, windup ≥40. | `mouth` / throat. | `mouth`. | Wet goat-like bray. | Invented, fitting: "the Black Goat of the Woods". | **New own blow ¶ (invented).** |

Read whole. Six opening blows (about 4.7 total power vs 3.6 shared), covering all three `WAS` bases directly (`charge`, `bite`,
`tentacle_burst`), leaving `SHARED_STILL`, and giving Wilbur's summons a fierce woodland body distinct from the RPG's bipedal "Dark
Young".

**Invented, fitting (the author's rule of 2026-12-07).** The entire body, voice, gait and all six blows, grounded strictly in the game's
original quadruped sprite and field note because the tale gives only the chant's epithet.

## 25. The Mi-Go (`mi_go`, "The Whisperer in Darkness", greater tier, `hover_ranged`)

Where the data stands: `src/data/entities/greater.ts` (sprite `crustacean`, palette `fungus`, scale 2.6, zero eyes, two wings, six
limbs: capsule **1.82 m tall, 0.728 m radius**; `voice: 'buzz'`, `fliesIn: ['yuggoth']`, `resist: ['shot']`; eldritch variant
`glow: 'purple'`; health 420, poise 60, damage 24, speed 4, sanityAura 1, sanityDamage 5, 450 echoes; gore `S('pale')`; shot form `'pod'`
["a puffball of pink spores"]; still on the shared library blows `projectile`, `grab` and `beam`—3.7 of power, in `SHARED_STILL`). Its
painted frames: "a pink-mauve winged crustacean-fungus creature with an egg-like ridged head, bat-like wings, a segmented body and many
clawed limbs" (eldritch prompt: "with glowing violet eyes"); its field note: "The Fungi from Yuggoth: pinkish, crustaceous, winged, with
a cluster of waving feelers where a head should be. Careful, quiet and unhurried. They take brains out and never quite finish."

### What the tale gives it

- **Its body and size**: "pinkish things about five feet long; with crustaceous bodies bearing vast pairs of dorsal fins or membraneous
  wings and several sets of articulated limbs, and with a sort of convoluted ellipsoid, covered with multitudes of very short antennae,
  where a head would ordinarily be"; "a sort of huge, light-red crab with many pairs of legs and with two great bat-like wings in the
  middle of the back"; "It was a great crab with a lot of pyramided fleshy rings or knots of thick, ropy stuff covered with feelers
  where a man's head would be"; "more vegetable than animal ... a somewhat fungoid structure".
- **Its limbs and claws**: "From a central pad, pairs of saw-toothed nippers projected in opposite directions"; "sometimes walked on all
  their legs, and sometimes on the hindmost pair only, using the others to convey large objects of indeterminate nature"; "the sound of
  their footfalls having something about it like a loose, hard-surfaced clattering—as of the contact of ill-coordinated surfaces of horn
  or hard rubber".
- **Its wings (Earth vs ether)**: "clumsy, powerful wings which have a way of resisting the ether but which are too poor at steering to
  be of much use in helping them about on earth"; "their wings are not much use for short flights on earth"; "launching itself from the
  top of a bald, lonely hill at night and vanishing in the sky after its great flapping wings had been silhouetted an instant against the
  full moon"; "learning to steer better with their space wings".
- **No eyes (the tale gives none), colour-changing head and buzzing voice**: "They have other, subtler senses, and put no windows in their great houses and
  temples. Light even hurts and hampers and confuses them"; "They talked with their heads, which changed colour in different ways to
  mean different things"; "buzzing voices in imitation of human speech"; "voices like a bee's that tried to be like the voices of men";
  "the drone of some loathsome, gigantic insect ponderously shaped into the articulate speech of an alien species"; "a frightful buzzing
  which I'll never forget".
- **Its blood and purpose**: "pools of a green sticky stuff that had the worst odour I have ever smelled"; "That green sticky stuff is
  its blood or juice"; "it all evaporated in a few hours. Nothing left"; "they want to take me off alive, or what theoretically and
  mentally amounts to alive"; "prodigious surgical, biological, chemical, and mechanical skill".
- **Not the tale's**: eyes of any kind (even on the eldritch variant); pale blood; a hitscan energy beam.

### The body the model will have

A five-foot-long (~1.55 m) pinkish-mauve segmented crustacean-fungoid body (docs/creature_models/mi_go.md): an **eyeless** convoluted
pyramided ellipsoid head covered in short waving feelers whose fleshy rings change colour (the eldritch page lights those rings and
feelers in violet, never eyes); **two great ribbed bat-like dorsal wings with six bones per wing** (12 wing bones total—`wingArmL/R`,
`wingForeL/R`, `wingF1L/R`..`wingF4L/R`—honouring the author's rule that **wings get at least five bones each**); and four pairs of
articulated crab-like limbs, the front pair ending in central pads with opposing saw-toothed nippers (46 bones total, standard enemy
budget 5,000 / 2,500 / 1,150 triangles, 256 px page + eldritch page). On Earth (`fliesIn: ['yuggoth']`), `Brain.hover = 0` so it walks
and clumsily hops with its hurt capsules grounded; on Yuggoth, `hoverOf` raises its baked parts with the flying body so hitboxes stay
exact.

| Blow (built on) | Job | Numbers (proposed) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `migo_nipper` (`sweep`) | Quick close blow. | Power ~0.65, short windup, narrow arc. | Front saw-toothed `nipperR`. | None. | None. | "pairs of saw-toothed nippers projected in opposite directions". | **New own blow ¶.** |
| `migo_seize` (`grab`) | Heavy close blow, unblockable (replaces shared `grab`). | Power ~1.25, rears on hindmost legs. | Both front pairs of nippers (`nipperL`/`nipperR`). | None. | None. | "they want to take me off alive"; "sometimes on the hindmost pair only, using the others to convey large objects". | **New own blow ¶.** |
| `migo_clatter` → `_2` (`combo` → `combo_3`) | Chain of two at close quarters. | Powers ~0.55, ~0.85. | Upper articulated legs, then both fore-nippers clapping shut. | None. | None. | "a loose, hard-surfaced clattering—as of the contact of ill-coordinated surfaces of horn or hard rubber". | **New own blow ¶.** |
| `migo_spore` (`projectile`, `'pod'`) | From afar, on the body (replaces shared `projectile`). | Power ~0.7, straight pink spore puffball. | Dorsal fungoid pores (`sporeSac`). | `sporeSac`. | Spore pod (`shotForms.ts`). | Invented, fitting: "somewhat fungoid structure". | **New own blow ¶ (invented).** |
| `migo_buzz` (`roar`, replaces shared `beam`) | From afar, on the mind (`DONE_BY: { beam: 'roar' }`). | Sanity ~0.35, windup ≥40, head rings flash shifting hues. | `head` / `vocal` and half-spread wings. | `vocal`. | Insect-like buzzing drone. | "They talked with their heads, which changed colour"; "a frightful buzzing"; no energy beam in the tale. | **Replaces `beam` ¶**: question 7. |

Read whole. Five opening blows (about 4.0 physical power vs 3.7 shared), removing the un-taled hitscan `beam` in favour of the tale's
frightful buzzing voice and colour-changing head, keeping its fungoid spore pod and upright live-seize grab, and leaving `SHARED_STILL`.

**Invented, fitting (the author's rule of 2026-12-07).** The pink fungoid spore pod (`migo_spore`, keeping `shotForms.ts` `'pod'`), the
staging of the close nipper and clatter blows, the eldritch violet light placed on the head ellipsoid's rings rather than eyes, and its
Earth/Yuggoth gaits and fall.

**Words of the game that part from the tale** (reported, not changed): `src/data/gore.ts` gives `mi_go` `S('pale')` where the tale
explicitly describes "pools of a green sticky stuff" ("That green sticky stuff is its blood or juice"); and `docs/SPRITE_PROMPTS.md`
asks for "glowing violet eyes" on the eldritch variant where `greater.ts` has `eyes: 0` and the tale gives them no eyes at all.

## 26. The Gorgon of Medusa's Coil (`medusa_gorgon`, "Medusa's Coil", named tier, `mind_thief`, standing 22, first band)

Where the data stands: `src/data/entities/named.ts` (sprite `humanoid`, palette `charcoal`, scale 2.1, two eyes, ten tentacles: capsule
**1.89 m tall, 0.378 m radius**; health 1600, poise 160, damage 50, speed 4, sanityAura 3, sanityDamage 10, 2400 echoes, insightOnSight
2; gore `S('dark')`; `beamStyles.ts`: `'braid'`, "her snakes, twined"; first phase `gorgon_coil` 1, `gorgon_glance` 1, `gorgon_strike`
2, `gorgon_dance` 1; below 50% `gorgon_glance` 1, `gorgon_coil` 2, `gorgon_tresses` 1, `gorgon_portrait` 1, `gorgon_dance` 1; no
summons). Fought at her burned plantation house (`world/places/gorgon.ts`, `sites.ts`). Her card: "Whose hair is alive"; her painted
frames: "a figure in dark clothes and boots with snake-like tentacle hair and white glowing eyes"; her field note: "A Gorgon of Medusa's
Coil: a woman whose hair is a living thing and whose husband painted her. She looks at him as though from a long way back." Nothing of
the tale's racial caricature or ending twist is carried into any body or word here.

### What the tale gives her

- **Her living form and eyes**: "not much over twenty; of medium size, fairly slim, and as graceful as a tigress in posture and
  motions. Her complexion was a deep olive—like old ivory—and her eyes were large and very dark. She had small, classically regular
  features—though not quite clean-cut enough to suit my taste—and the most singular head of jet black hair that I ever saw"; "her eyes
  struck me sometimes as the eyes of some unholy forest creature or animal-goddess too immeasurably ancient to be fully human"; called
  herself "'Tanit-Isis'" / "Marceline Bedard".
- **Her living hair**: "Hanging down her back, it came well below her knees and shone in the light as if it had possessed some separate,
  unholy vitality of its own"; "tended to arrange itself in distinct ropes or strands"; "oily inkiness—made one shiver as a great black
  python might have done"; "her coiled hair visibly tightened about her head"; "Tough—like iron wires"; "that blasphemous braid of
  coarse black hair began to twist and squirm of itself"; "Surpassing all in horror was the streaming black hair ... this ropy, sinuous,
  half-oily, half-crinkly flood of serpent darkness. Vile, independent life proclaimed itself at every unnatural twist and convolution,
  and the suggestion of numberless reptilian heads at the out-turned ends was far too marked to be illusory or accidental."
- **How she and the hair strike**: "For a minute I couldn't move, and she came within an ace of completely hypnotising me"; "She sprang
  for me with claws out like a leopard's"; "the Roodmas dance around the stone pillars at Auteuil"; "the braid had turned on me and
  began to strike venomously with one of its ends which had knotted itself up like a sort of grotesque head"; "striking at poor dazed
  Marsh like a maddened rattler as it had struck at me, finally coiling around him as a python would"; "So I saw those monstrous coils
  tighten—saw poor Frank crushed to death before my eyes"; "the monstrous thing was crawling along the floor by itself like a great
  black snake"; "That damnable hair had a life of its own, that couldn't be ended by killing the creature itself".
- **Not the tale's**: white glowing eyes; literal scaly green snakes in place of coarse black ropy hair; a portrait shooting a sweeping
  beam of light; turning people to stone (she hypnotizes, never petrifies).

### The body the model will have

A slim, olive-ivory young woman of eerie tigress-like grace standing about 1.76 m (1.82 m to her coiled crown of hair) inside the
1.89 m capsule (docs/creature_models/medusa_gorgon.md): **large, very dark eyes** with only a faint wet glint (no white glow), dark
nailed slim hands, dressed in a slim, austere high-collared long dark charcoal-black 1916 gown and dark laced boots (invented, fitting
the period and the frames, never sexualised), and **ten heavy, oily jet-black ropy hair-strands hanging below her knees** built and
rigged by hand from the scalp (two thick 6-bone main braids and eight 4-bone ropes, roughly 80 bones total), their knotted out-turned
tips only *suggesting* serpent heads—never scaly reptiles. Horror budget (named tier): 14,000 / 6,800 / 3,000 triangles, 1024 px page.

| Blow (built on) | Job | Numbers (`bossMovesFirst.ts`) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `gorgon_coil` (`grab`: "Her hair coils out far to take hold") | Close punish no guard holds; 1, then 2. | Wind-up 30, active 6, reach 2, radius 0.5, arc 30 to -30, power 1.4. | `braidL`, `braidR` (`knotL`, `knotR`). | None. | None. | "finally coiling around him as a python would"; "saw those monstrous coils tighten". | **Keep.** |
| `gorgon_glance` (`gaze`: "A glance, quick, and the mind stiffens") | Mind pressure at range; 1 in both. | Wind-up 22, active 16, range 0 to 20, sanity 0.5. | `eyeL`, `eyeR` (coils tightening on brow). | `eyeL`/`eyeR`. | Hypnotic stare. | "For a minute I couldn't move, and she came within an ace of completely hypnotising me." | **Keep.** |
| `gorgon_strike`, `_2` (`lunge` → `lunge`: "The serpents strike twice, the second further") | Gap-closing double strike; 2, first phase. | Wind-up 22/14, active 10/8, lunge 4.8/2.4, power 1.3/1.3. | `braidL`/`braidR` knotted ends, then clawed hands (`clawL`/`clawR`). | None. | None. | "strike venomously with one of its ends which had knotted itself up"; "like a maddened rattler"; "sprang for me with claws out like a leopard's". | **Keep.** |
| `gorgon_dance`, `_2` (`combo` → `combo_3`: "She dances round once and lunges out of it") | Close 360° turn into lunge; 1 in both. | Wind-up 24/22, active 6/5, arc 180 to -180, power 1.0/1.5, lunge 0.8/2. | All ten hair-ropes whipping round, then feline leap. | None. | None. | "the Roodmas dance around the stone pillars at Auteuil"; "graceful as a tigress". | **Keep.** |
| `gorgon_tresses` (`tentacle_burst`: "The tresses sweep all about her, and far") | Wide close sweep; 1, second phase. | Wind-up 30, active 12, arc 150 to -150, reach 2.6, radius 0.7, power 1.2. | `tress0`..`tress7` and both main braids. | None. | None. | "flood of serpent darkness"; "Tough—like iron wires". | **Keep.** |
| `gorgon_portrait` (`sweep_beam`: "The portrait's gaze sweeps a short arc") | Ranged sweeping arc, once, rest 300; 1, second phase. | Wind-up 40, active 44, arc 50 to -50, length 12, width 0.8, power 1.2 (`beamStyles.ts`: `'braid'`). | **Re-stage:** her great uncoiled main braid (`braidR`) lashing out far across the arc. | `braidR`. | The twined black braid (`'braid'`). | Marsh's portrait never fires a beam or gaze; `beamStyles.ts` already draws it as `'braid'` ("her snakes, twined"). | **Re-stage ¶**, numbers kept, line rewritten: question 9. |

Read whole. Her hair owns four blows (the python coil, the double rattler strike, the full-circle tresses and—re-staged—the long
sweeping braid), her eyes the hypnotic glance, and her feline body the Roodmas dance and clawing lunge. One blow is re-staged.

**Arrival, phase and fall.** `arrive` (`cutscenesMore.ts:100`): hiss, gold flash and sight sound—she stands composed, hair coiling
tight about her head as she turns to deliver *"Look at me, darling. Everyone does, in the end."* `phase` (50%): her coiled crown
loosens and the full knee-length mass of ten iron-wire ropes unfurls around her. `death` (`bossDeathsWaking.ts:149`: *"A blade may take
her as the machete did; the braid goes on alone, crawling off into the dark"*): she collapses while `braidR` detaches on its free root
and crawls away across the floor like a great black snake as she whispers *"My hair... is still."*

**Invented, fitting (the author's rule of 2026-12-07).** Her dark 1916 dress and boots, the exact ten-strand hair layout, and the
staging of her dance, tresses, re-staged braid sweep and crawling-off death.

**Words of the game that part from the tale** (reported, not changed): `src/data/bestiaryNotes.ts:79` writes "whose husband painted
her"—in the tale her husband Denis de Russy did **not** paint her; his artist friend Frank Marsh painted the portrait. Also reported:
the stone people on the porch (`world/places/gorgon.ts`) are the game's own classical Medusa addition (in the tale she hypnotizes, never
petrifies), and `docs/SPRITE_PROMPTS.md` gives her "white glowing eyes" against the tale's "large and very dark".

## 27. Wilbur Whateley (`wilbur_whateley`, "The Dunwich Horror", named tier, `caster`, standing 31, middle band)

Where the data stands: `src/data/entities/named.ts` (sprite `giant`, palette `rust`, scale 3.2, two eyes, eight tentacles, two limbs:
capsule **3.04 m tall, 0.64 m radius**; health 2400, poise 150, damage 61, speed 3.4, sanityAura 2, sanityDamage 6, 1800 echoes,
insightOnSight 1; gore `S('yellow')`; `shotForms.ts`: `'page'`; first phase `wilbur_words` 2, `wilbur_hands` 1, `summon` 1 calling
`thousand_young`, `wilbur_sabbat` 1; below 40% `wilbur_hands` 2, `wilbur_feelers` 2, `wilbur_bleat` 1, `wilbur_draw` 1). Fought in the
boarded upstairs of the Whateley Farmhouse (`src/data/lairs.ts`). His card: "Born in Dunwich, and not quite a man"; his painted frames:
"a tall figure in a long red-brown coat with a goat-like head, thin legs and writhing tentacles on his torso"; his field note: "Wilbur
Whateley came to his growth in a year and a half, stood seven feet tall at ten, and read the Necronomicon aloud in the barn in his
grandfather's voice. He is not entirely his mother's son."

### What the tale gives him

- **His living dress and height**: "Wilbur was never subsequently seen alive and conscious without complete and tightly buttoned attire,
  the disarrangement or threatened disarrangement of which always seemed to fill him with anger and alarm"; "Almost eight feet tall" and
  at his death "almost nine feet tall"; "The bent, goatish giant"; "stooping at each doorway"; "Whateley's gorilla-like lope"; "shabby,
  dirty, bearded, and uncouth of dialect".
- **His face and hands (NOT a goat's head)**: "very man-like hands and head, and the goatish, chinless face had the stamp of the
  Whateleys upon it"; "his firm and precociously shaped nose united with the expression of his large, dark, almost Latin eyes"; "thick
  lips, large-pored, yellowish skin, coarse crinkly hair, and oddly elongated ears".
- **His voice (NOT a goat's bleat)**: "speaking in that strange, resonant fashion which hinted at sound-producing organs unlike the run
  of mankind's"; "he muttered in his heavy bass voice"; at death `"N'gai, n'gha'ghaa, bugg-shoggog, y'hah; Yog-Sothoth, Yog-Sothoth. . . ."`
- **What lies beneath the buttoned clothes**: chest with "the leathery, reticulated hide of a crocodile or alligator"; back "piebald
  with yellow and black, and dimly suggested the squamous covering of certain snakes"; below the waist "thickly covered with coarse
  black fur, and from the abdomen a score of long greenish-grey tentacles with red sucking mouths protruded limply"; "On each of the
  hips, deep set in a kind of pinkish, ciliated orbit, was what seemed to be a rudimentary eye"; "in lieu of a tail there depended a kind
  of trunk or feeler with purple annular markings, and with many evidences of being an undeveloped mouth or throat"; legs like "the hind
  legs of prehistoric earth's giant saurians; and terminated in ridgy-veined pads that were neither hooves nor claws".
- **His blood, book, revolver, diary and end**: "foetid greenish-yellow ichor"; Dr. Dee's defective *Necronomicon*; "obliged to carry a
  pistol" / "a dented but undischarged cartridge"; "the Dho-Hna formula"; "the Aklo for the Sabaoth"; "They from the air told me at
  Sabbat"; "When the medical examiner came, there was only a sticky whitish mass on the painted boards ... Apparently Whateley had had no
  skull or bony skeleton".
- **Not the tale's**: a literal goat's head; a goat's bleating cry; walking about in phase 1 with tentacles openly writhing outside
  buttoned clothes; summoning the Thousand Young (he tended his twin upstairs).

### The body the model will have

An almost nine-foot-tall (~2.75 m stooped inside the 3.04 m capsule) gaunt, bent New England giant (docs/creature_models/wilbur_whateley.md):
a chinless, yellowish, bearded **human-like** face with large dark eyes, thick lips, coarse crinkly hair and long ears (never a goat's
head), long bony man-like hands, carrying Dr. Dee's defective *Necronomicon* in his left hand. In **phase 1**, his shabby dirty
rust-brown overcoat is **buttoned tight** over his bulk (honouring "complete and tightly buttoned attire"); at the **phase 2** break
(40% health), the coat splits open down the front, freeing ten greenish-grey red-mouthed abdominal tentacles (out of `stowed` morphs)
and revealing the crocodilian chest, piebald torn-back glimpses, coarse black fur, pinkish-orbited hip-eyes and purple-ringed tail-trunk
behind (~86 bones total). Horror budget (named tier): 14,000 / 6,800 / 3,000 triangles, 1024 px page.

| Blow (built on) | Job | Numbers (`bossMovesMiddle.ts`) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `wilbur_words` (`projectile`: "Two words of the book, spread apart") | Ranged spread; 2, first phase. | Wind-up 42, 2 bolts, spread 20°, speed 11, power 0.9 (`'page'`). | Left hand holding `book`, right hand making the Voorish sign. | `book`. | Torn Necronomicon pages (`'page'`). | Invented, fitting: "the Dho-Hna formula"; "make the Voorish sign". | **Keep** (invented, fitting). |
| `wilbur_hands` (`grab`: "His long hands reach from under the coat") | Close unblockable punish; 1, then 2. | Wind-up 28, active 6, reach 1.3, radius 0.5, arc 45 to -75, power 1.4. | `handL`, `handR` (`palmL`, `palmR`). | None. | None. | "very man-like hands"; "gorilla-like lope". | **Keep.** |
| `summon` (`thousand_young`) | Calls woodland brood; 1, first phase. | Wind-up 40. | Raised `book` and `mouth`. | `book`. | Hill-chant. | Not in the tale (he kept his twin upstairs); kept for the encounter. | **Keep** (reported). |
| `wilbur_sabbat` (`thunderfall`: "Thunder falls on Sentinel Hill, slow and heavy") | Ranged area, once, rest 300; 1, first phase. | Wind-up 40, 4 marks in 6 m, delay 34, stagger 12, radius 1.25, power 0.9. | `book` raised skyward, chanting. | `book`. | Sabbat answer on the hill. | "the Aklo for the Sabaoth"; "They from the air told me at Sabbat". | **Keep.** |
| `wilbur_feelers`, `_2` (`tentacle_burst` chain: "The feelers under his clothes lash out, and back") | Close double sweep; 2, second phase. | Wind-up 22/12, active 12/12, arc 90 to -90 then -90 to 90, reach 2, power 0.8/0.8. | `feeler0`..`feeler9` through the split coat. | None. | None. | "from the abdomen a score of long greenish-grey tentacles with red sucking mouths". | **Keep.** |
| `wilbur_bleat` (`roar`: "A goat's cry out of a man's throat takes the mind") | Mind roar; 1, second phase. | Wind-up 20, active 14, range 0 to 12, sanity 1. | **Re-stage:** `jaw` wide and `tail` (undeveloped throat-trunk) swelling behind. | `mouth`. | Inhuman resonant bass roar. | He never bleats like a goat: "heavy bass voice", "sound-producing organs unlike the run of mankind's", `"N'gai, n'gha'ghaa, bugg-shoggog, y'hah"`. | **Re-stage ¶**, numbers kept, line rewritten: question 11. |
| `wilbur_draw`, `_burst` (`vortex` → `vortex_burst`: "He draws you in toward the feelers") | Pull into burst, once, rest 420; 1, second phase. | Wind-up 24/8, active 50/6, pull 3.2 over 11 m, burst radius 3.8, power 1.5. | Split coat flung wide; `feeler0`..`feeler9` and `tail` drawing in, then lashing out. | `feeler0`..`feeler9`. | Sucking-mouth tentacles' pull. | Invented, fitting: "long greenish-grey tentacles with red sucking mouths". | **Keep** (invented, fitting). |

Read whole. Phase 1 is the tightly buttoned scholar-giant with his book, Sabbat chant and long grabbing hands; phase 2 bursts the coat
open to unleash the abdominal feelers, sucking-mouth pull and alien resonant roar. One blow is re-staged.

**Arrival, phase and fall.** `arrive` (`cutscenesBoss.ts:223`): whippoorwills and turning page—Wilbur stoops under the rafters turning a
page of Dr. Dee's book, coat buttoned tight, speaking *"I came for the book... and I'll HAVE it."* `phase` (40%): the buttoned front
splits apart as the ten greenish-grey red-mouthed tentacles burst free and the purple-ringed tail-trunk uncoils behind. `death`
(`cutscenesFall.ts:202`, `bossDeathsWaking.ts:27`): collapses half-bent onto his side in greenish-yellow ichor (`S('yellow')`), sagging
as if boneless toward the sticky whitish mass while gasping *"Yog-Sothoth... Father... I was not DONE."*

**Invented, fitting (the author's rule of 2026-12-07).** The worn rust-brown colour of his buttoned coat, its phase-2 bursting open,
`wilbur_words` and `wilbur_draw`, and the staging of every blow and gait.

**Words of the game that part from the tale** (reported, not changed): `docs/SPRITE_PROMPTS.md` calls for "a goat-like head" against
the tale's "very man-like hands and head, and the goatish, chinless face"; `src/data/bestiaryNotes.ts:56` says he "came to his growth
in a year and a half, stood seven feet tall at ten, and read the Necronomicon aloud in the barn in his grandfather's voice" (in the tale
he was 6'9" at twelve, over 7 ft at fourteen and almost 9 ft at fifteen-and-a-half, and spoke in his own "heavy bass voice").

**Reworked (2026-12-19, the author's reading of his references: "parts missing")**: in his second phase the burst coat now bares
what the library scene shows: black-furred saurian legs on ridgy padded feet, swelling out of the trousers as the feelers spill;
a score of greenish-grey red-mouthed tentacles (ten that strike, ten lesser led by them), each a Tripo tentacle; the trunk the same
skin ringed purple; an eye on each hip in a pink lashed orbit (docs/creature_models/wilbur_whateley.md, Rework). His first phase,
his capsule, his blows and his numbers are unchanged.

## 28. The Dunwich Horror (`dunwich_horror`, "The Dunwich Horror", named tier, `boss`, colossus, standing 32, middle band)

Where the data stands: `src/data/entities/named.ts` (assembly `lathe`, palette `rubber`, scale 9, ten tentacles, twelve eyes: capsule
**9.0 m tall, 2.7 m radius**—a colossus; `unseen: true`, `resist: ['shot']`; health 2950, poise 500, damage 54, speed 3, sanityAura 4,
sanityDamage 10, 6000 echoes, insightOnSight 2; gore `P('yellow')`; first phase `dunwich_ropes` 2, `dunwich_tread` 2, `dunwich_crash`
1, `dunwich_furrow` 1; below 55% `dunwich_tread` 2, `dunwich_crash` 2, `dunwich_cry` 1, `dunwich_rush` 1, `dunwich_furrow` 1,
`dunwich_thunder` 1, `dunwich_tendrils` 1; below 12% `dunwich_tread` 1, `dunwich_ropes` 1, `dunwich_cry` 2, `dunwich_furrow` 1, hook
`camera_warp`; no summons). Fought on the open summit of Sentinel Hill (`src/data/dungeonsWaking.ts:85`), unseen until Armitage's
sprayer dusts it with Powder of Ibn Ghazi (`src/systems/signatures/dunwichHorror.ts`). Its card: "It is heard before it is ever seen";
its painted frames: "a vast, ridged purple-black bulk of ropy trunks with rows of round mouths, a crest of pale spikes on top and
stubby legs along the bottom edge"; its epitaph: "It had its father's face. The hills keep that face now."

### What the tale gives it

- **Its revealed body**: "Bigger'n a barn... all made o' squirmin' ropes... hull thing sort o' shaped like a hen's egg bigger'n
  anything, with dozens o' legs like hogsheads that haff shut up when they step... nothin' solid abaout it - all like jelly, an' made o'
  sep'rit wrigglin' ropes pushed clost together... great bulgin' eyes all over it... ten or twenty maouths or trunks a-stickin' aout all
  along the sides, big as stovepipes, an' all a-tossin' an' openin' an' shuttin'... all grey, with kinder blue or purple rings... an' Gawd
  in heaven—that haff face on top! . . ."
- **The half-face on top**: "that haff face on top of it... that face with the red eyes an' crinkly albino hair, an' no chin, like the
  Whateleys... It was a octopus, centipede, spider kind o' thing, but they was a haff-shaped man's face on top of it, an' it looked like
  Wizard Whateley's, only it was yards an' yards acrost...."
- **Its tracks, sounds, stench and unseen blows**: "great raound prints as big as barrel-heads ... covered with lines spreadin' aout from
  one place, like as if big palm-leaf fans"; "a kind o' tar-like stuff that smells awful"; "a great swath wider'n a barn is matted
  daown, an' all the stun walls tumbled every whichway"; "a thirty-foot swath of crushed shrubbery saplings"; "a sort of muffled
  swishing or lapping sound"; "a kind o' mushy saound, like a elephant puffin' an' treadin'"; "suthin' heavy agin' the front, that kep'
  a-launchin' itself agin' an' agin"; "It had caved in like an egg-shell"; "It's a-goin' up—slow-like—creepin'—up ter the top this
  minute".
- **Its voice and its end (lightning is NOT its weapon)**: "deep, cracked, raucous vocal sounds ... loud as the rumblings and the
  thunder above which they echoed"; `"'Eh-y-ya-ya-yahaah - e'yayayaaaa... ngh'aaaaa... ngh'aaa... h'yuh... h'yuh... HELP! HELP! ...ff -
  ff - ff - FATHER! FATHER! YOG-SOTHOTH!...'"`; "A single lightning-bolt shot from the purple zenith to the altar-stone, and a great
  tidal wave of viewless force and indescribable stench swept down from the hill to all the countryside"; "Only the least fraction was
  really matter in any sense we know"; "It was his twin brother, but it looked more like the father than he did."
- **Not the tale's**: a purple-black body with a crest of pale spikes; yellow blood (that was Wilbur's); calling down lightning as its
  own attack (the single lightning-bolt fell as Armitage's incantation unmade it: "It has been split up into what it was originally made of").

### The body the model will have

A 9 m `colossus` + `soft` body from Tripo on a skeleton of our own (docs/creature_models/dunwich_horror.md; 14,000 / 6,800 / 3,000
triangles, 98 bones of the 128-bone cap, one 1024 px page): a translucent grey gelatinous hen's-egg ovoid of packed
wriggling ropes banded with pale blue and purple rings (driven by morphs and world shader `writhe`), studded with sixteen+ wet bulging
eyes, walking on a ring of **fourteen** thick hogshead legs with palm-fan soles that half-shut when they lift, lined on both flanks
with **twelve** tossing stovepipe-thick sucking trunks/mouths, and crowned on its upper slope by the horrifying **half-formed chinless
Whateley face ~3 m across** with burning red eyes and crinkly albino hair, dissolving on its far side back into wriggling grey ropes.
Its `stoop` loop lowers the upper trunks and giant half-face into blade reach while open.

| Blow (built on) | Job | Numbers (`bossMovesMiddle.ts`) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `dunwich_ropes` (`tentacle_burst`: "Ropy tentacles sweep from one side, far round") | Wide flank sweep; 2 in phase 1, 1 in phase 3. | Wind-up 28, active 12, arc 120 to -90, reach 2.4 (scaled), radius 0.7, power 1.2. | Six flank stovepipe trunks (`trunk0`..`5` or `6`..`11`). | None. | None. | "ten or twenty maouths or trunks a-stickin' aout all along the sides, big as stove-pipes". | **Keep.** |
| `dunwich_tread`, `_2` (`slam` → `slam`: "It treads twice where you stand, prints as big as barrels") | Close heavy double tread; 2, 2, 1. | Wind-up 34/24, active 5/5, reach 1.4/1.8, radius 1/0.8, power 0.6/1.2. | Foremost hogshead legs (`leg0`..`leg3`, half-shutting on lift). | None. | None. | "great raound prints as big as barrel-heads"; "dozens o' legs like hogsheads that haff shut up when they step". | **Keep.** |
| `dunwich_crash` (`charge`: "It crashes through the trees at you") | Heavy colossus charge; 1, then 2. | Wind-up 36, active 18, lunge 7, radius 1, power 1.5. | The whole 9 m ovoid launching itself forward. | None. | None. | "suthin' heavy agin the front, that kep' a-launchin' itself agin an' agin"; "caved in like an egg-shell". | **Keep.** |
| `dunwich_furrow` (`quake`: "The ground ploughs up in a ring from it") | Ground ring; 1 in all three phases. | Wind-up 32, wave speed 7, width 1, reach 13, power 1.1. | All fourteen hogshead legs slamming down together. | `sole0`..`sole13`. | Ploughed earth and tumbled stone. | "a thirty-foot swath of crushed shrubbery"; "all the stun walls tumbled every whichway". | **Keep.** |
| `dunwich_cry` (`roar`: '"Father! Father! Yog-Sothoth!": the cry takes the mind') | Mind roar; 1 in phase 2, 2 in phase 3. | Wind-up 26, active 14, range 0 to 14, sanity 1. | Giant top half-face (`jawTop`) and gaping stovepipe mouths. | `mouthTop`. | Thunder-loud cracked voice. | "deep, cracked, raucous vocal sounds"; `"HELP! HELP! ... FATHER! FATHER! YOG-SOTHOTH!"` | **Keep.** |
| `dunwich_rush` (`wind_push`: "A rush of air from something unseen shoves you back") | Guardable air shove; 1, second phase. | Wind-up 30, active 8, arc 40 to -40, push 4, power 0.4. | The heaving ovoid driving viewless air off its flanks. | `ovoid`. | Tidal wave of viewless force. | "a great tidal wave of viewless force and indescribable stench". | **Keep.** |
| `dunwich_thunder` (`thunderfall`: "The thunder that broke over Sentinel Hill") | Ranged area, once, rest 300; 1, second phase. | Wind-up 40, 6 marks in 10 m, delay 34, stagger 6, radius 1.25, power 0.9. | | | | Lightning is **not** its weapon—the single bolt from the purple zenith fell as Armitage's incantation unmade it ("A single lightning-bolt shot from the purple zenith to the altar-stone... 'It has been split up'"). What rolls off the hill from it is its sickening stench ("indescribable stench"; "a kind o' tar-like stuff that smells awful"). | **Replace ¶** by `dunwich_foetor` (`toxic_cloud`, at the thunder's weight, second phase): question 13. |
| `dunwich_tendrils` (`tentacle_rise`: "Two tendrils follow your feet, and stop sooner than most") | Seeking ground reach; 1, second phase. | Wind-up 40, 2 seeking marks, speed 4.6, lock 20, delay 68, radius 1.45, power 0.7. | Two lower stovepipe trunks snaking low through flattened grass. | `maw0`/`maw6`. | Reaching stovepipe mouths. | "ten or twenty maouths or trunks a-stickin' aout all along the sides" (low grass-reach invented, fitting). | **Keep.** |

Read whole. Every aspect of Curtis Whateley's account and the village's terror is in its blows—the barrel-head treads, the house-crushing
charge, the ploughed swath, the sweeping stovepipe trunks, the viewless rush, the terrifying cry from the hilltop, and now its
indescribable stench in place of the lightning that fell as it was unmade. One blow is replaced.

**Unseen state, arrival, phase and fall.** `cinemaDirector.ts:76` skips arrivals for `unseen` bosses: the summit begins empty to the
eye until the investigator sprays the Powder of Ibn Ghazi (`signatures/dunwichHorror.ts`), which reveals the whole 9 m grey gelatinous
ovoid dusted pale white for the reveal window while keeping its baked hurt capsules in exact alignment whether seen or unseen. Phase 3
(<12%) adds `camera_warp` and opens Armitage's incantation (`E`); on death (`FALL['giant']`, `bossDeathsWaking.ts:33`), `unseen` drops
so the whole colossus is seen as the single zenith lightning bolt blasts and splits it into nothing over the burned altar-stone.

**Invented, fitting (the author's rule of 2026-12-07).** The exact counts (14 hogshead legs, 12 stovepipe trunks, 16+ bulging eyes) to
fit the 128-bone colossus cap, the asymmetrical boundary where the giant half-face melts back into packed grey ropes, the grass-level
snaking of `dunwich_tendrils`, and its creeping gait, `writhe` motion, `stoop` and death collapse.

**Words of the game that part from the tale** (reported, not changed): `src/data/gore.ts` gives `dunwich_horror` `P('yellow')` where
yellow ichor was Wilbur's and the Horror leaves "a kind o' tar-like stuff that smells awful" (and "Only the least fraction was really
matter"); `src/data/epitaphs.ts:10` reads "It had its father's face. The hills keep that face now." where Curtis Whateley says the
half-face on top "looked like Wizard Whateley's" (its grandfather/mother's kin) while Armitage says of the whole thing, beside Wilbur, "it looked more like the
father than he did"; `docs/SPRITE_PROMPTS.md` draws a purple-black spiky crest with no half-face; and `docs/DECISIONS.md` notes its
footsteps are currently muted while unseen, hiding the tale's "mushy saound, like a elephant puffin' an' treadin'".

## For the author to decide (Phase 11)

**The Martense Degenerate** (docs/creature_models/martense_degenerate.md)

1. **Its body**: filthy whitish matted fur, dwarfed deformed ape-like stature, sharp yellow fangs, oversized digging claws, and **one
   blue eye, one brown eye** (*recommended*: the tale's exact words over the sprite's black fur and amber eyes).
2. **Its six own blows**: `martense_fang`, `martense_claw`, `martense_tear` (chain of three), `martense_drop`, `martense_clod`
   (invented lobbed loam clod), and **`martense_stare`** (silent `gaze` of the dissimilar eyes—no howl or roar, honouring "They were so
   hideously silent"; *recommended*). **Open:** `wanderers.ts` `hill_rite`'s `sound: 'howl'` is reported rather than altered here.

**The Thousand Young of Shub-Niggurath** (docs/creature_models/thousand_young.md)

3. **Its body**: the game's original low black rubbery quadruped on four thick trunk-like cloven legs, four ropy dorsal tentacles, and
   a blunt front with a row of six pale eye-spots over a low hidden maw (*recommended*, all invented/fitting under `canonLooks: false`
   and `docs/SPEC.md`—strictly apart from the tabletop RPG's tall bipedal "Dark Young").
4. **Its six own blows**: `young_snap`, `young_lash`, `young_trample` (chain of two), `young_charge`, `young_ichor` (`spit` with brief
   black pool) and `young_bleat` (`roar`; *recommended*, all invented/fitting).

**The Mi-Go** (docs/creature_models/mi_go.md)

5. **Its body and wings**: a five-foot pinkish-mauve segmented crustacean-fungoid body, **eyeless** colour-changing pyramided ellipsoid
   head covered in short feelers, four pairs of articulated legs with front opposing saw-toothed nippers, and **two great bat-like dorsal
   wings with six bones each** (honouring the author's rule of at least five bones per wing; *recommended*). Walks and clumsily hops on
   Earth (`Brain.hover = 0`), flies in Yuggoth (`hoverOf` moves hitboxes with the body).
6. **Its eldritch variant**: violet glow on the **head ellipsoid's colour-changing rings and feelers**, never eyes (*recommended*; the
   sprite prompt's "glowing violet eyes" is dropped, and `gore.ts`'s `S('pale')` against the tale's green sticky juice is reported).
7. **Its five own blows**: `migo_nipper`, `migo_seize`, `migo_clatter` (chain of two), `migo_spore` (`'pod'`, invented/fitting), and
   **`migo_buzz` (`roar`) replacing the shared hitscan `beam`** (*recommended*: the tale gives them no energy beam weapon, while their
   colour-flashing head and frightful buzzing voice are their signature). Or keep `beam` as an invented Yuggothian surgical/mechanical
   device ray.

**The Gorgon of Medusa's Coil** (docs/creature_models/medusa_gorgon.md)

8. **Her body**: a slim, olive-ivory young woman of tigress-like carriage with **large, very dark eyes** (no white glow), dressed in a
   slim austere dark 1916 gown and laced boots (invented, fitting), and **ten heavy oily jet-black knee-length ropy hair-strands** built
   by hand from the scalp whose knotted out-turned tips only *suggest* reptilian heads—never scaly reptiles (*recommended*). Zero racial
   caricature carried over; `bestiaryNotes.ts`'s "whose husband painted her" and the porch's stone people are reported.
9. **`gorgon_portrait`**: re-staged as **her great uncoiled main braid sweeping the short arc** (`beamStyles.ts` already draws it as
   `'braid'`; *recommended*, numbers kept, line rewritten without "portrait's gaze"). Or keep the line as a supernatural emanation of
   Marsh's painting.

**Wilbur Whateley** (docs/creature_models/wilbur_whateley.md)

10. **His body and phase-2 reveal**: an almost nine-foot stooped giant with a **chinless, yellowish, bearded human-like face** (never a
    literal goat's head), long man-like hands and Dr. Dee's *Necronomicon*; his shabby dirty rust-brown overcoat **buttoned tight in
    phase 1**, then **burst open down the front in phase 2** revealing the crocodilian chest, piebald torn-back glimpses, coarse black
    fur, hip-eyes, ten greenish-grey red-mouthed abdominal tentacles and purple-ringed tail-trunk (*recommended*). Or wear the coat open
    from the start of the fight.
11. **`wilbur_bleat`**: re-staged as **an inhuman resonant bass roar** from sound-producing organs unlike mankind's, the purple-ringed
    tail-trunk swelling behind (*recommended*, numbers kept, line rewritten without "goat's cry"). **Open:** whether `wilbur_words` stays
    as torn *Necronomicon* pages (recommended) or is replaced by his tale's revolver (whose cartridge dented in the library).

**The Dunwich Horror** (docs/creature_models/dunwich_horror.md)

12. **Its body**: a 9 m translucent grey gelatinous hen's-egg ovoid of packed wriggling ropes banded with blue and purple rings,
    sixteen+ bulging eyes, fourteen half-shutting hogshead legs, twelve tossing stovepipe flank mouths, and the **giant half-formed
    chinless Whateley face ~3 m across** on top with red eyes and crinkly albino hair—no purple-black spiky crest (*recommended*). Built
    from Tripo on a skeleton of our own as a `colossus` + `soft` body (14,000 / 6,800 / 3,000 triangles, 98 bones). `gore.ts` (`P('yellow')`), `epitaphs.ts`
    ("father's face") and muted unseen footsteps are reported.
13. **`dunwich_thunder`**: **replaced by `dunwich_foetor`** (`toxic_cloud`, at the thunder's weight, second phase; *recommended*: in the
    tale the single lightning-bolt fell as Armitage's incantation unmade the Horror, while its indescribable tarry stench rolled off Sentinel Hill over the
    countryside—the same call as `haunter_storm` → `haunter_foetor` in Phase 10). Or re-stage `dunwich_thunder` as underground hill
    rumblings breaking up around the altar-stone.

**All six**

14. **Tripo**: five bodies generated with Tripo AI (HD v3.5, our own decimation)—`martense_degenerate` (biped rig), `thousand_young`
    (unrigged, our quadruped+tentacles skeleton), `mi_go` (unrigged, our 46-bone crustacean skeleton with **6 bones per wing**),
    `medusa_gorgon` (biped body in dark 1916 dress; all ten living hair-ropes built and rigged by hand) and `wilbur_whateley` (biped
    buttoned giant; phase-2 crocodilian chest, fur, hip-eyes, ten tentacles, tail-trunk and book built by hand); **`dunwich_horror` built
    in code** (`colossus` + `soft`, no Tripo; *recommended*).
15. **The build in two parts** (*recommended*, standard enemies first per §15, then horrors in standing order): **11a**
    `martense_degenerate`, `thousand_young`, `mi_go`; **11b** `medusa_gorgon`, `wilbur_whateley`, `dunwich_horror`.

## Decided (2026-12-08, Phase 11)

Settled by the author's standing rules and recommendations; nothing is built yet. **Marked ¶ are every blow change** (every standard
enemy's shared-blow replacement and every horror's blow re-staging or replacement), the author's to overturn (§14).

1. **The Martense Degenerate** has filthy whitish matted fur, dwarfed deformed ape-like stature, sharp yellow fangs, oversized digging
   claws and dissimilar eyes (one blue, one brown).
2. ¶ **The Martense Degenerate's shared blows** (`bite`, `sweep`, `combo`) are replaced by six own blows (`martense_fang`,
   `martense_claw`, `martense_tear`→`_2`→`_3`, `martense_drop`, `martense_clod`, and the silent `martense_stare`, no howl or roar).
3. **The Thousand Young of Shub-Niggurath** keeps the game's original low black rubbery quadruped on four thick cloven trunk-legs, four
   dorsal tentacles and a blunt front with six pale eye-spots over a hidden low maw (not the RPG's bipedal "Dark Young").
4. ¶ **The Thousand Young's shared blows** (`charge`, `bite`, `tentacle_burst`) are replaced by six invented, fitting own blows
   (`young_snap`, `young_lash`, `young_trample`→`_2`, `young_charge`, `young_ichor`, `young_bleat`).
5. **The Mi-Go** is a five-foot pinkish-mauve crustacean-fungoid body with an eyeless colour-changing feeler-covered ellipsoid head,
   four pairs of articulated legs with front opposing saw-toothed nippers, and **two great bat-like dorsal wings on six bones each**
   (12 wing bones total; meets the ≥5-bones-per-wing rule). Grounded on Earth, flying on Yuggoth, hitboxes tracking `hoverOf`.
6. **The Mi-Go's eldritch glow** lights the head ellipsoid's rings and feelers in violet, never eyes; `gore.ts` (`S('pale')`) reported.
7. ¶ **The Mi-Go's shared blows** (`projectile`, `grab`, `beam`) are replaced by five own blows (`migo_nipper`, `migo_seize`,
   `migo_clatter`→`_2`, `migo_spore`, and **`migo_buzz` replacing the hitscan `beam`** via `DONE_BY: { beam: 'roar' }`).
8. **The Gorgon of Medusa's Coil** is a slim olive-ivory woman in a dark 1916 gown and boots with large very dark eyes (no white glow)
   and ten hand-built oily jet-black knee-length hair-ropes whose knotted ends only suggest serpent heads; zero racial caricature.
   Field-note error ("whose husband painted her") and porch stone people reported.
9. ¶ **`gorgon_portrait` is re-staged** as her great uncoiled main braid sweeping the short arc (`beamStyles.ts` `'braid'`); numbers
   kept, on-screen line rewritten without "portrait's gaze".
10. **Wilbur Whateley** is an almost nine-foot stooped giant with a chinless yellowish bearded human-like face (never a goat's head),
    his shabby rust-brown coat buttoned tight in phase 1 and burst open down the front in phase 2 to expose the crocodilian chest,
    piebald back glimpses, black fur, hip-eyes, ten greenish-grey red-mouthed abdominal tentacles and purple-ringed tail-trunk.
11. ¶ **`wilbur_bleat` is re-staged** as an inhuman resonant bass roar from non-human sound-organs (tail-trunk swelling behind); numbers
    kept, on-screen line rewritten without "goat's cry". `wilbur_words` stays as torn *Necronomicon* pages.
12. **The Dunwich Horror** is a 9 m translucent grey gelatinous hen's-egg colossus of packed wriggling ropes with blue/purple rings,
    sixteen+ bulging eyes, fourteen half-shutting hogshead legs, twelve tossing stovepipe flank mouths, and the giant half-formed
    chinless Whateley face on top with red eyes and crinkly albino hair—from Tripo on a skeleton of our own (`colossus` + `soft`, 14,000 / 6,800 / 3,000
    triangles, 98 bones; corrected 2026-12-10 to the author's horror budget and Tripo rule). `gore.ts` (`P('yellow')`), `epitaphs.ts` ("father's face") and muted unseen footsteps reported.
13. ¶ **`dunwich_thunder` is replaced by `dunwich_foetor`** (`toxic_cloud`, at the thunder's weight, second phase), because the lightning
    fell as the Dunwich Horror was unmade in the tale, while its indescribable stench rolled down Sentinel Hill.
14. **Tripo** for five (`martense_degenerate`, `thousand_young`, `mi_go`, `medusa_gorgon` body, `wilbur_whateley` clothed body, with
    custom skeletons, hair-ropes and phase-2 anatomy built by hand), and `dunwich_horror` too (corrected 2026-12-10).
15. **The build**: **11a** (`martense_degenerate`, `thousand_young`, `mi_go`), then **11b** (`medusa_gorgon`, `wilbur_whateley`,
    `dunwich_horror`).

## Quotations and sources (Phase 11)

Every tale quotation used in §§23–28 and in the six Phase 11 sheets, with the exact web address of the page it was taken from:

### "The Lurking Fear" (*Home Brew*, 1923) — `martense_degenerate`

Source: `https://www.hplovecraft.com/writings/texts/fiction/lf.aspx`

- "The object was nauseous; a filthy whitish gorilla thing with sharp yellow fangs and matted fur."
- "It was the ultimate product of mammalian degeneration; the frightful outcome of isolated spawning, multiplication, and cannibal nutrition above and below the ground; the embodiment of all the snarling chaos and grinning fear that lurk behind life."
- "One eye was blue, the other brown. They were the dissimilar Martense eyes of the old legends"
- "When they had thinned out enough to be glimpsed as separate organisms, I saw that they were dwarfed, deformed hairy devils or apes—monstrous and diabolic caricatures of the monkey tribe."
- "They were so hideously silent; there was hardly a squeal when one of the last stragglers turned with the skill of long practice to make a meal in accustomed fashion on a weaker companion. Others snapped up what it left and ate with slavering relish."
- "a daemon, rat-like scurrying from pits remote and unimaginable, a hellish panting and stifled grunting"
- "a burst of multitudinous and leprous life"
- "The eyes approached, yet of the thing that bore them I could distinguish only a claw. But what a claw!"
- "those eyes still stared with vacuous viciousness"
- "It had rested a heavy arm or fore leg on my chest."
- "But it was so silent."
- "seized lone wayfarers after dark, either carrying them off or leaving them in a frightful state of gnawed dismemberment"
- "the ravages of daemon teeth and talons"
- "corpses were horribly mangled, chewed, and clawed"
- "on what remained of his chewed and gouged head there was no longer a face"
- "a nameless thing had dropped from an overhanging tree into a weak-roofed cabin"
- "Molehills . . . the damned place must be honeycombed"
- "the narrow burrow"

### "The Whisperer in Darkness" (*Weird Tales*, 1931) — `thousand_young`, `mi_go`

Source: `https://www.hplovecraft.com/writings/texts/fiction/wid.aspx`

- "Ever Their praises, and abundance to the Black Goat of the Woods. Iä! Shub-Niggurath! The Goat with a Thousand Young!"
- "Iä! Shub-Niggurath! The Black Goat of the Woods with a Thousand Young!"
- "They were pinkish things about five feet long; with crustaceous bodies bearing vast pairs of dorsal fins or membraneous wings and several sets of articulated limbs, and with a sort of convoluted ellipsoid, covered with multitudes of very short antennae, where a head would ordinarily be."
- "averring that the creatures were a sort of huge, light-red crab with many pairs of legs and with two great bat-like wings in the middle of the back."
- "They sometimes walked on all their legs, and sometimes on the hindmost pair only, using the others to convey large objects of indeterminate nature."
- "Once a specimen was seen flying—launching itself from the top of a bald, lonely hill at night and vanishing in the sky after its great flapping wings had been silhouetted an instant against the full moon."
- "The things come from another planet, being able to live in interstellar space and fly through it on clumsy, powerful wings which have a way of resisting the ether but which are too poor at steering to be of much use in helping them about on earth."
- "they are clumsy in getting about. As I have said, their wings are not much use for short flights on earth."
- "They talked with their heads, which changed colour in different ways to mean different things."
- "buzzing voices in imitation of human speech"
- "voices like a bee's that tried to be like the voices of men"
- "It was like the drone of some loathsome, gigantic insect ponderously shaped into the articulate speech of an alien species"
- "From a central pad, pairs of saw-toothed nippers projected in opposite directions—quite baffling as to function, if indeed the whole object were exclusively an organ of locomotion."
- "If they think I suspect too much they will either kill me or take me off the earth to where they come from."

Source: `https://en.wikisource.org/wiki/The_Whisperer_in_Darkness/Chapter_4`

- "It was a great crab with a lot of pyramided fleshy rings or knots of thick, ropy stuff covered with feelers where a man's head would be."
- "pools of a green sticky stuff that had the worst odour I have ever smelled"
- "That green sticky stuff is its blood or juice."
- "it all evaporated in a few hours. Nothing left."
- "There was a terrible fight up there, and I heard a frightful buzzing which I'll never forget. And then there was a shocking smell."
- "I'm afraid the creatures are learning to steer better with their space wings."
- "they want to take me off alive, or what theoretically and mentally amounts to alive"

Source: `https://en.wikisource.org/wiki/The_Whisperer_in_Darkness/Chapter_5`

- "They are more vegetable than animal, if these terms can be applied to the sort of matter composing them, and have a somewhat fungoid structure; though the presence of a chlorophyll-like substance and a very singular nutritive system differentiate them altogether from true cormophytic fungi."

Source: `https://cthulhu.fandom.com/wiki/The_Whisperer_in_Darkness/Chapter_7`

- "They have other, subtler senses, and put no windows in their great houses and temples. Light even hurts and hampers and confuses them, for it does not exist at all in the black cosmos outside time and space where they came from originally."
- "prodigious surgical, biological, chemical, and mechanical skill"

Source: `https://en.wikisource.org/wiki/The_Whisperer_in_Darkness/Chapter_8`

- "the sound of their footfalls having something about it like a loose, hard-surfaced clattering—as of the contact of ill-coordinated surfaces of horn or hard rubber"

### "Medusa's Coil" (*Weird Tales*, Jan. 1939; H. P. Lovecraft for Zealia Bishop) — `medusa_gorgon`

Source: `https://www.hplovecraft.com/writings/texts/fiction/mc.aspx`

- "She was apparently not much over twenty; of medium size, fairly slim, and as graceful as a tigress in posture and motions. Her complexion was a deep olive—like old ivory—and her eyes were large and very dark. She had small, classically regular features—though not quite clean-cut enough to suit my taste—and the most singular head of jet black hair that I ever saw."
- "Coiled up, it made her look like some Oriental princess in a drawing of Aubrey Beardsley's. Hanging down her back, it came well below her knees and shone in the light as if it had possessed some separate, unholy vitality of its own."
- "Sometimes I thought it moved slightly of itself, and tended to arrange itself in distinct ropes or strands"
- "her hair—that dense, exotic, overnourished growth of oily inkiness—made one shiver as a great black python might have done."
- "her eyes struck me sometimes as the eyes of some unholy forest creature or animal-goddess too immeasurably ancient to be fully human"
- "It seemed as if her coiled hair visibly tightened about her head."
- "a young woman who called herself 'Tanit-Isis'—letting it be known that her real name—her name in this latest incarnation, as she put it—was Marceline Bedard."
- "the Roodmas dance around the stone pillars at Auteuil"
- "No more Atlantean magic or hair-snake rites for Madame de Russy!"
- "All of you had better look out if ever I chant the old rites or try to call up what lies hidden in Yuggoth, Zimbabwe, and R'lyeh."

Source: `https://shopizen.in/chapter-preview?id=MTI5MTUw&ln=ZW4=&bs=NjI1ODQ=&name=Medusa-s-Coil-Zealia-B-Bishop-H-P-Lovecraft&category=Novel`

- "that woman—that leopardess, or gorgon, or lamia, or whatever she was"
- "For a minute I couldn't move, and she came within an ace of completely hypnotising me."
- "She sprang for me with claws out like a leopard's"
- "that blasphemous braid of coarse black hair begin to twist and squirm of itself."
- "That damnable hair had a life of its own, that couldn't be ended by killing the creature itself."
- "Tough—like iron wires"
- "in another second the braid had turned on me and began to strike venomously with one of its ends which had knotted itself up like a sort of grotesque head."
- "the monstrous thing was crawling along the floor by itself like a great black snake."
- "striking at poor dazed Marsh like a maddened rattler as it had struck at me, finally coiling around him as a python would."
- "So I saw those monstrous coils tighten—saw poor Frank crushed to death before my eyes"
- "She was nude except for that hideous web of hair spun around her"
- "the shapes of nightmare that float around in that perpetual daemon twilight! The blasphemies that lurk and leer and hold a witches' sabbat with that woman as a high priestess!"

Source: `https://en.wikipedia.org/wiki/Medusa%27s_Coil`

- "Surpassing all in horror was the streaming black hair—which covered the rotting body, but which was itself not even slightly decayed. All I had heard of it was amply verified. It was nothing human, this ropy, sinuous, half-oily, half-crinkly flood of serpent darkness. Vile, independent life proclaimed itself at every unnatural twist and convolution, and the suggestion of numberless reptilian heads at the out-turned ends was far too marked to be illusory or accidental."
- "She and that hair will come up out of their graves, for God knows what purpose!"

### "The Dunwich Horror" (*Weird Tales*, Apr. 1929) — `wilbur_whateley`, `dunwich_horror`

Source: `https://www.hplovecraft.com/writings/texts/fiction/dh.aspx`

- "Wilbur was never subsequently seen alive and conscious without complete and tightly buttoned attire, the disarrangement or threatened disarrangement of which always seemed to fill him with anger and alarm."
- "though he shared his mother's and grandfather's chinlessness, his firm and precociously shaped nose united with the expression of his large, dark, almost Latin eyes to give him an air of quasi-adulthood and well-nigh preternatural intelligence. He was, however, exceedingly ugly despite his appearance of brilliancy; there being something almost goatish or animalistic about his thick lips, large-pored, yellowish skin, coarse crinkly hair, and oddly elongated ears."
- "shabby, dirty, bearded, and uncouth of dialect"
- "Almost eight feet tall, and carrying a cheap new valise from Osborn's general store, this dark and goatish gargoyle"
- "The bent, goatish giant before him seemed like the spawn of another planet or dimension"
- "speaking in that strange, resonant fashion which hinted at sound-producing organs unlike the run of mankind's"
- "he muttered in his heavy bass voice"
- "he rose and strode out of the building, stooping at each doorway."
- "studied Whateley's gorilla-like lope"
- "he was obliged to carry a pistol in order to traverse the countryside in safety."
- "Near the central desk a revolver had fallen, a dented but undischarged cartridge later explaining why it had not been fired."
- "The thing that lay half-bent on its side in a foetid pool of greenish-yellow ichor and tarry stickiness was almost nine feet tall, and the dog had torn off all the clothing and some of the skin."
- "It was partly human, beyond a doubt, with very man-like hands and head, and the goatish, chinless face had the stamp of the Whateleys upon it. But the torso and lower parts of the body were teratologically fabulous, so that only generous clothing could ever have enabled it to walk on earth unchallenged or uneradicated."
- "Above the waist it was semi-anthropomorphic; though its chest, where the dog's rending paws still rested watchfully, had the leathery, reticulated hide of a crocodile or alligator. The back was piebald with yellow and black, and dimly suggested the squamous covering of certain snakes. Below the waist, though, it was the worst; for here all human resemblance left off and sheer phantasy began. The skin was thickly covered with coarse black fur, and from the abdomen a score of long greenish-grey tentacles with red sucking mouths protruded limply."
- "On each of the hips, deep set in a kind of pinkish, ciliated orbit, was what seemed to be a rudimentary eye; whilst in lieu of a tail there depended a kind of trunk or feeler with purple annular markings, and with many evidences of being an undeveloped mouth or throat. The limbs, save for their black fur, roughly resembled the hind legs of prehistoric earth's giant saurians; and terminated in ridgy-veined pads that were neither hooves nor claws."
- "Of genuine blood there was none; only the foetid greenish-yellow ichor"
- "N'gai, n'gha'ghaa, bugg-shoggog, y'hah; Yog-Sothoth, Yog-Sothoth. . . ."

Source: `https://www.terror.us/2010/07/chapter-vi-dunwich-horror-hp-lovecraft.html?m=1`

- "When the medical examiner came, there was only a sticky whitish mass on the painted boards, and the monstrous odour had nearly disappeared. Apparently Whateley had had no skull or bony skeleton; at least, in any true or stable sense. He had taken somewhat after his unknown father."

Source: `https://www.terror.us/2010/07/chapter-vii-dunwich-horror-hp-lovecraft.html`

- "great raound prints as big as barrel-heads, all sunk daown deep like a elephant had ben along, only they's a sight more nor four feet could make! I looked at one or two afore I run, an' I see every one was covered with lines spreadin' aout from one place, like as if big palm-leaf fans—twict or three times as big as any they is—hed of ben paounded daown into the rud."
- "great raound marks bigger raound than a hogshead, an' all sticky with stuff like is on the blowed-up haouse."
- "a kind o' tar-like stuff that smells awful"
- "a great swath wider'n a barn is matted daown, an' all the stun walls tumbled every whichway wherever it goes."
- "Haff on 'em's clean gone, an' nigh haff o' them that's left is sucked most dry o' blood, with sores on 'em"
- "a sort of muffled swishing or lapping sound"
- "a thirty-foot swath of crushed shrubbery saplings led steeply upwards"
- "It had caved in like an egg-shell"

Source: `http://www.yankeeclassic.com/miskatonic/library/stacks/literature/lovecraft/novellas/dunwich08.htm`

- "Grandfather kept me saying the Dho formula last night"
- "the Dho-Hna formula"
- "the Aklo for the Sabaoth"
- "Shot Elam Hutchins' collie Jack when he went to bite me"
- "They from the air told me at Sabbat"
- "I can see it a little when I make the Voorish sign or blow the powder of Ibn Ghazi at it"

Source: `https://www.terror.us/2010/07/chapter-ix-dunwich-horror-hp-lovecraft.html`

- "a kind o' mushy saound, like a elephant puffin' an' treadin'"
- "suthin' heavy hed struck the haouse—not lightnin' nor nothin', but suthin' heavy agin the front, that kep' a-launchin' itself agin an' agin"
- "something as big as a house that one could not see"
- "It's a-goin' up—slow-like—creepin'—up ter the top this minute"

Source: `http://www.yankeeclassic.com/miskatonic/library/stacks/literature/lovecraft/novellas/dunwich10.htm`

- "Bigger'n a barn... all made o' squirmin' ropes... hull thing sort o' shaped like a hen's egg bigger'n anything, with dozens o' legs like hogsheads that haff shut up when they step... nothin' solid abaout it - all like jelly, an' made o' sep'rit wrigglin' ropes pushed clost together... great bulgin' eyes all over it... ten or twenty maouths or trunks a-stickin' aout all along the sides, big as stovepipes, an' all a-tossin' an' openin' an' shuttin'... all grey, with kinder blue or purple rings... an' Gawd in heaven—that haff face on top! . . ."
- "Oh, oh, my Gawd, that haff face - that haff face on top of it... that face with the red eyes an' crinkly albino hair, an' no chin, like the Whateleys... It was a octopus, centipede, spider kind o' thing, but they was a haff-shaped man's face on top of it, an' it looked like Wizard Whateley's, only it was yards an' yards acrost...."
- "deep, cracked, raucous vocal sounds ... loud as the rumblings and the thunder above which they echoed"
- "'Eh-y-ya-ya-yahaah - e'yayayaaaa... ngh'aaaaa... ngh'aaa... h'yuh... h'yuh... HELP! HELP! ...ff - ff - ff - FATHER! FATHER! YOG-SOTHOTH!...'"
- "A single lightning-bolt shot from the purple zenith to the altar-stone, and a great tidal wave of viewless force and indescribable stench swept down from the hill to all the countryside."
- "It has been split up into what it was originally made of, and can never exist again. It was an impossibility in a normal world. Only the least fraction was really matter in any sense we know."
- "It was his twin brother, but it looked more like the father than he did."

# Phase 12 on paper: Vermont (2026-12-14)

The realm met after Dunwich (docs/CREATURE_MODELS.md §15). By `src/data/bossStanding.ts` every horror through standing 32 is modelled,
and so is the Horror at Martin's Beach (34); the next is the Whisperer in Akeley's Chair (`whisperer`, standing 33), Vermont's lord.
Tables only: no model, no clip, no code, no Tripo generation.

**The rule raised first** (the author, asked for 2026-12-13; for every boss from now on; docs/CREATURE_MODELS.md §13): a boss whose
forms look very different from one another (its phases, or its base and its eldritch variant) may have two Tripo models in all, each
from its own prompt with up to five generations, the best kept; past five, ask the author. The game still draws one body a creature (a
variant draws its base's asset, `render/models/modelLoad.ts`); what a second body asks of the format and the loader is question 6.

**Who is met in Vermont.** Searched: the realm's spawn table (`src/data/regions.ts`, `vermont`: `mi_go` 2, `martense_degenerate` 3,
`rat_swarm` 2, `moon_bog_wraith` 1; boss `whisperer`), its places (`poisWaking.ts`: the Round Hill Cache [`mi_go`], the Martense
Mansion [`martense_degenerate`, `rat_swarm`], the Brook of Strange Bodies and the Lonely Farm [none], the Black Stone of Dark Mountain
[`mi_go`, `moon_bog_wraith`]; `monumentsWaking.ts`: the Outer Ones' Mine [`mi_go`, `martense_degenerate`], the Stone Chamber on the
Hill [`moon_bog_wraith`, `martense_degenerate`], the Cold Furnace [`rat_swarm`, `martense_degenerate`, `mi_go`]), its sites
(`sites.ts`: `...none`, so no arena and `allies: []`; gate `vermont_cylinder` to Yuggoth; dungeon `akeley`), its wanderers
(`wanderers.ts`: `festival_walkers`, `winged_hybrid` 3–4), its lairs (`lairs.ts`: none), its dungeon (`dungeonsWaking.ts`, the Akeley
Farmhouse: `martense_degenerate` in the parlour, barn and root cellar, `rat_swarm` in the barn and cellar, `moon_bog_wraith` in the root
cellar, `mi_go` from the tunnel to the hangar, and the study [boss `whisperer`]), every entity whose `regions` names `'vermont'`
(`martense_degenerate`, `rat_swarm`, `moon_bog_wraith`, `mi_go`, `whisperer`), and every summons of its horror (`whisperer` calls `mi_go`
in both phases).

- **Already modelled**, needing nothing: the Mi-Go and the Martense degenerate (Phase 11), the rat swarm and the moon-bog wraith
  (Phase 3), and the `festival_walkers`' winged hybrid (Phase 10a). The author's count is right.
- **One horror to make**: the Whisperer in Akeley's Chair (§29, docs/creature_models/whisperer.md), fought in the study of the Akeley
  Farmhouse (a wide hall of 3 × 3 cells, 48 m a side: `DUNGEON.cell` 16).
- **No allies** (`allies: []`). The Mi-Go flying over Vermont (`fauna.ts`, a `shape: 'mi_go'` flock) are small lives, out of scope (§1).
- **The last hostile creature of the waking world without a model**: of every entity whose `regions` names a waking realm, only four
  have no file in `public/creatures/models/`: the whisperer, and Nodens, the Tritons and Pickman (allies, the allies' phase). Confirmed.

**The tale.** "The Whisperer in Darkness" (*Weird Tales*, Aug. 1931), read on 2026-12-14 on Wikisource, chapters VI, VII and VIII
(every exact URL is in "Quotations and sources (Phase 12)"). hplovecraft.com answered 401 twice and the Cthulhu Wiki's chapter VII 402;
the author then approved Wikisource's chapter VII. Quotations are kept short; the rest is told in my words with its chapter.

## 29. The Whisperer in Akeley's Chair (`whisperer`, "The Whisperer in Darkness", named tier, `boss`, standing 33, middle band)

Where the data stands: `src/data/entities/named.ts` (sprite `humanoid`, palette `pallid`, scale 2, two eyes: capsule **1.8 m tall,
0.36 m radius**; `canonLooks: true`; health 3150, poise 200, damage 88, speed 1.5, sanityAura 3, sanityDamage 10, 3500 echoes,
insightOnSight 2; **`mobile: false`**, range [0, 30], the only horror so; first phase `whisperer_buzz` 2, `whisperer_needle` 1,
`summon` 1 (`mi_go`), `whisperer_scan` 1; below 50% `whisperer_buzz` 2, `whisperer_cylinders` 1, `summon` 1 (`mi_go`),
`whisperer_wires` 1, hook `darkness`; eldritch variant: sprite `crustacean`, palette `fungus`, two wings). Gore `S('pale')`; shot form
`'cylinder'`; beam style `'wave'` ("a voice's ripple"); signature `sig('hands', 'rain', 0xc8c8b8)`; element `'ash'`; fog theme
`'frost'`; arena style a ring of stones, a block at its centre, two fires; sounds `s('whisper', 'chant', 'hurtMan', 'dieMan', 0.65,
0.75)`; music "The Swarm Awakens"; punish band `'middle'`. Fought in Akeley's study (`dungeonsWaking.ts`: `wide`, off the parlour); its
hall (`hallLore.ts`) has shelves on the sides, "the Outer Ones' cylinders on the far wall with their machines", charts by the entry,
lamps above and a pale blue glow; its set (`hallSetsEarth.ts`) a gramophone, the farmhouse's windows and shutters, loose planks, nine
jars standing for "the brain cylinders", seven pipes glowing green, crates, a chest, barrels and a bench.

Its words in the game: card "What was left of a man, in a chair"; bestiary note "Something has sat down in Henry Akeley's chair; its
hands are wax and its face is a mask. It will talk for hours about the stars, in a voice made of buzzing."; epitaph "The voice in the
chair was never Akeley's. The cylinder is silent."; the quest "Wilmarth does not think it is Akeley."; its death's lore (the face and
hands fall into the chair, "and what wore them goes up on its wings toward Yuggoth", "the fungus from Yuggoth that wore them"); its
recorded lines (read only) "Come in... come in. Would you like to see the stars?" and "There was never a man in the chair. Only the
voice."; its painted frames "a pale grey bandaged figure in a robe, seated in an armchair", and its eldritch frames "a pale pink
spider-fly".

### What the tale gives it

- **Its room** (ch. VI–VIII): the study left of the hall, "the room where the blinds were shut", kept dark because, Noyes says, the
  host's eyes were sensitive (VI). Entering, the narrator finds the queer odour stronger and "some faint, half-imaginary rhythm or
  vibration in the air", and the chair "in the farther, darker corner of the room" (VII). Later he lights "a small oil lamp, turned it
  low" and sets it on a distant bookcase beside a bust of Milton; it made the face and hands look "damnably abnormal and corpselike"
  (VII). The chair is "the great easy-chair", "the great corner chair" (VIII).
- **The one in the chair** (VII): first only "the white blur of a man's face and hands"; the face Akeley's, the firm, weather-beaten one
  of his photograph, with "the cropped, grizzled beard"; its look "strained, rigid, immobile", with an "unwinking glassy stare"; the
  lean hands resting "in his lap" in a limp, lifeless way; a loose dressing-gown; "swathed around the head and high around the neck with
  a vivid yellow scarf or hood". Of the feet, Noyes says they swelled and were bandaged (VI); the "huge foot-bandages" lie by the chair
  at the end (VIII).
- **How it moves** (VII): it seemed "half-incapable of motion", nodding stiffly now and then; once its head "wabbled violently" at the
  narrator's fear; once one of "the inert, wasted hands raised itself and pointed stiffly" to a high shelf; it sat "with cadaverous
  stiffness in the dark". Noyes calls it "very clumsy and feeble in getting about" (VI).
- **Its voice** (VII, VIII): a "hacking whisper"; the grey moustache hid every movement of the lips, so the lips seemed never to move;
  its timbre disturbing, the whisper "hateful as well as pitiful"; at the last, "that hideous repressed buzzing".
- **Its odour and vibration** (VII, VIII): felt only near it, "strongest where he sat", and gone when the chair was empty.
- **The face and hands at the end** (VIII): three objects in the seat, among the empty gown's folds, "nothing of actual visual horror
  about them"; clever constructions fitted with "ingenious metallic clamps" to attach them to organic developments the narrator dares
  not guess at; he hopes they were wax; the last line: they were, to the last detail, "the face and hands of Henry Wentworth Akeley".
- **Who wore them**: the tale leaves it open. The narrator's cry lists "Sorcerer, emissary, changeling, outsider" (VIII); in the night
  two different buzzing voices of the Outer Ones were under the roof, one naming Nyarlathotep (VIII); the tale says neither was the one in
  the chair, nor what the organic developments were. **This paper chooses no reading**: the base body is what the narrator saw and
  found; what lay under the gown is shown only by the game's own eldritch variant (question 6).
- **The cylinders and the machines** (VII, VIII): more than a dozen cylinders on a high shelf, "about a foot high", of a metal from
  Yuggoth, each with three sockets in a triangle on its front, holding a brain in fluid, with electrodes connecting to instruments that
  give it sight, hearing and speech (VII); the instruments huddled in a nearer corner "with attached cords and plugs": "That tall one
  with the two glass lenses in front", "the box with the vacuum tubes and sounding-board", "the one with the metal disc on top" (VII);
  joined to a cylinder, they give a voice "loud, metallic, lifeless", without inflection, scraping and rattling (VII). At night one
  cylinder stands on "the great centre-table" with sight and hearing machines and a speech machine close by (VIII); Akeley's own, "fresh
  shiny", is on the shelf (VIII).
- **The offer** (VII): the machine's voice invites the narrator to go "across the void" with it and Akeley (the game's "Would you like
  to see the stars?").
- **The Outer Ones in the house** (its summons): the two buzzing voices (VIII); their footfalls' "loose, hard-surfaced clattering" and
  "Light even hurts and hampers and confuses them" (Phase 11's reading).
- **Not the tale's**: a needle, a ray, flung cylinders; a chant from the chair (the chant is the record's); a bandaged body (only the
  feet); wax as settled fact; anything rising on wings at its end.

### The body the model will have

**The man in the chair** (docs/creature_models/whisperer.md): a figure sitting upright and stiff in a great old upholstered easy-chair
with a high back, a loose dressing-gown over it trailing from the seat to the floor, a vivid yellow scarf or hood swathed about the head
and high about the neck so that the face alone shows, and the feet in huge bandages on the floor before the chair. Of the man only **the
face and the hands** are seen: Akeley's firm, weather-beaten face with its cropped grizzled beard and grey moustache, rigid, the eyes
glassy and unwinking; the lean, wasted hands lying limp in the lap. Each is its own part, held by **metallic clamps** under the scarf's
edge and the cuffs, seen only when they fall. Under the gown nothing is shown but its folds. At its side **a small table with one
cylinder and its three instruments** (the tall one with two glass lenses, the box of vacuum tubes and sounding-board, the one with a metal
disc on top) **joined to its sockets by cords**: rigid parts of the model. Its fear is its wrongness, as the author asks: nothing of it
breathes, the lips never move, the stare never blinks, the head turns too smoothly, and it keeps the dark. Never an old man asleep in a
bathrobe: it sits squared and bolt upright, its face full to the investigator.

**The second body** (the eldritch variant, question 6): the same chair, gown, face and hands, as a failing mind sees through them: the
gown fallen open off a pinkish crustacean-fungoid thing crouched in the seat, its membranous wings folded up behind the chair's back,
its limbs folded before it, the face clamped on the front of its convoluted ellipsoid of knots and the hands clamped at the ends of two
limbs. The thing is the game's reading (its eldritch frames and its death's lore) in the Mi-Go's tale-words; the clamps are the tale's.

**Budget**, each body: a horror's 14,000 / 6,800 / 3,000 triangles, one 1024 px page, at most 256 bones, the chair, the table and its
instruments included (about 1,600 triangles to the chair, 700 to the table, cylinder, instruments and cords). **What must read where it
is fought** (it never comes nearer: 8 to 15 m; at 640 × 360 a pixel is about 3.6 cm at 10 m, the figure some 37 pixels tall, the face
five or six): the chair's high back as one dark block; the face and the two hands as three pale marks low against the dark, as the tale
first sees them ("the white blur"); the yellow scarf, its one colour; the gown's fall to the floor; the white bandaged feet; the lens
machine's two glass eyes catching the lantern. The face's features read only in its arrival's close shots (1.6 to 2.4 m).

| Blow (built on) | Job | Numbers (`bossMovesMiddle.ts`, over the library's) | Performer | Origin | Cause | The tale and its weight | Verdict |
|---|---|---|---|---|---|---|---|
| `whisperer_buzz` (`gaze`: "The buzzing voice holds the mind while it speaks. Break its sight.") | Pressure on the mind while in its sight; 2, both phases. | Wind-up 26, active 28, recovery 30, range 0 to 26, sanity 0.55. | The figure: the head squared on the investigator, the glassy stare, the lips still under the moustache, the scarf and the gown's breast shivering. | `mouth` (at the lips that do not move). | The whisper and the vibration. | Its "hacking whisper", "that hideous repressed buzzing", the vibration "strongest where he sat". | **Keep.** |
| `whisperer_needle` (`projectile`: "A thin bolt, quick and straight. Step off the line as it is loosed.") | Ranged pressure, quick and single; 1, first phase. | Wind-up 46, 1 bolt, speed 13, radius 0.22, power 0.9, range 4 to 18. | No needle in the tale. **Re-staged**: the right hand, raised from the lap and pointing stiffly (its one gesture in the tale). | `fingerR` (the pointing fingertip). | A pulse of its vibration along the line it points. | "one of the inert, wasted hands raised itself and pointed stiffly" (VII); the vibration (VII, VIII). The hand lifts slowly, which is the tell; the pulse is the game's. | **Re-stage ¶** (recommended), numbers kept, its line rewritten (no "thin bolt"). Or **replace ¶** from the kit (question 10). |
| `summon` (`mi_go`) | Summons; 1 in each phase. | Wind-up 40, range 4 to 30. | The figure: the head lifted, the buzz rising; the Mi-Go clatter in from the dark at the room's edge. | `mouth`. | Its buzzing call. | The two buzzing voices under its roof (VIII); their clattering feet. | **Keep.** |
| `whisperer_scan` (`sweep_beam`: "A ray sweeps the whole room from side to side. Roll through it as it passes.") | Area sweep, once (rest 300); 1, first phase. | Wind-up 44, active 54, recovery 34, arc 90 to -90, length 16, width 0.5, power 1.2. | No ray in the tale. **Re-staged**: its head, turning slowly from one shoulder to the other, the chair and hands still. | `mouth`. | Its buzz swept across the room, drawn as the `'wave'` it already has. | Its stiff nods and the head that "wabbled violently" (VII): the head moves; the buzz is its own. | **Re-stage ¶** (recommended), numbers kept, its line rewritten ("Its buzzing sweeps the whole room..."). Or the lens machine's glass eyes turned across the room (question 10). |
| `whisperer_cylinders` (`projectile_fan`: "Three slow bolts, close. Step wide of them all.") | Ranged spread, slow; 1, second phase. | Wind-up 50, 3 bolts, spread 24, speed 9, radius 0.4, power 0.7. | Nothing throws cylinders in the tale. **Re-staged**: the instruments on the table, the disc machine's disc and the sounding-board shuddering. | `speech` (the sounding-board). | Three slow words of the machine's voice. | The instruments and their voice, "loud, metallic, lifeless" (VII, VIII). | **Re-stage ¶** (recommended): its shot form leaves `'cylinder'` (a flying record) for a voice's; its line kept. |
| `whisperer_wires` (`rebound`: "Three bolts run off the walls like current on a wire. Watch where each glances.") | Ranged pressure glancing off walls, once (rest 360); 1, second phase. | Wind-up 40, 3 bolts, spread 20, speed 10, radius 0.32, bounces 3, power 0.75. | **Re-staged**: the instruments' cords and plugs, the vacuum tubes glowing up. | `plugs` (where the cords meet the cylinder's sockets). | Three surges leap off the cords and glance off the walls. | The instruments "with attached cords and plugs", "the box with the vacuum tubes" and the electrodes (VII): the tale's apparatus is electric; that it strikes is the game's. | **Re-stage ¶** (recommended), its line kept. Or **replace ¶** by its odour, `whisperer_odour` (the kit's `toxic_cloud` at its weight, its own shape; question 10). |
| hook `darkness` (second phase) | The moon out, the lantern's reach 45% shorter, the ambient at 0.4, the fog nearer (`render/realityFx.ts`, `BOSS.darkLantern`). | | The study: its blinds shut, the lamp low. | | | "the room where the blinds were shut" (VI); the lamp "turned it low" (VII); light hurts them. | **Keep.** |

Read whole. Every thing the tale puts in that corner does something: the whisper and buzz hold the mind and sweep the room; the hand's
one stiff gesture aims the pulse; the instruments speak and their cords spark; the Outer Ones come at its call; its second phase keeps
the dark. The face does nothing, and should not. No blow is proposed replaced; four are re-staged, each ¶ the author's.

**How it fights without walking** (`mobile: false`): it never leaves its chair (`systems/tactics.ts` returns before any step); every
blow fits at every distance (`attackChoice.fits`), and it strikes again rather than stand mute (`foeChoice.ts`). The simulation turns
its yaw to its prey (`brain.ts`), which aims its blows; the picture need not (question 5).

**Arrival, phase and fall.** `arrive` (`cutscenesRest.ts:138`: from behind the investigator, then close at 2.2 to 1.6 m and low at 2.4
to 1.8 m; a buzz, a whisper, a cold fade and a burst of stars, its name): its act (`does: 'arrive'`): the camera finds it in the dark
corner, nothing moving; as it whispers its first words its head nods once, stiffly, and holds. `phase` (50%, the dark): its head wabbles
violently, as at the narrator's fear (VII), and stops dead, squared on the investigator. `death`: question 8.

**What is struck and what a cut takes** (§11): its hurt shapes follow the chair and the figure (the chair's back and arms, the seat and
gown, the head, each hand, the feet); the table and its instruments are not struck. No part comes off mid-fight. Its death is its own: a
killing cut takes nothing; the fall leaves what the tale leaves (question 8).

**Its blood and sounds.** The tale gives it no blood; `S('pale')` is kept and reported. Its `whisper` call fits; its `chant` alert is the
record's, and a man's cries (`hurtMan`, `dieMan`) for it are the game's: reported. Each blow's sound follows its performer (the buzz,
the pulse's hum, the machine's scraping and rattling, the cords' crackle).

**Invented, fitting (the author's rule of 2026-12-07).**

1. The gown's colour (a dull old brown) and the chair's (dark worn upholstery); the scarf's shade of yellow ("vivid").
2. The clamps' look and place (a thin dark metal rim at the face's edge under the scarf, bands at the wrists under the cuffs).
3. The table at its side (the tale's centre-table brought in to the chair) and the instruments' bodies beyond what the tale names.
4. The staging of the blows: the vibration's pulse along the pointing hand's line, the buzz swept by the head, the machine's three
   words, the surges off the cords, the summoning buzz.
5. Its acts as proposed (the stiff nod in its arrival; its phase's violent wabble then stillness) and its fall's order (the tale gives
   where things lay, not how they fell).
6. The second body (question 6): the game's reading, in the Mi-Go's words; its crouch, folded wings and the clamps' places on it.

**Words of the game that part from the tale** (reported, not changed): the bestiary note's "its hands are wax and its face is a mask"
(the tale only hopes they were wax, "resemblance—or identity"); the card's "What was left of a man" (the man's brain was in the cylinder
on the shelf); the death's lore, "the fungus from Yuggoth that wore them" and its going up on wings (the tale names no wearer and shows
nothing rising); the recorded fall line (not changed; it chooses where the tale does not); the shot form's comment "Akeley's wax
cylinder, the record" (the record and the brain cylinders are two things); the set's nine jars for the foot-high metal cylinders with
three sockets; its `chant` alert and man's cries; the painted frames' "bandaged figure" and "waddling glide" (only the feet were
bandaged; it never moves); the eldritch frames' "spider-fly" with "insect wings and eight thin legs" (the Mi-Go's are membranous wings
and several sets of limbs); the rumour's "wires" (the tale's are the instruments' cords, not a line).

## For the author to decide (Phase 12)

1. **Its body against its capsule.** Seated, its crown stands about 1.3 m; the chair's footprint is about 0.85 × 0.9 m. The capsule
   (`humanoid` × 2) is 1.8 m tall and 0.36 m round: 0.5 m of air over its head, and the chair's arms and back outside it.
   *Recommended*: fit it, by the entity's own `body` (as Brown Jenkin's `body: [0.55, 0.9]`): about 1.35 m tall and 0.5 m round, the
   chair inside it. Cost: a data line; the lock-on, nameplate and camera framing drop with it; rerun tests/reach and the enclosure audits;
   its bolts' heights then come from their anchors, not the old capsule. Or keep it, and the model stands under its capsule (`model.over`
   negative), its hurt shapes the body's own.
2. **The chair.** *Recommended*: a rigid part of the model, so it goes with the whisperer to `?spawn`, `?bestiary` and the arena (the
   tale never parts them), and **struck** as the body: its back and arms are where the blade meets it from behind or the side (no hit
   lost on air), marked as worn cloth and wood rather than bled. Cost: about 1,600 triangles of the 14,000. Or the study's set, not
   struck (then it is a chair only in the study, and the figure sits on nothing elsewhere).
3. **The machines and the cylinders.** *Recommended*: one cylinder and its three instruments, with their cords, on a small table at its
   side as **rigid parts of the model**, the performers and origins of `whisperer_cylinders` (`speech`) and `whisperer_wires` (`plugs`);
   not struck. The shelf of cylinders stays the set's (its nine jars to be made metal cylinders with three sockets, a set change for
   later, reported). Cost: about 700 triangles; two anchors; a test that they exist. Or every machine the set's, and those two blows left
   from the body's axis (then they keep no performer the tale gives).
4. **The face and the hands.** *Recommended*: each its own part (`face`, `handL`, `handR`), so its fall leaves them: the face Akeley's
   (firm, weather-beaten, cropped grizzled beard, grey moustache over the lips, glassy unwinking eyes; no jaw, nothing moves), the hands
   lean and wasted, lying in the lap; a clamp under each. The gown is the body's own mesh, its skirt over the seat's edge on four short
   chains that settle and sag (it never walks, so no cloth columns), with a morph `empty` for the fall; the scarf is the body's mesh over
   the head and neck, its ends on two short chains. Cost: three parts and two morphs.
5. **Does it turn?** The tale's figure nods, wabbles its head, and once points; it never turns in its chair. *Recommended*: the chair is
   **rooted**, drawn at its post's yaw (today `rooted` draws at yaw 0; a one-line change so it faces the study's door), and only the
   head turns (up to 100° each way, smoothly: a little past a man's), with the pointing hand and the instruments aiming; the simulation's
   yaw still aims every blow. It stands where the boss stands now, the middle of the 48 m study, with the shelves and the dark behind it
   for its corner (a post in a corner would cramp its fair arena). **The investigator can get behind it**, and struck there the chair's
   back takes the blow as the body (question 2). Or the chair turns with its yaw (simpler; a chair that swivels by itself risks the
   ridiculous).
6. **Its second form.** The rule allows a second Tripo model. *Recommended*: **the eldritch variant only** (a failing mind's sight, a
   system of the game's, §3), not a phase (the tale never shows it change) and not its fall (the tale's end shows only the empty chair);
   **a body of its own**, not `mi_go.s7m`: the Mi-Go's model is a standard enemy's (5,000 triangles, a 256 page, its own clips, which §8
   forbids sharing), and the boss drawn as one of its own summons could not be told from them (§2: fair, readable play first). It is the
   thing in the chair as the mind sees through the disguise: the same chair, gown, face and hands (reused from the first body), the gown
   fallen open off a crouched pinkish crustacean-fungoid thing, wings folded behind the chair, the face and hands on clamps. Weighed
   against the tale: the tale shows nothing of what wore the face but "organic developments" and the clamps, so the thing is the game's
   reading and is shown only to a failing mind. What the game must carry: **a variant may name its own asset** (`eldritchVariant.model:
   { asset }`, a raised rule for every creature), loaded with its base's; its own skeleton and clips to the same moves and markers; the
   demo's table keyed by roster id with the variant's file pruned with it. Cost: a second file (about 2.5 MB), a second Tripo generation
   series, every clip keyed twice, a few lines in `modelLoad.ts`, `modelSwitch.ts` and the demo's assets. Or a skin only (its page
   changed, the same body), which shows no thing beneath.
7. **`speak` with a face that does not move.** The tale's lips never move ("moustache-screened"). *Recommended*: `model.still` (as the
   Black Man: no jaw), and a `speak` act with no face in it: the scarf at the throat and the gown's breast shiver as loud as the voice,
   and a stiff nod now and then, as the tale's. Cost: none beyond the act.
8. **Its fall.** *Recommended*, by the tale's last image: the buzz stops; the gown sags empty into the seat (`empty`), the face and hands
   drop into its folds, the scarf and the bandages slide to the floor; **what is left stays**: the chair, the gown, the face, the hands,
   the scarf, the bandages, and the table and its instruments, as the narrator found them, while what wore them goes by the game's rise
   (its `motion 'rise'` texels and pink spores, from the empty gown's folds up, unseen as a body). The second form is not seen in it.
   **A model's death may leave parts behind** (a raised rule for every creature): the death shader spares the parts a death names
   (`keeps`), held at the clip's last pose until the room is left. Cost: a part mask in the death's pass, a still pose kept. The wings'
   sound stays the game's (reported).
9. **Phase 2's darkness.** The tale's study is dark (the blinds shut) with one oil lamp turned low on a far bookcase. *Recommended*:
   keep the hook; give it no light of its own (the tale gives none); paint the face and hands pale, as the lamp showed them "corpselike",
   so that in the lantern's shortened reach they are what reads first, then the yellow scarf; the two glass lenses take the lantern.
   A low lamp on a far bookcase for its first phase is a set change for later (reported).
10. **The blows the tale does not bear out.** Recommended, each re-stage at its numbers (¶): **`whisperer_needle`** as the vibration's
    pulse along its pointing hand's line (or replaced from the kit at its weight: `wind_push` as the vibration's shove, its own shape);
    **`whisperer_scan`** as its buzz swept by its turning head (or the lens machine's glass eyes turned across the room);
    **`whisperer_cylinders`** as three words of the instruments' metallic voice (its shot form a voice's, no longer `'cylinder'`);
    **`whisperer_wires`** as surges off the instruments' cords (or replaced by `whisperer_odour`, the kit's `toxic_cloud` at its weight:
    "strongest where he sat"). The lines of the needle and the scan are rewritten (and their translations); the others hold.
11. **Tripo.** *Recommended*: two bodies (the rule), both brought **unrigged on skeletons of our own** (Tripo's biped rig wants a standing
    A-pose and would bind the chair to the legs; the second is no biped). The second prompt is for the thing alone; the chair, gown, face
    and hands are the first body's, grafted (as the Mi-Go's wings were).

## Decided (2026-12-14, Phase 12)

The author's answers to "For the author to decide (Phase 12)". "As recommended" takes the recommendation above as written;
**Overturned** marks where the author did not. **Marked ¶ are every blow change.** Built in two parts: part 1 (these decisions, the two
rules raised for every creature, the study's changes and the odour) and part 2 (the two bodies, their clips, blows, gates and pictures).

1. **The capsule**: fitted to the seated body and its chair through the entity's own `body`, about 1.35 m tall and 0.5 m round, as
   recommended; fitted to the measured body in part 2.
2. **The chair**: a rigid part of the model, struck as the body, as recommended.
3. **The machines**: one cylinder and the three instruments with their cords, on a small table at the chair's side, toward the wall where
   the investigator cannot walk into it; rigid parts, not struck, as recommended, but their two origins are the lens (`lens`) and the
   speech machine (`speech`) (10). The tale puts them on "the great centre-table": the side table is listed under "Invented, fitting".
   **Overturned**: the set's nine jars become the tale's foot-high metal cylinders now, not later.
4. **The face and the hands**: as recommended (their own parts; the clamps hidden under the scarf and the cuffs till the fall; no jaw;
   the gown's skirt on short chains with the morph `empty`; the scarf's ends on two short chains).
5. **Overturned: not mid-study.** Its back to the wall, facing out into the room: in the far corner, where the tale has it, with the
   fight's ring moved or widened to take it in; if the tests and the audit say the ring cannot reach the corner, at the middle of the far
   wall, which the ring reaches (which: docs/DECISIONS.md). The chair never turns: it is drawn at its post's yaw, and only the head
   tracks the investigator, within its arc. The study's changes (the seat, the ring, the jars) are their own commit.
6. **The second form**: the eldritch variant alone (not a phase, not the fall), a body of its own and not `mi_go.s7m`, as recommended.
   Its raised rule, for every creature, in its own commit before the whisperer's: **a variant or a phase may name its own asset**. Its
   change of body is the game's swap with the sanity band. Both bodies share everything but the man (the chair, the table and its
   machines, the gown, the face and the hands), held where the first body holds them, so only what is under the gown changes.
7. **`speak`**: as recommended (`model.still`; the scarf and the gown's breast shiver as loud as the voice; a stiff nod now and then).
8. **The fall**: as recommended, with its raised rule, for every creature, in its own commit: **a model's death may leave parts
   behind**. Added: if the investigator's mind is Fractured or worse at the kill, so that the second body is drawn, the thing unclamps
   from the face and hands, spreads its wings and rises, fading as the game's rise does (its death's lore: it "goes up on its wings
   toward Yuggoth"). What is left in the chair is the same in either body.
9. **The darkness**: as recommended (the hook kept, no light of its own; the face and hands pale enough to be the lantern's first find,
   then the scarf; the lenses take the lantern). The low lamp waits for a later phase.
10. **The blows**, each from a source of its own:
    - `whisperer_buzz`, `summon` and the `darkness` hook: kept, as recommended.
    - ¶ `whisperer_needle`: re-staged as recommended (the right hand raised, pointing stiffly, a pulse along it; origin `fingerR`).
    - ¶ **Overturned**: `whisperer_scan` is the lens machine sweeping the room; its origin the lens, not the head (the head keeps the
      buzz).
    - ¶ `whisperer_cylinders`: re-staged as recommended (three words of the speech machine's metallic voice, the shot form a voice's, no
      longer `'cylinder'`; origin `speech`).
    - ¶ **Overturned**: `whisperer_wires` is replaced by `whisperer_odour`, built on the kit's `toxic_cloud` like the Haunter's foetor
      and Muñoz's ammonia: the queer odour the tale finds "strongest where he sat", a faint haze hanging low about the chair and drifting
      slowly, gone when it is. Its numbers set by the balance audit, near the foetor's, and marked.
    - Every changed blow's line rewritten, with its translations; no recorded line changes.
11. **Tripo**: as recommended. Two bodies from the sheet's two prompts, both unrigged on skeletons of our own; what they share (6)
    grafted from the first onto the second. The table and its machines, which the prompt leaves out, made in code; never a third
    generation. Keys `s12-whisperer-a1-<date>` to `a5` for the first body and `b1` to `b5` for the second.

## Quotations and sources (Phase 12)

Each quotation of §29 and docs/creature_models/whisperer.md, short, with the page it was read from on 2026-12-14. The rest of what
those sections say of the tale is told in my words with its chapter.

### "The Whisperer in Darkness" (*Weird Tales*, Aug. 1931) — `whisperer`

Source: `https://en.wikisource.org/wiki/The_Whisperer_in_Darkness/Chapter_6`

- "the room where the blinds were shut"
- "had to talk in a whisper, and was very clumsy and feeble in getting about."
- "His feet and ankles swelled, too, so that he had to bandage them like a gouty old beef-eater."

Source: `https://en.wikisource.org/wiki/The_Whisperer_in_Darkness/Chapter_7` (approved by the author 2026-12-14)

- "some faint, half-imaginary rhythm or vibration in the air"
- "in the farther, darker corner of the room"
- "the white blur of a man's face and hands"
- "the cropped, grizzled beard"
- "strained, rigid, immobile expression" ... "unwinking glassy stare"
- "the limp, lifeless way his lean hands rested in his lap"
- "swathed around the head and high around the neck with a vivid yellow scarf or hood"
- "the grey moustache concealed all movements of the lips"
- "hacking whisper"; "hateful as well as pitiful"
- "a small oil lamp, turned it low"; "damnably abnormal and corpselike"
- "half-incapable of motion"; "his head wabbled violently"; "cadaverous stiffness in the dark"
- "one of the inert, wasted hands raised itself and pointed stiffly"
- "cylinders about a foot high"; "with attached cords and plugs"
- "That tall one with the two glass lenses in front"; "the box with the vacuum tubes and sounding-board"; "the one with the metal
  disc on top"
- "loud, metallic, lifeless"; "across the void"

Source: `https://en.wikisource.org/wiki/The_Whisperer_in_Darkness/Chapter_8`

- "the great corner chair"; "the great easy-chair"
- "the yellow scarf and the huge foot-bandages"
- "They had been strongest where he sat"
- "nothing of actual visual horror about them"
- "ingenious metallic clamps"
- "Sorcerer, emissary, changeling, outsider"
- "that hideous repressed buzzing"
- "the great centre-table"; "fresh shiny"
- "perfect to the last, subtle detail of microscopic resemblance—or identity—were the face and hands of Henry Wentworth Akeley."

Refused this session (on the author's list): `https://www.hplovecraft.com/writings/texts/fiction/wid.aspx` (401, twice) and
`https://cthulhu.fandom.com/wiki/The_Whisperer_in_Darkness/Chapter_7` (402). The Mi-Go's words of the second body ("pinkish things
about five feet long", "membraneous wings", "convoluted ellipsoid", their clattering feet, "Light even hurts and hampers and confuses
them") are Phase 11's reading, under "Quotations and sources (Phase 11)".

# Phase 13 on paper: Mountains of Madness (2026-12-16)

Phase 12 completed the last hostile creature of the waking world (`whisperer` and `whisperer_eldritch`, Vermont). The next realm in
journey order (`src/data/regions.ts`, `src/data/journey.ts`, `docs/SPEC.md`) is the **Mountains of Madness** (`mountains`), leaving the
waking world for the Antarctic plateau and the Elder City beneath the ice. Tables and sheets only: no model, no clip, no code, no Tripo
generation until the author decides.

**Who is met in the Mountains of Madness.** Searched: the realm's spawn table (`src/data/regions.ts:96`, `mountains`, "Mountains of
Madness": `elder_thing` 2, `shoggoth` 1, `albino_penguin` 3, `gnoph_keh` 2; boss `shoggoth`, snow/gravel biome, `regionPress.ts`: 1.55),
its sites (`src/data/sites.ts:134`: Elder Sign `"Lake's Camp"`, `...none`—so no open-world arenas, `allies: []`, no tomes; gate
`mountains_gate`, "Expedition Sledges (to Miskatonic)"; dungeon `elder_city`), its places (`src/data/poisBeyond.ts:11`: the Wrecked Camp
[`gnoph_keh`, `elder_thing`], the Piping Peaks [none], the Sculptured Hall [`elder_thing`], the Shoggoth's Tunnel [`shoggoth`,
`gnoph_keh`], Danforth's Vista [none]), its monuments (`src/data/monumentsDeep.ts:12`: the Five-Pointed Tower [`elder_thing`,
`gnoph_keh`], the Bridged Towers [`elder_thing`, `albino_penguin`, `gnoph_keh`], the Cluster of Needles [`elder_thing`]), its wanderers
(`src/data/wanderers.ts:27`: `penguin_march`, `albino_penguin` 5–8, *"PALE BIRDS MARCH BLIND ACROSS THE SNOW"*), its dungeon
(`src/data/dungeonsDeep.ts:26`, `elder_city`, kit `elder` in `src/data/kits.ts:49` -> **`roof: 'open'`** so there is no 6 m ceiling
collision: `arcade` [`albino_penguin`, `elder_thing`], `observatory` [`gnoph_keh`], `deep_stair` [`elder_thing`], `hatchery`
[`elder_thing`], `tunnels` [`albino_penguin` ×3], `warren` [lurk `elder_thing`], `gallery` [`albino_penguin` ×2], `ramp` [`elder_thing`
×2], `murals` [`gnoph_keh`], `frieze` [`elder_thing`], and **`abyss`** [`wide: true` = 48 m × 48 m hall, `boss: ['shoggoth'], variant:
'boss'`]), every entity whose `regions` names `'mountains'`, and every summons of its horror (`shoggoth#boss` calls nothing).

- **Already modelled**, needing nothing: none (0 of 4 creatures have files in `public/creatures/models/`).
- **Four creatures to make** (five models if the author adopts the recommended two-asset split for the Shoggoth and Elder Shoggoth):
  1. the Blind Albino Penguin (`albino_penguin`, harmless lesser creature, §30, docs/creature_models/albino_penguin.md);
  2. the Gnoph-keh (`gnoph_keh`, lesser `pack_hunter`, §31, docs/creature_models/gnoph_keh.md);
  3. the Elder Thing (`elder_thing`, greater `skirmisher`, §32, docs/creature_models/elder_thing.md);
  4. the Shoggoth (`shoggoth`, greater `brute`) and its `bossVariant`, the **Elder Shoggoth** (`shoggoth#boss`, middle-band dungeon
     horror in the Elder City's `abyss`, §33, docs/creature_models/shoggoth.md).
- **No allies** (`sites.ts:136`, `allies: []`).
- **Proposed two-part build** (as Phases 10 and 11; question 10): **13a** (`albino_penguin`, `gnoph_keh`, `elder_thing`—the three
  standard-budget creatures) and **13b** (`shoggoth` and `shoggoth_boss`—the protoplasmic soft-body mass and boss).

**The tales.** Read on 2026-12-16 across Project Gutenberg, literature.org, yankeeclassic.com, Wikisource, hplovecraft.com and
aetherealengineer.com (every exact URL is in "Quotations and sources (Phase 13)"): *At the Mountains of Madness* (*Astounding Stories*,
Feb.–Apr. 1936; `albino_penguin`, `elder_thing`, `shoggoth` / `shoggoth#boss`), "Polaris" (*The Philosopher*, Dec. 1920 / *Weird Tales*,
Dec. 1937; `gnoph_keh`), and "The Horror in the Museum" (*Weird Tales*, July 1933, H. P. Lovecraft for Hazel Heald; the six-limbed horned
`gnoph_keh` already referenced in `bestiaryNotes.ts`). Standing rules hold: lore outweighs sprite; invent only where the tale is silent
and list every invention under "Invented, fitting"; frightening, never cute or ridiculous; hitboxes where the body is; **wings get at
least five bones each**.

## 30. The Blind Albino Penguin (`albino_penguin`, *At the Mountains of Madness*, lesser tier, harmless `skirmisher`)

Where the data stands: `src/data/entities/lesser.ts:187` (sprite `cone`, palette `pallid`, scale 1.9, zero eyes, zero limbs: capsule
**1.805 m tall, 0.494 m radius**, `k = 1.0`; `skirmisher`, `flee: 1`, `range: [4, 8]`, `aggro: 8`, **`attacks: []`**; health 60, poise
10, damage 0, speed 1.6, sanityAura 0, sanityDamage 0, 5 echoes, `voice: 'squawk'`; gore `S('red')`; sounds `s('penguin', 'raven',
'squeal', 'dieMid', 0.9, 1.1)`; exempted from striking in `tests/foesStrike.test.ts:13` `MIND_ONLY`). Its painted frames
(`docs/SPRITE_PROMPTS.md:1968`): "a tall, blind, pale grey-white penguin with a smooth body and no eyes"; its field note
(`src/data/bestiaryNotes.ts:38`): "A blind white bird that wanders the dark galleries beneath the ice, going toward the sound of its own
feet. Miserable things. Their ancestors were bred." `src/data/foeBlows.ts:121` carries an unused blow line (`crescent/flutter/down`, "a
flipper's slap"). `src/data/creatureSteps.ts:55` has `FEET.cone = null` (silent glide).

### What the tale gives it

- **Size and shape** (VIII, X): "the great, grotesque penguins" (VIII); "This white, waddling thing was fully six feet high" (X, ~1.83 m,
  matching the 1.805 m capsule); "only a penguin—albeit of a huge, unknown species larger than the greatest of the known king penguins,
  and monstrous in its combined albinism and virtual eyelessness" (X).
- **Blindness and colour** (X): "eyeless albinos of the same unknown and gigantic species"; "perpetual blackness had destroyed their
  pigmentation and atrophied their eyes to mere useless slits".
- **Voice, tracks and temperament** (X, XI): "raucous squawking of a penguin" (X); "occasional penguin tracks" (X); "indifferent and
  unheeding", showing a "manifest indifference of the trio to our presence" (X); "Penguins, attacked in a body, retaliate savagely with
  their beaks", yet "the huge birds we had seen appeared to be singularly peaceful" (XI); fleeing the shoggoth, "squawking and screaming
  and displaying signs of a panic" (XI).

### The body the model will have

A six-foot (~1.80 m) grotesque albino king-penguin body on **24 bones of our own** (unrigged Tripo HD body, standard enemy budget
5,000 / 2,500 / 1,150 triangles, one 256 px page; docs/creature_models/albino_penguin.md): smooth matte bone-white and cool pallid-grey
tapered torso, heavy paddle flippers, pale horn-grey beak with lower `jaw`, short wedged tail, broad pale webbed feet, and **only sunken
pale atrophied eye-slits—no eyeballs and no glow** (`MODEL_EYES.albino_penguin = null`). Keeps `attacks: []` (harmless exception under
§10, question 4): carried clips (`idle` with blind listening head-cocks, heavy waddling `walk`, frantic flipper-flapping panic `run`,
`turn`), four hurts, `stagger` and `death`; `SEVER`: `head`, `flipperL`, `flipperR`, `footL`, `footR`. An `OWN_STEP` entry is proposed in
question 4 so its broad webbed feet are heard on snow and cavern stone instead of gliding silently under `FEET.cone = null`.

**Invented, fitting (the author's rule of 2026-12-07).** Damp grey lower-plumage staining, pinkish-grey webbing and eye-slit skin tint,
listening head-cocks in `idle`, frantic flipper-flapping in `run` and heavy side-tumble in `death`.

**Words of the game that part from the tale** (reported, not changed): `foeBlows.ts:121` lists an unused "a flipper's slap" entry (the
entity has `attacks: []` and the tale notes penguins retaliate with their beaks if attacked in a body, not flippers); `creatureSteps.ts`
leaves `cone` footless despite the tale's *"occasional penguin tracks"*.

## 31. The Gnoph-keh (`gnoph_keh`, "Polaris" / "The Horror in the Museum", lesser tier, `pack_hunter`)

Where the data stands: `src/data/entities/lesser.ts:193` (`source: 'Polaris'`, `canonLooks: true`; sprite `hunched`, palette `charcoal`,
scale 2.3, two eyes: capsule **1.955 m tall, 0.506 m radius**, `k = 1.029`; `pack_hunter`, shared blows `sweep`, `bite`, `combo`—**5.0**
of power, in `SHARED_STILL`; health 300, poise 48, damage 32, speed 3.8, sanityAura 0.2, sanityDamage 1, 100 echoes; gore `S('red')`;
sounds `s('beast', 'troll', 'growl', 'dieBig', 0.85, 0.95)`). Its painted frames (`docs/SPRITE_PROMPTS.md:1440`): "a hulking black
fur-covered ape-beast with arms reaching to the ground and glowing white eyes"; its field note (`src/data/bestiaryNotes.ts:39`): "The
hairy, many-limbed horror of the northern ice. It came down with the glaciers and hunted men, and it has not left off."; `foeBlows.ts:122`:
"the hairy white horror of the ice, sweep and bite: a rake dragged, frost".

### What the tales give it

- **"Polaris"** (1920): "the hairy, long-armed, cannibal Gnophkehs that stood in their way", driven south before "the advance of the
  great ice sheet".
- **"The Horror in the Museum"** (1933): "A small bulge in the canvas far to the right suggested the sharp horn of Gnoph-keh, the hairy
  myth-thing of the Greenland ice, that walked sometimes on two legs, sometimes on four, and sometimes on six."
- **Not in either tale**: glowing white eyes; black fur (or white fur—neither tale specifies colour); ice-storm magic or frost breath.

### The body the model will have

**Recommended (question 1)**—honouring both Lovecraft tales and `bestiaryNotes.ts`'s own *"many-limbed"* note: a gaunt-muscular,
hunched, **six-limbed, single-horned** polar horror on **44 bones of our own** (unrigged Tripo HD body, standard enemy budget 5,000 /
2,500 / 1,150 triangles, one 256 px page; docs/creature_models/gnoph_keh.md): heavy matted hoar-grey / dirty-white shaggy fur (matching
`foeBlows.ts` and glacial ice, clearly distinct from both the dark Shoggoth and the smooth white penguin; dark frost-rimed charcoal is
offered as an alternative in question 1), **no glowing eyes** (`MODEL_EYES.gnoph_keh = null`), one sharp weathered horn on its snout/brow
ridge, long ground-reaching upper arms, a middle pair of clawed grappling limbs at the lower ribs, and stout hind legs—walking on 4,
rushing on all 6, and rearing onto 2 for sweeps and howls. *(Alternative in question 1: strict *Polaris*-only 4-limbed long-armed
ape-thing without horn, distinct from `martense_degenerate` mainly by size and fur.)*

| Blow (built on) | Job | Numbers (proposed) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `gnoph_gore` (`bite`) | Quick close blow. | Power ~0.75, short lunge. | `horn` and cannibal `jaw`. | None. | None. | "the sharp horn of Gnoph-keh"; "cannibal". | **New own blow ¶.** |
| `gnoph_sweep` (`sweep`) | Wide close rake. | Power ~0.95, wide arc. | Reared on 2 hind legs; long `armR`. | None. | None. | "long-armed"; "walked sometimes on two legs". | **New own blow ¶.** |
| `gnoph_maul` → `_2` → `_3` (`combo` → `_2` → `_3`) | Three-beat close frenzy. | Powers ~0.60, ~0.60, ~1.10. | `armL`, `midArmR`, then both long arms down. | None. | None. | "many-limbed"; "long-armed, cannibal". | **New own blow ¶.** |
| `gnoph_rush` (`lunge`) | Gap-closing six-limb rush. | Power ~0.90, long lunge. | All 6 limbs sprinting low, `horn` ahead. | None. | None. | "sometimes on four, and sometimes on six". | **New own blow ¶.** |
| `gnoph_ice` (`projectile`) | From afar, on the body. | Power ~0.45, single jagged chunk. | `armR` scooping and heaving glacier ice. | `clawR`. | Hurled glacial ice chunk (no magic). | Invented, fitting: polar predator. | **New own blow ¶ (invented).** |
| `gnoph_howl` (`roar`) | From afar, on the mind. | Sanity ~0.40, windup ≥ 40. | Reared on 2 legs, `jaw` wide skyward. | `mouth`. | Pack-hunting glacial baying cry. | Invented, fitting: `pack_hunter`. | **New own blow ¶ (invented).** |

Read whole. Six opening blows (total physical power **5.35** vs 5.0 shared; covers all three `WAS` bases `sweep`, `bite`, `combo` and
leaves `SHARED_STILL`). `SEVER`: `head` (with `horn`), `armL`, `armR`, `midArmL`, `midArmR`, `legL`, `legR`.

**Invented, fitting (the author's rule of 2026-12-07).** Fur colour (hoar-grey/dirty white or frost-rimed charcoal), exact snout-horn
placement, 2/4/6-limb clip assignments, `gnoph_ice` (physical ice chunk), `gnoph_howl`, and blow/hurt/death staging.

**Words of the game that part from the tales** (reported, not changed): existing data contradicts itself three ways—`SPRITE_PROMPTS.md`
asks for "black fur" and "glowing white eyes" (4-limbed), `foeBlows.ts` calls it "the hairy white horror of the ice" with frost, and
`bestiaryNotes.ts` calls it "the hairy, many-limbed horror of the northern ice" (Arctic/Greenland in both tales, placed here in Antarctic
`mountains`).

## 32. The Elder Thing (`elder_thing`, *At the Mountains of Madness*, greater tier, `skirmisher`)

Where the data stands: `src/data/entities/greater.ts:14` (sprite `barrel`, palette `sea`, scale 2.8, five eyes, five tentacles, two
wings: capsule **2.38 m tall, 0.672 m radius**, `k = 1.253`; `skirmisher`, `cooldown: [70, 120]`, shared blows `tentacle_burst`, `sweep`,
`projectile`—**3.1** of power, in `SHARED_STILL`; health 520, poise 80, damage 22, speed 3.4, sanityAura 1.2, sanityDamage 5, 500 echoes,
`resist: ['blunt']`, `voice: 'piping'`; gore `S('ichor')`; `shotForms.ts:71`: `'pentastar'`; `foeBlows.ts:81`: `'glint', 'snap', 'frost',
[0xc5d8f0, 0x6dc7c4, 0x23572b], 'lash'`; sounds `s('penguin', 'click', 'bat', 'dieBreath', 0.55, 0.7, { tentacle_burst: 'whip' })`). Its
painted frames (`docs/SPRITE_PROMPTS.md:561`): "a grey-green barrel-shaped creature with a five-pointed starfish head at the top, five
tentacle arms, and muscular tendrils at the bottom" (**omits the wings entirely!**); its field note (`src/data/bestiaryNotes.ts:42`):
"Barrel-bodied, star-headed, with membranous wings and tubular feelers. Not our enemy by temperament: they built a world and were undone
by their own servants. Sometimes they are gentle."

### What the tale gives it

- **Dimensions and five-ridged barrel** (II): "Objects are eight feet long all over" (~2.44 m vs 2.38 m capsule); "Six-foot five-ridged
  barrel torso 3.5 feet central diameter, 1 foot end diameters. Dark grey, flexible, and infinitely tough."
- **Folding serrated wings** (II, VII): "Seven-foot membraneous wings of same colour, found folded, spread out of furrows between ridges.
  Wing framework tubular or glandular, of lighter grey, with orifices at wing tips. Spread wings have serrated edge" (II); murals depict
  "two or more sets of their fan-like folding wings" and "vast membranous wings" (VII).
- **Five crinoid arm-systems** (II): "five systems of light grey flexible arms or tentacles found tightly folded to torso but expansible
  to maximum length of over 3 feet. Like arms of primitive crinoid. Single stalks 3 inches diameter branch after 6 inches into five
  sub-stalks, each of which branches after 8 inches into five small, tapering tentacles or tendrils, giving each stalk a total of 25
  tentacles."
- **Starfish head and lower pseudofeet** (II): "blunt bulbous neck of lighter grey with gill-like suggestions holds yellowish five-pointed
  starfish-shaped apparent head covered with three-inch wiry cilia of various prismatic colours"; "three-inch flexible yellowish tubes
  projecting from each point" ending in a "glassy, red-irised globe, evidently an eye"; "Slit in exact centre of top probably breathing
  aperture"; "Five slightly longer reddish tubes" ending in tooth-lined "bell-shaped orifices ... Probable mouths"; below, a "greenish
  five-pointed starfish-arrangement" of "Tough, muscular arms 4 feet long" ending in a "greenish five-veined membraneous triangle 8 inches
  long and 6 wide at farther end. This is the paddle, fin, or pseudo-foot", plus "two-foot reddish tubes".
- **Blood, voice, gait and weapons** (III, VII, X, XI): "thick, dark-green fluid" / "noisome dark-green ichor" (`S('ichor')`); "musical
  piping notes covering a wide range" (`voice: 'piping'`); "their motion over land surfaces was a swift, assured matter" using the
  pseudofeet on land and wings for long flights; "intricate devices employing unknown principles of energy", "curious weapons of molecular
  disturbance" (VII), and "slaughtering with sharp weapons" (VII).

### The body the model will have

An eight-foot (~2.38 m) strictly pentaradial alien on **78 bones of our own** (standard enemy budget 5,000 / 2,500 / 1,150 triangles, one
256 px page, ≤ 128 bones; docs/creature_models/elder_thing.md): dark slate-grey five-ridged flexible barrel, bulbous light-grey gilled
neck, yellowish five-pointed starfish crown fringed with muted prismatic cilia, 5 glassy red-irised eye-stalks (wet glint, no glow), 5
reddish tooth-lined mouth-tubes, 5 branching light-grey crinoid arms, 5 dark sea-green muscular lower arms ending in five-veined
triangular paddles, and **five folding serrated dark-grey wings tucked into the five furrows—five bones per wing (25 wing bones total,
meeting the standing rule; question 2 offers 2 wings matching `sprite.wings: 2` as an alternative)**. Tripo HD supplies the organic
barrel/starfish/crinoid textures; code builds or enforces exact 72° five-fold radial symmetry wherever Tripo drifts off five. Question 3
offers a small geometric five-sided molecular-disturbance emitter carried at a ridge (recommended) vs unarmed discharge from the crinoid
tips.

| Blow (built on) | Job | Numbers (proposed) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `elder_whip` (`sweep`) | Quick close lash. | Power ~0.75. | Foremost 2 branching crinoid arms (`arm0`/`arm1`). | None. | None. | "five systems of light grey flexible arms ... expansible to maximum length of over 3 feet". | **New own blow ¶.** |
| `elder_radiate` (`tentacle_burst`) | Wide radial sweep. | Power ~1.05, wide arc. | All 5 crinoid arms lashing out as wings half-fan from furrows. | None. | None. | "fan-like folding wings"; 5 crinoid arm-systems. | **New own blow ¶.** |
| `elder_stride` → `_2` (`combo` → `combo_3`) | Swift advancing two-beat. | Powers ~0.60, ~0.95. | Low crinoid slash on a swift 5-paddle stride, then muscular lower-arm thrust. | None. | None. | "swift, assured matter"; "Tough, muscular arms 4 feet long". | **New own blow ¶.** |
| `elder_disturb` (`projectile`, `'pentastar'`) | From afar, on the body. | Power ~0.75, single five-pointed pulse. | Five-sided emitter raised by 2 crinoid arms (or converging crinoid tips: question 3). | `emitter` (or `tendril0`). | Five-pointed molecular-disturbance pulse (`'pentastar'`). | "curious weapons of molecular disturbance"; "intricate devices employing unknown principles of energy". | **New own blow ¶.** |
| `elder_pipe` (`roar`) | From afar, on the mind. | Sanity ~0.40, windup ≥ 40. | Starfish crown lifted, central aperture and wings flaring. | `breathe`. | Wide-ranged musical piping notes. | "musical piping notes covering a wide range". | **New own blow ¶.** |

Read whole. Five opening blows (total physical power **4.10** vs 3.1 shared, keeping `cooldown: [70, 120]`; covers all three `WAS` bases
`tentacle_burst`, `sweep`, `projectile` and leaves `SHARED_STILL`). `SEVER`: `head`, `arm0`..`arm4`, `wing0`..`wing4`, `foot0`..`foot4`.

**Invented, fitting (the author's rule of 2026-12-07).** The small five-sided emitter prop's shape (question 3), 5-branch visual
simplification of the 25-tendril crinoid fronds, and the coordinated five-paddle gait and blow/death staging.

**Words of the game that part from the tale** (reported, not changed): `SPRITE_PROMPTS.md:561` drops the wings completely and paints the
dark-grey torso "grey-green"; `greater.ts` sets `wings: 2` whereas the five-ridged body has five furrows and Ch. VII notes "two or more
sets of their fan-like folding wings".

## 33. The Shoggoth (`shoggoth`) and the Elder Shoggoth (`shoggoth#boss`, *At the Mountains of Madness*, greater `brute` / middle-band boss)

Where the data stands (`src/data/entities/greater.ts:20–28`):
- **Standard Shoggoth** (`shoggoth`, `brute`): sprite `blob`, palette `ichor`, scale 4.2, 12 eyes, `glow: 'green'`, `amorphous: true` ->
  capsule **2.94 m tall, 1.512 m radius** (`k = 1.547`, `sqrt(k) = 1.244`); shared blows `tentacle_burst`, `grab`, `slam`, `aoe_ring`
  (**5.5** of power, in `SHARED_STILL`); health 900, poise 160, damage 36, speed 3.6, sanityAura 2, sanityDamage 8, 900 echoes, `resist:
  ['slash', 'shot']`, `weak: ['fire']`, `voice: 'tekeli'`, gore `P('black')` (`split`); sounds `s('penguin', 'slime', 'gargle',
  'dieSlime', 0.95, 1.1, ...)`.
- **Elder Shoggoth** (`shoggoth#boss`, `bossVariant`): sprite scale 9, 16 eyes -> capsule **6.30 m tall, 3.24 m radius** (`k = 3.316`,
  `sqrt(k) = 1.821`); health 2000, poise 900, damage 60, 8000 echoes, `insightOnSight: 2`; band `'middle'` (`bossPunish.ts:42`), no
  `BOSS_STANDING` row (`standingBossDamage = 1`), no `bossCards.ts` epithet, no `epitaphs.ts` line, no `speechBosses.ts` lines, no
  `docs/BALANCE.md` row (standard for a `greater` `bossVariant`). Phase 1: `shoggoth_pseudopods` 2, `shoggoth_engulf` 1, `shoggoth_crush`
  1, `shoggoth_eyes` 1, `shoggoth_maw` 1 (`follow: shoggoth_maw_burst`), hook `darkness`. Phase 2 (<50%): `shoggoth_pseudopods` 2,
  `shoggoth_train` 2, `shoggoth_eyes` 1, `shoggoth_tekeli` 1, `shoggoth_ripple` 1, hook `darkness`. Fought in the Elder City's `abyss`
  (`dungeonsDeep.ts:42`: `wide: true` = 48 m × 48 m, `elder` kit = open roof; `hallLore.ts:81`: five five-lobed pillars and green glow
  `[0.52, 0.78, 0.44]`; `hallSetsEarth.ts:107`: black rock tunnel mouth at heart). Its field note (`bestiaryNotes.ts:43`): "A protoplasmic
  mass that makes eyes and mouths at will. They obeyed once. They remember obeying. They say one thing, over and over, and it is not a word
  you want to hear near."

### What the tale gives them

- **Protoplasmic mass and scale** (VII, VIII, XI): "normally shapeless entities composed of a viscous jelly which looked like an
  agglutination of bubbles, and each averaged about fifteen feet in diameter when a sphere" (VII); later specimens "grew to enormous size
  and singular intelligence" (VIII) and adapted "to land life" (VIII); the abyss survivor is "a terrible, indescribable thing vaster than
  any subway train—a shapeless congeries of protoplasmic bubbles, faintly self-luminous" (XI), a "nightmare, plastic column of fetid black
  iridescence" oozing "tightly onward through its fifteen-foot sinus, gathering unholy speed and driving before it a spiral, rethickening
  cloud of pallid abyss vapor" (XI), a "fetid, unglimpsed mountain of slime-spewing protoplasm" (XI).
- **Temporary eyes, mouths, pseudopods and voice** (VII, XI): "constantly shifting shape and volume—throwing out temporary developments or
  forming apparent organs of sight, hearing, and speech in imitation of their masters, either spontaneously or according to suggestion"
  (VII); "with myriads of temporary eyes forming and unforming as pustules of greenish light all over the tunnel-filling front that bore
  down on us" (XI); "sinister, wide-ranged piping—'Tekeli-li! Tekeli-li!'" (XI).
- **Slime and violence** (VII, XI): "freshly glistening and reflectively iridescent black slime" (XI); victims left in a "headless,
  slime-coated fashion" (VII), "mauled, compressed, twisted, and ruptured", torn by "hellish tearing or suction" and "sucked to a ghastly
  headlessness" (XI).

### The bodies the models will have

**Recommended (question 5): two separate models via §13's `bossVariant.model.asset`** (docs/creature_models/shoggoth.md):
- **`shoggoth.s7m`** (standard 2.94 m greater enemy): 5,000 / 2,500 / 1,150 triangles, 256 px page, ~52 bones (core + 6 stowed/extruded
  5-bone pseudopods + temporary front suction-maw + green eye-pustule clusters), morphs `quiver`, `quiver2`, `pustules`, `maw`, `rear`,
  `spread`.
- **`shoggoth_boss.s7m`** (Elder Shoggoth 6.30 m horror): 14,000 / 6,800 / 3,000 triangles (up to 20,000 if needed for colossal bubble
  detail), 1024 px page, ~116 bones (core + flank swells + 12 stowed/extruded 6-bone pseudopods + vast gaping suction-maw + dense green
  eye-pustule clusters), adding the `train` horizontal-column morph for `shoggoth_train`.

**Construction choice (question 6):** Tripo HD organic bubble-core + code-built pseudopods and morphs (*recommended*, matching the Dunwich
Horror's visual richness) vs wholly code-built `soft` SDF/metaball bubble congeries (cleaner procedural morphs, zero Tripo calls). On
both bodies, **greenish self-luminous eye-pustules** are explicitly warranted by the tale (*"faintly self-luminous, and with myriads of
temporary eyes forming and unforming as pustules of greenish light"*).

### Standard Shoggoth (`shoggoth`, proposed §10 moveset)

| Blow (built on) | Job | Numbers (proposed) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `shog_lash` → `_2` (`tentacle_burst` → `sweep`) | Quick 2-beat pseudopod sweep. | Powers ~0.65, ~0.75. | Extruded `pod0`..`pod5` sweeping right then back. | None. | None. | "throwing out temporary developments". | **New own blow ¶.** |
| `shog_engulf` (`grab`) | Heavy close unblockable. | Power ~1.20. | Front pseudopods folding prey into temporary `maw`. | None. | None. | "hellish tearing or suction"; "sucked to a ghastly headlessness". | **New own blow ¶.** |
| `shog_slam` (`slam`) | Heavy crushing drop. | Power ~1.25. | Whole `mass` rearing (`rear`) and crashing down. | None. | None. | "mauled, compressed, twisted, and ruptured". | **New own blow ¶.** |
| `shog_pustules` (`aoe_ring`, `tight: true`) | Close all-round rupture. | Power ~1.00. | Swollen glowing `eyes` (`pustules`) bursting outward. | None. | None. | "myriads of temporary eyes forming and unforming as pustules of greenish light". | **New own blow ¶.** |
| `shog_slime` (`spit`) | From afar, on the body. | Power ~0.60 + black slime pool. | Temporary `maw` spewing black oil arc. | `gullet`. | Black iridescent slime pool. | "slime-spewing protoplasm"; "iridescent black slime". | **New own blow ¶.** |
| `shog_pipe` (`roar`) | From afar, on the mind. | Sanity ~0.45, windup ≥ 40. | Rippling vocal folds piping `"Tekeli-li!"`. | `gullet`. | Mocking wide-ranged piping. | "sinister, wide-ranged piping—'Tekeli-li! Tekeli-li!'" | **New own blow ¶.** |

Read whole. Six opening blows (total physical power **5.45** vs 5.5 shared; covers all four `WAS` bases `tentacle_burst`, `grab`, `slam`,
`aoe_ring`, adds two ranged threats, and leaves `SHARED_STILL`).

### Elder Shoggoth (`shoggoth#boss`, §9 review — `src/data/bossMovesDream.ts`)

All compiled volumes below come from `compileAttack` at `blob` scale 9 (`height 6.30 m, radius 3.24 m, k = 3.316, sqrt(k) = 1.821`,
middle-band damage 60):

| Blow (built on) | Job | Compiled numbers (`bossMovesDream.ts`) | Performer | Origin | Cause | Tale | Verdict |
|---|---|---|---|---|---|---|---|
| `shoggoth_pseudopods` (`tentacle_burst`: "Pseudopods shoot out of it all round") | Wide sweep; 2 in both phases. | W38[26]/A12/R42, p1.2 (72 dmg), arc 100..-100, **compiled `reach 7.96 m, r 2.32 m`** (5.64–10.28 m: 2.4 m dead zone outside 3.24 m hull!). | Extruded `pod0`..`pod11` whipping through the arc. | None. | None. | "throwing out temporary developments". | **Reshape ¶** (tighten `reach` or `tight: true` so 4–5 m pseudopods cover from hull outward): question 7. |
| `shoggoth_engulf` (`grab`: "It engulfs what it reaches") | Close unblockable punish; 1, phase 1. | W40[32]/A6/R46, p1.4 (84 dmg), `reach 4.64 m, r 2.98 m` (1.66–7.62 m). | Front folds and `pod0`..`pod5` enveloping around gaping `maw`. | None. | None. | "hellish tearing or suction"; "sucked to a ghastly headlessness". | **Keep.** |
| `shoggoth_crush` (`slam`: "It rears and falls on you") | Heavy slam; 1, phase 1. | W41[36]/A5/R47, p1.6 (96 dmg), **`reach 5.31 m, r 3.98 m`** (outer edge 9.28 m vs 6.3 m tall mass). | Whole `mass` rearing (`rear`) and smashing forward onto stone. | None. | None. | "mauled, compressed, twisted, and ruptured". | **Reshape, lightly ¶** (tighten `radius` or `tight: true` so slam matches falling 6.3 m bulk): question 7. |
| `shoggoth_eyes` (`aoe_ring`: "Eyes and mouths bubble out of it all round") | All-round ring; 1 in both phases. | W39[30]/A6/R44, p1.3 (78 dmg), **`reach 0, r 11.27 m`** (**22.5 m across**—8 m of empty air past 3.24 m hull!). | Swelling green `eyes` (`pustules` morph) rupturing in a slime burst. | None. | None. | "myriads of temporary eyes forming and unforming as pustules of greenish light". | **Reshape ¶ (strongly recommended)**: add `tight: true` (`r` 11.27 m → ~6.19 m): question 7. |
| `shoggoth_maw` → `shoggoth_maw_burst` (`vortex` → `vortex_burst`: "It draws you toward a mouth it has made") | Pull into close burst; 1, phase 1. | W30/A46/R1, pull speed 3 over 33.16 m → W12/A6/R51, p1.5 (90 dmg), already `tight: true`, `r 6.92 m`. | Front face collapsing inward (`maw` morph) to suck prey in, then snapping/bursting outward. | `gullet`. | Temporary suction-gullet. | "forming apparent organs"; "hellish tearing or suction". | **Keep.** |
| `shoggoth_train` (`charge`: "It comes down the tunnel like a train, filling it") | Heavy rushing charge; 2, phase 2. | W49[40]/A24/R46, p1.5 (90 dmg), `reach 3.98 m, r 3.98 m`, **`lunge 21.85 m`** (43.7 m/s over 30 frames). | Whole `mass` elongating horizontally (`train` morph) barreling forward through abyss vapour. | `front`. | Tunnel-filling protoplasmic surge. | "vaster than any subway train"; "gathering unholy speed and driving before it a spiral, rethickening cloud of pallid abyss vapor". | **Keep** (flag 21.85 m / 43.7 m/s lunge in 48 m hall: question 7). |
| `shoggoth_tekeli` (`roar`: '"Tekeli-li!": the piping takes the mind') | Mind roar; 1, phase 2. | W20/A20/R40, sanity 8, range 39.79 m. | Rippling temporary vocal folds in `maw`, green eyes flaring. | `gullet`. | Mocking wide-ranged piping. | "sinister, wide-ranged piping—'Tekeli-li! Tekeli-li!'" | **Keep.** |
| `shoggoth_ripple` (`quake`: "A quick ripple runs out through its mass and the floor") | Ground shockwave; 1, phase 2. | W34/A1/R48, p1.1 (66 dmg), wave speed 16.39 m/s, width 1.46 m, reach 21.85 m. | Mass lifts (`rear`) and drops flat onto the stone (`skirt`). | `skirt`. | Shock-ripple of viscous mass and floor. | "slithering over the glistening floor"; "constantly shifting shape and volume". | **Keep.** |
| hook `darkness` (both phases) | Perpetual subterranean dark. | Both phases. | The abyss beneath the ice; only lantern and green eye-pustules break the dark. | | | "perpetual blackness"; "faintly self-luminous". | **Keep.** |

Read whole. Every single blow of the Elder Shoggoth is straight out of Lovecraft's climax in Ch. XI—zero replaces, zero cuts. Three
hit-volume reshapes ¶ fix the `scale: 9` linear-inflation overflow (`shoggoth_eyes` at 11.27 m radius, `shoggoth_pseudopods`'s dead zone
and 10.28 m edge, and `shoggoth_crush`'s 9.28 m edge) so every hit sphere sits squarely on the extruded protoplasmic body.

**Arrival, phase and fall.** `arrive` (`cutscenesRest.ts:152`): `"Tekeli-li! Tekeli-li!"` in total black, then the fade clears as green
eye-pustules flare open and the wall of bubbles surges forward (*"The tunnel is moving."*). `phase` (50%): rears, erupts with new green
eye-pustules, pipes loud, and compresses into its `train` posture. `death` (`bossDeathsWaking.ts:9`): `order: 'cells', motion: 'spread'`,
green eyes burst out, black bubbles and slime stream down, and the `spread` morph flattens it across its 2.2 m black scar.

**Invented, fitting (the author's rule of 2026-12-07).** The 6/12 stowed-and-extruded pseudopod count, the ribbed temporary front
suction-maw geometry, the standard Shoggoth's `shog_slime` spit pool, and the exact blow/hurt/stagger/spread motion staging.

**Words of the game that part from the tale** (reported, not changed): none of substance—the bestiary note, arrival cutscene, death
lore, sound kit and all nine boss blows track *At the Mountains of Madness* closely. (Reported for awareness: as a `greater` `bossVariant`,
`shoggoth#boss` has no `bossCards.ts` epithet, `epitaphs.ts` line, `BOSS_STANDING` row or `BALANCE.md` row.)

**Reworked (2026-12-19, the author: "should consistently resemble a gelatinous mass … the existing tentacles should be modified to
appear more natural, dynamic, and varied")**: the Elder Shoggoth's foot is planted and spreads while its top heaves and lags as
jelly; its twelve pods are each a Tripo tentacle of its own length, girth and folds, writhing, out at rest or budding; its eyes are
of many sizes and five toothed mouths open in it (docs/creature_models/shoggoth.md, Rework). Its capsule, its blows and its numbers
are unchanged; the standard Shoggoth is as it was.

## For the author to decide (Phase 13)

**The Gnoph-keh** (docs/creature_models/gnoph_keh.md)

1. **Body count, horn and fur colour.** *Recommended*: the fused Lovecraftian reading (already reflected in `bestiaryNotes.ts`'s *"hairy,
   many-limbed horror"*): **six-limbed** (shifting across 2, 4 and 6 limbs by clip) with a **single sharp horn** on the snout/brow, in
   **weathered hoar-grey / dirty off-white shaggy polar fur** (matching `foeBlows.ts` and distinct from both dark shoggoths and the smooth
   white penguin), with **no eye glow** (`MODEL_EYES.gnoph_keh = null`). *Alternatives*: (a) keep six-limbed horned body in frost-rimed
   **dark charcoal fur** (closer to `palette: 'charcoal'`); or (b) strict *Polaris*-only **four-limbed, hornless** long-armed ape-thing.

**The Elder Thing** (docs/creature_models/elder_thing.md)

2. **Five folding wings vs two wings.** *Recommended*: **five** folding serrated dark-grey membranous wings tucked into the five vertical
   furrows between ridges, **five bones per wing** (25 wing bones total, ~78 bones overall, within the 128 standard-enemy cap; honours the
   five-fold anatomy and Ch. VII's *"two or more sets of their fan-like folding wings"*). *Alternative*: **two** opposing wings (10 wing
   bones, ~63 bones overall) matching `sprite.wings: 2`.
3. **Molecular-disturbance emitter.** *Recommended*: a small geometric five-sided metallic emitter tucked against one ridge at rest and
   raised by two crinoid arms for `elder_disturb` (`'pentastar'`), honouring *"curious weapons of molecular disturbance"*. *Alternative*:
   unarmed energy discharge directly from converging crinoid tips.

**The Blind Albino Penguin** (docs/creature_models/albino_penguin.md)

4. **Harmless `attacks: []` and webbed footfalls.** *Recommended*: keep `attacks: []` (the harmless exception in `tests/foesStrike.test.ts`
   `MIND_ONLY`, honouring *"singularly peaceful"*), give it **no eyeballs/no glow** (atrophied pale skin slits only), and add an `OWN_STEP`
   footfall entry in `creatureSteps.ts` so its waddling webbed feet are heard on snow and stone (instead of gliding silently under
   `FEET.cone = null`). *Alternative*: leave `albino_penguin` silent under `FEET.cone = null`.

**The Shoggoth & Elder Shoggoth** (docs/creature_models/shoggoth.md)

5. **Two separate models vs one scaled model.** *Recommended*: **two separate models** via §13's `bossVariant.model.asset`—`shoggoth.s7m`
   (standard enemy 2.94 m, 5,000 / 2,500 / 1,150 tris, 256 px page, ~52 bones) and `shoggoth_boss.s7m` (Elder Shoggoth 6.30 m,
   14,000 / 6,800 / 3,000 tris, 1024 px page, ~116 bones, adding the `train` morph and 12 pseudopods). *Alternative*: one shared model
   scaled up 2.14× for the boss (stretches a 256 px page across a 6.3 m colossus and prevents boss-only morphs/geometry).
6. **Construction: Tripo HD bubble-core + code pseudopods/morphs vs wholly code-built `soft` SDF mass.** *Recommended*: **Tripo HD
   organic bubble-core + code-built pseudopods and morphs** (like the Dunwich Horror, for rich irregular protoplasmic folds and wet
   iridescent bubble detail). *Alternative*: **wholly code-built `soft` SDF/metaball bubble congeries** (zero Tripo generations,
   mathematically clean morphs, simpler silhouette). Both keep faintly self-luminous greenish eye-pustules (explicitly in the tale).
7. **Elder Shoggoth blow geometry reshapes ¶ (`src/data/bossMovesDream.ts`).** Zero replaces, zero cuts. *Recommended*:
   - **`shoggoth_eyes` ¶ (strongly recommended)**: add `tight: true` so the ring drops from **11.27 m** (22.5 m across—8 m of empty air) to
     ~**6.19 m**.
   - **`shoggoth_pseudopods` ¶**: tighten `reach` (or `tight: true`) to close the 2.4 m dead zone outside the 3.24 m hull and bring the
     10.28 m outer edge to ~7–8 m (4–5 m extruded pseudopods).
   - **`shoggoth_crush` ¶**: lightly tighten `radius` (or `tight: true`) so the 9.28 m slam outer edge matches the falling 6.3 m bulk.
   - **`shoggoth_train` (note)**: currently lunges **21.85 m** in 30 frames (43.7 m/s) across the 48 m `abyss` hall—keep as is (dramatic
     subway-train rush) or trim `lunge` slightly if desired?

**Movesets, Tripo and build order**

8. **Standard enemies' new §10 movesets ¶.** Adopt the proposed own movesets leaving `SHARED_STILL`: `gnoph_keh` (6 opening blows, 5.35
   power vs 5.0 shared), `elder_thing` (5 opening blows, 4.10 power vs 3.1 shared, keeping `cooldown: [70, 120]`), and standard `shoggoth`
   (6 opening blows, 5.45 power vs 5.5 shared).
9. **Tripo AI prompts and generation plan.** *Recommended*: Tripo HD (`v3.5-20261108`, unrigged on skeletons of our own, up to 5
   generations per body) for all four creatures (`albino_penguin`, `gnoph_keh`, `elder_thing` [symmetrising strict 5-fold wings/limbs in
   code if Tripo drifts], and `shoggoth` + `shoggoth_boss` if Option A is chosen in question 6), using the exact prompts and unique keys
   (`s13-<id>-a1-<date>` to `a5`, and `b1` to `b5` for `shoggoth_boss`) in their sheets.
10. **Proposed two-part build.** *Recommended*: **Phase 13a** (`albino_penguin`, `gnoph_keh`, `elder_thing`), then **Phase 13b**
    (`shoggoth` and `shoggoth_boss`, plus `bossVariant.model.asset` wiring if not already exercised).

## Decided (2026-12-16, Phase 13)

The author's answer to "For the author to decide (Phase 13)": **"go as recommended"** (every recommendation 1–10 adopted as written; no
overturns; **marked ¶ are every blow change**). Built in two parts: **Phase 13a** (`albino_penguin`, `gnoph_keh`, `elder_thing`) and
**Phase 13b** (`shoggoth` and `shoggoth_boss`).

1. **Gnoph-keh**: six-limbed (2/4/6-limb gaits) with a single sharp horn on the snout/brow, weathered hoar-grey / dirty off-white shaggy
   polar fur, no eye glow (`MODEL_EYES.gnoph_keh = null`), as recommended.
2. **Elder Thing wings**: five folding serrated dark-grey membranous wings tucked into the five barrel furrows, five bones per wing (25
   wing bones total, ~78 bones overall ≤ 128 cap), as recommended.
3. **Elder Thing emitter**: small geometric five-sided metallic molecular-disturbance emitter carried at one ridge and raised by two
   crinoid arms for `elder_disturb` (`'pentastar'`), as recommended.
4. **Blind Albino Penguin**: keep harmless `attacks: []`, atrophied pale eye-slits only (no eyeballs, no glow,
   `MODEL_EYES.albino_penguin = null`), and add an `OWN_STEP` footfall entry in `src/data/creatureSteps.ts` so its webbed waddle is heard,
   as recommended.
5. **Shoggoth assets**: two separate models via §13's `bossVariant.model.asset`—`shoggoth.s7m` (standard 2.94 m, 5,000 / 2,500 / 1,150
   tris, 256 px page) and `shoggoth_boss.s7m` (Elder Shoggoth 6.30 m, 14,000 / 6,800 / 3,000 tris, 1024 px page, 12 pseudopods, `train`
   morph), as recommended.
6. **Shoggoth construction**: Tripo HD organic bubble-core + code-built pseudopods and morphs (like the Dunwich Horror), keeping faintly
   self-luminous greenish eye-pustules, as recommended.
7. **Elder Shoggoth blow reshapes ¶** (`src/data/bossMovesDream.ts`): zero replaces, zero cuts; `shoggoth_eyes` given `tight: true`
   (11.27 m → ~6.19 m), `shoggoth_pseudopods` reach tightened (closing the 2.4 m dead zone outside the 3.24 m hull), `shoggoth_crush`
   lightly tightened to match the falling 6.3 m bulk, and `shoggoth_train` kept as is, as recommended.
8. **Standard enemies' §10 movesets ¶**: adopt the proposed sets leaving `SHARED_STILL`—`gnoph_keh` (5.35 vs 5.0), `elder_thing` (4.10
   vs 3.1, keeping `cooldown: [70, 120]`), and standard `shoggoth` (5.45 vs 5.5), as recommended.
9. **Tripo AI**: Tripo HD (`v3.5-20261108`, unrigged on skeletons of our own, up to 5 generations per body) for all five bodies using the
   sheets' exact prompts and unique keys (`s13-<id>-a1-<date>` to `a5`, and `b1` to `b5` for `shoggoth_boss`), with code-enforced 5-fold
   symmetry on `elder_thing` if Tripo drifts, as recommended.
10. **Build split**: **Phase 13a** (`albino_penguin`, `gnoph_keh`, `elder_thing`), then **Phase 13b** (`shoggoth` and `shoggoth_boss`),
    as recommended.

## Quotations and sources (Phase 13)

Each quotation of §§30–33 and the four Phase 13 sheets, short, with the page it was read from on 2026-12-16.

### *At the Mountains of Madness* (*Astounding Stories*, Feb.–Apr. 1936) — `albino_penguin`, `elder_thing`, `shoggoth`

Source: `https://www.gutenberg.org/files/70652/70652-h/70652-h.htm` (Project Gutenberg eBook #70652) and
`https://aetherealengineer.com/2021/07/26/at-the-mountains-of-madness-by-h-p-lovecraft/` (Ch. II Lake dissection report)

- "Objects are eight feet long all over. Six-foot five-ridged barrel torso 3.5 feet central diameter, 1 foot end diameters. Dark grey,
  flexible, and infinitely tough." (Ch. II)
- "Seven-foot membraneous wings of same colour, found folded, spread out of furrows between ridges. Wing framework tubular or glandular,
  of lighter grey, with orifices at wing tips. Spread wings have serrated edge." (Ch. II)
- "five systems of light grey flexible arms or tentacles found tightly folded to torso but expansible to maximum length of over 3 feet.
  Like arms of primitive crinoid. Single stalks 3 inches diameter branch after 6 inches into five sub-stalks, each of which branches after
  8 inches into five small, tapering tentacles or tendrils, giving each stalk a total of 25 tentacles." (Ch. II)
- "blunt bulbous neck of lighter grey with gill-like suggestions holds yellowish five-pointed starfish-shaped apparent head covered with
  three-inch wiry cilia of various prismatic colours." (Ch. II)
- "three-inch flexible yellowish tubes projecting from each point"; "glassy, red-irised globe, evidently an eye"; "Slit in exact centre of
  top probably breathing aperture"; "Five slightly longer reddish tubes"; "bell-shaped orifices 2 inches maximum diameter and lined with
  sharp white tooth-like projections. Probable mouths." (Ch. II)
- "greenish five-pointed starfish-arrangement"; "Tough, muscular arms 4 feet long"; "greenish five-veined membraneous triangle 8 inches
  long and 6 wide at farther end. This is the paddle, fin, or pseudo-foot"; "two-foot reddish tubes" (Ch. II)
- "thick, dark-green fluid"; "noisome dark-green ichor" (Ch. III, X)

Source: `https://www.literature.org/authors/lovecraft-h-p/at-the-mountains-of-madness/chapter-07.html` (Ch. VII)

- "two or more sets of their fan-like folding wings"; "vast membranous wings"
- "musical piping notes covering a wide range"
- "their motion over land surfaces was a swift, assured matter"; "On land they locally used the pseudofeet, but now and then flew to great
  heights or over long distances with their wings"
- "intricate devices employing unknown principles of energy"; "curious weapons of molecular disturbance"; "slaughtering with sharp weapons"
- "normally shapeless entities composed of a viscous jelly which looked like an agglutination of bubbles, and each averaged about fifteen
  feet in diameter when a sphere. They had, however, a constantly shifting shape and volume—throwing out temporary developments or forming
  apparent organs of sight, hearing, and speech in imitation of their masters, either spontaneously or according to suggestion."
- "headless, slime-coated fashion in which the Shoggoths typically left their slain victims"

Source: `https://www.literature.org/authors/lovecraft-h-p/at-the-mountains-of-madness/chapter-08.html` (Ch. VIII)

- "All the birds had flown away, save only the great, grotesque penguins."
- "The newly bred Shoggoths grew to enormous size and singular intelligence"; "adapt some of the amorphous and curiously cold-resistant
  Shoggoths to land life"

Source: `https://www.yankeeclassic.com/miskatonic/library/stacks/literature/lovecraft/novels/atthemou10.htm` (Ch. X)

- "This white, waddling thing was fully six feet high"; "raucous squawking of a penguin"
- "only a penguin—albeit of a huge, unknown species larger than the greatest of the known king penguins, and monstrous in its combined
  albinism and virtual eyelessness"
- "eyeless albinos of the same unknown and gigantic species"; "perpetual blackness had destroyed their pigmentation and atrophied their
  eyes to mere useless slits"
- "indifferent and unheeding"; "manifest indifference of the trio to our presence"; "occasional penguin tracks"

Source: `https://www.yankeeclassic.com/miskatonic/library/stacks/literature/lovecraft/novels/atthemou11.htm` (Ch. XI)

- "Penguins, attacked in a body, retaliate savagely with their beaks"; "the huge birds we had seen appeared to be singularly peaceful";
  "squawking and screaming and displaying signs of a panic"
- "Scientists to the last... whatever they had been, they were men!"
- "a terrible, indescribable thing vaster than any subway train—a shapeless congeries of protoplasmic bubbles, faintly self-luminous, and
  with myriads of temporary eyes forming and unforming as pustules of greenish light all over the tunnel-filling front that bore down on
  us, crushing the frantic penguins and slithering over the glistening floor that it and its kind had swept so evilly free of all litter"
- "nightmare, plastic column of fetid black iridescence oozed tightly onward through its fifteen-foot sinus, gathering unholy speed and
  driving before it a spiral, rethickening cloud of pallid abyss vapor"
- "sinister, wide-ranged piping—'Tekeli-li! Tekeli-li!'"
- "freshly glistening and reflectively iridescent black slime"; "mauled, compressed, twisted, and ruptured"; "hellish tearing or suction";
  "sucked to a ghastly headlessness"; "fetid, unglimpsed mountain of slime-spewing protoplasm"

### "Polaris" (*The Philosopher*, Dec. 1920; *Weird Tales*, Dec. 1937) — `gnoph_keh`

Source: `https://en.wikisource.org/wiki/Weird_Tales/Volume_30/Issue_6/Polaris`

- "the hairy, long-armed, cannibal Gnophkehs that stood in their way"
- "the advance of the great ice sheet"

### "The Horror in the Museum" (*Weird Tales*, July 1933, H. P. Lovecraft for Hazel Heald) — `gnoph_keh`

Source: `https://www.hplovecraft.com/writings/texts/fiction/hm.aspx` and `https://en.wikisource.org/wiki/The_Horror_in_the_Museum`

- "A small bulge in the canvas far to the right suggested the sharp horn of Gnoph-keh, the hairy myth-thing of the Greenland ice, that
  walked sometimes on two legs, sometimes on four, and sometimes on six."



# Phase 14 on paper: Pnakotus (2026-12-17)

Phase 13 completed all inhabitants of the Mountains of Madness (`albino_penguin`, `gnoph_keh`, `elder_thing`, `shoggoth`, `shoggoth_boss`).
Following §15 journey order (`src/data/regions.ts:101`, `src/data/journey.ts`), the next realm is **Pnakotus** (`pnakotus`, Great Sandy Desert /
the Archives of the Great Race). Tables and sheets only: no model, no clip, no code, no Tripo generation until the author decides.

**Who is met in Pnakotus.** Searched: the realm's spawn table (`src/data/regions.ts:101`, `pnakotus`, sand/gravel biome: `yithian` 2,
`flying_polyp` 1, `nameless_city_reptile` 3, `hybrid_mummy` 2; boss `flying_polyp`), its sites (`src/data/sites.ts:140`: Elder Sign
`"Great Sandy Desert Camp"`; open-sky arena `colossus_pyramids` -> `THE TEMENOS OF THE SPHINX`, `arenaHousesEarth.ts:50`, `26 m` radius,
`11 m` ashlar walls; gate `pnakotus_gate`, `"Expedition Crates (to Miskatonic)"`; dungeon `archives`), its places (`src/data/poisBeyond.ts:23-34`:
Archive of Cylinders [`yithian`, `hybrid_mummy`], Basalt Trapdoor, Nameless City's Low Doors [`nameless_city_reptile`, `hybrid_mummy`],
Crawlway Maze [`nameless_city_reptile`, `hybrid_mummy`], Mummies' Rest [`hybrid_mummy`, `nameless_city_reptile`], Polyps' Pit
[`flying_polyp`, `yithian`]), its monuments (`src/data/monumentsDeep.ts:21-27`: Vaulted Hall of the Great Race [`yithian`, `hybrid_mummy`],
Watchers' Platform [`nameless_city_reptile`, `hybrid_mummy`], Avenue of the Crawling Kings [`nameless_city_reptile`, `hybrid_mummy`]), its
wanderers (`src/data/wanderers.ts:28`: `reptile_patrol`, `nameless_city_reptile` 2–3), its dungeon (`src/data/dungeonsDeep.ts:50-68`,
`archives`, kit `basalt` in `src/data/kits.ts:50` -> **`roof: 'vault'` at `6.0 m`** ceiling!: `annex` [`nameless_city_reptile`], `reading`
[ally `yithian_archivist`], `shelves` [`nameless_city_reptile` ×2], `catalogue` [`yithian`], `machines` [`yithian`, `hybrid_mummy`], `gallery`
[lurk `nameless_city_reptile`], `trapdoor` [`flying_polyp`], `shaft`/`basalt` [`hybrid_mummy`], `down` [`yithian`], `deep`/`sill`
[`nameless_city_reptile`], and **`vault`** [`wide: true`, `boss: ['flying_polyp'], variant: 'boss'`]), and every entity whose `regions` names
`'pnakotus'`.

- **Already modelled**: none (0 of 5 hostile creatures have `.s7m` files).
- **Five hostile creatures to make** (six `.s7m` files with the recommended two-asset split for `flying_polyp` & `flying_polyp_boss`):
  1. the Nameless City Reptile (`nameless_city_reptile`, lesser `ambusher`, §34, `docs/creature_models/nameless_city_reptile.md`);
  2. the Hybrid Mummy (`hybrid_mummy`, lesser `brute`, §35, `docs/creature_models/hybrid_mummy.md`);
  3. the Yithian (`yithian`, greater `caster`, §36, `docs/creature_models/yithian.md`);
  4. the Flying Polyp (`flying_polyp`, greater `invisible_stalker`) & **Polyp Swarm** (`flying_polyp#boss`, dungeon horror in `archives`'s
     6 m basalt `vault`, §37, `docs/creature_models/flying_polyp.md`);
  5. **The Colossus Beneath the Pyramids** (`colossus_pyramids`, 14 m named colossus in `THE TEMENOS OF THE SPHINX`, §38,
     `docs/creature_models/colossus_pyramids.md`).
- **Deferred ally** (§15: allies last): `yithian_archivist` (`src/data/entities/allies.ts:43`) will share `yithian`'s cone anatomy in the
  final allies phase.
- **Proposed two-part build** (question 10): **Phase 14a** (`nameless_city_reptile`, `hybrid_mummy`, `yithian` — three standard-budget bodies)
  then **Phase 14b** (`flying_polyp`, `flying_polyp_boss`, `colossus_pyramids` — horrors & 14 m colossus).

**The tales.** Read on 2026-12-17 across *The Nameless City* (Nov. 1921), *Imprisoned with the Pharaohs* / *Under the Pyramids* (May–July
1924, Lovecraft & Houdini), and *The Shadow out of Time* (June 1936). Standing rules hold: lore outweighs sprite; invent only where the
tale is silent and record under "Invented, fitting"; frightening, never cute; hitboxes match body reach.

## 34. The Nameless City Reptile (`nameless_city_reptile`, *The Nameless City*, lesser tier, `ambusher`)

Where the data stands: `src/data/entities/lesser.ts:157` (`quadruped`, `sand`, `scale: 1.8`, `eyes: 2` -> capsule **0.990 m tall, 0.540 m
radius**, `sizeFactor = 1.0`; `ambusher`, `HEAVY_STANDS` in `tests/standardFoes.test.ts:24`, shared blows `bite`, `lunge`, `combo` — **5.3**
total physical power, in `SHARED_STILL`; health 200, poise 42, damage 26, speed 3.6, sanityAura 0.4, sanityDamage 3, 90 echoes; gore
`S('red')`; `foeBlows.ts:118`: `'jaws', 'drag', 'dust'`; `sounds: s('rattle', 'hiss', 'squeal', 'dieBreath', 0.7, 0.8)`). Its painted frames
(`docs/SPRITE_PROMPTS.md:1815`): "a squat tan, toad-like reptile with a wide mouth, hunched on four legs"; its field note
(`bestiaryNotes.ts:33`): *"A crawling thing of the Nameless City, scaly, patient, as old as the desert. It lies in the low passages and moves
only when you have gone in too far to turn."*

### What the tale gives it

- **Body & forehands**: *"body lines suggesting sometimes the crocodile, sometimes the seal... In size they approximated a small man, and
  their fore legs bore delicate and evidently flexible feet curiously like human hands and fingers."*
- **Head**: *"colossal and protuberant a forehead, yet the horns and the noselessness and the alligator-like jaw placed the things outside all
  established categories"* (echoing cat, bullfrog, Satyr, human).
- **Attire & rush**: *"most of them were gorgeously enrobed in the costliest of fabrics, and lavishly laden with ornaments of gold, jewels,
  and unknown shining metals"*; pouring out as *"a nightmare horde of rushing devils; hate distorted, grotesquely panoplied"*.

### The body & proposed §10 blows (docs/creature_models/nameless_city_reptile.md)

Unrigged Tripo HD on **42 bones of our own** (standard **5,000 / 2,500 / 1,150 tris**, **256 px page**): low sinuous crocodile-seal torso
(`0.990 m` capsule), bulging horned noseless brow with alligator `jaw`, delicate five-fingered human-like forehands, tattered royal
desert fabrics & tarnished gold/lapis ornaments (`CLOTH`, optional in question 1), unlit amber slit-pupil reptile eyes
(`MODEL_EYES.nameless_city_reptile = null`). Five opening §10 blows ¶ (5.35 total physical power vs 5.30 shared, leaving `SHARED_STILL`):
`nameless_snap` (`bite` ~0.85), `nameless_rush` (`lunge` ~1.20), `nameless_rend -> _2 -> _3` (`combo -> _2 -> _3` ~0.70 / 0.70 / 1.35),
`nameless_shard` (`projectile` ~0.55 — physical sandstone shard hurled by its human-like forehand), `nameless_hiss` (`roar`, sanity ~0.45,
windup ≥ 40). `SEVER`: `head`, `armL`, `armR`, `legL`, `legR`, `tail`.

## 35. The Hybrid Mummy (`hybrid_mummy`, *Imprisoned with the Pharaohs*, lesser tier, `brute`)

Where the data stands: `src/data/entities/lesser.ts:163` (`humanoid`, `sand`, `scale: 2.2`, `eyes: 2` -> capsule **1.980 m tall, 0.396 m
radius**, `k = 1.042`; `brute`, shared blows `slam`, `grab` — **3.0** total physical power, in `SHARED_STILL`; health 260, poise 46,
damage 26, speed 2.6, `weak: ['fire']`, sanityAura 0.4, sanityDamage 2, 100 echoes; gore `C('dust')`; `foeBlows.ts:119`: `'ripple', 'settle',
'dust'`; `sounds: s('zombie', 'groan', 'hurtMan', 'dieMan', 0.65, 0.75)`). Sprite (`SPRITE_PROMPTS.md:1293`): *"a mummy in brown-striped
bandages with a dark crocodile-like head"*.

### What the tale gives it

- **Composite construction**: *"composite mummies made by the artificial union of human trunks and limbs with the heads of animals in
  imitation of the elder gods"* (*"consecrated bulls, cats, ibises, crocodiles, and the like"*).

### The body & proposed §10 blows (docs/creature_models/hybrid_mummy.md)

Unrigged Tripo HD on **38 bones of our own** (standard **5,000 / 2,500 / 1,150 tris**, **256 px page**): tall linen-wrapped human trunk and
limbs stitched via black bitumen resin and cracked gold collar plates to a **desiccated mummified crocodile head** with hinged `jaw`
(alternative ibis/bull head in question 2), frayed trailing linen (`CLOTH`), sunken empty pitch eye sockets (`MODEL_EYES.hybrid_mummy = null`),
tomb dust gore (`C('dust')`). Six opening §10 blows ¶ (raising 3.0 shared -> **4.10** total physical power, leaving `SHARED_STILL`):
`mummy_slam` (`slam` ~1.25), `mummy_grab` (`grab` ~1.10 unblockable), `mummy_snap` (`bite` ~0.75), `mummy_swipe` (`sweep` ~0.60),
`mummy_urn` (`spit` ~0.40 — hurled clay funerary jar bursting into tomb dust), `mummy_groan` (`roar`, sanity ~0.50, windup ≥ 40). `SEVER`:
`head`, `armL`, `armR`, `legL`, `legR`.

## 36. The Yithian (`yithian`, *The Shadow out of Time*, greater tier, `caster`)

Where the data stands: `src/data/entities/greater.ts:37` (`cone`, `bone`, `scale: 3.4`, `eyes: 3` -> capsule **3.230 m tall, 0.884 m radius**,
`k = 1.700`, `sqrt(k) = 1.304`; `caster`, `FEET.cone = null`, shared blows `projectile`, `beam`, `sweep` — **3.3** total physical power, in
`SHARED_STILL`; health 600, poise 90, damage 28, speed 2.6, sanityAura 1.0, sanityDamage 4, 600 echoes; gore `S('pale')`; `shotForms.ts:74:
'helix'`; `foeBlows.ts:124`: `'glint', 'drag', 'mote'`; `sounds: s('click', 'whisper', 'bat', 'dieBreath', 0.7, 0.85)`). Sprite
(`SPRITE_PROMPTS.md:582`) wrongly splits the head into *"two stalk-like heads"*.

### What the tale gives it

- **Dimensions & matter**: *"enormous, iridescent cones, about ten feet high and ten feet wide at the base, and made up of some ridgy, scaly,
  semi-elastic matter"*; moving by *"expansion and contraction of a viscous layer attached to their vast, ten-foot bases"* (rubbery grey
  substance).
- **Four apex members**: *"four flexible, cylindrical members, each a foot thick"* — **2** ending in **enormous claws or nippers** (clicking
  speech; holding *"camera-like weapons which produced tremendous electrical effects"*), **1** ending in **four red trumpet-like appendages**,
  and **1** ending in an **irregular yellowish globe ~2 ft in diameter** with **three great dark eyes**, **4 slender grey flower-stalks**
  on top, and **8 greenish tentacles** beneath.

### The body & proposed §10 blows (docs/creature_models/yithian.md)

`soft` Tripo HD organic ridgy iridescent cone donor + code-built/grafted 4 distinct apex members & archaic brass/dark-metal **camera-like
electrical projector** clasped in `clawR` on **68 bones of our own** (standard **5,000 / 2,500 / 1,150 tris**, **256 px page**; capsule
compromise keeps base at ~1.72 m wide inside `0.884 m` radius while matching 3.23 m [10.6 ft] vertical scale; 4 peristaltic `ripple`
morphs; 3 glossy dark eyes with zero glow, `MODEL_EYES.yithian = null`). Six opening §10 blows ¶ (raising 3.3 -> **4.10** total physical
power, leaving `SHARED_STILL`): `yith_bolt` (`projectile` ~0.80, `'helix'` from `muzzle`), `yith_beam` (`beam` ~1.25 from `muzzle`),
`yith_nip` (`sweep` ~0.85), `yith_clamp` (`seize` ~0.75 twin nippers), `yith_arc` (`aoe_ring` ~0.45, `tight: true`), `yith_probe` (`gaze`,
sanity ~0.55, windup ≥ 36). `SEVER`: `headGlobe`, `clawL`, `clawR`, `trumpetStalk`. *(Reported: `yithian_archivist` follows in allies phase.)*

## 37. The Flying Polyp & Polyp Swarm (`flying_polyp`, *The Shadow out of Time*, greater & boss)

Where the data stands (`src/data/entities/greater.ts:43-51`):
- **Standard** (`invisible_stalker`): **2.520 m tall, 0.792 m radius** (`k = 1.326`), hp 800, poise 120, dmg 32, speed 5.0, `resist:
  ['slash', 'blunt', 'shot']`, `weak: ['light']`, shared blows `wind_push` `0.4`, `grab` `1.4`, `tentacle_burst` `1.2` (**3.0** total).
- **Boss (`flying_polyp#boss` "Polyp Swarm")**: **5.840 m tall, 2.000 m radius** (`k = 3.074`, `sqrt(k) = 1.753`), **`vault` ceiling = 6.0 m**
  (`top <= 5.84 m`, `OVER = 0`!), hp 1900, poise 800, dmg 55, `cutscenesRest.ts:167`, `bossDeathsWaking.ts:15` (`prints: 5, r: 1.4`),
  hooks `decoys`, `control_swap`. *(Sprite wrongly drew *"black, beetle-like star-shaped"*.)*

### Standard §10 blows ¶ & Boss §9 review (`bossMovesDream.ts:80`, docs/creature_models/flying_polyp.md)

Two separate `.s7m` assets via §13 (**`flying_polyp.s7m`** 2.52 m, 5,000 / 2,500 / 1,150 tris, 256 px, ~62 bones, 8 tendrils;
**`flying_polyp_boss.s7m`** 5.84 m, 14,000 / 6,800 / 3,000 tris, 1024 px, ~118 bones, 14 tendrils): **`soft` + `formveil` hybrid** (eyeless,
wingless smoked charcoal-violet half-polypous core with 5 circular suction toe-pads underneath + translucent whistling `formveil` wind
ribbons + `unseen` shimmer table). Standard §10 blows ¶ (**3.70** total physical power, leaving `SHARED_STILL`): `polyp_gust` (`wind_push`
~0.40), `polyp_snare` (`grab` ~1.20), `polyp_flail` (`tentacle_burst` ~1.10), `polyp_stamp` (`slam` ~0.60, 5 circular pads), `polyp_squall`
(`projectile` ~0.40), `polyp_pipe` (`roar`, sanity ~0.50).

| Boss Blow (built on) | Job | Compiled numbers (`scale 8`, `k 3.074`) | Performer | Tale | Verdict |
|---|---|---|---|---|---|
| `polyp_wind` (`wind_push`) | Shoving wind blast; 2 both phases. | W22/A9/R39, dmg 23, **`reach 10.02 m, r 3.54 m`** (4.48 m dead zone past 2.0 m hull!). | Siphons + flaring wind ribbons. | *"military use of great winds"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius`): question 6. |
| `polyp_grip` (`grab`) | Unblockable unseen seize. | W39/A7/R45, dmg 81, `reach 3.54 m, r 2.06 m`. | Materializing front tendrils. | *"temporary lapses of visibility"*. | **Keep.** |
| `polyp_lash` (`tentacle_burst`) | Wide sweep; 1 both phases. | W37/A13/R41, dmg 69, **`reach 7.66 m, r 2.06 m`** (3.60 m dead zone!). | 14 polypous tendrils `[90, -90]`. | *"half-polypous"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius`): question 6. |
| `polyp_gale` → `_burst` | Whirlpool → burst; 1 p1. | pull 4.4@32.42 m → W8/A7/R50, dmg 83, `r 5.49 m` (tight). | Spiraling wind veils. | *"great winds"*. | **Keep.** |
| `polyp_burst` (`aoe_ring`) | Pressure blast; 1 p2. | W38/A7/R43, dmg 75, **`reach 0, r 8.25 m`** (16.5 m across!). | Rapid plastic polyp rebound. | *"monstrous plasticity"*. | **Reshape ¶** (`tight: true`, `8.25 m -> ~4.91 m`): question 6. |
| `polyp_whistle` (`procession`) | Advancing wind rows; 1 p2. | 5×5 rows, `[2.58, 16.31]`, `r 2.40 m`. | Rhythmic whistling gale rows. | *"singular whistling noises"*. | **Keep.** |

*(Reported, not changed: `realityTricks.ts:6` describes `control_swap` as "the Great Race's body-theft" even when run on Polyp Swarm.)*

## 38. The Colossus Beneath the Pyramids (`colossus_pyramids`, *Imprisoned with the Pharaohs*, named colossus)

Where the data stands (`src/data/entities/named.ts:144`): `assembly: { body: 'lathe', palette: 'sand', scale: 14, tentacles: 5, eyes: 10 }`
-> **14.000 m tall, 4.200 m radius** (`k = 7.368`, `sqrt(k) = 2.714`), hp 3950, poise 600, damage 54, speed 2.4, sanityAura 4, sanityDamage
10, 5000 echoes, `bossStanding.ts:33`: `[17, 16, 5, 41]`, `THE TEMENOS OF THE SPHINX` (`arenaHousesEarth.ts:50`: 26 m radius, 11 m walls,
open sky). Arrival (`cutscenesBoss.ts:181`): *"It is the hands you see first."* Fall (`bossDeathsWaking.ts:125`): crumbles into sand.
*(Sprite `037_colossus_pyramids` wrongly drew a gourd-shaped giant with a halo of white eyes.)*

### Boss §9 review (`bossMovesDream.ts:43`, docs/creature_models/colossus_pyramids.md)

**Recommended (question 7)**: **the full 14 m subterranean Sphinx-Colossus itself** (Tripo HD weathered ochre-sand & yellowish-haired Sphinx
torso/jaw + code-built/refined twin colossal forepaws each ending in Lovecraft's exact 5 graduated shaggy finger-heads [tiny, medium, two
largest, small] darting rigid tentacles, ~148 bones, 14,000 / 6,800 / 3,000 tris, 1024 px page). Notice `scale: 14` (`k = 7.368`) without
`tight: true` currently inflates 6 blows past the arena/hull:

| Blow (built on) | Job | Compiled numbers (`scale 14`, `k 7.368`) | Performer | Tale | Verdict |
|---|---|---|---|---|---|
| `colossus_paw` (`slam`) | Heavy slam; 2 p1/p2. | W43/A6/R46, dmg 91, **`reach 10.32 m, r 8.84 m`** (edge 19.16 m!). | Right 5-headed forepaw. | *"merest fore paw"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius`): question 8. |
| `colossus_grasp` (`grab`) | Unblockable seize; 1 p1. | W41/A7/R45, dmg 79, **`reach 11.79 m, r 3.68 m`** (3.9 m dead zone!). | Left paw & rigid tentacles. | *"curious rigid tentacles"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius`): question 8. |
| `colossus_lumber` (`charge`) | Forward surge; 1 p1/p2. | W50/A23/R45, dmg 85, **`reach 8.84 m, r 5.89 m`**, `lunge 13.57 m`. | Crouching Sphinx mass. | abyssal colossus. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius`): question 8. |
| `colossus_sands` (`quake`) | Sand wave; 1 p1, 2 p2. | W36/A1/R48, speed 14.93 m/s, w 4.89 m, r 32.57 m. | Forepaws heaving sand. | Giza sand-shaft. | **Keep.** |
| `colossus_hammer` (`delayed_slam`) | Heavy delayed slam; 1 p1. | W66/A6/R49, dmg 97, **`reach 11.05 m, r 8.11 m`** (edge 19.16 m). | Both 5-headed paws. | colossal strength. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius`): question 8. |
| `colossus_jaws` (`bite`) | Close snap; 2 p2. | W41/A6/R39, dmg 51, **`reach 11.79 m, r 3.32 m`** (4.3 m dead zone!). | Sphinx-head jaws. | *"licks its colossal chops"*. | **Reshape ¶** (`tight: true` + tuned `reach`/`radius`): question 8. |
| `colossus_heave` (`aoe_ring`) | Ring; 1 p2. | W46/A7/R43, dmg 74, **`r 28.00 m`** (**56 m across > 26 m arena!**). | Dropping Sphinx mass. | subterranean quake. | **CRITICAL Reshape ¶** (`tight: true`, `r -> ~10.31 m`): question 8. |
| `colossus_dunes` (`eruption`) | 5 spokes; 1 p2. | 5 spokes × 2, `ring [6.79, 24.43]`, `r 4.61 m`. | 5 finger-heads spitting sand. | *"five separate shaggy heads"*. | **Keep.** |
| `colossus_columns` (`cave_in`) | Pillars; 1 p2. | 2 marks @ pillars, `r 3.53 m`, d 60. | Masonry shake. | temple under Sphinx. | **Keep.** |

## For the author to decide (Phase 14)

**The Nameless City Reptile** (docs/creature_models/nameless_city_reptile.md)

1. **Royal panoply vs bare reptile.** *Recommended*: tattered decayed cream-and-plum priestly fabrics with tarnished gold/lapis collar &
   bracers (`CLOTH` strips, honouring Ch. IV's *"gorgeously enrobed in the costliest of fabrics"*), delicate five-fingered human-like
   forehands, and unlit slit-pupil amber eyes (`MODEL_EYES.nameless_city_reptile = null`). *Alternative*: bare ochre-olive scaly crocodile-seal
   body without robes.

**The Hybrid Mummy** (docs/creature_models/hybrid_mummy.md)

2. **Animal head & eye sockets.** *Recommended*: desiccated embalmed **crocodile head** stitched with black pitch onto a linen-wrapped
   human torso and limbs, sunken empty pitch eye sockets with **no glow** (`MODEL_EYES.hybrid_mummy = null`), and dust gore (`C('dust')`),
   honouring both *Imprisoned with the Pharaohs* and the sprite. *Alternatives*: sacred black **ibis head** or horned **bull head**, or faint
   amber funerary catchlight in sockets.

**The Yithian** (docs/creature_models/yithian.md)

3. **Strict canonical 4-branch apex + camera-projector vs twin-head sprite, and base width compromise.** *Recommended*: organic Tripo HD
   iridescent ridgy cone (`3.23 m` tall) with code-built **4 canonical apex members** (2 giant clicking claws, 1 four-red-trumpet stalk, 1
   yellowish 3-eyed globe w/ 4 grey flower stalks & 8 green tendrils — zero eye glow, `MODEL_EYES.yithian = null`), archaic brass/graphite
   **camera-like electrical projector** in `clawR` for `yith_bolt`/`yith_beam`, and basal skirt ~1.72 m wide inside the `0.884 m` radius
   capsule. *Alternative*: skip the handheld camera device and fire bolts from between the pincer claws (matching sprite).

**The Flying Polyp & Polyp Swarm** (docs/creature_models/flying_polyp.md)

4. **Two separate models vs one scaled model.** *Recommended*: **two separate models** via §13 (`flying_polyp.s7m`, standard `2.52 m`,
   5,000 / 2,500 / 1,150 tris, 256 px page, ~62 bones, 8 tendrils; and `flying_polyp_boss.s7m`, horror `5.84 m` under 6.0 m `vault` roof,
   14,000 / 6,800 / 3,000 tris, 1024 px page, ~118 bones, 14 tendrils). *Alternative*: one shared model scaled 2.32× (stretches 256 px texels
   and loses extra boss tendrils).
5. **Construction: `soft` + `formveil` hybrid vs pure `form` ribbons vs pure `soft` mesh.** *Recommended*: **`soft` + `formveil` hybrid** —
   eyeless smoked charcoal-violet half-polypous core (`invisible_stalker` `unseen` shimmer + 5 circular basal toe-pads matching *"five
   circular toe marks"*) wrapped in translucent swirling whistling `formveil` wind ribbons. *Alternatives*: (a) pure `form` ethereal
   ribbons only (`formcheck`), or (b) solid/dithered `soft` mesh without `formveil` wind streamers.
6. **Polyp Swarm §9 blow reshapes ¶ (`src/data/bossMovesDream.ts:80`).** Zero cuts, zero replaces. *Recommended*: add `tight: true` + tuned
   `reach`/`radius` on **`polyp_wind`** (closing 4.48 m dead zone), **`polyp_lash`** (closing 3.60 m dead zone), and **`polyp_burst`**
   (`8.25 m -> ~4.91 m` radius). *Alternative*: leave `polyp_wind` and `polyp_lash` wide as currently compiled.

**The Colossus Beneath the Pyramids** (docs/creature_models/colossus_pyramids.md)

7. **Full 14 m Sphinx-Colossus with twin 5-headed forepaws vs standalone 5-headed paw.** *Recommended*: **the full 14 m subterranean
   Sphinx-Colossus**—crouching weathered ochre-sand and matted yellowish-haired primordial beast (`colossus_jaws` bites with its Sphinx
   chops, unlit archaic eyes, zero white halo ring) whose twin colossal forepaws each end in Lovecraft's exact **five graduated shaggy
   heads** with darting rigid tentacles. *Alternative*: the single gigantic **five-headed paw alone** rising 14 m out of the abyss sand.
8. **Colossus §9 blow reshapes ¶ (`src/data/bossMovesDream.ts:43`).** Zero cuts, zero replaces. *Recommended*: add `tight: true` + tuned
   `reach`/`radius` on the six over-scaled blows (`scale: 14`, `k = 7.368`): **`colossus_heave` ¶ (CRITICAL)** (`r 28.00 m` exceeds the 26 m
   arena -> `~10.31 m`), **`colossus_paw` ¶** (`reach 10.32/r 8.84` -> forepaw impact zone), **`colossus_hammer` ¶** (`11.05/8.11`),
   **`colossus_grasp` ¶** (closing 3.9 m dead zone), **`colossus_jaws` ¶** (closing 4.3 m dead zone), and **`colossus_lumber` ¶** (`8.84/5.89`).

**Movesets, Tripo and build order**

9. **Standard enemies' §10 movesets ¶ & Tripo HD strategy.** Adopt the proposed own sets leaving `SHARED_STILL`: `nameless_city_reptile`
   (**5.35** vs 5.3), `hybrid_mummy` (**4.10** vs 3.0), `yithian` (**4.10** vs 3.3), and `flying_polyp` (**3.70** vs 3.0); generate bodies
   via Tripo HD (`v3.5-20261108`, unrigged on our own skeletons, keys `s14-<id>-a1-<date>`..`a5` and `b1..b5`, up to 5 gens per body,
   building iconic 5-headed paws, Yithian apex organs, and camera-weapon cleanly in code).
10. **Proposed two-part build.** *Recommended*: **Phase 14a** (`nameless_city_reptile`, `hybrid_mummy`, `yithian` — three standard-budget
    creatures), then **Phase 14b** (`flying_polyp`, `flying_polyp_boss`, `colossus_pyramids` — horrors & 14 m colossus).

## Decided (2026-12-17, Phase 14)

- **Decision**: `"go as recommended"` — all 10 recommendations above adopted across Phase 14a (`nameless_city_reptile`, `hybrid_mummy`, `yithian`) and Phase 14b (`flying_polyp`, `flying_polyp_boss`, `colossus_pyramids`). Phase 14a executes first, leaving `yithian_archivist` untouched for the allies-last phase (`§15`).
- **Locked architecture & heights**:
  - `nameless_city_reptile`: `0.990 m` crown, `5,000 / 2,500 / 1,150` tris, `256 px` page, ~42 bones, tattered desert-royal linen/silk fabrics + dull gold/lapis ornaments (`CLOTH`), delicate 5-fingered forehands (`handL` / `handR`), `MODEL_EYES = null` (unlit vertical slits), unique `'sandstone'` shot form, `§10` moveset (`5.35` power) ¶.
  - `hybrid_mummy`: `1.980 m` crown, `5,000 / 2,500 / 1,150` tris, `256 px` page, ~38 bones, wrapped upright human trunk + pitch-stitched desiccated crocodile head, `MODEL_EYES = null` (empty pitch-stained sockets), `gore: C('dust')`, unique `'canopic'` shot form, `§10` moveset (`4.10` power) ¶.
  - `yithian`: `3.230 m` full reach (~`1.58 m` cone trunk), `5,000 / 2,500 / 1,150` tris, `256 px` page, ~68 bones, `soft` basal glide ripples + Tripo HD cone trunk + code-built 4 canonical apex members (2 giant clicking claws, 1 four-red-trumpet stalk, 1 yellowish 3-eyed head globe w/ 4 grey flower stalks & 8 greenish-yellow tendrils) + camera-like brass/ebony electrical projector gripped in `clawR`, `MODEL_EYES = null` (unlit obsidian eyes), keeping `'helix'` shot form, `§10` moveset (`4.10` power) ¶.
  - Deferred to **Phase 14b**: `flying_polyp` (`2.95 m` upright semi-visible vortex), `flying_polyp_boss` (`4.42 m` Elder Wind of Pnakotus, boss tier), and `colossus_pyramids` (`14.0 m` towering monolith, boss tier).

## Quotations and sources (Phase 14)

Short excerpts verified during Phase 14 research on 2026-12-17 across *Wikisource* (`en.wikisource.org`), *The H. P. Lovecraft Archive*
(`hplovecraft.com`), *Project Gutenberg Australia* (`gutenberg.net.au`), and *Aethereal Engineer* (`aetherealengineer.com`):

### *"The Nameless City"* (*The Wolverine*, Nov. 1921) — `nameless_city_reptile`

- *"They were of the reptile kind, with body lines suggesting sometimes the crocodile, sometimes the seal, but more often nothing of which
  either the naturalist or the palaeontologist ever heard. In size they approximated a small man, and their fore legs bore delicate and
  evidently flexible feet curiously like human hands and fingers."*
- *"Not Jove himself had had so colossal and protuberant a forehead, yet the horns and the noselessness and the alligator-like jaw placed
  the things outside all established categories."*
- *"To crown their grotesqueness, most of them were gorgeously enrobed in the costliest of fabrics, and lavishly laden with ornaments of
  gold, jewels, and unknown shining metals."*
- *"a nightmare horde of rushing devils; hate distorted, grotesquely panoplied, half transparent devils of a race no man might mistake—the
  crawling reptiles of the nameless city."*

### *"Imprisoned with the Pharaohs"* (*Under the Pyramids*, *Weird Tales*, May–July 1924) — `hybrid_mummy`, `colossus_pyramids`

- *"composite mummies made by the artificial union of human trunks and limbs with the heads of animals in imitation of the elder gods...
  consecrated bulls, cats, ibises, crocodiles, and the like"*
- *"It was something quite ponderous, even as seen from my height; something yellowish and hairy, and endowed with a sort of nervous motion.
  It was as large, perhaps, as a good-sized hippopotamus, but very curiously shaped. It seemed to have no neck, but five separate shaggy
  heads springing in a row from a roughly cylindrical trunk; the first very small, the second good-sized, the third and fourth equal and
  largest of all, and the fifth rather small, though not so small as the first. Out of these heads darted curious rigid tentacles which
  seized ravenously on the excessively great quantities of unmentionable food placed before the aperture."*
- *"Accursed is the sight, be it in dream or not, that revealed to me the supreme horror—the Unknown God of the Dead, which licks its
  colossal chops in the unsuspected abyss, fed hideous morsels by soulless absurdities that should not exist. The five-headed monster that
  emerged . . . that five-headed monster as large as a hippopotamus . . . the five-headed monster—and that, of whose mere forepaw it was..."*

### *"The Shadow out of Time"* (*Astounding Stories*, June 1936) — `yithian`, `flying_polyp`

- *"enormous, iridescent cones, about ten feet high and ten feet wide at the base, and made up of some ridgy, scaly, semi-elastic matter.
  From their apexes projected four flexible, cylindrical members, each a foot thick... Terminating two of them were enormous claws or
  nippers... The fourth terminated in an irregular yellowish globe some two feet in diameter and having three great dark eyes ranged along
  its central circumference. Surmounting this head were four slender grey stalks bearing flower-like appendages, whilst from its nether side
  dangled eight greenish antennae or tentacles."*
- *"walked by the expansion and contraction of a viscous layer attached to their vast, ten-foot bases"* (fringed with a *"rubbery, grey
  substance"*); *"camera-like weapons which produced tremendous electrical effects"*.
- *"horrible elder race of half-polypous, utterly alien entities"*; *"only partly material—as we understand matter"*; *"their senses did not
  include that of sight"*; *"veiled suggestions of a monstrous plasticity, and of temporary lapses of visibility... control and military use
  of great winds. Singular whistling noises, and colossal footprints made up of five circular toe marks"*.

---

# Phase 15 on paper — K’n-yan and N’kai

[Standing brief](CREATURE_MODELS.md#brief-holds-for-every-phase) · [Decisions requested](#phase-15-decisions) · [Sources](#phase-15-sources)

**Review, 2026-12-17.** After Pnakotus comes `kn_yan` in `REALM_RING`. The realm has eleven hostile roster entries, all still
sprites, and no resident ally. I propose twelve model files. The Serpent Man needs both a walking man and a coiled serpent.
The Child of Yig is one swarm even when called by Yig. The two Spawn called in N’kai are instances of the same creature.

## Where the bodies have to work

| Place | Encounters to check |
|---|---|
| Open country, density 1.8 | Spawn weights are 3 for the Dweller, 2 each for Serpent Man, Y’m-bhi and Child, 1 each for Gyaa-yothn, Beast and Spawn. The `serpent_file` patrol mixes 2–3 Serpent Men and 1–2 Dwellers. Check ranged turns across the two species. |
| Places and monuments | Counting-House (Dweller, Y’m-bhi), Altar (Serpent Man, Child), Cave-Beasts’ Den (Beast, Gyaa-yothn), Temple of Tulu and Sealed Gate (Serpent Man, Dweller), Amphitheatre (Y’m-bhi, Gyaa-yothn, Dweller). The Blue-Lit Terrace has no posted foe. |
| Tsath | Dwellers at the blue gate, guardhouse, market and temple, Y’m-bhi in the guardhouse and market. Serpent Men in the baths and red Yoth, two lurking in the cloister. Gyaa-yothn in the pit and red Yoth. The Beast takes the descending stair and dark way. Test its hands on steps. |
| N’kai | Tsathoggua in `tsath/nkai`, the wide hall beyond the span. Kit `tsath` has an open roof. Test the tongue across the four stalagmites and the dark Spawn against the floor when darkness begins. |
| Serpent Mound | Yig alone at local (100,408), radius 20 m, until he calls his brood. See [§46](#46-yig). |
| Black Ziggurat | Nug and Yeb together at local (408,408), radius 24 m. One fight with separate health thresholds. See [the joint review](#the-black-ziggurat-as-one-fight). |

Sources in `src/data/` include `journey.ts`, `regions.ts`, `sites.ts`, `wanderers.ts`, `poisBeyond.ts`, `monumentsDeep.ts`,
`dungeonsDeep.ts`, `kits.ts`, `hallLore.ts`, `hallSetsFar.ts`, `arenaHousesEarth.ts` and `entities/{lesser,greater,greatOldOnes}.ts`.

## Reading the sheets

The linked sheets give the words, the actual atlas frames, the rig, parts, motion, field note and proposed moves. Atlas frame numbers
index `public/creatures/reviewed/index.json` from zero. The order is front, left, back, right at rest, then the second and last
front attack frames. **m** mirrors the source. Compare at native size. The twins’ early prompt descriptions predate the current
paint. Names for new parts, moves and shot forms below are proposals. No look, change of power or change to a line is approved here.

- In each sheet **H / R / aim** are the live capsule height, radius and lock height in metres. The separate height used for attacks
  is `reachOf`, based on the silhouette. `k = max(1, reachOf / 1.9)`. Retain the capsules and aim heights. Measure the parts that
  can actually be struck on the posed body, including both Serpent Man forms.
- Start at 5,000 / 2,500 / 1,150 triangles, one 256 px page and ≤128 bones per standard body. Use 14,000 / 6,800 / 3,000,
  1024 px and ≤256 bones per horror. Count the whole swarm. Keep four weights, nearest filtering, no added eye lights. Use the
  realm’s light and existing attack colours. For generated bases use unrigged Tripo HD, fitted and keyed here, within §13’s
  limit. The sheets name the parts better made by hand. No generations or downloads of model assets in this review.
- Keep the §8 idle, distance-driven gaits, turn, four hurts, stagger, death and the creature’s own attacks. Test the grey body
  at 5, 10 and 25 m from four sides at 400×225 before detail. Check slide under 2 cm, sink under 1 cm, contact and self-hit on
  the baked frames. Prove the final silhouette, attacks, cuts, shadow and light in the game per §§12–13. Each killing cut obeys
  `gore.ts` and the gore setting. Keep attack parts through the fight. No change to a recorded line or to the model switch.

## Standard enemies, §10

Each number in the last column counts physical power once per link, including the opener. It excludes ongoing ticks and sanity.
An equal sum is a starting point. Verify the actual damage, pack pressure and kill time separately, especially for summoned bodies.

| § | Sheet | Current shared moves | Current → proposed |
|---|---|---|---:|
| 39 | [Serpent Man of Valusia](creature_models/serpent_man.md) | spit, bite, projectile | 2.50 → 2.50 |
| 40 | [K’n-yan Dweller](creature_models/kn_yan_dweller.md) | sweep, teleport, combo | 4.10 → 4.10 |
| 41 | [Y’m-bhi](creature_models/ym_bhi.md) | slam, grab | 3.00 → 3.00 |
| 42 | [Gyaa-yothn](creature_models/gyaa_yothn.md) | charge, bite | 2.40 → 2.40 |
| 43 | [Beast in the Cave](creature_models/beast_in_the_cave.md) | grab, bite, combo | 5.40 → 5.40 |
| 44 | [Child of Yig](creature_models/child_of_yig.md) | bite | 0.90 → 0.90 |
| 45 | [Formless Spawn](creature_models/formless_spawn.md) | tentacle_burst, grab, spit | 3.30 → 3.30 |

**How to read the proposed attacks.** The three numbers are wind-up / active / recovery in frames at 60 Hz. A link begins after
the previous move’s recovery. The table gives the library base, power, the performer and the cue to answer. `mind` multiplies
the creature’s sanity damage alone. For direct attacks fit the sphere to the named contact, checking every active frame. Start
the two non-chain close blows and the chain at zero distance with at least two reaching the far bracket’s lower edge. Use both
far attacks over the full far bracket. Check `attackRange` after scaling in both Serpent Man forms. Retain `foeChoice`’s wall,
peace, turn and repetition checks. Each distant tell begins audibly on frame zero, gives at least 40 frames, and respects the
two-second cycle. Keep missiles at or below 13 m/s. Check marks, effects, shot forms, sound sets and the lesson under UNMADE
in all four languages. The swarm alone repeats one bite. Its damage is once per swarm attack.

## Horror attacks, §9

**How measured.** Use `tools/creatures/export_data.mjs` for `yig tsathoggua nug yeb`, then `attackRange` with
`reachOf` and the phase weights in `entities/greatOldOnes.ts`. Sources are `bossMovesDeep.ts`, `attacks.ts`,
`bossPace.ts` and `bossPunish.ts`. W/A/R below are the compiled wind-up, active and recovery frames. The hit or release
starts at W. **Pick** is the current selection bracket in metres. A dash means a compulsory follow-up. Weights are in
phase order, zero meaning absent. The attacks retain their weights and jobs. All four use the deep band.

**Contact.** For a direct blow the three numbers after **hit** are centre distance / radius / height in metres.
**Travel** is separate body movement. Numbers in the verdict column are proposed world-space targets, before adding
the player’s 0.40 m hurt radius. In `systems/combat.ts` a reach over 2.50 m sweeps a segment from the body to the tip
each frame in addition to the tip arc. A distant tip can therefore hit someone at the body. The visible limb must
cover that segment. Keep that threshold in mind when narrowing a blow. `tight` scales distance and radius by √k.
The pick bracket still scales by k, so edit it separately. The proof after keying must measure each active frame.

**Release.** For a volley the default origin is (left 0, up aim height, ahead R + 0.30) in local metres. Fit the named
anchor there on the release frame or set `bolts.at` / `reach` and verify the actual launch in `projectiles.ts`.
`clouds.ts` spreads the banks on the target side. Show breath travelling from the mouth into each bank. A pool uses
`specials.ts`’s `poolUnder`. Beyond 14 m at release it falls 4 m ahead instead. Both pool moves below can be selected
past that limit. Keep the existing fallback visible if the target runs out during wind-up.

## 46. Yig

[Body and shots](creature_models/yig.md) · [Child of Yig](creature_models/child_of_yig.md) · phase two below 50% HP

The tale gives two reasons to move, feeding and defending the brood. The low bite and the long launch start from different
bends of the neck. The outer loop and tail take the two sweeps. The venom, call and cloud should each be readable before
the jaw opens. Keep the lime fang spiral as a warning.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `yig_fangs` · 2/2 | 33/5/38 · 0–2.84 | hit 2.21/0.71/1.30, +10° to −10°, travel 1.26 | **Keep.** Short S-bend at the skull, `fang` snaps down into guard height. The coils stay loaded. |
| `yig_strike` · 2/1 | 41/8/41 · 3.95–8.68 | hit 1.74/0.87/1.30, +15° to −15°, travel 6.28 | **Re-stage.** Compress the whole neck during the wait. Let the moving `jaw` lead, with the tail feeding through behind it. The travel already closes the gap. |
| `yig_venom` · 1/1 | 30/1/38 · 3.16–14.21 | One lob at 11 m/s, pool radius 1.88 for 240 frames | **Re-stage.** Lift the lip, squeeze both cheeks and spit a single `viper` from `mouth` at 1.80 up and 1.80 ahead. Venom is a serpent trait. The trajectory is the game’s. |
| `yig_coils` · 1/0 | 33/6/6 · 0–3.79 | hit 2.05/0.79/1.30, +120° to −60°, travel 1.01 | **Re-stage.** The raised outer `coil` sweeps right to left, with the head held clear. The whole body need not spin. |
| `yig_coils_2` · link | 18/6/8 · — | hit 2.05/0.79/1.30, −120° to +60°, travel 0.75 | **Keep.** The free `tail` comes back along the vacated path. Start loading it during the first sweep. |
| `yig_coils_3` · link | 26/5/43 · — | hit 2.53/0.79/1.20, travel 2.76 | **Keep.** Drop the neck into the gap as the `fang` comes down the centre. Leave the low head exposed for recovery. |
| `summon` · 0/1 | 40/1/38 · 6.32–47.37 | Calls one `child_of_yig` subject to summon limits | **Re-stage.** Lift the `rattle` and open the coil at the ground. The children answer the tail. No projectile or extra phase-entry summon. |
| `yig_slither` · 0/1 | 44/18/43 · 6.32–15.79 | hit 1.89/1.26/0.90, travel 11.31 | **Keep.** The broad lower `coil` travels low in a straight line. The head folds back so the front of the body is the ram. |
| `yig_rattle` · 0/1 | 42/1/50 · 0–25.26 | Two banks, radius 3.27, drift 1.2 m/s, 270 frames | **Re-stage.** Dry tail warning, then two fine jets of venom from `mouth` on either side of the tongue. Show the fork before the banks rise 3.46 m out. |

## 47. Tsathoggua

[Body and shots](creature_models/tsathoggua.md) · [Formless Spawn](creature_models/formless_spawn.md) · thresholds 50% and 20%

One wet, quick organ in a very slow body. The belly carries the quick fall, the chin the long fall, the limbs the wave.
At 50% the script attempts to summon two Spawn immediately. It has no `summon` attack. Retain the darkness at both
thresholds. Preserve the bubble signature and show the pull throughout the gulp.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `tsath_tongue` · 2/1/2 | 33/5/38 · 0–3.41 | hit 4.17/0.66/1.30, +10° to −10° | **Reshape.** The toad’s `tongueTip` flicks straight out from a small gape. Keep the narrow shaft, extend pick to 4.65 m so it can use the tip at distance. |
| `tsath_belly` · 1/0/2 | 40/5/44 · 0–4.55 | hit 2.65/3.03/1.30 | **Reshape.** Plant both palms, flop `belly` between them. Bring the radius to 1.75 m at 2.65 m reach, pick 0–4.40 m. Leave space beside the forefeet. |
| `tsath_slime` · 1/2/0 | 34/1/38 · 3.79–17.05 | One lob at 9 m/s, pool radius 2.20 for 300 frames | **Keep.** One cheek fills, then the `jaw` tips up. Release the black `eyeglob` from `mouth` at 2.16 up and 2.46 ahead. |
| `tsath_miasma` · 1/1/0 | 46/1/50 · 0–30.32 | Three banks, radius 3.24, drift 0.7 m/s, 270 frames | **Re-stage.** Both cheeks swell. A long exhalation from `mouth` fans into the central and side banks 4.10 m out. Distinguish it from the one-cheek lob. |
| `tsath_slumber` · 1/1/1 | 70/6/52 · 0–5.31 | hit 3.03/2.27/1.30 | **Keep.** Haunches raise the entire trunk slowly, then `chin` and breast land together. The largest impact has the longest recovery. |
| `tsath_ooze` · 0/2/0 | 33/1/38 · 3.79–17.05 | Pool radius 2.75, ticks every 24 for 300 frames | **Reshape.** `belly` presses a line of slime along the floor to its mark. Cap pick at 14 m. Trace the actual pool centre at release. |
| `tsath_yawn` · 0/0/1 | 40/20/38 · 0–22.74 | 12 sanity over the window | **Keep.** Lids droop as the `jaw` opens to its fullest. The low note comes from `throat` for all 20 frames. No pull. |
| `tsath_wave` · 0/0/1 | 36/1/45 · 0–20.84 | Ring speed 8.26 m/s, width 1.65, reach 19.27 | **Re-stage.** Both `forefeet` slap together and send one ring through the ground. Keep the belly aloft to separate it from the flop. |
| `tsath_gulp` · 0/0/1 | 26/54/1 · 5.68–20.84 | Pull 3.4 m/s within 18.95 m | **Reshape.** A round, pursed `mouth` sucks inward as the cheeks hollow. Cap pick at 18.95 m. Keep the burst boundary visible from the start. |
| `tsath_gulp_burst` · link | 16/6/48 · — | hit 0/5.51/1.08 | **Re-stage.** `jaw` shuts and the throat rebounds. Show the radial pressure front from the body. The jaw alone cannot reach around behind it. |

## 48. Nug

[Body and shots](creature_models/nug.md) · [Combined encounter](#the-black-ziggurat-as-one-fight) · phase two below 50% HP

The two forelimbs can visibly take different weights. Give the first blow to the short side, the long one to the side
that steps through. The maw closes vertically. Use the existing pink swarm mark for the distant boils. All anatomy here
and in §49 follows the reviewed frames under the December 7 amendment. The tale describes the worshippers’ reaction.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `nug_maw` · 2/0 | 36/5/38 · 0–4.64 | hit 3.87/1.81/1.30, +10° to −10°, travel 0.96 | **Reshape.** Fold the front legs and pitch `maw` forward. Target reach 2.85, radius 1.15, pick 0–4.60. Preserve the slow closure. |
| `nug_pound` · 2/2 | 35/5/18 · 0–6.19 | hit 3.61/2.06/1.30 | **Reshape.** Lift `fistL` above its own shoulder and strike down in front of the left foot. Target 2.80/1.10, pick 0–4.25. Expose the other arm in the hold. |
| `nug_pound_2` · link | 28/5/44 · — | hit 5.16/2.32/1.30 | **Reshape.** Roll the shoulder through behind `fistR`. Target 3.65/1.30 so the second is still heavier and longer. Leave a path past the bent elbow. |
| `nug_drone` · 1/1 | 30/30/38 · 0–30.95 | 9.6 sanity over the window | **Keep.** A narrow opening, with `throat` pulsing inside it. The note swells continuously as the feelers rise. No bite motion. |
| `nug_rumble` · 1/0 | 30/1/45 · 0–28.37 | Ring speed 13.65 m/s, width 1.45, reach 22.48 | **Reshape.** Drop the `rump` between the rear feet, launching the fast thin ring. Cap pick at 22.48 m. Keep speed and thickness. |
| `nug_roll` · 0/1 | 47/20/43 · 10.32–25.79 | hit 3.09/2.84/1.30, travel 11.24 | **Reshape.** Tuck the feelers, cover the maw and lead with `shoulderR`. Target 2.60/1.65, pick 8–15.4. The present travel plus reach and radius is only 17.17 m. |
| `nug_burst` · 0/1 | 38/6/41 · 0–9.03 | hit 0/8.25/1.30 | **Reshape.** Compress both flanks, then open the side folds in a radial pressure burst. Use `tight` with radius 3.2 to give 5.14 m, pick 0–5.14. Mark the new edge throughout. |
| `nug_boils` · 0/1 | 32/1/48 · 0–41.26 | Seven spots, radius 2.25, within 9.64 m of prey, delay 48 then every 7 frames | **Re-stage.** `back` knots swell in succession. A fountain of pale flecks draws the eye to the marks. The first is under the target. Preserve the 48-frame warning. |

## 49. Yeb

[Body and shots](creature_models/yeb.md) · [Combined encounter](#the-black-ziggurat-as-one-fight) · phase two below 50% HP

The limbs carry the two arcs. The opening between the plates provides one point of origin for both volleys.
The current phase-one veil starts **at least 10.32 m** away under normal selection. Its forced follow-up reaches
only **8.51 m** before the player’s radius. Both moves are stationary. A player standing still even at that minimum
is outside the follow-up. Solve this at the choice of distance and keep time to roll after the lights go out.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `yeb_tendrils` · 2/2 | 36/12/40 · 0–9.03 | hit 5.67/1.81/1.30, +180° to −180° | **Reshape.** Plant the rear supports. Unwind `lashR` round the body with `lashL` trailing the same path. One contact sweeps the full circle. Target 4.00/0.85, pick 0–4.85. |
| `yeb_ichor` · 2/1 | 34/1/38 · 5.16–23.21 | Two lobs over 16° at 9 m/s, pool radius 1.77 for 240 frames | **Keep.** `cleft` opens high, then snaps shut from below. Both gouts leave `lip` at 2.94 up and 1.98 ahead. Keep the two arcs separate. |
| `yeb_veil` · 1/0 | 30/1/30 · 10.32–77.37 | Darkness, then `yeb_grope` | **Reshape.** Fold the plates over the eye, showing the raised arm before the dark. Pick 3–5.80 m. The 30-frame hold and the next tell remain. |
| `yeb_grope` · link | 35/12/38 · — | hit 6.71/1.81/1.30, +90° to −90° | **Reshape.** `lashL` fans only across the front. Target 4.80/1.00. Sound the search on its wind-up and preserve a visible hand trace for the roll. |
| `yeb_flames` · 1/1 | 40/1/54 · 0–36.11 | Five spokes of two, radius 2.17, delays 48/55, fire for 210 frames | **Re-stage.** Four supports and the low `cleft` touch down as the five lines open. The first points at the target. Centres lie 5.21 and 19.35 m from Yeb before wall clipping. Preserve the dark lanes. |
| `yeb_bog` · 0/1 | 35/1/38 · 5.16–23.21 | Pool radius 3.85, ticks every 30 for 240 frames | **Reshape.** Drive `lashR` into the ground. Show the stain surfacing at the release mark. Cap pick at 14 m. Draw the fallback if the target has left. |
| `yeb_embers` · 0/1 | 46/1/52 · 10.32–41.26 | Six lobs over 100° at 8 m/s, pool radius 1.77 for 150 frames | **Re-stage.** Spread the plates fully. Raise both tips in a V and eject the broad fan from the same `lip`. Keep the hand-shaped shot and all six landing cues. |

## The Black Ziggurat as one fight

**Measure the pair before increasing either twin’s damage.** In six runs at the actual site the existing pair cost the
bot **1.79–2.82 lives**, averaging **2.20**. Both fell in every run because this bot cannot die. A life here is 432 HP
plus ten 40% doses, or 2,160 damage. These are measurements of the existing sprites’ fight at `aa7f498e`, before
any of the changes proposed above. They do not predict a human player’s win rate.

| Starting offset | Target first | Black Ziggurat · seconds | Damage | Lives | Test arena · lives |
|---:|---|---:|---:|---:|---:|
| 8 m | Nug | 182.07 | 4,370 | 2.02 | 2.25 |
| 8 m | Yeb | 216.95 | 4,327 | 2.00 | 1.85 |
| 10 m | Nug | 198.72 | 4,911 | 2.27 | 2.74 |
| 10 m | Yeb | 186.17 | 4,902 | 2.27 | 1.88 |
| 12 m | Nug | 241.18 | 6,092 | 2.82 | 2.32 |
| 12 m | Yeb | 161.60 | 3,868 | 1.79 | 1.83 |

**Reproduction.** Follow the two setups in `tests/seaBosses.test.ts` using the twins. For the site use a fresh
`createWorldGame`, teleport to the arena centre (408,2456) plus the offset along +z facing −z, step once and take
`boss:nug` and `boss:yeb` from `overworld.alive`. For the control use `createGame({ creature: 'nug' })` with Nug at
(−4,0), Yeb at (+4,0), both in a 24 m arena centred at (0,0), and the player at (0,offset). Engage both immediately
with zero cooldown. Use `driveBot` for up to 300 s per living target in the same game, in the order shown, with the
standing’s 17/8/16 build, cane +5, skill 0.55, smart and mind on, default seed. Sum frames and damage across both
calls. This is the unlimited-health damage tally. Re-entering `driveBot` starts a new bot decision sequence for
the second target. The bot concentrates on one opponent at a time and may miss a cue from behind.

**Where to look first.** `seaPartnerBusy` only coordinates Dagon and Hydra. The twins can start together. The
stagger protection in `escape.ts` prevents a true combo, but a second attack can still cover the first recovery.
The late boils, ground fire and darkness can overlap an entire roll or heal. At the Ziggurat, test both health
threshold orders, both kill orders and the fog edge where `strikes.ts` clips the outer spoke marks. The eclipse
banner identifies Nug’s side, stars and mist Yeb’s (`src/world/places/nug.ts`).

**What waiting changed.** I repeated the six control fights twice with temporary changes in `seaBosses.ts`,
keeping the twins’ individual pauses. First make them recognise one another in `seaPartnerBusy` alone. This makes
the waiting twin yield space during the attack and wait 48 frames after recovery. Then also count both twins’
blows in `seaStruck`, so they share the sea pair’s 150-frame break after every three attacks. Leave `seaGod`
unchanged in both trials. These results are for **the test arena only**.

| Timing | Mean seconds | Mean lives | Range in lives | Runs below the original damage for that start and order |
|---|---:|---:|---:|---:|
| Current | 210 | 2.14 | 1.83–2.74 | — |
| Wait for the partner | 264 | 2.24 | 1.94–2.54 | 1 of 6 |
| Wait and share a break | 238 | 1.77 | 1.18–2.05 | 4 of 6 |

Waiting alone prolonged the fight. The shared break helped most when targeting Nug first. Every run still cost
more than a full healing inventory. **Next trial.** Measure the new geometry alone at the Ziggurat, then with the
shared break. Check whether a dose or a counterattack actually fits between the last ground effect and the next
blow. Keep both darkness hooks and all marks visible. Release the survivor immediately to its own cadence. Separate
the cues by sound and shape, with Nug’s heavy impact and pink rising flecks against Yeb’s hiss and blue hand traces.
Compare both orders again when the individual pauses go away.

## What to check when built

| Boss | Current solo seconds | Current solo lives | Floor on joining `RECALIBRATED` |
|---|---:|---:|---:|
| Yig | 82.18 | 0.417 | 0.472 |
| Tsathoggua | 107.48 | 0.569 | 0.476 |
| Nug | 82.79 | 0.462 | 0.480 |
| Yeb | 76.32 | 0.432 | 0.467 |

These are separate `botFight` runs from 7, 10 and 13 m at the standing, as in `tests/balance.test.ts`. They reproduce
the rounded `BALANCE.md` rows. The last column applies that test’s rank formula to the current 47 entries. None
of these four yet belongs to `RECALIBRATED`. Joining it removes the current deep-band pause of 180 frames after
four choices. Measure again then, including both summons and the pair. For the twins consider a combined budget with
supplementary solo checks as for the sea pair. Keep the 38-frame minimum final recovery, wind-up floors, `BOSS.blowMost`
and the escape after stagger. Run `BALANCE_WRITE=1 npm run audit` after changes, including the bot and enclosure
checks, alongside `npm run check`, `npm run check:demo`, the model checks and §13 proof.

At build time give each attack its `by` part, its `from` anchor where applicable and a measured worst gap in the
volume overlay. Paint the revised edges for both display modes. The first eligible borrowings by summed phase weight
are `yig_fangs`, `tsath_tongue`, `nug_pound` with its return and `yeb_tendrils`. Check their jobs on Nyarlathotep’s
own body in his review. `signatures/nyarlathotep.ts` excludes the summon and the crushing `tsath_slumber`.

**Paper checks.** Matched the twelve forms to the reviewed atlas and the game export. Checked the 34 boss rows
against the compiled windows, hit spheres, travel, selection brackets and phase weights. Checked the 40 proposed
standard moves including links in a temporary harness against the library and existing attacks with the rounded
shape comparison in `tests/bossMovesets.test.ts`, `leastFoeWindup`, the original power sums and two choices at
0.05 m intervals except for the swarm. These are design checks. No mesh, strike alignment, joint motion, lighting,
performance, sound or feel in play has been accepted.

## Phase 15 decisions

I recommend the following for the build. The eleven sheets and the 34 rows above are proposals. **Nine keeps, eleven
re-stagings, fourteen reshapes, no replacements or cuts.** That includes the shared summon and every compulsory link.
No existing boss lesson under UNMADE needs rewriting with these proposals. Keep the existing sounds, deaths, arrival
beats and phase thresholds. Each new standard attack needs its own lesson, as described in the sheets.

1. **Split the Serpent Man’s bodies.** Keep the lean biped and the hooded coil as separate assets under one roster
   entry and one moveset. Fit the coil in code so the second form needs no extra generation budget. A recolour alone
   cannot move the contact points from the walking frame to the coiled one.
2. **Keep the Dweller’s short sword and disappearance.** The vanishing step ends a sequence of cuts. It leaves a
   recoverable pause at the destination. The alternative is to keep it as an independent reposition, which needs a
   separate choice rule for a step that deals no damage.
3. **Use the headed worker, the furred load animal and the open-handed Beast.** Save the particular amputations of
   Zamacona’s sentry for that individual. Give the Gyaa-yothn one small central horn and a black pelt. The Beast
   pins with its elbow. Review the proposed Gyaa-yothn and Spawn field notes when the bodies are visible.
4. **Adopt the seven standard movesets at current power.** Keep the second swarm exception. Use one Child model
   in both encounters and a temporary, four-lobed surface for the Spawn. Test orders of attacks and
   actual damage before considering any power increase.
5. **Keep Yig coiled.** Show the human element in his brow, cheeks and bearing. A human torso would put his jaw and
   centre of mass higher. Retain all nine rows including the call. Check the slide and both sweeps at the wall.
6. **Keep Tsathoggua’s paired lids and soft, furred back.** Adopt the narrower flop and the tongue, pool and suction
   bracket changes. Show three distinct preparations for the slime, miasma and yawn. The two Spawn appear at the
   phase change only.
7. **Build the twins to today’s frames and balance them together.** Test the shorter pounds, roll and burst, the
   ring’s bracket, and both of Yeb’s arcs, veil and pool changes. Test a shared pause for healing and a counterattack
   with both alive. Check the pair before raising either member’s damage on the strength of a solo result.
8. **Work in four groups.** 15a — Serpent Man in both forms, Dweller and Y’m-bhi. 15b — Gyaa-yothn, Beast, Child and
   Spawn. 15c — Yig and Tsathoggua with their summons. 15d — Nug and Yeb together. That keeps the standard enemies
   first and both summons ready before their bosses. It leaves each group small enough for its own in-game proof.

## Decided (2026-12-18, Phase 15)

- **Decision**: `"start 15a"`, read as all eight recommendations above adopted as written, built in the four groups of
  recommendation 8. **15a is built**: `serpent_man` (Tripo HD `a4`, rigged biped), `serpent_man_eldritch` (its own asset,
  built in code), `kn_yan_dweller` and `ym_bhi` (Tripo HD `a1`, rigged bipeds), each with its §10 moveset in
  `src/data/foeMovesLesser.ts`, its lines in four languages, hurt bakes and proof sheets (see each sheet's "Built").
- **15b is built** (`"start 15b"`, 2026-12-18): `gyaa_yothn` (Tripo HD `a3`, our own four-legged skeleton) and
  `beast_in_the_cave` (Tripo HD `a2`, rigged biped), `child_of_yig` (one code-built rattler for both encounters) and
  `formless_spawn` (the temporary four-lobed surface), with the seven standard movesets at current power (decided 4) and the
  second swarm exception. The Gyaa-yothn and Spawn field notes are still the proposals on their sheets, for review now that the
  bodies are visible (decided 3).
- **15c is built** (`"start 15c"`, 2026-12-18), then redrawn the same day at the author's word from at least ten references each
  (CREATURE_MODELS §6): `yig` a winged serpent-man on a coil (the Tripo HD torso part `p1`, hooded and horned with long clawed arms,
  and the `a4`'s bat wings, joined to a coil built in code), which overrides decision 5 above (no human torso); `tsathoggua` (Tripo
  HD `a3`, unrigged, the bat ears a part generated on its own, our own 36-bone seated skeleton, the mouth cut and the tongue's chain
  stowed in it). Each is at the horror budget, with the review's performers (`by`, `from`) and reshapes (§46, §47) on its blows, and
  every articulated part moving through every clip (CREATURE_MODELS §8). Their summons were built in 15b. 15d waits.
- **15d is built** (`"start phase 15d"`, 2026-12-21): `nug` and `yeb` as 3D models (Tripo HD `a3` and `a2`, unrigged, each with
  its added parts generated on their own: Nug's feelers, eye stalks and hung tentacles, Yeb's six limbs, trunk and whips), redrawn
  at the author's word from the five black-and-white references they chose (each sheet's Reference synthesis); Yeb floats on its
  supports. Decision 7: built to today's frames (§48's and §49's reshapes were already in the data), measured as one fight at the
  site and in the test arena (1.93 lives at the site, 2.21 in the arena, both falling in every run, against 2.20 before), and a
  shared pause and break between the two tried and not kept (it lengthened the fight to 2.74 lives with Yeb unfelled in two runs).
  No twin's damage was raised (docs/DECISIONS.md, 2026-12-21).

## Phase 15 sources

Read in the H. P. Lovecraft Archive on 2026-12-17. The short quotations on the sheets come from these texts.
The game’s look, powers and deaths are identified separately. The visible designs inferred where the text is silent
are listed under “Invented, fitting” on each sheet.

- H. P. Lovecraft, [The Haunter of the Dark](https://www.hplovecraft.com/writings/texts/fiction/hd.aspx), the succession
  of owners of the Shining Trapezohedron (§39).
- Zealia Bishop and H. P. Lovecraft, [The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx), the
  sentinel, the meeting and road to Tsath, the beasts and workers, the descent into N’kai and the temples (§§40–42, 45–49).
- H. P. Lovecraft, [The Beast in the Cave](https://www.hplovecraft.com/writings/texts/fiction/bc.aspx), the approaching
  footfalls and the guide’s light (§43).
- Zealia Bishop and H. P. Lovecraft, [The Curse of Yig](https://www.hplovecraft.com/writings/texts/fiction/cy.aspx),
  the physician’s account of the father, the brood and the floor by the fire (§§44, 46).
- H. P. Lovecraft, [The Whisperer in Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx), the account
  of N’kai (§47). Hazel Heald and H. P. Lovecraft, [Out of the Aeons](https://www.hplovecraft.com/writings/texts/fiction/oa.aspx),
  T’yog’s proposed allies (§§46, 48–49).

# Phase 19 on paper — Beyond the Gate

[Standing brief](CREATURE_MODELS.md#brief-holds-for-every-phase) · [Decisions requested](#phase-19-decisions) · [Sources](#phase-19-sources)

**Review, 2026-12-23.** After Yuggoth the open world’s order (`regions.ts`) comes to `beyond`. Every standard enemy that walks
there is a model already (the bhole, the Yekubian, the being from beyond, the cat from Saturn, the flying polyp), and it has no
ally. Its three horrors are still sprites: Zkauba the Wizard, the Thing Beyond Erich Zann’s Window and ’Umr at-Tawil. I propose
four model files: two bodies for Zkauba, one for each of the others, and forms of light and dark over two of them.

## Where the bodies have to work

| Place | Encounters to check |
|---|---|
| The Terraces of Yaddith | Zkauba alone at (440,120), ring 24 m, an open court between terrace walls 11 m high, a gate 8 m wide to the west, five suns over it. Past 50% he may leave by one side of the ring and come in at the other. See [§73](#73-zkauba-the-wizard). |
| Zann’s garret, the Rue d’Auseil | The Thing alone in `garret`, a hall 48 m across with a ring 23 m in radius, posts in a ring, papers on the walls, no fire. It stands in the middle and never leaves it. Another window hangs on the far wall. See [§74](#74-the-thing-beyond-erich-zanns-window). |
| The Ultimate Gate | ’Umr at-Tawil in `ultimate`, a hall 48 m across, ring 23 m, six shards for pillars, an arch and a gate at the far end. From 60% the floor is a void but for six platforms 5.2 m wide. See [§75](#75-umr-at-tawil). |
| Beside him | Up to two `ancient_ones`, 2.88 m, called up by ’Umr from 60%: sprites until their own realm. |

Sources in `src/data/` include `regions.ts`, `sites.ts`, `dungeonsFar.ts`, `lairs.ts`, `hallLore.ts`, `hallLoreLairs.ts`,
`hallSets{Far,Lairs}.ts`, `arenaHousesBeyond.ts`, `entities/{named,outerGods}.ts`, `bossMovesLast.ts` and `bestiaryNotes.ts`,
with `src/world/places/zkauba.ts` and `src/systems/signatures/umr.ts`.

## Reading the sheets

The sheets give the tale’s words, the atlas frames, the rig, the parts, the motion, the field note, the pictures studied and
the proposed moves, in the form of [Phase 15](#reading-the-sheets); every rule there holds here. Frames index
`public/creatures/reviewed/index.json` from zero (front, left, back, right at rest, then the second and last front attack;
**m** mirrors). **H / R / aim** are the live capsule; `k = max(1, reachOf / 1.9)`. Budgets: 17,000 / 8,200 / 3,500 triangles,
one 1024 px page and ≤256 bones for each file. Unrigged Tripo HD bases, four weights, nearest filtering, no added eye lights.

**The pictures.** For each of the three, pictures were looked for and studied as the brief asks (§6). Twelve artists clearly
show Zkauba or his people, and 20 the window or its player. **Ten name ’Umr at-Tawil**, just the brief’s ten; two more, of
Yog-Sothoth veiled with a sphere, were studied beside them and are marked. No picture found shows Zkauba in his disguise as
the tale tells it, so that body comes from its words. Each sheet names the pictures that settled the design, says what was
kept from whom, and gives the prompt drawn from them. The pictures stay in the scratchpad. Nothing was generated in this
review. Names of new parts, moves and shot forms are proposals.

## Horror attacks, §9

**How measured.** The moves of `zkauba`, `zann_window_thing` and `umr_at_tawil` as the game compiles them from
`bossMovesLast.ts`, `attacks.ts`, `bossPace.ts` and `bossPunish.ts`, with `attackRange` and `reachOf` and the phase weights in
`entities/{named,outerGods}.ts`. W/A/R are the compiled frames; **pick** the current selection bracket in metres; weights in
phase order, a dash for a compulsory link. Contact, release and the 2.5 m segment rule as in [Phase 15](#horror-attacks-9).
Numbers in a verdict are proposed world-space targets before the player’s 0.40 m hurt radius: reach/radius, then the edge the
two make together.

**Size against room.** Six blows are chosen from farther than they can touch. The chord after the blackout dies 15.8 m from the
middle of the window and is chosen from 44.2; the bow is 17.0 m long and chosen from 22.1; the light of the arch 22.0 and
28.4; the two turning rays 15.1 and 17.5; the light of the Gate 38.5 and 41.7; the wind ends at 6.2 m and is chosen to 7.4. Close
to, it is the other way about: in their first phases Zkauba has nothing at all for anyone within 3.5 m of him, and ’Umr
nothing within 5.7 m but his gaze.

**Weight.** `docs/BOSS_WEIGHT.md` asks 22, 27 and 31 frames of wind-up from bodies 1.83, 2.8 and 3.6 m tall, and lets their
mass move no faster than about 10, 13 and 14 m/s, the end of a limb about twice that. Two blows fail it. The wind comes after 24
frames. The sweep that follows Zkauba’s clock goes the whole way round in a tenth of a second, 117 m/s at the claws. Light, wind
and sound have no mass and are exempt.

**Warnings.** By the author’s rule of 2026-12-21 (`docs/FX_FIDELITY.md`, rule 3) a warning stays only where the body cannot
give one. Here it stays for the five suns, the shriek, the blackout, ’Umr’s regard and his seals. The bolts, the turning rays and
the ring of the chord are seen as they travel. The claws out of the clock, the wind, the sphere and the straight rays of light
will have none, so each of their wind-ups must read from the body alone.

## 73. Zkauba the Wizard

[Body and shots](creature_models/zkauba.md) · phase two below 50% HP, in a second body

The tale says that he weaves spells and never shows one. His blows are made of what he has: the Silver Key, four claws, a clock,
and the five suns of his world. No weight changes. The shot form of all his bolts is today a small key; the signs cut in the key
fly instead (decision 4).

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `zkauba_spell` · 2/0 | 36/1/38 · 4.65–20.94 | 2 bolts, 4° apart, radius 0.27, 13 m/s | **Reshape.** The `key` is turned as in a lock and two signs go off it: “weaving spells”. Pick 0–20.94, so that he answers someone at his feet. |
| `zkauba_rays` · 1/2 | 46/1/10 · 5.82–25.59 | light 25.88 long | **Keep.** The `key` is levelled in his right upper claw, the left (`clawL`) under it: “Bands and rays of colour utterly foreign to any spectrum of our universe”. |
| `zkauba_rays_2` · link | 28/1/40 · — | light 30.20 long | **Keep.** The same again; the claws only shift their hold. |
| `zkauba_clock` · 1/1 | 32/1/20 · 0–34.89 (6.98 as accepted) | gone, then beside you, then `zkauba_hands` | **Re-stage.** The `clock` stands behind him; he “entered the coffin-shaped case and pulled the door shut after” him. It is beside you, and the door is opening. New lesson. |
| `zkauba_hands` · link | 29/6/33 · — | hit 1.86/0.58/1.30, 180° to −180° | **Reshape.** `clawR`, the key in it, comes round out of the case on a straight arm: 84° to −72° before it, over 18 active frames (18 m/s). The lower claws follow and strike nothing. |
| `zkauba_prism` · 1/0 | 42/1/46 · 3.49–17.45 | 4 bolts across 72°, one glance off a wall | **Keep.** He drops to a squat, as the tale has him “squatted on his prism”, and fans the `clawL` across. |
| `zkauba_fan` · 0/1 | 44/1/40 · 3.49–16.28 | 6 bolts across 70° | **Keep.** All four claws are flung open. |
| `zkauba_sweep` · 0/2 (0/1 as accepted) | 46/44/35 · 3.49–17.45 | two lights back to back, 60° to −60°, 15.10 long, 0.75 wide | **Reshape.** One from the `key`, one from `clawL`, his arms out straight and his whole body turning between them. Pick 0–14.54. |
| `zkauba_suns` · 0/2 (0/1 as accepted) | 44/1/50 · 0–20.94 | 5 marks within 9.71, radius 1.94, one every 11 frames, 48 to fall | **Keep.** He lifts all four claws to the “five multi-coloured suns”, and a light of each colour comes down. |

## 74. The Thing Beyond Erich Zann’s Window

[Body and shots](creature_models/zann_window_thing.md) · phase two below 50% HP · it never moves from its place

In the tale it does nothing but be heard, blow out two candles and take some paper. What strikes a man there is the wind and the
bow. All its blows are one of three things coming out of a window: wind, dark, or music. No weight changes: the three that are
Zann’s own playing belong to the second phase already, and he is brought to the sill for them.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `zann_gale` · 2/2 | 24/8/33 · 0–7.37 | hit 4.42/1.77/1.30 all round, pushes 3.64 | **Reshape.** The `casements` are thrown back and the `curtains` go out straight: “the chill wind rushed in”. Wind-up 28, pick 0–6.19, its edge. |
| `zann_blackout` · 1/0 | 48/1/30 · 5.89–44.21 | darkness, then `zann_chord` | **Reshape.** The `dark` comes over the `sill` and the room goes: “savage and impenetrable darkness”. Pick 5.89–15.47, where the chord can reach. |
| `zann_chord` · link | 18/1/42 · — | ring 8.5 m/s, 0.97 wide, to 14.57 m from its rim | **Keep.** Every one of the `strings` at once: “the blackness screamed with shocking music”. |
| `zann_shriek` · 1/2 | 16/30/33 · 0–17.68 | mind 12, no sight needed | **Reshape.** “the shrieking and whining of that desperate viol”. A sound fills a garret: 0–24.32, to the walls. Without it someone at 18 m or more is left one blow, and one that is never played twice running. |
| `zann_notes` · 2/1 | 40/1/46 · 4.42–22.11 | 5 bolts across 90°, two glances off the walls | **Keep.** They are seen coming from far down in the `dark`: “a calm, deliberate, purposeful, mocking note”. |
| `zann_music` · 0/1 | 46/1/40 · 4.42–20.63 | 9 bolts across 140° | **Re-stage.** Out of the `viol`: Zann has played it into the room. |
| `zann_frenzy` · 0/1 | 38/70/48 · 0–20.63 | five arms of notes, one every 9 frames, turning 11° | **Re-stage.** Its lesson says “Zann plays wildly”, and now he does: “the wildest playing I had ever heard”. |
| `zann_bow` · 0/1 | 40/36/35 · 4.42–22.11 | a line sweeping 100° to −100°, 17.00 long, 0.61 wide | **Reshape.** The `bow`’s stroke, and its long shadow goes round the garret with it: “the madly sawing bow struck me”. Pick 4.42–16.21. |

## 75. ’Umr at-Tawil

[Body and shots](creature_models/umr_at_tawil.md) · phases at 60% and 25% HP; in the last he yields

He is the one horror of the three who holds something, and the game gave him the wrong thing. The sphere takes the place of the
staff and all his light comes out of it. No weight changes, and nothing in how he yields.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `umr_veil` · 2/2/0 | 44/18/33 · 0–37.89 | gaze, mind 9, needs sight | **Keep.** He has no eye-holes and “did not need to gaze”. The `shroud` smooths over the head until you can nearly see a face in it, and it is turned to you. |
| `umr_step` · 1/1/0 | 28/1/20 · 11.37–56.84 | gone, then beside you, then `umr_staff` | **Re-stage.** The outline of the `shroud` gives, and he is elsewhere, the cloth already still. New lesson. |
| `umr_staff` · link | 33/6/35 · — | hit 4.17/0.95/1.30, straight ahead | **Replace** with `umr_sphere`: he “put it forward”. The `folds` thrust the `sphere` at your breast, and he comes with it: 2.84/0.95 and 1.34 m of travel, which touch as far as today’s to a centimetre, at the same power. |
| `umr_light` · 1/2/0 | 52/1/40 · 9.47–41.68 | light 38.54 long | **Reshape.** It goes level out of the `sphere`: “a cold, pulsating light”. Pick 9.47–37.89. Its lesson has it come down from above: new lesson. |
| `umr_arch` · 1/0/0 | 46/44/35 · 5.68–28.42 | light sweeping 120° to −30°, 22.02 long, 0.96 wide | **Reshape.** The `sphere` is carried round in one outflung fold. Pick 0–20.84, from his foot. |
| `summon` · 0/1/0 | 40/1/33 · 7.58–56.84 | one of the `ancient_ones` | **Keep.** “a gesture of the Most Ancient One”, and a Companion is there. |
| `umr_seals` · 0/1/0 | 34/1/44 · 0–30.32 | 4 marks on a ring of 4.82, radius 2.34, one every 7 frames, 48 to break | **Keep.** The `sphere` is lowered, and where its light touches the floor are the “more hexagonal than otherwise” feet of thrones that are not there. |
| `umr_yield` · 0/0/1 | 36/1/33 · 11.37–56.84 | gone, and farther off | **Keep.** He lets the `folds` fall and is a little farther away. |

## What to check when built

| Boss | Current solo seconds | Current solo lives | Floor on joining `RECALIBRATED` |
|---|---:|---:|---:|
| Zkauba the Wizard | 122 | 0.50 | 0.511 |
| The Thing Beyond Erich Zann’s Window | 87 | 0.50 | 0.515 |
| ’Umr at-Tawil | 123 | 0.50 | 0.541 |

The first two columns are the rounded rows of `BALANCE.md` at the standing (rows 38, 39 and 45); the last applies
`tests/balance.test.ts`’s rank formula to the 47 entries. None is yet in `RECALIBRATED`, and all three stand just under the
floors they would have there. **The nine reshapes and the sphere were fought in a scratch copy**, with all three in
`RECALIBRATED` and today’s health and damage:

| Boss | The table’s three fights | Twelve fights | The same twelve today |
|---|---:|---:|---:|
| Zkauba the Wizard | 97 s, 0.61 lives | 113 s, 0.76 | 113 s, 0.62 |
| The Thing Beyond Erich Zann’s Window | 121 s, 0.78 | 89 s, 0.57 | 86 s, 0.50 |
| ’Umr at-Tawil, the void waived as in the table | 132 s, 0.57 | 136 s, 0.48 | 123 s, 0.41 |

All were won, and by the table’s fights all three clear their floors. **’Umr clears his by little,** and over twelve fights he
does not. If the built fight falls short, his damage goes up by a point or two in its own phase; he has room under the ceiling
for a single blow (decision 13). Run `BALANCE_WRITE=1 npm run audit` after the bosses, with `npm run check`, `npm run
check:demo`, the model checks and the §13 proof.

- **Zkauba’s change of body** is made as the Whisperer’s and the High Priest’s are: `eldritch` on the second phase, an
  `opening`, `variantByPhase`, a `husk`. `arena_reconnect` begins in the same phase: he must not walk off one side of
  the ring while the coat is still falling at the other. `tests/hurtShapes.test.ts` names him as a creature without a model.
- **The clock** has a big brother: the realm’s monument `beyond_coffin_clock` is the same clock as tall as a tower. His must
  be plainly one of its kind.
- **The window that turns.** It is `stationary_horror`: it turns and does not move. Fight it from behind, from the side and from
  2 m, and look at the depth behind the sill while it turns, by lantern and without. The frame must be hit where it is seen,
  open and shut. The second window on the far wall comes down (`hallSetsLairs.ts`), and
  `tests/courtAttacks.test.ts` holds that it always has a second blow to choose.
- **’Umr over the void.** Look at him from each platform, by insight and without it. The light of the sphere must not hide the
  edge of a platform. `endingNarration`, `endings`, `outerGods` and `umrGateReach` hold what follows his yielding; none of it
  changes.
- **Every blow.** Give each of the 25 its `by` part and `from` anchor (none has one today). The three corrected lessons need
  their words under UNMADE, and the two corrected notes theirs, in every language. None is done until its body is heard
  (`docs/BOSS_WEIGHT.md`); each sheet lists what it needs.

**Paper checks.** Matched the three forms to the reviewed atlas and the game export. Checked the 25 rows against the compiled
windows, hit spheres, marks, picks and phase weights, and the three rings against the arenas the game lays out. Wrote the
proposed blows into a scratch copy of the game and ran its whole everyday set there: 6,105 of 6,107 tests passed. One of the
two failures was a fault in the proposal, the window left with one blow at some distances; the shriek’s wider reach mended it,
and the tests of moves and bosses were run again and pass. The other is right to fail: the new lessons are not yet in the
other languages. Quotations were checked against the texts, and the pictures in the sheets’ tables were looked at again beside
what is said of them. These are design checks: no mesh, strike, motion, light, performance, sound or feel in play has been
accepted.

## Phase 19 decisions

I recommend the following for the build. The three sheets and the 25 rows above are proposals. **Eleven keeps, four
re-stagings, nine reshapes, one replacement, no cuts.** Keep the recorded lines, the deaths, the arrival beats and the phase
thresholds.

1. **Take Beyond the Gate now.** `regions.ts` meets it next, and only documents change here. Phase 17 is still open on a branch
   of its own; whichever is built second merges the trunk first.
2. **Give Zkauba two bodies.** Until 50% he is the tale’s thing in disguise, a wax face, a loose coat and white mittens; then
   the mask comes loose and he climbs out. His first line, his omen and his arrival already say so. Leave out the turban, the
   beard and the false nationality: they are a caricature, and the tale does without them once the mask is off. The alternative
   is one body, the wizard of Yaddith from the first.
3. **Build that wizard by the tale.** Four thin arms jointed like an insect’s, a tapir’s short snout, wrinkles and patches of
   scale, in the sprite’s grey. The alternative keeps the sprite’s ape build, two arms and long trunk.
4. **Let him keep his key.** The signs cut in it fly, not up to six keys; and the clock he steps into is there to be seen. The
   alternative leaves the bolts as keys.
5. **Make the Thing a window.** A tall broken casement standing in the middle of the garret, always turned to you, with a depth
   behind it that is made of dark and light. The alternative keeps the sprite’s idea, a hollow in torn curtains with no frame.
6. **Bring Erich Zann to the sill at 50%, dead and still playing.** He is not fought; the three blows that are his playing come
   from him. The alternative has the music come out of the dark to the end and shows nobody.
7. **Take down the other window** on the garret’s far wall. The alternative leaves two.
8. **Give ’Umr at-Tawil the sphere and take away his staff.** The tale gives sceptres to his Companions and the sphere to him.
   This is the one replacement: `umr_sphere` for `umr_staff`, at the same reach and power. The alternative keeps the staff and
   lets the sphere only shine.
9. **Build him at the tale’s size:** 2.7 m, floating, with the nimbus filling his 3.6 m above. Nothing in his numbers changes.
   The alternative fills all 3.6 m with cloth.
10. **Leave the Ancient Ones to their own realm,** the Pale Lattice, the third after this one. Until then he calls up a
    sprite. The alternative builds them here, as one more model, and that realm has one fewer.
11. **Adopt the nine reshapes.** Set the wind’s new wind-up, 28 frames, and the claws’ 18 active frames before any clip is keyed.
    The damages stay as they are.
12. **Correct two field notes and three lessons.** Zkauba’s note and the Thing’s, as worded on their sheets; ’Umr’s holds. The
    lessons are those of the clock, the step and the light:
    - “The clock opens beside you, and his claws come round out of it. Roll through them.”
    - “He is beside you, and the sphere is put forward, cold. Step aside as it comes.”
    - “The sphere flares, and its cold light goes straight out at you. Leave the line.”
13. **All three join `RECALIBRATED` as they are built,** with today’s health and damage, and are kept above their floors (0.511,
    0.515 and 0.541 lives).
14. **Work in three groups.** 19a — Zkauba, both bodies and the clock. 19b — the window and Erich Zann. 19c — ’Umr at-Tawil.

## Decided (2026-12-23, Phase 19)

- **Decision**: `"Accept all fourteen decisions as written and start Phase 19a"`: all fourteen recommendations above are
  adopted as written, and the work goes in the three groups of decision 14. **19a** (`zkauba`, both bodies and the clock) is
  built. **19b** (`zann_window_thing`, the window and Erich Zann, asked for the same evening) is built. **19c**
  (`umr_at_tawil`, asked for on 2026-12-24) is built, and Phase 19 with it.

## Phase 19 sources

Read on 2026-12-23, in the H. P. Lovecraft Archive. The short quotations on the sheets come from these texts. The game’s look,
powers and deaths are identified separately; the designs inferred where the text is silent are listed under “Invented, fitting”
on each sheet. The pictures are credited on the sheets, with their links.

- H. P. Lovecraft and E. Hoffmann Price, [Through the Gates of the Silver
  Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx): Yaddith, Zkauba, the disguise and the clock (§73); the
  Guide, the sphere, the Companions and the nimbus (§75).
- H. P. Lovecraft, [The Music of Erich Zann](https://www.hplovecraft.com/writings/texts/fiction/mez.aspx): the garret, the
  window, the viol and its player (§74).

# Phase 18 on paper — Yuggoth

[Standing brief](CREATURE_MODELS.md#brief-holds-for-every-phase) · [Decisions requested](#phase-18-decisions) · [Sources](#phase-18-sources)

**Review, 2026-12-22.** After Mu and R’lyeh the open world’s order (`regions.ts`) comes to `yuggoth`. It was reviewed while
Phases 16 and 17 are being built, on a branch of its own, so that none of the three waits for another (decision 1). The realm
has two standard enemies still drawn as sprites, the Venusian man-lizard and the Yekubian, and two horrors, Rhan-Tegoth and
Hastur. The Mi-Go and the being from beyond that share its ground are models already, and it has no ally. I propose four
model files, one body each, and one throne.

## Where the bodies have to work

| Place | Encounters to check |
|---|---|
| Open country, density 1.8 | Mi-Go 3, man-lizard 2, being from beyond 2, Yekubian 1; no wanderers. Check two man-lizards at once, and the Yekubian’s 3.6 m over broken ground. |
| Places and monuments | The Winged Ones’ Roost has both among six. Man-lizards at the Ring of Fungi and the Bridge over the Pitch; Yekubians at the Tower of Black Tiers. |
| Mi-Go Cities | Man-lizard in `pits` and `conduit`, two in `spore_field`. Yekubian in `black_tower` and in `hive`, a corridor 4 m wide; doors are 3.2 m wide with a lintel at 3.4 m. It has 2 m of body behind its bend: turn it in the corridor and take it through the doors. |
| Other realms | Of the four only the Yekubian: open country in `beyond` (2), `pale_lattice` and `court_centre` (1 each); the Ultimate Void (`first_gate`, and in wait in `lattice`); the Rue d’Auseil (`street`, `lodging`, and in wait in `landlord`); seven more secrets and monuments. |
| The hall of the cylinders | Rhan-Tegoth alone in `cylinders`, a hall 48 m across with a ring 23 m in radius, five pillars down each side 16 m from the middle, walls 6 m high and a throne against the far one. See [§71](#71-rhan-tegoth). |
| The Gates of Carcosa | Hastur at (340,384), ring 26 m, on the stage of a theatre. He is also called up anywhere in Yuggoth, 12 m in front of the investigator, and then fights in a ring of 26 m laid about that spot. See [§72](#72-hastur). |

Sources in `src/data/` include `regions.ts`, `sites.ts`, `dungeonsFar.ts`, `lairs.ts`, `poisBeyond.ts`,
`monuments{Deep,Dream}.ts`, `hallLore.ts`, `arenaHousesBeyond.ts`, `entities/{lesser,greater,greatOldOnes}.ts` and
`bestiaryNotes.ts`.

## Reading the sheets

The sheets give the tale’s words, the atlas frames, the rig, the parts, the motion, the field note, the pictures studied and
the proposed moves, in the form of [Phase 15](#reading-the-sheets); every rule there holds here. Frames index
`public/creatures/reviewed/index.json` from zero (front, left, back, right at rest, then the second and last front attack;
**m** mirrors). **H / R / aim** are the live capsule; `k = max(1, reachOf / 1.9)`. Budgets: 5,000 / 2,500 / 1,150 triangles,
one 256 px page and ≤128 bones for each standard enemy; 17,000 / 8,200 / 3,500 for Rhan-Tegoth and 18,000 / 8,700 / 3,700 for
Hastur, one 1024 px page and ≤256 bones each. Unrigged Tripo HD bases, four weights, nearest filtering, no added eye lights.

**The pictures.** For each of the four, pictures were looked for and studied as the brief asks (§6). Eleven artists clearly
show the man-lizard, 20 Rhan-Tegoth and 23 Hastur. **For the Yekubian only six were to be found, four short of the brief’s
ten**; it was studied beside photographs of the living animals it is made of, and the tale’s own description is unusually
exact. Each sheet names the pictures that settled the design, says what was kept from whom, and gives the prompt drawn from
them. The pictures stay in the scratchpad. Nothing was generated in this review. Names of new parts, moves and shot forms are
proposals.

## Standard enemies, §10

| § | Sheet | Current shared moves | Current → proposed |
|---|---|---|---:|
| 69 | [Venusian man-lizard](creature_models/venusian_man_lizard.md) | projectile, sweep | 1.90 → 1.90 |
| 70 | [Yekubian](creature_models/yekubian.md) | projectile, gaze, grab | 2.30 → 2.30 |

Read the proposed attacks as in [Phase 15](#standard-enemies-10): wind-up / active / recovery at 60 Hz, power counted once
per link, `mind` against the creature’s own sanity damage. Each set keeps its old jobs (the bases above). Each has a quick
close blow, a heavy one and a chain from zero distance, two far attacks over the whole far bracket and two choices at every
0.05 m out to it. In both, one far attack flies and the other takes the mind of whoever can be seen. They warn for 46 to 50
frames, and the two that fly are heard first: a click for the dart, plucked strings for the lightning. The sheets give the
data’s reach and radius; the game scales them by `k`.

## Horror attacks, §9

**How measured.** The moves of `rhan_tegoth` and `hastur` as the game compiles them from `bossMovesDeep.ts`, `attacks.ts`,
`bossPace.ts` and `bossPunish.ts`, with `attackRange` and `reachOf` and the phase weights in `entities/greatOldOnes.ts`.
W/A/R are the compiled frames; **pick** the current selection bracket in metres; weights in phase order, a dash for a
compulsory link. Contact, release and the 2.5 m segment rule as in [Phase 15](#horror-attacks-9). Numbers in a verdict are
proposed world-space targets before the player’s 0.40 m hurt radius: reach/radius, then the edge the two make together.

**Size against room.** The direct blows of both fit their rings. What is wrong is the distance some blows are chosen at. The
charge is chosen from as far as 15.8 m and can touch nobody past 12.4 m; the ring of the pounding from 17.4 m, and it dies at
15.3 m; the light of Hali from 56.8 m, and it is 35 m long; the star from 83 m, and it carries 50.6 m. Close to, it is the
other way about: in his last phase Hastur has nothing for anyone within 11.4 m of him but what takes the mind. Rhan-Tegoth in
his first phase has nothing past 3.8 m and walks at you. That is left as it is: he is at his meal.

**Weight.** `docs/BOSS_WEIGHT.md` asks 28 frames of wind-up from a body 3 m tall and 44 from one of 7.2 m, and lets their
mass move no faster than about 13 and 20 m/s, the end of a limb about twice that. Rhan-Tegoth winds up long enough, but his
claws go at 64, 50 and 33 m/s. Hastur’s mantle, taken round whole as it is today, would go at about 172 m/s.

**Warnings.** By the author’s rule of 2026-12-21 (`docs/FX_FIDELITY.md`, rule 3) a warning stays only where the body cannot
give one. Here it stays for Rhan-Tegoth’s trumpet and for Hastur’s name, Sign, clouds and walls of tatters. The ring of the
pounding and the light of Hali are seen as they travel. The eight direct blows and the star will have none, so each of their
wind-ups must read from the body alone.

## 71. Rhan-Tegoth

[Body and shots](creature_models/rhan_tegoth.md) · phase two below 50% HP

The tale describes him closely and hardly shows him move: one paw comes through a door. His blows are made from that, from
what is heard behind the door, and from the pose he is set up in. Two of his lessons tell of things the tale has not got,
suckers in his palms and a hum. No weight changes.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `rhan_suckers` · 2/2 | 35/6/43 · 0–2.84 | hit 2.37/0.79/1.30, 40° to −40°, no guard | **Reshape.** The front `limbs` open and press you to the fur: “sucked it dry with a million mouths”. Active 10, which takes the claws from 33 to 20 m/s. New lesson. |
| `rhan_proboscis` · 2/1 | 33/5/38 · 0–2.84 | hit 3.00/0.47/1.30, 10° to −10°, travels 0.75 | **Reshape.** A “foot-long” `proboscis` does not reach 3 m from his middle. The whole head goes with it: 2.13/0.47 and 1.51 m of travel, which touch as far as today’s to 0.1 m. |
| `rhan_claws` · 1/0 | 32/6/38 · 0–3.47 | hit 2.05/0.79/1.30, 90° to −90° | **Reshape.** Both `foreclaws` go across like a scythe: “long, sinuous limbs”. 80° to −80° over 14 active frames (25 m/s), pick 0–3.16. |
| `rhan_feast` · 1/0 | 33/6/6 · 0–3.79 | hit 2.05/0.79/1.30, 70° to −70°, travels 1.01 | **Reshape.** `foreclawR`, 60° to −45° over 10 active frames (23 m/s). |
| `rhan_feast_2` · link | 18/6/8 · — | hit 2.05/0.79/1.30, −70° to 70°, travels 0.75 | **Reshape.** `foreclawL` the other way, −45° to 60° over 10. |
| `rhan_feast_3` · link | 30/5/43 · — | hit 3.16/0.63/1.20 | **Reshape.** The `proboscis` again, and the head behind it: 2.13/0.63 and 1.26 m of travel. |
| `rhan_throne` · 0/1 | 44/18/43 · 6.32–15.79 | hit 1.89/1.26/1.30, travels 8.80 | **Reshape.** “starting forward”: the whole `body`, on all six. The same ground over 30 active frames (22 to 15 m/s), pick 6.32–11.84. He is not on his throne when he does it: new lesson. |
| `rhan_hum` · 0/1 | 28/18/38 · 0–18.95 | mind 12, no sight needed | **Re-stage.** He does not hum: “a sudden baying, trumpeting noise” out of the lifted `head`. New lesson. |
| `rhan_stomp` · 0/1 | 32/1/45 · 0–17.37 | ring 9.42 m/s, 1.51 wide, to 13.82 m from his rim | **Reshape.** Both `forepaws` go up and come down: “pounding like the strokes of a battering-ram”. Wind-up 40, so that they are seen to go up; pick 0–15.00. |

## 72. Hastur

[Body and shots](creature_models/hastur.md) · phases at 50% and 20% HP · called up by the third naming

No tale gives him a body or a blow. Most of these are a line of Chambers’s made into something that hurts, so the question
for each is whether a mantle with nobody in it can be seen to do it. One weight changes: the tatters are chosen in the last
phase too.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `hastur_name` · 2/0/2 | 28/18/38 · 0–60.63 | mind 16, no sight needed | **Keep.** The `hood` leans out over you and the name is said, in his whisper. |
| `hastur_tatters` · 1/2/0 | 40/18/41 · 0–13.26 | hit 9.85/2.65/1.30, 150° to −150° | **Reshape.** A wave runs round the `mantle` and each strip flicks out in its turn: “Where flap the tatters of the King”. 6.23/1.75, edge 7.98; wind-up 48, active 30, pick 0–8.34; weight 1/2/1. |
| `hastur_sign` · 2/2/2 | 36/26/38 · 0–75.79 | gaze, mind 8, needs sight | **Keep.** He lifts the `sign` from his breast and holds it out to you on his palm: “Have you found the Yellow Sign?” |
| `hastur_hali` · 1/0/1 | 46/44/40 · 11.37–56.84 | light sweeping −90° to 90°, 35.04 long, 1.17 wide | **Reshape.** Both `hands` draw it round, palms leading: “the lake of Hali, thin and blank”. Pick 0–34.11, from his feet to the end of the light. |
| `hastur_mask` · 0/1/0 | 40/1/30 · 15.16–113.68 | darkness, then `hastur_sign` | **Re-stage.** The dark in the `hood` comes out over the whole place, the pale face last to go under it: “I wear no mask.” Then only the Sign. |
| `hastur_carcosa` · 0/1/1 | 46/1/52 · 0–60.63 | two clouds that follow, radius 3.78, mind 4.8, 360 frames | **Keep.** They roll out from under the `hem`: “the cloud waves break”. |
| `hastur_king` · 0/1/0 | 36/1/52 · 0–75.79 | twenty-four marks round the ring’s edge, radius 2.34, the last 148 frames after they are laid | **Reshape.** He lifts both `sleeves` and the shadow of the tatters runs round the walls. No mark comes within 20.7 m of the middle, so he no longer spends it on someone at his feet: pick from 11.37. |
| `hastur_star` · 0/0/1 | 56/1/43 · 18.95–83.37 | light 50.61 long | **Reshape.** It pours level out of the open mantle, from the `breast`: “the radiance increasing, increasing, poured over me in waves of flame”. Pick 5.68–49.26. Its lesson has it fall from the sky: new lesson. |
| `hastur_stride` · 0/0/1 | 34/1/20 · 20–113.68 | gone, then beside you, then `hastur_name` | **Re-stage.** The mantle sinks empty into its own `hem`, and is lifted up full in front of you. |

## What to check when built

| Boss | Current solo seconds | Current solo lives | Floor on joining `RECALIBRATED` |
|---|---:|---:|---:|
| Rhan-Tegoth | 96 | 0.50 | 0.493 |
| Hastur | 171 | 0.63 | 0.507 |

The first two columns are the rounded rows of `BALANCE.md` at the standing (rows 34 and 37); the last applies
`tests/balance.test.ts`’s rank formula to the 47 entries. Neither is yet in `RECALIBRATED`, and Rhan-Tegoth stands barely
above his floor. **The twelve reshapes were fought in a scratch copy**, with both in `RECALIBRATED` and today’s health and
damage. The table’s three fights gave Rhan-Tegoth 101 s and 0.56 lives and Hastur 172 s and 0.74; twelve fights each gave 98
s and 0.67, 165 s and 0.59, all won. So neither should need new numbers (decision 12). Run `BALANCE_WRITE=1 npm run audit`
after the bosses, with `npm run check`, `npm run check:demo`, the model checks and the §13 proof.

- **Tests and tables that change.** Both standard enemies leave `SHARED_STILL` in `tests/foeMovesets.test.ts` and enter
  `tests/foeMovesetBudgets.ts`; with the star-spawn gone too, only the albino penguin still fights with shared blows. Three
  tests name what goes: `foeFx.test.ts` starts the man-lizard’s `projectile`, `sanity.test.ts` the Yekubian’s `gaze`, and
  `hurtShapes.test.ts` takes the man-lizard for a creature with no model. In `creatureSounds.ts` the man-lizard becomes a
  creature with no cry and the Yekubian loses its chant. Both horrors join `SOLID` in `tests/hurtShapes.test.ts`.
- **The two standard enemies hurt less.** Against an investigator who stands still for a minute, met 8 m off, the man-lizard
  does 144 damage with blows of its own where it did 374 with the shared ones, and the Yekubian 128 where it did 184
  (`tests/foeAfar.test.ts`); what they take from the mind falls by 10 and 16%. Their power is unchanged. It is logged in
  `docs/DECISIONS.md` for the later rebalance of every enemy.
- **Rhan-Tegoth’s full hands.** Through the whole first half the central pair holds the hide. Look at it in every clip of
  that half, beside the front pair in the embrace above all, and look at the hall with the hide gone after 50%.
- **The throne is shared.** `render/hallWalls.ts` draws one throne for him and for the High Priest, whose is to stay as it
  is. His must be a kind of its own.
- **Hastur in the open.** Fight him where he was called as well as on his stage: on a slope, among fungus, beside the pitch.
  The trailing strips and the crawling hem must lie on the ground there. `LINED`, a third phase’s act (`phase@2`) and a phase
  that waits before its next blow (`settles`) came with Phase 16c, and he will want all three.
- **Every blow.** Give each of the 18 its `by` part and `from` anchor (none has one today). Until the effects rework the game
  still draws every blow’s edge on the ground: redraw it to the new shape, and photograph the direct blows without it as
  well. The ten new openings and the four corrected lessons need their words under UNMADE, and the three corrected notes
  theirs, in the four languages. Neither horror is done until its body is heard (`docs/BOSS_WEIGHT.md`); each sheet lists
  what it needs.

**Paper checks.** Matched the four forms to the reviewed atlas and the game export. Checked the 18 boss rows against the
compiled windows, hit spheres, marks, picks and phase weights. Wrote the twelve proposed standard attacks and the twelve
reshapes into a scratch copy of the game and ran its own tests there: the moveset, pace, distance and damage-a-minute tests,
then the whole everyday set. What failed there: `foeFx` and `sanity`, named above; the languages, which have no words yet for
the new lessons; one lesson that was too long and has been shortened; and the packing tests, whose folders the copy has not
got. Nothing else did. The same moves passed the moveset tests beside Phases 16c and 17b. Quotations were checked against the
texts, and the pictures in the sheets’ tables were looked at again beside what is said of them. These are design checks: no
mesh, strike, motion, light, performance, sound or feel in play has been accepted.

## Phase 18 decisions

I recommend the following for the build. The four sheets and the 18 rows above are proposals. **Three keeps, three
re-stagings, twelve reshapes, no replacements or cuts.** Keep the recorded lines, the deaths, the arrival beats and the phase
thresholds.

1. **Take Yuggoth now, beside Phases 16 and 17.** `regions.ts` meets it next, and only documents change here. The builds will
   share a few files (`foeMoves*.ts`, `foeBlows.ts`, `creatureSounds.ts`, `SHARED_STILL`, `BALANCE.md`): whichever group
   comes second merges the trunk first.
2. **Build the man-lizard by the tale.** Frog-green all over, stumps on suckers, four breast tentacles that talk and laugh
   and strike nobody, no tail, a sword and a dart tube. Give every one of them the short tapir’s snout that the tale gives to
   one: it tells them from any other lizard-man at a glance. The alternative keeps the sprite’s plain flat head.
3. **Build the Yekubian at the tale’s size.** As thick as a man and 3.6 m long, reared to 1.8 m, where the picture stands at
   3 m. The game already strikes it at 1.8 m; only the picture is taller. Eyeless, with the red spikes it speaks by, and the
   mirrored box in its second pair of arms. The alternative scales the body to the picture’s 3 m.
4. **Give both their own attacks at their current power, and take away their cries.** Six for each: five to choose from and a
   link. Today the man-lizard has a beast’s cry and the Yekubian a human chant. The tales give the one silence and the other
   clicks and twangs. The alternative keeps the voices.
5. **Build Rhan-Tegoth by the tale.** Dark, furred all over with small mouths, six limbs alike, locks, gills, a short
   proboscis. The sprite is tan and thorned, with a trunk to the floor. The alternative keeps its colours.
6. **Let him still be at his meal when you come.** In the first half he crouches over a flat dry hide held by the central
   pair; at 50% he wrings it out, flings it away and comes at you on all six. No blood, no face on it, nothing to know it by.
   The alternative has his hands empty throughout: at 50% he only rears and every mouth opens.
7. **Give him the ivory throne.** Carved, his own size, on the far wall, in place of a dark stone seat 1.6 m wide. It is made
   in code, as that seat is: it is a prop, and the rule of parts from Tripo is for organs. The alternative leaves the hall as
   it is.
8. **Keep Hastur’s hood empty, and put a face in it at 50%.** Then at 20% he opens the mantle. The alternative keeps the hood
   empty to the end.
9. **Give him a hem of tatters and no tentacles.** The sprite has them and so do about two in three of the artists, but no
   source does. The alternative keeps them.
10. **Adopt the twelve reshapes, and the tatters in Hastur’s last phase.** Set the new wind-ups, 40 and 48 frames, before any
    clip is keyed. The damages stay as they are.
11. **Correct three field notes and four lessons.** The man-lizard’s, the Yekubian’s and Rhan-Tegoth’s notes, as worded on
    their sheets; Hastur’s holds. The lessons are those of the embrace, the charge, the trumpet and the star:
    - “Its claws open to press you to its million mouths. Roll away the moment they open.”
    - “It starts forward and comes at you on all six. Step aside at the last.”
    - “It bays like a trumpet, and the mind goes with it. Steady yourself.”
    - “The mantle opens, and Aldebaran’s light pours straight out of it at you. Do not be there.”
12. **Both horrors join `RECALIBRATED` as they are built,** with today’s health and damage, and are kept above their floors
    (0.493 and 0.507 lives).
13. **Work in three groups.** 18a — the man-lizard and the Yekubian. 18b — Rhan-Tegoth and his throne. 18c — Hastur.

## Decided (2026-12-22, Phase 18)

- **Decision**: `"Accept all thirteen decisions as written and start Phase 18a"`: all thirteen recommendations above are
  adopted as written, and the work goes in the three groups of decision 13. **18a is built** (2026-12-22): the
  `venusian_man_lizard` and the `yekubian` as 3D models, with their own attacks, sounds, notes and lessons
  (docs/DECISIONS.md, “Phase 18a”). **18b is built** (2026-12-22), as decisions 1, 5–7 and 10–12 have it: `rhan_tegoth` as a 3D
  model at his meal and fed, his blows, note, lessons and sounds, and the ivory throne (“Phase 18b”). **18c is built**
  (2026-12-23), as decisions 8–12 have it: `hastur` as a 3D model in three phases, his blows, the star’s lesson and his sounds
  (“Phase 18c”). Phase 18 is complete.

## Phase 18 sources

Read on 2026-12-22, in the H. P. Lovecraft Archive but for the last two, which are at Project Gutenberg. The short quotations
on the sheets come from these texts. The game’s look, powers and deaths are identified separately; the designs inferred where
the text is silent are listed under “Invented, fitting” on each sheet. The pictures are credited on the sheets, with their
links.

- H. P. Lovecraft and Kenneth Sterling, [In the Walls of Eryx](https://www.hplovecraft.com/writings/texts/fiction/iwe.aspx):
  the man-lizards of Venus (§69).
- C. L. Moore, A. Merritt, H. P. Lovecraft, Robert E. Howard and Frank Belknap Long, [The Challenge from
  Beyond](https://www.hplovecraft.com/writings/texts/fiction/cb.aspx): the worms of Yekub, their cubes and their box (§70).
- H. P. Lovecraft for Hazel Heald, [The Horror in the Museum](https://www.hplovecraft.com/writings/texts/fiction/hm.aspx):
  Rhan-Tegoth, his throne and what he holds (§71).
- H. P. Lovecraft, [The Whisperer in Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx): Yuggoth, and
  Hastur’s name (§72).
- H. P. Lovecraft, [Fungi from Yuggoth](https://www.hplovecraft.com/writings/texts/poetry/p289.aspx) and [Supernatural Horror
  in Literature](https://www.hplovecraft.com/writings/texts/essays/shil.aspx): the realm, and what he says of Chambers (§72).
- Robert W. Chambers, [The King in Yellow](https://www.gutenberg.org/cache/epub/8492/pg8492.txt): the King, his tatters, the
  Mask, the Sign, the lake and the towers (§72).
- Ambrose Bierce, [Can Such Things Be?](https://www.gutenberg.org/cache/epub/4366/pg4366.txt): Hastur the god of shepherds,
  in “Haïta the Shepherd” (§72).

# Phase 16 on paper — the Dreamlands

[Standing brief](CREATURE_MODELS.md#brief-holds-for-every-phase) · [Decisions requested](#phase-16-decisions) · [Sources](#phase-16-sources)

**Review, 2026-12-21.** After K’n-yan the open world’s order (`regions.ts`, and ring 3 of `tests/balanceModel.ts`, “down the
stair and through the waking world’s gates”) comes to `dreamlands`, ahead of R’lyeh and Yuggoth (decision 1). The realm has
twelve hostile roster entries still drawn as sprites and four horrors: Hypnos, the High Priest Not to Be Described, Bokrug
and the Great Ones. The ghoul is already a model; the allies (Nodens, the cats of Ulthar, Pickman, Nasht and Kaman-Thah)
wait for the end of the programme. I propose seventeen model files: one body each, and the High Priest’s second.

## Where the bodies have to work

| Place | Encounters to check |
|---|---|
| Open country, density 1.9 | Zoog 3; ghoul, ghast and Man of Leng 2; the other nine 1 each. The `moon_party` wanderers are two Moon-beasts. Check zoogs and ghasts in packs, and the gug and shantak among trees. |
| Places and monuments | Zoogs’ Council (eight zoogs), Barzai’s Last Ledge (ghoul, ghast), Ngranek’s Carved Face (being of Ib, gnorri), Celephaïs’ Onyx Stair (Man of Leng, Moon-beast, shantak), Moon-beasts’ Quay (Moon-beast, night-gaunt), Wamps’ Fen (wamp, gnorri); Thon and Thal, the Palace of Seventy Delights, the Sixteen-Sided Temple and the Winged Lions of Sarkomand. |
| Ulthar to Kadath | Cat in the cats’ lane, zoogs at the temple, docks and road, Moon-beast and Man of Leng on the wharf, galleys and Dylath-Leen, the High Priest in `leng` with a Man of Leng, two Men in the monastery, gug and ghasts on the steps of Zin and in the city of the gugs, ghasts in Koth, the Great Ones in `kadath` (sealed). Test the gug’s forearms in the vaults and the shantak indoors. |
| The sculptor’s studio | Zoogs, a cat and two gnorri on the way up; Hypnos in `studio`, a wide room. |
| The Shores of Ib | Bokrug alone at (840,800), radius 24 m. See [§64](#64-bokrug). |
| The Slumber Stairs and beyond | The stairs mix zoog, night-gaunt, ghast, wamps, Man of Leng, being of Ib and Moon-beast. Night-gaunts, dholes, shantaks, Moon-beasts and cats also appear in the cloud summit, the piping dark, the spheres and the beyond, and in the summons of Nyarlathotep and Yog-Sothoth. |

Sources in `src/data/` include `regions.ts`, `sites.ts`, `wanderers.ts`, `dungeons*.ts`, `monuments*.ts`, `pois*.ts`,
`arenas*.ts`, `entities/{lesser,greater,named,greatOldOnes}.ts` and `bestiaryNotes.ts`.

## Reading the sheets

The sheets give the tale’s words, the atlas frames, the rig, the parts, the motion, the field note and the proposed moves, in
the form of [Phase 15](#reading-the-sheets); every rule there holds here. Frames index `public/creatures/reviewed/index.json`
from zero (front, left, back, right at rest, then the second and last front attack; **m** mirrors). **H / R / aim** are the
live capsule; `k = max(1, reachOf / 1.9)`. Budgets: 5,000 / 2,500 / 1,150 triangles, one 256 px page and ≤128 bones per
standard body; 14,000 / 6,800 / 3,000, 1024 px and ≤256 bones per horror. Unrigged Tripo HD bases, four weights, nearest
filtering, no added eye lights. Every added part the tale asks for (the gug’s forearms, the ears of Ib and of the Great Ones,
the gnorri’s fins and beard, the shantak’s and night-gaunt’s wings, the moon-beast’s feelers) is a Tripo part, joined and
moved in code. No generations or downloads in this review. Names of new parts, moves and shot forms are proposals.

## Standard enemies, §10

| § | Sheet | Current shared moves | Current → proposed |
|---|---|---|---:|
| 50 | [Ghast](creature_models/ghast.md) | bite, lunge, combo | 5.30 → 5.30 |
| 51 | [Zoog](creature_models/zoog.md) | bite | 0.90 → 0.90 |
| 52 | [Night-gaunt](creature_models/night_gaunt.md) | grab, dive | 3.00 → 3.00 |
| 53 | [Moon-beast](creature_models/moon_beast.md) | tentacle_burst, slam | 2.80 → 2.80 |
| 54 | [Man of Leng](creature_models/man_of_leng.md) | sweep, lunge, combo | 5.40 → 5.40 |
| 55 | [Cat from Saturn](creature_models/cat_from_saturn.md) | bite, lunge | 2.20 → 2.20 |
| 56 | [Wamp](creature_models/wamp.md) | bite | 0.90 → 0.90 |
| 57 | [Gnorri](creature_models/gnorri.md) | sweep, spit, combo | 4.80 → 4.80 |
| 58 | [Being of Ib](creature_models/being_of_ib.md) | bite, spit, combo | 4.70 → 4.70 |
| 59 | [Gug](creature_models/gug.md) | slam, seize, sweep | 4.00 → 4.00 |
| 60 | [Bhole](creature_models/dhole.md) | bite, slam, spit | 3.20 → 3.20 |
| 61 | [Shantak](creature_models/shantak.md) | dive, bite, charge | 4.00 → 4.00 |

Read the proposed attacks as in [Phase 15](#standard-enemies-10): wind-up / active / recovery at 60 Hz, power counted once
per link, `mind` against the creature’s own sanity damage. Every set keeps its old jobs (the bases above), has two close
blows and a chain from zero distance, two far attacks over the whole far bracket and two choices at every 0.05 m out to it;
missiles stay at or under 13 m/s with a 40-frame audible tell. The zoog and the wamp are not swarms: each has a full set
(decision 2). For the gug, dhole and shantak the sheets give the data’s reach and radius; the game scales them by `k`.

## Horror attacks, §9

**How measured.** `tools/creatures/export_data.mjs` for `hypnos high_priest bokrug great_ones`, then `attackRange` with
`reachOf` and the phase weights in `entities/{named,greatOldOnes}.ts`. Sources are `bossMovesDream.ts` (Hypnos, the High
Priest), `bossMovesDeep.ts` (Bokrug, the Great Ones), `attacks.ts`, `bossPace.ts` and `bossPunish.ts`. W/A/R are the
compiled frames; **pick** the current selection bracket in metres; weights in phase order, a dash for a compulsory link.
Contact, release and the 2.5 m segment rule as in [Phase 15](#horror-attacks-9). Numbers in a verdict are proposed
world-space targets before the player’s 0.40 m hurt radius.

## 62. Hypnos

[Body and shots](creature_models/hypnos.md) · phase two below 50% HP

The tale’s Hypnos is a slight black-clad man with a beard and black luminous eyes, and a marble bust at the end; the sprite
is a grey-suited, beardless man with violet eyes and a halo (decision 6). Every blow already has a source in the tale.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `hypnos_eyes` · 1/1 | 28/22/40 · 0–21.79 | gaze, mind 5 | **Keep.** The `eyes` open wide, “immense, sunken, and wildly luminous black eyes”; paint, not light. |
| `hypnos_drift` · 1/1 | 26/1/20 · 6.54–32.68 | teleport | **Keep.** In the dreams “my friend was always far ahead”: he is gone and nearer. |
| `hypnos_poppy` · link | 30/6/41 · — | ring hit 0/2.61/0.62 | **Re-stage.** Poppies shed from the `crown` of the brow as he comes, the bust’s “poppy-crowned”. |
| `hypnos_slumber` · 1/0 | 46/1/55 · 0–17.43 | two banks, radius 2.71, 300 frames | **Re-stage.** The dream’s “viscous, uncouth clouds or vapours”, breathed from the `mouth`. |
| `hypnos_crown` · 1/0 | 44/1/57 · 0–19.61 | six stars in a ring, 3.13–3.55 m | **Re-stage.** Corona Borealis, “whose scintillant semicircle of stars”, raised by both `hands`. A half-ring would need a new pattern: not proposed. |
| `hypnos_hours` · 1/0 | 46/1/57 · 0–19.61 | four wedges of twelve spokes, 2.51–14.61 m | **Keep.** “Clocks—time—space—infinity”: the hours go round the floor. |
| `hypnos_ray` · 0/1 | 44/1/12 · 5.45–23.97 | beam, 109 damage | **Re-stage.** “A shaft of horrible red-gold light”: it falls on his `head` first, then from the `brow` at you. |
| `hypnos_ray_2` · link | 32/1/46 · — | beam, 54 damage | **Keep.** The shaft again. |
| `hypnos_circle` · 0/1 | 46/56/42 · 3.27–16.34 | beam swept 130° to −130°, 12.53 m | **Keep.** The same red-gold shaft turned round him. |
| `hypnos_abyss` · 0/2 | 22/54/1 · 3.27–11.98 | pull 3.2 m/s, 13.07 m | **Re-stage.** “The chasm of sleep”: the room leans toward him as he closes his eyes. |
| `hypnos_abyss_burst` · link | 14/6/51 · — | ring hit 0/4.38/0.62 | **Keep.** He wakes. |

**As built** (2026-12-22, Phase 16c, recalibrated by decision 10): the drift, the ray, the circle and the abyss are picked from 0 m up to
their longest; the drift weighs 2 in phase one and the ray 2 in phase two; 3,400 HP, damage 98. Both beams are a still red-gold shaft that
falls on his own head from the north-east first (docs/DECISIONS.md, “Phase 16c”).

## 63. The High Priest Not to Be Described

[Body and shots](creature_models/high_priest.md) · Men of Leng called in phases one and two · second body below 50% HP

Lumpish, in yellow silk figured with red, a yellow silk mask, an ivory flute in silk-covered greyish-white paws, a domed crypt
with a pit and six altars, and no light but the merchant’s lamp. The sprite’s blue-grey hood and gold mask go; the second
body is the silk slipped (decision 7).

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `priest_flute` · 2/0/0 | 40/1/12 · 4.55–20.46 | one bolt at 13 m/s, radius 0.36 | **Keep.** The ivory `flute` rises in silk-covered paws; the note leaves its end at the mask’s hem. |
| `priest_flute_2` · link | 18/1/46 · — | two bolts, 30°, 12 m/s | **Keep.** The second phrase. |
| `priest_veil` · 1/1/1 | 30/1/20 · 6.82–34.11 | teleport | **Keep.** “The stealthy padding of shapeless paws”: it goes into the dark and is beside you. |
| `priest_silk` · link | 31/6/41 · — | ring hit 0/2.5/0.65 | **Re-stage.** The `hem` of the silk swings out as it rises. |
| `summon` · 1/1/0 | 40/1/40 · 4.55–34.11 | one Man of Leng | **Keep.** Leng’s people worship the “slippery greyish-white blasphemies” as gods; signs of the paws call one. |
| `priest_mask` · 1/2/2 | 32/22/40 · 0–22.74 | gaze, mind 7 | **Keep.** The yellow `mask` turns on you and something moves beneath it. |
| `priest_monastery` · 1/0/0 | 46/1/57 · 0–22.74 | three pillar marks, 0–9.6 m | **Re-stage.** Stones drop from the crypt’s carved dome at its pillars’ feet. |
| `priest_fan` · 0/1/0 | 48/1/46 · 3.41–15.92 | five bolts, 76°, 11 m/s | **Re-stage.** A run of five notes from the `flute`. |
| `priest_incense` · 0/1/0 | 46/1/55 · 0–18.19 | two banks, radius 2.99, mind 3 | **Re-stage.** No incense in the tale: “the stench of the malodorous place”, from under the robe. |
| `priest_lamp` · 0/0/2 | 50/1/14 · 5.68–25.01 | beam, 122 damage | **Re-stage.** The merchant’s “curious lamp”, the one light in the dark of phase three, held up in both `paws`. |
| `priest_lamp_2` · link | 36/1/46 · — | beam, 96 damage | **Re-stage.** The lamp again. |
| `priest_sweep` · 0/0/2 | 46/44/42 · 3.41–17.05 | beam swept −60° to 100°, 17.06 m | **Re-stage.** The lamp swung round the crypt. |
| `priest_void` · 0/0/1 | 26/54/1 · 3.41–12.51 | pull 4 m/s, 11.37 m | **Re-stage.** The “gaping circular pit”: it stoops over the pit’s lip and the air pours down past it. |
| `priest_void_burst` · link | 10/6/51 · — | ring hit 0/3.41/0.65 | **Re-stage.** What comes back up the pit. |

**As built** (2026-12-22, Phase 16c, recalibrated by decision 10): the veil, the lamp, the sweep and the pit are picked from 0 m up to their
longest, the flute and the run of five from 1.7 m; the weights are flute 2/0/0, veil 1/2/1, summon 1/1/0, mask 1/1/1, monastery 1/0/0, fan
0/2/0, incense 0/1/0, lamp 0/0/2, sweep 0/0/2, pit 0/0/1; 4,300 HP, damage 88. Its notes are a shot of their own, its beams a lamp's flame, its
stench one grey bank from under the silk and its stones stones (docs/DECISIONS.md, “Phase 16c”).

## 64. Bokrug

[Body and shots](creature_models/bokrug.md) · phase two below 50% HP

The tale shows only the idol and the lake: a sea-green water-lizard, lights under the water, the rock Akurion submerged, the
marshy shore. The head and the tail must cover the 4.17 m reach.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `bokrug_jaws` · 2/2 | 36/5/38 · 0–4.69 | hit 4.17/1.17/1.30, 30° to −30°, travel 0.97 | **Keep.** The long `head` snaps out on the neck; head and neck cover the segment from the body. |
| `bokrug_lunge` · 1/1 | 47/16/10 · 10.42–26.05 | hit 3.13/2.08/1.30, travel 12.91 | **Re-stage.** A belly-low crawling rush, “crawled only the detestable green water-lizard”, `belly` and `head` first. |
| `bokrug_thrash` · link | 18/6/38 · — | hit 4.17/1.30/1.30, 140° to −140° | **Re-stage.** The `tail` comes round behind it as it stops; the tail covers the segment. |
| `bokrug_mire` · 1/0 | 35/1/38 · 5.21–23.45 | pool radius 3.55, 300 frames | **Re-stage.** The “marshy shore” wells up where it slaps a `forefootR` down. |
| `bokrug_flood` · 1/1 | 50/1/50 · 0–41.68 | surge 10.13 m/s, 2.7 wide, lane half 8.1 | **Keep.** The lake rises, as over Akurion. |
| `bokrug_doom` · 0/1 | 30/58/1 · 7.82–28.66 | pull 3 m/s, 33.87 m | **Re-stage.** “Lights beneath the waters of the lake” gather round it as the water draws in. |
| `bokrug_doom_burst` · link | 18/6/48 · — | ring hit 0/7.42/1.30 | **Keep.** The doom. |

**As built** (2026-12-22, Phase 16d): no number of his is changed. He is his own idol, blank-eyed and belly to the ground, until half his
life; then the stone's colour runs back off him and he goes high on his forelegs with the fin standing, 0.6 m further forward on the ground
he keeps, so that a blade finds him there. Pale green lights come in to him under the water as he draws the doom (docs/DECISIONS.md, “Phase
16d”).

## 65. The Great Ones

[Body and shots](creature_models/great_ones.md) · phase two below 50% HP, with hidden platforms

The mild gods of earth: the face of Ngranek, crowned and haloed, dancing on Hatheg-Kla and leaving in ships of cloud. Their
two close blows reach 4.0 and 4.5 m from a 0.6 m body; I propose bringing them to the dancer’s limbs.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `greatones_stamp` · 2/2 | 39/5/44 · 0–6 | hit 4.0/2.25/1.30 | **Reshape.** “The gods that leap and howl in the moonlight”: a dancing leap that lands on `footR`. Centre 2.4 m, radius 1.6 m, travel 1.6 m; the pick stays 0–6. |
| `greatones_reap` · 2/1 | 35/6/38 · 0–5.5 | hit 4.5/1.25/1.30, 120° to −120° | **Reshape.** The dancer’s arm, `handR`, swings round with a step. Centre 2.4 m, radius 1.25 m, travel 1.0 m; pick 0–4.5. |
| `greatones_cloud` · 1/1 | 30/1/20 · 15–75 | teleport | **Re-stage.** “Their ships of cloud”: pale vapour gathers at the `hem` and it is gone. |
| `greatones_descent` · link | 41/10/43 · — | hit 2.5/2.5/1.30, travel 4.74 | **Re-stage.** It comes down out of the cloud in a leap. |
| `greatones_dance` · 1/0 | 44/1/54 · 0–35 | six marks in four rows, 2.37–15.02 m | **Keep.** “They dance reminiscently on the summit”: the rows are the dance. |
| `greatones_stars` · 0/1 | 44/1/54 · 0–45 | six stars falling, 0–12.65 m | **Re-stage.** “There is terror in the sky, for upon the moon hath sunk an eclipse”: the sky darkens before the stars fall. |
| `greatones_glance` · 0/1 | 48/44/40 · 7.5–37.5 | beam swept 60° to −60°, 31.62 m | **Re-stage.** “Stern and terrible shone that face”: from the long narrow `eyes`, lit as the sunset lit Ngranek. |

**As built** (2026-12-22, Phase 16d): the stamp is 41/5/44, centre 2.4 m, radius 1.6 m, travel 1.6 m, picked 0–6; the reap 36/6/38, centre
2.4 m, radius 1.25 m, travel 1.0 m, picked 0–4.5; their power and every other blow's numbers are as they were. From half its life the sky
has hold of it, and it does the same figures let fall and plucked up again. Vapour gathers at its hem for the cloud, the moon and the sky go
dark before the stars, and the glance leaves its eyes in the sunset's colour (docs/DECISIONS.md, “Phase 16d”).

## What to check when built

| Boss | Current solo seconds | Current solo lives | Floor on joining `RECALIBRATED` |
|---|---:|---:|---:|
| Hypnos | 62 | 0.27 | 0.454 |
| High Priest | 72 | 0.16 | 0.463 |
| Bokrug | 112 | 0.53 | 0.485 |
| The Great Ones | 85 | 0.62 | 0.489 |

The first two columns are the rounded rows of `BALANCE.md` at the standing (rows 25, 27, 32 and 33); the last applies
`tests/balance.test.ts`’s rank formula to the 47 entries. None of the four is yet in `RECALIBRATED`. Hypnos and the High
Priest are far under their floors and must be recalibrated as they are modelled (decision 10); Bokrug and the Great Ones
are above theirs, and the reshapes in §65 must keep the Great Ones there. Keep the wind-up floors, the 38-frame final
recovery, `BOSS.blowMost` and the escape after stagger. Run `BALANCE_WRITE=1 npm run audit` after the bosses, with
`npm run check`, `npm run check:demo`, the model checks and the §13 proof.

At build time give each attack its `by` part and `from` anchor, and paint the edges for both display modes. Each new
standard attack needs its lesson under UNMADE in the four languages, and the cries the sheets name: a croak for the wamp;
none for the being of Ib (“without voice”) or the gug (“gugs have no voice”), whose sounds become body sounds.

**Paper checks.** Matched the sixteen forms to the reviewed atlas and the game export. Checked the 39 boss rows against the
compiled windows, hit spheres, travel, picks and phase weights. Checked the 95 proposed standard moves, links included, in
a temporary harness against the library and the existing attacks with the rounded shape comparison of
`tests/bossMovesets.test.ts`, `leastFoeWindup`, the far-attack floors and cycle, the old jobs, the power sums and two
choices at 0.05 m intervals. Quotations were checked against the texts. These are design checks: no mesh, strike, motion,
light, performance, sound or feel in play has been accepted.

## Phase 16 decisions

I recommend the following for the build. The sixteen sheets and the 39 rows above are proposals. **Fifteen keeps,
twenty-two re-stagings, two reshapes, no replacements or cuts.** Keep the existing sounds but those named, the deaths,
arrival beats and phase thresholds.

1. **Take the Dreamlands now.** `regions.ts` and the balance ring meet it after K’n-yan, before R’lyeh and Yuggoth, and
   the descent leads to it. `REALM_RING` lists it last in its ring; the order of play is what the programme follows.
2. **Give the zoog and the wamp full sets.** Both are small and bite once today. Seven and six attacks at their current
   power keep them light; the alternative, a third and fourth §10 exception, the test does not allow without your word.
3. **Bodies by the tale where the sprite differs.** The ghast’s kangaroo legs; the man of Leng’s two horns under the
   turban and hooves in short shoes; the gug’s forked forearms and an unlit vertical mouth; the dhole bleached and
   toothless; the being of Ib’s curious ears; the gnorri’s beard; rime on the shantak’s wings. Where the tale is silent the
   sprite stands (the wamp’s eight legs, the cat’s black coat and violet eyes, the gnorri’s face-plate).
4. **Correct the field notes and one gore.** Adopt the proposed notes for the ghast, Moon-beast, Man of Leng, cat, wamp,
   gnorri, being of Ib, gug, dhole, shantak and Bokrug (each sheet; Bokrug’s: *the great water-lizard, whose sea-green
   idol the beings of Ib danced before; Sarnath slew them, took the idol and kept a rite in detestation of Bokrug a
   thousand years, until DOOM came to Sarnath*). The zoog, night-gaunt, Hypnos, High Priest and Great Ones notes hold. The
   Moon-beast bleeds ichor, not pale sap (“stinking green ichor”).
5. **Adopt the twelve standard movesets at current power.** Test packs of zoogs, wamps and ghasts, and the Men of Leng beside
   the High Priest, before any change of power.
6. **Build Hypnos as the tale’s friend.** Slight, black-clad, bearded, the dream’s youthful face, black luminous eyes; no
   halo or violet. At 50% the hair and beard go white, a repaint of the one body. The alternative is the sprite’s figure.
7. **Two bodies for the High Priest.** Yellow silk figured with red and a yellow silk mask. The second body is the silk
   slipped from greyish-white paws over a wriggling bulk of the moon-beasts’ kind, the mask kept on; no tentacles. The
   tale implies what it is and never shows it; the alternative is the sprite’s six-tentacled blob.
8. **Crown and halo the Great Ones, and reshape two blows.** A crown and a thin unlit halo in place of the sprite’s horns,
   the face of Ngranek, and the stamp and reap of §65 brought to the dancer’s limbs.
9. **The bhole’s name.** The texts read spell it *bhole*. I recommend showing “Bhole” in the four languages and keeping the
   id `dhole`; the alternative keeps “Dhole”.
10. **Recalibrate Hypnos and the High Priest as they are built.** Both join `RECALIBRATED` and are raised to their floors
    (0.454 and 0.463 lives); Bokrug and the Great Ones are measured again and kept above theirs.
11. **Work in four groups.** 16a — ghast, zoog, night-gaunt, Moon-beast, Man of Leng, cat. 16b — wamp, gnorri, being of
    Ib, gug, dhole, shantak. 16c — Hypnos and the High Priest (the Men of Leng and the Moon-beast’s flute from 16a). 16d —
    Bokrug and the Great Ones.

## Phase 16 sources

Read in the H. P. Lovecraft Archive on 2026-12-21. The short quotations on the sheets come from these texts. The game’s look,
powers and deaths are identified separately; the designs inferred where the text is silent are listed under “Invented,
fitting” on each sheet.

- H. P. Lovecraft, [The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx): the
  zoogs, ghasts, gugs and bholes of the underworld, the night-gaunts, the moon-beasts, their wharf and the Men of Leng, the
  cats from Saturn, the wamps, the shantaks, the monastery and its high-priest, and the Great Ones and Ngranek (§§50–56,
  59–61, 63, 65).
- H. P. Lovecraft, [Through the Gates of the Silver Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx): the
  Gnorri of the twilight sea and the bholes of Yaddith (§§57, 60).
- H. P. Lovecraft, [The Doom that Came to Sarnath](https://www.hplovecraft.com/writings/texts/fiction/ds.aspx): the beings
  of Ib and Bokrug (§§58, 64).
- H. P. Lovecraft, [Hypnos](https://www.hplovecraft.com/writings/texts/fiction/hy.aspx): the friend, the dreams and the
  bust (§62).
- H. P. Lovecraft, [The Other Gods](https://www.hplovecraft.com/writings/texts/fiction/og.aspx): the gods of earth on
  Hatheg-Kla (§65).

# Phase 21 on paper — The allies

[Standing brief](CREATURE_MODELS.md#brief-holds-for-every-phase) · [Decisions requested](#phase-21-decisions) ·
[Sources](#phase-21-sources)

**Review, 2026-12-24.** The roadmap (§15) leaves “the allies last”. There are seven; the Brother of Light has been a
model since Phase 7. The six that are still sprites are Nodens, his tritons, the cats of Ulthar, Pickman, the priests
Nasht and Kaman-Thah, and the Yithian archivist. I propose six model files. Phases 19 and 20 are still being built on
branches of their own, and nothing here waits for them or touches a model, a sheet or a table of theirs. This section
stands before Phase 17’s and not at the end only because Phase 20’s branch appends there.

## Where the bodies have to work

| Place | Encounters to check |
|---|---|
| Kingsport Cliffs, Providence | Nodens at (472,48) and one triton at (416,40), in the open, both falling in beside the investigator. The two are seen together. See [§83](creature_models/nodens.md), [§84](creature_models/tritons.md). |
| The hall of the Black Pharaoh | Nodens called to the fight with Nyarlathotep, 2–4 m from the investigator, once met (`signatures/nyarlathotep.ts`). Among twelve columns and eight giants, beside a god in a lit crown. |
| Ulthar, on the road to Kadath | The general in the hall `ulthar`; a cat from Saturn next door in `cats_lane`; small-life cats in the streets. See [§85](creature_models/cats_of_ulthar.md). |
| The Vaults of Zin | Pickman in the hall `zin`, with gugs and ghasts on one side and ghouls further on, above Koth. See [§86](creature_models/pickman.md). |
| The Cavern of Flame | The priests in their place in `cavern`, who speak, and whose word opens the way down. See [§87](creature_models/nasht_kaman_thah.md). |
| The Archives of Pnakotus | The archivist in the hall `reading`, with Yithians in the rooms around. See [§88](creature_models/yithian_archivist.md). |
| Everywhere after | An ally follows: stairs, doors 3.2 m wide, corridors 4 m wide, and the investigator’s back. |

Sources in `src/data/` include `entities/allies.ts`, `sites.ts`, `dungeonsDeep.ts`, `attacks.ts`, `shotForms.ts`,
`beamStyles.ts`, `foeBlows.ts`, `gore.ts`, `creatureSounds.ts` and `bestiaryNotes.ts`, with
`src/systems/{brain,allyTrail,sanity}.ts`.

## Nothing here may clash

The author, 2026-12-24: “make sure this doesn't clash with the already made or currently in progress models”. I looked
at the made models’ pictures and at both live branches as they stood that day (Phase 19 at `ba13b27e`, Phase 20 at
`886b1d79`). No branch has a model, a sheet or a tool for any of the six. What could still clash, and what each sheet
does about it:

| Ally | Nearest model | Made, or on a branch | Kept apart by |
|---|---|---|---|
| Nodens | Nyarlathotep, slim, prismatic, crowned with light; Zkauba’s prism beam | Phases 20 and 19 | Old, grey, broad, bareheaded, in a shell on dolphins; gold ribbons in place of his prism |
| Tritons | Deep one, gnorri, being of Ib, Innsmouth hybrid | Made | No legs, a fish’s tail, a man’s face, no green, no crest, no beard. The sprite is a fourth green fish-man |
| Cats of Ulthar | Cat from Saturn; the small-life cat | Made | Thickset grey-brown tabby with a collar against a lean violet-black; other clips, other blows |
| Pickman | Ghoul | Made | Olive, broad, upright, short-faced, an iron javelin in his hand; no ghoul blow or clip |
| Nasht and Kaman-Thah | Nyarlathotep’s golden pshent; the Ancient Ones’ mitres; the Pipers, also two in one body | Phase 20 | Dull cloth pshents, never gold or lit; bare bearded faces; side by side, not in file |
| Yithian archivist | Yithian | Made, and **to be remade by the author** | One race by the tale, so he waits for the new model and is built from it. His own: satchels, a book case, no weapon, limbs drawn in, and a bolt that is not the Yithian’s |

**Blows.** All 44 proposed blows were compared, by the rounded shape `tests/bossMovesets.test.ts` uses, with the shared
library and with every own blow on the trunk (701), on Phase 19’s branch (701) and on Phase 20’s (702). None has the
name or the shape of another. Six first drafts did, and were redrawn.

**Files.** Each ally gets its own files under `tools/creatures/creatures/`, its own `.s7m` and its own hurt shape. Their
blows go into a new table, `src/data/allyMoves.ts`. `FOE_MOVES` must stay exactly the 44 standard enemies
(`tests/foeMovesets.test.ts`), and no new line then falls in a table the two branches are writing in. The files all
three phases must touch are one line per creature (`gore.ts`, `shotForms.ts`, `beamStyles.ts`, `foeBlows.ts`,
`creatureSounds.ts`, `bestiaryNotes.ts` and the languages): whichever group comes second merges the trunk first. One
line is Phase 20e’s ground. Nyarlathotep’s call puts Nodens down with 0.8 m of clear ground, and in his shell he needs
1.0.

**What is borrowed** is read and never changed: the man of Leng’s javelin for Pickman, as the moon-beast has it, and the
new Yithian’s body for the archivist, once there is one.

**The Yithian.** The author, 2026-12-24: “I will remodel the yithian soon because it looks crude right now”. Nothing in
this phase touches `yithian`, in its model, its tools, its sheet or its blows. If the new one gets new blows, the
archivist’s seven are compared again.

## Reading the sheets

The sheets are in the form of [Phase 15](#reading-the-sheets) and every rule there holds here. **H / R / aim** are the
live capsule; `k = max(1, reachOf / 1.9)`. Budgets: 5,000 / 2,500 / 1,150 triangles, one 256 px page and ≤128 bones; for
Nodens 17,000 / 8,200 / 3,500, one 1024 px page and ≤256 bones (decision 11). Unrigged Tripo HD bases, four weights,
nearest filtering, no added eye lights. Extra parts are Tripo’s, each a first try and up to two retries.

**The pictures.** The brief asks ten for a boss. I looked for ten of Nodens as if he were one and found **three that
clearly show him**; his sheet says which, and which sea gods were studied beside them for age and hair. For the others
the tales are full enough, but for the tritons and the pshent, whose classical forms are linked on their sheets. Nothing
was generated in this review. Names of new parts, moves, mark looks and shot forms are proposals.

## Allies’ attacks, §10

| § | Sheet | Current shared moves | Attacks now → proposed |
|---|---|---|---:|
| 83 | [Nodens](creature_models/nodens.md) | slam, beam, wind_push | 3 → 6 |
| 84 | [Tritons](creature_models/tritons.md) | sweep, projectile | 2 → 6 |
| 85 | [Cats of Ulthar](creature_models/cats_of_ulthar.md) | bite, lunge | 2 → 6 |
| 86 | [Pickman](creature_models/pickman.md) | bite, sweep | 2 → 6 |
| 87 | [Nasht and Kaman-Thah](creature_models/nasht_kaman_thah.md) | projectile, teleport | 2 → 5 |
| 88 | [Yithian archivist](creature_models/yithian_archivist.md) | projectile, sweep | 2 → 5 |

A chain counts once. Read the sheets’ tables as in [Phase 15](#standard-enemies-10). §10 was written for enemies, and
three things differ for an ally:

- **His cries do nothing.** `systems/sanity.ts` lets only enemies wear a mind, and only the investigator’s. A far attack
  must therefore strike the body, so none of the six has a gaze or a roar.
- **His power is held by the second, not by the sum.** An enemy’s new set shares the sum of its old powers. An ally has
  so few blows today that sharing two among six would leave him about a third as strong, and Nodens half. I kept instead
  the damage a second he does at each distance, blow, wait and all, if every blow lands:

| Ally | Up close, now → proposed | Far, now → proposed | In between |
|---|---:|---:|---|
| Nodens | 29.7 → 29.6 | 35.0 → 22.7 at 8 m, 28.2 at 10 m, 33.4 beyond | 11.7 → 22.7 at 4–6 m, where he only had the wind |
| Tritons | 10.6 → 10.5, 8.6 at 2 m | 7.7 → 6.3–7.5 | Nothing at 2.5–4 m today, 5.7–8.2 |
| Cats of Ulthar | 6.4 → 6.4 | 7.4 → 7.2 | Nothing at 2 m or past 5.5 m today, 6.9–7.2 out to 9 m |
| Pickman | 12.2 → 12.3 | None → 7.8 | Nothing past 2 m today, 8.7–9.9 |
| Nasht and Kaman-Thah | None → 6.6, 4.1 at 3 m | 9.1 and 5.2 → 8.0 and 5.8 | Nothing within 5 m today |
| Yithian archivist | 11.5 → 11.3–11.5 | 8.4 → 8.0 | Nothing at 4–6 m today, 8.0–10.5 |

- **Two exceptions, with their reasons on the sheets.** The cats have one ranged attack and two leaps, because a cat
  throws nothing. The priests have five attacks, no blow of the body and no chain, because they hold off and strike with
  a fire.

Every other floor holds: opening wind-ups by weight and travel, 14 frames for a link, 40 for anything from afar, bolts
at 10–12 m/s. An ally does not always have two choices: past about 14 m Nodens and Pickman have one, past 5.6 m the
triton and past 5.1 m the archivist; the priests have one between 2.6 and 3.2 m. He walks in, as he does today.

## What to check when built

- **Nobody mistakes them.** Each ally beside its nearest model, at twenty metres, by moonlight and by lantern, before a
  clip is made.
- **They never strike the investigator** and announce themselves once (`tests/foesStrike.test.ts`). Marks, waves and
  bolts carry their owner’s side already; look at the thunder’s ring and the clan with the investigator in the midst.
- **The way behind.** `allyTrail.ts` must know the priests’ step by its base, or they are left on the stairs. Walk all
  six down one stair, and Nodens through every door on the cliffs’ way and round the Pharaoh’s columns.
- **Two new mark looks** (`cats`, `javelin`) come from outside and from above, and one new shot form (the mirror’s
  `glint`). The triton’s `conch` becomes a blast, and the priests’ `brand` a flame.
- **The light.** Nodens’s flames and the priests’ fire are drawn and cast nothing; the only lit double crown is
  Nyarlathotep’s.
- **Hands**: palm leading in the sweep, down on the slap, forward in the priests’ push, each following its forearm, from
  more than one side.
- **Idling is most of what is seen of an ally.** Each needs two idles at least, and a walk that does not tire beside
  one’s own for an hour.
- **Sound.** Four of the six are silent today. The recorded words of the priests are not touched.
- **Tables and tests that name them**: `reviewedMerge.ts`, `alliedArtwork`, `reviewedCreatureAssets`, `shotLook`,
  `cavernPriests`, `slumberRealm`, `outerGods`, `hallucinations`. `tests/foeMovesets.test.ts` leaves allies out;
  `tests/bossMovesets.test.ts` will hold them, and one short test should hold the three rules above.

**Paper checks.** Matched the six forms to the reviewed atlas. Checked the 44 drafts in a temporary harness against the
library’s powers and poises, the wind-up floors, the bolts’ speed, the rounded shapes and the picks at every 0.05 m, and
reckoned the table of damage a second from the live wait between blows; the clan is counted at 4.2 hits of its seven and
the javelins at 1.8 of three. The quotations were checked against the texts. **No fight was run**: these numbers are
arithmetic, not play. No mesh, strike, motion, light, performance or sound has been made or accepted.

## Phase 21 decisions

**Accepted, 2026-12-24.** The author asked of decision 2 “why no trident for nodens ?” and then wrote “leave it out, all
accepted, start nodens and the tritons”: all twelve as written. 21a, 21b, 21c and 21d are built; the author asked for
the rest to follow on by themselves (2026-12-24).

What was recommended:

1. **Take the allies now, beside Phases 19 and 20.** No model, sheet or table of theirs is touched, and the groups below
   merge the trunk before they are built. The alternative waits until both are in.
2. **Let Nodens ride his shell.** Two dolphins carry it a hand above the ground, 2.2 m wide, his capsule grown from 0.58
   to 0.96 m to match, and no trident, which is Neptune’s. The alternative keeps the sprite’s old man on foot, and
   leaves shell and dolphins in the mist off the cliffs.
3. **Give the tritons a fish’s tail.** A man above, one long tail below, swimming a little off the ground, blowing his
   conch and not throwing it. One alternative is two tails, as on Bernini’s fountain. The other keeps the sprite’s green
   legged fish-man, which would stand beside four models like it.
4. **Make the cats one cat, the old general of Ulthar**, with his collar of rank, and let the rest come when he calls.
   The alternative is three cats in one file with one health between them, at a third of the triangles each.
5. **Make Pickman a ghoul of his own, with a javelin.** The alternative leaves him empty-handed, claws and teeth only,
   which brings him nearer the ghoul you already have.
6. **Crown the priests and take off their hoods.** The tale’s “pshent-bearing heads”, in dull cloth so that
   Nyarlathotep’s stays the only golden one. Their staff goes. The alternative keeps the sprite’s hoods.
7. **Build the archivist last, from your new Yithian.** Same race, hide, head and claws; his own are the satchels, the
   book case, the unarmed manner and the blows. The alternative builds him now on a cone of his own, and risks two
   Yithians that do not look like one race.
8. **Let the Great Race bleed “deep-greenish ichor”.** One word in `gore.ts` for the archivist, and one for the Yithian
   that can go in with your remodel, whose cut surfaces would be painted to match. The alternative leaves both pale.
9. **Adopt the 44 blows**, in their own table `allyMoves.ts`, with the two exceptions above. The alternative keeps the
   shared blows and only fits them to the bodies.
10. **Correct five field notes**, in every language, as worded on the sheets: Nodens, the tritons, the cats, Pickman,
    the priests. The archivist’s holds. No recorded line changes.
11. **Give Nodens a horror’s budget** and the other five a standard enemy’s. He is a god, met at two metres, and stands
    in the last fight. The alternative is the standard budget, with a face of some forty pixels.
12. **Work in four groups.** 21a — Nodens and the tritons, one court, and in time for Phase 20e, where he is called. 21b
    — the cats and Pickman. 21c — the priests. 21d — the archivist, when the new Yithian is in the trunk.

## Phase 21 sources

Read in the H. P. Lovecraft Archive on 2026-12-24. The short quotations here and on the sheets come from these texts.
The game’s look and powers are identified separately; what was inferred where the text is silent is listed under
“Invented, fitting” on each sheet. The pictures are credited on the sheets, with their links.

- H. P. Lovecraft, [The Strange High House in the Mist](https://www.hplovecraft.com/writings/texts/fiction/shh.aspx):
  Nodens, the shell, the tritons and their conches (§§83–84).
- H. P. Lovecraft, [The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx):
  Nodens and the night-gaunts, the war of the cats, Pickman among the ghouls, the cavern of flame, and Nyarlathotep’s
  golden pshent (§§83, 85–87).
- H. P. Lovecraft, [The Cats of Ulthar](https://www.hplovecraft.com/writings/texts/fiction/cu.aspx): the law of Ulthar
  and its cause (§85).
- H. P. Lovecraft, [Pickman’s Model](https://www.hplovecraft.com/writings/texts/fiction/pm.aspx): the ghouls he painted
  (§86).
- H. P. Lovecraft, [The Shadow out of Time](https://www.hplovecraft.com/writings/texts/fiction/sot.aspx): the Great
  Race, its books, its satchels, its blood, and the machine of mirrors (§88).

# Phase 17 on paper — Mu and R’lyeh

[Standing brief](CREATURE_MODELS.md#brief-holds-for-every-phase) · [Decisions requested](#phase-17-decisions) · [Sources](#phase-17-sources)

**Review, 2026-12-21.** After the Dreamlands the open world’s order (`regions.ts`) comes to `rlyeh`, “Mu & R’lyeh”. It was
reviewed beside Phase 16, on a branch of its own, so that neither waits for the other (decision 1). The realm has one standard
enemy still drawn as a sprite, the star-spawn, and two horrors, Ghatanothoa and Cthulhu. The Deep One, the cultist, the Dagon
priest and the Innsmouth hybrid that share its ground are models already, and it has no ally. I propose three model files, one
body each.

## Where the bodies have to work

| Place | Encounters to check |
|---|---|
| Open country, density 1.9 | Deep One 3, cultist 2; star-spawn, Dagon priest and hybrid 1 each. The `deep_procession` wanderers are four to six Deep Ones. Check the star-spawn on broken ground and among the standing stones, and two at once. |
| Places and monuments | The Streets of Wrong Angles: a maze, with five of cultist, star-spawn and Deep One; check the star-spawn’s width in its lanes. No star-spawn at the Door that Swung, Johansen’s Landing, the Bayou Idol, the Sunken Nave, the Dreaming Chamber, the Copper Temple of the Goat, the Hall of a Hundred Pillars or the Spire of Wrong Angles. |
| Risen R’lyeh | Star-spawn in the halls `sunken_court` and `angles` and in the corridors `star_tomb`, `angled_gallery` and `angle_top`, which are 4 m wide. Doors are 3.2 m wide with a lintel at 3.4 m; there is no roof. Blocks fall in `angled_gallery` and `angle_top`, and an eye watches `star_tomb`. Check it going through the doors, and rearing to its 4.18 m beside them. |
| The Tomb of Mu | Ghatanothoa alone in `mu`, a hall 48 m across with a ring 23 m in radius, and five monoliths 7 m tall that stand 11.5 m from the middle. The walls are 6 m high and it is 20 m: look at it from the rooms around as well. See [§67](#67-ghatanothoa). |
| The Great Door | Cthulhu at (352,336), radius 48 m, the sealed doorway 63.6 m behind the middle. Two star-spawn and 0.7 m of water from 66%, the *Alert* from 33%. See [§68](#68-cthulhu). |

Sources in `src/data/` include `regions.ts`, `sites.ts`, `wanderers.ts`, `dungeonsFar.ts`, `dungeonTraps.ts`,
`monumentsDeep.ts`, `poisBeyond.ts`, `arenaHousesBeyond.ts`, `entities/{greater,greatOldOnes}.ts` and `bestiaryNotes.ts`.

## Reading the sheets

The sheets give the tale’s words, the atlas frames, the rig, the parts, the motion, the field note, the pictures studied and
the proposed moves, in the form of [Phase 15](#reading-the-sheets); every rule there holds here. Frames index
`public/creatures/reviewed/index.json` from zero (front, left, back, right at rest, then the second and last front attack;
**m** mirrors). **H / R / aim** are the live capsule; `k = max(1, reachOf / 1.9)`. Budgets: 5,000 / 2,500 / 1,150 triangles,
one 256 px page and ≤128 bones for the star-spawn; 20,000 / 9,500 / 4,000 and one 1024 px page for Ghatanothoa; up to 30,000 /
14,000 / 6,000 and one 2048 px page for Cthulhu; ≤256 bones for either god. Unrigged Tripo HD bases, four weights, nearest
filtering, no added eye lights.

**The pictures.** For each of the three, pictures were fetched and studied as the brief asks (§6): 37, 30 and 51 artists, and
beside them Lovecraft’s own two drawings of the idol. Each sheet names those that settled the design, says what was kept from
whom, and gives the prompt drawn from them. The pictures stay in the scratchpad. Nothing was generated in this review. Names
of new parts, moves and shot forms are proposals.

## Standard enemies, §10

| § | Sheet | Current shared moves | Current → proposed |
|---|---|---|---:|
| 66 | [Star-spawn](creature_models/star_spawn.md) | tentacle_burst, slam, grab | 4.20 → 4.20 |

Read the proposed attacks as in [Phase 15](#standard-enemies-10): wind-up / active / recovery at 60 Hz, power counted once per
link, `mind` against the creature’s own sanity damage. The set keeps its old jobs (the bases above). It has three close blows
and a chain from zero distance, two far attacks over the whole far bracket and two choices at every 0.05 m out to it. Neither
far attack is a missile: an arm comes up through the paving under you, and a thought strikes the mind. They warn for 46 and 54
frames. The sheet gives the data’s reach and radius; the game scales them by `k`.

## Horror attacks, §9

**How measured.** The moves of `ghatanothoa` and `cthulhu` as the game compiles them from `bossMovesDeep.ts`, `attacks.ts`,
`bossPace.ts` and `bossPunish.ts`, with `attackRange` and `reachOf` and the phase weights in `entities/greatOldOnes.ts`. W/A/R
are the compiled frames; **pick** the current selection bracket in metres; weights in phase order, a dash for a compulsory
link. Contact, release and the 2.5 m segment rule as in [Phase 15](#horror-attacks-9). Numbers in a verdict are proposed
world-space targets before the player’s 0.40 m hurt radius: reach/radius under `tight`, then the edge the two make together.

**Size against room.** Ghatanothoa’s two direct blows reach 33 and 34 m from its middle in a hall whose ring is 23 m in
radius. Cthulhu’s reach 36 m (the grab), 44 and 46 m (the rake and the claw), 59 m (the fall), 65 m (the feelers) and 84 m
(the wings) in a court of 48 m. The targets bring each to the limb that strikes, so that there is ground outside every one of
them.

**Weight.** `docs/BOSS_WEIGHT.md` asks 72 frames of wind-up from a body 20 m tall and 102 from one of 40 m, and lets their
mass move no faster than about 34 and 47 m/s. It judges blows with a hit window. Marks, waves, gazes and pulls keep their
frames.

**Warnings.** By the author’s rule of 2026-12-21 (`docs/FX_FIDELITY.md`, rule 3) a warning stays only where the body cannot
give one. Here it stays for Ghatanothoa’s stare, tremor, lava, arms, roar and vents, and for Cthulhu’s call, arms, pull and
its burst. The surge is seen as it travels. The eight direct blows will have none, so each of their wind-ups must read from
the body alone.

## 67. Ghatanothoa

[Body and shots](creature_models/ghatanothoa.md) · phase two below 50% HP

The tale gives it a trunk, tentacles, an octopus’ eyes and half a shape, and makes the sight of it the whole of its horror.
The sprite has no trunk. Two of its ground attacks do not land where they are aimed. Six of the lava’s twelve marks fall
outside the hall and are never laid. Between a quarter and a half of the vents fall past the wall and are drawn onto it.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `ghatan_stare` · 2/2 | 40/30/38 · 0–210.53 | gaze, mind 9 | **Re-stage.** The lids of the three low `eyes` draw back one after another and the bars in them widen: “octopus-eyed”. Paint, not light. |
| `ghatan_tentacles` · 2/1 | 40/12/40 · 0–36.84 | hit 25.26/7.37/1.30, 180° to −180° | **Reshape.** A wave runs round the sixteen tentacles of the `skirt`, each lashing only its own share; one limb taken all the way round would move at about 790 m/s. 10.38/4.22, edge 14.60; wind-up 72, active 24, pick 0–14.74. |
| `ghatan_crush` · 1/1 | 43/5/44 · 0–25.26 | hit 18.95/14.74/1.30 | **Reshape.** It heaves the front of its `mass` up by 4 m at most and lets it down on you: “lumber down the basalt cliffs”. 7.79/6.16, edge 13.95; wind-up 84, the last 36 of it the fall; pick 0–14.21. |
| `ghatan_tremor` · 1/0 | 38/1/45 · 0–115.79 | ring 16.22 m/s, 6.49 wide, to 38.93 m | **Re-stage.** It drops its bulk where it stands and the floor answers: “a faint tremor convulsing the hated peak”. |
| `ghatan_lava` · 1/1 | 46/1/54 · 0–147.37 | twelve marks on six spokes, 15.73 and 44.93 m out, radius 4.38, fire 180 frames | **Reshape.** Marks are kept only within 18.12 m, so six of twelve land. The data’s ring [1.6, 3.5] in place of [3, 12] puts them at 11.19 and 17.36 m, and all twelve do. The island is “evidently of volcanic origin”. |
| `ghatan_rise` · 0/1 | 40/1/50 · 0–147.37 | two marks that follow at 3.8 m/s, radius 4.70, hold 30 | **Re-stage.** The arms that went down through the floor at 50% (`roots`) come up under you, out of “its unknown burrows”. |
| `ghatan_roar` · 0/1 | 22/28/38 · 0–126.32 | mind 18 | **Re-stage.** The reared `trunk` lifts and sounds: “terrific rumbling”. |
| `ghatan_vents` · 0/1 | 30/1/48 · 0–168.42 | six marks about you, 0–22.71 m, radius 5.52, fire 3.89 m for 150 frames | **Reshape.** With you 8, 12, 16 or 21 m from the middle, 23, 33, 43 or 51% of them end up on the wall. Radius 1.35 (4.38 m), ring [0, 3.6] (11.68 m) and fire 1.0 (3.24 m) make that 0, 5, 26 or 44%. The stones crack round the `mass` as they open. |

## 68. Cthulhu

[Body and shots](creature_models/cthulhu.md) · phases at 66% and 33% HP

The tale’s god gropes, lumbers, flops and slides, and is never quite one shape; the sprite stands. Here he stoops to every
direct blow and stays down while he recovers, which is when a blade can reach his head. The ground between his legs is open
(decision 6).

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `cthulhu_feelers` · 3/2/2 | 39/12/39 · 0–73.68 | hit 50.53/14.74/1.30, 140° to −140° | **Reshape.** The head comes down and the twelve `feelers` lash one after another, from his right to his left: “writhing feelers”. 16.98/6.88, edge 23.86, 85° to −85°; wind-up 102, pick 0–24.21. |
| `cthulhu_claw` · 2/2/1 | 43/5/12 · 0–50.53 | hit 29.47/16.84/1.30 | **Reshape.** He feels for you and sets `pawL` down, 9 m across when it is spread: “prodigious claws”. 19.04/4.59, edge 23.63; wind-up 102, pick 0–23.58. |
| `cthulhu_claw_2` · link | 18/6/38 · — | hit 33.68/10.53/1.30, 70° to −70° | **Reshape.** `pawL` holds his weight and `pawR` rakes the stones in front of it. Today the rake covers 82 m in a tenth of a second. 19.04/4.59, 35° to −35° over 30 active frames (46 m/s): it takes 13 to 20 frames to pass over you, and a roll is safe for 22. |
| `cthulhu_seize` · 1/0/1 | 41/6/43 · 0–37.89 | hit 25.26/10.53/1.30, 45° to −45°, no guard | **Reshape.** Both `paws` close on you: “swept up by the flabby claws”. 16.52/4.59, edge 21.11, 20° to −20° over 15 frames; wind-up 102, pick 0–21.05. |
| `cthulhu_call` · 1/1/2 | 36/24/38 · 0–378.95 | mind 20 | **Keep.** The `head` lifts and the feelers hang still: “Some day he would call, when the stars were ready”. |
| `cthulhu_surge` · 1/1/1 | 48/1/50 · 0–336.84 | surge 8.1 m/s, 3.51 wide, lane half 9.45 | **Keep.** He throws the `mass` forward: “vast wave-raising strokes of cosmic potency”. Once one can stand under him the wave must start from his middle: it starts 8.5 m out today and would miss them. |
| `cthulhu_fall` · 1/1/1 | 64/6/52 · 0–58.95 | hit 33.68/25.26/1.30 | **Reshape.** He rears and lets the whole `mass` go: “flopped down the slimy stones”. 14.68/11.93, edge 26.61; wind-up 120, the last 70 of it a fall of 15 m at most; pick 0–26.95. |
| `cthulhu_wings` · 0/2/1 | 34/8/38 · 0–105.26 | hit 58.95/25.26/1.30, 80° to −80°, push 16.06 | **Reshape.** The gust strikes, not the wing. The `wings` begin their beat about 40 frames before it: “the faint beating of great wings”. 23.86/12.39, edge 36.25, the push as it is; wind-up 102, pick 0–35.79. |
| `cthulhu_rise` · 0/2/1 | 40/1/50 · 0–294.74 | three marks that follow at 4.2 m/s, radius 6.65, hold 26 | **Re-stage.** The arms of his hordes come up out of the “green slimy vaults” under the court. A mark is a little wider than one star-spawn with its arms spread. |
| `cthulhu_drown` · 0/0/1 | 30/54/1 · 20–231.58 | pull 3.2 m/s, within 252.63 m | **Re-stage.** The water he has gone down into turns about him: “a mighty eddying and foaming in the noisome brine”. |
| `cthulhu_drown_burst` · link | 22/6/48 · — | ring hit 0/20.19/1.30 | **Keep.** The whirl breaks outward round him. |

## What to check when built

| Boss | Current solo seconds | Current solo lives | Floor on joining `RECALIBRATED` |
|---|---:|---:|---:|
| Ghatanothoa | 241 | 0.68 | 0.502 |
| Cthulhu | 96 | 0.57 | 0.498 |

The first two columns are the rounded rows of `BALANCE.md` at the standing (rows 36 and 35, Ghatanothoa with its gaze waived);
the last applies `tests/balance.test.ts`’s rank formula to the 47 entries. Neither god is yet in `RECALIBRATED`. Both stand
above their floors today. The reshaped blows reach about half as far and warn about two to three times as long, so expect both
gods to cost less, and bring them back up by their own numbers (decision 12). Keep the 38-frame final recovery,
`BOSS.blowMost` and the escape after stagger. Run `BALANCE_WRITE=1 npm run audit` after the bosses, with `npm run check`,
`npm run check:demo`, the model checks and the §13 proof.

- **Tests and tables that change.** The star-spawn leaves `SHARED_STILL` in `tests/foeMovesets.test.ts` and enters
  `tests/foeMovesetBudgets.ts`; its entry in `creatureSounds.ts` becomes that of a creature with no cry. Ghatanothoa joins
  `SOLID` in `tests/hurtShapes.test.ts`. Cthulhu joins `STANCED` in `tests/colossusStance.test.ts`, which today asserts that
  he has no stance.
- **The engine, for 17c.** A stoop that takes longer the larger the body (`MODEL_PLAY.stoop`). A surge that starts from the
  middle of a body with a stance. A `burst` clip played when the *Alert* rams him, in place of the stagger.
- **The two star-spawn at 66%.** Today they are set down 2.5 to 4.5 m from his middle (`BOSS.summonRing`), which is inside his
  body, and are thrown out to its rim, 13.1 m, in one frame. With a stance they should stay between his feet and walk out.
  Check it, and measure the fight with them.
- **Every blow.** Give each of the 19 its `by` part and `from` anchor (none has one today). Until the effects rework the game
  still draws every blow’s edge on the ground: redraw it to the new shape, and photograph the direct blows without it as well.
  The seven new standard attacks need their lessons under UNMADE, and the two corrected notes their text, in the four
  languages. Neither god is done until its body is heard (`docs/BOSS_WEIGHT.md`); each sheet lists what it needs.

**Paper checks.** Matched the three forms to the reviewed atlas and the game export. Checked the 19 boss rows against the
compiled windows, hit spheres, marks, picks and phase weights, and the edges against the two rings. Checked the seven proposed
standard moves and the ten reshapes in a temporary harness against the library and the existing attacks, with the rounded
shape comparison of `tests/bossMovesets.test.ts`, `leastFoeWindup`, the far-attack floors and cycle, the old jobs, the power
sum, two choices at 0.05 m intervals, the wind-ups of the weight rule, and no pick past its blow’s edge. Laid the lava and the
vents with the game’s own `planSpots` in a ring of 23 m. Quotations were checked against the texts, and the pictures in the
sheets’ tables were looked at again beside what is said of them. These are design checks: no mesh, strike, motion, light,
performance, sound or feel in play has been accepted.

## Phase 17 decisions

I recommend the following for the build. The three sheets and the 19 rows above are proposals. **Three keeps, six re-stagings,
ten reshapes, no replacements or cuts.** Keep the recorded lines, the deaths, the arrival beats and the phase thresholds.

1. **Take Mu and R’lyeh now, beside Phase 16.** `regions.ts` meets it next, and only documents change here. The builds will
   share a few files (`foeMoves*.ts`, `foeBlows.ts`, `creatureSounds.ts`, `SHARED_STILL`, `BALANCE.md`): whichever group comes
   second merges the trunk first.
2. **Make the star-spawn an octopus that walks.** The tale calls its race “shaped like octopi” and gives the wings and claws
   to Cthulhu. The alternative is the sprite’s body, which about two in three of the artists draw too: a squat lesser Cthulhu
   with clawed hands and small wings.
3. **Give it seven attacks at its current power, and no cry.** Today it bellows. The tale gives the Great Old Ones
   “transmitted thought” for speech, and their spawn takes after them: it has the sounds of its body, and a thought that
   strikes from afar. The alternative keeps the bellow.
4. **Build Ghatanothoa by the one line the tale gives it.** A footless mound on a skirt of tentacles, three low octopus’ eyes,
   and one trunk that lies coiled in the first phase and rears in the second. No mouths strewn over it, as most artists have.
   The alternative keeps the sprite’s heap of ropes, without a trunk.
5. **Build Cthulhu by the idol, by Lovecraft’s own drawings and by Johansen’s account.** Six small eyes where the sprite has
   two, no neck, flesh that does not keep its shape, 40 m, one 2048 px page and up to 30,000 triangles. The alternative keeps
   two eyes.
6. **Let one walk in beneath him.** He gets a stance like Father Dagon’s: his legs keep you out and the ground between them is
   open. Every blow must then reach someone standing there, which is why the surge has to start from his middle. The
   alternative keeps him solid to his rim, as he is today.
7. **Show his two changes.** At 66% the wings, folded until then, open. At 33% he slides into the water to the breast, and his
   head and feelers come near a blade’s reach. The alternative keeps him standing in the last phase.
8. **Adopt the ten reshapes.** Eight direct blows brought to the limb that strikes, and the lava and the vents laid where they
   can land.
9. **Set the new wind-ups before any clip is keyed.** 72 and 84 frames for Ghatanothoa, 102 and 120 for Cthulhu, as the weight
   rule asks. The damages stay as they are: from 36 frames up a blow already carries its full weight.
10. **Correct two field notes.** The star-spawn’s and Ghatanothoa’s, as worded on their sheets. Cthulhu’s holds.
11. **Keep the *Alert*, and let him burst.** Her ram gets a clip of its own, 150 frames, in which he bursts and draws together
    again. Today he only staggers.
12. **Recalibrate both gods as they are built.** Both join `RECALIBRATED` and are kept above their floors (0.502 and 0.498
    lives).
13. **Work in three groups.** 17a — the star-spawn. 17b — Ghatanothoa. 17c — Cthulhu, with the two star-spawn and the *Alert*.

- **Decision** (2026-12-21): “Accepted”: all thirteen adopted as written, built in the three groups of decision 13, one a
  message.
- **17a is built** (2026-12-22): `star_spawn` (Tripo HD `a2`, unrigged, its eight arms one Tripo arm laid eight times, our own
  108-bone skeleton), with its seven attacks at power 4.20, no cry and its corrected field note (decisions 2, 3 and 10). Its sheet’s
  “Built” says how.
- **17b is built** (2026-12-22): `ghatanothoa` (Tripo HD `a2`, unrigged, with one Tripo trunk and one Tripo tentacle laid sixteen
  times, our own 173-bone skeleton), with its four reshaped blows, its longer wind-ups and its corrected field note (decisions 4, 8, 9 and
  10), solid to its rim, and recalibrated (decision 12). Its sheet’s “Built” says how.
- **17c is built** (2026-12-23): `cthulhu` (Tripo HD `a5` from a turnaround of a concept picture, unrigged, our own 244-bone skeleton), with
  his reshaped blows and longer wind-ups (decisions 8 and 9), one body for his three phases (decision 7), open ground between his legs
  (decision 6), two star-spawn that come out from there, the *Alert*’s burst, and recalibrated (decision 12). The sprite is no reference
  for his look, at the author’s word. His sheet’s “Built” says how.

## Phase 17 sources

Read in the H. P. Lovecraft Archive on 2026-12-21. The short quotations on the sheets come from these texts. The game’s look,
powers and deaths are identified separately; the designs inferred where the text is silent are listed under “Invented,
fitting” on each sheet. The pictures are credited on the sheets, with their links.

- H. P. Lovecraft, [The Call of Cthulhu](https://www.hplovecraft.com/writings/texts/fiction/cc.aspx): the clay, the idol, the
  risen city, its god and his hordes (§§66, 68).
- H. P. Lovecraft, [At the Mountains of Madness](https://www.hplovecraft.com/writings/texts/fiction/mm.aspx): the land race of
  the Cthulhu spawn and its war with the Old Ones (§66).
- H. P. Lovecraft and Hazel Heald, [Out of the Aeons](https://www.hplovecraft.com/writings/texts/fiction/oa.aspx):
  Ghatanothoa, the fortress on Yaddith-Gho and the island that rose (§67).

# Phase 20 on paper — The outer realms

[Standing brief](CREATURE_MODELS.md#brief-holds-for-every-phase) · [Decisions requested](#phase-20-decisions) ·
[Sources](#phase-20-sources)

**Review, 2026-12-23.** After Beyond the Gate the open world’s order (`regions.ts`) ends with the six realms of the
Outer Dark: the Cloud Summit, the Black Wood, the Pale Lattice, the Piping Dark, the Gate of Spheres and the Court at
the Centre. I read “The outer realms” as these six. Every standard enemy that walks there is a model already, and they
have no ally. Their seven horrors are the last in the journey that are still sprites: the Other Gods, Shub-Niggurath,
the Ancient Ones, the Daemon Pipers, Yog-Sothoth, Azathoth and Nyarlathotep. I propose eight model files, two of them
Nyarlathotep’s, and no Tripo at all for Yog-Sothoth.

## Where the bodies have to work

| Place | Encounters to check |
|---|---|
| The Cloud Summit | The Other Gods alone at (300,300), ring 24 m, a crown of crags and four twisted spires 26 m high under a black eclipsed moon, the Cyclopean symbol graven 23 m across in the floor. See [§76](#76-the-other-gods). |
| The Black Wood | Shub-Niggurath at (200,300), ring 32 m, a wall of trunks 10 m high, three root arches to come in by, an altar and a closed cave behind it. Her roots stand in the ring, each with a `thousand_young`. See [§77](#77-shub-niggurath). |
| The Pale Lattice | One of the Ancient Ones at (256,310), ring 24 m, a hexagon of pale prisms; nine pedestals on an odd curve behind, eight with their Shapes, the ninth bare. See [§78](#78-the-ancient-ones). |
| Beside ’Umr at-Tawil | Up to two `ancient_ones` called up from 60%: the same file. |
| The Piping Dark | The Pipers at (330,300), ring 24 m, among black bone flutes, two great drums and four small. See [§79](#79-the-daemon-pipers). |
| The Gate of Spheres | Yog-Sothoth at (250,320), ring 34 m, seven crystal walls, three great rings, standing stones; globes that are gates; a dhole from 60%. See [§80](#80-yog-sothoth). |
| The Court at the Centre | Azathoth at (150,330), ring 44 m, an empty throne 24 m high behind, thirteen dancers 10 m high on a low wall, four greater beyond. The floor fractures. See [§81](#81-azathoth). |
| The hall of the Black Pharaoh | Nyarlathotep at (372,330), ring 30 m, eight giants with torches, four sparking rods, twelve columns with fires; two decoys, a servant, and Nodens if he is called. See [§82](#82-nyarlathotep). |

Sources in `src/data/` include `regions.ts`, `entities/outerGods.ts`, `bossMovesLast.ts`, `attacks.ts`, `bossPace.ts`,
`bossPunish.ts`, `cutscenes{Boss,Deep,Fall}.ts`, `bossDeathsDeep.ts`, `bossCards.ts`, `epitaphs.ts`, `speechBosses.ts`
and `bestiaryNotes.ts`, with `src/world/places/` and
`src/systems/signatures/{azathoth,nyarlathotep,shub,yogSothoth}.ts`.

## Reading the sheets

The sheets give the tale’s words, the atlas frames, the rig, the parts, the motion, the field note, the pictures studied
and the proposed moves, in the form of [Phase 15](#reading-the-sheets); every rule there holds here. Frames index
`public/creatures/reviewed/index.json` from zero. **H / R / aim** are the live capsule; `k = max(1, reachOf / 1.9)`.
Budgets: 17,000 / 8,200 / 3,500 triangles, one 1024 px page and ≤256 bones for each file; Shub-Niggurath and Azathoth
are colossi and have a 2048 px page and up to 30,000 and 34,000. Unrigged Tripo HD bases, four weights, nearest
filtering, no added eye lights.

**The pictures.** For each of the seven, pictures were looked for on two sites and studied as the brief asks (§6). Six
of them have twelve artists or more. **The Ancient Ones have fewer than ten**: only two pictures show them on their
pedestals, and their sheet says which of the others show the same scene, ’Umr at-Tawil, or another subject. Every
picture in the sheets’ tables was looked at again beside what is said of it. The pictures stay in the scratchpad.
Nothing was generated in this review. Names of new parts, moves and shot forms are proposals.

**What the tales leave open.** Shub-Niggurath is described in no tale, only in a letter. The Other Gods, the Pipers and
Azathoth are described by what they do. Yog-Sothoth has one sentence. Only the Ancient Ones and Nyarlathotep are really
seen. Each sheet lists what was invented to fill the gap.

## Horror attacks, §9

**How measured.** The moves of the seven as the game compiles them, with `attackRange` and `reachOf` and the phase
weights in `entities/outerGods.ts`. W/A/R are the compiled frames; **pick** the current selection bracket in metres;
weights in phase order, a dash for a compulsory link. Contact, release and the 2.5 m segment rule as in [Phase
15](#horror-attacks-9). Numbers in a verdict are proposed world-space targets before the player’s 0.40 m hurt radius:
reach/radius, then the edge the two make together. Marks laid in a pattern are reckoned from the body’s rim.

**Size against room.** Three of the seven are so great that the common rule for picks fails them. A great body’s aimed
blows start at 20 m, so inside that Yog-Sothoth never uses his ray, his volley, his sweep, his gate or his maw, and
Shub-Niggurath never tramples, calls, or draws you in. His two bursts fill or overfill his arena (40.0 and 31.6 m in a
ring of 34), while the lesson says “Be beyond them”. The Other Gods fall upon someone up to 28.4 m away and land 9 m
short, and the marks of their riven symbol overlap (2.87 m in radius, their middles 4.88 m apart), while the lesson says
“Stand between the marks”. The Pipers have nothing but their drone and their whirl for anyone within 4 m.

**Weight.** `docs/BOSS_WEIGHT.md` asks 38 frames of wind-up from a body 5.4 m tall, 68 from 18 m and 72 from 20 m, and
lets their mass move no faster than about 17, 32 and 34 m/s, the end of a limb about twice that. Seven blows fail it:
the Other Gods’ first paw and their stamp (33 and 30 frames) and their fall (34 m/s); Shub-Niggurath’s ropes (38 frames,
and 516 m/s at the tip), her trampling (48 frames, 46 m/s) and her hoof (58); and Yog-Sothoth’s weight (56).
Nyarlathotep’s last form has two more: the lash all round at 108 m/s, and the grip, 4 frames short. Light, sound, notes,
marks and pulls have no mass and are exempt, and so is nearly all that Azathoth does.

**Warnings.** By the author’s rule of 2026-12-21 (`docs/FX_FIDELITY.md`, rule 3) a warning stays only where the body
cannot give one. Here it stays for what comes up out of the ground or down from above (the riven symbol, the roots, the
young, the pedestals’ stones, the quarters, the lightning, the stars, the sparks, all of Azathoth’s marks) and for what
strikes the mind (the scream, the bleat, the regard, the chant, the drone, the howl, the eye). The paws, the fall, the
hoof, the ropes, the trampling, the sceptre, the weight of the globes, the grip, the lash and the fist have none, so
each of their wind-ups must read from the body alone.

## 76. The Other Gods

[Body and shots](creature_models/other_gods.md) · phase two below 50% HP

Every blow is a step of the dance, done “slowly, awkwardly, and absurdly”. The scream that is theirs today is not
theirs: they are “voiceless”, and it was Barzai who screamed.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `othergods_smite` · 2/2 | 33/5/14 · 0–6.82 | hit 3.98/2.27 | **Reshape.** `paw_r` comes over and down, late: “slimy paws”. Wind-up 38, at power 1 (0.8 today). |
| `othergods_smite_2` · link | 30/5/38 · — | hit 5.12/3.98 | **Reshape.** `paw_l` after it, because the weight has gone that way. 4.55/2.53, edge 7.08: a paw and not a wall. |
| `othergods_scream` · 1/1 | 32/26/33 · 0–56.84 | mind 16, no sight needed | **Reshape.** All four arms open to the sky and it throws its blunt head back, in silence. The scream is a man’s and goes upward: “I am falling into the sky!” And the sky draws: a pull of 2.6 m/s, 40 active frames, to 23.9 m, “the frightful pull from unknown heights”. New lesson. |
| `othergods_eclipse` · 1/1 | 54/6/36 · 0–9.95 | burst all round, 9.66 | **Keep.** It curls in over its feet and the dark curls with it, then opens: “an eclipse foretold in no books of men”. |
| `othergods_tremor` · 1/1 | 30/1/42 · 0–31.26 | ring 13.5 m/s, 1.35 wide, to 25.29 from its rim | **Reshape.** `foot_r` stamps. Wind-up 38, recovery 10, and into `othergods_tremor_2`. |
| `othergods_tremor_2` · link | none today | — | **New.** `foot_l` comes down after it: 30/1/42, a ring at 16.9 m/s, power 0.9. A dance has two feet. |
| `othergods_fall` · 0/1 | 45/18/37 · 11.37–28.42 | carried 13.49 m, hit 3.41/2.27 | **Reshape.** It trips on its own dance and rolls over you: they “rolled and tumbled mindlessly”. The same 13.49 m over 41 active frames (17.2 m/s), pick 5.68–19.18. |
| `othergods_spokes` · 0/1 | 34/1/44 · 0–45.47 | 8 marks 6.38 m from its middle, radius 2.87, one every 7 frames, 48 to break | **Reshape.** The symbol breaks open in the floor again, “as if the rock had been riven by some titanic chisel”. 7.39 m from its middle, radius 1.69: gaps of 2.3 m, so that the lesson is true. Pick 0–9.52. |

## 77. Shub-Niggurath

[Body and shots](creature_models/shub_niggurath.md) · phase two below 50% HP · a fifth of the harm while a root of hers
stands

No tale has her do anything. Her blows are made of her name: goat, wood, young, and the mother of them. Nothing changes
in what each is, but five are cut down to what a body 18 m tall can do in a ring of 32.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `shub_ropes` · 2/2 | 38/12/35 · 0–33.16 | hit 24.63/6.63, 60° to −180° | **Reshape.** The `ropes` hanging from her swing round in one bundle, low. 14.00/3.51, 90° to −90°, 68/42/35, pick 0–17.91. |
| `shub_stampede` · 1/1 | 48/18/37 · 20–94.74 | carried 18.47 m, hit 11.37/13.26 | **Reshape.** The top of the cloud leans, and the legs run to stay under it. 68/30/37 (30.8 m/s), 8.93/5.23, pick 12.32–32.59. |
| `shub_birth` · 1/2 | 36/1/33 · 18.95–85.26 | a pool under you, radius 8.00 | **Reshape.** The `belly` lets black water down and it finds its way under the leaves. Radius 4.92, pick 9.47–32.21. |
| `summon` · 1/1 | 40/1/33 · 20–284 | one of the `thousand_young` | **Keep.** One that has been turning over under her skin drops, and stands up: “with a Thousand Young”. From 20 m, as now: she calls them against someone who keeps away. |
| `shub_roots` · 1/0 | 32/1/44 · 0–151.58 | 6 marks 7.69–13.85 out, radius 5.23, one every 7 frames | **Keep.** She lowers herself and the wood’s roots come up: she is its goat, “the Black Goat of the Woods”. |
| `shub_musk` · 1/1 | 40/1/46 · 0–151.58 | 3 clouds, radius 2.97 | **Keep.** The `mouths` breathe out together: the cloud that is she. |
| `shub_hoof` · 1/1 | 58/6/44 · 0–26.53 | hit 15.16/12.32 | **Reshape.** `hoof_1` is drawn up into the cloud and comes down out of it. 72 frames, 12.00/4.62, pick 0–16.96. |
| `shub_bleat` · 0/1 | 22/26/33 · 0–113.68 | mind 20, no sight needed | **Keep.** One of the `mouths`, then all: “The Hooded Thing bleated”. |
| `shub_young` · 0/1 | 40/1/46 · 0–132.63 | 4 marks that follow, radius 4.46 | **Reshape.** Her young creep under the leaves to your feet. Radius 2.77, one of them and not a house. |
| `shub_womb` · 0/1 | 34/54/1 · 20–104.21 | pull 2.6 m/s to 123.16 | **Reshape.** The underside of her opens, dark, and the leaves go in. Pick and pull 9.47–32.21, the ring. |
| `shub_womb_burst` · link | 20/6/44 · — | burst all round, 12.93 | **Keep.** It closes: “All-Mother”. |

**As built** (2026-12-24, Phase 20b): the table as accepted, to the frame. Her health, poise and damage are not changed.

## 78. The Ancient Ones

[Body and shots](creature_models/ancient_ones.md) · phase two below 50% HP · it never leaves its pedestal

In the tale They would no more strike a man than “a mammoth pause to visit frantic vengeance on an angleworm”. So
nothing here is done in anger. It is a rite, and he is in the way of it. It has a sceptre and no blow uses it: that is
the one thing added.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `ancients_regard` · 2/2 | 30/30/33 · 0–30.32 | gaze, mind 7, needs sight | **Keep.** The `hood` turns to you, and behind it eight more. There is nothing in any of them. |
| `ancients_chant` · 1/1 | 36/14/33 · 0–18.19 | mind 15.4 | **Keep.** The whole curve “chanted and nodded”. |
| `ancients_arc` · 1/0 | 46/44/35 · 4.55–22.74 | light sweeping 60° to −120°, 19.70 long, 0.86 wide | **Reshape.** The light goes out from the `sceptre_head` and is carried round with a nod: “a gesture of those oddly carven sceptres”. Pick 0–19.71. New lesson: it has no hands. |
| `ancients_sceptre` · 2/2 | none today | — | **New.** The `sceptre` is let down on whoever stands at the foot of the pedestal, 33/6/36 · 0–4.09, hit 2.95/1.11, power 1.4. A greeting that weighs a hundredweight. |
| `ancients_pillar` · 0/1 | 50/1/40 · 7.58–33.35 | light 36.94 long | **Re-stage.** It is level and its lesson says that it “comes down”. In its sleep the `sceptre` dips toward you and the light goes straight out of it. New lesson. |
| `ancients_pedestals` · 0/1 | 46/1/50 · 0–30.32 | 3 marks to 12.31, radius 1.60, 14 frames apart | **Re-stage.** Stone falls today, out of an open sky. In the tale the pedestals are what there is: six-sided pillars come up through the floor, and go back. New lesson. |

**As built** (2026-12-24, Phase 20c): the table as accepted, but for the sceptre's sphere, 2.60/1.46 m: as far out as the table's, and in to the
stone, where one who stood against it was inside of the blow and unhurt. Its health and poise are not changed; damage 86 to 87, so that its
heaviest blow stays where it was.
In Phase 20d the sceptre's power went from 1.4 to 1.25: with the wider sphere the audit's bot lost 0.88 of a life, over the fight's band; now 0.64.

## 79. The Daemon Pipers

[Body and shots](creature_models/daemon_pipers.md) · phase two below 50% HP

They do not fight. They play, and “the aimless waves” do the rest. The second player gets a part of his own.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `pipers_drone` · 2/1 | 20/40/33 · 0–15.92 | mind 14 | **Keep.** `flute_a` and `flute_b`, one note each, a hair apart: “thin”, “monotonous”. |
| `pipers_phrase` · 1/0 | 40/1/10 · 5.31–23.87 | 1 bolt, radius 0.46, 10 m/s | **Reshape.** `flute_a`. Pick 0–23.87: someone at their feet hears it too. |
| `pipers_phrase_2` · link | 14/1/10 · — | 1 bolt, 11 m/s | **Re-stage.** `flute_b` has the second note, late. |
| `pipers_phrase_3` · link | 14/1/38 · — | 1 bolt, 12 m/s | **Keep.** `flute_a` again. |
| `pipers_whirl` · 1/1 | 38/70/48 · 0–18.57 | 4 arms of notes, one every 11 frames, turning 21° | **Keep.** The mass turns under them and they go round, playing: the dance they pipe for. |
| `pipers_chord` · 0/2 | 44/1/40 · 3.98–18.57 | 6 bolts across 50° | **Reshape.** `flute_a`, all its holes at once, and out of the crack. Pick 0–18.57, recovery 10, and into `pipers_chord_2`. |
| `pipers_chord_2` · link | none today | — | **New.** `flute_b` answers: 22/1/40, 5 bolts across 40°, in the gaps of the first, power 0.5. “two amorphous idiot flute-players”. |
| `pipers_hush` · 0/1 | 18/1/30 · 5.31–39.79 | darkness, then `pipers_phrase` | **Keep.** Both `flutes` stop. It is the worst thing they do. |
| `pipers_echo` · 0/1 | 44/1/46 · 3.98–19.89 | 2 bolts 90° apart, four glances off the walls | **Keep.** One from each: “aimless waves whose chance combining”. |

**As built** (2026-12-24, Phase 20c): the table as accepted, to the frame. Their health, poise and damage are not changed. What leaves a flute is a
small pale ring, a tone, and each leaves the flute that sounds it.

## 80. Yog-Sothoth

[Body and shots](creature_models/yog_sothoth.md) · phases at 60% and 25% HP · he floats in one place and is elsewhere

Every blow is a globe that swells, or falls, or is somewhere else. Of the picks that began at 20 m only the gate’s
stays; the others begin near his rim. The two bursts leave room to be beyond them.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `yog_ray` · 2/2/3 | 44/1/40 · 20–231.58 | light 97.33 long | **Reshape.** One of `globe_1` to `globe_6` fills with light until its film goes white. Pick 12.00–34.42. |
| `yog_gate` · 1/1/1 | 24/1/20 · 20–315.79 | gone, then beside you, then `yog_iris` | **Keep.** All the globes go into the smallest, and it is here: “Yog-Sothoth is the gate”. From 20 m, as now: he comes to someone who keeps away. |
| `yog_iris` · link | 37/6/36 · — | burst all round, 31.58 | **Reshape.** They come out of it again all at once. 14.92: it can be rolled, or left. |
| `yog_spheres` · 1/0/0 | 38/6/36 · 0–36.84 | burst all round, 40.00 | **Reshape.** They swell until they touch. 16.87, pick 0–17.26. “Be beyond them” can now be done. |
| `yog_quarters` · 1/0/0 | 46/1/50 · 0–189.47 | ten wedges, half and then half | **Keep.** The floor is two moments, and only one of them is safe: “Past, present, future, all are one”. |
| `yog_storm` · 1/0/0 | 40/1/46 · 0–168.42 | 6 marks, radius 4.54, one every 9 frames | **Keep.** Lightning, as on Sentinel Hill. |
| `yog_keeper` · 1/1/1 | 56/6/44 · 0–29.47 | hit 18.95/11.58 | **Reshape.** `globe_0` draws up and comes down with all the rest behind it: “guardian of the gate”. 72 frames, 12.00/5.52, pick 0–17.89. |
| `yog_volley` · 0/1/0 | 46/1/40 · 20–147.37 | 6 bolts across 64°, radius 0.97 | **Reshape.** Six small globes are let go. Pick 10.00–34.42. |
| `yog_iris_sweep` · 0/1/2 | 50/44/35 · 20–157.89 | 4 lights sweeping 45° to −45°, 48.67 long, 2.27 wide | **Reshape.** Four globes stand out in a cross and turn. Pick 0–34.42. |
| `yog_globes` · 0/1/0 | 38/70/48 · 0–147.37 | 2 arms, one every 6 frames, turning 9° | **Keep.** The small ones stream off him: “a congeries of iridescent globes”. |
| `yog_starfall` · 0/0/1 | 44/1/50 · 0–189.47 | 10 marks to 32.44, radius 4.87 | **Keep.** Globes from another sky: “as though suns and worlds and universes had converged upon one point”. |
| `yog_maw` · 0/0/1 | 26/60/1 · 20–115.79 | pull 3.6 m/s to 147.37 | **Reshape.** They open into a ring, and all goes into it. Pick 10.00–34.42, pull to 34.74. |
| `yog_maw_burst` · link | 24/6/44 · — | burst all round, 15.57 | **Keep.** The ring closes. |

**As built** (2026-12-24, Phase 20d): the table as accepted, to the frame. His health and poise are not changed; damage 25 to 30, as accepted. His
after-images stand where a globe will be a moment on, and each globe has this place in it as it was a few moments ago.

## 81. Azathoth

[Body and shots](creature_models/azathoth.md) · phases at 72%, 45% and 20% HP · blind: he aims at nothing

He was given a fight of his own in October (docs/DECISIONS.md, 2026-10-29) and it is a good one. His frames, marks and
damage stay. What is new is who does each thing: he, his flutes, his drums, or his dancers. Six of the rows are theirs.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `blind_rays` · 3/2/0/1 | 96/100/80 · 0–473.68 | 4 lights turning 0° to 72°, 35.76 long, 0.72 wide, then `dirge` | **Re-stage.** The `whirl` opens to the four sides, and what is in it looks out and does not see: “idiot vortices that ray-streams fanned”. |
| `dirge` · 2/1/0/0 | 48/1/22 · 0–473.68 | ring 15.5 m/s, 1.99 wide, to 30.20 from his rim | **Re-stage.** The four great flutes behind him sound. He is shaken by it, and the ring goes out: “the aimless waves”. |
| `dirge_2` · link | 14/1/22 · — | ring 18.3 m/s | **Re-stage.** The next flute. |
| `dirge_3` · link | 14/1/36 · — | ring 22.3 m/s | **Re-stage.** The next. |
| `rift_tentacles` · 3/2/0/0 | 78/1/95 · 0–473.68 | 10 marks round his rim, radius 2.58, 80 to break, then `dance` | **Keep.** The `ropes` go down into the floor all round him, and come up. |
| `dance` · 1/2/2/2 | 46/1/50 · 0–473.68 | 13 marks in a spiral 1.99–11.52 off his rim, radius 3.58 | **Re-stage.** Each of the thirteen on the wall takes a step, one after another, and where it would have trodden the floor breaks: “encircled by his flopping horde”. |
| `drumbeat` · 1/0/0/0 | 44/1/46 · 0–473.68 | two rings of 5 marks, 3.18–14.30 off his rim, radius 4.21 | **Re-stage.** The two drums by the way in: “the muffled, maddening beating of vile drums”. |
| `seethe` · 0/1/1/0 | 40/1/44 · 0–473.68 | 12 marks to 27.02 off his rim, radius 3.18, pools | **Keep.** His `domes` break, and what was in them comes down: he “blasphemes and bubbles”. |
| `miasma` · 0/1/1/1 | 46/1/48 · 0–473.68 | 4 clouds, radius 4.32, mind | **Re-stage.** The `mouths` mutter, and it can be seen: “Things he had dreamed but could not understand”. |
| `chaos_rays` · 0/0/3/3 | 100/125/85 · 0–473.68 | 3 lights turning 60° to −35°, 35.76 long, then `drumbeat` | **Keep.** The `whirl` again, and wide open: “nuclear chaos”. |
| `rift_cascade` · 0/0/2/3 | 84/1/160 · 0–473.68 | 7 marks to 23.84 off his rim, radius 2.58, then `dirge` | **Keep.** He turns over, and the `rim` of him comes up through the floor in seven places. |
| `maelstrom` · 0/0/2/2 | 36/90/1 · 20–189.47 | pull 4.6 m/s over the whole court | **Reshape.** Every one of the `mouths` breathes in: “gnaws hungrily”. Pick from 15, where his body ends; today he never does it to someone at his skirt. |
| `maelstrom_burst` · link | 10/6/50 · — | burst all round, 24.24 | **Keep.** And they close. |
| `crescendo` · 0/0/0/2 | 40/1/4 · 0–473.68 | 8 marks to 27.02 off his rim, radius 3.18, then `dirge` | **Re-stage.** Flutes, drums and dancers together, for the first time in time. |

**As built** (2026-12-24, Phase 20d): the table as accepted, to the frame. His health, poise and damage are not changed. The thirteen, the four beyond the
wall, the great flutes and the drums move with the blows that are theirs, where his model is drawn; elsewhere they stand as they did.

## 82. Nyarlathotep

[Body and shots](creature_models/nyarlathotep.md) · phases at 60% and 30% HP, the last in a second body

Until 30% he does not touch anyone. He shows things: instruments, sparks, a screen, dreams. Then the hands come.

| Blow · weight | W/A/R · pick | Live shape | Performer, source and verdict |
|---|---|---|---|
| `nyar_instruments` · 2/0/0 | 38/1/38 · 4.93–22.17 | 2 bolts, 10° apart, radius 0.40, 12 m/s | **Keep.** The `instrument` is held up and turned: “strange instruments of glass and metal”. |
| `nyar_vanish` · 1/1/0 | 26/1/20 · 7.39–36.95 | gone, then near you, then `nyar_glare` | **Keep.** He steps behind one of his own images and out from behind another. |
| `nyar_glare` · 1/2/0 | 40/1/40 · 6.16–27.09 | light 19.98 long | **Reshape.** From the `eyes`, and only a glance. Pick 2.46–19.95, as far as it goes. |
| `summon` · 1/0/0 | 40/1/33 · 4.93–36.95 | a `night_gaunt` | **Replace** the servant, not the blow: a `moon_beast`. He is the one “that the fungous moon-beasts serve”; the gaunts own “hoary Nodens as their lord”. |
| `nyar_sparks` · 1/0/0 | 40/1/46 · 0–19.71 | 6 marks to 7.77, radius 1.11, one every 5 frames | **Keep.** Off the rods, at a turn of the `instrument`: “the sparks played amazingly around the heads of the spectators”. |
| `nyar_pharaoh` · 1/1/0 | 34/1/44 · 0–27.09 | one mark under you, radius 1.89 | **Keep.** The `crown` brightens, and a royal seal is under your feet. |
| `nyar_fan` · 0/2/0 | 44/1/10 · 3.69–17.24 | 5 bolts across 48° | **Re-stage.** The `instrument` is a different one now, and opens. |
| `nyar_fan_2` · link | 18/1/40 · — | 6 bolts across 48° | **Re-stage.** `hand_l`, with another. |
| `nyar_eye` · 0/1/0 | 26/34/33 · 0–24.63 | gaze, mind 10, needs sight | **Keep.** The `eyes`, with their “languid sparkle of capricious humour”. He likes you. |
| `nyar_screen` · 0/1/0 | 48/44/35 · 3.69–18.47 | two lights back to back, −60° to 60°, 17.76 long, 0.78 wide | **Reshape.** His robe is the screen and the light comes through it: things “shadowed on a screen”. Pick 0–17.73. |
| `nyar_dream` · 0/1/0 | 46/1/48 · 0–19.71 | 4 clouds, radius 2.22, mind | **Re-stage.** Pictures step down off the screen and walk about. |
| `nyar_chaos` · 0/0/2 | 30/12/35 · 0–4.31 | hit 3.45/0.86 all round | **Reshape.** The `hands`, one after another round him: “hands that are not hands”. 36/22/35, 100° to −100° (33 m/s). New lesson. |
| `nyar_grip` · 0/0/1 | 32/6/40 · 0–2.22 | hit 2.09/0.62, cannot be guarded | **Reshape.** Two of the `hands` close, gently. Wind-up 36. |
| `nyar_howl` · 0/0/1 | 24/36/33 · 0–14.78 | mind 20 | **Keep.** Out of the `hollow`: “the mad faceless god, howls blindly”. |
| `nyar_maw` · 0/0/1 | 22/58/1 · 3.69–13.55 | pull 3.8 m/s to 14.78 | **Re-stage.** The `hollow` turns: “the sightless vortex of the unimaginable”. |
| `nyar_maw_burst` · link | 26/6/44 · — | burst all round, 4.44 | **Keep.** The `hands` clap to on it. |
| `nyar_stars` · 0/0/1 | 44/1/50 · 0–22.17 | 10 marks to 12.21, radius 1.33 | **Re-stage.** What falls is “corpses of dead worlds with sores that were cities”. |
| `nyar_fist` · 0/0/1 | 48/6/44 · 0–3.45 | hit 2.46/1.35 | **Keep.** All the `hands` make one `fist`: he crushes “what he chanced to mould in play”. |
| Borrowed · 1 each in the last phase | their own | six blows of the horrors slain last | **Re-stage**, all of them, in the way below. |

**The borrowed blows.** He takes the most struck blow of each of the six horrors slain last. At the end of the whole
journey these are Azathoth’s `dance`, `yog_ray`, `pipers_drone`, `ancients_regard`, `shub_ropes` and `othergods_smite`;
if Azathoth still stands, `umr_veil` comes in for his. In the test arena they are the Black Man’s and the Haunter’s.
They need no clips of their own if each is told by what it is made of: a blow with a hitbox goes to the `hands`, a light
or bolts to the `hollow`, a gaze or a cry to the `hollow` too, marks to the `hem` along the floor. **One thing to mend
with them:** a borrowed pick is the owner’s, scaled to his size, and what suits a body of 20 m does not suit his. With
the picks above he would use Yog-Sothoth’s ray only between 1.4 and 4.0 m. Reckon it from what the blow can touch on
him.

**As built** (2026-12-24, Phase 20e): the table as accepted, on a last body of 4.2 m by 1.2. At that size `nyar_chaos` reaches 2.1 and no longer 2.8, as far as its hands are
drawn. His health, poise and damage are not changed. Borrowed blows are struck with the last body's own clips (`src/data/borrowedBlows.ts`).

## What to check when built

| Boss | Current solo seconds | Current solo lives | Floor on joining `RECALIBRATED` |
|---|---:|---:|---:|
| The Other Gods | 57 | 0.31 | 0.524 |
| Shub-Niggurath | 188 | 0.52 | 0.546 |
| The Ancient Ones | 83 | 0.27 | 0.533 |
| The Daemon Pipers | 60 | 0.36 | 0.520 |
| Yog-Sothoth | 211 | 0.61 | 0.537 |
| Azathoth | 425 | 1.40 | 0.550 |
| Nyarlathotep | 232 | 0.59 | 0.528 |

The first two columns are the rounded rows of `BALANCE.md` at the standing (rows 40–44, 46 and 47); the last applies
`tests/balance.test.ts`’s rank formula to its 47 entries, with the healths proposed here. None is yet in `RECALIBRATED`.
Four of the seven stand under the floors they would have there, three of them far under: for the end of the journey they
are cheap. **The proposal was fought in a scratch copy**, with all seven in `RECALIBRATED`:

| Boss | The table’s three fights | Twelve fights | The same twelve today |
|---|---:|---:|---:|
| The Other Gods, 4,600 HP (3,700 today) | 87 s, 0.56 lives | 84 s, 0.53 | 59 s, 0.29 |
| Shub-Niggurath | 203 s, 0.68 | 192 s, 0.73 | 191 s, 0.61 |
| The Ancient Ones, damage 87 (86) | 94 s, 0.54 | 96 s, 0.60 | 89 s, 0.23 |
| The Daemon Pipers | 65 s, 0.60 | 71 s, 0.73 | 61 s, 0.34 |
| Yog-Sothoth, damage 30 (25) | 186 s, 0.55 | 189 s, 0.65 | 199 s, 0.64 |
| Azathoth | 413 s, 1.47 | 421 s, 1.67 | 419 s, 1.54 |
| Nyarlathotep | 267 s, 0.93 | 231 s, 0.78 | 200 s, 0.54 |

All 84 were won and nobody died. In both columns all seven clear their floors, stay in their bands of time and cost, and
Azathoth is still the hardest. **Three clear them by little**: the Ancient Ones, Yog-Sothoth and the Other Gods. The
scratch copy fought at the expected standing only; the table at the cap must be run too, for Yog-Sothoth above all,
whose damage rises by a fifth. Run `BALANCE_WRITE=1 npm run audit` after the bosses, with `npm run check`, `npm run
check:demo`, the model checks and the §13 proof.

- **The Other Gods’ stamina test** (`tests/bossStamina.test.ts`) holds the tremor to one ring and one price. With two
  rings it must look at the first. Its other prices hold as they are. Ask in play whether guarding both rings is dear or
  only tiring.
- **Shapes in the dark.** The others of the dance, the eight behind the Ancient Ones and Azathoth’s dancers all have to
  move, and they belong to places, not to bodies. Do it once, for all three, in the places’ own shader.
- **Shub-Niggurath in her wood.** Walk round her. Try to stand beneath her. The cloud must hide the canopy without
  hiding a mark on the ground, and a root must be told from a rope.
- **One pedestal, two uses.** Look at `ancient_ones` alone in the Lattice, and called up twice over the void by ’Umr
  at-Tawil. His sprite of them goes when this file comes.
- **The Pipers in a body 1.2 m wide.** Strike the one behind through the one before. Two notes must never seem to come
  from nowhere.
- **The film of the globes** must hold at 540 lines, in the violet of his own arena, and in the seven walls that mirror
  him. Count what it costs: some sixty globes, drawn twice where they overlap.
- **Azathoth’s rim.** What is laid from it must be seen to leave him. Fight him from 15 to 20 m, where today he never
  draws in.
- **Nyarlathotep’s two changes.** The variant is changed for good at 30% (`signatures/nyarlathotep.ts`), whatever the
  mind; the face must be coming off when the sprite changes. Look at each of the six borrowed blows on him, in the open
  world and in the arena. `tests/hurtShapes.test.ts` names the seven as creatures without a model.
- **Every blow.** Give each of the rows its `by` part and `from` anchor (none has one today). None is done until its
  body is heard (`docs/BOSS_WEIGHT.md`); each sheet lists what it needs. The corrected lessons, notes and captions need
  their words under UNMADE, and in every language.

**Paper checks.** Matched the seven forms to the reviewed atlas and the game export. Checked the rows against the
compiled windows, hit spheres, marks, picks and phase weights, and the arenas’ rings. Wrote the proposed blows into a
scratch copy of the game and ran its whole everyday set there: 6,296 of 6,300 tests passed. One of the four failures was
a fault in the proposal: the new sceptre weighed 30.2% of a person’s health where 30% is the most a tall standing
allows. A point less damage mended it, and that test, the test of the bosses’ blows and the fights were run again and
pass. The other three are right to fail: two hold the tremor to one ring, and one finds a new lesson that is not yet in
the other languages. Quotations were checked against the texts, and the pictures in the sheets’ tables were looked at
again beside what is said of them; several descriptions were wrong and were written anew. These are design checks: no
mesh, strike, motion, light, performance, sound or feel in play has been accepted.

## Phase 20 decisions

**Accepted as written, all fifteen, by the author on 2026-12-23.**

I recommend the following for the build. The seven sheets and the 80 rows above are proposals. **Thirty-two keeps,
seventeen re-stagings, twenty-seven reshapes, three new blows, one replacement (a servant), no cuts.** Keep the recorded
lines, the deaths, the arrivals’ shots and beats, and the phase thresholds.

1. **Take the six realms of the Outer Dark together.** They are what is left of the journey, one or two horrors each.
   Only documents change here. Phase 19’s review is still open on a branch of its own; whichever is built second merges
   the trunk first. The alternative takes a realm at a time, as six phases.
2. **Make the Other Gods black, blind and voiceless,** on two short legs, with four paws and a crown of feelers. The
   alternative keeps the sprite: pink-grey, four hooked tentacles, a red opening.
3. **Fight one of them, and let the others be seen.** From 50% the rest of the dance stands in the dark round the
   summit, out of reach. The alternatives are one alone to the end, or three smaller bodies that share one health.
4. **Make Shub-Niggurath a cloud with a goat in it,** as the letter has her and as her name does: storm above, cloven
   legs, ropes and mouths below, her young in her, and no front. The alternative is the sprite’s mound with root-legs
   and three toothed mouths.
5. **Make the Pipers two,** standing up out of one shapeless mass, with a cracked flute each, under one name and one
   health. The alternatives are the sprite’s single bony piper, or two bodies and a shared bar, which would make another
   fight.
6. **Seat the Ancient Ones on their pedestals,** mitred, each with a sceptre, and never angry. One file serves here and
   for ’Umr at-Tawil. The alternative is the sprite’s standing robe with empty hands.
7. **Make Yog-Sothoth in code, of iridescent globes and nothing else,** and let each globe show the place itself, a
   moment off. The alternative leaves the insides dark, which costs less, and is still the tale’s.
8. **Make Azathoth black, sprawled and gnawing,** with mouths and no eyes, and let his court play: the flutes, the drums
   and the thirteen dancers move on the blows that are theirs. The alternative keeps the court still and gives him all
   of them.
9. **Give Nyarlathotep two bodies:** the tale’s young Pharaoh, and from 30% a robe full of hands with a hollow for a
   face. The alternative for the second is the tentacle-headed form of the tabletop game, as the sprite has it.
10. **Let him call moon-beasts, not night-gaunts.** The tale says three times whom the gaunts serve, and it is Nodens,
    who may be called to this very fight. The alternative keeps the gaunts, as a mockery.
11. **Take off the good coat and the watch chain.** Neither is in a tale. Two captions, his card and his note change; no
    recorded line speaks of them. The captions: “A tall man, with the young face of a Pharaoh.” and “He has been buying
    instruments again.” The card: “The Crawling Chaos, with a Pharaoh’s face”. The alternative keeps the coat and builds
    it: a third body, a showman, for the first phase.
12. **Adopt the reshapes and the three new blows:** `ancients_sceptre`, and the second foot and the second flute as
    links (`othergods_tremor_2`, `pipers_chord_2`). The alternative leaves the sceptre idle and the links out, and takes
    the difference in damage.
13. **All seven join `RECALIBRATED` as they are built** and are kept above their floors: the Other Gods at 4,600 health,
    their first paw at full power; the Ancient Ones at damage 87; Yog-Sothoth at 30. The other four keep their numbers.
14. **Write five field notes anew and correct six lessons,** and add a sentence to Yog-Sothoth’s note and to Azathoth’s.
    The notes are worded on the sheets. The lessons:
    - `othergods_scream`: “A man’s scream goes up past you, and the sky draws you after it. Walk against it, and steady
      yourself.”
    - `othergods_tremor`: “One foot comes down, and then the other, and a ring runs out from each. Roll them both.”
    - `ancients_arc`: “A ray goes out from the sceptre and sweeps far round to one side. Roll through it.”
    - `ancients_pillar`: “It sleeps, and the sceptre dips toward you. Its light comes straight. Leave the line.”
    - `ancients_pedestals`: “Six-sided stones rise through the floor where you stand. Step into the open.”
    - `nyar_chaos`: “Its hands go round before it, one after another. Get behind it, or roll.”

    And the new one, `ancients_sceptre`: “The sceptre is lowered on whoever stands at the foot of the pedestal. Roll
    aside as it falls.”
15. **Work in five groups.** 20a — the Other Gods, with the shapes in the dark that three places share. 20b —
    Shub-Niggurath. 20c — the Ancient Ones and the Pipers. 20d — Yog-Sothoth and Azathoth. 20e — Nyarlathotep, last,
    since he borrows from all of them.

## Phase 20 sources

Read in the H. P. Lovecraft Archive on 2026-12-23. The short quotations on the sheets and above come from these texts.
The game’s look, powers and deaths are identified separately. The visible designs inferred where the text is silent are
listed under “Invented, fitting” on each sheet.

- H. P. Lovecraft, [The Dream-Quest of Unknown Kadath](https://www.hplovecraft.com/writings/texts/fiction/dq.aspx):
  Azathoth and his court, the Other Gods and their larvae, Nyarlathotep in Kadath, the moon-beasts and the night-gaunts
  (§§76, 79, 81, 82).
- [The Other Gods](https://www.hplovecraft.com/writings/texts/fiction/og.aspx): Hatheg-Kla, the eclipse, the pull and
  the symbol (§76).
- [Nyarlathotep](https://www.hplovecraft.com/writings/texts/fiction/n.aspx): the instruments, the screen, the sparks,
  the end (§§76, 82).
- [The Rats in the Walls](https://www.hplovecraft.com/writings/texts/fiction/rw.aspx): the faceless god and the two
  flute-players (§§79, 82).
- [The Haunter of the Dark](https://www.hplovecraft.com/writings/texts/fiction/hd.aspx) and [The Dreams in the Witch
  House](https://www.hplovecraft.com/writings/texts/fiction/dwh.aspx): Azathoth’s dancers, his flute, his throne and his
  vortices (§§79, 81).
- [Fungi from Yuggoth](https://www.hplovecraft.com/writings/texts/poetry/p289.aspx), XXI and XXII: Nyarlathotep and
  Azathoth (§§79, 81, 82).
- [The Dunwich Horror](https://www.hplovecraft.com/writings/texts/fiction/dh.aspx): the gate, the key and the hill
  (§80).
- [The Whisperer in Darkness](https://www.hplovecraft.com/writings/texts/fiction/wid.aspx): the cry to Shub-Niggurath,
  the nuclear chaos, the waxen mask (§§77, 81, 82).
- H. P. Lovecraft and E. Hoffmann Price, [Through the Gates of the Silver
  Key](https://www.hplovecraft.com/writings/texts/fiction/tgsk.aspx): the Ancient Ones, and Yog-Sothoth beyond the last
  gate (§§78, 80).
- H. P. Lovecraft and Hazel Heald, [The Horror in the
  Museum](https://www.hplovecraft.com/writings/texts/fiction/hm.aspx): the globes (§80); [Out of the
  Aeons](https://www.hplovecraft.com/writings/texts/fiction/oa.aspx): the temple of the Goat (§77).
- Zealia Bishop and H. P. Lovecraft, [The Mound](https://www.hplovecraft.com/writings/texts/fiction/mo.aspx): the
  All-Mother (§77).
- [The Thing on the Doorstep](https://www.hplovecraft.com/writings/texts/fiction/td.aspx): the pit of the shoggoths and
  the rite (§77).
- Two letters, not read whole: to Willis Conover, on Shub-Niggurath, and to Reinhardt Kleiner in 1921, on the dream of
  Nyarlathotep, as Wikipedia quotes them with their sources
  ([Shub-Niggurath](https://en.wikipedia.org/wiki/Shub-Niggurath),
  [Nyarlathotep](https://en.wikipedia.org/wiki/Nyarlathotep)).
