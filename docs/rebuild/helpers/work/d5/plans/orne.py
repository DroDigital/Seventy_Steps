from kit import *
from alch import arc
def R(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
N = (10.6, -36)
C = [
 Ch('kleinstrasse', 'court', (0, 0, 0), None, 13, sky=True, world=[(-3.2, 0), (3.2, 0), (3.6, -12), (6.4, -19), (6.6, -28), (-6, -28), (-5.4, -18), (-3.6, -11)], foes=['1 `ghoul`, under the lamp bracket, at a gutter grate']),
 Ch('house', 'hall', (0, 0, -36.2), ('rect', 14, 14), 3.3, 1.1, roof='cellar vaults on one square pillar'),
 Ch('spindle', 'stair', (N[0], -5.2, N[1]), ('round', 2.4), 19.6, 1, roof='star vault', decks=[spiral(N, .35, 2.3, -5.2, 0, 180, 720), spiral(N, .35, 2.3, 0, 5.4, 180, 720), spiral(N, .35, 2.3, 5.4, 10.8, 180, 720)]),
 Ch('writing_room', 'hall', (0, 5.4, -36.2), ('rect', 14, 14), 3.4, roof='painted joists'),
 Ch('attic', 'hall', (0, 10.8, -36.2), ('rect', 14, 14), 1.3, 6.2, roof='rafters to the ridge, two rows of dormers', foes=['1 `being_from_beyond`, that only a failing mind sees']),
 Ch('gothic_cellar', 'hall', (0, -5.2, -36.2), ('rect', 13, 13), 2.4, 1.3, roof='pointed barrel vaults', foes=['1 `ghoul`, asleep in a packing-case']),
 Ch('romanesque', 'hall', (0, -10.8, -36.2), ('rect', 13, 13), 2.8, 1.3, roof='groined in four bays on one round pillar', decks=[ladder((-3.6, -40.6), -10.8, -6.7, 'wood')]),
 Ch('old_stair', 'stair', (0, -10.8, 0), None, 13.4, roof='sloping slabs', world=R(9.2, 11.6, -22.8, -7), decks=[flight((10.4, -22.2), (10.4, -8.3), -10.8, 0, 2.2)]),
 Ch('buried_street', 'passage', (0, -10.8, 0), None, 4, roof='arches and planks under the upper street', world=[(8.2, -24), (12, -24), (12, -44), (8.6, -58), (3.8, -66), (.4, -64), (5.2, -56.6), (8.4, -43.4)], foes=['2 `ghoul`, carrying a box between them']),
 Ch('packing_room', 'hall', (20.4, -10.8, -40), ('rect', 11.6, 14), 2.8, 1.2, roof='groined', foes=['1 `reanimated_corpse`, holding a hammer, by the last box']),
 Ch('stone_store', 'hall', (-8.6, -10.8, -52.6), ('rect', 17, 13), 2.9, 1.3, roof='three rows of groins on square piers', foes=['2 `ghoul`, lying along the feet of the third and the fifth row until one is between']),
 Ch('dug_way', 'cave', (0, -13, 0), None, 4.7, roof='clay and roots, propped', world=[(.2, -67.4), (3, -68.2), (1.6, -76), (-2.2, -84), (-8, -92.4), (-10.8, -91.4), (-5, -83), (-1.4, -75)], decks=[flight((1.5, -68), (0, -76), -10.8, -11.5, 2.4, ramp=True), flight((0, -76), (-3.7, -83.6), -11.5, -12.2, 2.4, ramp=True), flight((-3.7, -83.6), (-9.2, -91.6), -12.2, -13, 2.4, ramp=True)]),
 Ch('under_ground', 'cave', (0, -13, 0), None, 8.2, 2.2, roof='the under side of the burying ground, coffins coming through it', world=[(-34, -98), (-20, -94), (-4, -93.8), (10, -94.6), (26, -96), (33, -104), (27, -112.6), (8, -115), (-12, -114), (-30, -111.6), (-36, -105)],
    decks=[flight((-14, -110.8), (-7.4, -111.4), -13, -8.6, 2.4, n='of planks on trestles'), wfloor([(-7.4, -112.8), (-7.4, -109.8), (12, -110.4), (20, -108), (22, -110.4), (12.6, -113.4)], -8.6, n='the first stage'), flight((20.6, -108.6), (22.6, -104.2), -8.6, -6, 2.4), wfloor([(21.2, -104.6), (24.4, -103.4), (22, -95.9), (15.6, -95.3), (15.6, -98.8), (19.4, -99.2)], -6, n='the second stage')],
    foes=['2 `ghoul`, drawing a coffin out of the wall', '1 `ghoul`, on the first stage, watching them']),
 Ch('question_vault', 'hall', (-46.6, -13, -104.4), ('ngon', 8, 8.4), 4, 2.4, roof='rubble dome', foes=['2 `reanimated_corpse`, standing where they were left when they had answered']),
 Ch('tomb_house', 'stair', (15.6, -6, -87.2), ('rect', 9.2, 11), 10.4, 1.6, roof='barrel vault of lead over brick', decks=[flight((18.8, -91.8), (18.8, -83.8), -6, 0, 2), wfloor([(11, -92.7), (17.7, -92.7), (17.7, -83.7), (20.2, -83.7), (20.2, -81.7), (11, -81.7)], 0, n='the floor of the tomb, slabs, solid beneath')]),
 Ch('lane', 'court', (0, 0, 0), None, 4, sky=True, world=[(-6.4, -44.6), (7, -44.6), (9.4, -58), (9.6, -93.4), (11, -95.4), (11, -97), (-11, -97), (-9.6, -88), (-8.4, -60)]),
]
Y = [
 Way('kleinstrasse', None, at=(0, 0), y=0, wide=3.4, high=4.4, head='round', note='under a gate-tower\'s arch: the old town begins'),
 Way('kleinstrasse', 'house', at=(1.6, -28.6), y=0, wide=1.8, high=3, head='round', leaf='a studded door, ajar, "11" cut in its lintel', note='Kleinstrasse 11'),
 Way('house', 'spindle', at=(7.6, -36), y=0, wide=1.3, high=2.3, head='pointed', note='in the corner: up to him, down to the cellar'),
 Way('spindle', 'writing_room', at=(7.6, -36), y=5.4, wide=1.3, high=2.3, head='pointed', note='lamplight on the steps'),
 Way('spindle', 'attic', at=(7.6, -36), y=10.8, wide=1.2, high=2.2, head='flat', note='a plank door on a latch of string'),
 Way('spindle', 'gothic_cellar', at=(7.4, -36), y=-5.2, wide=1.3, high=2.3, head='pointed', note="the stair's foot; shavings on the last steps"),
 Way('romanesque', 'gothic_cellar', at=(-3.6, -40.6), y=-5.2, wide=1.4, high=1.4, kind='hatch', note='a hole broken in the cellar\'s floor, a ladder standing in it'),
 Way('romanesque', 'buried_street', at=(7.4, -33), y=-10.8, wide=1.5, high=2.6, head='round', note='the house door of the year 1200, on the street of the year 1200'),
 Way('buried_street', 'old_stair', at=(10.4, -23.4), y=-10.8, wide=1.8, high=2.6, head='segment', note="the end of the old street toward the town, and where daylight used to come in"),
 Way('old_stair', 'kleinstrasse', at=(6.4, -8.4), y=0, wide=1.3, high=2.3, head='segment', kind='shortcut', leaf='a cellar door barred within', note='**way back 1**: up to the head of Kleinstrasse'),
 Way('buried_street', 'packing_room', at=(13.3, -38), y=-10.8, wide=1.8, high=2.6, head='round', note='another house of the old street'),
 Way('buried_street', 'stone_store', at=(3, -54.6), y=-10.8, wide=1.8, high=2.6, head='round', note='and another'),
 Way('buried_street', 'dug_way', at=(1.8, -66.4), y=-10.8, wide=1.8, high=2.3, head='broken', note='where the street was walled off and the wall has been cut'),
 Way('dug_way', 'under_ground', at=(-9.6, -93.2), y=-13, wide=2.2, high=2.5, head='broken', note='the props stop, and so do the walls'),
 Way('under_ground', 'question_vault', at=(-37, -104.4), y=-13, wide=1.8, high=2.5, head='round', note='a bone-house door, met from outside its wall'),
 Way('under_ground', 'tomb_house', at=(18.8, -94), y=-6, wide=1.8, high=2.5, head='round', note='the back of the family\'s vault, broken in from beneath'),
 Way('tomb_house', 'lane', at=(10.2, -87), y=0, wide=1.6, high=2.8, head='flat', leaf='iron doors, one leaf open', note='out among the stones'),
 Way('lane', 'house', at=(-1.6, -43.9), y=0, wide=1.4, high=2.4, head='flat', kind='shortcut', leaf='the back door, a beam across it on the lane\'s side', note='**way back 2**: straight through the house'),
 Way('lane', None, at=(0, -97.4), y=0, wide=7, high=4.2, head='flat', leaf='the arena\'s own gate and mist', note='the last way'),
 Way('writing_room', 'lane', at=(-3.2, -43.9), y=6.2, wide=1.4, high=1.8, head='flat', kind='window', note='the back window: the lane, the gate, the limes, the lamps nobody lit'),
 Way('writing_room', 'kleinstrasse', at=(-1, -28.6), y=6.2, wide=2.6, high=1.9, head='flat', kind='window', note='the oriel over the street'),
]
P = Plan('simon_orne', C, Y, foot=(-60, -180, 90, 0), below=(-320, -340, 90, 62))
if __name__ == '__main__': report(P, '$S/work/d5/plans/orne.png')
