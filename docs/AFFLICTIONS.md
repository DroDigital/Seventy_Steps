# Wounds, weaknesses, weapon oils, holds, and the land's enemies

The author, 2026-12-29:

> "Currently, the damage output of most standard enemies is disproportionately low relative to their established lore, rendering open-world encounters excessively simple and not
> cautious enough for a souls-like. While enemy groupings are appropriate for points of interest and occasional encounters, we recommend a more dispersed distribution across
> regions to increase the challenge while preserving the enjoyment of exploration. We propose a substantial increase in damage output consistent with their respective narratives,
> provided these adjustments maintain overall balance. Furthermore, we suggest implementing distinct status effects triggered by specific attacks, including bleeding, sanity
> degradation, poisoning, burning, and freezing. Additionally, all enemies and bosses with grab attacks should utilize physically and visually consistent grappling mechanics
> towards the player model with dedicated animations. Players should also be able to apply these effects (excluding grabs) to enemies via various weapon oils, which should be
> integrated into the existing enemy loot table. Finally, all enemies should exhibit strengths and weaknesses aligned with their lore, although some may lack specific
> vulnerabilities or resistances. We urge that the new enemy density and placement be meticulously reasoned."

Read with it: [REBALANCE.md](REBALANCE.md) (how hard a fight is, and how it is measured), [LEVEL_DESIGN.md](LEVEL_DESIGN.md) (where enemies stand), [LOOT.md](LOOT.md) (what
they leave), [PLAYER.md](PLAYER.md) (how he moves).

## 1. What was wrong, measured (2026-12-29, before)

- **One ordinary enemy cost next to nothing.** Of 3852 measured fights (`node tools/bands.mjs --foes`), the button-masher who never dodges lost 0 to 17% of a health bar to a
  lesser enemy alone (the median about 10%), the learner 0 to 17% (median 5%), the adept 0 to 7%. A moon-beast, which the dreamer's galleys flee, took 6% with its cuff; a
  night-gaunt 5% with its tail; an Eryx man-lizard's sword 6 to 11%.
- **Every blow did the same thing.** Venom, flame, ice, saw-edged nippers and fists all took health and nothing else. The bestiary listed what hurts a creature and what it
  shrugs off; the first counted for silver and for flasks alone, the second (`resist`) for nothing at all.
- **A grab was a blow like any other.** The arms closed on air beside him, he reeled as from a slap, and the creature worried nothing. 46 blows are grabs.
- **The land was empty between its places.** 1347 posts in twenty regions, most of them at held places and roads; crossing the open ground between two places met nothing more
  often than not. What stood there stood in groups, which the author has twice called too much at places (2026-12-25, 2026-12-27) and which leaves the rest bare.

**What must not come back.** Three times the game has been called too hard: the first hours, the crowds at places, the bosses met too early (2026-12-25, 2026-12-27; REBALANCE.md).
So: the hub and the first 140 m stay gentle, no place's guard grows, no boss gets harder, and what is added is one enemy at a time, seen from afar, that can be gone round.

## 2. The five afflictions

One set of rules for both sides (`src/data/afflictions.ts`, `src/systems/afflictions.ts`). A blow that carries one **loads** it, 0 to 100; at 100 it **takes hold**. Not hit again for
4 s, the load runs off at 12 a second. A blow that is dodged, parried or stopped by a guard loads nothing, so skill is the first answer to all five. While one holds, it is not
loaded again.

| | On the investigator | What ends it | On an enemy |
|---|---|---|---|
| **Bleeding** | 5% of his health at once, then 0.9% a second for 10 s, twice that while he runs or rolls: a torn wound does not close on a man who runs | the Reagent closes it; walking or standing halves it | a burst: 12% of its health (a greater one 9%, a boss 3%) |
| **Poison** | 0.8% a second for 22 s | a dose of Reagent burns it out, and mends half as much for it | 20% of its health over 12 s (greater 15%, a boss 4%) |
| **Burning** | 2.6% a second for 5 s | a roll halves what is left, a second puts it out; so does water, and the rain shortens it | 14% over 5 s (greater 10%, a boss 3%), and it flinches as it catches |
| **Freezing** | 4% at once; for 10 s his breath comes back at 60% and he goes at 88% of his pace | any flame: burning, his own fire on the ground, or a fire he stands by | 5% at once (a boss 1.5%); for 9 s it goes at 70% of its pace and takes 15% more from every blow (a boss: 8% more, and its pace is its own) |
| **Delirium** | 12 sanity at once, 1.1 a second for 8 s, and the world swims | Laudanum | it reels, open to a critical blow, for as long as a parry leaves it open (a boss: a third of its stance is gone) |

