from hk import *
def slant(z0): return ('poly', [(-35, z0), (-25, z0), (-25, 12.9), (-35, 16)])
E_ = [(-28.2, 15.02), (-22, 13.1), (-22, 19.5), (-28.2, 19.5)]      # the broad half of the wedge
W_ = [(-35.5, 17.28), (-28.4, 15.08), (-28.4, 19.5), (-35.5, 19.5)]  # the narrow half
ch = [
 Ch('hallway', 'passage', (-6, 0, 0), ('rect', 12, 3.2), 3.6, ('beams', 0)),
 Ch('parlour', 'hall', (-6.5, 0, 8), ('rect', 10, 10), 3.6, ('beams', 0)),
 Cm('stair', 'stair', (-18.25, 0, 0), ('rect', 9.5, 9.5), 8.6, ('beams', 0), masses=[mass(rect(-20.05, -1.8, -16.45, 1.8), 0, 8.6, 'the great chimney, 3.6 m square')], decks=[
   flight((-15.4, 3.6), (-19.6, 3.6), 0, 2.5, 1.9), deck(rect(-23, 2.4, -19.6, 4.75), 2.5, 'the turn', SOLID),
   flight((-21.75, 2.4), (-21.75, -1.7), 2.5, 5, 2.3), deck([(-23, -4.75), (-13.5, -4.75), (-13.5, -2.5), (-20.3, -2.5), (-20.3, -1.7), (-23, -1.7)], 5, 'the gallery of the second storey, over the way to the kitchen')]),
 Ch('kitchen', 'hall', (-29.75, 0, .5), ('rect', 10.5, 10), 3.6, ('beams', 0)),
 Ch('pantry', 'hall', (-30, 0, 11.5), slant(7), 3.4, ('beams', 0)),
 Ch('lodgers', 'passage', (-29.75, 5, -2.8), ('rect', 10.5, 3.4), 3.4),
 Ch('elwood', 'hall', (-6.5, 5, 1.2), ('rect', 10, 11.6), 3.4),
 Ch('desrochers', 'hall', (-30, 5, 8.5), slant(1), 3.4, ('beams', 0)),
 Ch('dombrowski', 'hall', (-41.25, 5, -1.5), ('rect', 9.5, 11), 3.4),
 Ch('back_stair', 'stair', (-30.5, -4.4, -9.75), ('rect', 7, 7.5), 18, ('slant', 0), decks=
   [q for lo, a, b in ((-4.4, 2.2, 2.2), (0, 2.5, 2.5), (5, 2.5, 2.5)) for q in (
     flight((-28.7, -7.6), (-28.7, -11.6), lo, lo + a, 3.4, under=SOLID if lo < 0 else 'open'), deck(rect(-34, -13.5, -27, -11.6), lo + a, 'half landing', SOLID if lo < 0 else 'open'),
     flight((-32.3, -11.6), (-32.3, -7.6), lo + a, lo + a + b, 3.4, under=SOLID if lo < 0 else 'open'), deck(rect(-34, -7.6, -27, -6), lo + a + b, 'landing'))]),
 Ch('landing', 'hall', (-29.75, 10, -.25), ('rect', 10.5, 8.5), 6.6, ('truss', 2), decks=[
   deck(rect(-35, -4.5, -24.5, 4), 15, 'the cobwebbed level loft of loose planks', holes=[rect(-28, -4, -26, -2)]), ladder((-27, -2.3), 10, 15)]),
 Ch('closet', 'hall', (-40.75, 10, -.25), ('rect', 8.5, 5.9), 3),
 Ch('gilman', 'hall', (-30, 10, 10.75), slant(5.5), 2.3, ('slant', 1.3)),
 Ch('cellar', 'hall', (-30, -4.4, .5), ('rect', 12, 10), 3, ('beams', 0)),
 Ch('vault', 'hall', (-16, -4.4, -1), ('rect', 12, 14), 2, ('barrel', 1)),
 Ch('cistern', 'hall', (-3, -4.4, -1), ('round', 5.5), 2.4, ('dome', 1), pits=[pit(Point(-3, -1).buffer(3.4, 6), 'the pool, its black water .5 under the walk and 4 m deep')]),
 Ch('sump', 'hall', (-30, -4.4, 11.5), slant(7), 3),
 slope('ratholes', 'passage', (-12, 7.4), (-7, 31.4), -4.4, -12.7, 2.8, 2.4),
 Ch('burrow', 'cave', (1.2, -12.7, 30.2), ('round', 5), 3.2, ('cave', .6)),
 slope('slate_way', 'passage', (-6.8, 33.2), (-13.4, 56.4), -12.7, -21, 2.8, 2.6),
 Ch('abyss', 'cave', (-38, -50, 50), ('poly', [(-62, 56.8), (-54, 28.8), (-40, 21), (-24, 21), (-18, 28), (-17, 48.8), (-15.6, 66.8), (-24, 77.8), (-40, 79.8), (-54, 70.8)]), 33.5, ('night', 0), decks=[
   deck([(-24.5, 53), (-16.6, 53), (-16.1, 60.5), (-24.5, 60.5)], -21, 'the slab'), flight((-24.5, 57.6), (-37, 62), -21, -26, 4, ramp=True, under='open'),
   deck(rect(-51, 57, -37, 70), -26, 'the tilted square, of one polished sheet'), deck([(-59.5, 61), (-51, 61), (-51, 67), (-56.1, 67)], -26, 'the gap between two prism-clusters'),
   flight((-46, 57), (-46, 46), -26, -30, 4, ramp=True, under='open'), deck([(-38, 33.5), (-55, 33.5), (-58.8, 46), (-38, 46)], -30, 'the roof of a building that is not one'),
   flight((-38, 41), (-26.8, 40.2), -30, -25.5, 4, ramp=True, under='open'), deck(Point(-22.8, 40).buffer(4.3, 3), -25.5, 'the prism-cluster, cut off level'),
   flight((-24.3, 36.2), (-28.2, 26), -25.5, -21, 4, ramp=True, under='open'), deck([(-35, 21.3), (-25, 21.3), (-25, 26), (-35, 26)], -21, 'the ledge before the crack')],
   pits=[pit(Polygon([(-62, 56.8), (-54, 28.8), (-40, 21), (-24, 21), (-18, 28), (-17, 48.8), (-15.6, 66.8), (-24, 77.8), (-40, 79.8), (-54, 70.8)]).buffer(-.05), 'all of its floor is a fatal depth')]),
 Ch('hillside', 'cave', (-79, -26, 70), ('cave', [(-65, 60.8), (-60, 70.8), (-68, 82.8), (-86, 84.8), (-98, 72.8), (-94, 60.8), (-80, 56.3)]), 9, ('cave', 4), decks=[
   flight((-67, 67.6), (-82.4, 71), -26, -20, 10, ramp=True), deck([(-82.4, 59), (-93, 62), (-96.4, 72.6), (-86, 83), (-82.4, 82.6)], -20, 'the top of the slope', SOLID)]),
 Cm('terrace', 'court', (-84.75, -62, 33.8), ('rect', 42.5, 38), 46, ('night', 0), decks=[deck(rect(-74.5, 21, -63.5, 47), -30, 'the pavement of the terrace', SOLID)],
   masses=[mass(rect(-74.5, 47, -63.5, 52.8), -62, -25, 'the next terrace over it, balustraded, five metres higher, not to be reached', 'rock'), mass(rect(-69, 49.4, -63.5, 52.8), -25, -19, 'and the next over that', 'rock'),
           mass(rect(-74.5, 14.8, -63.5, 21), -62, -24, 'at the other end the same', 'rock')],
   pits=[pit(rect(-106, 14.8, -74.5, 52.8), 'the depth over the city')]),
 Ch('gulf', 'shaft', (-30, -21, 16.3), ('poly', [(-38, 18.05), (-22, 13.1), (-22, 19.5), (-38, 19.5)]), 40, ('night', 0), decks=[
   deck(E_, -12.7, 'ledge'), deck(W_, -4.4, 'ledge behind the sump'), deck(E_, 0, 'ledge behind the pantry'), deck(W_, 5, 'ledge behind Desrochers'), deck(E_, 10, "ledge behind Gilman's room"), deck(W_, 15, "ledge at the sealed loft's open side"),
   ladder((-29, 18.6), -21, -12.7), ladder((-27.6, 17), -12.7, -4.4), ladder((-29, 18.6), -4.4, 0), ladder((-27.6, 17), 0, 5), ladder((-29, 18.6), 5, 10), ladder((-27.6, 17), 10, 15)]),
 Ch('loft', 'hall', (-30, 15, 10.5), slant(5), 2.2, ('truss', 2)),
 Ch('garret', 'hall', (-35, -21, 5), ('poly', [(-48, -7.3), (-22, -7.3), (-22, 12), (-48, 20)]), 6, ('slant', 3.4)),
]
ways = [
 Way('hallway', None, (0, 0), 0, 1.6, 2.6, leaf='a plank door on strap hinges, ajar'),
 Way('hallway', 'parlour', (-5, 2.3), 0, 1.3, 2.4, leaf='a four-panel door, open'),
 Way('hallway', 'stair', (-12.7, 0), 0, 2, 2.8, note='its lintel sagging to one side'),
 Way('stair', 'kitchen', (-23.7, -3.2), 0, 1.4, 2.4, leaf='a batten door, open'),
 Way('kitchen', 'pantry', (-30, 6.2), 0, 1.3, 2.4, note='a flour sack for a curtain'),
 Way('back_stair', 'kitchen', (-29, -5.2), 0, 1.3, 2.4, kind='shortcut', leaf='a batten door, a sea-chest jammed under its latch on the kitchen side', note='pushed open from the stair', side='back_stair'),
 Way('pantry', 'sump', (-32, 11), 0, 1.6, 1.6, kind='hatch', note='rotted boards by the slant wall, over an ash heap .8 high'),
 Way('stair', 'lodgers', (-23.7, -3.2), 5, 1.4, 2.4),
 Way('stair', 'elwood', (-12.5, -3.4), 5, 1.4, 2.4, leaf='a door with a visiting card tacked to it, open'),
 Way('lodgers', 'desrochers', (-31, 0), 5, 1.3, 2.4, leaf='a door, its keyhole stopped with bread'),
 Way('lodgers', 'dombrowski', (-35.7, -2.8), 5, 1.3, 2.4, leaf='a door off one hinge'),
 Way('lodgers', 'back_stair', (-29, -5.2), 5, 1.3, 2.4, leaf='a batten door, open'),
 Way('back_stair', 'landing', (-29, -5.2), 10, 1.3, 2.4),
 Way('landing', 'closet', (-35.7, -.25), 10, 1.2, 2.3, note='hidden (Insight 1): sheathing like the rest of the wall'),
 Way('landing', 'gilman', (-30, 4.7), 10, 1.3, 2.4, leaf='a door with a new lock and an old keyhole, open'),
 Way('back_stair', 'cellar', (-29, -5.2), -4.4, 1.4, 2.3),
 Way('cellar', 'vault', (-23, -1), -4.4, 1.8, 2.4, 'segment'),
 Way('cellar', 'sump', (-30, 6.2), -4.4, 1.4, 2.2, 'broken', note='broken through the fieldstone'),
 Way('vault', 'cistern', (-9.2, -1), -4.4, 1.8, 2.3, 'round'),
 Way('vault', 'ratholes', (-12.2, 6.6), -4.4, 1.8, 2.2, 'broken', note='gnawed through brick, mortar and the oak sill'),
 Way('ratholes', 'burrow', (-5.1, 29.9), -12.7, 1.4, 2.2, 'broken', note='hidden (Insight 3)'),
 Way('ratholes', 'slate_way', (-6.9, 32.2), -12.7, 2.2, 2.4, 'broken', note='the clay ends in a dressed edge'),
 Way('slate_way', 'abyss', (-14.6, 57), -21, 2.2, 2.6, 'trapezoid', note='not one side of it upright'),
 Way('abyss', 'hillside', (-60.4, 65), -26, 4, 5, 'broken', note='between the edges of two prism-clusters, at the one angle that is regular'),
 Way('abyss', 'terrace', (-61.2, 43), -30, 5, 6, 'trapezoid'),
 Way('abyss', 'gulf', (-30, 20.2), -21, 2.6, 4.2, 'trapezoid', note='from this side a gate; from the other a crack between two studs'),
 Way('gulf', 'garret', (-26.6, 14), -21, 2.6, 3.2, 'round', note='THE RAT-HOLE, gnawed through lath and plaster as thick as a man is long; the mist stands in it'),
 Way('gulf', 'sump', (-31.6, 15.6), -3.6, .5, 1.2, kind='window', note='a split in the fieldstone'),
 Way('gulf', 'pantry', (-26.6, 14), .9, .5, 1.2, kind='window', note='a gap between two shelves'),
 Way('gulf', 'desrochers', (-31.6, 15.6), 5.9, .5, 1.2, kind='window', note='fallen plaster, the laths left, a rag pushed in from his side'),
 Way('gulf', 'gilman', (-26.6, 14), 10.05, .5, 1.6, kind='window', note='the rat-hole at the foot, and over it the split the tin has started'),
 Way('gulf', 'loft', (-31.6, 15.6), 15, 3, 3, 'broken', note='the slant wall is wanting here: "On the left the floor fell abruptly away"'),
 Way('loft', 'landing', (-30, 4.5), 15, 1.3, 2.2, kind='shortcut', leaf='THE PEGGED PLANKS: nine wooden pegs struck out from the loft; it falls flat onto the level loft', side='loft'),
]
P = Plan('witch_house', ch, ways, limits=(-300, -320, 170, 152))
RING = dict(chamber='garret', x=-35.6, z=4.3, r=11)
STILL = [('terrace', 'elder_thing', -72.6, 48, -25, 'the first of three at the rail of the terrace above, taken for its ornament'), ('terrace', 'elder_thing', -70, 48.3, -25, 'the second'), ('terrace', 'elder_thing', -66, 50.6, -19, 'the third, one terrace higher')]
FOES = [
 ('parlour', 'rat_swarm', -9.4, 10.6, 0, 'boils out from under the bed to the candle grease'),
 ('parlour', 'rat_swarm', -3.4, 5.4, 0, 'under the loom bench, a breath later'),
 ('kitchen', 'reanimated_corpse', -33.4, 2.6, 0, 'lurks behind the hearth\'s cheek, kneeling with its head in the bake-oven'),
 ('lodgers', 'reanimated_corpse', -33.6, -2.8, 5, 'stands with its brow against Dombrowski\'s door-frame, and turns when a board speaks'),
 ('desrochers', 'rat_swarm', -33.2, 13.4, 5, 'comes out of the laths of the slant when one is half way to the table'),
 ('dombrowski', 'reanimated_corpse', -44, 1.4, 5, 'in the armchair, the rent book on its knee'),
 ('dombrowski', 'rat_swarm', -44.4, -5.4, 5, 'in the open wardrobe'),
 ('back_stair', 'reanimated_corpse', -30.6, -12.56, 2.5, 'on the half landing, going down, always down'),
 ('cellar', 'rat_swarm', -25.6, 3.8, -4.4, 'in the chimney\'s arched base, where the potatoes were'),
 ('vault', 'reanimated_corpse', -20, -6, -4.4, 'at the far arch, its face to the bricks'),
 ('vault', 'rat_swarm', -12.4, 4.4, -4.4, 'comes in by the hole as one looks at it'),
 ('sump', 'reanimated_corpse', -27, 9, -4.4, 'lurks in the ash, one hand out of it'),
 ('ratholes', 'rat_swarm', -11.4, 10, -5.2, 'coming up against one, all at once, as from something'),
 ('ratholes', 'rat_swarm', -8, 26.4, -11.7, 'below the bones, slower, larger'),
]
FINDS = [
 ('parlour', 'the weapon `razor`', -2.4, 12, 0, 'on the washstand'), ('kitchen', 'cartridges', -26, 1, 0, "on the deal table's far end"),
 ('dombrowski', 'an Echo casket', -38, 2.6, 5, 'in the half-packed trunk (`cache`)'), ('closet', "the tome *Keziah's Formulae* (Insight 1)", -43.6, -1.6, 10, 'on a plank desk'),
 ('cistern', 'a vial of the oil', 1.5, -1, -4.4, 'on the far side of the walk'), ('burrow', "the tome *Gilman's Dream-Diary* and the hoard, 500 Echoes", 3.6, 31.6, -12.7, 'under the torn paper'),
 ('hillside', 'an Echo casket', -88, 73, -20, "at the kneeling rock's foot"), ('terrace', 'a hoard, 700 Echoes', -69, 45.8, -30, 'under the gap in the rail where a figure was snapped off'),
 ('landing', 'THE SIGN `arkham_witch`, *Witch House Stair*; one rests at (−32.4, −1.8)', -33.2, -3.6, 10, 'on the −z wall'), ('gilman', 'his notes', -33.4, 8, 10, 'on the table: a line for the journal, if one is already in the game'),
]
def on(c, y, *L): return [(c, i, x, z, y, w) for i, x, z, w in L]
THINGS = (
 on('hallway', 0, ('crate_low_a', -10.6, 1, 'five letter-boxes knocked from it'), ('lamp_oil_a', -11.2, -1.1, 'on the bracket shelf'))
 + on('parlour', 0, ('bed_iron_a', -10, 11.4, 'a grey blanket'), ('shrine_loomfixer', -11, 8, 'by the bricked-up hearth, three of its candles lit'), ('bench_loomfixer', -2.2, 6, 'under the street window'), ('stove_iron_a', -10.6, 5.4, 'its pipe in the old hearth'), ('washstand_a', -2.2, 12.2, ''))
 + on('kitchen', 0, ('range_iron_a', -34, -1, "crooked in the first house's hearth, 3 m broad under an oak lintel; its door open on embers"), ('table_plank_a', -27.4, .8, 'tin plates'), ('stool_a', -29, 2.4, ''), ('bucket_a', -25.2, 4.8, ''), ('chair_ladderback_a', -26, -1, 'one, thrown over'))
 + on('pantry', 0, ('barrel_oak_a', -26, 8, 'flour, with small hand prints in it'), ('jar_stoneware_a', -34.2, 8, 'on the shelves, six'), ('sacks_a', -28, 7.8, ''))
 + on('lodgers', 5, ('washstand_a', -26, -1.7, ''), ('lamp_oil_a', -34.2, -1.8, 'on the floor at the far end, so that who stands in the passage is black against it'))
 + on('elwood', 5, ('bed_iron_a', -9.8, 5.2, "the host's couch"), ('couch_stained', -3.4, 4.6, "the guest's couch: \"a great red stain\" gone brown, the bedclothes pulled down"), ('rug_worn_a', -6, 3, "\"the carpet's edge\", and a strip of bare boards between it and the base-board"), ('table_plank_a', -4, -2.6, 'differential equations; the two chairs they sat up in'), ('chair_ladderback_a', -5.4, -1.6, 'two'), ('lamp_oil_a', -3.6, -3, 'green-shaded, low'), ('tin_sheet_gnawed', -1.8, 6.4, 'at .35 m, nailed over the first hole; the fresh one is beside it'))
 + on('desrochers', 5, ('table_plank_a', -30, 9, "pushed under the middle of Gilman's floor"), ('stool_a', -30, 9, 'on the table: he stood on it to listen'), ('bed_iron_a', -26.4, 3, 'dragged to the wall farthest from the slant'), ('trunk_steamer_a', -33.8, 3, ''), ('snowshoes_ash', -25.6, 6, 'on their nail'))
 + on('dombrowski', 5, ('wardrobe_a', -45.2, -5.6, 'one door open'), ('chair_wing_a', -44.4, 1.8, ''), ('drawers_a', -41, 3.4, ''), ('samovar_brass_dombrowski', -41, 3.4, 'on the drawers'), ('bed_iron_a', -39, -5.4, 'a feather bed on it'), ('trunk_steamer_a', -37.8, 2.8, 'half packed'), ('lamp_oil_a', -40.6, -4, 'red-shaded'), ('table_round_a', -42, -1.4, 'tins of mouse-bane stacked like a shop'))
 + on('back_stair', -4.4, ('lantern_hanging_a', -33.4, -6.6, "on a nail; another at the attic's landing; between them nothing"))
 + on('landing', 10, ('chair_ladderback_a', -33.6, 1.6, 'and a blanket over it'), ('lamp_oil_a', -34, .8, 'lit'))
 + on('landing', 15, ('aperture_pegged_planks', -30, 3.8, 'in the +z partition, its pegs driven from the other side'))
 + on('closet', 10, ('table_plank_a', -44, -1.4, 'a plank desk'), ('stool_a', -42.6, -1.2, ''), ('candles_a', -44, -2.4, 'unlit'), ('tome_a', -43.8, -1.5, ''))
 + on('gilman', 10, ('bed_iron_a', -30.4, 9.4, "\"the meagre iron bed\", across the middle of the floor"), ('table_plank_a', -33.8, 8, 'under the one narrow window'), ('chair_ladderback_a', -32.4, 8, ''), ('rathole_plaster_gnawed', -26.6, 12.9, 'the same model at a tenth: a hand high, a small brown bone before it'), ('candlestick_brass_a', -26.6, 13, 'jammed in the hole'), ('tin_sheet_gnawed', -27.2, 13, 'at .35 m, torn'), ('plumb_bob_chalk', -31, 14.2, 'hung from a nail in the slant'))
 + on('cellar', -4.4, ('barrel_oak_a', -34.8, 4, 'ash, three'), ('crate_low_a', -34.6, -3, ''), ('sacks_a', -26, 4.8, ''), ('lantern_hanging_a', -33, 4.6, 'on the coal'))
 + on('vault', -4.4, ('bottles_a', -21.3, 2, 'in the arches'), ('candles_a', -21.2, 4.6, 'one, lit, in the third arch'), ('rubble_brick_a', -11.2, 5.2, 'at the gnawed hole'), ('trunk_steamer_a', -11, -6.6, ''))
 + on('sump', -4.4, ('candles_a', -31.6, 14.5, 'burning in the crack of the slant, on the wrong side of it'), ('sacks_a', -33, 9, ''))
 + on('ratholes', -8.4, ('bones_limb_a', -9.6, 18.6, 'of fowls, for the most part'),) + on('ratholes', -12.7, ('rubble_fieldstone_a', -7.8, 30.4, ''),)
 + on('burrow', -12.7, ('nest_jenkin', 4, 28.6, ''), ('crucifix_nickel_broken', 2.6, 27.6, 'its chain broken: Gilman wore it'), ('casket_echo_a', 3.6, 31.8, ''), ('bones_limb_a', 1, 33.6, ''))
 + on('hillside', -20, ('rock_crone_kneeling', -88.4, 72, ''), ('rock_small_pointing', -86.6, 74, ''), ('casket_echo_a', -88, 73.2, ''))
 + on('terrace', -30, ('balustrade_dream_terrace', -74.2, 34, 'ten lengths along the open edge, two at the ends'), ('casket_echo_a', -69, 45.8, ''))
 + [('terrace', 'city_disc_pinnacle', -84, 30, -62, 'seven, the nearest true, the rest at a half and a quarter farther off'), ('terrace', 'city_domes_minarets', -90, 40, -62, 'nine between them')]
 + on('gulf', -21, ('bones_small_heap', -23.6, 16.4, 'the broad end, behind the fallen timber; the way passes beside it, not over it'), ('knife_grotesque_great', -23.6, 16, "\"on this deep bony layer\", laid, not dropped"), ('rathole_plaster_gnawed', -26.6, 15, 'three metres high'))
 + on('loft', 15, ('image_spiky_bluestone', -33.6, 6, 'on the cases, left of the table'), ('bookcase_low_witch', -34.4, 9, 'five along the two low sides, propped level'), ('table_bench_fixed', -30, 10, ''), ('bowl_chased_pale', -30, 10, 'on the table'), ('tome_a', -30.4, 10, 'of prodigious size, shut (at 1.6 times); a grey quill'))
 + on('garret', -21, ('bed_iron_a', -47.3, 3, "at its true size: the bed, the table and the chair stand where they stood, lost along the foot of the gable"), ('table_plank_a', -47.3, 9, ''), ('chair_ladderback_a', -46.8, 10.4, ''), ('tin_sheet_gnawed', -30.4, 13.4, 'on the slant, at 4.5 m, as large as a barn door'), ('candles_a', -44.4, 16.6, 'one tallow light on her table'), ('table_bench_fixed', -44.4, 16.4, "in the far corner, as in the loft: beside it the floor is cut away in a black triangle behind a beam at 1 m"))
 + [('hallway', 'pump_yard_iron', -1, 1.2, 0, 'outside, in the yard at (−30, 26): only its handle is seen from the half landings')])
if __name__ == '__main__': report(P, targets=('landing', 'abyss', 'gulf', 'garret'))
