# Phase 3: the six standard enemies' own blows

The brief is docs/CREATURE_MODELS.md §10 (and §9's four questions for every blow); the machinery and the worked example, the ghoul,
are "Phase 2: the ghoul's fight" there. This file is the moveset sheet of each of the demo's six other standard enemies, written as
each was finished: the tale's words, each attack (its job, what performs it, its frames and volume, what it costs, how it is heard and
drawn), how it chooses, its exception where its tale forbids the full set, its budget measured, and the parts and anchors its model must
have. The data is `src/data/foeMovesLesser.ts` (and `foeMovesGreater.ts` for the Being from Beyond); the marks `OWN_BLOWS` in
`src/data/foeBlows.ts`; the sounds and tells `src/data/creatureSounds.ts`; the lines under UNMADE in the data, translated in
`src/data/lang/story/*/blowsFoes.ts`. Judgment calls are in docs/DECISIONS.md, "2026-12-02: Phase 3, the six standard enemies' own blows".

Numbers are as the game compiles them (`toCombatant`): frames at 60 Hz; a volume's arc in degrees, + to the creature's right, `ahead`
when it does not sweep; its reach and radius in metres and the height of its centre; "carried" the metres the body travels through the
blow; damage and poise at the creature's own `damage` (the mildest land it lives in; a harder land presses it, data/regionPress.ts).