- Burning and freezing put each other out, on either side.
- Bleeding, poison and fire can kill, on either side: whoever dealt it has the kill (and the player the Echoes).
- A horror **hardens**: each time an affliction has held it, the next takes 40% more to load. Bosses' shares are small and their health is what it was, so an oil is worth about
  a tenth of a boss's health in a fight, well used.
- An affliction's own names, in the four languages: `ail.<id>`.
- **Where it shows.** On the HUD a small sign for each under the health bar fills as it loads and burns down while it holds. On his body and on theirs: drops that fall and lie, a green
  sweat, flames, rime and breath, a shiver of the outline. On an enemy the same signs stand by its health bar.

**Which blow carries which** stands in one table, `src/data/blowAfflictions.ts`, each from what the blow is: teeth, talons, nippers and blades bleed; venom, spores, ichor and
tomb-dust poison; torches, lanterns, lightning and lava burn; ice, rime, the deep sea and the polyps' wind freeze; songs, stares, flutes and thoughts bring delirium. Fists, hooves,
paws and falling bodies carry nothing: they only hurt. A pool or a cloud loads a little at every tick, so to walk through is nothing and to stand in it is not.

## 3. Strengths and weaknesses

One sheet for everything that lives, `src/data/affinities.ts`, with the words of the tale beside each line. It holds:

- `weak` and `resist`: kinds of damage. What it is weak to hurts it 1.25 times; what it resists, 0.8. Both now count in every blow (`systems/combat.ts`), not only for silver and flasks.
- `frail`, `hardy`, `immune`: afflictions. Frail: two thirds of the load, and a quarter more from it. Hardy: 1.6 times the load, and a quarter less. Immune: it never takes hold.
- **The weapons have kinds.** The sword-cane's cuts slash and its lunge thrusts; razor and cutlass slash; the rapier thrusts; the fire axe both slashes and crushes, and a blow of two
  kinds counts as the better. The revolver is shot, or silver.
- Some have neither. A thing of plain flesh is plain flesh.
- The bestiary shows all of it once the creature's page is known, as it showed weak and resist.

## 4. Weapon oils

Five, one for each affliction, rubbed along the blade with a cloth. For 60 s every blow of the weapon loads its affliction: 20 for a light blow, 34 for a thrust or third blow, 46 for a
heavy one, times what the weapon's pace asks (so that a razor and an axe load alike in the same time). An ordinary enemy is taken on the third light blow or so.

| | What it is | From |
|---|---|---|
| **Leech Oil** | an apothecary's oil in which leeches were steeped: blood it touches does not close | medicine of the day (hirudin, 1884) |
| **Oil of Aconite** | wolfsbane root in oil; one drop on the tongue numbs it | the same |
| **Phosphorus Oil** | *oleum phosphoratum*: it glows in the dark and takes fire where it is rubbed | the same |
| **Rime Oil** | the brine of Dr. Muñoz's cooling engine, thickened: the cloth freezes to the bottle | *Cool Air* |
| **Moon-Tree Oil** | pressed from the haunted tree whose sap the zoogs ferment | *The Dream-Quest of Unknown Kadath* |

