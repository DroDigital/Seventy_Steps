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

**Eased again on 2026-12-28.** The author, having played that (2026-12-27): "Boss encounters are disproportionately difficult at lower levels, necessitating
excessive farming", and "reducing the damage penalty applied when a player is over-leveled for a boss fight would improve balance", toward "a balance that
avoids excessive ease or frustration". So part of what one lacks of a boss's standing is made up in its fight, and what one has bought past it counts for more,
the most in the first hours (rule 5). At a boss's standing nothing changed: one who never dodges still loses there. Past it the first realms' horrors
can be outgrown now, and the last ones hardly.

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
bought ("the cap"). *Lives*: 1 is a person's whole health and all the Reagent they carry. Of what insight buys they have one Draught from the third horror on: two
doses of Laudanum at the first two, three after them, and no Resolve ("The mind", below).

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
10 at the standing: a first boss was as hard for its hour as a last one. Since 2026-12-28 there is a third measure, half the standing (half of the levels, the
edge and the doses: `SHORT`), for whoever comes too early, and the cap's bands are the wider for what is bought past the standing.

| Bosses | At | Masher wins | Learner wins | Adept wins |
|---|---|---|---|---|
| **First**: the university, Arkham, the waking roads' first | half the standing | | 25% to 60% | 80% or more |
| | the standing | up to 6% | 70% to 92% | 90% or more |
| | the cap | 50% to 85% | 90% or more | 95% or more |
| **Middle**: the waking world beyond, and the first realms | half the standing | | up to 20% | 75% or more |
| | the standing | up to 6% | 47% to 72% | 90% or more |
| | the cap | 33% to 65% | 85% or more | 95% or more |
| **Deep**: the gods of the realms | the standing | up to 6% | 45% to 72% | 90% or more |
| | the cap | 22% to 56% | 85% or more | 95% or more |
| **Last**: beyond the Gate | the standing | up to 6% | 30% to 60% | 90% or more |
| | the cap | 10% to 42% | 80% or more | 95% or more |

| Ordinary enemies (health bars lost) | Masher | Learner | Adept |
|---|---|---|---|
| A lesser one alone | 0.13 to 0.4 | 0.08 to 0.25 | up to 0.15 |
| Three lesser ones together | 0.6 or more | 0.4 to 0.85 | up to 0.65 |
| A greater one alone | 0.4 or more | 0.25 to 0.65 | up to 0.4 |

(Since 2026-12-29, "The land's rebalance" below. Until then 0.05 to 0.3, up to 0.2 and up to 0.1; 0.4 or more, up to 0.75 and up to 0.6; 0.3 or more, up to 0.55 and up to
0.4. The floors are new: without them the ordinary enemies had sunk to a twentieth of a bar.)

- These are what all of a rank come to together. A dozen fights are few, and any change to the game deals them anew, so one enemy alone may
  stray further (`EACH` and `COMMON_EACH`, `tests/bands.ts`).
- **At a boss's standing levels do not replace the dodge.** One who never dodges wins 2% of those fights. **Past it, they count**: with everything bought
  such a one wins two in three of the first horrors, half of the middle ones, four in ten of the deep and one in four of the last (46% of all; 12% before
  2026-12-28). That is the whole of what there is to buy, ninety levels: whoever has a few past the standing has a few steps of that way.
- **Come too early, a horror is hard and no wall.** With half of what it is met with, one who knows it wins nine fights in ten; one still learning wins four in
  ten in the first realms and one in twenty-five past them (before, next to none), and one who never dodges none at all.
- **Three fights stood apart** until 2026-12-28: Cthulhu, the Dunwich Horror, and Dagon with Hydra. Their blows fall so slowly and so broadly that dodging half
  of them is worth little, and one with everything bought who never dodged won about half of them. They were tried longer and lighter, shorter and
  heavier, with other weights to their blows and with quicker answers to greed; none of it parts the two. Now that what is bought counts for more
  everywhere, they need no bands of their own.
