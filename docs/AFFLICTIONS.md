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

## 2. The five afflictions, and their gauge

The author, 2027-01-02 (with a picture of the reanimated corpse's hold):

> "Eliminate all low-quality artifacts, such as the green dithering in the second image of the top row. Implement a bleeding status effect and corresponding visual effects for the investigator,
> triggered by attacks such as zombie bites, claws, and slashes, etc. Apply the same mechanics to enemies; bleeding should be induced by sharp weapons, with varying probabilities based on the
> weapon type. Multiple status effects may be active simultaneously, provided they are not mutually exclusive (e.g., burning and freezing). The effect should function via a filling gauge, similar
> to the system in Elden Ring, which triggers the effect once full, or depletes beforehand while not enough attacks have been made with the corresponding status effect."

and, the same day: "research on how the status effect gauge works in Elden ring and apply it".

**What Elden Ring does, and what of it stands here.** Read on 2027-01-02: the two wikis' pages on [status effects](https://eldenring.wiki.gg/wiki/Status_Effects) and
[resistance correction](https://eldenring.wiki.gg/wiki/Resistance_Correction), [blood loss](https://eldenring.wiki.gg/wiki/Blood_Loss), [hemorrhage](https://eldenring.wiki.fextralife.com/Bleed) and
[frostbite](https://eldenring.wiki.fextralife.com/Frostbite); for the decay a calculator's page ([statusttp.xyz](https://www.statusttp.xyz/)) and a
[thread of players](https://steamcommunity.com/app/1245620/discussions/0/4406291330031201933/), which are weaker sources.

| In Elden Ring | Here (`src/data/afflictions.ts`) |
|---|---|
| Every hit that carries an effect adds fixed points to that effect's own gauge; nothing is left to chance | the same for every enemy's blow and for an oil on the blade. **Otherwise only where the author asked for it:** a bare blade opens a wound by chance, by the weapon (below) |
| Full, the effect happens and the gauge is empty again | the same |
| Not hit by it, the gauge runs off, slowly (about 5 a second, by the calculator; no page gives a wait before it) | 5 a second, three quarters of a second after the last touch (`fade`, `calm`). Before: 4 s of nothing, then 12 a second |
| The player's gauge is as long as their resistance, which grows with their level and attributes (about 90 at the start, 150 late), and the bar on the screen is longer for it | 100, and 1 more for each level of the attribute that withstands it and a quarter for any: Vigour for poison and fire, Endurance for bleeding and cold, Resolve (8 a level) for delirium (`GRIT`, `fullOf`). 100 at first, about 150 grown; the bar is drawn as much longer |
| An enemy's resistance rises every time the effect has happened to it, for that effect alone | `HARDENS`: a lesser enemy's gauge holds 1.21, 1.49, 1.91, 2.89 times the first, a greater's 1.28, 1.7, 2.68, 4, a boss's 1.31, 2.23, 3.67 (the shares of the wiki's own rows; its last steps are cut down, for our enemies' gauges are short). Before: bosses only, 1.4 each time |
| Bleeding can be built up again at once; frostbite and poison not before they have ended | the same: `again` |
| Bleeding takes 15% of the health of a player or a common enemy at once (and 100), a boss 10.5%, and staggers the smaller ones | 10% of his at once, and then the open wound, which is this game's own: 0.6% a second for 6 s, twice that while he runs. 12% of a lesser enemy's (greater 9%, boss 3%), and all but a boss flinch. He does not: to be taken out of his own hands by a tally is not fair play |
| Fire ends frostbite | each puts the other out |

One set of rules for both sides (`src/systems/afflictions.ts`). A blow that carries one **loads** it; its gauge full, it **takes hold**. A blow that is dodged, parried or stopped by a guard loads
nothing, so skill is the first answer to all five. Each has its own gauge, so that several fill, and hold, at once.

| | On the investigator | What ends it | On an enemy |
|---|---|---|---|
| **Bleeding** | 10% of his health at once, then 0.6% a second for 6 s, twice that while he runs or rolls: a torn wound does not close on a man who runs. Cut again meanwhile, it can burst again | **Reagent**; standing still closes it half as fast again | a burst: 12% of its health (a greater one 9%, a boss 3%), and it flinches (not a boss) |
| **Poison** | 0.8% a second for 22 s | **Reagent** | 20% of its health over 12 s (greater 15%, a boss 4%) |
| **Burning** | 2.6% a second for 5 s | **Reagent**; three rolls, each of which takes three tenths of it; water at once, the rain soon | 14% over 5 s (greater 10%, a boss 3%), and it flinches as it catches |
| **Freezing** | 4% at once; for 10 s his breath comes back at 60% and he goes at 88% of his pace | **Reagent**; any flame: burning, burning oil on the ground, a fire or a lamp he stands by, in two seconds or so | 5% at once (a boss 1.5%); for 9 s it goes at 70% of its pace and takes 15% more from every blow (a boss: 8% more, and its pace is its own) |
| **Delirium** | 12 sanity at once, 1.1 a second for 8 s, and the world swims | Laudanum | it reels, open to a critical blow, for as long as a parry leaves it open (a boss: a third of its stance is gone) |

- **One dose, one draught** (2027-01-02, the author: "all status effects, with the exception of the sanity effect, may be resolved through reagent consumption; the sanity status may be restored by
  consuming laudanum in the standard manner"; `REMEDY`). A dose of Reagent ends bleeding, poison, fire and frost together, empties their gauges and mends as much as ever; it also turns back the stone that
  Ghatanothoa's sight lays on him. Laudanum ends delirium, beside all it did. The rest (a roll, water, a flame, a walk) costs no dose. Before that day a dose cured only the wound and the poison, and healed half as
  much where it had a poison to burn out.
- Burning and freezing put each other out, on either side. No other two shut each other out.
- All but delirium can kill, on either side (of freezing, only what it takes at once): whoever dealt it has the kill (and the player the Echoes).
- **The gauge on the screen** (`src/ui/ailSigns.ts`). In the middle column over the notices, a row for each that has touched him, faint while there is next to nothing in it: its sign in a well of glass and a glass beside it, each filled by its own matter (docs/HUD.md),
  blow by blow, running off between them. Full, it takes hold as that matter does, its name stands beside it for two seconds and a half, its sign is lit and the gauge burns down as the affliction runs its course. While he
  bleeds the gauge fills anew, bright, over the dark of what is left of the wound. What only a horror lays on him (its gaze, stone) has the same gauge. Beside an enemy's line of life, a horror's name and a
  companion's instruments: the sign alone, filling from its foot, with a line under it. What ends one (a dose, a flame, the rain) runs it empty before the eyes,
  and then it fades and the gauges under it close up. What answers an affliction is said as a notice the first three times; that the cold creeps in, and that nothing catches in the rain, twice.
- **On the bodies.** Drops that fall and lie, a green sweat, flames, rime and breath, a shiver of the outline (`render/ailShown.ts`, `render/ailFx.ts`, `data/ailLook.ts`). On a creature that is a model the
  fire stands on the skin itself, in nine to thirty places by its size, more of them high than low: each catches, burns for a second or so and dies down, and another has caught elsewhere
  (`AIL_FX.burn.skin`, the places of `models/modelPlaces.ts`, as petrol's light has them). What burned chars in patches, and glows in the char as coals do (`shaders/ailed.ts`).
  What bleeds bleeds from wounds (`ailWounds` there): each opens at its own share of the gauge, soaks what is about it and sends two threads down, of the creature's own blood, along the body however it bulges.
  The things he carries do not bleed.

**One logic: as strong as it looks, and the place has its say** (2027-01-02, the author: "Ensure that the visual effects of status conditions scale smoothly in proportion to the gauge, reaching full intensity at completion and
remaining nearly imperceptible at low levels; transitions during reagent-based remediation should also be visually seamless. Furthermore, the underlying logic must be consistent: for instance, rolling while burning should
incrementally reduce the effect per roll; burning conditions should be inapplicable during rain (with the exception of oil, which ignites but cannot increase the gauge); the freeze gauge should fill gradually and continuously while
traversing snowy regions; the freeze condition should dissipate when standing near a fire; and bleeding or poisoning should escalate rapidly when triggered by relevant traps. Additional context-specific mechanics should follow
similar logical principles.").

*What is seen.* One number for each affliction on a body, 0 to 1 (`ailTarget`): while the gauge fills, its share of the whole to the power 1.9 (a quarter full 7 in 100, half full 27, three quarters 58, full 1), and while it holds,
what is left of it. Everything that draws it goes by that number and by nothing else: the skin, how many flames stand on it and how tall, the drops, the vapour, the breath, the light, the picture's own swimming. There is no step in
it: at the moment the gauge is full the body already looks so, and what marks that moment is the burst. Steam, smoke and melt-water come off by how fast it is going, not in a puff at the end.

*What it does.* While one holds, its hurt and its hindrance wane with what is left of it (`WANES`, `forceOf`): a fire that has been half beaten out burns half as hard, a limb half thawed is half as slow. The numbers in the table
above are the means over its whole course, so that a whole course takes what it took before.

*A dose* ends it at once in the rules (he bought that with a dose), and to the eye it goes in about a second and a half: the look sinks along one curve, the gauge on the screen runs empty and then fades, and the gauges under it close up.

| | Fills it, or makes it worse | Keeps it off, or ends it sooner |
|---|---|---|
| **Burning** | | **Each roll takes three tenths of its whole course off it**, and as much of a half-filled gauge: the third puts it out. On snow, mud, sand or in shallows a roll takes nearly half. **Rain: nothing catches.** Oil still burns on the ground and in the lantern and still sears what stands in it, but fills no gauge; whoever walks burning into the rain is out in a second and a half. Water: at once. A touch of cold |
| **Freezing** | **The cold of the place**: on the snow of the Mountains of Madness and the Cloud Summit, and in Dr. Muñoz's rooms, his gauge fills by itself, slowly and without a pause; faster in driven snow and in water | **A fire or a lamp** he stands by: the gauge runs empty, and what had hold of him thaws in two seconds or so, sooner the nearer he stands. Running keeps half of the cold out; petrol in the lantern, which burns hot, two thirds. A touch of fire |
| **Bleeding** | Running, rolling. **A trap's spikes and blades**, and the harpoons of Red Hook, nearly fill the gauge at one stroke | Standing still: it closes half as fast again |
| **Poison** | **A trap's darts and gas** (not Red Hook's harpoons): two darts, or two seconds | |
| **Delirium** | The music that comes down the Rue d'Auseil in waves, where elsewhere the sea's cold would (`TRAP_MATTERS`) | The light of a lamp or a fire: what has loaded runs off four times as fast |

What is native to a cold place is used to it: the place fills no enemy's gauge. All else in the table holds for enemies too: rain keeps them from burning, a fire thaws them.

**Your own fire** (2027-01-02, the author: "of course the new searing lantern oil and the throwing oil should inflict burn gauge fill-up to enemies as well, but stepping into your own thrown oil puddle will also does the same
now to the investigator too").

| | Fills the gauge of fire by | So |
|---|---|---|
| Petrol in the lantern (`LANTERN_OILS.petrol.sear`) | 6 every half second, a horror's half as often | an ordinary enemy takes fire after eight or nine seconds in the light, one frail to fire sooner; a horror about once in a flask's forty seconds |
| A thrown flask, where it bursts (`data/moves.ts`) | 34 | |
| The puddle it leaves | 11 a tick, the green one's 12 and the violet one's 14; the violet one's second burst 34 | an enemy that stands in it burns within a few seconds |
| **The same puddle, to him and to a companion** (`systems/hazards.ts`) | the same | he loses no health to the fire under his feet until his gauge is full; then he burns as by any other. To cross it is nothing, to fight in it is not. A roll carries him through, and a dose of Reagent keeps it from him while it works |

Until that day the fire he threw spared him (playtest round 12).

**The edge of a weapon opens wounds** (`src/systems/edgeWounds.ts`, `wound` in `src/data/weapons.ts`), on whatever bleeds, oil or no oil:

| | A light blow opens one | and fills | A heavy blow | Why |
|---|---|---|---|---|
| The straight razor | 45 in 100 | 30 | 68 in 100, 41 | nothing is keener: shallow, and everywhere |
| Obed Marsh's cutlass | 35 | 36 | 53, 49 | a curved edge draws as it cuts |
| The woodsman's axe | 30 | 46 | 45, 62 | it crushes as often as it opens; what it opens is wide |
| The sword-cane | 25 | 34 | 38, 46 | a slim blade, made to be hidden and not to hew |
| Zamacona's espada | 20 | 34 | 30, 46 | a narrow hole, that closes on itself |

A critical strike, and a blow into a back turned to it, always open one. Chance is the stream that deals the critical strikes. The Arms page gives each weapon's figures.

**Which blow carries which** stands in one table, `src/data/blowAfflictions.ts`, each from what the blow is: teeth, talons, nippers and blades bleed; venom, spores, ichor and
tomb-dust poison; torches, lanterns, lightning and lava burn; ice, rime, the deep sea and the polyps' wind freeze; songs, stares, flutes and thoughts bring delirium. Fists, hooves,
paws and falling bodies carry nothing: they only hurt. A pool or a cloud loads a little at every tick, so to walk through is nothing and to stand in it is not.

**The horrors** (2027-01-02, the author: "make sure all bosses can inflict status effects (by fitting attacks) as well as be affected by them, with lore accurate resistances and weaknesses to some, all, or none"). Every one of
them has three blows or more that carry something (the Voice in the Tomb, which has two, by both), by what the blow is in its tale, and none is beyond all five itself; `tests/afflictions.test.ts` holds both. What only crushes, flings or falls stays plain hurt. The number behind an
effect is how many of its blows carry it, of all it has.

| | Its blows bring | of | Frail | Hardy | Immune |
|---|---|---|---|---|---|
| Elder Shoggoth | bleeding 2, poison 1, delirium 1 | 10 | fire | cold, poison | bleeding |
| Polyp Swarm | cold 4 | 7 | fire | cold | bleeding, poison |
| The Colour Out of Space | fire 7 | 9 | — | cold | bleeding, poison, fire, delirium |
| Wilbur Whateley | bleeding 3, delirium 2, fire 1 | 9 | — | delirium | — |
| The Dunwich Horror | delirium 1, poison 1, bleeding 1 | 9 | — | bleeding, poison, cold | delirium |
| Keziah Mason | bleeding 3, delirium 2 | 9 | bleeding | delirium | — |
| Brown Jenkin | bleeding 6 | 7 | poison, fire | delirium | — |
| The Black Man | delirium 3 | 7 | — | bleeding, poison | fire, delirium |
| The Thing in Curwen's Pits | bleeding 2, delirium 1 | 3 | fire | poison, bleeding | — |
| The Voice in the Tomb | poison 1, delirium 1 | 2 | — | poison, delirium | bleeding |
| Joseph Curwen | fire 3, delirium 2, poison 1 | 13 | fire | delirium, cold | poison |
| Simon Orne | bleeding 4, fire 3, poison 1 | 10 | bleeding | poison, delirium | — |
| Edward Hutchinson | fire 3, bleeding 1 | 9 | fire | cold, delirium, poison | — |
| Ephraim Waite | delirium 2, bleeding 2, fire 1 | 10 | fire | delirium | poison |
| The Haunter of the Dark | fire 2, poison 1, delirium 1 | 7 | fire | cold, poison | delirium |
| The Whisperer in Akeley's Chair | delirium 3, poison 1 | 7 | fire | delirium | cold |
| The Hound | bleeding 7, delirium 1 | 10 | — | poison, cold | delirium |
| The Unnamable | bleeding 2, delirium 1, cold 1 | 7 | fire | bleeding, poison | — |
| The Shunned House Entity | poison 3, fire 1 | 7 | fire | poison, cold | bleeding |
| Lilith | bleeding 4, delirium 2, cold 1 | 11 | bleeding | delirium, fire | poison |
| The Thing Beyond Erich Zann's Window | delirium 5, cold 1 | 9 | — | cold, fire | bleeding, poison, delirium |
| High Priest Not to Be Described | delirium 3 | 8 | — | cold, delirium | — |
| The Colossus Beneath the Pyramids | bleeding 3, poison 1 | 10 | — | fire, poison, bleeding | — |
| The Horror at Martin's Beach | cold 3, delirium 2 | 7 | fire | cold, poison | — |
| Dr. Muñoz | cold 3, poison 1 | 5 | fire | bleeding | cold, poison |
| Charles le Sorcier | poison 4, delirium 1 | 5 | fire | — | poison |
| The Gorgon of Medusa's Coil | poison 4, delirium 1 | 8 | bleeding | delirium, fire | poison |
| Hypnos | delirium 4 | 11 | — | cold, bleeding | delirium |
| The Outsider | bleeding 3, delirium 1 | 8 | fire | bleeding, poison | cold |
| The Terrible Old Man | bleeding 3, delirium 1 | 8 | cold | poison, delirium | — |
| Zkauba the Wizard | fire 2, bleeding 1 | 6 | cold | delirium | — |
| Cthulhu | bleeding 3, cold 2, delirium 1 | 11 | — | bleeding, poison, cold | delirium |
| Father Dagon | cold 3, delirium 1 | 7 | fire | cold, poison | — |
| Mother Hydra | bleeding 2, poison 1, cold 1 | 10 | fire | cold, poison | — |
| Hastur | delirium 3, cold 1, fire 1 | 10 | — | fire, bleeding | delirium, cold |
| Tsathoggua | poison 3, delirium 1 | 11 | fire | poison, cold | — |
| Ghatanothoa | delirium 2, fire 2 | 8 | — | poison, bleeding | fire, delirium |
| Rhan-Tegoth | bleeding 6, delirium 1 | 9 | fire | poison, bleeding | cold |
| Yig | poison 5 | 9 | cold | — | poison |
| Bokrug | cold 3, bleeding 1 | 7 | fire | cold | — |
| Nug | poison 2, bleeding 1, delirium 1 | 9 | fire | poison | delirium |
| Yeb | fire 3, poison 1 | 8 | — | fire, poison | delirium |
| The Great Ones | delirium 2, fire 1, cold 1 | 7 | — | cold, fire | poison |
| Azathoth | delirium 4, fire 2 | 15 | — | bleeding, poison, cold | fire, delirium |
| The Daemon Pipers | delirium 7 | 9 | — | cold, poison | delirium |
| The Other Gods | cold 2, delirium 1 | 9 | — | bleeding, poison | cold, delirium |
| Yog-Sothoth | fire 4, delirium 3 | 13 | — | fire, cold | bleeding, poison, delirium |
| 'Umr at-Tawil | cold 2, delirium 1 | 8 | — | fire, poison | cold, delirium |
| The Ancient Ones | delirium 3 | 6 | — | poison, cold | delirium |
| Shub-Niggurath | poison 2, bleeding 1, delirium 1 | 12 | fire | poison, bleeding | delirium |
| Nyarlathotep | fire 3, delirium 3 | 12 | — | bleeding, poison, cold, fire | delirium |

## 3. Strengths and weaknesses

One sheet for everything that lives, `src/data/affinities.ts`, with the words of the tale beside each line. It holds:

- `weak` and `resist`: kinds of damage. What it is weak to hurts it 1.25 times; what it resists, 0.8. Both now count in every blow (`systems/combat.ts`), not only for silver and flasks.
- `frail`, `hardy`, `immune`: afflictions. Frail: two thirds of the load, and a quarter more from it. Hardy: 1.6 times the load, and a quarter less. Immune: it never takes hold.
- **The weapons have kinds.** The sword-cane's cuts slash and its lunge thrusts; razor and cutlass slash; the rapier thrusts; the fire axe both slashes and crushes, and a blow of two
  kinds counts as the better. The revolver is shot, or silver.
- Some have neither. A thing of plain flesh is plain flesh.
- The bestiary shows all of it once the creature's page is known, as it showed weak and resist.

## 4. Weapon oils

Five, one for each affliction, rubbed along the blade with a cloth. For a minute every blow of the weapon fills its affliction's gauge by nine tenths of the frames the blow takes before the next
may follow (`COATING.load`): about 20 for the sword-cane's light blow and twice that for its heavy one, less a blow and more often for a razor, more and seldom for an axe, so that all load alike in
the same time. A critical strike carries it half as deep again. An ordinary enemy is taken at about the fifth light blow of the cane or the cutlass (the axe's fourth, the razor's eighth), sooner if it is frail to it, and each time it has been, its gauge is longer (section 2). What the
bare edge opens by itself comes on top, and goes into the same gauge as Leech Oil does.

| | What it is | From |
|---|---|---|
| **Leech Oil** | an apothecary's oil in which leeches were steeped: blood it touches does not close | medicine of the day (hirudin, 1884) |
| **Oil of Aconite** | wolfsbane root in oil; one drop on the tongue numbs it | the same |
| **Phosphorus Oil** | *oleum phosphoratum*: it glows in the dark and takes fire where it is rubbed | the same |
| **Rime Oil** | the brine of Dr. Muñoz's cooling engine, thickened: the cloth freezes to the bottle | *Cool Air* |
| **Moon-Tree Oil** | pressed from the haunted tree whose sap the zoogs ferment | *The Dream-Quest of Unknown Kadath* |

- They are chosen as the lantern's are, with one key for the next one carried and another to lay it on: `H` for the next, `N` to apply; on a pad, holding down on the cross for the next and holding
  left to apply, beside the lantern's up and right (`PAD_HELD` in `core/input.ts`).
- Nothing of it stands on the HUD (the author's word on the lantern's: "it clutters the clean look"). What is chosen, and why a press did nothing, is said once as a notice (`src/ui/coatWords.ts`);
  what is on the blade, and how much is left of it, is seen on the blade.
- Applying takes a second and a sixth, walking slowly; a blow that lands before the cloth has run the blade keeps the oil. A second oil wipes the first off. Changing weapons leaves the oil
  on the blade it was laid on.
- Five of each are carried. They lie in the enemies' purses by what the creature is (section 7), and Dr. Morgan, Curtis Whateley and the others sell them.
- On the blade (`render/bladeCoat.ts`, `render/shaders/ailed.ts`): a thin stain in the oil's colour, through which the steel is still seen, with runs and beads in it where it stands thick. It follows
  the cloth along the steel, thins into streaks over its minute and flickers in its last ten seconds; it drips from the point. Phosphorus smokes and glows and burns along a blow, rime stands on the steel in needles and lets cold fall, moon-tree sap has motes about it. A blow that lands
  throws some of it off, and the track of a swing takes its colour.

## 5. Holds: a grab that takes hold

**In play** (`src/data/grips.ts`, `src/systems/grapple.ts`). A grab that lands no longer strikes and lets go. It takes him:

1. **Caught.** Over eight frames he is drawn to where the grabber holds him (its own place for each blow) and turned as it holds him. The first hurt lands at once.
2. **Held.** The rest of the blow's damage comes in two more hurts as it worries, throttles, crushes or feeds, each seen coming in its body. Every press of light, heavy, roll, guard or
   parry is a wrench at the grip; holding roll wrenches by itself, more slowly, for whoever cannot hammer buttons. A lesser enemy's grip breaks after eight, a greater one's eleven, a
   boss's twelve. The buttons, and how far the grip is worked loose, stand in the middle column while it lasts (`src/ui/holdSign.ts`). Nobody else's blow lands on him while he is held.
3. **Out.** Torn free, he drives off it and it reels back from him, open to a blow (a boss only recovers). Let go at the end, he is flung, dropped or spat out as the blow has it, clear of the body that held him
   (from under one that had him pinned he is flung free first), and rises from the ground facing it. From either, nothing touches him until he stands and may act.
- In all, a grab held to its end costs a quarter more than it did, and one torn free at once costs little more than half. A boss's costs two fifths more held to its end, and most of that in
  its first second and a half: while it has him it strikes nobody, so a gentle grip was a rest for whoever never dodges, and he won one fight in six by it (2027-01-02). It bites harder now and is
  sooner over; whoever wrenches free at once pays about three fifths of what the blow cost before there were holds, and whoever is still held after a second and a half, a little more than all of it.
- A hold ends by itself, with nobody hurt by it, when the two are carried apart: by a journey from stone to stone, a gate, or a companion set down beside the host (`HOLD.parts`). Whoever has his hands full strikes and takes nobody else.
- **A grab is rare, and never comes one upon another** (2027-01-02, the author: "Make sure the grabs don't happen frequently, because it will be frustrating especially in larger groups when every enemy does their grab once after
  another..."; `src/systems/grabTurns.ts`, `GRASP`). Once anyone has tried one, nobody tries another for 24 to 38 seconds (after a horror's, 18 to 28); after one that held, for 50 to 75 (34 to 50). The clock is his, and a grab is never the first blow of a fight. It runs
  the longer the more they are: by a third for each beyond the first, to 2.2 times at the most. Whose turn it is not chooses another of its blows, and nobody stands waiting. In two minutes of fight without end, against a player
  who is learning:

  | | Grabs tried a minute | that held | Of his time, held |
  |---|---|---|---|
  | an ordinary enemy alone | 5.53 → 1.22 | 1.81 → 0.39 | 6.5% → 1.4% |
  | three together | 8.50 → 0.92 | 2.06 → 0.31 | 7.8% → 1.1% |
  | five together | 9.06 → 0.72 | 2.53 → 0.17 | 9.8% → 0.7% |
  | a horror | 3.92 → 1.08 | 1.90 → 0.54 | 8.5% → 2.4% |

  In a pack one grab used to follow another at once; the least gap is about 46 seconds now.
- A companion or an ally who staggers the grabber frees him. If the grabber falls, he is dropped.

**In the picture.** Both bodies are posed for it, on every grab:
- **He** has a way of being held for each kind of grip, made as his other movements are (`tools/player/clips/held.py`): `throat`, `clasp`, `borne`, `wrapped`, `engulfed`, `pinned`,
  `clung`, `shoulder`; and ways out of it: `tear`, `kickoff`, `flung`, `dropped`.
- **The creature** keeps its own grab, already made: the part after its hands close, in which it worries what it holds, is held in play, back and forth on an ease and never twice at the same
  pace, and its hurts are its body's own jerks. Over it a layer (`render/models/modelGrip.ts`) brings the hands, nippers, tendrils or jaws that `data/grips.ts` names onto the places on his body they
  hold, by bending the limb's own joints, and where the arms alone fall short, by bending the trunk over him. A hand is laid palm to him with its fingers closed round what it holds
  (`render/models/gripHand.ts`), within what a wrist can do; a pincer or a paw keeps the facing its clip gave it. No track of a blow is drawn while it has him.
- **A palm lies flat because the arm gives for it** (`render/models/wristEase.ts`). Its clip knows nothing of where on him a hand comes to lie, and bent there alone it stood on its edge, up to 78 degrees off, with the
  wrist at its end. So the hand is turned in its place until its fingers point where its forearm does, and the elbow is swung about the line from the shoulder to the hand, each as little as will do. Once it has hold it
  stays as it lies, and each picture goes on from the last, so that no elbow is on one side now and on the other then. Which way a palm looks is read off the model by its thumb where the model's own point lies on the
  knuckles: the hybrid had throttled him with the backs of its hands. `tests/gripHands.test.ts` holds all of it over every hold: the hands on him, the palms to him, the wrists within what they do, and no jump.
- **What winds about him goes all the way round** (2027-01-02, `render/heldCoil.ts`, `HOLD_COILS` in `data/holdTuning.ts`). The Gorgon's braids and the rope of Martin's Beach lay on his side with their ends and went no
  further: a strand with eight joints cannot go round a man's ribs. From where it lies on him a coil goes on now, as thick as it at first and thinner as it goes, behind his back and round, closer as he is hurt and wider as he
  wrenches; it runs round him in a third of a second as it takes him, and back off him, slack, as he comes free. Between its maker and him a strand hangs or rears in one even curve (`arcs`, `data/grips.ts`): it had been bent as an
  arm is, with an elbow in it.
- **A horror as tall as a house keeps its hands on him.** After each blow such a one bows its head within his reach, and that bow was laid over its grab while it still had him: Cthulhu's claws were as much as six metres from
  where he hung, Mother Hydra's and the Colossus's off him too. It bows when it has let him go (`systems/hurt.ts`).
- **He is drawn as high as he is lifted** (`render/heldTie.ts`): the ball by which his body was looked for had stayed on the ground, and close by, he was not drawn at all in the claws of whatever had him five metres up.
- **The camera shows what has him** (`systems/heldView.ts`, `HOLD.view`). One of about his own height has him by the throat or the shoulders, and from three metres behind him his back hid all of it (and from behind the other, its back
  or its wings): the lens steps to one side of the two, between 50 and 80 degrees off the line from him to it (55 with the Haunter, `Grip.beside`: its wings reach as far as the lens, and farther round they were all there was to see), locked on or not, and within that the hand turns it. **From a giant it stands clear**: the lens hangs three metres behind him, and three metres behind one whom Cthulhu or the Colossus has picked up is the inside of Cthulhu or the
  Colossus. It rises with him, draws back by how tall that one is (nothing up to 2.5 m, 2 m more from 6.5 m on) and swings round until it looks past him at what has him; within about 55 degrees to either side the hand still turns it. Between the two
  heights it is something of each. The lens is also kept out of whatever water lies there (`CAMERA.overWater`): locked on to so tall a horror it hangs as low as it goes, which in Mother Hydra's flood was under the surface, and all that stood above was seen through the sheet.
- **Its doubles go while it has him** (`systems/realityTricks.ts`, the `decoys` of the Polyp Swarm, the Black Man and Nyarlathotep): two more of it in the picture hid whose hands he was in. The next comes six seconds after it has let
  go of him at the soonest. And bodies one sees through are laid one after another, the farthest first (`render/halfSeen.ts`): all at once, a double that was only coming into view, next to invisible, put out the true one behind it, and he hung in the air in nothing.
- **Hands that are hardly to be seen before they close are warned of by the air** (`Grip.unseen`, `render/airDrawnIn.ts`, `AIR_IN` in `data/fxMatter.ts`): the polyps' tips have always said so ("roll as the shimmer tightens", "the moment the air moves near you"). For half a second before, the dust lifts off the ground
  round the place where the arms will close and is drawn in to it, turning, thicker to the last: the ground's own dust, in the lantern's light, and not a light of the creature's.
- What is not built to reach him goes to him: it bends over him (`stoops`), he is bowed toward it where it is half his height (`bows`), or it is carried by its own grip, as Brown Jenkin is on his coat (`clings`).
- Where its hands are, frame by frame, is read off the models (`tools/grip_paths.mjs`, `data/gripPaths.ts`), so that he is held where they are and goes with them.
- His own hands go to what holds him: to the wrists at his throat, against the breast that crushes him.

| Kind | Which |
|---|---|
| `throat` | Keziah's throttle, the Black Man's two, Charles le Sorcier's poison, the hybrid's |
| `clasp` | the corpse, the Deep One, the mummy, Lilith, the Outsider, Rhan-Tegoth, the Yekubian, the bog-wraith, the Haunter, the beast in the cave |
| `borne` (off the ground) | the Mi-Go, the night-gaunt, the Whisperer, Cthulhu, the Gug's two, the Yithian, Nyarlathotep, Wilbur, Mother Hydra |
| `wrapped` | the shoggoths' two, the polyps' two, the star-spawn, the gorgon's hair, the rope of Martin's Beach, the pit, the Dunwich Horror |
| `engulfed` | the being from beyond, the unnamable, the spawn of Tsathoggua, the shunned house |
| `pinned` (on his back) | the troglodyte, the Colossus |
| `clung` (it climbs him) | Brown Jenkin |
| `shoulder` | the ym-bhi, Dr. Muñoz, Ephraim Waite, Keziah's fling |

## 6. The enemies' damage

REBALANCE.md, "The land's rebalance", has it whole: each creature's damage by its tale, the last frames of a wind-up that a light blow no longer breaks (`data/foeNerve.ts`), and the pause that a pack
keeps between its blows, so that one alone is something to watch, and each of three strikes less often than it would alone. Its bands are held by `tests/bandsFoes.test.ts`.

## 7. The purses

Each purse of docs/LOOT.md gives up a part of its lamp oil, rounds and salts for the oil that belongs to who carries it: in a hundred of what it holds, the pockets of men have five each of aconite and phosphorus and four of Leech Oil,
the dead six of Leech Oil and five of phosphorus, the sea five each of Leech Oil and rime, the dens seven of aconite, the dream ten of the moon-tree, those that know six of rime. Every purse has a little of each. A journey in which every
ordinary foe falls once leaves about thirty of each (`node tools/foe_loot.mjs`, 2027-01-02: Leech 28, rime 29, aconite 30, phosphorus 33, moon-tree 35), beside 67 flasks of lamp oil: one greater foe in ten leaves a bottle, and
one lesser in twenty-two or so, so that an oil is something to keep for a fight that wants it, and never something to farm for.

## 8. The land

See LEVEL_DESIGN.md, "The open ground".
