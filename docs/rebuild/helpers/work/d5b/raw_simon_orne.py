from five import *

ch = [
 Ch('kleinstrasse', 'court', (0.2, 0, -16), ('poly', [(-3.2, 0), (3.2, 0), (3.6, -12), (6.4, -19), (6.6, -28), (-6, -28), (-5.4, -18), (-3.6, -11)]), 13, ('sky', 0), decks=[
 ]),  # 1 `ghoul`, under the lamp bracket, at a gutter grate
 Ch('house', 'hall', (0, 0, -36.2), ('rect', 14, 14), 3.3, ('cellar vaults on one square pillar', 1.1), decks=[
 ]),
 Ch('spindle', 'stair', (10.6, -5.2, -36), ('round', 2.4), 19.6, ('star vault', 1), decks=[
   spiral((10.6, -36), 0.35, 2.3, -5.2, 0, 270, 720),
   spiral((10.6, -36), 0.35, 2.3, 0, 5.4, 270, 720),
   spiral((10.6, -36), 0.35, 2.3, 5.4, 10.8, 270, 720),
 ]),
 Ch('writing_room', 'hall', (0, 5.4, -36.2), ('rect', 14, 14), 3.4, ('painted joists', 0), decks=[
 ]),
 Ch('attic', 'hall', (0, 10.8, -36.2), ('rect', 14, 14), 1.3, ('rafters to the ridge, two rows of dormers', 6.2), decks=[
 ]),  # 1 `being_from_beyond`, that only a failing mind sees
 Ch('gothic_cellar', 'hall', (0, -5.2, -36.2), ('rect', 13, 13), 2.4, ('pointed barrel vaults', 1.3), decks=[
 ]),  # 1 `ghoul`, asleep in a packing-case
 Ch('romanesque', 'hall', (0, -10.8, -36.2), ('rect', 13, 13), 2.8, ('groined in four bays on one round pillar', 1.3), decks=[
   ladder((-3.6, -40.6), -10.8, -6.7),
 ]),
 Ch('old_stair', 'stair', (10.4, -10.8, -14.9), ('poly', [(9.2, -22.8), (11.6, -22.8), (11.6, -7), (9.2, -7)]), 13.4, ('sloping slabs', 0), decks=[
   flight((10.4, -22.2), (10.4, -8.3), -10.8, 0, 2.2),
 ]),
 Ch('buried_street', 'passage', (8.4, -10.8, -45.1), ('poly', [(8.2, -24), (12, -24), (12, -44), (8.6, -58), (3.8, -66), (0.4, -64), (5.2, -56.6), (8.4, -43.4)]), 4, ('arches and planks under the upper street', 0), decks=[
 ]),  # 2 `ghoul`, carrying a box between them
 Ch('packing_room', 'hall', (20.4, -10.8, -40), ('rect', 11.6, 14), 2.8, ('groined', 1.2), decks=[
 ]),  # 1 `reanimated_corpse`, holding a hammer, by the last box
 Ch('stone_store', 'hall', (-8.6, -10.8, -52.6), ('rect', 17, 13), 2.9, ('three rows of groins on square piers', 1.3), decks=[
 ]),  # 2 `ghoul`, lying along the feet of the third and the fifth row until one is between
 Ch('dug_way', 'cave', (-2.7, -13, -80.2), ('cave', [(0.2, -67.4), (3, -68.2), (1.6, -76), (-2.2, -84), (-8, -92.4), (-10.8, -91.4), (-5, -83), (-1.4, -75)]), 4.7, ('clay and roots, propped', 0), decks=[
   flight((1.5, -68), (0, -76), -10.8, -11.5, 2.4, ramp=True),
   flight((0, -76), (-3.7, -83.6), -11.5, -12.2, 2.4, ramp=True),
   flight((-3.7, -83.6), (-9.2, -91.6), -12.2, -13, 2.4, ramp=True),
 ]),
 Ch('under_ground', 'cave', (-1.6, -13, -104.2), ('cave', [(-34, -98), (-20, -94), (-4, -93.8), (10, -94.6), (26, -96), (33, -104), (27, -112.6), (8, -115), (-12, -114), (-30, -111.6), (-36, -105)]), 8.2, ('the under side of the burying ground, coffins coming through it', 2.2), decks=[
   named(flight((-14, -110.8), (-7.4, -111.4), -13, -8.6, 2.4), 'of planks on trestles'),
   named(floor([(-7.4, -112.8), (-7.4, -109.8), (12, -110.4), (20, -108), (22, -110.4), (12.6, -113.4)], -8.6), 'the first stage'),
   flight((20.6, -108.6), (22.6, -104.2), -8.6, -6, 2.4),
   named(floor([(21.2, -104.6), (24.4, -103.4), (22, -95.9), (15.6, -95.3), (15.6, -98.8), (19.4, -99.2)], -6), 'the second stage'),
 ]),  # 2 `ghoul`, drawing a coffin out of the wall; 1 `ghoul`, on the first stage, watching them
 Ch('question_vault', 'hall', (-46.6, -13, -104.4), ('ngon', 8, 8.4), 4, ('rubble dome', 2.4), decks=[
 ]),  # 2 `reanimated_corpse`, standing where they were left when they had answered
 Ch('tomb_house', 'stair', (15.6, -6, -87.2), ('rect', 9.2, 11), 10.4, ('barrel vault of lead over brick', 1.6), decks=[
   flight((18.8, -91.8), (18.8, -83.8), -6, 0, 2),
   named(floor([(11, -92.7), (17.7, -92.7), (17.7, -83.7), (20.2, -83.7), (20.2, -81.7), (11, -81.7)], 0, 'solid'), 'the floor of the tomb, slabs, solid beneath'),
 ]),
 Ch('lane', 'court', (0.2, 0, -72.2), ('poly', [(-6.4, -44.6), (7, -44.6), (9.4, -58), (9.6, -93.4), (11, -95.4), (11, -97), (-11, -97), (-9.6, -88), (-8.4, -60)]), 4, ('sky', 0), decks=[
 ]),
]
ways = [
 Way('kleinstrasse', None, (0, 0), 0, 3.4, 4.4, 'round', note="under a gate-tower's arch: the old town begins"),
 Way('kleinstrasse', 'house', (1.6, -28.6), 0, 1.8, 3, 'round', leaf='a studded door, ajar, "11" cut in its lintel', note='Kleinstrasse 11'),
 Way('house', 'spindle', (7.6, -36), 0, 1.3, 2.3, 'pointed', note='in the corner: up to him, down to the cellar'),
 Way('spindle', 'writing_room', (7.6, -36), 5.4, 1.3, 2.3, 'pointed', note='lamplight on the steps'),
 Way('spindle', 'attic', (7.6, -36), 10.8, 1.2, 2.2, 'flat', note='a plank door on a latch of string'),
 Way('spindle', 'gothic_cellar', (7.4, -36), -5.2, 1.3, 2.3, 'pointed', note="the stair's foot; shavings on the last steps"),
 Way('romanesque', 'gothic_cellar', (-3.6, -40.6), -5.2, 1.4, 1.4, 'flat', kind='hatch', note="a hole broken in the cellar's floor, a ladder standing in it"),
 Way('romanesque', 'buried_street', (7.4, -33), -10.8, 1.5, 2.6, 'round', note='the house door of the year 1200, on the street of the year 1200'),
 Way('buried_street', 'old_stair', (10.4, -23.4), -10.8, 1.8, 2.6, 'segment', note='the end of the old street toward the town, and where daylight used to come in'),
 Way('old_stair', 'kleinstrasse', (6.4, -8.4), 0, 1.3, 2.3, 'segment', kind='shortcut', leaf='a cellar door barred within', note='**way back 1**: up to the head of Kleinstrasse', side='old_stair'),
 Way('buried_street', 'packing_room', (13.3, -38), -10.8, 1.8, 2.6, 'round', note='another house of the old street'),
 Way('buried_street', 'stone_store', (3, -54.6), -10.8, 1.8, 2.6, 'round', note='and another'),
 Way('buried_street', 'dug_way', (1.8, -66.4), -10.8, 1.8, 2.3, 'broken', note='where the street was walled off and the wall has been cut'),
 Way('dug_way', 'under_ground', (-9.6, -93.2), -13, 2.2, 2.5, 'broken', note='the props stop, and so do the walls'),
 Way('under_ground', 'question_vault', (-37, -104.4), -13, 1.8, 2.5, 'round', note='a bone-house door, met from outside its wall'),
 Way('under_ground', 'tomb_house', (18.8, -94), -6, 1.8, 2.5, 'round', note="the back of the family's vault, broken in from beneath"),
 Way('tomb_house', 'lane', (10.2, -87), 0, 1.6, 2.8, 'flat', leaf='iron doors, one leaf open', note='out among the stones'),
 Way('lane', 'house', (-1.6, -43.9), 0, 1.4, 2.4, 'flat', kind='shortcut', leaf="the back door, a beam across it on the lane's side", note='**way back 2**: straight through the house', side='lane'),
 Way('lane', None, (0, -97.4), 0, 7, 4.2, 'flat', leaf="the arena's own gate and mist", note='the last way'),
 Way('writing_room', 'lane', (-3.2, -43.9), 6.2, 1.4, 1.8, 'flat', kind='window', note='the back window: the lane, the gate, the limes, the lamps nobody lit'),
 Way('writing_room', 'kleinstrasse', (-1, -28.6), 6.2, 2.6, 1.9, 'flat', kind='window', note='the oriel over the street'),
]
P = Five('simon_orne', ch, ways, limits=(-320, -340, 90, 62), foot=(-60, -180, 90, 0))
FOES = [
]
FINDS = [
]
THINGS = [
]
if __name__ == '__main__': report(P)
