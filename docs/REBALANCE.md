# The rebalance: every enemy as hard as a soulslike's, and beatable

The phase after the models (docs/CREATURE_MODELS.md), the weight pass (docs/BOSS_WEIGHT.md) and the effects rework
(docs/FX_FIDELITY.md). The author's brief (2026-12-19): the game and its bosses are too easy for a practised player. Every boss is to
be as demanding as Elden Ring's and still beatable. A player who has levelled or reinforced the cane finds the fight more manageable,
but never so much that a boss falls to blows struck without dodging. On 2026-12-22: "all the enemies" get this rebalance, so the
ordinary enemies are in it too.

**Built on 2026-12-25, played, and eased the same day.** The author: "It feels like #487 made the game a little too hard now", "especially
early on", and "I feel like in some dungeons or POIs the enemy density is too high and can be frustrating". So the difficulty rises with the
journey now: gentle in the first hours, hard at the end. What it came to stands below, under "Where it came to". How many enemies may stand
together is [LEVEL_DESIGN.md](LEVEL_DESIGN.md), "How thick the enemies stand".

Written on 2026-12-19, reviewed and written again on 2026-12-25 against the code of that day. What the review changed:

- **It starts from measurements.** Three players fight every boss and every ordinary enemy (`tools/bands.mjs`); the plan of 2026-12-19
  had only guessed where the game stood.
- **A band is a share of fights won**, on real health with real Reagent and one life. Lives spent alone hid the deaths, the doses drunk
  too late and the spread from fight to fight.
- **The ordinary enemies have bands of their own.** The first plan had none.
- **Each rule is one that was tried first**, in a scratch copy, on eight bosses of every band. What did nothing there is left out.
- **Facts put right:** the heaviest blow costs 40% of a person's health at the standing, not 30%; the weight of the great bodies is done.

## What the soulslikes do (the research, 2026-12-19)

No studio document describes FromSoftware's balancing. The principles come from the director's interviews, from design analyses that
measured the games, and from the games' published systems (sources at the end).

1. **Hard, but fair, and every death understood.** The accomplishment comes from overcoming the hurdle. The open world is the release
   valve: a player who is stuck leaves, grows stronger and comes back.
2. **The anatomy of a blow.** Opening pose, signal, attack, end pose, return. The return is the window of opportunity and the longest
   part. Signal and attack last at least about 340 ms (20 frames at 60 Hz). A bait pose holds at least about 240 ms.
3. **Difficulty from timing.** Elden Ring's long or delayed windups end in fast deliveries and punish a panicked early roll.
4. **One sign, one meaning.** The huge, slow blow hits hardest.
5. **Greed is answered.** Enemies read the flask being drunk. Light blows do not stagger a boss; heavy and well-timed ones break its
   stance, which mends after about 5 to 9 s without a hit.