- They are chosen as the salts are, with a key that goes to the next one carried, and laid on with another: `H` for the next, `N` to apply; on a pad, holding down on the cross and holding
  left on the cross (`core/tapHold.ts`, the way the lantern's oils do it on their branch, which has `X`, `Z`, and up and right).
- Applying takes a second and a sixth, walking slowly; a blow that lands before the cloth has run the blade keeps the oil. A second oil wipes the first off. Changing weapons leaves the oil
  on the blade it was laid on.
- Five of each are carried. They lie in the enemies' purses by what the creature is (section 7), and Dr. Morgan, Curtis Whateley and the others sell them.
- On the blade: a wet sheen in the oil's colour that thins as it wears off, and drips; phosphorus smokes and glows, rime whitens it.

## 5. Holds: a grab that takes hold

**In play** (`src/data/grips.ts`, `src/systems/grapple.ts`). A grab that lands no longer strikes and lets go. It takes him:

1. **Caught.** Over eight frames he is drawn to where the grabber holds him (its own place for each blow) and turned as it holds him. The first hurt lands at once.
2. **Held.** The rest of the blow's damage comes in two or three hurts as it worries, throttles, crushes or feeds, each seen coming in its body. Every press of light, heavy, roll, guard or
   parry is a wrench at the grip; holding roll wrenches by itself, more slowly, for whoever cannot hammer buttons. A lesser enemy's grip breaks after about eight, a greater one's eleven, a
   boss's thirteen. Nobody else's blow lands on him while he is held.
3. **Out.** Torn free, he drives off it and it reels back from him, open to a blow (a boss only recovers). Let go at the end, he is flung, dropped or spat out as the blow has it, and rises
   from the ground. From either, nothing touches him until he stands and may act.
- In all, a grab held to its end costs a quarter more than it did, and one torn free at once costs little more than half.
- A companion or an ally who staggers the grabber frees him. If the grabber falls, he is dropped.

**In the picture.** Both bodies are posed for it, on every grab:
- **He** has a way of being held for each kind of grip, made as his other movements are (`tools/player/clips/held.py`): `throat`, `clasp`, `borne`, `wrapped`, `engulfed`, `pinned`,
  `clung`, `shoulder`; and ways out of it: `tear`, `kickoff`, `flung`, `dropped`.
- **The creature** keeps its own grab, already made: the part after its hands close, in which it worries what it holds, is held in play, back and forth on an ease and never twice at the same
  pace, and its hurts are its body's own jerks. Over it a layer (`render/models/modelGrip.ts`) brings the hands, nippers, tendrils or jaws that struck (found by `modelStrikers.ts`) onto the
  places on his body they hold, by bending the limb's own joints, so that a palm lies on a shoulder and not beside it.
- His own hands go to what holds him: to the wrists at his throat, against the breast that crushes him.

| Kind | Which |
|---|---|
| `throat` | Keziah's throttle, the Black Man's, Charles's poison, the Martense's kin at Ulthar, the hybrid's |
| `clasp` | the corpse, the Deep One, the mummy, Lilith, Hydra, the Outsider, the star-spawn, Rhan-Tegoth, the Yekubian, the bog-wraith, the Haunter |
| `borne` (off the ground) | the Mi-Go, the night-gaunt, the Whisperer, Cthulhu, the Colossus, the Gug, the Yithian, Nyarlathotep, Wilbur |
| `wrapped` | the shoggoths' pods, the polyps, the gorgon's hair, the rope of Martin's Beach, the pit, the Dunwich Horror |
| `engulfed` | the being from beyond, the unnamable, the spawn of Tsathoggua, the shunned house |
| `pinned` (on his back) | the troglodyte, the beast in the cave |
| `clung` (it climbs him) | Brown Jenkin |
| `shoulder` | the ym-bhi, Dr. Muñoz, Ephraim Waite, Keziah's fling |

## 6. The enemies' damage

- **What it should cost.** A lesser enemy met alone: the masher a fifth to a half of a bar, the learner a tenth to a third, the adept up to a fifth. Three together are what they were at their
  mildest and never worse than one can come through: most of what a crowd costs is its number, so the blows' rise is met by what they now pause between them.
- **By the tale.** What the tales call deadly rises most (ghasts, moon-beasts, the man-lizards of Eryx, serpent folk, Martenses, the beast in the cave: +50 to +90%); what they call wretched
  rises least (the worshippers, the troglodytes, the reanimated in the university: +10 to +30%). Vermin stay vermin, but a bite now carries something.
- The bands are written into REBALANCE.md and held by `tests/bandsFoes`.

## 7. The purses

Each purse of docs/LOOT.md gives up a part of its lamp oil, rounds and salts for the oil that belongs to who carries it.

## 8. The land

See LEVEL_DESIGN.md, "The open ground".
