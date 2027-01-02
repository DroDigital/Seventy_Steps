# What the foes leave (2026-12-28)

Asked: "Implement a diverse range of loot drops from standard enemies, including reagents, laudanum, oil flasks, salts, shards, and star
stones, and more. Establish a primary probability threshold to determine if a drop occurs, followed by secondary probabilities to define the
specific item(s) dropped."

Until now an ordinary foe paid Echoes and nothing else. A run through a dungeon only ever emptied the pockets: every dose, flask and round
spent was gone until the next sign, box or merchant. Now what is killed may leave something on the ground, and what it leaves says what it was.

## The two rolls

1. **Does it leave anything?** The primary threshold, by the foe's rank (`LOOT.chance`, `src/data/foeLoot.ts`): vermin 10 %, a lesser foe 25 %,
   a greater one 50 %. A die is thrown against it at each kill that pays Echoes.
   - *Mercy.* Each kill that leaves nothing adds 3 points to the next one's threshold, 15 at most; anything left takes them away again. It
     only shortens the long dry runs: the chance is never below what the table says.
   - A foe that wears its eldritch body (it does while the mind fails) is likelier by a quarter: the fight was worse.
2. **What does it leave?** The secondary weights, by whose purse it is (`PURSES`): eight purses of twenty-three things, each row summing to 100.
   A second thing, never the same as the first, comes with it one time in seven from a lesser foe and one in three from a greater.

A pocket that is full never wastes a drop: what cannot be carried (counting what already lies on the ground) is drawn again among the common
things there is room for, and when there is room for none it is gold. It is never drawn again into a rarer thing.

