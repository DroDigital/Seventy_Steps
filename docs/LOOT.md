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
2. **What does it leave?** The secondary weights, by whose purse it is (`PURSES`): eight purses of twelve things, each row summing to 100.
   A second thing, never the same as the first, comes with it one time in seven from a lesser foe and one in three from a greater.

A pocket that is full never wastes a drop: what cannot be carried (counting what already lies on the ground) is drawn again among the common
things there is room for, and when there is room for none it is gold. It is never drawn again into a rarer thing.

Who leaves nothing: bosses and what stands in a boss's fight, their summons and decoys, phantoms, friends, the console's showcase creatures,
and whatever died of a trap or a fall, by the rule that already decides Echoes (a bounty, and the investigator's hand in it).

## The twelve things

| Thing | What it is worth |
|---|---|
| Dose of West's Reagent | one more shot, up to the most he holds |
| Laudanum | one more draught |
| Flask of lamp oil | one more to throw |
| Muriate of copper, verdigris, permanganate of potash | one paper of the salt for the oil |
| Loose cartridges | 2 to 3 from a lesser foe, 3 to 5 from a greater |
| Strange gold | Echoes, about what the foe itself paid again; half that when it comes only because the pockets were full |
| Ruby of the black galleys | the same, of the dream's own (The Dream-Quest: the great rubies the turbaned merchants pay in) |
| Torn leaf | a page of a forbidden book: 1 Insight |
| Star-stone | rare |
| Shard of the Shining Trapezohedron | rarest |

No Silver Vial (it raises the most he can hold for good: they are placed by hand) and no weapon, relic or keepsake.

## Whose purse

`hands` (cultists, hybrids, degenerates: cartridges, oil, laudanum) · `grave` (ghouls, the reanimated, mummies: Reagent, and what was buried
with them) · `sea` (Deep Ones, the beings of Ib: gold, copper and its green rust; few star-stones, which ward them) · `beast` (what was in
its gut or its den) · `dream` and `galley` (rubies and laudanum) · `learned` (Mi-Go, Yithians, Elder Things, serpent men: salts, leaves, and
the best odds of a star-stone) · `outside` (shoggoths, polyps, star-spawn: Reagent, gold that was somebody's).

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
- Each wears a light of its own hue: a pool of it on the stones, a brighter point on the thing itself, and a spark climbing out of it now and
  then, so that it is found from the game's own camera and not only from beside it. The rare two wear a tall column of it besides, throw a ring
  of lights over the ground as they come to rest, and ring four notes.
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
`tests/lootFeed.test.ts` (the list), `tests/breakables.test.ts` (the half, over all that breaks, and what may be in it), and the pictures of `tools/loot_shots.mjs` and of `tools/hud_shots.mjs loot lootSalts`.