6. **Aggression is rewarded, but it is not free** (Bloodborne's rally).
7. **Levels help, then flatten.** Vigour's soft caps; the Scadutree Blessing, by which over-levelled characters could not crash
   through the new bosses.

## Where the game stood (measured 2026-12-25, before the rebalance)

### The three players (`tests/personas.ts`)

| Player | What it does | Stands for |
|---|---|---|
| **Masher** | strikes whenever stamina allows; never dodges or steps off a mark; drinks as soon as it is badly hurt | one who wins by trading blows |
| **Learner** | dodges 55% of the blows it is shown, some of them too early; sometimes greedy; drinks in short lulls | a first attempt, or a second |
| **Adept** | dodges 90%, keeps stamina for the roll, strikes in openings, uses heavy blows in the long ones | the practised player the author means |

They fight with the levels, the cane and the Reagent a person has where the enemy is met ("the standing"), and again with everything
bought ("the cap"). *Lives*: 1 is a person's whole health and all the Reagent they carry.

### The bosses: 47, twelve fights a figure

| | Won at the standing | Lives spent (median) | Seconds (median) | Won at the cap | Lives | Seconds |
|---|---|---|---|---|---|---|
| Masher | **93%** | 0.58 | 61 | **100%** | 0.10 | 24 |
| Learner | 96% | 0.37 | 75 | 100% | 0.08 | 32 |
| Adept | 98% | 0.23 | 74 | 100% | 0.05 | 28 |

- **The complaint is right.** One who never dodges wins almost every fight, and faster than one who does. Only Hastur, Rhan-Tegoth and
  Azathoth beat them in more than a third of the fights.
- **The players are too close together.** Dodging nine blows in ten only halves the cost. A stagger or a parry breaks a first boss for
  the masher (Dr. Muñoz six times a fight), while the last bosses' stances never break for anyone.
- **At the cap an early boss is over in 5 to 15 s.** Levels, the cane and ten doses weigh about 33 times a first boss's standing, and
  about twice a last boss's. No single curve of levels can serve both.
- **In four fights the adept fares no better than the masher:** the daemon pipers, the thing at Zann's window, 'Umr at-Tawil and
  Azathoth. Something there cannot be read or avoided, or the players do not know how. Each is looked into before its numbers move.

### The ordinary enemies: 44, where each is first met and where it is hardest

- **Alone, a lesser enemy costs the masher 0 to 7% of a health bar** and dies in 2 to 5 s, most before their first blow lands.
- **Three together cost 5 to 50% of a bar.** Only the Yithians, the Thousand Young and the Elder Things come near a whole one.
- **A greater enemy alone** (Shoggoth, Star-Spawn, Gug, dhole) costs 15 to 60%.

## The bands

Twelve fights a figure, the same twelve every time (seeded), so a figure moves only when the game does.

The bands rise with the journey (`WHOLE`, `tests/bands.ts`). As first built, one set held every boss, and the learner was to win 1 fight in 10 to 6 in
10 at the standing: a first boss was as hard for its hour as a last one.

| Bosses | At | Masher wins | Learner wins | Adept wins |
|---|---|---|---|---|
| **First**: the university, Arkham, the waking roads' first | the standing | up to 6% | 70% to 92% | 90% or more |
| | the cap | up to 25% | 85% or more | 95% or more |
| **Middle**: the waking world beyond, and the first realms | the standing | up to 6% | 47% to 72% | 90% or more |
| | the cap | up to 25% | 75% or more | 95% or more |
| **Deep**: the gods of the realms | the standing | up to 6% | 45% to 72% | 90% or more |
| | the cap | up to 20% | 75% or more | 95% or more |
| **Last**: beyond the Gate | the standing | up to 6% | 30% to 60% | 90% or more |
| | the cap | up to 20% | 70% or more | 95% or more |

| Ordinary enemies (health bars lost) | Masher | Learner | Adept |
|---|---|---|---|
| A lesser one alone | 0.05 to 0.3 | up to 0.2 | up to 0.1 |
| Three lesser ones together | 0.4 or more | up to 0.75 | up to 0.6 |
| A greater one alone | 0.3 or more | up to 0.55 | up to 0.4 |

- These are what all of a rank come to together. A dozen fights are few, and any change to the game deals them anew, so one enemy alone may
  stray further (`EACH` and `COMMON_EACH`, `tests/bands.ts`).
- **Levels do not replace the dodge.** One who never dodges is to lose, whatever they have bought: 12% of all fights at the cap are won so.
- **Three fights stand apart** (`OWN`): Cthulhu, the Dunwich Horror, and Dagon with Hydra. Their blows fall so slowly and so broadly that dodging half
  of them is worth little: one who has bought everything and never dodges wins about half of them, and one still learning no more at the standing. They
  were tried longer and lighter, shorter and heavier, with other weights to their blows and with quicker answers to greed; none of it parts the two.
- **Azathoth has bands of its own** (`OWN`): it is to be the hardest fight of all (asked, 2026-10-29). The adept needs 200 to 400 s, and a
  learner with everything bought may still lose more of the fights than they win.
- Vermin (rats, zoogs, wamps, cats from Saturn, the children of Yig) are outside the bands: they are there to be swept aside.
- A fight whose mechanic the players cannot play keeps its waiver (`tests/bandRuns.ts` `WAIVES`), and every waiver says why.

## The rules, in the order they are built

Numbers alone could lift the bosses into the bands, but the fights would only be longer. The rules come first; they pull the three
players apart, and the numbers then need to move less.

1. **Greed is answered** (`data/bossAnswers.ts`, `systems/bossAnswers.ts`). After a blow of its own a boss gives away two free
   counter-blows (three for the first horrors). The next one ends its wait: it strikes back at once, leaning to its quickest blows. Its
   recovery always plays to the end, and its answer shows its whole windup. A stance broken or a blow parried is an opening earned, and
   nothing struck in it counts. No horror pauses in its pattern to let a person heal any more; a few still did.
2. **The Reagent is read** (the same files). A dose drunk within its reach may end its wait too: decided once a dose, by a chance that
   rises from about a third for the first horrors to two thirds for the last. Never out of a recovery: the safe moment to drink is
   there to be learned.
3. **Stance that rewards the right blow** (`data/bossStance.ts`, `systems/bossStance.ts`). Every boss's stance is set by its band, to break in four to six
   well-placed heavy blows. A light blow wears it down a little and never breaks it. A blow in a recovery counts for more. It mends
   after 7 s without a hit. Broken, the boss is held open as after a parry, for one critical blow of the hand (a shot, a flask or burning oil hurts it and leaves it open). In the trial the adept broke a boss
   two to four times in a fight and the masher never. The sign is the one the effects rework made (`render/stanceFx.ts`).
4. **Held blows** for the middle, deep and last bosses. One or two blows of each are sometimes held: the first part of the windup runs
   slower, by a length drawn from the boss's band, and its last 20 frames always play at full speed, so the same sign always means the
   same moment to dodge. The body keeps moving throughout: it breathes and gathers itself deeper over the blow it holds, and at its
   slowest it still moves half as much again as it does standing idle (`tests/heldLook.test.ts`): no clip may look stiff. Whoever rolls at the start of a
   windup is caught; whoever waits for the sign is not. A boss with
   no swing slow enough to hold (40 frames of windup) holds none.
5. **What one has past a boss's standing counts less and less in its fight** (`systems/measure.ts`). Every level and every star-stone
   still adds something, the first ones past the standing nearly in full. All of them together come to about a twelfth more health, and a
   little less than that in force and in stamina. A blow is measured by what went into it: a cut by Might and the weapon's reinforcement, a
   shot by Might and the revolver's own levels, a flask, a pool that burns and the Alert's ram by Might alone, for the cane's edge is not in them.
   The revolver's levels at a boss's standing are what the star-stones a person has by then come to once the cane has taken its five: none
   before the Haunter of the Dark, all five from Wilbur Whateley on. The bars on the screen are the person's own: a blow, and an act, takes more of them. Each dose past the standing's own heals a third of the one before: the body grows
   used to the Reagent. The Elder Sign's
   screen says all of this, in the four languages. Outside a boss's fight everything counts in full, as now. This is a softer form of
   the measure of 2026-11-29, which cut the levels off and shrank the health bar on the screen.
6. **A swing can be rolled into.** A roll is safe for 22 frames, and the sweeps of Cthulhu's second claw and of Hydra's paws lay for
   up to 34 on whoever stood before them, so a dodge timed well was struck all the same. They are quicker or narrower now
   (`data/heft.ts`, `data/bossMovesDream.ts`): a roll into the swing passes under it.
7. **Then the numbers**, boss by boss. Health sets how long the adept needs; damage then sets what the fight costs. The trial needed
   1.2 to 3 times the health and 0.9 to 1.6 times the damage. The heaviest blow stays at or under 40% of a person's health at the
   standing, as before (`tests/bossBlows.test.ts`), and whatever stacks on it, no blow takes more than 48% of a whole bar (it was 60%;
   `BOSS.blowMost`), so two mistakes in a row are always survived.
8. **The ordinary enemies** after the bosses, with numbers and, where a kind is too slow to answer at all, its windups and waits. They
   have no stance and no measure: a person who has grown strong is meant to feel it on the road. One rule did come with it: a creature that
   has struck from afar rests before its next blow from afar, no longer before every blow. Whoever closed in on it used to fell it
   before it raised a hand.
9. **What a horror calls to its side** (`BOSS.servantDamage`) strikes with 0.3 of its kind's weight, 0.6 before: its kind's weighs about
   twice what it did. What one has past the horror's standing counts less against its servants too.
10. **What catches a dodge weighs less** (after it was played). In the fights where dodging helped least it was asked of each blow what share it had of the
    learner's losses and what of the masher's. The second and last links of strings, and some bursts, took more from whoever had just dodged than from whoever had not.
    Those weigh a third to four fifths of what they did, and in two fights the slow blow that only a dodge escapes weighs more (Hydra's clasp, Cthulhu's
    claw). Then damage came down for nearly all of them, and for five health too, most for the first bosses and least for the last. No rule above was changed, and
    no blow's timing: a horror's windups and recoveries grow with a blow's weight, so one made lighter keeps the time of the weight it had (`timed`,
    `data/attacks.ts`). The player loses no warning and no opening by it, and its clip still fits.