- **The mind is worth more than these figures show.** Both Draughts and all of Resolve cost fourteen insight together, and a person can have them long before the
  middle of the journey: four doses, and every loss of the mind less than half of what it was. The measured players have three doses and no Resolve. Fought at the
  standing with all of it (2026-12-29, nothing else changed, twelve fights a figure), one who never dodges wins 11% of the middle ones instead of 4%, 20% of the
  deep ones instead of 2% and 27% of the last instead of 3%; one still learning wins 90% instead of 64%, 91% instead of 69% and 98% instead of 55%. It is not spread
  evenly: the Dunwich Horror, Cthulhu, Hastur, Ghatanothoa, the Window Thing, the Other Gods and Yog-Sothoth, who fight the mind as much as the body, fall to
  blows struck without dodging in half of the fights or more, and Azathoth falls to one still learning every time. It is no new gap (until that day the fifth dose stood on top of it), and
  it is to be closed by the horrors' health and blows once their new movements are in, for those move the same figures.
- **Azathoth has bands of its own** (`OWN`): it is to be the hardest fight of all (asked, 2026-10-29). The adept needs 200 to 400 s at the standing, and one still
  learning wins it there one time in twelve; with everything bought one who never dodges still loses it two times in three.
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
5. **What one has past a boss's standing counts less and less in its fight, and part of what one lacks of it is made up** (`systems/measure.ts`; `MEASURE`,
   `data/playTuning.ts`). Every level and every star-stone past the standing still adds something, the first ones nearly in full, toward a most that all of them
   together never pass:

   | At most, for all that is bought past it | First | Middle | Deep | Last | Before 2026-12-28, everywhere |
   |---|---|---|---|---|---|
   | The force of a blow | 30% more | 22% | 18% | 14% | 6% |
   | Health | 12% more | 10% | 8% | 8% | 8% |
   | Stamina, and how soon it comes back | 10% more | 8% | 6% | 6% | 6% |

   Whoever comes short of the standing has three fifths of the gap made up in that fight (`lift`; nothing before): with half of the standing's health one
   fights as with four fifths of it. A level bought is still never worth nothing there: it gives the two fifths that had not been lent. A blow is measured by
   what went into it: a cut by Might and the weapon's reinforcement, a shot by Might and the revolver's own levels, a flask, a pool that burns and the Alert's
   ram by Might alone, for the cane's edge is not in them. The revolver's levels at a boss's standing are what the star-stones a person has by then come to
   once the cane has taken its five: none before the Haunter of the Dark, all five from Wilbur Whateley on. The bars on the screen are the person's own: a
   blow, and an act, takes more of them. Each dose past the standing's own heals a third of the one before: the body grows used to the Reagent. The Elder
   Sign's screen says all of this, in the four languages. Outside a boss's fight everything counts in full. This is a softer form of the measure of
   2026-11-29, which cut the levels off and shrank the health bar on the screen.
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

## Where it came to (measured 2026-12-28)

### The bosses: 47 fights, twelve a figure (docs/BALANCE.md has each)

The Elder Shoggoth and the Polyp Swarm, which two dungeons hold, were in no table before the rebalance, and one who never dodges beat them nine times in
ten. They are among the 47 now; Dagon and Hydra, and Keziah and Brown Jenkin, are one fight each. Half the standing is measured for the 27 of the first
two rings, where a person goes wherever the road leads.

| | Won with half the standing | Lives spent (median) | Seconds (median) | Won at the standing | Lives | Seconds | Won at the cap | Lives | Seconds |
|---|---|---|---|---|---|---|---|---|---|
| Masher | 0% | 2.32 | 40 | 2.3% | 1.41 | 73 | 46% | 1.00 | 75 |
| Learner | 21% | 1.37 | 114 | 68% | 0.86 | 132 | 98% | 0.57 | 109 |
| Adept | 91% | 0.50 | 157 | 99% | 0.29 | 142 | 100% | 0.18 | 115 |

Band by band, as first built → eased on 2026-12-25 → now:

| | Learner at the standing | Learner at the cap | Masher at the cap | Adept at the standing |
|---|---|---|---|---|
| First | 51% → 85% → 83% | 78% → 94% → 100% | 2% → 15% → 67% | 97% → 99% → 100% |
| Middle | 42% → 59% → 64% | 72% → 84% → 97% | 7% → 16% → 48% | 92% → 99% → 99% |
| Deep | 44% → 64% → 69% | 79% → 89% → 98% | 5% → 11% → 40% | 99% → 100% → 100% |
| Last | 33% → 40% → 55% | 62% → 79% → 96% | 2% → 5% → 26% | 98% → 98% → 98% |