Contents: [the reanimated corpse](#the-reanimated-corpse) · [the cultist](#the-cultist) · [the Exham troglodyte](#the-exham-troglodyte) ·
[the rat swarm](#the-rat-swarm) · [the moon-bog wraith](#the-moon-bog-wraith) · [the Being from Beyond](#the-being-from-beyond)

## The reanimated corpse

**Its tale.** "Herbert West—Reanimator" (Home Brew, February to July 1922), read on Wikisource ("Herbert West: Reanimator", its six
parts) on 2026-12-02. Wikisource's page heading spells Part II "The Plague-Demon"; its text reads "The Plague-Daemon".

- Part II: "A few persons had half seen it in the dark, and said it was white and like a malformed ape or anthropomorphic fiend."
  "a watchman having been clawed to death in a manner not only too hideous for description" ... "the voiceless simianism, and the
  daemoniac savagery" ... "where it beat its head against the walls of a padded cell for sixteen years".
- Part III: "Then came the steady rattling at the back door."
- Part I: "the most appalling and daemoniac succession of cries that either of us had ever heard"; Part IV is "The Scream of the
  Dead", and its dead man "threw out its frantic hands in a life and death struggle with the air".
- Part VI: "They were removing the stones quietly, one by one, from the centuried wall." ... "A sort of mad-eyed monstrosity behind
  the leader seized on Herbert West." ... "Then they all sprang at him and tore him to pieces before my eyes".
- Its field note (unchanged): "West's work: a body made to walk by a serum that preferred fresher stock. It strikes without feeling
  and rots without minding. Fire ends it." Its painted frames: "a pale grey-skinned man in a plain grey shirt and dark trousers,
  barefoot, the arms hanging", "a stiff, slightly dragging shamble".

Part II's thing is "voiceless"; Parts I and IV give the dead a scream as they wake, and the game already gives the corpse a voice (its
call and cry), so it screams.

**Where the tale chose** (the author's rule of 2026-12-03: the tale's words choose the body and stage its blows, not the painted frames
nor the game's own words, and nothing of a tale's racial caricature is modelled): of Part III only the knocking is taken, for the tale
draws that part's thing as a racial caricature, and nothing of it is modelled. The body is West's dead as Part II shows them, "white and
like a malformed ape or anthropomorphic fiend"; the frames' shirt, trousers and bare feet stand where the tale says nothing, and its field
note decides nothing of it.

**Its moveset.** It struck the library's grab and sweep (2.4 of power between them); now six blows of its own, five it may open with.

| attack | its job | what does it | frames, active | volume | carried | damage, poise | heard | its mark |
|---|---|---|---|---|---|---|---|---|
| `corpse_claw` | quick blow (the old sweep's job) | the right hand's nails drawn down and across (Part II, the watchman) | 47, 20–25 | 55° to -25°, 1.1 m, r 0.40, 1.23 m up | 0.3 m | 10, 6 | rip | rake, nothing shed |
| `corpse_seize` | heavy blow (the old grab: no guard holds it) | both hands seize and tear (Part VI) | 84, 34–40 | 40° to -40°, 1.05 m, r 0.55, 1.13 m up | 0.5 m | 20, 8 | flesh | the creature's ichor splat, the nails at the wound |
| `corpse_batter` then `_2` | chain of two | both fists hammered down as on a door (Part III); then the head beaten in (Part II) | 39, 26–31; 61, 16–21 | ahead, 1.0 m, r 0.45, 1.04 m up; ahead, 0.95 m, r 0.42, 1.3 m up | 0.4, 0.5 m | 8, 7; 9, 6 | thud; smack | the forearms' arc; a wet blot and grave dust |
| `corpse_stone` | from afar | a stone wrenched from a wall and heaved two-handed, lobbed (Part VI) | 95, loosed on 54 | a lobbed bolt, 8.5 m/s, r 0.34, to 15 m | none | 6, 4 | the stone grinding loose, then a grunt | grit stitched where it lands, mortar settling; shot form `masonry` |
| `corpse_scream` | on the mind, from afar | the head thrown back, the scream of the dead (Parts I, IV) | 104, the mind taken over 44–74 | about it, 10 m (muffled through walls) | none | 1.2 of sanity | a groan of the dead lungs, then the shriek | a breath of rot, a ring at the ear |

- **How it chooses**: claw, seize and batter in reach (all three within 1.8 m, the claw and the batter to 2.2); the scream from 2 m and
  the stone from 2.2 m, each from afar only in its turn (systems/foeChoice.ts); never the same blow twice running; two to choose between
  at every distance to 10 m. A vision of it (a failing mind's) walks up and claws or seizes: no chain, nothing from afar.
- **Its tells**: the claw winds up for 20 frames, small (a radius of 0.40); the seize for 34, wide (0.55); the stone 54 and the scream 44,
  each heard as it begins (`tells`, within 34 m).
- **Its budget**: no blow heavier than the blow it is built on; the set's power 3.75 where its grab and sweep had 2.4, each blow lifted
  near the one it replaced (the claw 0.7, the seize 1.4, the chain 0.55 and 0.65, the stone 0.45, the scream none). Measured against a
  standing investigator over a minute (`tests/foeAfar.test.ts`), it takes a fifth less of the body than they did: the table at the end.

**Its model must have** (every `by` and `from` above, where on the body, and what `check.py` would hold):

| name | kind | where | used by |
|---|---|---|---|
| `handR` | part | the right hand (as the ghoul's: its bones from the wrist) | `corpse_claw` (strikes with `palmR`) |
| `hands` | parts `handL`, `handR` | both hands | `corpse_seize`, `corpse_batter` (strike with `palmL`/`palmR`), `corpse_stone` |
| `head` | part | neck and head | `corpse_batter_2` (strikes with `brow`), `corpse_scream` |
| `palmR` | anchor | the right palm | where the stone leaves, on frame 54 (`LOOSES`) |
| `palmL` | anchor | the left palm | the seize's and the fists' strike |
| `brow` | anchor | the forehead | the head beaten in |
| `mouth` | anchor | inside the jaw | where the scream leaves |

## The cultist

**Its tale.** "The Call of Cthulhu" (Weird Tales, February 1928), read on Wikisource ("Weird Tales/Volume 11/Issue 2/The Call of
Cthulhu") on 2026-12-02 and 2026-12-03; that transcription spells it "license" and "singsong". In the demo it is "Cultist", of "A Tale of
the Deep": no line of its blows names Cthulhu, so the demo holds nothing of the tale it leaves out.

- The bayou's worshippers, "Void of clothing", "braying, bellowing and writhing about a monstrous ring-shaped bonfire"; they "leaped and
  twisted"; "the ring of worshipers jumped and roared", "the general direction of the mass motion being from left to right in endless
  bacchanals"; "Animal fury and orgiastic license here whipped themselves to demoniac heights by howls and squawking ecstasies"; and "a
  well-drilled chorus of hoarse voices would rise in singsong chant" the phrase "Ph'nglui mglw'nafh Cthulhu R'lyeh wgah'nagl fhtagn."
- The raid: "Wild blows were struck, shots were fired, and escapes were made". The cult's work: "Besides nameless rites and human
  sacrifices", and the squatters "hung, head downward, the oddly marred bodies".
- Its field note, rewritten on 2026-12-03 to its model (in the four languages): "A worshipper from the ring that leaps about the
  swamp-fire: unclothed, a knife in his hand and a chant he cannot pronounce. Brave in a crowd; the crowd is not usually far." It was "A
  hooded man with a stone in his pocket and a chant he cannot pronounce." Its painted frames: "a plain black hooded robe that falls to the
  ground, the face in shadow, the hands hidden in the sleeves".

**Where the tale chose** (the author's rule of 2026-12-03, as the corpse's): he is the bayou's worshipper, "void of clothing": no hood, no
robe, no sleeve to draw a knife from, no pocket for a stone. The stone he threw from afar was his old field note's, and goes (its shot
form, `soapstone`, with it); the frenzy's howling takes its place. His run is the raid's "Wild blows were struck", where it was Professor
Angell "jostled", a street in Providence and not the bayou's fire. The tale names no knife; its sacrifices and marred bodies give one, held
in the hand. Nothing explicit is modelled on the bare body, and nothing of the tale's racial caricature of the worshippers.

**Its moveset.** It struck the library's sweep, lunge and chain of three (5.4 of power); now eight blows of its own, six it may open with.

| attack | its job | what does it | frames, active | volume | carried | damage, poise | heard | its mark |
|---|---|---|---|---|---|---|---|---|
| `cultist_cut` | quick blow (the old sweep's job) | the knife held in the right hand, slashed across (the marred bodies) | 43, 18–23 | 65° to -35°, 1.15 m, r 0.38, 1.17 m up | 0.4 m | 18, 10 | slash | the blade's arc alone |
| `cultist_offering` | heavy blow | the knife raised in both hands and driven down, as for a sacrifice | 77, 36–41 | ahead, 1.0 m, r 0.50, 1.3 m up | none | 30, 20 | stab | the cult's sign burning where it falls, the blade's arc |
| `cultist_rite` then `_2`, `_3` | chain of three (the old chain's job) | the rite turning "from left to right": a cut, a cut back, then a leap ("leaped and twisted") and a stab | 34, 22–28; 30, 16–22; 73, 30–35 | -70° to 50°; 60° to -70°; ahead, 1.3 m, r 0.60 | 0.7, 0.5, 1.6 m | 16, 12; 16, 12; 30, 26 | swipe, whip, chop | the cut laid along; the blade's glint; the creature's own sign at the stab |
| `cultist_jostle` | gap-closer (melee; the old lunge's job) | a wild rush, shoulder first, that bowls the investigator off their feet ("Wild blows were struck") | 74, 30–40 | ahead, 1.0 m, r 0.50, a shove of 1.6 m | 3.4 m | 20, 20 | thud | the run's dust stitched along |
| `cultist_chant` | on the mind, from afar | the chant ("a well-drilled chorus of hoarse voices"), which it cannot pronounce | 112, the mind taken over 46–82 | about it, 12 m (muffled through walls) | none | 0.75 of sanity | a whisper, then the chant | the sign kindling in two beats, motes |
| `cultist_howl` | on the mind, from afar | the frenzy's howling ("howls and squawking ecstasies") | 92, the mind taken over 42–62 | about it, 12 m (muffled through walls) | none | 0.4 of sanity | a bellow, then the shriek | a breath swelling from the mouth, sparks of the fire, a ring at the ear |

- **How it chooses**: the cut, the offering and the rite within 1.9 m, the cut and the rite to 2.3 and 2.4; the run from 2.3 to 5.5 m;
  the chant from 2.3 m and the howl from 4 m, each from afar only in its turn; never twice running; two to choose between at every
  distance to 12 m. A vision of it (a failing mind's) cuts, offers or runs at you: no rite, nothing from afar.
- **Its tells**: the cut 18 frames and narrow (0.38); the offering 36 and wider (0.50), raised over the head; the rite's links 22, 16, then
  30 for the leap; the chant 46 and the howl 42, each heard as it begins.
- **Its budget**: the set's power 6.5 where its sweep, lunge and chain had 5.4, each blow lifted near the one it replaced (the cut 0.9,
  the offering 1.5, the rite 0.8, 0.8 and 1.5, the run 1; the chant and the howl none); each cry takes no more of the mind than one of its
  landed blows (1).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `knife` | part | a knife held in the right hand | `cultist_cut`, `cultist_offering`, the rite (strikes with `knifeTip`) |
| `chest` | part | the chest and the clavicles | `cultist_jostle` (strikes with `shoulderR`) |
| `head` | part | neck and head | `cultist_chant`, `cultist_howl` |
| `knifeTip` | anchor | the blade's point | the knife's strikes |
| `shoulderR` | anchor | the right shoulder | the run's strike |
| `mouth` | anchor | inside the jaw | where the chant and the howl leave |

## The Exham troglodyte

**Its tale.** "The Rats in the Walls" (Weird Tales, March 1924), read on Wikisource ("Weird Tales/Volume 3/Issue 3/The Rats in the
Walls") on 2026-12-02. The tale's drove is found as bones; the game's troglodytes are what lives on of it.

- "They were mostly lower than the Piltdown man in the scale of evolution, but in every case definitely human." "The skulls denoted
  nothing short of utter idiocy, cretinism, or primitive semi-apedom." "The quadruped things—with their occasional recruits from the
  biped class—had been kept in stone pens". "All the bones were gnawed, mostly by rats, but somewhat by others of the half-human drove."
  The skeletons lie "invariably in postures of daemoniac frenzy".
- Alive, in Delapore's dream: "a white-bearded daemon swineherd drove about with his staff a flock of fungous, flabby beasts whose
  appearance filled me with unutterable loathing"; dreamed again, "the swineherd with his unmentionable fungous beasts wallowing in
  filth", and nearer, "Then I did observe the flabby features of one of them". Of what lay below: "There had been great herds of
  them, evidently fattened on the coarse vegetables"; "some of the skeleton things must have descended as quadrupeds through the
  last twenty or more generations".
- Delapore, gone down to what his line was, is found "crouching in the blackness over the plump, half-eaten body of Captain Norrys",
  babbling down the ages to "Ungl . . . nngl . . . rrrlh . . . chchch".
- Its field note (unchanged): "pale, grey-eyed, and long since unable to say what they descend from."

**Where the tale chose** (the author's rule of 2026-12-03, as the corpse's): the drove are "The quadruped things—with their occasional
recruits from the biped class", yet "in every case definitely human": so it goes on all fours, a man's body carried as a beast's, its
hands for forefeet, and rears onto its legs only to flail. And it is the herd's beast, "evidently fattened", "fungous, flabby": heavy
and soft, its flesh fungous and its features slack, filthy from the pens. Its frames draw it standing and gaunt, bone-pale and bald in a
ragged loincloth: the tale sets aside the standing and the gauntness; the pallor fits "fungous", and the bald head and the loincloth, of
which it says nothing, are kept (nothing explicit on a bare body). Its field note decided nothing; no number of its blows changed.

**Its moveset.** It struck the library's bite and grab (2.3 of power); now six blows of its own, five it may open with. Its chain is
built on the sweep and the bite, not the library's chain (tests/standardFoes keeps the troglodyte off it).

| attack | its job | what does it | frames, active | volume | carried | damage, poise | heard | its mark |
|---|---|---|---|---|---|---|---|---|
| `trog_gnaw` | quick blow (the old bite's job) | the teeth, low from all fours, the head turned to gnaw | 47, 18–23 | 25° to -25°, 1.0 m, r 0.38, 0.54 m up | 0.5 m | 12, 6 | snap | jaws, ash |
| `trog_drag` | heavy blow (the old grab: no guard holds it) | from all fours it lunges, and both hands seize and drag the prey down to feed (Norrys) | 82, 32–38 | 60° to -20°, 1.0 m, r 0.50, 0.69 m up | 0.6 m | 20, 8 | rip | the creature's own jaws in two beats, the nails at the wound |
| `trog_frenzy` then `_2` | chain of two | it rears up off its hands and flails both arms down in a frenzy ("postures of daemoniac frenzy"), then drops onto its prey with its teeth | 36, 22–28; 59, 18–23 | 45° to -70°, 1.1 m, r 0.45, 0.84 m up; ahead, 1.0 m, r 0.42, 0.61 m up | none, 0.9 m | 8, 6; 8, 6 | swipe, crunch | the nails laid along; jaws, the pens' dirt |
| `trog_gibber` | on the mind, from afar | the speech its kind has lost (Delapore's "Ungl ... chchch") | 98, the mind taken over 48–66 | about it, 9 m (muffled through walls) | none | 1.0 of sanity | a growl in the throat, then the gibbering | its breath of the pits in two beats |
| `trog_skull` | from afar | a gnawed skull from the bone-heaps, caught up in one hand and flung underhand from a crouch, the other hand on the ground | 87, loosed on 44 | a lobbed bolt, 8 m/s, r 0.30, to 13.5 m | none | 6, 4 | bones rattled as it pulls the skull loose, then a grunt | bone splinters, bone ash; shot form `cranium` |

- **How it chooses**: the gnaw, the drag and the frenzy within 1.8 m, the gnaw and the frenzy to 2 m; the gibber and the skull from 2 m
  to 9 m, each from afar only in its turn; never twice running; two to choose between at every distance.
- **Its tells**: the gnaw 18 frames, narrow and low (0.38); the drag 32, wider (0.50); the frenzy 22, then 18 for the fall; the gibber 48
  and the skull 44, each heard as it begins.
- **Its budget**: the set's power 3.8 where its bite and grab had 2.3, each blow lifted near the one it replaced (the gnaw 0.85, the
  drag 1.4, the frenzy 0.55 and 0.6, the skull 0.4, the gibbering none).

**Its model must have**:

| name | kind | where | used by |
|---|---|---|---|
| `jaw` | part | the lower jaw | `trog_gnaw`, `trog_frenzy_2` (strike with `muzzle`) |
| `hands` | parts `handL`, `handR` | both hands, which it goes on as forefeet | `trog_drag`, `trog_frenzy` (strike with `palmL`/`palmR`) |
| `handR` | part | the right hand | `trog_skull` |
| `head` | part | neck and head, carried low and forward | `trog_gibber` |
| `muzzle` | anchor | the front of the jaws | the gnaw and the fall |
| `palmL`, `palmR` | anchors | the palms | the drag and the frenzy; `palmR` where the skull leaves, on frame 44 (`LOOSES`) |
| `mouth` | anchor | inside the jaw | where the gibbering leaves |

## The rat swarm

**Its tale.** "The Rats in the Walls", as above: "the lean, filthy, ravenous army which had swept all before it and devoured fowl,
cats, dogs, hogs, sheep, and even two hapless human beings before its fury was spent"; "the verminous slithering of ravenous, gigantic
rats"; "The oak-paneled walls were alive with rats, scampering and milling"; "stampeding with such force". Its field note (unchanged):
"A hundred small feet running toward you in a wave and a hundred small voices saying nothing at all. Fire turns them; a lantern held low
parts them."

**Where the tale chose** (the author's rule of 2026-12-03, as the corpse's): its swarm is the tale's "lean, filthy, ravenous army" of
"gigantic rats", each large for a rat, where the field note has "small feet"; its frames' black rats with amber eyes and pink tails stand where the tale says nothing.
Nothing in the tale turns them, fire or a lantern, so its line under UNMADE no longer says fire turns it (the field note's words are its
modeller's to mend; the game's `weak: ['fire']` stands, a rule of play).

**Its exception** (tests/foeMovesets.test.ts `EXCEPT`): a swarm. Its hundred mouths are one blow, struck again and again as it floods over
its prey; it has no heavy blow, no chain, and nothing it throws or cries, and the brain lets a swarm strike its one blow twice running
(systems/foeChoice.ts), which "never the same twice running" would otherwise leave mute after its first bite.

| attack | its job | what does it | frames, active | volume | carried | damage, poise | heard | its mark |
|---|---|---|---|---|---|---|---|---|
| `rats_devour` | its one blow (the old bite's job) | the swarm runs over the feet and gnaws as it goes | 44, 18–26 | 40° to -40°, 0.8 m, r 0.60, 0.3 m up | 0.8 m | 9, 6 | a hundred teeth (crunch) | its own line: ticks fluttering, fur |

- **Its budget**: 0.85 of power against the bite's 0.9.
- **Its model must have**: `jaw`, the part each member's bite is made by (a swarm's model is one rat, lean, filthy and large for a rat,
  its members instances of it, docs/CREATURE_MODELS.md "The formats"). No anchor: it looses nothing.

## The moon-bog wraith

**Its tale.** "The Moon-Bog" (Weird Tales, June 1926), read in Standard Ebooks' edition of Lovecraft's short fiction on 2026-12-02
(Wikisource holds only the scanned issue).

- "strange airy beings in white, half-indeterminate in nature"; "Half gliding, half floating in the air, the white-clad bog-wraiths were
  slowly retreating toward the still waters"; "Their waving translucent arms, guided by the detestable piping of those unseen flutes,
  beckoned in uncanny rhythm"; and the labourers, "a throng of lurching laborers who followed doglike with blind, brainless, floundering
  steps".
- "The flutes piped horribly"; "the maddening, incessant piping whined and reverberated through the castle and over all the village";
  the narrator "Trembling with a terror oddly mixed with ecstasy".
- The drowned: one "splashed awkwardly after them and vanished amidst a tiny vortex of unwholesome bubbles"; "the fat cook, sank heavily
  out of sight in that sullen pool".
- Its field note (unchanged): "the shapes moonlight takes over a drowned village. Steel goes through them; light does not. They take the
  mind before the body."

**Where the tale chose** (the author's rule of 2026-12-03, as the corpse's): its tale and its painted frames agree in white, in a figure
that glides, in arms held out; where the frames draw it whole, a pale, long-haired wraith in a flowing white-grey gown, the tale's
"half-indeterminate" and "translucent" choose: its form is white, half-made and seen through, its arms the plainest of it, a face only
where a face would be. Its field note ("the shapes moonlight takes over a drowned village") agrees; no number of its blows changed.

**Its exception**: it works on the mind from where it is (tests/foesStrike.test.ts `MIND_ONLY`): its flutes pipe and its arms beckon the
body toward the bog, and it draws under only one who comes into its arms. No quick blow, no heavy one, no chain, nothing thrown. The
beam of moonlight in its tale is the ruin's, not the wraiths', and is left to it.

| attack | its job | what does it | frames, active | volume | carried | damage, poise | heard | its mark |
|---|---|---|---|---|---|---|---|---|
| `wraith_pipes` | on the mind, from afar (the old roar's job) | its unseen flutes pipe | 84, the mind taken over 40–54 | about it, 12.5 m (muffled through walls) | none | 5.0 of sanity | a chorus as it begins, then the piping (ghost) | its own line: a plume of bog-mist, frost |
| `wraith_beckon` | on the mind and the body, from afar | its arms beckon and the body follows them toward it: a pull of 2.4 m/s, which a walk (4.2) outwalks | 114, the mind and the pull over 44–84 | about it, 11.5 m | none | 4.5 of sanity | a whisper, then a breath drawing in (gust) | a ring drawn inward, motes |
| `wraith_drown` | close (the old grab: no guard holds it) | its arms close about one who comes in and draw them under | 92, 38–48 | 60° to -60°, 1.04 m, r 0.63, 0.89 m up | none | 19, 8 | bubbles (gurgle) | the vortex of bubbles, the bog's water falling back |

- **How it chooses**: as a mind-thief it keeps 5 to 10 m off; the pipes and the beckoning from 3 m (taking turns with every blow from afar,
  never twice running), the drowning within 2 m.
- **Its budget**: 1.35 of power against the grab's 1.4; each cry takes no more of the mind than one of its landed blows (5).

**Its form must have** (a bodiless form, docs/CREATURE_MODELS.md "The formats": layers with clips, markers and anchors):

| name | kind | where | used by |
|---|---|---|---|
| `veil` | part | the white, half-indeterminate body | `wraith_pipes` |
| `arms` | parts `armL`, `armR` | the waving translucent arms | `wraith_beckon`, `wraith_drown` |
| `face` | anchor | where a face would be | where the piping and the beckoning leave |

## The Being from Beyond

**Its tale.** "From Beyond" (The Fantasy Fan, June 1934), read on 2026-12-02 in americanliterature.com's text and in the passage a
Yog-Sothoth wiki prints, checked against each other (Project Gutenberg's transcription of the issue and hplovecraft.com would not load
that day). Both print "jellyfish" where the corrected text reads "jellyish"; the wiki prints "loath some" for "loathsome".

- "Foremost among the living objects were inky, jellyish monstrosities which flabbily quivered in harmony with the vibrations from the
  machine." "They were present in loathsome profusion, and I saw to my horror that they overlapped; that they were semi-fluid and capable
  of passing through one another and through what we knew as solids." "These things were never still, but seemed ever floating about
  with some malignant purpose." "Sometimes they appeared to devour one another, the attacker launching itself at its victim and
  instantaneously obliterating the latter from sight."
- Tillinghast: "They didn't hurt the servants - it was the seeing that made the poor devils scream so."
- Its field note (unchanged): "a jelly in the corner of the eye that is always there and always hungry. It is seen only by a mind that
  cannot rest."

**Where the tale chose** (the author's rule of 2026-12-03, as the corpse's): its body is the tale's, "inky" and "jellyish", "semi-fluid",
a thing that "flabbily quivered", not its painted frames' pale lavender jellyfish with a domed bell and trailing tentacles: so its model has
no bell and no count of limbs, an inky jelly that draws out threads as it quivers. Its field note ("a jelly in the corner of the eye")
agrees with the tale; no number of its blows changed.

**Its exception**: it works on the mind (tests/foesStrike.test.ts `MIND_ONLY`): unseen by the sane, and by its tale the seeing is the
harm, which its dread already is. To a mind sunk far enough to see it, it launches itself and devours, and its filaments quiver; it throws
nothing and cries nothing. Its tale's passing through solids is not given it: no blow of a standard enemy passes a wall (systems/walled.ts).

| attack | its job | what does it | frames, active | volume | carried | damage, poise | heard | its mark |
|---|---|---|---|---|---|---|---|---|
| `being_devour` | close, the heavy (the old grab: no guard holds it) | the mass launches itself and closes over its prey | 88, 36–44 | 25° to -25°, 1.03 m, r 0.67, 0.98 m up | 1.4 m | 31, 13 | slime | a blot swelling, an eye at the wound |
| `being_quiver` | close, all round (the old tentacles' job) | its filaments quiver out all round it at once | 90, 40–58 | all round, 1.44 m, r 0.93, 0.98 m up | none | 26, 22 | whip | its own line: a lash in two beats, an eye |

- **How it chooses**: both within 2.9 m, never twice running, so it gives them in turn; it closes in to do so.
- **Its budget**: 2.6 of power, as its grab and tentacles had.

**Its model must have** (a soft body, docs/CREATURE_MODELS.md "The formats"):

| name | kind | where | used by |
|---|---|---|---|
| `mass` | part | the inky, semi-fluid jelly that is its body | `being_devour` |
| `filaments` | part | the threads its jelly draws out as it quivers ("flabbily quivered"), as one part | `being_quiver` |