Left out: **the rally** (health won back by striking, paid in sanity). It would make the game easier for the masher. It stays an idea
for the author to call for.

## Where it came to (2026-12-25, eased after it was played)

### The bosses: 47 fights, twelve a figure (docs/BALANCE.md has each)

The Elder Shoggoth and the Polyp Swarm, which two dungeons hold, were in no table before the rebalance, and one who never dodges beat them nine times in
ten. They are among the 47 now; Dagon and Hydra, and Keziah and Brown Jenkin, are one fight each.

| | Won at the standing | Lives spent (median) | Seconds (median) | Won at the cap | Lives | Seconds |
|---|---|---|---|---|---|---|
| Masher | 1.8% | 1.42 | 76 | 12% | 1.22 | 82 |
| Learner | 63% | 0.93 | 138 | 87% | 0.75 | 131 |
| Adept | 99% | 0.31 | 148 | 100% | 0.24 | 134 |

What the easing did, band by band (as first built → now):

| | Learner at the standing | Learner at the cap | Masher at the cap | Adept at the standing |
|---|---|---|---|---|
| First | 51% → 85% | 78% → 94% | 2% → 15% | 97% → 99% |
| Middle | 42% → 59% | 72% → 84% | 7% → 16% | 92% → 99% |
| Deep | 44% → 64% | 79% → 89% | 5% → 11% | 99% → 100% |
| Last | 33% → 40% | 62% → 79% | 2% → 5% | 98% → 98% |