- **At the standing the fights are what they were**, for the measure changes nothing there, and the standings themselves are the same to a level. One still
  learning wins a little more in the later rings than in 2026-12-25's table: other work on the fights has come in since. Critical strikes have no part in any of
  these figures, for the test players deal none (`systems/keen.ts`): on the average the cane's add 2.4% to its force against a horror.
- **The revolver wins hardly a fight by itself.** By one who only backs away and shoots, Dr. Muñoz, the first of all and weak to silver, fell with nothing
  bought to 12 silver rounds and 18 of lead in one fight of twelve. Even with more silver than can be carried (18, and 24 of lead), at the standings, he fell in six
  of twelve, Simon Orne in seven and Lilith in four, the Hound and the Outsider in none.

### The bosses on later journeys (docs/NGPLUS_RESULTS.md has each)

Everybody comes back past the standing of nearly every horror. So what one has past it counts there for two fifths of what it does on the first journey
(`MEASURE.again`, 2026-12-28), and the first boss is about as hard to one who meets it again; the journey itself makes it hardier and its blows heavier
(docs/NGPLUS.md). NG+1 and NG+7 are fought with what a person has as the first journey ends.

| | NG+1: won | Lives (median) | NG+7: won | Lives | NG+7 with everything bought: won | Lives |
|---|---|---|---|---|---|---|
| Masher | 2.1% | 1.49 | 0% | 2.24 | 0% | 2.13 |
| Learner | 52% | 1.01 | 8.3% | 1.50 | 9.6% | 1.44 |
| Adept | 99% | 0.32 | 88% | 0.51 | 91% | 0.49 |

- **Why two fifths.** What the first journey now gives for levels past a standing is meant for one who comes back stronger to a horror that beat them. Given
  whole on NG+1, one who never dodges won 26% of the fights in the first ring (the Colour eleven times in twelve), where 6% is the most allowed; given by
  half, 7%; by two fifths, 5.6%.
- **The hardest on NG+7** to the adept with everything bought are the Daemon Pipers (won twice in twelve), 'Umr at-Tawil (four times), Ephraim Waite and the
  Polyp Swarm (seven times each). A dozen is few. Against every other they win at least two fights in three.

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

The table above is of 2026-12-28. What they cost since the day after stands in the next section.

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

(Walked on 2026-12-25, before the guards at places were thinned from 407 to 287 on 2026-12-27, and not again since.)

- **What still kills in the rooms is mostly a fall**, eighteen times in twenty-two: the test player is careless at the edge of a pit, and the pits are as they were.
- **Arkham stays a step up** for whoever walks in with nothing bought: its ghoul warren, its illegible tomb and the Hound's churchyard are places to come back to.

## The land's rebalance (2026-12-29)

The author: "the damage output of most standard enemies is disproportionately low relative to their established lore, rendering open-world encounters excessively
simple and not cautious enough for a souls-like", and "a substantial increase in damage output consistent with their respective narratives, provided these
adjustments maintain overall balance". It stands against two older words of theirs, which hold: the game may not be made hard early on, nor by numbers of enemies
at one place (2026-12-25, 2026-12-27).

### What was wrong

1. **A blow weighed too little.** A Deep One's three claws together took a fifth of a bar; a moon-beast, which the tale has gorging on slaves, took 6% with a blow.
2. **It never fell.** Three in four of a lone creature's blows were cut short: the first light blow broke its poise, at any frame of its wind-up, and the second
   felled it. One who only struck lost a twentieth of a bar, less than one who dodged well.
3. **And so only packs hurt**, which is the thing the author found frustrating in the places of interest.

### What was done

- **Each creature's damage is set by its tale** (`src/data/entities/lesser.ts`, `greater.ts`; the number each had stands beside it). What tears a grown man apart in
  its story takes a sixth to a third of a bar with its heaviest blow at the standing (ghast, gnoph-keh, moon-beast, the thing in the cave, wamp); what is as strong
  as a man, a tenth to a fifth (Deep One, ghoul, cultist); vermin a twentieth, each. Nothing ordinary takes more than 36% with one blow.
