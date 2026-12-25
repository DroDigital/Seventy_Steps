# The rebalance: every enemy as hard as a soulslike's, and beatable

The phase after the models (docs/CREATURE_MODELS.md), the weight pass (docs/BOSS_WEIGHT.md) and the effects rework
(docs/FX_FIDELITY.md). The author's brief (2026-12-19): the game and its bosses are too easy for a practised player. Every boss is to
be as demanding as Elden Ring's and still beatable. A player who has levelled or reinforced the cane finds the fight more manageable,
but never so much that a boss falls to blows struck without dodging. On 2026-12-22: "all the enemies" get this rebalance, so the
ordinary enemies are in it too.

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

## Where the game stands (measured 2026-12-25)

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

| Bosses | At the standing | At the cap |
|---|---|---|
| Masher | wins at most 1 fight in 10 | wins at most 1 in 10: levels never replace the dodge |
| Learner | wins 1 in 10 to 6 in 10 | wins at least half |
| Adept | wins at least 8 in 10, in 90 to 300 s, spending 0.3 to 0.85 lives | wins 9 in 10, in 45 to 200 s, spending at most 0.55 |

| Ordinary enemies (health bars lost) | Masher | Learner | Adept |
|---|---|---|---|
| A lesser one alone | 0.1 to 0.5 | at most 0.35 | at most 0.15 |
| Three lesser ones together | at least 0.7 | at most 1.2 | at most 0.8 |
| A greater one alone | at least 0.6 | at most 0.8 | at most 0.4 |

- Vermin (rats, zoogs, wamps, cats, penguins, the children of Yig) are outside the bands: they are there to be swept aside.
- The bosses' length and cost rise with their band (`first`, `middle`, `deep`, `last`). The final gods take the upper halves.
- A fight whose mechanic the players cannot play keeps its waiver (`tests/bandRuns.ts` `WAIVES`), and every waiver says why.

## The rules, in the order they are built

Numbers alone could lift the bosses into the bands, but the fights would only be longer. The rules come first; they pull the three
players apart, and the numbers then need to move less.

1. **Greed is answered** (`data/bossAnswers.ts`, `systems/bossAnswers.ts`). After a blow of its own a boss gives away two free
   counter-blows (three for the first horrors). The next one ends its wait: it strikes back at once, leaning to its quickest blows. Its
   recovery always plays to the end, and its answer shows its whole windup. A stance broken or a blow parried is an opening earned, and
   nothing struck in it counts.
2. **The Reagent is read** (the same files). A dose drunk within its reach may end its wait too: decided once a dose, by a chance that
   rises from about a third for the first horrors to two thirds for the last. Never out of a recovery: the safe moment to drink is
   there to be learned.
3. **Stance that rewards the right blow** (`systems/stance.ts`). Every boss's stance is set by its band, to break in four to six
   well-placed heavy blows. A light blow wears it down a little and never breaks it. A blow in a recovery counts for more. It mends
   after 7 s without a hit. Broken, the boss is held open as after a parry, for one critical blow. In the trial the adept broke a boss
   two to four times in a fight and the masher never. The sign is the one the effects rework made (`render/stanceFx.ts`).
4. **Held blows** for the middle, deep and last bosses. One or two blows of each are sometimes held: the first part of the windup runs
   slower, by a length drawn from the boss's band, and its last 20 frames always play at full speed, so the same sign always means the
   same moment to dodge. The body keeps moving throughout, slower, never frozen: no clip may look stiff. Whoever rolls at the start of a
   windup is caught; whoever waits for the sign is not. A boss with
   no swing slow enough to hold (40 frames of windup) holds none.
5. **What one has past a boss's standing counts less and less in its fight** (`systems/measure.ts`). Every level and every star-stone
   still adds something, the first ones past the standing nearly in full. All of them together come to about a fifth more health and a
   seventh more force. Doses past the standing's own heal half as much each time: the body grows used to the Reagent. The Elder Sign's
   screen says all of this, in the four languages. Outside a boss's fight everything counts in full, as now. This is a softer form of
   the measure of 2026-11-29, which cut the levels off and shrank the health bar on the screen.
6. **Then the numbers**, boss by boss. Health sets how long the adept needs; damage then sets what the fight costs. The trial needed
   1.2 to 3 times the health and 0.9 to 1.6 times the damage. The heaviest blow stays at or under 40% of a person's health at the
   standing, as now (`tests/bossBlows.test.ts`), so two mistakes in a row are always survived.
7. **The ordinary enemies** after the bosses, with numbers and, where a kind is too slow to answer at all, its windups and waits. They
   have no stance and no measure: a person who has grown strong is meant to feel it on the road.

Left out: **the rally** (health won back by striking, paid in sanity). It would make the game easier for the masher. It stays an idea
for the author to call for.

## Done when

- Every scripted boss is inside its bands for the three players, at the standing and at the cap, and every ordinary enemy inside its
  own. The audits that hold them are split by band, so that GitHub runs them side by side.
- The checks loosened for the weight pass are tight again (`LOOSE` back to 1, `tests/balanceModel.ts`).
- docs/BALANCE.md is written again, and docs/DECISIONS.md lists what each boss's numbers were and are.
- The author plays three bosses, an early, a middle and a late one, and judges them.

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
