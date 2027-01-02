from five import *

ch = [
 Ch('causey', 'court', (-10, 0, 0), ('rect', 5, 20), 8.4, ('sky', 0), turn=270, decks=[
   named(flight((-1, 0), (-17, 0), 0, 5, 4.4, ramp=True), 'of cobbles, solid beneath'),
   named(floor([(-17, 2.5), (-17, -2.5), (-20, -2.5), (-20, 2.5)], 5), 'the head of the ramp'),
 ]),
 Ch('moat', 'court', (-25.9, 1, 7.9), ('poly', [(-30, -20.5), (-23, -20.5), (-21.3, -9), (-21.2, 10), (-22.5, 24), (-21.5, 36.5), (-30, 36.5)]), 14, ('sky', 0), decks=[
   named(floor([(-26, -1.8), (-21.2, -1.8), (-21.2, 1.8), (-26, 1.8)], 5), 'the two stone arches that are left of the bridge, parapets broken'),
   named(floor([(-30, -1.6), (-26, -1.6), (-26, 1.6), (-30, 1.6)], 5), 'the drawbridge, when it is down'),
   named(flight((-22.5, 1.9), (-22.5, 8.1), 5, 1, 2), 'worn, against the outer bank'),
 ]),  # 1 `rat_swarm`, in the dust under the bridge
 Ch('breach', 'court', (-38, 1, 29.5), ('round', 5.4), 9, ('sky', 0), decks=[
   named(flight((-33.2, 30), (-42.6, 28.4), 1, 5, 5, ramp=True), 'of fallen ashlar'),
 ]),
 Ch('court', 'court', (-55.4, 5, 7.6), ('poly', [(-67.6, -8), (-61, -11.2), (-46, -11.2), (-44.8, -4.6), (-44.8, 33), (-51, 33), (-51, 22.5), (-66, 22.5), (-67.6, 18)]), 12, ('sky', 0), decks=[
 ]),  # 2 `exham_troglodyte`, one digging with its hands at the old servant's grave, one watching the breach from the well-house step
 Ch('hall', 'hall', (-74.6, 5, 9), ('rect', 11, 26), 11, ('sky', 0), decks=[
 ]),  # 2 `exham_troglodyte`, one dragging a tapestry down for its nest under the hearth, one asleep in the nest
 Ch('tower', 'shaft', (-74.5, 5, -13), ('round', 6.2), 20, ('sky', 0), decks=[
   named(floor([(-68.3, -13), (-68.42, -14.21), (-68.77, -15.37), (-69.34, -16.44), (-70.12, -17.38), (-71.06, -18.16), (-72.13, -18.73), (-73.29, -19.08), (-74.5, -19.2), (-75.71, -19.08), (-76.87, -18.73), (-77.94, -18.16), (-78.88, -17.38), (-79.66, -16.44), (-80.23, -15.37), (-80.58, -14.21), (-80.7, -13), (-80.58, -11.79), (-80.23, -10.63), (-79.66, -9.56), (-78.88, -8.62), (-77.94, -7.84), (-76.87, -7.27), (-75.71, -6.92), (-74.5, -6.8), (-73.29, -6.92), (-72.13, -7.27), (-71.06, -7.84), (-70.12, -8.62), (-69.34, -9.56), (-68.77, -10.63), (-68.42, -11.79)], 11), 'the bedchamber'),
   named(floor([(-68.3, -13), (-68.42, -14.21), (-68.77, -15.37), (-69.34, -16.44), (-70.12, -17.38), (-71.06, -18.16), (-72.13, -18.73), (-73.29, -19.08), (-74.5, -19.2), (-75.71, -19.08), (-76.87, -18.73), (-77.94, -18.16), (-78.88, -17.38), (-79.66, -16.44), (-80.23, -15.37), (-80.58, -14.21), (-80.7, -13), (-80.58, -11.79), (-80.23, -10.63), (-79.66, -9.56), (-78.88, -8.62), (-77.94, -7.84), (-76.87, -7.27), (-75.71, -6.92), (-74.5, -6.8), (-73.29, -6.92), (-72.13, -7.27), (-71.06, -7.84), (-70.12, -8.62), (-69.34, -9.56), (-68.77, -10.63), (-68.42, -11.79)], 17), 'the library'),
   named(floor([(-68.3, -13), (-68.42, -14.21), (-68.77, -15.37), (-69.34, -16.44), (-70.12, -17.38), (-71.06, -18.16), (-72.13, -18.73), (-73.29, -19.08), (-74.5, -19.2), (-75.71, -19.08), (-76.87, -18.73), (-77.94, -18.16), (-78.88, -17.38), (-79.66, -16.44), (-80.23, -15.37), (-80.58, -14.21), (-80.7, -13), (-80.58, -11.79), (-80.23, -10.63), (-79.66, -9.56), (-78.88, -8.62), (-77.94, -7.84), (-76.87, -7.27), (-75.71, -6.92), (-74.5, -6.8), (-73.29, -6.92), (-72.13, -7.27), (-71.06, -7.84), (-70.12, -8.62), (-69.34, -9.56), (-68.77, -10.63), (-68.42, -11.79)], 23), 'the leads'),
   named(spiral((-78.4, -12), 0.25, 1.75, 5, 23, 90, 1800), 'in its own cage of stone, a door on each floor'),
 ]),
 Ch('parapet', 'court', (-55.8, 11, -13.9), ('poly', [(-67.2, -15.6), (-44.4, -15.6), (-44.4, -12.2), (-67.2, -12.2)]), 4, ('sky', 0), decks=[
 ]),
 Ch('well_stair', 'stair', (-38, -6, -14.5), ('round', 5.2), 21, ('sky', 0), decks=[
   named(spiral((-38, -14.5), 3.1, 5.1, 11, 3, 270, 200), 'against the wall, its last steps gone'),
   named(floor([(-35.45, -18.92), (-34.61, -18.31), (-33.91, -17.55), (-33.38, -16.67), (-33.04, -15.69), (-32.9, -14.67), (-32.97, -13.64), (-33.25, -12.64), (-33.72, -11.72), (-35.4, -12.81), (-36.76, -11.66), (-38.52, -11.44), (-40.12, -12.24), (-41.01, -13.78), (-40.92, -15.55), (-39.85, -16.98), (-38.18, -17.59), (-36.45, -17.18)], 0), 'what is left of the second floor'),
   spiral((-38, -14.5), 3.1, 5.1, 0, -6, 180, -151),
 ]),  # 1 `rat_swarm`, at the bottom, among the fallen stairs
 Ch('cells', 'passage', (-54, -6, -15.2), ('poly', [(-64, -15.5), (-62, -15.5), (-62, -18.6), (-58.8, -18.6), (-58.8, -15.5), (-57.4, -15.5), (-57.4, -18.6), (-54.2, -18.6), (-54.2, -15.5), (-52.8, -15.5), (-52.8, -18.6), (-49.6, -18.6), (-49.6, -15.5), (-48.2, -15.5), (-48.2, -18.6), (-45, -18.6), (-45, -15.5), (-44.6, -15.5), (-44.6, -12.4), (-64, -12.4)]), 2.8, ('barrel vault', 0.6), decks=[
 ]),  # 2 `reanimated_corpse`, lying in the second and the fourth cell until one is past them
 Ch('cellarway', 'passage', (-55, -6, -6.3), ('rect', 3, 9.6), 3, ('barrel vault', 0.8), decks=[
 ]),
 Ch('dungeon', 'hall', (-51.6, -6, 5), ('rect', 10, 16.8), 4, ('barrel vault', 3), turn=90, decks=[
 ]),  # 1 `reanimated_corpse`, sitting against a keg
 Ch('vault', 'hall', (-70.2, -6, 2.5), ('rect', 11.4, 13), 3.4, ('groin vault on one pillar', 1.4), decks=[
 ]),
 Ch('armoury', 'hall', (-70.5, -6, 17.5), ('rect', 13, 11, 1.5), 3.6, ('groin vault', 1.2), decks=[
 ]),  # 2 `exham_troglodyte`, one gnawing the leather off a brigandine, one at the way from the cistern
 Ch('brink', 'shaft', (-74.5, -6, 29.8), ('round', 5.3), 18, ('sky', 0), decks=[
   named(floor([(-79.48, 27.99), (-78.7, 26.57), (-77.54, 25.46), (-76.09, 24.75), (-74.5, 24.5), (-72.91, 24.75), (-71.46, 25.46), (-70.3, 26.57), (-69.52, 27.99)], 5), "the ledge at the hall's door"),
   named(floor([(-70.44, 26.39), (-69.72, 27.51), (-69.3, 28.77), (-69.21, 30.09), (-69.45, 31.39), (-70, 32.6), (-70.83, 33.63), (-71.9, 34.42), (-73.13, 34.92), (-74.5, 31)], 1.6), 'a third of the floor below it'),
   named(floor([(-71.85, 34.39), (-73.35, 34.97), (-74.96, 35.08), (-76.53, 34.7), (-77.91, 33.86), (-78.97, 32.65), (-79.62, 31.17), (-79.79, 29.57), (-79.48, 27.99), (-75.5, 29.5)], -2.2), 'a tongue of the next'),
 ]),
 Ch('cistern', 'hall', (-53.6, -6, 17.6), ('oval', 14, 9.4), 3.4, ('groin vault on four pillars', 1.4), decks=[
 ], pits=[pit([(-49.1, 17.6), (-49.19, 17.13), (-49.44, 16.68), (-49.86, 16.27), (-50.42, 15.9), (-51.1, 15.6), (-51.88, 15.38), (-52.72, 15.25), (-53.6, 15.2), (-54.48, 15.25), (-55.32, 15.38), (-56.1, 15.6), (-56.78, 15.9), (-57.34, 16.27), (-57.76, 16.68), (-58.01, 17.13), (-58.1, 17.6), (-58.01, 18.07), (-57.76, 18.52), (-57.34, 18.93), (-56.78, 19.3), (-56.1, 19.6), (-55.32, 19.82), (-54.48, 19.95), (-53.6, 20), (-52.72, 19.95), (-51.88, 19.82), (-51.1, 19.6), (-50.42, 19.3), (-49.86, 18.93), (-49.44, 18.52), (-49.19, 18.07)], 'pit')]),  # 1 `rat_swarm`, along the walk
 Ch('well_house', 'shaft', (-53.8, -6, 25.5), ('round', 1.5), 14.2, ('small dome', 1.5), decks=[
   ladder((-53.8, 26.5), -6, 5),
   named(floor([(-55, 24.1), (-52.6, 24.1), (-52.6, 25.3), (-55, 25.3)], 5), "the well's curb"),
 ]),
 Ch('gate', 'passage', (-37, 5, 0), ('rect', 6.4, 12), 4.2, ('barrel vault with murder-holes', 1.6), turn=270, decks=[
 ]),
 Ch('down', 'stair', (-36.5, -10, 7.2), ('round', 2.7), 17.4, ('umbrella vault', 0.8), decks=[
   spiral((-36.5, 7.2), 0.35, 2.6, -10, -6, 90, 540),
   spiral((-36.5, 7.2), 0.35, 2.6, -6, 5, 270, 1170),
 ]),
 Ch('nitre', 'passage', (-21.3, -12.6, 7.2), ('poly', [(-32.6, 6.05), (-10, 6.05), (-10, 8.35), (-32.6, 8.35)]), 5.1, ('flat', 0), decks=[
   named(floor([(-32.6, 6.05), (-14, 6.05), (-14, 8.35), (-32.6, 8.35)], -10, 'solid'), 'the paving, solid beneath'),
   named(flight((-14, 7.2), (-10.6, 7.2), -10, -12.6, 1.4), 'under the trap'),
 ]),
 Ch('steps', 'stair', (-0.2, -24.6, 7.2), ('poly', [(-9, 6.1), (8.6, 6.1), (8.6, 8.3), (-9, 8.3)]), 14.4, ('vault that slopes with the stair, 2.4 clear over it', 0), decks=[
   flight((-8.4, 7.2), (7.6, 7.2), -12.6, -24.6, 2),
 ]),
 Ch('long_passage', 'passage', (-24.6, -24.6, 4.3), ('poly', [(8.6, 2.6), (8.6, 4.9), (-14, 4.9), (-32, 6.4), (-57, 5.2), (-57, 2.8), (-32, 4.1), (-14, 2.7)]), 2, ('low barrel vault', 0.5), decks=[
 ]),
 Ch('laboratory', 'hall', (-69.3, -24.6, 4), ('poly', [(-58.6, -4.5), (-61, -7), (-74, -7), (-78, -4), (-81.4, -0.5), (-81.4, 8.5), (-78, 12), (-74, 15), (-61, 15), (-58.6, 12.5)]), 7, ('ribbed Gothic vault over two thirds, living rock over the last', 3.5), decks=[
 ]),
 Ch('ravine', 'cave', (-89.6, -29, 7.6), ('cave', [(-95.5, -22), (-88, -23), (-84.5, -12), (-83.4, -2), (-83.4, 11), (-85, 22), (-84, 33), (-87, 39.5), (-95, 38), (-93.5, 20), (-95.5, 5)]), 40, ('sky', 0), decks=[
 ], note='seen only'),
]
ways = [
 Way('causey', None, (0, 0), 0, 3.2, 4, 'pointed', note='the outer gate, two posts and a broken arch, open'),
 Way('causey', 'moat', (-20.6, 0), 5, 3.4, 4, 'broken', note='on to the bridge'),
 Way('moat', 'breach', (-31.3, 29.8), 1, 4, 5, 'broken', note='where the fallen tower lies out into the moat'),
 Way('breach', 'court', (-44, 28), 5, 3, 4, 'broken', note='over the last of the rubble'),
 Way('court', 'hall', (-68.3, 12), 5, 2.6, 3.8, 'pointed', note='the hall door, up from the court, its leaf fallen inward and walked over'),
 Way('hall', 'tower', (-74.5, -5.4), 5, 1.6, 2.6, 'pointed', leaf='oak, ajar', note='the door the last of the house used'),
 Way('tower', 'parapet', (-67.8, -14), 11, 1.3, 2.3, 'flat', note='from the bedchamber on to the wall'),
 Way('parapet', 'court', (-56, -11.7), 11, 17, 3, 'flat', kind='balcony', note='the inner parapet: the whole court under one'),
 Way('parapet', 'well_stair', (-43.8, -14.2), 11, 1.3, 2.3, 'pointed', note='into the dilapidated turret'),
 Way('well_stair', 'cells', (-43.9, -14), -6, 2, 2.4, 'round', note="at the turret's foot"),
 Way('cells', 'cellarway', (-55, -11.7), -6, 2.4, 2.6, 'round', note="past the gaoler's bench"),
 Way('cellarway', 'dungeon', (-55, -0.8), -6, 2, 2.4, 'round', leaf='a double door, copper-nailed, one leaf off', note='into the powder store'),
 Way('dungeon', 'vault', (-62.2, 5), -6, 2.2, 2.6, 'round', note='a passage'),
 Way('vault', 'armoury', (-70.5, 10.5), -6, 2.4, 2.8, 'segment', note="two steps' breadth of wall"),
 Way('armoury', 'cistern', (-62.2, 17.6), -6, 1.8, 2.3, 'slab', note='a drain one walks in stooping by the look of it, though one need not'),
 Way('cistern', 'dungeon', (-52.5, 11.5), -6, 2, 2.4, 'round', note='the way round: out of the water-walk into the back of the powder store'),
 Way('hall', 'brink', (-74.5, 23.2), 5, 1.8, 2.8, 'broken', note="the south-west tower's door, on to nothing much"),
 Way('brink', 'armoury', (-73, 23.8), -6, 1.8, 2.4, 'round', note='at the foot of the broken floors'),
 Way('cistern', 'well_house', (-53.8, 23.2), -6, 1.2, 2.2, 'round', note="through the well's side"),
 Way('well_house', 'court', (-53.8, 23.2), 5, 1.3, 2.3, 'pointed', kind='shortcut', leaf='an oak door barred within', note='**way back 1**: up the well', side='well_house'),
 Way('dungeon', 'down', (-41.2, 6.6), -6, 1.8, 2.4, 'pointed', note='to the last staircase'),
 Way('down', 'gate', (-36.6, 3.9), 5, 1.3, 2.3, 'pointed', kind='shortcut', leaf='an oak door barred on the stair', note='**way back 2**: into the gatehouse', side='down'),
 Way('gate', 'court', (-44, 0), 5, 3.2, 4, 'pointed', note="the gatehouse's inner arch"),
 Way('gate', 'moat', (-30.5, 0), 5, 3.2, 4, 'pointed', kind='shortcut', leaf='the drawbridge, let down by its windlass in the gate', note='**way back 3**: the front door, from within', side='gate'),
 Way('down', 'nitre', (-33.2, 7.2), -10, 1.6, 2.3, 'round', note='at the foot of the last staircase'),
 Way('nitre', 'steps', (-9.5, 7.2), -12.6, 1.5, 2.2, 'flat', note='under the blank wall'),
 Way('steps', 'long_passage', (7.7, 5.5), -24.6, 1.6, 2.2, 'round', note='at the foot, turning back'),
 Way('long_passage', 'laboratory', (-57.8, 4), -24.6, 2, 2.5, 'pointed', leaf='the massive oak door, dripping; the mist stands in the arch', note='"the ancient Gothic doorway"'),
 Way('laboratory', 'ravine', (-82.4, 4), -24.6, 7, 7.5, 'broken', kind='balcony', note='the farther end: open to the ravine over a sill of fallen rock breast high'),
 Way('hall', 'ravine', (-81.7, 0), 6, 2.2, 5, 'pointed', kind='window', note="the first of three tall windows with seats in the wall's depth"),
 Way('hall', 'ravine', (-81.7, 9), 6, 2.2, 5, 'pointed', kind='window', note='the second'),
 Way('hall', 'ravine', (-82, 18), 6, 2.2, 5, 'pointed', kind='window', note='the third, its mullion out'),
 Way('brink', 'ravine', (-82, 30), 5, 5, 5, 'broken', kind='balcony', note='the whole outer side of the tower, fallen'),
]
P = Five('alchemist_cellars', ch, ways, limits=(-142, -202, 350, 290), foot=(-96, -24, 0, 40))
RING = dict(chamber='laboratory', x=-69.6, z=4, r=10.4)
FOES = [
]
FINDS = [
]
THINGS = [
]
if __name__ == '__main__': report(P)