### The bosses on later journeys (docs/NGPLUS_RESULTS.md has each)

A later journey's boss is measured at the standing of the first, so that the first boss is no easier to one who comes back to it; the journey
alone makes it hardier and its blows heavier (docs/NGPLUS.md). NG+1 and NG+7 are fought with what a person has as the first journey ends.

| | NG+1: won | Lives (median) | NG+7: won | Lives | NG+7 with everything bought: won | Lives |
|---|---|---|---|---|---|---|
| Masher | 1.1% | 1.53 | 0% | 2.31 | 0% | 2.26 |
| Learner | 44% | 1.01 | 6.4% | 1.49 | 5.9% | 1.41 |
| Adept | 98% | 0.33 | 88% | 0.56 | 90% | 0.52 |

The hardest on NG+7 are Ephraim Waite and the Daemon Pipers: over 48 fights each, the adept with everything bought wins about four in ten against either
(a dozen is few: in the table's, Ephraim fell to them once and the Polyp Swarm three times). Against every other boss they win most.

### The ordinary enemies: 38 kinds, vermin left out (health bars lost; mean, and from the mildest kind to the hardest)

| | Masher | Learner | Adept |
|---|---|---|---|
| A lesser one alone | 0.10 (0.00 to 0.19) | 0.07 (0.00 to 0.15) | 0.03 (0.00 to 0.11) |
| Three lesser ones together | 0.54 (0.19 to 1.04) | 0.46 (0.15 to 0.87) | 0.38 (0.12 to 0.77) |
| A greater one alone | 0.43 (0.14 to 1.04) | 0.34 (0.12 to 0.82) | 0.22 (0.10 to 0.50) |

- **The mildest are so on purpose, or by what they are.** The university's creatures are the first anyone meets. A cultist, a troglodyte and
  a Martense are men who fall in one string of blows, and the first two open with a cry at the mind, which costs sanity, not health.
- **Three greater ones together** kill whoever stands and fights them, however well: 1.48 (0.63 to 2.85) bars for the adept. That is one to lead away, or to
  leave. No camp, place or room holds three any more (docs/LEVEL_DESIGN.md).

### The road between the bosses

The learner was walked through every camp, guarded place and dungeon room, each from full health with the levels, the cane and the doses a person has there, and
through the first two regions again as a brand-new character. The bars of health a fight cost them, and how often it killed them:

| | | As first built | Now |
|---|---|---|---|
| The university, a brand-new character | a camp | 1.50, 17% | 0.53, never |
| | a guarded place | 1.02, 38% | 0.53, never |
| | a room | 0.90, 13% | 0.27, 5% |
| Arkham, a brand-new character | a camp | 1.75, 75% | 0.61, never |
| | a guarded place | 1.35, 67% | 1.23, 22% |
| | a room | 0.82, 24% | 0.40, 6% |
| The waking world beyond | a camp | 1.22, 38% | 0.53, never |
| | a guarded place | 2.03, 41% | 0.69, never |
| | a room | 0.61, 11% | 0.22, 6% |
| The later realms | a camp | 1.96, 19% | 0.88, 1% |
| | a guarded place | 1.60, 31% | 0.68, 1% |
| | a room | 0.91, 15% | 0.41, 3% |

- **What still kills in the rooms is mostly a fall**, eighteen times in twenty-two: the test player is careless at the edge of a pit, and the pits are as they were.
- **Arkham stays a step up** for whoever walks in with nothing bought: its ghoul warren, its illegible tomb and the Hound's churchyard are places to come back to.

## Done when

- Done: every scripted boss is inside its bands for the three players, at the standing and at the cap, and every ordinary enemy inside its
  own. The audits that hold them are split by band (`tests/bandsFirst`, `Middle`, `Deep`, `Last`, and `Foes`), so that GitHub runs them side by side.
- Done: the checks loosened for the weight pass are gone (`LOOSE`): the bands hold what they held, and more tightly.
- Done: docs/BALANCE.md is written again, and docs/DECISIONS.md lists what each boss's numbers were and are.
- Done: the author played it and judged it (2026-12-25): "a little too hard now", "especially early on", with too many enemies together in some dungeons and
  places. It was eased by that, and the bands with it.
- **Open:** the author plays it again, and says whether the first hours are right now.

## Sources

- Miyazaki on difficulty, fairness and accomplishment: [Game Informer, 2024](https://gameinformer.com/interview/2024/06/24/from-softwares-hidetaka-miyazaki-discusses-the-studios-approach-to-difficulty);
  [Xbox Wire, 2022](https://news.xbox.com/en-us/2022/05/27/from-softwares-hidetaka-miyazaki-on-the-secrets-of-elden-rings-development/).
- The five phases of a blow and their timings: [Anatomy of an Enemy Attack in Dark Souls 3, Game Developer](https://www.gamedeveloper.com/game-platforms/anatomy-of-an-enemy-attack-in-dark-souls-3).
- Readability, one sign for one meaning, damage by danger: [Designing for Difficulty: Readability in ARPGs, Game Developer](https://www.gamedeveloper.com/game-platforms/designing-for-difficulty-readability-in-arpgs).
- Delayed attacks and their purpose: [Automaton, 2022](https://automaton-media.com/en/news/20220316-10577/);
  [Spawning Point on Margit](https://spawningpoint.com/article/why-fromsoft-games-keep-landing-design-discipline-analysis).
- Enemies reading the flask's animation: [PC Gamer, 2022](https://www.pcgamer.com/elden-ring-dataminer-explains-why-enemies-smack-you-when-you-reach-for-a-potion).
- Stance (poise) of bosses and its regeneration: [Eldenpedia, Stance](https://eldenring.wiki.gg/wiki/Stance);
  [Fextralife, Stance](https://eldenring.wiki.fextralife.com/Stance).
- Bloodborne's rally and visceral staggers: [Fextralife, Rally](https://bloodborne.wiki.fextralife.com/Rally);
  [GamesRadar](https://gamesradar.com/what-makes-bloodbornes-combat-so-bloody-brilliant).
- Soft caps and the Scadutree Blessing: [Fextralife, Stats](https://eldenring.wiki.fextralife.com/stats);
  [Shacknews, patch 1.12.2](https://shacknews.com/article/140381/elden-ring-version-1122-patch-notes);
  [Sports Illustrated, the Blessing explained](https://videogames.si.com/guides/elden-ring-shadow-of-the-erdtree-scadutree-blessing-revered-ash-explained).
