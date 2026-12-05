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