- **The first hours rose least**: the reanimated and the troglodytes by a third to a half, to 8% to 18% a blow, and the university's rats not at all (a dozen of their bites must
  not fell a newcomer: `tests/standardFoes.test.ts`); the deep realms' own by two thirds and more.
- **A blow's weight rises with its harm.** What a blow does to his stance, and to a crate, is reckoned from its damage (`src/data/attacks.ts`): a lesser creature's claw that now hurts as a grown
  man's fist should also shakes him as one would. What a creature's blow must reach to break a crate went up with it (`BREAKS.heavy.lesser`, 30 to 42), so that what broke nothing before breaks nothing now.
- **Nerve** (`src/data/foeNerve.ts`): the last frames of a wind-up are the creature's own. A light blow there hurts it and wears its poise as ever, but does not take
  the swing out of it; it reels at the next. A heavy blow, a critical one, a shot, a flask and a parry stop it as they did. How many frames is its tale's to say:
  the dead feel nothing (16 to 20), a beast in its rage little (14 to 20), a worshipper is a man (8).
- **Company** (`AI.company`, `src/data/lifeTuning.ts`): a lone lesser hunter waits a quarter less between its blows, and three or more wait two fifths longer each. So
  one of them alone is something to watch, and a pack rose by a smaller share than a lone one did: about half, where the lone one doubled (each of three strikes less often than it would alone).
- Bleeding, poison, fire, frost and delirium come on top, from the blows whose tale has them (docs/AFFLICTIONS.md); the figures below hold their hurts.

### Where it came to (health bars lost; twelve fights a figure; vermin left out)

| | Masher | Learner | Adept |
|---|---|---|---|
| A lesser one alone, before | 0.09 (0.00 to 0.17) | 0.06 (0.00 to 0.17) | 0.03 (0.00 to 0.07) |
| A lesser one alone, **now** | **0.18** (0.05 to 0.31) | **0.12** (0.02 to 0.27) | **0.05** (0.00 to 0.14) |
| Three lesser ones, before | 0.52 (0.19 to 1.01) | 0.40 (0.18 to 0.69) | 0.34 (0.11 to 0.65) |
| Three lesser ones, **now** | **0.83** (0.32 to 1.69) | **0.63** (0.25 to 1.03) | **0.45** (0.11 to 0.77) |
| A greater one alone, before | 0.40 (0.11 to 0.95) | 0.30 (0.11 to 0.72) | 0.19 (0.04 to 0.45) |
| A greater one alone, **now** | **0.56** (0.14 to 1.28) | **0.42** (0.13 to 0.92) | **0.25** (0.07 to 0.58) |

- **Whoever pays attention is not punished**: one who dodges nine in ten loses a twentieth of a bar to a lone creature. One who does not loses twice what they did.
- Every fight of one against one is won by all three players; three lesser ones together are won by each of them 98 times in 100 and more.
- The Yithian's and the gug's damage was raised once more after this run (they had come out no harder than before): 70 and 85.

## The horrors again (2027-01-02)

Blades bleed what they cut now, every horror has its strengths and weaknesses, and a grab holds (docs/AFFLICTIONS.md). Each of the three moves a fight's length and its
harm, so the horrors were measured again and held to the same bands ("provided these adjustments maintain overall balance").

- **What bleeds fell sooner, and what a blade hardly touches stood longer.** A burst of bleeding takes a share of a horror's health, a smaller one each time, and the test players carry the blade
  cane. So what is flesh has more health now (Lilith 3000 to 3400, the Gorgon 3350 to 4525, the High Priest 6600 to 8250), and what is stone, vapour or not of matter
  has less (Ghatanothoa 9800 to 7850, the Colour 1300 to 1050, the thing at Zann's window 7450 to 5950, Zkauba 7700 to 6475, the Other Gods 7500 to 6150). Twenty-nine were changed in all; the old numbers
  stand beside the new ones in `src/data/entities/`.
- **The Colour mended itself faster than a slow weapon could wound it.** Its healing is 24 a second and not 30 (`COLOUR.heal`, `src/data/bossTuning.ts`).
- **A horror's grip was a rest for whoever never dodges**: while it holds him it strikes nobody, and the masher won one fight in six by being caught. It bites harder at once and is sooner broken
  (`HOLD.rank.horror`, `src/data/grips.ts`).
- **Yig's venom is ended by a dose, and the dose heals in full** (the author's word of 2027-01-02: docs/AFFLICTIONS.md §2), so whoever never dodges won of him once in twelve: his health is 6725
  (6350) and his damage 53 (51), and they win of him no more.
