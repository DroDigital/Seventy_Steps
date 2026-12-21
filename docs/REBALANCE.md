# The rebalance: every horror as hard as a soulslike's, and beatable

The phase that follows the model programme (docs/CREATURE_MODELS.md), once every adversary is a model and before the allies'
models or after them, as the author orders. The effects rework (docs/FX_FIDELITY.md) comes just before it, so that the bands
are judged with the warnings the game will ship. The author's brief (2026-12-19): the game and its bosses are too easy for a practised
player. Every boss is to be as demanding as Elden Ring's and still beatable. A player who has levelled or reinforced the cane finds
the fight more manageable, but never so much that a boss falls to blows struck without dodging. Nothing here is built before that
phase. This file is the plan, the research behind it, and the bands the audit will hold.

## What the soulslikes do (the research, 2026-12-19)

No studio document describes FromSoftware's balancing. The principles below come from the director's interviews, from design
analyses that measured the games, and from the games' published systems. The sources are listed at the end.

1. **Hard, but fair, and every death understood.** Miyazaki: difficulty is not "cranked up". The aim is that players understand
   why they died, so the death feels earned, and the sense of accomplishment comes from overcoming the hurdle. The open world is a
   release valve: a player who is stuck can leave, grow stronger elsewhere and come back.
2. **The anatomy of a blow.** Dark Souls III's enemy attacks fall into five phases: opening pose, signal, attack, end pose and
   return. The return is the window of opportunity and is generally the longest phase. Signal plus attack lasts at least about
   340 ms (20 frames at 60 Hz); only a few early enemies go shorter, as a deliberate spike. An end pose used as bait holds at least
   about 240 ms. The live hitbox lasts 2 to 4 frames. The medium roll's invincibility is 433 ms. A pose's silhouette, a sound and a
   light each announce the blow, which is why a boss can be fought blindfolded.
3. **Difficulty from timing, not from numbers.** Elden Ring is harder than the earlier games mostly through its blows' timing. Long
   or delayed windups end in fast deliveries (Margit, the Crucible Knights), which punish a panicked early roll. Its strings are
   longer, and fewer of them end in the plain recovery a player could count on to punish. A fight is a rhythm of attack, punish
   and recovery windows, learned by feel.
4. **One sign, one meaning.** A cue must always mean the same outcome (for example, a hammer glowing red cannot be blocked). Damage
   matches the danger a blow looks to carry: the huge, slow blow hits hardest.
5. **Greed is answered.** Elden Ring's enemies read the animation of a flask being drunk and strike into it, not the button press.
   Bosses carry poise (stance) of 80 to 120 against a normal foe's 15 to 65. Light blows do not stagger them. A stance break
   rewards heavy, charged and well-timed blows, and it regenerates after about 5 to 9 s without a hit.
6. **Aggression is rewarded, but it is not free.** Bloodborne's rally gives back a share of the health just lost to blows struck
   within a short window, so that a hit taken becomes a dare rather than a retreat. Its bosses also stagger on visceral openings
   whose windows differ by boss and by blow.
7. **Levels help, then flatten.** Elden Ring's Vigour gives less health per level past 40 and again past 60. Its expansion added a
   second, regional scale, the Scadutree Blessing, so that over-levelled characters could not crash through the new bosses. Most of
   the Blessing's gain sits in its first half, with a plateau after level 12 of 20. Bosses never scale with the player's level, as
   ours already do not (docs/BALANCE.md).

## What this game has already (so the phase builds on it)

- A boss's damage and health are fixed by the standing a person has when they meet it, never by the levels they bring
  (`tests/balanceModel.ts`, docs/BALANCE.md).
- Punish windows by band (`data/bossPunish.ts`). The heaviest blow costs 30% of a person's health at the standing
  (`tests/bossBlows.test.ts`). There are no true combos (`systems/escape.ts`). Bosses have poise (`components.ts`
  `Poise`, `bossFight.ts`).
- The soulslike's contract (2026-12-05) for recalibrated horrors: no pause in the pattern to heal in, and a floor of lives (0.35
  rising to 0.55).
- Bots: `tests/balance.test.ts` (skill 0.55, from 7, 10 and 13 m, at the standing and at the cap), `tests/bossBot.test.ts` (a
  kill within the limit), and `tests/ngPlus.test.ts`.

## The phase

