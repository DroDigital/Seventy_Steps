from five import *

ch = [
 Ch('bungalow', 'hall', (0, 0, 4.6), ('rect', 11, 8.8), 2.9, ('matchboard ceiling', 0), decks=[
 ]),
 Ch('cellar_stair', 'stair', (7.4, -3.9, 5.4), ('poly', [(6.7, 1.4), (8.2, 1.4), (8.2, 9.4), (6.7, 9.4)]), 6.4, ('sloping, the under side of a stair to the loft', 0), decks=[
   flight((7.45, 8.4), (7.45, 3.4), 0, -3.9, 1.2),
 ]),
 Ch('cellar', 'hall', (0, -7, 4.8), ('rect', 10, 8.4), 5.5, ('joists', 0), decks=[
   named(floor([(-5, 0.6), (5, 0.6), (5, 9), (-2.2, 9), (-2.2, 7.4), (-3.8, 7.4), (-3.8, 9), (-5, 9)], -3.9, 'solid'), 'the cement floor, solid beneath'),
   ladder((-3, 7.7), -7, -3.9),
 ]),
 Ch('steps', 'stair', (0.2, -13, 16.1), ('poly', [(-3.75, 10.4), (-2.25, 10.4), (-2.25, 13.5), (4, 13.5), (4, 20), (-3.7, 20), (-3.7, 18.5), (2.5, 18.5), (2.5, 15), (-3.75, 15)]), 8.4, ('a rough barrel that follows the steps', 0), decks=[
   flight((-3, 10.8), (-3, 13.4), -7, -8.6, 1.4),
   floor([(-3.75, 13.4), (-2.2, 13.4), (-2.2, 15), (-3.75, 15)], -8.6),
   flight((-2.2, 14.25), (2.3, 14.25), -8.6, -10.8, 1.4),
   floor([(2.3, 13.5), (4, 13.5), (4, 15.3), (2.3, 15.3)], -10.8),
   flight((3.25, 15.3), (3.25, 17.3), -10.8, -12, 1.4),
   floor([(2.5, 17.3), (4, 17.3), (4, 20), (2.3, 20), (2.3, 18.5)], -12),
   flight((2.3, 19.25), (0.7, 19.25), -12, -13, 1.4),
 ]),
 Ch('catacomb', 'passage', (-2, -13, 42.1), ('poly', [(-3.7, 21.2), (-0.3, 21.2), (-0.3, 63), (-3.7, 63)]), 3.1, ('Cyclopean barrel vault', 1.2), decks=[
 ]),  # 1 `ghoul`, going from arch to arch
 Ch('crypt', 'hall', (-10.2, -13, 31), ('rect', 10.6, 9.6), 3, ('groined', 1.3), decks=[
 ]),
 Ch('storeroom', 'hall', (5.9, -13, 32), ('rect', 10, 8), 2.9, ('groined', 1.2), decks=[
 ]),  # 1 `ghoul`, under the great broken still
 Ch('study', 'hall', (6.6, -13, 46.5), ('rect', 11.4, 9.4), 3, ('groined', 1.3), decks=[
 ]),
 Ch('great_stair', 'stair', (-14.3, -13, 57.2), ('poly', [(-23.6, 55.6), (-5, 55.6), (-5, 58.8), (-23.6, 58.8)]), 16.4, ('sloping barrel, broken through near its head', 0), decks=[
   flight((-5.4, 57.2), (-22.4, 57.2), -13, 0, 2.8),
 ]),
 Ch('outhouse', 'hall', (-29.4, 0, 57.2), ('rect', 7.6, 9), 5.4, ('sky', 0), decks=[
 ]),  # 1 `winged_hybrid`, on the fallen beam
 Ch('pens', 'hall', (-2, -13, 89.5), ('round', 25), 5.6, ('low groins on stout pillars, their webs black', 2.6), decks=[
 ], pits=[pit([(6.1, 99.4), (6.09, 99.26), (6.05, 99.13), (5.98, 99.01), (5.89, 98.91), (5.79, 98.82), (5.67, 98.75), (5.54, 98.71), (5.4, 98.7), (5.26, 98.71), (5.13, 98.75), (5.01, 98.82), (4.91, 98.91), (4.82, 99.01), (4.75, 99.13), (4.71, 99.26), (4.7, 99.4), (4.71, 99.54), (4.75, 99.67), (4.82, 99.79), (4.91, 99.89), (5.01, 99.98), (5.13, 100.05), (5.26, 100.09), (5.4, 100.1), (5.54, 100.09), (5.67, 100.05), (5.79, 99.98), (5.89, 99.89), (5.98, 99.79), (6.05, 99.67), (6.09, 99.54)], 'pit'), pit([(-7.9, 101), (-7.91, 100.86), (-7.95, 100.73), (-8.02, 100.61), (-8.11, 100.51), (-8.21, 100.42), (-8.33, 100.35), (-8.46, 100.31), (-8.6, 100.3), (-8.74, 100.31), (-8.87, 100.35), (-8.99, 100.42), (-9.09, 100.51), (-9.18, 100.61), (-9.25, 100.73), (-9.29, 100.86), (-9.3, 101), (-9.29, 101.14), (-9.25, 101.27), (-9.18, 101.39), (-9.09, 101.49), (-8.99, 101.58), (-8.87, 101.65), (-8.74, 101.69), (-8.6, 101.7), (-8.46, 101.69), (-8.33, 101.65), (-8.21, 101.58), (-8.11, 101.49), (-8.02, 101.39), (-7.95, 101.27), (-7.91, 101.14)], 'pit'), pit([(-12.3, 97), (-12.31, 96.86), (-12.35, 96.73), (-12.42, 96.61), (-12.51, 96.51), (-12.61, 96.42), (-12.73, 96.35), (-12.86, 96.31), (-13, 96.3), (-13.14, 96.31), (-13.27, 96.35), (-13.39, 96.42), (-13.49, 96.51), (-13.58, 96.61), (-13.65, 96.73), (-13.69, 96.86), (-13.7, 97), (-13.69, 97.14), (-13.65, 97.27), (-13.58, 97.39), (-13.49, 97.49), (-13.39, 97.58), (-13.27, 97.65), (-13.14, 97.69), (-13, 97.7), (-12.86, 97.69), (-12.73, 97.65), (-12.61, 97.58), (-12.51, 97.49), (-12.42, 97.39), (-12.35, 97.27), (-12.31, 97.14)], 'pit')]),  # 3 `ghoul`, two worrying at the edge of a pierced slab, one in an open cell
 Ch('pits', 'hall', (31, -13, 77.6), ('round', 8.6), 4.4, ('groined on the wall alone', 1.8), decks=[
 ]),
 Ch('niches', 'hall', (23, -13, 116), ('rect', 12, 9), 2.9, ('groined', 1.2), decks=[
 ]),  # 2 `ghoul`, under the hung and baled clothing, still until one is between the rows
 Ch('cistern', 'hall', (-2, -13, 122.4), ('round', 6.6), 3.6, ('groined on one pier', 1.6), decks=[
 ]),  # 1 `ghoul`, lapping at the overflow; 1 `winged_hybrid`, on the rim of the great vat
 Ch('river_way', 'passage', (38.2, -15, 94.6), ('poly', [(24.4, 92), (34, 91.6), (52, 95.5), (52, 98.7), (33.6, 94.8), (24.4, 95.2)]), 5.2, ('brick barrel, sagging toward its end', 0), decks=[
   flight((24.8, 93.6), (35, 93.3), -13, -15, 3, ramp=True),
 ]),  # 1 `ghoul`, at the oak door, listening
 Ch('cloister', 'passage', (-41.4, -13, 109.7), ('poly', [(-61, 108), (-21.8, 108), (-21.8, 111.4), (-61, 111.4)]), 3.1, ('Cyclopean barrel vault', 1.2), decks=[
 ]),  # 1 `winged_hybrid`, crawling on the vault's haunch
 Ch('ossuary', 'stair', (-19.5, -22, 114.4), ('poly', [(-26.4, 113.5), (-12.6, 113.5), (-12.6, 115.3), (-26.4, 115.3)]), 11.3, ('sloping, one stone wide', 0), decks=[
   flight((-25.6, 114.4), (-13.6, 114.4), -13, -22, 1.6),
 ]),
 Ch('place_below', 'cave', (-3.6, -22, 101.5), ('cave', [(-17, 112), (-19.6, 104), (-17, 95.6), (-9, 91), (1, 90.4), (9, 93), (13.6, 99.4), (11.4, 106.4), (4, 110.6), (-6, 111.8)]), 4.6, ('living rock, the brick drums of three wells going up into it', 1.9), decks=[
 ]),  # 1 `being_from_beyond`, that only a failing mind sees
 Ch('vestibule', 'hall', (-50, -13, 100.6), ('rect', 25, 11.4), 3.6, ('groined, five bays', 1.6), decks=[
 ]),
 Ch('charnel', 'hall', (-69.6, -13, 100.6), ('rect', 11.4, 10), 3, ('groined', 1.2), decks=[
 ]),  # 2 `ghoul`, at the coffins
 Ch('saltes', 'hall', (-50, -13, 84.6), ('rect', 13, 16.4), 4.2, ('shallow barrel', 1.2), decks=[
 ]),
 Ch('laboratory', 'hall', (-50, -13, 62.8), ('rect', 24, 23), 6, ('one great groin, its ribs meeting in the dark', 2.6), decks=[
 ]),
 Ch('passage', 'passage', (-32.4, -13, 55.3), ('poly', [(-42, 81), (-36, 77), (-36, 45), (-28, 34), (-17, 30.6), (-17, 33.2), (-26.6, 36.4), (-33.4, 45.8), (-33.4, 78.6), (-42, 84)]), 2.5, ('rough barrel', 0.5), decks=[
 ]),
]
ways = [
 Way('bungalow', None, (0, 0.2), 0, 1.2, 2.3, 'flat', note="the bungalow's front door, off its latch"),
 Way('bungalow', 'cellar_stair', (6.1, 8.6), 0, 1.2, 2.2, 'flat', leaf='a kitchen door, open', note='light on whitewash, coming from below'),
 Way('cellar_stair', 'cellar', (5.8, 2.4), -3.9, 1.2, 2.2, 'flat', note="at the stair's foot"),
 Way('cellar', 'steps', (-3, 9.7), -7, 1.2, 2.2, 'broken', note='where the concrete drop strikes the old steps'),
 Way('steps', 'catacomb', (-2.4, 20.6), -13, 1.4, 2.3, 'round', note='the last step: "lofty corridor walls"'),
 Way('catacomb', 'crypt', (-4.3, 31), -13, 1.8, 2.5, 'round', leaf='a six-panelled door, open', note='to the sign'),
 Way('catacomb', 'storeroom', (0.3, 32), -13, 1.8, 2.5, 'round', note='its leaf hangs from one hinge; dust, with one track in it'),
 Way('catacomb', 'study', (0.3, 46.5), -13, 1.6, 2.4, 'round', leaf='a six-panelled door, ajar, light round it', note='the one warm light in the corridor'),
 Way('catacomb', 'great_stair', (-4.3, 57.2), -13, 2.6, 3.4, 'round', note='"Once a great stone staircase mounted at his right"'),
 Way('great_stair', 'outhouse', (-24.6, 57.2), 0, 2.2, 2.6, 'flat', note="up through the outbuilding's floor"),
 Way('outhouse', None, (-29.4, 52.4), 0, 1.6, 2.4, 'flat', kind='shortcut', leaf='an oak door barred within, half buried on its outer side', note='**way back 1**: on to the land, sixty metres from the bungalow', side='outhouse'),
 Way('catacomb', 'pens', (-2, 63.8), -13, 3.4, 4.2, 'round', note='"Suddenly the walls seemed to fall away ahead"'),
 Way('pens', 'pits', (22.4, 80.3), -13, 4.4, 4.2, 'round', leaf='the mist', note='off the rim, on the side away from the lamp'),
 Way('pens', 'niches', (16.6, 110.6), -13, 2, 2.4, 'round', note='a black doorway'),
 Way('pens', 'cistern', (-2, 115.2), -13, 2.2, 2.6, 'round', note='a black doorway'),
 Way('pens', 'river_way', (23.6, 93.6), -13, 2.8, 3, 'round', note='a black doorway, cold'),
 Way('pens', 'cloister', (-21.2, 109.2), -13, 3, 3.6, 'round', note='"another corridor like that from which he had come"'),
 Way('cloister', 'ossuary', (-25, 112.4), -13, 1.1, 2.2, 'slab', note='a stone that is not in the wall for one who has insight enough (`hidden`, 9)'),
 Way('ossuary', 'place_below', (-13.8, 112.8), -22, 1.2, 2.2, 'broken', note='the slit ends in the side of a cave, and the lantern finds no other side'),
 Way('cloister', 'vestibule', (-50, 107.2), -13, 2.4, 3, 'round', note='the lamp stands beside it'),
 Way('vestibule', 'charnel', (-63.2, 100.6), -13, 2, 2.6, 'round', note='the first of the three archways'),
 Way('vestibule', 'saltes', (-50, 93.8), -13, 2, 2.6, 'round', note='the third archway'),
 Way('saltes', 'laboratory', (-50, 75.4), -13, 1.5, 2.4, 'flat', leaf='the mist, in a small door under the sign of Koth', note='"a small door at the farther end of the room"'),
 Way('saltes', 'passage', (-42.7, 82.5), -13, 1.4, 2.3, 'flat', note='behind the last shelves of the Materia'),
 Way('passage', 'crypt', (-16.2, 31.9), -13, 1.4, 2.3, 'round', kind='shortcut', leaf='an oak door barred in the passage', note='**way back 2**: beside the sign', side='passage'),
]
P = Five('curwen_catacombs', ch, ways, limits=(-190, -302, 262, 190), foot=(-40, 0, 40, 128))
RING = dict(chamber='pits', x=31, z=77.6, r=7)
RING = dict(chamber='laboratory', x=-50, z=62.8, r=10.6)
FOES = [
]
FINDS = [
]
THINGS = [
]
if __name__ == '__main__': report(P)