- **Bleeding is for whoever strikes often.** A gauge runs off between blows, so that one who strikes and strikes opens wounds, and one who waits for an opening hardly does. Where a horror's health had
  been raised by it, a careful player who came too early paid: of Wilbur Whateley the adept won 17 in 100 so (58 before). He bleeds as any man does now, and not sooner, with less health and a heavier
  hand than that first answer gave him (3400 and 76; before 3150 and 66): 56 in 100 of 36 fights, and whoever never dodges wins one in seven at the standing.
- **The Haunter's fight was mended and not only its numbers.** Once grabs were rare (docs/AFFLICTIONS.md §5), it had nothing left for whoever stood beside it and put out lamp after lamp: a careful
  player's fight took six minutes, and one who never dodges won every time. It beats its wings at him from the first phase on, at 0.9 of its damage (0.5), which is 58 (68): a minute and a half.
- **How often each player wins, by ring** (twelve fights with each horror; the band in brackets):

| At its standing | Masher | Learner | Adept |
|---|---|---|---|
| First | 5.6% (0 to 6) | 85% (70 to 92) | 99% (90 to 100) |
| Middle | 4% (0 to 6) | 58% (47 to 72) | 98% (90 to 100) |
| Deep | 5% (0 to 6) | 68% (45 to 72) | 100% (90 to 100) |
| Last | 2% (0 to 6) | 57% (30 to 60) | 100% (90 to 100) |
| **With everything bought** | | | |
| First | 72% (50 to 85) | 99% (90 to 100) | 100% (95 to 100) |
| Middle | 60% (33 to 65) | 97% (85 to 100) | 99% (95 to 100) |
| Deep | 52% (22 to 56) | 98% (85 to 100) | 100% (95 to 100) |
| Last | 35% (10 to 42) | 98% (80 to 100) | 100% (95 to 100) |

Measured again once the rest was done (the last entry of docs/DECISIONS.md says which eight hit harder for it). On the next journey whoever never dodges wins 3, 4, 3 and 0 in 100 of the
four rings' fights, and one who knows them 95 and more ([NGPLUS_RESULTS.md](NGPLUS_RESULTS.md)).

Each horror's own figures are in [BALANCE.md](BALANCE.md).

## Done when

- Done: every scripted boss is inside its bands for the three players, at the standing and at the cap, and every ordinary enemy inside its
  own. The audits that hold them are split by band (`tests/bandsFirst`, `Middle`, `Deep`, `Last`, and `Foes`), so that GitHub runs them side by side; since 2026-12-30 the adept's fights,
  those of the later journeys and those come upon too early are in files of their own (`tests/bandsFirstAdept`, `bandsFirstLater`, `bandsFirstEarly` and the like).
- Done: the checks loosened for the weight pass are gone (`LOOSE`): the bands hold what they held, and more tightly.
- Done: docs/BALANCE.md is written again, and docs/DECISIONS.md lists what each boss's numbers were and are.
- Done: the author played it and judged it (2026-12-25): "a little too hard now", "especially early on", with too many enemies together in some dungeons and
  places. It was eased by that, and the bands with it.
- Done: the author played it again (2026-12-27): the bosses still "disproportionately difficult at lower levels", the "damage penalty" on one who has outgrown a boss
  too great, the enemies at places too many, the way unclear. The measure was eased by that (rule 5), and what else was asked stands in docs/DECISIONS.md
  (2026-12-28) and docs/SIDE_QUESTS.md.
- **Open:** the author plays that, and says whether the first hours are right now.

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
