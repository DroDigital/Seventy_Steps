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

Contents: [the reanimated corpse](#the-reanimated-corpse)

## The reanimated corpse

**Its tale.** "Herbert West—Reanimator" (Home Brew, February to July 1922), read on Wikisource ("Herbert West: Reanimator", its six
parts) on 2026-12-02. Wikisource's page heading spells Part II "The Plague-Demon"; its text reads "The Plague-Daemon".

- Part II: "A few persons had half seen it in the dark, and said it was white and like a malformed ape or anthropomorphic fiend."
  "a watchman having been clawed to death in a manner not only too hideous for description" ... "the voiceless simianism, and the
  daemoniac savagery" ... "where it beat its head against the walls of a padded cell for sixteen years".
- Part III: "a glassy-eyed, ink-black apparition nearly on all fours" ... "Then came the steady rattling at the back door."
- Part I: "the most appalling and daemoniac succession of cries that either of us had ever heard"; Part IV is "The Scream of the
  Dead", and its dead man "threw out its frantic hands in a life and death struggle with the air".
- Part VI: "They were removing the stones quietly, one by one, from the centuried wall." ... "A sort of mad-eyed monstrosity behind
  the leader seized on Herbert West." ... "Then they all sprang at him and tore him to pieces before my eyes".
- Its field note (unchanged): "West's work: a body made to walk by a serum that preferred fresher stock. It strikes without feeling
  and rots without minding. Fire ends it." Its painted frames: "a pale grey-skinned man in a plain grey shirt and dark trousers,
  barefoot, the arms hanging", "a stiff, slightly dragging shamble".

Part II's thing is "voiceless"; Parts I and IV give the dead a scream as they wake, and the game already gives the corpse a voice (its
call and cry), so it screams.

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