### 1. Three players, measured (the audit's new personas, `tests/botHelpers.ts`)

| Persona | What it does | Stands for |
|---|---|---|
| **Masher** | strikes whenever stamina allows; never dodges, never guards; heals when the HUD calls | the player who wins today by trading |
| **Learner** | today's bot: dodges 55% of telegraphed blows, heals in openings | a first attempt that has seen the boss once or twice |
| **Adept** | dodges 90% of telegraphed blows on their tell's last frames (no panic rolls), strikes only in a recovery, never greeds past it | the practised player the author means |

### 2. The bands (held by `tests/balance.test.ts`, written to docs/BALANCE.md)

Lives are as docs/BALANCE.md counts them: 1 is all of a person's health and the Reagent they carry there.

| Who | At the standing | At the cap (every level, the cane at its most) |
|---|---|---|
| Masher | **dies**: more than 1.4 lives, every boss | **still dies**: more than 1.0 life (levels never replace the dodge) |
| Learner | 0.9 to 1.6 lives: usually dies on the first tries | 0.5 to 1.0: wins, with little left |
| Adept | 0.35 to 0.8 lives, in 90 to 300 s | 0.15 to 0.5, in 45 to 180 s |

The bands rise a little with the boss's band (`first` to `last`), as the floor does now. The great fights and the final gods take
the upper halves. A fight whose mechanic the bots play badly keeps its waiver (docs/BALANCE.md), and the Haunter's lamps are now
played (`lamps`, 2026-12-19). Played as it asks, its 1,050 health falls in 20 s, so it is brought into the bands with the rest.

### 3. The levers, in the order they are tried

1. **Timing before numbers.** Each boss gets a review of its blows against the anatomy above, as §9 reviewed them against the body.
   - Every windup's last 20 frames read the same however long it is held. A delay goes before them, never inside them.
   - A boss whose band is `deep` or `last` gets one or two delayed blows and one string that ends in a feint (an end pose held as
     bait, of at least 15 frames).
   - Every string still ends in a return at least as long as its band's `least`, so a punish is always there to be found.
   - A blow is never shortened under 20 frames of signal and attack, except a named spike recorded in DECISIONS.
2. **Greed answered.**
   - A boss answers a third blow in a row inside one of its recoveries: its poise holds through it, and a quick reply comes out of
     its recovery (a shove, a tail flick, a burst), signed as its own blow, with a tell.
   - A boss reads the Reagent being drunk within its reach and may strike into it: once per opening, with a chance by band from
     `first` 0.25 to `last` 0.6, and only with a blow fast enough to land.
   - The Masher's band in the table is what holds both.
3. **Stance that rewards the right blow.** Boss poise is put in the soulslikes' range against our blows. A light blow never breaks
   it alone. A heavy blow, a charged blow, a riposte and a punish inside a recovery break it in about four to six well-placed hits.
   It recovers after about 6 to 9 s without one. A broken stance opens a critical blow, so that the adept's fight is shorter, not
   only safer.
4. **A rally, Lovecraft's way** (optional; the author decides). A share of the health lost to a boss's blow may be won back by
   striking it within 2 s, paid in sanity rather than taken for free (the price of fighting the thing up close).
5. **Levels that help, then flatten.** Vigour and Might keep their curve to the standing and flatten after it, as Elden Ring's soft
   caps do. The cane's reinforcement past the standing adds less. The cap row of the bands above is what holds this. A boss's own
   numbers move only after the timing, greed and stance levers. Its health is raised before its damage, and its heaviest blow
   stays at 30% of a person's health at the standing.
6. **The weight of the great bodies** (`docs/BOSS_WEIGHT.md`, 2026-12-19). A colossus's blows are slower and land harder; its
   recoveries are longer and it answers greed with its mass. Time is taken from the small, quick horrors, not added to the great
   ones.

### 4. Done when

- Every scripted boss is inside its bands for all three personas, at the standing and at the cap, in `npm run audit`.
- `tests/bossBot.test.ts` still fells every boss in its limit (the bot with every level: beatable).
- The Masher dies to every boss at the standing and at the cap.
- docs/BALANCE.md is written again, and every boss's changes are listed in DECISIONS.
- The §8 rule still holds: no model or clip is bent for a band, except to be reachable.
- The author plays three of them (one of each band) and judges them.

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