Who leaves nothing: bosses and what stands in a boss's fight, their summons and decoys, phantoms, friends, the console's showcase creatures,
and whatever died of a trap or a fall, by the rule that already decides Echoes (a bounty, and the investigator's hand in it).

## The twenty-three things

| Thing | What it is worth |
|---|---|
| Dose of West's Reagent | one more shot, up to the most he holds |
| Laudanum | one more draught |
| Flask of lamp oil | one more to throw |
| Muriate of copper, verdigris, permanganate of potash | one paper of the salt for the oil |
| Leech oil, aconite oil, phosphorus oil, refrigerant brine, moon-tree oil | one bottle of a weapon oil (2026-12-29, docs/AFFLICTIONS.md §4), 5 of each at most |
| Oil for the lantern: olibanum, petrol, sanctuary, Kingsport's river, Ibn Ghazi's, Dothur's (2026-12-28) | one flask, by whose tale it is: docs/LANTERN.md |
| Loose cartridges | 2 to 3 from a lesser foe, 3 to 5 from a greater |
| Strange gold | Echoes, about what the foe itself paid again; half that when it comes only because the pockets were full |
| Ruby of the black galleys | the same, of the dream's own (The Dream-Quest: the great rubies the turbaned merchants pay in) |
| Torn leaf | a page of a forbidden book: 1 Insight |
| Star-stone | rare |
| Shard of the Shining Trapezohedron | rarest |

The six oils came later the same day. Their hundredths were taken a little from every common thing in a purse, so a foe leaves something as often as it did. (Asked again on
2026-12-29: "add all the new oils to the loot table from normal enemies". All six were there, but the sanctuary's was in one purse at two hundredths, and a journey in which every
foe falls once gave about two of it against seventeen of petrol. It has four in the pockets of men now and three among the dead: about eight, as many as of Kingsport's and Dothur's.)

No Silver Vial (it raises the most he can hold for good: they are placed by hand, ten of them in a horror's keeping, which come when it is slain: `systems/keptVials.ts`) and no weapon, relic or keepsake.

## Whose purse

`hands` (cultists, hybrids, degenerates: cartridges, oil, laudanum; petrol, and the oil of the churches they have taken) · `grave` (ghouls, the reanimated, mummies: Reagent, and
what was buried with them, olibanum and the sanctuary's oil too) · `sea` (Deep Ones, the beings of Ib: gold, copper and its green rust, the river's oil; few star-stones, which ward them) · `beast`
(what was in its gut or its den) · `dream` and `galley` (rubies and laudanum, the oil of Dothur) · `learned` (Mi-Go, Yithians, Elder Things, serpent men: salts, leaves, Ibn
Ghazi's oil, and the best odds of a star-stone) · `outside` (shoggoths, polyps, star-spawn: Reagent, gold that was somebody's).

The weapon oils lie where they would (2026-12-29: "integrated into the existing enemy loot table"): each purse gave up a part of its lamp oil,
rounds, salts and doses for them, none of its rare things, and leans to the one that belongs to who carries it. Men's pockets hold wolfsbane
and phosphorus out of a druggist's shop; the dead, leeches and the phosphorus that is got out of bones; the sea, leeches and cold brine; the
dens, the bait of whoever came to lay it; the dream and the galleys, what is pressed from the zoogs' tree; those that know, the brine of
engines like Dr. Muñoz's. Every purse holds a little of each, so that no oil is out of anyone's reach.

`node tools/foe_loot.mjs` prints each foe's odds for each thing, and what a journey pays.

## On the ground

- It is thrown clear of the body, aside of the line of the blow, a moment after the fall, and lands with the weight of what it is: glass hops
  and rolls, stone thuds, coins scatter and ring, a leaf comes down slowly. Each thing has its own model, its own light and its own life.
- It never lands where it cannot be had: on ground that holds, not in deep water, in no wall, in sight of the body, and apart from what lies
  there already. Failing all that, it lies at the feet of whoever struck.
- Touch takes it, as every find in the game is taken. What there is no room for stays, and says so.
- What is common is gone at the next rest, death or long journey. A star-stone or a shard stays until it is taken, and is kept in the save.
- In local co-op a companion may take things up for both: what they take goes into the one purse, except the doses and cartridges they have
  room for. With both of them over a thing, it goes to whoever has room, and is refused only when neither has. A standing companion's own
  pocket counts when the second die is thrown, so a dose still falls while the investigator's is full and theirs is not. The HUD's list stands
  over the companion's vitals then, and what went into their pocket bears their mark, "II", and their count.
- Each is found by its light (made anew the same day; asked: "make the new loot more visible"; `src/render/foeLootViews.ts`, all its numbers in
  `LOOT_GLINT`, `src/data/foeLootTuning.ts`):
  - *A corpse-light* stands over it (`src/render/corpseLights.ts`): the pale flame country people saw over the dead, over what the dead have
    dropped. A metre of it over a common thing, higher than the grass; a veil of over four metres over a star-stone or a shard. Its hue is the
    thing's own, and holds in every realm, on the mist and on snow. It catches as the thing lands, wavers, bends with the wind, and stands behind
    the thing as the eye sees it, so that the thing is never hidden by it. The mist is laid
    before it by its own distance (its second mesh, `veils`), not by the hills' behind it. From nine metres on it grows with the distance, so that it does
    not shrink to nothing; at arm's length it sinks to a third, for there the thing itself is seen.
  - *All of it is dithered and quiet* (asked 2026-12-29: "make the flames/lights dithered and more subtle"). The flame and the haze at its foot are whole
    pixels or none, by the game's own 4 x 4 pattern: close together at the heart, fewer and dimmer toward the edge and the tip (`flame.there`,
    `most`, `bright`; `sieved`). The light on the ground falls off in four steps, each broken into the next by the same pattern (`lamp.steps`;
    `uLampSteps`, `src/render/shaders/common.ts`). Only these lamps do so: the lantern's light and the street's stay smooth.
  - *It lights the place.* The three nearest are lamps to the ground, the walls and whoever stands by, and throw shadows, so that a
    wall stops their light.
  - *The grass lies down about it*, as it does under a foot.
  - The things are a third larger than they were (`LOOT_SIZE`), and no hue is fainter than another (`evenly`): a red one was lost beside gold.
  - A spark climbs out of it now and then, and as it is thrown it draws a thread of its light behind it. The rare two throw a ring of lights over
    the ground as they come to rest, ring four notes, and are a glint on the minimap until they are taken.
- Each sounds like what it is made of, as it lands and as it is pocketed (`src/data/foeLootSounds.ts`, held to the level of the game's other
  hand sounds by `tests/soundMix.test.ts`).

## On the screen

A line for each thing at the right, above the Insight and the Echoes: its sign, its name, how many, and how many are now held. The same thing
again within its time adds to its line. The middle of the screen stays the fight's (a parry, a guard broken), except for a star-stone or a
shard, which also say what they are for. The Bestiary says what each beast has been known to leave, once it is known; the Field Guide has a page.

## Out of what breaks

Half of all that can be broken holds one of the common things above (2026-12-28; `docs/IMPACT.md` §5, `src/data/breakables.ts` `BREAK_FORMS`), by dice
of its own: each thing's are settled by where it stands and by the journey, so that a save read again finds the same in it. What is in it is what one would look
for there: cartridges and oil in a packing-case, a hoard in a jar, a chemist's salts in his glass, trinkets in a coffin. Never a star-stone or a shard, and no purse
of a foe's is touched. What the pockets have no room for is gold instead, for half of its worth. All 1319 of them together hold, on a first journey, gold and
rubies for some 8750 Echoes, 221 times cartridges, 68 oil, 40 potash, 36 copper, 33 verdigris, 29 laudanum, 29 reagent and 3 leaves.

## Checked by

`tests/foeLoot.test.ts` (both rolls against their tables over many kills, the exclusions, the full pockets, the stream that is its own, where
things come to rest, the save), `tests/foeLootFigures.test.ts` (the models, and that nothing jumps or stands stiff as it is thrown),
`tests/foeLootViews.test.ts` (a flame over each thing and none in the air, how large it is in the picture near and far, the lamps and their shadows,
the grass), `tests/lootFeed.test.ts` (the list), `tests/breakables.test.ts` (the half, over all that breaks, and what may be in it), and the pictures of `tools/loot_shots.mjs` and of `tools/hud_shots.mjs loot lootSalts`.
