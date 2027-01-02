from five import *

ch = [
 Ch('door', 'court', (-0, -5, 9), ('poly', [(-2.2, 0), (2.2, 0), (2.6, 9), (1.4, 18), (-3, 18), (-2, 9)]), 6.6, ('sky', 0), decks=[
   named(flight((0, 3), (-0.6, 17.4), 0, -5, 3.6, ramp=True), 'a sunk road, its ruts filled with leaves'),
 ]),
 Ch('lane', 'cave', (-1.9, -13, 39.9), ('cave', [(1.2, 19.2), (2, 30), (0.6, 42), (-1.6, 53), (-2.6, 60.2), (-7, 60.2), (-5.8, 52), (-3.4, 41), (-2, 30), (-3.2, 19.2)]), 9, ('roots and earth, following the road down 3.4 over it', 1.4), decks=[
   flight((-1, 19.5), (0, 31), -5, -7.4, 3.4, ramp=True),
   flight((0, 31), (-1.5, 42), -7.4, -9.8, 3.4, ramp=True),
   flight((-1.5, 42), (-4.6, 59), -9.8, -13, 3.4, ramp=True),
 ]),
 Ch('bones', 'hall', (-6, -13, 68), ('rect', 15, 13, 2), 3.2, ('rough groin vault', 1.2), decks=[
 ]),  # 2 `exham_troglodyte`, cracking what lies there for the marrow
 Ch('catacomb', 'passage', (-25.8, -13, 58.9), ('poly', [(-14.6, 69), (-24, 66), (-31.5, 57), (-33.2, 46), (-30, 46), (-28.6, 55.4), (-22.4, 63), (-14.6, 66)]), 2.4, ('low barrel', 0.6), decks=[
 ]),
 Ch('niches', 'hall', (-39, -13, 38), ('rect', 9, 14), 3.2, ('slabs on corbels', 1), decks=[
 ]),  # 2 `reanimated_corpse`, on the shelves with the rest until one is between them
 Ch('shaft', 'shaft', (-39, -25, 25.6), ('round', 2.6), 14.4, ('roots', 0.8), decks=[
   named(floor([(-36.4, 25.6), (-36.6, 26.59), (-37.16, 27.44), (-38.01, 28), (-39, 28.2), (-39.99, 28), (-40.84, 27.44), (-41.4, 26.59), (-41.6, 25.6)], -13), 'the lip'),
   ladder((-39, 23.4), -25, -13),
 ]),
 Ch('wood', 'cave', (-25.6, -41, 53.7), ('cave', [(-58, 36), (-46, 30.5), (-34, 29.6), (-20, 27), (-6, 30), (6, 33), (11, 42), (11, 76.5), (-61, 76.5), (-64, 60), (-63, 46)]), 22, ('the under side of the earth, never seen', 3.5), decks=[
   named(floor([(-40.1, 29.8), (-37.9, 29.8), (-36, 39), (-38.4, 39)], -25), 'a bough as broad as a cart'),
   named(floor([(-34, 41.5), (-34.06, 40.91), (-34.23, 40.35), (-34.51, 39.83), (-34.88, 39.38), (-35.33, 39.01), (-35.85, 38.73), (-36.41, 38.56), (-37, 38.5), (-37.59, 38.56), (-38.15, 38.73), (-38.67, 39.01), (-39.12, 39.38), (-39.49, 39.83), (-39.77, 40.35), (-39.94, 40.91), (-40, 41.5), (-39.94, 42.09), (-39.77, 42.65), (-39.49, 43.17), (-39.12, 43.62), (-38.67, 43.99), (-38.15, 44.27), (-37.59, 44.44), (-37, 44.5), (-36.41, 44.44), (-35.85, 44.27), (-35.33, 43.99), (-34.88, 43.62), (-34.51, 43.17), (-34.23, 42.65), (-34.06, 42.09)], -25), 'the crown of the bole'),
   ladder((-35.2, 43.4), -33.5, -25),
   named(floor([(-34.1, 41.5), (-34.16, 40.93), (-34.32, 40.39), (-34.59, 39.89), (-34.95, 39.45), (-35.39, 39.09), (-35.89, 38.82), (-36.43, 38.66), (-37, 38.6), (-37.57, 38.66), (-38.11, 38.82), (-38.61, 39.09), (-39.05, 39.45), (-39.41, 39.89), (-39.68, 40.39), (-39.84, 40.93), (-39.9, 41.5), (-39.84, 42.07), (-39.68, 42.61), (-39.41, 43.11), (-39.05, 43.55), (-38.61, 43.91), (-38.11, 44.18), (-37.57, 44.34), (-37, 44.4), (-36.43, 44.34), (-35.89, 44.18), (-35.39, 43.91), (-34.95, 43.55), (-34.59, 43.11), (-34.32, 42.61), (-34.16, 42.07)], -33.5), 'a burr'),
   ladder((-39, 43.2), -41, -33.5),
   named(floor([(-25.1, 69), (-21.9, 69), (-21.9, 76.6), (-25.1, 76.6)], -41), 'the bridge, one flat arch'),
 ], pits=[pit([(-61, 69.5), (4, 69.5), (4, 42), (11, 42), (11, 76.5), (-61, 76.5)], 'pit')]),  # 2 `exham_troglodyte`, under the great tree, looking up; 1 `rat_swarm`, that makes no sound, along the moat
 Ch('hangings', 'hall', (-23.5, -41, 90), ('rect', 27, 20), 9, ('pointed groin vault, three bays by two', 3), decks=[
 ]),  # 1 `rat_swarm`, noiseless, in the fallen cloth
 Ch('black_arch', 'passage', (-6, -41, 90), ('rect', 5, 9), 5, ('barrel vault', 1), decks=[
 ]),
 Ch('nave', 'hall', (12, -41, 90), ('rect', 28, 20), 10, ('pointed groin vault, three bays by two', 4), decks=[
 ]),  # 1 `reanimated_corpse`, standing before the empty frame; 1 `rat_swarm`, along the foot of the wall
 Ch('crypt_stair', 'stair', (28.3, -48.5, 90.8), ('poly', [(27.2, 83.6), (29.4, 83.6), (29.4, 98), (27.2, 98)]), 9.9, ('sloping vault', 0), decks=[
   flight((28.3, 85), (28.3, 95), -41, -48.5, 2),
 ]),
 Ch('undercrypt', 'hall', (15.6, -48.5, 92), ('rect', 20, 12), 3.2, ('heavy groin vault on short round piers', 1.4), decks=[
 ]),  # 2 `reanimated_corpse`, among the heaps by the far wall
 Ch('library', 'hall', (21, -41, 60), ('rect', 14, 34), 9, ('barrel vault', 2), decks=[
   named(ring(2, -36.6), 'an oak gallery, gaps in its rail'),
   named(flight((15.6, 48.4), (15.6, 54.4), -41, -36.6, 1.4), 'along the west wall'),
 ]),
 Ch('rise', 'shaft', (21, -41, 33.5), ('round', 6), 36.2, ('the slab', 0), decks=[
   named(spiral((21, 33.5), 3.6, 5.8, -41, -23, 190, 400), 'against the wall, worn, with no rail'),
   named(floor([(18, 38.7), (16.01, 36.83), (15.05, 34.28), (15.32, 31.57), (16.76, 29.26), (19.07, 27.82), (21.78, 27.55), (24.33, 28.51), (26.2, 30.5), (23.94, 31.8), (22.89, 30.67), (21.44, 30.13), (19.91, 30.28), (18.6, 31.1), (17.78, 32.41), (17.63, 33.94), (18.17, 35.39), (19.3, 36.44)], -23), 'where the stairs cease'),
   ladder((23.8, 28.6), -23, -12),
   named(floor([(22.04, 27.59), (23.3, 27.96), (24.44, 28.59), (25.42, 29.45), (26.2, 30.5), (26.72, 31.7), (26.98, 32.98), (26.95, 34.28), (26.64, 35.55), (24.57, 34.8), (24.77, 34), (24.79, 33.17), (24.62, 32.36), (24.29, 31.6), (23.8, 30.93), (23.18, 30.39), (22.45, 29.99), (21.66, 29.76)], -12), 'a ledge one stone broad and three deep'),
   ladder((24.9, 32), -12, -4.9),
 ]),  # 1 `rat_swarm`, on the landing where the stairs cease
 Ch('tomb', 'hall', (21, -3.2, 33.5), ('round', 8.2), 2.8, ('shallow stone dome, dark', 1.2), decks=[
 ]),
 Ch('moon_steps', 'stair', (7.9, -3.2, 33.5), ('poly', [(4.2, 32.2), (11.7, 32.2), (11.7, 34.8), (4.2, 34.8)]), 5.7, ('sloping, open at its upper end', 0), decks=[
   flight((10.6, 33.5), (5.6, 33.5), -3.2, 0, 2.2),
   named(floor([(4.2, 32.2), (5.7, 32.2), (5.7, 34.8), (4.2, 34.8)], 0), 'the head of the steps'),
 ]),
 Ch('churchyard', 'court', (-16.3, 0, 33), ('poly', [(3.2, 22), (3.2, 50), (-12, 53), (-38, 51), (-39, 36), (-36, 22), (-15.5, 20.5), (-14.5, 0.8), (-4.4, 0.8), (-4.8, 20)]), 4, ('sky', 0), decks=[
 ]),  # 2 `reanimated_corpse`, one half out of its ground, one at the arch
 Ch('park', 'court', (-0.4, 0, 66.2), ('poly', [(-39, 55), (-12, 56.5), (4, 54), (34, 56), (39, 64), (39, 76.8), (-39, 76.8)]), 12, ('sky', 0), decks=[
 ]),
 Ch('gallery', 'hall', (-23.5, 0.4, 90), ('rect', 27, 20), 7.4, ('coved plaster ceiling', 1.6), decks=[
   named(floor([(-37, 96.6), (-22, 96.6), (-22, 100), (-37, 100)], 4.6), "the musicians' loft"),
   flight((-20.4, 98.6), (-15, 98.6), 4.6, 0.4, 1.6),
 ]),  # 1 `exham_troglodyte`, at the spilled supper
 Ch('cloister', 'passage', (-23.5, 0.4, 104.6), ('rect', 27, 5.4), 4.2, ('glass and iron', 1), decks=[
 ]),  # 1 `being_from_beyond`, that only a failing mind sees
 Ch('antechamber', 'passage', (-6, 0.4, 90), ('rect', 5, 9), 5, ('gilt barrel vault', 1), decks=[
 ]),
 Ch('mirror', 'hall', (12, 0.4, 90), ('rect', 28, 20), 8.4, ('coved ceiling with a painted oval', 3.6), decks=[
 ]),
 Ch('climb', 'stair', (-6, -13, 82.2), ('round', 2.3), 16.2, ('plaster', 0.4), decks=[
   spiral((-6, 82.2), 0.3, 2.2, -13, 0.4, 0, 1620),
 ]),
]
ways = [
 Way('door', None, (0, 0), 0, 3.4, 3.6, 'slab', note='two uprights and a slab, older than the road'),
 Way('door', 'lane', (-0.9, 18.6), -5, 3, 3.4, 'broken', note='where the roots close over'),
 Way('lane', 'bones', (-5, 60.9), -13, 2.4, 3, 'segment', note='a broken wall: the road ran on, the crypt was dug across it'),
 Way('bones', 'catacomb', (-14.1, 67.6), -13, 2, 2.4, 'round', note='an arch with its last voussoirs held up by thigh-bones'),
 Way('catacomb', 'niches', (-33.9, 44), -13, 1.8, 2.3, 'slab', note='under a slab one could touch: slate berths beyond, and a grey smear'),
 Way('niches', 'shaft', (-39, 29.6), -13, 1.8, 2.4, 'broken', note='the back of the last shelf, fallen through'),
 Way('shaft', 'wood', (-39, 28.9), -25, 2, 2.8, 'broken', note='out among the roots, on to the bough'),
 Way('wood', 'hangings', (-23.5, 78.2), -41, 3.2, 4.4, 'pointed', leaf='two leaves of black oak, one fallen on the bridge', note='the gate of the first castle'),
 Way('hangings', 'black_arch', (-9.2, 90), -41, 3.6, 4.6, 'round', note='a gap where the brown cloth has rotted from its rings'),
 Way('black_arch', 'nave', (-2.7, 90), -41, 4, 5.4, 'round', note='the great arch, plain and black'),
 Way('nave', 'crypt_stair', (26.6, 85), -41, 1.8, 2.5, 'pointed', note='in the corner behind the table, cold air at the ankles'),
 Way('crypt_stair', 'undercrypt', (26.4, 96.8), -48.5, 1.8, 2.4, 'round', note="at the stair's foot"),
 Way('nave', 'library', (20, 78.5), -41, 2.4, 3.4, 'pointed', note='rows of books closing to a point'),
 Way('library', 'rise', (21, 41.2), -41, 1.8, 2.8, 'pointed', note="the tower's foot"),
 Way('rise', 'tomb', (24.9, 32), -3.2, 1.2, 2.2, 'flat', kind='hatch', leaf='the slab trap-door, pushed up with the head and falling shut', note='through the floor above'),
 Way('tomb', 'moon_steps', (12.2, 33.5), -3.2, 1.8, 2.6, 'flat', leaf='a portal of stone, rough with strange chiselling, burst inward', note='a bar of moonlight round it, then seventeen steps'),
 Way('moon_steps', 'churchyard', (3.7, 33.5), 0, 1.8, 2.6, 'flat', leaf='the ornate grating of iron, ajar', note='at the head of the steps'),
 Way('churchyard', 'door', (-3.2, 2.6), 0, 1.4, 2.5, 'flat', kind='shortcut', leaf="an iron wicket, chained on the yard's side", note='**way back 1**: by the entrance', side='churchyard'),
 Way('churchyard', 'park', (-20, 54), 0, 3, 4.2, 'pointed', note='"under an arch out of that region of slabs and columns"'),
 Way('park', 'gallery', (-20, 78.4), 0.4, 2.2, 3.6, 'flat', note='the low window, its sashes thrown up'),
 Way('gallery', 'cloister', (-30, 101), 0.4, 2.4, 3.2, 'flat', note='glass doors, one broken'),
 Way('gallery', 'antechamber', (-9.2, 90), 0.4, 3.6, 4.6, 'round', note="between two gold hangings, the black arch's own place and size"),
 Way('antechamber', 'mirror', (-2.7, 90), 0.4, 4, 5.4, 'round', leaf='the mist', note='the golden arch, the same as the black one under it'),
 Way('antechamber', 'climb', (-6, 85), 0.4, 1.2, 2.3, 'flat', note="a servants' door in the panelling"),
 Way('climb', 'bones', (-6, 77.2), -13, 1.4, 2.4, 'round', kind='shortcut', leaf='an old plank door barred on the stair', note="**way back 2**: to the crypt's first room", side='climb'),
 Way('hangings', 'wood', (-33, 78.2), -36.5, 1.4, 4, 'pointed', kind='window', note='a window with a candle in it'),
 Way('hangings', 'wood', (-14, 78.2), -36.5, 1.4, 4, 'pointed', kind='window', note='a window with a candle in it'),
 Way('library', 'wood', (12.5, 52), -35, 1.2, 3.4, 'pointed', kind='window', note='a window with two candles in it'),
 Way('library', 'wood', (12.5, 68), -35, 1.2, 3.4, 'pointed', kind='window', note='a dark window'),
 Way('gallery', 'park', (-31, 78.4), 1.2, 2, 5, 'round', kind='window', note='lit'),
 Way('gallery', 'park', (-14, 78.4), 1.2, 2, 5, 'round', kind='window', note='lit'),
 Way('mirror', 'park', (3, 78.4), 2.4, 2, 5, 'round', kind='window', note='lit'),
 Way('mirror', 'park', (12, 78.4), 2.4, 2, 5, 'round', kind='window', note='lit'),
 Way('mirror', 'park', (21, 78.4), 2.4, 2, 5, 'round', kind='window', note='lit'),
]
P = Five('outsider_crypt', ch, ways, limits=(-350, -22, 142, 470), foot=(-40, 0, 40, 112))
RING = dict(chamber='mirror', x=11.4, z=90, r=9.4)
FOES = [
]
FINDS = [
]
THINGS = [
]
if __name__ == '__main__': report(P)
