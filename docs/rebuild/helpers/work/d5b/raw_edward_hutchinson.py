from five import *

ch = [
 Ch('gorge', 'cave', (8.3, -24, -31.5), ('cave', [(-9, 0), (9, 0), (10, -9), (30, -12), (61, -17), (71, -40), (72.4, -54), (66, -58.8), (50.6, -58.8), (47, -51.4), (10, -51.6), (-22, -51.4), (-53, -48), (-53, -14), (-28, -11), (-10, -9)]), 38, ('sky', 0), decks=[
   named(floor([(-9, 0), (9, 0), (10, -9), (10, -12), (-10, -12), (-10, -9)], 0), "the road's end, rock to the bottom"),
   named(floor([(-2.3, -51.7), (2.3, -51.7), (2.3, -12), (-2.3, -12)], 0), 'the causeway on its four piers, the last bay of timber'),
 ], pits=[pit([(-53, -14), (-28, -11), (-10, -12), (10, -12), (30, -12), (61, -17), (71, -40), (72.4, -54), (66, -58.8), (50.6, -58.8), (47, -51.4), (10, -51.6), (-22, -51.4), (-53, -48)], 'pit')]),  # 1 `winged_hybrid`, on the parapet of the third pier
 Ch('gatehouse', 'passage', (0, 0, -58.4), ('rect', 9, 10.6), 4.6, ('pointed barrel vault', 1.8), decks=[
 ]),
 Ch('guard_stair', 'stair', (-8.7, -8, -57), ('round', 2.8), 11, ('small dome', 1), decks=[
   spiral((-8.7, -57), 0.35, 2.7, 0, -8, 90, 900),
 ]),
 Ch('barracks', 'hall', (-24, -8, -59.8), ('rect', 21, 11), 3, ('barrel vault', 2.4), decks=[
 ]),  # 2 `reanimated_corpse`, on the plank beds with their boots on
 Ch('refectory', 'hall', (-44.4, -8, -66), ('rect', 14.6, 20, 2.4), 4.4, ('groined on two octagon pillars', 2), decks=[
 ]),  # 2 `reanimated_corpse`, one at the table, one in the hearth's mouth turning a bare spit
 Ch('cellar_stair', 'stair', (-29.6, -16, -71.4), ('poly', [(-36, -72.6), (-23.2, -72.6), (-23.2, -70.2), (-36, -70.2)]), 10.6, ('sloping barrel', 0), decks=[
   flight((-35, -71.4), (-24.4, -71.4), -8, -16, 2.2),
 ]),
 Ch('cellar', 'hall', (-10.4, -16, -76.4), ('poly', [(-22, -88), (-9, -88), (-9, -73), (14.6, -73), (14.6, -69), (-22, -69)]), 4, ('three barrel vaults side by side', 2), decks=[
 ]),  # 1 `ghoul`, in the stove-in cask
 Ch('keep', 'shaft', (27, -44, -80), ('round', 8.5), 64, ('open timber cone, half its shingles gone', 5), decks=[
   named(ring(2.3, -16), 'a ledge of rock and plank'),
   named(ring(2, 0), 'a stone gallery'),
   named(ring(2, 8), 'an oak gallery'),
   named(ring(2, 15), 'an oak gallery'),
   named(spiral((27, -80), 6.3, 8.4, -16, -30, 270, 200), 'timber, bracketed from the rock'),
   named(floor([(34.89, -77.13), (34.45, -76.12), (33.88, -75.18), (33.19, -74.33), (32.4, -73.57), (31.51, -72.92), (30.55, -72.39), (29.53, -71.99), (28.46, -71.73), (27.94, -74.68), (28.62, -74.85), (29.28, -75.11), (29.9, -75.45), (30.47, -75.86), (30.98, -76.35), (31.42, -76.9), (31.79, -77.51), (32.07, -78.15)], -30), 'a stage of planks'),
   spiral((27, -80), 6.3, 8.4, -30, -44, 170, 200),
   named(lift((27, -80), 1.9, (-44, -16, 0, 8, 15)), 'an iron-bound cage on a cable, worked by the wheel under the roof; a drawbridge of planks swings out to it on each gallery'),
 ]),  # 1 `ghoul`, on the stage half way; 1 `ghoul`, at the bottom, by the spoil
 Ch('legions', 'hall', (5, -44, -97), ('rect', 21, 46), 3.6, ('low vaults on seventy short piers', 1.4), decks=[
 ]),  # 3 `reanimated_corpse`, in the ranks: three that turn their heads
 Ch('sphinxes', 'hall', (27, -44, -99), ('oval', 13, 16), 5, ('rock, dressed to a rough dome', 2), decks=[
 ]),
 Ch('library', 'hall', (43.6, 15, -80), ('rect', 12, 28), 4.4, ('open collar-beam truss', 5), decks=[
 ]),
 Ch('newel', 'stair', (43.6, 0, -61.4), ('round', 2.5), 20, ('star vault', 2.4), decks=[
   spiral((43.6, -61.4), 0.35, 2.4, 0, 8, 0, 990),
   spiral((43.6, -61.4), 0.35, 2.4, 8, 15, 270, 810),
 ]),
 Ch('guest_room', 'hall', (26.6, 8, -62), ('rect', 15, 14.6), 3.6, ('painted beams', 0), decks=[
 ]),
 Ch('gallery', 'passage', (60.2, 9.5, -61.4), ('poly', [(47.4, -62.8), (73, -62.8), (73, -60), (47.4, -60)]), 2.8, ('open rafters', 1.2), decks=[
 ]),
 Ch('neboisa', 'shaft', (79, 1, -61.4), ('ngon', 8, 5), 18.4, ('steep timber spire', 6), decks=[
   floor([(80.91, -56.78), (83.62, -59.49), (83.62, -63.31), (80.91, -66.02), (77.09, -66.02), (74.38, -63.31), (74.38, -59.49), (77.09, -56.78)], 9.5),
   floor([(80.91, -56.78), (83.62, -59.49), (83.62, -63.31), (80.91, -66.02), (77.09, -66.02), (74.38, -63.31), (74.38, -59.49), (77.09, -56.78)], 15),
   ladder((81.6, -61.4), 1, 9.5),
   ladder((79, -58.6), 9.5, 15),
 ]),  # 1 `winged_hybrid`, among the rafters
 Ch('hall', 'hall', (43.6, 0, -80), ('rect', 12, 27), 7.6, ('pointed ribbed vault in two aisles', 3.6), decks=[
 ]),  # 2 `reanimated_corpse`, behind the Baron's chair and at the door
 Ch('ward', 'court', (8.3, 0, -89.6), ('poly', [(-17, -66), (15.6, -66), (15.6, -90.6), (36, -90.6), (36, -95.2), (52, -95.2), (52, -106), (-17, -106)]), 10, ('sky', 0), decks=[
 ]),
]
ways = [
 Way('gorge', None, (0, 0), 0, 5, 5, 'flat', note="the road's end, between hedges the height of a house"),
 Way('gorge', 'gatehouse', (0, -52.4), 0, 4, 4.4, 'pointed', leaf='a portcullis, up, its counterweight cut through', note='off the timber bay'),
 Way('gatehouse', 'guard_stair', (-5.2, -57), 0, 1.3, 2.3, 'pointed', note='the left-hand door'),
 Way('guard_stair', 'barracks', (-12.6, -57.4), -8, 1.4, 2.4, 'pointed', note='coats, seen from behind'),
 Way('barracks', 'refectory', (-35.8, -61), -8, 2.2, 2.8, 'segment', note='red light, and the smell of a kitchen'),
 Way('refectory', 'cellar_stair', (-36.5, -71.4), -8, 1.8, 2.6, 'round', note='beside the kitchen hearth'),
 Way('cellar_stair', 'cellar', (-22.6, -71.4), -16, 2.2, 3, 'round', note='the cask-slide runs through it on to the cellar floor'),
 Way('cellar', 'keep', (16.6, -76), -16, 3, 3.6, 'broken', note="the cellar's end wall, knocked out"),
 Way('keep', 'legions', (17.6, -82), -44, 2.6, 2.8, 'trapezoid', note='timbered'),
 Way('keep', 'sphinxes', (27, -89.8), -44, 3.4, 3.6, 'trapezoid', note='with rails of oak laid through it'),
 Way('keep', 'library', (36.6, -80), 15, 1.8, 2.6, 'pointed', note='from the third gallery'),
 Way('library', 'newel', (43.6, -65), 15, 1.4, 2.4, 'pointed', note='behind the desk, where he went out'),
 Way('newel', 'guest_room', (37.6, -62), 8, 1.4, 2.4, 'pointed', leaf='an oak door with its bolt on the outer side', note="a passage in the wall's depth; the bolt is on one's own side of the door"),
 Way('newel', 'gallery', (46.8, -61.4), 9.5, 1.4, 2.4, 'pointed', note='the wind is in it before it is opened'),
 Way('gallery', 'neboisa', (73.8, -61.4), 9.5, 1.4, 2.4, 'pointed', note='over a gap of two metres on planks that could be thrown down'),
 Way('guest_room', 'keep', (27, -70.4), 8, 1.2, 2.3, 'flat', kind='shortcut', leaf='an iron-bound door bolted in the room', note='on to the second gallery', side='guest_room'),
 Way('newel', 'hall', (43.6, -65), 0, 2, 3, 'pointed', note='behind the high table'),
 Way('hall', 'ward', (43.6, -94.4), 0, 3, 4.2, 'pointed', note='the hall porch'),
 Way('ward', 'keep', (17, -80), 0, 1.6, 2.6, 'pointed', kind='shortcut', leaf="an iron door barred on the ward's side", note='**way back 1**: the lift, at the level of the ward', side='ward'),
 Way('ward', 'gatehouse', (0, -65), 0, 4, 4.4, 'pointed', kind='shortcut', leaf="two leaves of oak barred on the ward's side", note='**way back 2**: straight in from the causeway', side='ward'),
 Way('ward', None, (0, -107), 0, 8, 6, 'pointed', leaf="the arena's own gate and mist", note='the last way'),
 Way('barracks', 'gorge', (-20, -52.9), -7, 1.2, 2, 'flat', kind='window', note='a gun-loop, one of three'),
 Way('refectory', 'gorge', (-44, -52.4), -6.6, 1.4, 2.4, 'segment', kind='window', note='the kitchen window, bones thrown from it for years'),
 Way('guest_room', 'gorge', (26.6, -53.2), 8.8, 1.6, 2, 'flat', kind='window', note="barred: Ward's window, the road below him"),
]
P = Five('edward_hutchinson', ch, ways, limits=(-54, -220, 380, 280), foot=(-54, -205, 86, 0))
FOES = [
]
FINDS = [
]
THINGS = [
]
if __name__ == '__main__': report(P)
